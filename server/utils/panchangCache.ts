/**
 * ASTRO MILAAN — Automatic Panchang Caching & Transition-Aware Invalidation Layer
 *
 * Architecture:
 *  - Cache key: `${kind}:${PANCHANG_ENGINE_VERSION}:${date}:${lat.toFixed(4)}:${lng.toFixed(4)}:${timezoneId}`
 *  - L1: Bounded in-memory LRU cache for sub-millisecond responses
 *  - L2: Optional MongoDB Atlas (`panchang_cache`) TTL collection when connected
 *  - Always works on-demand with zero dependency on cron jobs or manual admin updates
 *  - Automatically invalidates Today's cached report the instant a Tithi, Nakshatra,
 *    Yoga, Karana, Moon Sign, or Sunrise transition boundary is crossed.
 */

import mongoose, { Schema, Model } from 'mongoose';
import { isDatabaseConnected } from '../db/database';
import {
  PANCHANG_ENGINE_VERSION,
  PanchangReport,
  computeVedicClockAtInstant,
  formatDurationMs,
} from '../../src/utils/panchang/panchangEngine';
import { UpcomingFestivalsResponse } from '../../src/utils/panchang/festivalEngine';
import {
  CHOGHADIYA_ENGINE_VERSION,
  ChoghadiyaReport,
  evaluateLiveChoghadiyaState,
} from '../../src/utils/panchang/choghadiyaEngine';
import {
  RAHU_KAAL_ENGINE_VERSION,
  RahuKaalReport,
  evaluateLiveRahuKaalState,
} from '../../src/utils/panchang/rahuKaalEngine';
import {
  TITHI_ENGINE_VERSION,
  TodayTithiReport,
  evaluateLiveTithiState,
} from '../../src/utils/panchang/tithiEngine';
import {
  VAAR_ENGINE_VERSION,
  TodayVaarReport,
  evaluateLiveVaarState,
} from '../../src/utils/panchang/vaarEngine';
import {
  SHUBH_MUHURAT_ENGINE_VERSION,
  ShubhMuhuratOccasionId,
  ShubhMuhuratReport,
  UpcomingMuhuratsSummary,
} from '../../src/utils/panchang/shubhMuhuratEngine';
import { getLocalDateStringInZone } from '../../src/utils/panchang/panchangEngine';

interface PanchangCacheDoc {
  cacheKey: string;
  kind:
    | 'panchang'
    | 'festivals'
    | 'choghadiya'
    | 'rahu_kaal'
    | 'tithi'
    | 'vaar'
    | 'shubh_muhurat'
    | 'shubh_muhurat_upcoming';
  engineVersion: string;
  payload: unknown;
  expiresAt: Date;
  createdAt: Date;
}

const PanchangCacheSchema = new Schema<PanchangCacheDoc>(
  {
    cacheKey: { type: String, required: true, unique: true, index: true },
    kind: {
      type: String,
      required: true,
      enum: [
        'panchang',
        'festivals',
        'choghadiya',
        'rahu_kaal',
        'tithi',
        'vaar',
        'shubh_muhurat',
        'shubh_muhurat_upcoming',
      ],
    },
    engineVersion: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  {
    collection: 'panchang_cache',
    timestamps: { createdAt: true, updatedAt: false },
  }
);

function getPanchangCacheModel(): Model<PanchangCacheDoc> {
  return (
    (mongoose.models.PanchangCache as Model<PanchangCacheDoc> | undefined) ||
    mongoose.model<PanchangCacheDoc>('PanchangCache', PanchangCacheSchema)
  );
}

interface MemoryEntry<T> {
  value: T;
  expiresAtMs: number;
}

const MAX_MEMORY_ENTRIES = 400;
const panchangMemCache = new Map<string, MemoryEntry<PanchangReport>>();
const festivalMemCache = new Map<string, MemoryEntry<UpcomingFestivalsResponse>>();
const choghadiyaMemCache = new Map<string, MemoryEntry<ChoghadiyaReport>>();
const rahuKaalMemCache = new Map<string, MemoryEntry<RahuKaalReport>>();
const tithiMemCache = new Map<string, MemoryEntry<TodayTithiReport>>();
const vaarMemCache = new Map<string, MemoryEntry<TodayVaarReport>>();
const shubhMuhuratMemCache = new Map<string, MemoryEntry<ShubhMuhuratReport>>();
const upcomingMuhuratMemCache = new Map<string, MemoryEntry<UpcomingMuhuratsSummary>>();

function normalizeCoordForKey(value: number): string {
  const fixed = Number(value.toFixed(4));
  return (Object.is(fixed, -0) ? 0 : fixed).toFixed(4);
}

export function buildPanchangCacheKey(params: {
  date: string;
  lat: number;
  lng: number;
  timezoneId: string;
  engineVersion?: string;
}): string {
  const version = params.engineVersion || PANCHANG_ENGINE_VERSION;
  return `panchang:${version}:${params.date}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

export function buildFestivalsCacheKey(params: {
  fromDate: string;
  days: number;
  limit: number;
  lat: number;
  lng: number;
  timezoneId: string;
  engineVersion?: string;
}): string {
  const version = params.engineVersion || PANCHANG_ENGINE_VERSION;
  return `festivals:${version}:${params.fromDate}:${params.days}:${params.limit}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

/**
 * Checks whether a cached Today Panchang report is still valid at `nowMs`
 * (no Tithi, Nakshatra, Nakshatra Pada, Yoga, Karana, Moon Sign, Sun Sign, or Sunrise boundary has been crossed).
 */
export function isTodayReportStillCurrent(report: PanchangReport, nowMs: number): boolean {
  if (!report.dateInfo.isTodayInLocation) return true;
  const boundaries = [
    report.panchangElements.tithi.endUtc,
    report.panchangElements.nakshatra.endUtc,
    report.panchangElements.nakshatra.padaEndUtc,
    report.panchangElements.yoga.endUtc,
    report.panchangElements.karana.endUtc,
    report.signs.moonSignEndUtc,
    report.signs.sunSignEndUtc,
  ];
  for (const iso of boundaries) {
    if (iso && Date.parse(iso) <= nowMs) {
      return false;
    }
  }
  // If cached report was computed before sunrise and now we passed sunrise, recompute Vaar & Clock
  if (report.sunMoonTimings.sunriseUtc) {
    const srMs = Date.parse(report.sunMoonTimings.sunriseUtc);
    const refMs = Date.parse(report.dateInfo.referenceUtc);
    if (refMs < srMs && nowMs >= srMs) {
      return false;
    }
  }
  return true;
}

/**
 * Refreshes live remaining durations and Vedic Clock on a cached Today report without
 * drifting `dateInfo.referenceUtc` away from the planetary positions & Lagna chart snapshot.
 */
function refreshLiveFields(
  report: PanchangReport,
  nowMs: number,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  }
): PanchangReport {
  const location: PanchangReport['location'] = {
    ...report.location,
    city: meta.city,
    state: meta.state,
    country: meta.country,
  };
  if (meta.isStateEstimate) {
    location.isStateEstimate = true;
    location.locationPrecisionNote = meta.locationPrecisionNote;
  } else {
    delete location.isStateEstimate;
    delete location.locationPrecisionNote;
  }
  if (!report.dateInfo.isTodayInLocation) {
    return { ...report, location };
  }

  const refreshSpan = <T extends { endUtc: string; remainingMs: number; remainingFormatted: string }>(span: T): T => {
    const rem = Math.max(0, Date.parse(span.endUtc) - nowMs);
    return { ...span, remainingMs: rem, remainingFormatted: formatDurationMs(rem) };
  };

  const vedicClock = computeVedicClockAtInstant({
    referenceUtcMs: nowMs,
    activeSunriseMs: report.vedicClock.activeSunriseUtc ? Date.parse(report.vedicClock.activeSunriseUtc) : null,
    activeSunsetMs: report.vedicClock.activeSunsetUtc ? Date.parse(report.vedicClock.activeSunsetUtc) : null,
    activeNextSunriseMs: report.vedicClock.activeNextSunriseUtc ? Date.parse(report.vedicClock.activeNextSunriseUtc) : null,
    timezoneId: report.location.timezoneId,
    dateStr: report.dateInfo.date,
  });

  return {
    ...report,
    location,
    panchangElements: {
      ...report.panchangElements,
      tithi: refreshSpan(report.panchangElements.tithi),
      nakshatra: refreshSpan(report.panchangElements.nakshatra),
      yoga: refreshSpan(report.panchangElements.yoga),
      karana: refreshSpan(report.panchangElements.karana),
    },
    vedicClock,
  };
}

function setMemoryEntry<T>(map: Map<string, MemoryEntry<T>>, key: string, value: T, ttlMs: number): void {
  if (map.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey) map.delete(oldestKey);
  }
  map.set(key, { value, expiresAtMs: Date.now() + ttlMs });
}

export async function getCachedPanchang(
  cacheKey: string,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs = Date.now()
): Promise<PanchangReport | null> {
  // 1. L1 Memory Cache
  const mem = panchangMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs && isTodayReportStillCurrent(mem.value, nowMs)) {
      return refreshLiveFields(mem.value, nowMs, meta);
    }
    panchangMemCache.delete(cacheKey);
  }

  // 2. L2 MongoDB Atlas Cache (non-blocking optional layer)
  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({ cacheKey: String(cacheKey), kind: 'panchang', engineVersion: PANCHANG_ENGINE_VERSION })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const report = doc.payload as PanchangReport;
        if (isTodayReportStillCurrent(report, nowMs)) {
          const ttlMs = Math.max(30_000, doc.expiresAt.getTime() - nowMs);
          setMemoryEntry(panchangMemCache, cacheKey, report, ttlMs);
          return refreshLiveFields(report, nowMs, meta);
        }
      }
    } catch {
      // Fail open to on-demand astronomical calculation
    }
  }

  return null;
}

export async function storeCachedPanchang(cacheKey: string, report: PanchangReport): Promise<void> {
  // Short TTL for Today (2 min keeps Lagna fresh + transition boundary-checked); 12 hours for fixed past/future dates
  const ttlMs = report.dateInfo.isTodayInLocation ? 2 * 60_000 : 12 * 3600_000;
  setMemoryEntry(panchangMemCache, cacheKey, report, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'panchang',
            engineVersion: PANCHANG_ENGINE_VERSION,
            payload: report,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal cache write error
    }
  }
}

export async function getCachedFestivals(
  cacheKey: string,
  city: string
): Promise<UpcomingFestivalsResponse | null> {
  const nowMs = Date.now();
  const mem = festivalMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs) {
      return { ...mem.value, location: { ...mem.value.location, city } };
    }
    festivalMemCache.delete(cacheKey);
  }

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({ cacheKey: String(cacheKey), kind: 'festivals', engineVersion: PANCHANG_ENGINE_VERSION })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const res = doc.payload as UpcomingFestivalsResponse;
        setMemoryEntry(festivalMemCache, cacheKey, res, Math.max(60_000, doc.expiresAt.getTime() - nowMs));
        return { ...res, location: { ...res.location, city } };
      }
    } catch {
      // Fail open
    }
  }

  return null;
}

export async function storeCachedFestivals(cacheKey: string, payload: UpcomingFestivalsResponse): Promise<void> {
  const ttlMs = 6 * 3600_000; // 6 hours
  setMemoryEntry(festivalMemCache, cacheKey, payload, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'festivals',
            engineVersion: PANCHANG_ENGINE_VERSION,
            payload,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal
    }
  }
}

export function buildChoghadiyaCacheKey(params: {
  date: string;
  lat: number;
  lng: number;
  timezoneId: string;
  engineVersion?: string;
}): string {
  const version = params.engineVersion || CHOGHADIYA_ENGINE_VERSION;
  return `choghadiya:${version}:${params.date}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

function hydrateCachedChoghadiya(
  report: ChoghadiyaReport,
  meta: { city: string; state: string; country: string },
  nowMs: number
): ChoghadiyaReport {
  const withMeta: ChoghadiyaReport = {
    ...report,
    location: {
      ...report.location,
      city: meta.city,
      state: meta.state,
      country: meta.country,
    },
  };
  // Always re-evaluate live status, active period highlight, and remaining countdown at `nowMs`
  // so cached results never become stale across Choghadiya transition or midnight boundaries.
  return evaluateLiveChoghadiyaState(withMeta, nowMs);
}

export async function getCachedChoghadiya(
  cacheKey: string,
  meta: { city: string; state: string; country: string },
  nowMs = Date.now()
): Promise<ChoghadiyaReport | null> {
  const mem = choghadiyaMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs) {
      return hydrateCachedChoghadiya(mem.value, meta, nowMs);
    }
    choghadiyaMemCache.delete(cacheKey);
  }

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({ cacheKey: String(cacheKey), kind: 'choghadiya', engineVersion: CHOGHADIYA_ENGINE_VERSION })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const report = doc.payload as ChoghadiyaReport;
        setMemoryEntry(choghadiyaMemCache, cacheKey, report, Math.max(60_000, doc.expiresAt.getTime() - nowMs));
        return hydrateCachedChoghadiya(report, meta, nowMs);
      }
    } catch {
      // Fail open to on-demand astronomical calculation
    }
  }

  return null;
}

export async function storeCachedChoghadiya(cacheKey: string, report: ChoghadiyaReport): Promise<void> {
  // Underlying sunrise/sunset/slot boundaries for (date, lat, lng, tz) are astronomically invariant;
  // live period status is always recomputed dynamically on cache read via evaluateLiveChoghadiyaState.
  const ttlMs = report.dateInfo.isTodayInLocation ? 15 * 60_000 : 12 * 3600_000;
  setMemoryEntry(choghadiyaMemCache, cacheKey, report, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'choghadiya',
            engineVersion: CHOGHADIYA_ENGINE_VERSION,
            payload: report,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal cache write error
    }
  }
}

export function buildRahuKaalCacheKey(params: {
  date: string;
  lat: number;
  lng: number;
  timezoneId: string;
  engineVersion?: string;
}): string {
  const version = params.engineVersion || RAHU_KAAL_ENGINE_VERSION;
  return `rahu_kaal:${version}:${params.date}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

/**
 * Checks whether a cached Today Rahu Kaal report's embedded Panchang summary is still
 * current at `nowMs` (no Tithi, Nakshatra, Yoga, Karana, or Sunrise transition crossed).
 */
export function isTodayRahuKaalStillCurrent(report: RahuKaalReport, nowMs: number): boolean {
  if (!report.dateInfo.isTodayInLocation) return true;
  const boundaries = [
    report.panchangSummary.tithi.endUtc,
    report.panchangSummary.nakshatra.endUtc,
    report.panchangSummary.yoga.endUtc,
    report.panchangSummary.karana.endUtc,
  ];
  for (const iso of boundaries) {
    if (iso && Date.parse(iso) <= nowMs) {
      return false;
    }
  }
  if (report.sunMoonTimings.sunriseUtc && report.generatedAtUtc) {
    const srMs = Date.parse(report.sunMoonTimings.sunriseUtc);
    const genMs = Date.parse(report.generatedAtUtc);
    if (genMs < srMs && nowMs >= srMs) {
      return false;
    }
  }
  return true;
}

function hydrateCachedRahuKaal(
  report: RahuKaalReport,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs: number
): RahuKaalReport {
  const location: RahuKaalReport['location'] = {
    ...report.location,
    city: meta.city,
    state: meta.state,
    country: meta.country,
  };
  if (meta.isStateEstimate) {
    location.isStateEstimate = true;
    location.locationPrecisionNote = meta.locationPrecisionNote;
  } else {
    delete location.isStateEstimate;
    delete location.locationPrecisionNote;
  }
  const withMeta: RahuKaalReport = {
    ...report,
    location,
  };
  // Always re-evaluate live status & ticking countdown at `nowMs` in the selected city's timezone.
  return evaluateLiveRahuKaalState(withMeta, nowMs);
}

export async function getCachedRahuKaal(
  cacheKey: string,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs = Date.now()
): Promise<RahuKaalReport | null> {
  const mem = rahuKaalMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs && isTodayRahuKaalStillCurrent(mem.value, nowMs)) {
      return hydrateCachedRahuKaal(mem.value, meta, nowMs);
    }
    rahuKaalMemCache.delete(cacheKey);
  }

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({ cacheKey: String(cacheKey), kind: 'rahu_kaal', engineVersion: RAHU_KAAL_ENGINE_VERSION })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const report = doc.payload as RahuKaalReport;
        if (isTodayRahuKaalStillCurrent(report, nowMs)) {
          setMemoryEntry(rahuKaalMemCache, cacheKey, report, Math.max(30_000, doc.expiresAt.getTime() - nowMs));
          return hydrateCachedRahuKaal(report, meta, nowMs);
        }
      }
    } catch {
      // Fail open to on-demand astronomical calculation
    }
  }

  return null;
}

export async function storeCachedRahuKaal(cacheKey: string, report: RahuKaalReport): Promise<void> {
  // Short TTL for Today (2 min keeps Panchang summary fresh + boundary-checked); 12h for fixed dates
  const ttlMs = report.dateInfo.isTodayInLocation ? 2 * 60_000 : 12 * 3600_000;
  setMemoryEntry(rahuKaalMemCache, cacheKey, report, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'rahu_kaal',
            engineVersion: RAHU_KAAL_ENGINE_VERSION,
            payload: report,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal cache write error
    }
  }
}

export function buildTithiCacheKey(params: {
  date: string;
  lat: number;
  lng: number;
  timezoneId: string;
  engineVersion?: string;
}): string {
  const version = params.engineVersion || TITHI_ENGINE_VERSION;
  return `tithi:${version}:${params.date}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

/**
 * Checks whether a cached Today Tithi report is still current at `nowMs`
 * (no Tithi, Nakshatra, Yoga, Karana, or Sunrise transition boundary has been crossed).
 */
export function isTodayTithiStillCurrent(report: TodayTithiReport, nowMs: number): boolean {
  if (!report.dateInfo.isTodayInLocation) return true;
  const boundaries = [
    report.primaryTithi.endUtc,
    report.panchangSummary.tithi.endUtc,
    report.panchangSummary.nakshatra.endUtc,
    report.panchangSummary.yoga.endUtc,
    report.panchangSummary.karana.endUtc,
  ];
  for (const iso of boundaries) {
    if (iso && Date.parse(iso) <= nowMs) {
      return false;
    }
  }
  if (report.sunMoonTimings.sunriseUtc && report.generatedAtUtc) {
    const srMs = Date.parse(report.sunMoonTimings.sunriseUtc);
    const genMs = Date.parse(report.generatedAtUtc);
    if (genMs < srMs && nowMs >= srMs) {
      return false;
    }
  }
  return true;
}

function hydrateCachedTithi(
  report: TodayTithiReport,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs: number
): TodayTithiReport {
  const location: TodayTithiReport['location'] = {
    ...report.location,
    city: meta.city,
    state: meta.state,
    country: meta.country,
  };
  // Prevent state-estimate metadata from leaking into exact-city cache hits (and vice versa)
  if (meta.isStateEstimate) {
    location.isStateEstimate = true;
    location.locationPrecisionNote = meta.locationPrecisionNote;
  } else {
    delete location.isStateEstimate;
    delete location.locationPrecisionNote;
  }
  const withMeta: TodayTithiReport = {
    ...report,
    location,
  };
  return evaluateLiveTithiState(withMeta, nowMs);
}

export async function getCachedTithi(
  cacheKey: string,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs = Date.now()
): Promise<TodayTithiReport | null> {
  const mem = tithiMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs && isTodayTithiStillCurrent(mem.value, nowMs)) {
      return hydrateCachedTithi(mem.value, meta, nowMs);
    }
    tithiMemCache.delete(cacheKey);
  }

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({ cacheKey: String(cacheKey), kind: 'tithi', engineVersion: TITHI_ENGINE_VERSION })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const report = doc.payload as TodayTithiReport;
        if (isTodayTithiStillCurrent(report, nowMs)) {
          setMemoryEntry(tithiMemCache, cacheKey, report, Math.max(30_000, doc.expiresAt.getTime() - nowMs));
          return hydrateCachedTithi(report, meta, nowMs);
        }
      }
    } catch {
      // Fail open to on-demand astronomical calculation
    }
  }

  return null;
}

export async function storeCachedTithi(cacheKey: string, report: TodayTithiReport): Promise<void> {
  const ttlMs = report.dateInfo.isTodayInLocation ? 2 * 60_000 : 12 * 3600_000;
  setMemoryEntry(tithiMemCache, cacheKey, report, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'tithi',
            engineVersion: TITHI_ENGINE_VERSION,
            payload: report,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal cache write error
    }
  }
}

export function buildVaarCacheKey(params: {
  date: string;
  lat: number;
  lng: number;
  timezoneId: string;
}): string {
  return `vaar:${VAAR_ENGINE_VERSION}:${params.date}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

export function isTodayVaarStillCurrent(report: TodayVaarReport, nowMs = Date.now()): boolean {
  if (!report.dateInfo.isTodayInLocation) {
    return true;
  }

  // Civil date rollover in the selected city's timezone invalidates Today's cache immediately
  const currentLocalDate = getLocalDateStringInZone(new Date(nowMs), report.location.timezoneId);
  if (currentLocalDate !== report.dateInfo.date) {
    return false;
  }

  // Exact sunrise transition boundary check (pre-sunrise -> post-sunrise, or post-sunrise -> next sunrise)
  if (report.vaarTimingAvailable && report.activeInterval.endMs !== null && nowMs >= report.activeInterval.endMs) {
    return false;
  }

  // Also ensure Panchang summary elements haven't crossed a transition boundary
  const summaryBoundaries = [
    report.panchangSummary.tithi.endUtc,
    report.panchangSummary.nakshatra.endUtc,
    report.panchangSummary.yoga.endUtc,
    report.panchangSummary.karana.endUtc,
  ];
  for (const iso of summaryBoundaries) {
    const t = Date.parse(iso);
    if (Number.isFinite(t) && nowMs >= t) {
      return false;
    }
  }

  return true;
}

function hydrateCachedVaar(
  report: TodayVaarReport,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs: number
): TodayVaarReport {
  const location: TodayVaarReport['location'] = {
    city: meta.city,
    state: meta.state,
    country: meta.country,
    lat: report.location.lat,
    lng: report.location.lng,
    timezoneId: report.location.timezoneId,
    utcOffsetMinutes: report.location.utcOffsetMinutes,
    utcOffsetFormatted: report.location.utcOffsetFormatted,
  };
  if (meta.isStateEstimate) {
    location.isStateEstimate = true;
    location.locationPrecisionNote = meta.locationPrecisionNote;
  }
  const withMeta: TodayVaarReport = {
    ...report,
    location,
  };
  return evaluateLiveVaarState(withMeta, nowMs);
}

export async function getCachedVaar(
  cacheKey: string,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs = Date.now()
): Promise<TodayVaarReport | null> {
  const mem = vaarMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs && isTodayVaarStillCurrent(mem.value, nowMs)) {
      return hydrateCachedVaar(mem.value, meta, nowMs);
    }
    vaarMemCache.delete(cacheKey);
  }

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({ cacheKey: String(cacheKey), kind: 'vaar', engineVersion: VAAR_ENGINE_VERSION })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const report = doc.payload as TodayVaarReport;
        if (isTodayVaarStillCurrent(report, nowMs)) {
          setMemoryEntry(vaarMemCache, cacheKey, report, Math.max(30_000, doc.expiresAt.getTime() - nowMs));
          return hydrateCachedVaar(report, meta, nowMs);
        }
      }
    } catch {
      // Fail open to on-demand astronomical calculation
    }
  }

  return null;
}

export async function storeCachedVaar(cacheKey: string, report: TodayVaarReport): Promise<void> {
  const ttlMs = report.dateInfo.isTodayInLocation ? 2 * 60_000 : 12 * 3600_000;
  setMemoryEntry(vaarMemCache, cacheKey, report, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'vaar',
            engineVersion: VAAR_ENGINE_VERSION,
            payload: report,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal cache write error
    }
  }
}

export function buildShubhMuhuratCacheKey(params: {
  occasion: ShubhMuhuratOccasionId;
  year: number;
  month: 'all' | number;
  onlyUpcoming: boolean;
  todayInZone: string;
  lat: number;
  lng: number;
  timezoneId: string;
}): string {
  const upcomingToken = params.onlyUpcoming ? `up_${params.todayInZone}` : 'all_dates';
  return `shubh_muhurat:${SHUBH_MUHURAT_ENGINE_VERSION}:${params.occasion}:${params.year}:${params.month}:${upcomingToken}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

export function buildUpcomingMuhuratCacheKey(params: {
  todayInZone: string;
  perOccasionLimit: number;
  lat: number;
  lng: number;
  timezoneId: string;
}): string {
  return `shubh_muhurat_upcoming:${SHUBH_MUHURAT_ENGINE_VERSION}:${params.todayInZone}:${params.perOccasionLimit}:${normalizeCoordForKey(params.lat)}:${normalizeCoordForKey(params.lng)}:${params.timezoneId}`;
}

function hydrateLocationMeta<T extends { location: ShubhMuhuratReport['location'] }>(
  report: T,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  }
): T {
  const location: ShubhMuhuratReport['location'] = {
    ...report.location,
    city: meta.city,
    state: meta.state,
    country: meta.country,
  };
  if (meta.isStateEstimate) {
    location.isStateEstimate = true;
    location.locationPrecisionNote = meta.locationPrecisionNote;
  } else {
    delete location.isStateEstimate;
    delete location.locationPrecisionNote;
  }
  return { ...report, location };
}

export async function getCachedShubhMuhurat(
  cacheKey: string,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs = Date.now()
): Promise<ShubhMuhuratReport | null> {
  const mem = shubhMuhuratMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs) {
      return hydrateLocationMeta(mem.value, meta);
    }
    shubhMuhuratMemCache.delete(cacheKey);
  }

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({
          cacheKey: String(cacheKey),
          kind: 'shubh_muhurat',
          engineVersion: SHUBH_MUHURAT_ENGINE_VERSION,
        })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const report = doc.payload as ShubhMuhuratReport;
        setMemoryEntry(
          shubhMuhuratMemCache,
          cacheKey,
          report,
          Math.max(60_000, doc.expiresAt.getTime() - nowMs)
        );
        return hydrateLocationMeta(report, meta);
      }
    } catch {
      // Fail open to on-demand astronomical calculation
    }
  }
  return null;
}

export async function storeCachedShubhMuhurat(
  cacheKey: string,
  report: ShubhMuhuratReport
): Promise<void> {
  const ttlMs = report.filters.onlyUpcoming ? 3 * 3600_000 : 24 * 3600_000;
  setMemoryEntry(shubhMuhuratMemCache, cacheKey, report, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'shubh_muhurat',
            engineVersion: SHUBH_MUHURAT_ENGINE_VERSION,
            payload: report,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal cache write error
    }
  }
}

export async function getCachedUpcomingMuhurat(
  cacheKey: string,
  meta: {
    city: string;
    state: string;
    country: string;
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  },
  nowMs = Date.now()
): Promise<UpcomingMuhuratsSummary | null> {
  const mem = upcomingMuhuratMemCache.get(cacheKey);
  if (mem) {
    if (mem.expiresAtMs > nowMs) {
      return hydrateLocationMeta(mem.value, meta);
    }
    upcomingMuhuratMemCache.delete(cacheKey);
  }

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      const doc = await model
        .findOne({
          cacheKey: String(cacheKey),
          kind: 'shubh_muhurat_upcoming',
          engineVersion: SHUBH_MUHURAT_ENGINE_VERSION,
        })
        .lean()
        .exec();
      if (doc && doc.expiresAt.getTime() > nowMs && doc.payload) {
        const summary = doc.payload as UpcomingMuhuratsSummary;
        setMemoryEntry(
          upcomingMuhuratMemCache,
          cacheKey,
          summary,
          Math.max(60_000, doc.expiresAt.getTime() - nowMs)
        );
        return hydrateLocationMeta(summary, meta);
      }
    } catch {
      // Fail open to on-demand astronomical calculation
    }
  }
  return null;
}

export async function storeCachedUpcomingMuhurat(
  cacheKey: string,
  summary: UpcomingMuhuratsSummary
): Promise<void> {
  const ttlMs = 3 * 3600_000;
  setMemoryEntry(upcomingMuhuratMemCache, cacheKey, summary, ttlMs);

  if (isDatabaseConnected()) {
    try {
      const model = getPanchangCacheModel();
      await model.updateOne(
        { cacheKey: String(cacheKey) },
        {
          $set: {
            cacheKey: String(cacheKey),
            kind: 'shubh_muhurat_upcoming',
            engineVersion: SHUBH_MUHURAT_ENGINE_VERSION,
            payload: summary,
            expiresAt: new Date(Date.now() + ttlMs),
          },
        },
        { upsert: true }
      );
    } catch {
      // Non-fatal cache write error
    }
  }
}

export function clearPanchangMemoryCache(): void {
  panchangMemCache.clear();
  festivalMemCache.clear();
  choghadiyaMemCache.clear();
  rahuKaalMemCache.clear();
  tithiMemCache.clear();
  vaarMemCache.clear();
  shubhMuhuratMemCache.clear();
  upcomingMuhuratMemCache.clear();
}
