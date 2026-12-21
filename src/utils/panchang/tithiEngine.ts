/**
 * ASTRO MILAAN — Automatic Vedic Today Tithi Calculation Engine
 *
 * Built directly on top of the audited Today Panchang astronomical engine (`panchangEngine.ts`):
 *  - Zero duplicated ephemeris, Sun/Moon longitude, rise/set, calendar, or Panchang engines.
 *  - Computes Tithi from exact lunar-solar ecliptic elongation:
 *      Elongation = (Moon longitude - Sun longitude + 360) % 360
 *      Tithi Index = floor(Elongation / 12)   // 0..14 Shukla Paksha, 15..29 Krishna Paksha
 *  - Explicitly distinguishes three Vedic concepts without conflating them:
 *      1. Current Moment Tithi (live instant when viewing Today in the city's timezone)
 *      2. Sunrise (Udaya) Tithi (Tithi prevailing at local sunrise on the selected civil date)
 *      3. Selected Calendar Date Tithi (live Tithi on Today, or Udaya Tithi on past/future dates)
 *  - Tracks every Tithi transition occurring across the full selected local civil day
 *    (before sunrise, after sunset, across midnight, and Kshaya/Vriddhi Tithi days).
 *  - Supports real-time 1-second live countdown evaluation via `evaluateLiveTithiState`.
 */

import { normalize360 } from '../kundli/ephemeris';
import {
  PanchangReport,
  calculateTodayPanchang,
  formatDurationMs,
  formatTimeInZone,
  getLocalDateStringInZone,
  getLocalMidnightUtcMs,
  getSunMoonLongitudes,
  getTithiName,
  shiftDateString,
  solveMonotonicAngleCrossing,
} from './panchangEngine';
import { formatDurationExact } from './choghadiyaEngine';

export const TITHI_ENGINE_VERSION = '2026.1';

export type TithiLiveStatus = 'Currently Running' | 'Upcoming' | 'Completed';

export interface TithiQuery {
  /** Local civil date YYYY-MM-DD (defaults to Today in the selected location's IANA timezone) */
  date?: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
  timezoneId?: string;
  /** True when coordinates represent a state-level capital estimate rather than an exact city */
  isStateEstimate?: boolean;
  /** Optional precision disclosure note for state-level representative locations */
  locationPrecisionNote?: string;
  /** Optional UTC timestamp in ms for deterministic testing or live evaluation */
  referenceUtcMs?: number;
}

export interface TithiDetailSnapshot {
  /** 0..29 (0..14 = Shukla Pratipada..Purnima, 15..29 = Krishna Pratipada..Amavasya) */
  index: number;
  /** 1..15 within the active Paksha */
  tithiNumberInPaksha: number;
  /** Base Sanskrit name (Pratipada..Chaturdashi, Purnima, Amavasya) */
  name: string;
  /** Full Paksha-prefixed label (e.g. "Shukla Pratipada", "Shukla Purnima", "Krishna Amavasya") */
  fullName: string;
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  pakshaShort: 'Shukla' | 'Krishna';
  /** Exact lunar elongation (Moon - Sun) in [0, 360) degrees at the snapshot instant */
  elongationDeg: number;
  /** Sidereal Sun longitude in [0, 360) degrees at the snapshot instant */
  sunLongitudeDeg: number;
  /** Sidereal Moon longitude in [0, 360) degrees at the snapshot instant */
  moonLongitudeDeg: number;
  /** Progress through the current 12-degree Tithi interval (0.0 to 100.0) */
  progressPercent: number;
  startUtc: string;
  endUtc: string;
  startMs: number;
  endMs: number;
  startTimeFormatted: string;
  endTimeFormatted: string;
  durationMs: number;
  durationFormatted: string;
  remainingMs: number;
  remainingFormatted: string;
  nextIndex: number;
  nextName: string;
  nextFullName: string;
  nextPaksha: 'Shukla Paksha' | 'Krishna Paksha';
  nextTransitionUtc: string;
  nextTransitionFormatted: string;
  referenceUtc: string;
  referenceLocalFormatted: string;
}

export interface DayTithiTimelineEntry {
  index: number;
  tithiNumberInPaksha: number;
  name: string;
  fullName: string;
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  pakshaShort: 'Shukla' | 'Krishna';
  startUtc: string;
  endUtc: string;
  startMs: number;
  endMs: number;
  startTimeFormatted: string;
  endTimeFormatted: string;
  durationFormatted: string;
  isUdayaTithi: boolean;
  isCurrentNow: boolean;
  spansAcrossMidnightStart: boolean;
  spansAcrossMidnightEnd: boolean;
  transitionNote: string;
}

export interface TithiLiveEvaluation {
  status: TithiLiveStatus;
  isCurrentlyRunning: boolean;
  remainingMs: number | null;
  remainingFormatted: string | null;
  countdownLabel: 'Ends in' | 'Starts in' | null;
  referenceUtc: string;
  referenceLocalFormatted: string;
  /** True when `nowMs` has crossed the active Tithi's end boundary and a fresh recompute is needed */
  needsRecalculation: boolean;
  note: string;
}

export interface TodayTithiReport {
  engineVersion: string;
  generatedAtUtc: string;
  location: PanchangReport['location'];
  dateInfo: {
    date: string;
    isTodayInLocation: boolean;
    isPastDate: boolean;
    isFutureDate: boolean;
    civilWeekday: string;
    civilWeekdayIndex: number;
    civilDateFormatted: string;
    hinduVaar: string;
    hinduVaarLord: string;
    ayanamshaName: string;
    ayanamshaValue: string;
  };
  /**
   * Primary Tithi displayed in the Current Tithi Result Card:
   * - On Today: represents the live current moment Tithi.
   * - On Past/Future dates: represents the Selected Calendar Date Tithi (local Sunrise / Udaya Tithi).
   */
  primaryTithi: TithiDetailSnapshot;
  /** Label explaining what `primaryTithi` represents ("Current Moment" vs "Selected Calendar Date (Udaya Tithi)") */
  primaryTithiBasis: 'current_moment' | 'selected_date_sunrise' | 'selected_date_polar_fallback';
  primaryTithiBasisLabel: string;
  /** Live Tithi at the current moment (populated when viewing Today; null on historical/future dates) */
  currentMomentTithi: TithiDetailSnapshot | null;
  /** Udaya Tithi prevailing at local sunrise on the selected calendar date (null only on polar no-sunrise days) */
  sunriseTithi: TithiDetailSnapshot | null;
  sunriseTithiUnavailableReason?: string;
  /** True when today's live Tithi differs from the Tithi that prevailed at local sunrise */
  differsFromSunriseTithi: boolean;
  /** Complete chronological list of every Tithi active during the selected local civil day (00:00–23:59) */
  dayTithiTimeline: DayTithiTimelineEntry[];
  liveStatus: TithiLiveEvaluation;
  panchangSummary: {
    tithi: {
      name: string;
      fullName: string;
      paksha: 'Shukla Paksha' | 'Krishna Paksha';
      startUtc: string;
      endUtc: string;
      startTimeFormatted: string;
      endTimeFormatted: string;
      nextName: string;
    };
    vaar: {
      hinduVaar: string;
      lord: string;
      civilWeekday: string;
    };
    nakshatra: {
      name: string;
      pada: number;
      startUtc: string;
      endUtc: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    yoga: {
      name: string;
      startUtc: string;
      endUtc: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    karana: {
      name: string;
      karanaType: 'Movable' | 'Fixed';
      startUtc: string;
      endUtc: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    paksha: 'Shukla Paksha' | 'Krishna Paksha';
  };
  calendarDetails: PanchangReport['calendarDetails'];
  sunMoonTimings: {
    sunriseUtc: string | null;
    sunriseFormatted: string;
    sunsetUtc: string | null;
    sunsetFormatted: string;
    moonriseUtc: string | null;
    moonriseFormatted: string;
    moonsetUtc: string | null;
    moonsetFormatted: string;
    sunUnavailableReason?: string;
    moonUnavailableNote?: string;
  };
}

export function formatFullTithiName(tithiIndex0To29: number): {
  index: number;
  tithiNumberInPaksha: number;
  name: string;
  fullName: string;
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  pakshaShort: 'Shukla' | 'Krishna';
} {
  const index = ((Math.floor(tithiIndex0To29) % 30) + 30) % 30;
  const paksha: 'Shukla Paksha' | 'Krishna Paksha' = index < 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const pakshaShort: 'Shukla' | 'Krishna' = index < 15 ? 'Shukla' : 'Krishna';
  const tithiNumberInPaksha = (index % 15) + 1;
  const name = getTithiName(index);
  const fullName = `${pakshaShort} ${name}`;
  return { index, tithiNumberInPaksha, name, fullName, paksha, pakshaShort };
}

/**
 * Pure astronomical elongation helper reusing `getSunMoonLongitudes` from `panchangEngine.ts`:
 * Elongation = (Moon longitude - Sun longitude + 360) % 360
 */
export function getLunarElongationAtMs(utcMs: number): {
  elongationDeg: number;
  sunLongitudeDeg: number;
  moonLongitudeDeg: number;
  tithiIndex: number;
} {
  const { siderealSun, siderealMoon } = getSunMoonLongitudes(utcMs);
  const elongationDeg = normalize360(siderealMoon - siderealSun);
  const tithiIndex = Math.floor(elongationDeg / 12) % 30;
  return {
    elongationDeg,
    sunLongitudeDeg: siderealSun,
    moonLongitudeDeg: siderealMoon,
    tithiIndex,
  };
}

/**
 * Solves the exact Tithi snapshot, start timestamp, end timestamp, and next transition
 * at any given UTC instant `utcMs`, safely across the 0°/360° Amavasya/Pratipada seam.
 */
export function computeTithiSnapshotAtInstant(
  utcMs: number,
  timezoneId: string,
  referenceDateStr: string
): TithiDetailSnapshot {
  const tithiAngleFn = (ms: number) => {
    const p = getSunMoonLongitudes(ms);
    return normalize360(p.siderealMoon - p.siderealSun);
  };

  const { elongationDeg, sunLongitudeDeg, moonLongitudeDeg, tithiIndex } = getLunarElongationAtMs(utcMs);
  const meta = formatFullTithiName(tithiIndex);
  const nextMeta = formatFullTithiName(tithiIndex + 1);

  const startDeg = normalize360(tithiIndex * 12);
  const endDeg = normalize360((tithiIndex + 1) * 12);

  // Guard boundary proximity to prevent zero-width or inverted intervals right on a 12° seam
  const angleInTithi = normalize360(elongationDeg - startDeg);
  const startMs =
    angleInTithi < 1e-5
      ? Math.round(utcMs)
      : solveMonotonicAngleCrossing(tithiAngleFn, startDeg, utcMs, 'backward', 3 * 3600_000, 120);

  let endMs = solveMonotonicAngleCrossing(tithiAngleFn, endDeg, utcMs, 'forward', 3 * 3600_000, 120);
  if (endMs <= startMs + 60_000) {
    // If utcMs sat right on the boundary within floating-point epsilon, step forward 2 min and solve cleanly
    endMs = solveMonotonicAngleCrossing(tithiAngleFn, endDeg, utcMs + 120_000, 'forward', 3 * 3600_000, 120);
  }

  const durationMs = Math.max(0, endMs - startMs);
  const remainingMs = Math.max(0, endMs - utcMs);
  const progressPercent = Number(
    Math.min(100, Math.max(0, (angleInTithi / 12) * 100)).toFixed(1)
  );

  return {
    index: meta.index,
    tithiNumberInPaksha: meta.tithiNumberInPaksha,
    name: meta.name,
    fullName: meta.fullName,
    paksha: meta.paksha,
    pakshaShort: meta.pakshaShort,
    elongationDeg: Number(elongationDeg.toFixed(4)),
    sunLongitudeDeg: Number(sunLongitudeDeg.toFixed(4)),
    moonLongitudeDeg: Number(moonLongitudeDeg.toFixed(4)),
    progressPercent,
    startUtc: new Date(startMs).toISOString(),
    endUtc: new Date(endMs).toISOString(),
    startMs,
    endMs,
    startTimeFormatted: formatTimeInZone(startMs, timezoneId, referenceDateStr),
    endTimeFormatted: formatTimeInZone(endMs, timezoneId, referenceDateStr),
    durationMs,
    durationFormatted: formatDurationMs(durationMs),
    remainingMs,
    remainingFormatted: formatDurationMs(remainingMs),
    nextIndex: nextMeta.index,
    nextName: nextMeta.name,
    nextFullName: nextMeta.fullName,
    nextPaksha: nextMeta.paksha,
    nextTransitionUtc: new Date(endMs).toISOString(),
    nextTransitionFormatted: formatTimeInZone(endMs, timezoneId, referenceDateStr),
    referenceUtc: new Date(utcMs).toISOString(),
    referenceLocalFormatted: formatTimeInZone(utcMs, timezoneId, undefined, true),
  };
}

/**
 * Enumerates every Tithi that touches the selected local civil day `[dayStartUtcMs, dayEndUtcMs)`,
 * accurately handling transitions before sunrise, after sunset, across midnight, and Kshaya/Vriddhi days.
 */
function computeDayTithiTimeline(params: {
  dayStartUtcMs: number;
  dayEndUtcMs: number;
  sunriseMs: number | null;
  timezoneId: string;
  dateStr: string;
  isTodayInLocation: boolean;
  nowMs: number;
}): DayTithiTimelineEntry[] {
  const { dayStartUtcMs, dayEndUtcMs, sunriseMs, timezoneId, dateStr, isTodayInLocation, nowMs } = params;
  const entries: DayTithiTimelineEntry[] = [];
  let cursorMs = dayStartUtcMs + 1000; // 1 second past local midnight to sit cleanly inside first Tithi of day
  let guard = 0;

  while (cursorMs < dayEndUtcMs && guard < 4) {
    guard += 1;
    const snap = computeTithiSnapshotAtInstant(cursorMs, timezoneId, dateStr);
    // Avoid duplicates if bisection landed within 1 second of previous end
    if (entries.length > 0 && entries[entries.length - 1].index === snap.index) {
      cursorMs = snap.endMs + 5_000;
      continue;
    }

    const isUdayaTithi = sunriseMs !== null && sunriseMs >= snap.startMs && sunriseMs < snap.endMs;
    const isCurrentNow = isTodayInLocation && nowMs >= snap.startMs && nowMs < snap.endMs;
    const spansAcrossMidnightStart = snap.startMs < dayStartUtcMs;
    const spansAcrossMidnightEnd = snap.endMs >= dayEndUtcMs;

    let transitionNote = '';
    if (isUdayaTithi && spansAcrossMidnightEnd) {
      transitionNote = 'Prevails at local sunrise (Udaya Tithi) and continues past midnight.';
    } else if (isUdayaTithi && spansAcrossMidnightStart) {
      transitionNote = 'Began before midnight and prevails at local sunrise (Udaya Tithi).';
    } else if (isUdayaTithi) {
      transitionNote = 'Prevails at local sunrise (Udaya Tithi) and transitions later today.';
    } else if (sunriseMs !== null && snap.endMs <= sunriseMs) {
      transitionNote = 'Active after midnight and ends before local sunrise.';
    } else if (sunriseMs !== null && snap.startMs > sunriseMs && snap.endMs < dayEndUtcMs) {
      transitionNote = 'Begins and ends within this calendar day after sunrise (Kshaya / brief span).';
    } else if (sunriseMs !== null && snap.startMs > sunriseMs) {
      transitionNote = 'Begins after local sunrise and continues into the next day.';
    } else {
      transitionNote = 'Active during the selected local civil day.';
    }

    entries.push({
      index: snap.index,
      tithiNumberInPaksha: snap.tithiNumberInPaksha,
      name: snap.name,
      fullName: snap.fullName,
      paksha: snap.paksha,
      pakshaShort: snap.pakshaShort,
      startUtc: snap.startUtc,
      endUtc: snap.endUtc,
      startMs: snap.startMs,
      endMs: snap.endMs,
      startTimeFormatted: snap.startTimeFormatted,
      endTimeFormatted: snap.endTimeFormatted,
      durationFormatted: snap.durationFormatted,
      isUdayaTithi,
      isCurrentNow,
      spansAcrossMidnightStart,
      spansAcrossMidnightEnd,
      transitionNote,
    });

    if (snap.endMs >= dayEndUtcMs) {
      break;
    }
    cursorMs = snap.endMs + 2_000;
  }

  return entries;
}

/**
 * Dynamically updates live status, remaining countdown, and timeline active indicator
 * at `nowMs` in the selected city's IANA timezone without re-running planetary ephemeris.
 *
 * Strictly enforces:
 *  - Past and future calendar dates NEVER show `Currently Running`.
 *  - Uses `report.location.timezoneId`, never the browser's timezone.
 */
export function evaluateLiveTithiState(
  report: TodayTithiReport,
  nowMs: number = Date.now()
): TodayTithiReport {
  const { timezoneId, city } = report.location;
  const dateStr = report.dateInfo.date;
  const todayInZone = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const isTodayInLocation = dateStr === todayInZone;
  const isPastDate = dateStr < todayInZone;
  const isFutureDate = dateStr > todayInZone;

  const referenceUtc = new Date(nowMs).toISOString();
  const referenceLocalFormatted = formatTimeInZone(nowMs, timezoneId, undefined, true);

  let liveStatus: TithiLiveEvaluation;
  let updatedPrimary = report.primaryTithi;
  let updatedCurrentMoment = report.currentMomentTithi;

  if (!isTodayInLocation) {
    liveStatus = {
      status: isPastDate ? 'Completed' : 'Upcoming',
      isCurrentlyRunning: false,
      remainingMs: null,
      remainingFormatted: null,
      countdownLabel: null,
      referenceUtc,
      referenceLocalFormatted,
      needsRecalculation: false,
      note: isPastDate
        ? `Showing the historical Udaya (Sunrise) Tithi for ${report.dateInfo.civilDateFormatted} in ${city}.`
        : `Showing the upcoming Udaya (Sunrise) Tithi for ${report.dateInfo.civilDateFormatted} in ${city}.`,
    };
  } else {
    const active = report.currentMomentTithi ?? report.primaryTithi;
    if (nowMs >= active.startMs && nowMs < active.endMs) {
      const remainingMs = Math.max(0, active.endMs - nowMs);
      const remainingExact = formatDurationExact(remainingMs);
      liveStatus = {
        status: 'Currently Running',
        isCurrentlyRunning: true,
        remainingMs,
        remainingFormatted: remainingExact,
        countdownLabel: 'Ends in',
        referenceUtc,
        referenceLocalFormatted,
        needsRecalculation: false,
        note: `${active.fullName} is currently running in ${city} (${timezoneId}) and transitions to ${active.nextFullName} at ${active.endTimeFormatted}.`,
      };
      updatedPrimary = {
        ...active,
        remainingMs,
        remainingFormatted: remainingExact,
        referenceUtc,
        referenceLocalFormatted,
      };
      updatedCurrentMoment = updatedPrimary;
    } else if (nowMs < active.startMs) {
      const remainingMs = Math.max(0, active.startMs - nowMs);
      const remainingExact = formatDurationExact(remainingMs);
      liveStatus = {
        status: 'Upcoming',
        isCurrentlyRunning: false,
        remainingMs,
        remainingFormatted: remainingExact,
        countdownLabel: 'Starts in',
        referenceUtc,
        referenceLocalFormatted,
        needsRecalculation: true,
        note: `${active.fullName} begins at ${active.startTimeFormatted} (${timezoneId}).`,
      };
    } else {
      liveStatus = {
        status: 'Completed',
        isCurrentlyRunning: false,
        remainingMs: 0,
        remainingFormatted: '0m 00s',
        countdownLabel: null,
        referenceUtc,
        referenceLocalFormatted,
        needsRecalculation: true,
        note: `${active.fullName} has concluded and transitioned to ${active.nextFullName}. Refreshing to the active Tithi.`,
      };
    }
  }

  const dayTithiTimeline = report.dayTithiTimeline.map((item) => ({
    ...item,
    isCurrentNow: isTodayInLocation && nowMs >= item.startMs && nowMs < item.endMs,
  }));

  return {
    ...report,
    dateInfo: {
      ...report.dateInfo,
      isTodayInLocation,
      isPastDate,
      isFutureDate,
    },
    primaryTithi: updatedPrimary,
    currentMomentTithi: isTodayInLocation ? updatedCurrentMoment : null,
    dayTithiTimeline,
    liveStatus,
  };
}

/**
 * Primary Automatic Today Tithi Calculation Function.
 * Reuses `calculateTodayPanchang` so Sunrise/Sunset, Moonrise/Moonset, Panchang summary,
 * Maas/Samvat/Ritu/Ayan, and Tithi boundaries remain 100% consistent across ASTRO MILAAN.
 */
export function calculateTodayTithi(query: TithiQuery = {}): TodayTithiReport {
  const nowMs =
    typeof query.referenceUtcMs === 'number' && Number.isFinite(query.referenceUtcMs)
      ? query.referenceUtcMs
      : Date.now();

  const panchang = calculateTodayPanchang({
    date: query.date,
    city: query.city,
    state: query.state,
    country: query.country,
    lat: query.lat,
    lng: query.lng,
    timezoneId: query.timezoneId,
    isStateEstimate: query.isStateEstimate,
    locationPrecisionNote: query.locationPrecisionNote,
    referenceUtcMs: nowMs,
  });

  const { timezoneId } = panchang.location;
  const dateStr = panchang.dateInfo.date;
  const todayInZone = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const isTodayInLocation = dateStr === todayInZone;
  const isPastDate = dateStr < todayInZone;
  const isFutureDate = dateStr > todayInZone;

  const dayStartUtcMs = getLocalMidnightUtcMs(dateStr, timezoneId);
  const dayEndUtcMs = getLocalMidnightUtcMs(shiftDateString(dateStr, 1), timezoneId);

  const sunriseMs = panchang.sunMoonTimings.sunriseUtc
    ? Date.parse(panchang.sunMoonTimings.sunriseUtc)
    : null;

  // 1. Sunrise (Udaya) Tithi prevailing at local sunrise on the selected civil date
  const sunriseTithi =
    sunriseMs !== null
      ? computeTithiSnapshotAtInstant(sunriseMs, timezoneId, dateStr)
      : null;

  // 2. Current Moment Tithi (computed when viewing Today, or when explicit referenceUtcMs is inside this civil day)
  const isExplicitRefInsideDay =
    typeof query.referenceUtcMs === 'number' &&
    query.referenceUtcMs >= dayStartUtcMs &&
    query.referenceUtcMs < dayEndUtcMs;
  const currentMomentTithi =
    isTodayInLocation || isExplicitRefInsideDay
      ? computeTithiSnapshotAtInstant(nowMs, timezoneId, dateStr)
      : null;

  // 3. Selected Calendar Date Primary Tithi & explicit basis distinction
  let primaryTithi: TithiDetailSnapshot;
  let primaryTithiBasis: TodayTithiReport['primaryTithiBasis'];
  let primaryTithiBasisLabel: string;

  if (isTodayInLocation && currentMomentTithi) {
    primaryTithi = currentMomentTithi;
    primaryTithiBasis = 'current_moment';
    primaryTithiBasisLabel = `Current Moment Tithi (Live in ${panchang.location.city})`;
  } else if (sunriseTithi) {
    primaryTithi = sunriseTithi;
    primaryTithiBasis = 'selected_date_sunrise';
    primaryTithiBasisLabel = `Selected Calendar Date — Udaya Tithi at Local Sunrise (${panchang.sunMoonTimings.sunriseFormatted})`;
  } else {
    // Polar day/night fallback: 06:00 AM local reference
    primaryTithi = computeTithiSnapshotAtInstant(dayStartUtcMs + 6 * 3600_000, timezoneId, dateStr);
    primaryTithiBasis = 'selected_date_polar_fallback';
    primaryTithiBasisLabel = 'Selected Calendar Date — 06:00 AM Local Reference (No Sunrise)';
  }

  const differsFromSunriseTithi = Boolean(
    currentMomentTithi && sunriseTithi && currentMomentTithi.index !== sunriseTithi.index
  );

  // Full civil-day Tithi transition timeline (handles pre-sunrise, post-sunset, midnight crossings, Kshaya/Vriddhi)
  const dayTithiTimeline = computeDayTithiTimeline({
    dayStartUtcMs,
    dayEndUtcMs,
    sunriseMs,
    timezoneId,
    dateStr,
    isTodayInLocation,
    nowMs,
  });

  const summaryTithiMeta = formatFullTithiName(panchang.panchangElements.tithi.index);

  const baseReport: TodayTithiReport = {
    engineVersion: TITHI_ENGINE_VERSION,
    generatedAtUtc: new Date(nowMs).toISOString(),
    location: panchang.location,
    dateInfo: {
      date: dateStr,
      isTodayInLocation,
      isPastDate,
      isFutureDate,
      civilWeekday: panchang.dateInfo.civilWeekday,
      civilWeekdayIndex: panchang.dateInfo.civilWeekdayIndex,
      civilDateFormatted: panchang.dateInfo.civilDateFormatted,
      hinduVaar: panchang.dateInfo.hinduVaar,
      hinduVaarLord: panchang.dateInfo.hinduVaarLord,
      ayanamshaName: panchang.dateInfo.ayanamshaName,
      ayanamshaValue: panchang.dateInfo.ayanamshaValue,
    },
    primaryTithi,
    primaryTithiBasis,
    primaryTithiBasisLabel,
    currentMomentTithi: isTodayInLocation ? currentMomentTithi : null,
    sunriseTithi,
    sunriseTithiUnavailableReason:
      sunriseTithi === null
        ? panchang.sunMoonTimings.sunUnavailableReason ||
          'Local sunrise does not occur on this date due to polar day/night conditions.'
        : undefined,
    differsFromSunriseTithi,
    dayTithiTimeline,
    liveStatus: {
      status: isTodayInLocation ? 'Currently Running' : isPastDate ? 'Completed' : 'Upcoming',
      isCurrentlyRunning: isTodayInLocation,
      remainingMs: isTodayInLocation ? primaryTithi.remainingMs : null,
      remainingFormatted: isTodayInLocation ? formatDurationExact(primaryTithi.remainingMs) : null,
      countdownLabel: isTodayInLocation ? 'Ends in' : null,
      referenceUtc: new Date(nowMs).toISOString(),
      referenceLocalFormatted: formatTimeInZone(nowMs, timezoneId, undefined, true),
      needsRecalculation: false,
      note: '',
    },
    panchangSummary: {
      tithi: {
        name: summaryTithiMeta.name,
        fullName: summaryTithiMeta.fullName,
        paksha: summaryTithiMeta.paksha,
        startUtc: panchang.panchangElements.tithi.startUtc,
        endUtc: panchang.panchangElements.tithi.endUtc,
        startTimeFormatted: panchang.panchangElements.tithi.startTimeFormatted,
        endTimeFormatted: panchang.panchangElements.tithi.endTimeFormatted,
        nextName: panchang.panchangElements.tithi.nextName || primaryTithi.nextName,
      },
      vaar: {
        hinduVaar: panchang.panchangElements.vaar.hinduVaar,
        lord: panchang.panchangElements.vaar.lord,
        civilWeekday: panchang.panchangElements.vaar.civilWeekday,
      },
      nakshatra: {
        name: panchang.panchangElements.nakshatra.name,
        pada: panchang.panchangElements.nakshatra.pada,
        startUtc: panchang.panchangElements.nakshatra.startUtc,
        endUtc: panchang.panchangElements.nakshatra.endUtc,
        endTimeFormatted: panchang.panchangElements.nakshatra.endTimeFormatted,
        nextName: panchang.panchangElements.nakshatra.nextName,
      },
      yoga: {
        name: panchang.panchangElements.yoga.name,
        startUtc: panchang.panchangElements.yoga.startUtc,
        endUtc: panchang.panchangElements.yoga.endUtc,
        endTimeFormatted: panchang.panchangElements.yoga.endTimeFormatted,
        nextName: panchang.panchangElements.yoga.nextName,
      },
      karana: {
        name: panchang.panchangElements.karana.name,
        karanaType: panchang.panchangElements.karana.karanaType,
        startUtc: panchang.panchangElements.karana.startUtc,
        endUtc: panchang.panchangElements.karana.endUtc,
        endTimeFormatted: panchang.panchangElements.karana.endTimeFormatted,
        nextName: panchang.panchangElements.karana.nextName,
      },
      paksha: summaryTithiMeta.paksha,
    },
    calendarDetails: panchang.calendarDetails,
    sunMoonTimings: {
      sunriseUtc: panchang.sunMoonTimings.sunriseUtc,
      sunriseFormatted: panchang.sunMoonTimings.sunriseUtc
        ? panchang.sunMoonTimings.sunriseFormatted
        : 'No Sunrise',
      sunsetUtc: panchang.sunMoonTimings.sunsetUtc,
      sunsetFormatted: panchang.sunMoonTimings.sunsetUtc
        ? panchang.sunMoonTimings.sunsetFormatted
        : 'No Sunset',
      moonriseUtc: panchang.sunMoonTimings.moonriseUtc,
      moonriseFormatted: panchang.sunMoonTimings.moonriseUtc
        ? panchang.sunMoonTimings.moonriseFormatted
        : 'No Moonrise',
      moonsetUtc: panchang.sunMoonTimings.moonsetUtc,
      moonsetFormatted: panchang.sunMoonTimings.moonsetUtc
        ? panchang.sunMoonTimings.moonsetFormatted
        : 'No Moonset',
      sunUnavailableReason: panchang.sunMoonTimings.sunUnavailableReason,
      moonUnavailableNote: panchang.sunMoonTimings.moonUnavailableNote,
    },
  };

  return evaluateLiveTithiState(baseReport, nowMs);
}
