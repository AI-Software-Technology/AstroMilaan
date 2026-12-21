/**
 * ASTRO MILAAN — Automatic Vedic Choghadiya Calculation Engine
 *
 * Reuses the existing Today Panchang / Free Kundli astronomical stack:
 *  - astronomy-engine via `searchBodyEventInWindow` (exact local Sunrise, Sunset, Moonrise, Moonset)
 *  - src/utils/panchang/panchangEngine.ts (DST-safe IANA local midnight, date shifting, formatting)
 *  - src/utils/kundli/timezone.ts (IANA timezone validation & UTC offset lookup)
 *
 * Mathematical & Traditional Rules:
 *  - Day Choghadiya: 8 equal divisions from local Sunrise to local Sunset.
 *  - Night Choghadiya: 8 equal divisions from local Sunset to the following local Sunrise.
 *  - Internal boundaries preserve full millisecond precision (zero accumulated rounding drift).
 *  - Canonical 7-name planetary cycle:
 *      [Udveg (Sun), Chal (Venus), Labh (Mercury), Amrit (Moon), Kaal (Saturn), Shubh (Jupiter), Rog (Mars)]
 *  - Daytime sequence starts with the weekday lord and steps +1 mod 7 for slots 1..8.
 *  - Nighttime sequence starts at (dayStart + 5) mod 7 (1st night Hora lord) and steps +5 mod 7 (-2 mod 7) for slots 1..8.
 */

import * as Astronomy from 'astronomy-engine';
import {
  formatCivilDateLong,
  formatDurationMs,
  formatTimeInZone,
  getLocalDateStringInZone,
  getLocalMidnightUtcMs,
  isValidIsoDate,
  searchBodyEventInWindow,
  shiftDateString,
} from './panchangEngine';
import {
  formatUtcOffset,
  getUtcOffsetMinutesAtInstant,
  isValidIanaTimezone,
  resolveIanaTimezone,
} from '../kundli/timezone';
import { DEFAULT_PANCHANG_CITY } from '../../data/panchangCities';

export const CHOGHADIYA_ENGINE_VERSION = '2026.1';

export type ChoghadiyaName =
  | 'Udveg'
  | 'Chal'
  | 'Labh'
  | 'Amrit'
  | 'Kaal'
  | 'Shubh'
  | 'Rog';

export type ChoghadiyaClassification = 'Good' | 'Neutral' | 'Bad' | 'Evil';

export type ChoghadiyaPeriodStatus = 'Currently Running' | 'Upcoming' | 'Completed';

export interface ChoghadiyaMetadata {
  key: ChoghadiyaName;
  name: ChoghadiyaName;
  displayName: string;
  classification: ChoghadiyaClassification;
  rulingPlanet: string;
  sanskritPlanet: string;
  briefTheme: string;
}

/**
 * Canonical 7-name planetary Choghadiya cycle (Chaldean descending speed order):
 * Sun -> Venus -> Mercury -> Moon -> Saturn -> Jupiter -> Mars
 */
export const CHOGHADIYA_CANONICAL_CYCLE: readonly ChoghadiyaName[] = [
  'Udveg',
  'Chal',
  'Labh',
  'Amrit',
  'Kaal',
  'Shubh',
  'Rog',
] as const;

export const CHOGHADIYA_METADATA: Record<ChoghadiyaName, ChoghadiyaMetadata> = {
  Udveg: {
    key: 'Udveg',
    name: 'Udveg',
    displayName: 'Udveg',
    classification: 'Bad',
    rulingPlanet: 'Sun',
    sanskritPlanet: 'Surya',
    briefTheme: 'Associated with restlessness; traditionally referenced for administrative or government tasks.',
  },
  Chal: {
    key: 'Chal',
    name: 'Chal',
    displayName: 'Chal / Char',
    classification: 'Neutral',
    rulingPlanet: 'Venus',
    sanskritPlanet: 'Shukra',
    briefTheme: 'Associated with movement, journeys, and flexible day-to-day activities.',
  },
  Labh: {
    key: 'Labh',
    name: 'Labh',
    displayName: 'Labh',
    classification: 'Good',
    rulingPlanet: 'Mercury',
    sanskritPlanet: 'Budha',
    briefTheme: 'Traditionally linked with learning, commerce, intellectual pursuits, and constructive gains.',
  },
  Amrit: {
    key: 'Amrit',
    name: 'Amrit',
    displayName: 'Amrit',
    classification: 'Good',
    rulingPlanet: 'Moon',
    sanskritPlanet: 'Chandra',
    briefTheme: 'Traditionally regarded as highly favourable for auspicious beginnings and spiritual practices.',
  },
  Kaal: {
    key: 'Kaal',
    name: 'Kaal',
    displayName: 'Kaal',
    classification: 'Evil',
    rulingPlanet: 'Saturn',
    sanskritPlanet: 'Shani',
    briefTheme: 'Traditionally avoided for major new beginnings; associated with discipline and caution.',
  },
  Shubh: {
    key: 'Shubh',
    name: 'Shubh',
    displayName: 'Shubh',
    classification: 'Good',
    rulingPlanet: 'Jupiter',
    sanskritPlanet: 'Guru',
    briefTheme: 'Traditionally favoured for ceremonies, partnerships, learning, and auspicious milestones.',
  },
  Rog: {
    key: 'Rog',
    name: 'Rog',
    displayName: 'Rog',
    classification: 'Evil',
    rulingPlanet: 'Mars',
    sanskritPlanet: 'Mangal',
    briefTheme: 'Traditionally approached with caution due to its association with friction or obstacles.',
  },
};

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/**
 * Starting index in CHOGHADIYA_CANONICAL_CYCLE for each weekday (0=Sunday .. 6=Saturday).
 * Day starts with the weekday's ruling planet:
 *   Sun(0)->Udveg(0), Mon(1)->Amrit(3), Tue(2)->Rog(6), Wed(3)->Labh(2),
 *   Thu(4)->Shubh(5), Fri(5)->Chal(1), Sat(6)->Kaal(4)
 */
export const DAY_WEEKDAY_START_INDEX: readonly number[] = [0, 3, 6, 2, 5, 1, 4] as const;

/**
 * Night starting index for each weekday (0=Sunday .. 6=Saturday).
 * Equals (DAY_WEEKDAY_START_INDEX[wd] + 5) % 7 (the 1st Night Hora lord at sunset):
 *   Sun(0)->Shubh(5), Mon(1)->Chal(1), Tue(2)->Kaal(4), Wed(3)->Udveg(0),
 *   Thu(4)->Amrit(3), Fri(5)->Rog(6), Sat(6)->Labh(2)
 */
export const NIGHT_WEEKDAY_START_INDEX: readonly number[] = [5, 1, 4, 0, 3, 6, 2] as const;

export function getDayChoghadiyaSequence(weekdayIndex: number): ChoghadiyaName[] {
  const wd = ((weekdayIndex % 7) + 7) % 7;
  const startIdx = DAY_WEEKDAY_START_INDEX[wd];
  const seq: ChoghadiyaName[] = [];
  for (let i = 0; i < 8; i++) {
    seq.push(CHOGHADIYA_CANONICAL_CYCLE[(startIdx + i) % 7]);
  }
  return seq;
}

export function getNightChoghadiyaSequence(weekdayIndex: number): ChoghadiyaName[] {
  const wd = ((weekdayIndex % 7) + 7) % 7;
  const startIdx = NIGHT_WEEKDAY_START_INDEX[wd];
  const seq: ChoghadiyaName[] = [];
  for (let i = 0; i < 8; i++) {
    seq.push(CHOGHADIYA_CANONICAL_CYCLE[(startIdx + i * 5) % 7]);
  }
  return seq;
}

export interface ChoghadiyaPeriod {
  index: number; // 1..8
  span: 'day' | 'night' | 'pre-sunrise-night';
  name: ChoghadiyaName;
  displayName: string;
  classification: ChoghadiyaClassification;
  rulingPlanet: string;
  sanskritPlanet: string;
  startUtc: string;
  endUtc: string;
  startMs: number;
  endMs: number;
  startTimeFormatted: string;
  endTimeFormatted: string;
  startTimeWithSeconds: string;
  endTimeWithSeconds: string;
  durationMs: number;
  durationFormatted: string;
  startsNextDay: boolean;
  endsNextDay: boolean;
  crossesMidnight: boolean;
  status: ChoghadiyaPeriodStatus;
  isActive: boolean;
}

export interface CurrentChoghadiyaSummary {
  isLive: boolean;
  status: ChoghadiyaPeriodStatus | 'Unavailable';
  span: 'day' | 'night' | 'pre-sunrise-night' | null;
  period: ChoghadiyaPeriod | null;
  nextPeriod: ChoghadiyaPeriod | null;
  remainingMs: number | null;
  remainingFormatted: string | null;
  referenceUtc: string;
  referenceLocalFormatted: string;
  note: string;
}

export interface ChoghadiyaQuery {
  /** Local civil date in YYYY-MM-DD (defaults to today in the selected city's timezone) */
  date?: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
  timezoneId?: string;
  /** Optional UTC timestamp in ms for deterministic testing or live status evaluation */
  referenceUtcMs?: number;
}

export interface ChoghadiyaReport {
  engineVersion: string;
  generatedAtUtc: string;
  location: {
    city: string;
    state: string;
    country: string;
    lat: number;
    lng: number;
    timezoneId: string;
    utcOffsetMinutes: number;
    utcOffsetFormatted: string;
  };
  dateInfo: {
    date: string;
    nextDate: string;
    isTodayInLocation: boolean;
    isPastDate: boolean;
    isFutureDate: boolean;
    civilWeekday: string;
    civilWeekdayIndex: number;
    civilDateFormatted: string;
    nextDateFormattedShort: string;
  };
  sunMoonTimings: {
    sunriseUtc: string | null;
    sunriseFormatted: string;
    sunsetUtc: string | null;
    sunsetFormatted: string;
    nextSunriseUtc: string | null;
    nextSunriseFormatted: string;
    moonriseUtc: string | null;
    moonriseFormatted: string;
    moonsetUtc: string | null;
    moonsetFormatted: string;
    sunUnavailableReason?: string;
    moonUnavailableNote?: string;
  };
  durations: {
    dayAvailable: boolean;
    dayTotalMs: number | null;
    dayTotalFormatted: string;
    dayPeriodMs: number | null;
    dayPeriodFormatted: string;
    dayUnavailableReason?: string;
    nightAvailable: boolean;
    nightTotalMs: number | null;
    nightTotalFormatted: string;
    nightPeriodMs: number | null;
    nightPeriodFormatted: string;
    nightUnavailableReason?: string;
  };
  dayChoghadiya: ChoghadiyaPeriod[];
  nightChoghadiya: ChoghadiyaPeriod[];
  /**
   * Internal pre-sunrise night periods (previous sunset -> today's sunrise) used solely to resolve
   * the live active Choghadiya when a user visits between local midnight and sunrise on Today.
   */
  preSunriseNightChoghadiya: ChoghadiyaPeriod[];
  currentChoghadiya: CurrentChoghadiyaSummary;
}

export function formatDurationExact(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0m 00s';
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

function buildPeriodsForSpan(params: {
  span: 'day' | 'night' | 'pre-sunrise-night';
  sequence: ChoghadiyaName[];
  spanStartMs: number;
  spanEndMs: number;
  timezoneId: string;
  referenceDateStr: string;
}): ChoghadiyaPeriod[] {
  const { span, sequence, spanStartMs, spanEndMs, timezoneId, referenceDateStr } = params;
  const totalMs = spanEndMs - spanStartMs;
  if (totalMs <= 0) return [];

  const periods: ChoghadiyaPeriod[] = [];
  for (let i = 0; i < 8; i++) {
    const startMs = Math.round(spanStartMs + (i * totalMs) / 8);
    const endMs = Math.round(spanStartMs + ((i + 1) * totalMs) / 8);
    const durationMs = Math.max(0, endMs - startMs);
    const key = sequence[i];
    const meta = CHOGHADIYA_METADATA[key];

    const startLocalDate = getLocalDateStringInZone(new Date(startMs), timezoneId);
    const endLocalDate = getLocalDateStringInZone(new Date(endMs), timezoneId);

    periods.push({
      index: i + 1,
      span,
      name: meta.name,
      displayName: meta.displayName,
      classification: meta.classification,
      rulingPlanet: meta.rulingPlanet,
      sanskritPlanet: meta.sanskritPlanet,
      startUtc: new Date(startMs).toISOString(),
      endUtc: new Date(endMs).toISOString(),
      startMs,
      endMs,
      startTimeFormatted: formatTimeInZone(startMs, timezoneId, referenceDateStr, false),
      endTimeFormatted: formatTimeInZone(endMs, timezoneId, referenceDateStr, false),
      startTimeWithSeconds: formatTimeInZone(startMs, timezoneId, referenceDateStr, true),
      endTimeWithSeconds: formatTimeInZone(endMs, timezoneId, referenceDateStr, true),
      durationMs,
      durationFormatted: formatDurationMs(durationMs),
      startsNextDay: startLocalDate > referenceDateStr,
      endsNextDay: endLocalDate > referenceDateStr,
      crossesMidnight: startLocalDate !== endLocalDate,
      status: 'Upcoming',
      isActive: false,
    });
  }
  return periods;
}

/**
 * Re-evaluates the live status (`Currently Running` / `Upcoming` / `Completed`),
 * active highlight, and remaining countdown of a ChoghadiyaReport at any timestamp `nowMs`.
 *
 * Strictly enforces:
 *  - Active period is ONLY marked `Currently Running` when `report.dateInfo.date` equals
 *    today's local calendar date in `report.location.timezoneId`.
 *  - Historical dates mark all slots `Completed` with `isLive: false`.
 *  - Future dates mark all slots `Upcoming` with `isLive: false`.
 */
export function evaluateLiveChoghadiyaState(
  report: ChoghadiyaReport,
  nowMs: number = Date.now()
): ChoghadiyaReport {
  const { timezoneId } = report.location;
  const dateStr = report.dateInfo.date;
  const todayInZone = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const isTodayInLocation = dateStr === todayInZone;
  const isPastDate = dateStr < todayInZone;
  const isFutureDate = dateStr > todayInZone;

  const referenceLocalFormatted = formatTimeInZone(nowMs, timezoneId, undefined, true);
  const referenceUtc = new Date(nowMs).toISOString();

  const updatePeriodStatus = (p: ChoghadiyaPeriod): ChoghadiyaPeriod => {
    if (!isTodayInLocation) {
      return {
        ...p,
        status: isPastDate ? 'Completed' : 'Upcoming',
        isActive: false,
      };
    }
    if (nowMs >= p.startMs && nowMs < p.endMs) {
      return { ...p, status: 'Currently Running', isActive: true };
    }
    if (nowMs >= p.endMs) {
      return { ...p, status: 'Completed', isActive: false };
    }
    return { ...p, status: 'Upcoming', isActive: false };
  };

  const dayChoghadiya = report.dayChoghadiya.map(updatePeriodStatus);
  const nightChoghadiya = report.nightChoghadiya.map(updatePeriodStatus);
  const preSunriseNightChoghadiya = report.preSunriseNightChoghadiya.map(updatePeriodStatus);

  let currentChoghadiya: CurrentChoghadiyaSummary;

  if (!isTodayInLocation) {
    currentChoghadiya = {
      isLive: false,
      status: isPastDate ? 'Completed' : 'Upcoming',
      span: null,
      period: null,
      nextPeriod: null,
      remainingMs: null,
      remainingFormatted: null,
      referenceUtc,
      referenceLocalFormatted,
      note: isPastDate
        ? `Showing historical Choghadiya timings for ${report.dateInfo.civilDateFormatted}. No period is currently running for a past date.`
        : `Showing upcoming Choghadiya timings for ${report.dateInfo.civilDateFormatted}. Live status activates automatically on that date in ${report.location.city}.`,
    };
  } else {
    const activeDayIdx = dayChoghadiya.findIndex((p) => p.isActive);
    const activeNightIdx = nightChoghadiya.findIndex((p) => p.isActive);
    const activePreSunriseIdx = preSunriseNightChoghadiya.findIndex((p) => p.isActive);

    if (activeDayIdx >= 0) {
      const active = dayChoghadiya[activeDayIdx];
      const nextPeriod =
        activeDayIdx + 1 < dayChoghadiya.length
          ? dayChoghadiya[activeDayIdx + 1]
          : nightChoghadiya[0] ?? null;
      const remainingMs = Math.max(0, active.endMs - nowMs);
      currentChoghadiya = {
        isLive: true,
        status: 'Currently Running',
        span: 'day',
        period: active,
        nextPeriod,
        remainingMs,
        remainingFormatted: formatDurationExact(remainingMs),
        referenceUtc,
        referenceLocalFormatted,
        note: `Day Choghadiya #${active.index} of 8 is active in ${report.location.city} (${timezoneId}).`,
      };
    } else if (activeNightIdx >= 0) {
      const active = nightChoghadiya[activeNightIdx];
      const nextPeriod =
        activeNightIdx + 1 < nightChoghadiya.length ? nightChoghadiya[activeNightIdx + 1] : null;
      const remainingMs = Math.max(0, active.endMs - nowMs);
      currentChoghadiya = {
        isLive: true,
        status: 'Currently Running',
        span: 'night',
        period: active,
        nextPeriod,
        remainingMs,
        remainingFormatted: formatDurationExact(remainingMs),
        referenceUtc,
        referenceLocalFormatted,
        note: `Night Choghadiya #${active.index} of 8 is active in ${report.location.city} (${timezoneId}).`,
      };
    } else if (activePreSunriseIdx >= 0) {
      const active = preSunriseNightChoghadiya[activePreSunriseIdx];
      const nextPeriod =
        activePreSunriseIdx + 1 < preSunriseNightChoghadiya.length
          ? preSunriseNightChoghadiya[activePreSunriseIdx + 1]
          : dayChoghadiya[0] ?? null;
      const remainingMs = Math.max(0, active.endMs - nowMs);
      currentChoghadiya = {
        isLive: true,
        status: 'Currently Running',
        span: 'pre-sunrise-night',
        period: active,
        nextPeriod,
        remainingMs,
        remainingFormatted: formatDurationExact(remainingMs),
        referenceUtc,
        referenceLocalFormatted,
        note: `Pre-sunrise period (previous Vedic night, before today's sunrise at ${report.sunMoonTimings.sunriseFormatted}). Today's daytime Choghadiya begins at sunrise.`,
      };
    } else {
      currentChoghadiya = {
        isLive: false,
        status: 'Unavailable',
        span: null,
        period: null,
        nextPeriod: dayChoghadiya[0] ?? nightChoghadiya[0] ?? null,
        remainingMs: null,
        remainingFormatted: null,
        referenceUtc,
        referenceLocalFormatted,
        note:
          report.sunMoonTimings.sunUnavailableReason ||
          'Sunrise or sunset boundaries are unavailable for live Choghadiya calculation at this coordinate on this date.',
      };
    }
  }

  return {
    ...report,
    dateInfo: {
      ...report.dateInfo,
      isTodayInLocation,
      isPastDate,
      isFutureDate,
    },
    dayChoghadiya,
    nightChoghadiya,
    preSunriseNightChoghadiya,
    currentChoghadiya,
  };
}

/**
 * Primary Automatic Choghadiya Calculation Function.
 * Dynamically computes Sunrise, Sunset, Next Sunrise, Moonrise, Moonset,
 * 8 Day Choghadiya periods, 8 Night Choghadiya periods, and live status.
 */
export function calculateChoghadiya(query: ChoghadiyaQuery = {}): ChoghadiyaReport {
  const lat = typeof query.lat === 'number' && Number.isFinite(query.lat) ? query.lat : DEFAULT_PANCHANG_CITY.lat;
  const lng = typeof query.lng === 'number' && Number.isFinite(query.lng) ? query.lng : DEFAULT_PANCHANG_CITY.lng;

  if (lat < -90 || lat > 90) {
    throw new Error('Latitude must be between -90 and 90 degrees.');
  }
  if (lng < -180 || lng > 180) {
    throw new Error('Longitude must be between -180 and 180 degrees.');
  }

  const timezoneId =
    query.timezoneId && isValidIanaTimezone(query.timezoneId)
      ? query.timezoneId
      : resolveIanaTimezone(lat, lng, query.timezoneId);

  const nowMs =
    typeof query.referenceUtcMs === 'number' && Number.isFinite(query.referenceUtcMs)
      ? query.referenceUtcMs
      : Date.now();

  const todayInZone = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const dateStr = query.date && query.date.trim() ? query.date.trim() : todayInZone;

  if (!isValidIsoDate(dateStr)) {
    throw new Error('Date must be a valid YYYY-MM-DD calendar date between 1800 and 2200.');
  }

  const city = (query.city || DEFAULT_PANCHANG_CITY.name).trim();
  const state = (
    query.state ?? (city.toLowerCase() === DEFAULT_PANCHANG_CITY.name.toLowerCase() ? DEFAULT_PANCHANG_CITY.state : '')
  ).trim();
  const country = (query.country || DEFAULT_PANCHANG_CITY.country).trim();

  // Exact DST-safe local civil day windows
  const prevDateStr = shiftDateString(dateStr, -1);
  const nextDateStr = shiftDateString(dateStr, 1);
  const afterNextDateStr = shiftDateString(dateStr, 2);

  const prevDayStartUtcMs = getLocalMidnightUtcMs(prevDateStr, timezoneId);
  const dayStartUtcMs = getLocalMidnightUtcMs(dateStr, timezoneId);
  const dayEndUtcMs = getLocalMidnightUtcMs(nextDateStr, timezoneId);
  const nextDayEndUtcMs = getLocalMidnightUtcMs(afterNextDateStr, timezoneId);

  // Astronomical rise/set events strictly inside their local civil dates
  const sunriseMs = searchBodyEventInWindow(Astronomy.Body.Sun, +1, lat, lng, dayStartUtcMs, dayEndUtcMs);
  const sunsetMs = searchBodyEventInWindow(Astronomy.Body.Sun, -1, lat, lng, dayStartUtcMs, dayEndUtcMs);
  const nextSunriseMs = searchBodyEventInWindow(Astronomy.Body.Sun, +1, lat, lng, dayEndUtcMs, nextDayEndUtcMs);
  const prevSunsetMs = searchBodyEventInWindow(Astronomy.Body.Sun, -1, lat, lng, prevDayStartUtcMs, dayStartUtcMs);

  const moonriseMs = searchBodyEventInWindow(Astronomy.Body.Moon, +1, lat, lng, dayStartUtcMs, dayEndUtcMs);
  const moonsetMs = searchBodyEventInWindow(Astronomy.Body.Moon, -1, lat, lng, dayStartUtcMs, dayEndUtcMs);

  // Weekday for the selected civil date
  const [yNum, mNum, dNum] = dateStr.split('-').map(Number);
  const civilWeekdayIndex = new Date(Date.UTC(yNum, mNum - 1, dNum)).getUTCDay();
  const civilWeekday = WEEKDAY_NAMES[civilWeekdayIndex];
  const prevWeekdayIndex = (civilWeekdayIndex + 6) % 7;

  const offsetProbeMs = sunriseMs ?? dayStartUtcMs + 12 * 3600_000;
  const utcOffsetMinutes = getUtcOffsetMinutesAtInstant(new Date(offsetProbeMs), timezoneId);

  // Daytime span: Sunrise -> Sunset
  const dayAvailable = sunriseMs !== null && sunsetMs !== null && sunsetMs > sunriseMs;
  const dayTotalMs = dayAvailable ? sunsetMs! - sunriseMs! : null;
  const dayPeriodMs = dayAvailable ? dayTotalMs! / 8 : null;

  // Nighttime span: Sunset -> Next Sunrise
  const nightAvailable = sunsetMs !== null && nextSunriseMs !== null && nextSunriseMs > sunsetMs;
  const nightTotalMs = nightAvailable ? nextSunriseMs! - sunsetMs! : null;
  const nightPeriodMs = nightAvailable ? nightTotalMs! / 8 : null;

  // Pre-sunrise night span (previous day's sunset -> today's sunrise) for live early-morning accuracy
  const preSunriseAvailable = prevSunsetMs !== null && sunriseMs !== null && sunriseMs > prevSunsetMs;

  const daySequence = getDayChoghadiyaSequence(civilWeekdayIndex);
  const nightSequence = getNightChoghadiyaSequence(civilWeekdayIndex);
  const prevNightSequence = getNightChoghadiyaSequence(prevWeekdayIndex);

  const dayChoghadiya = dayAvailable
    ? buildPeriodsForSpan({
        span: 'day',
        sequence: daySequence,
        spanStartMs: sunriseMs!,
        spanEndMs: sunsetMs!,
        timezoneId,
        referenceDateStr: dateStr,
      })
    : [];

  const nightChoghadiya = nightAvailable
    ? buildPeriodsForSpan({
        span: 'night',
        sequence: nightSequence,
        spanStartMs: sunsetMs!,
        spanEndMs: nextSunriseMs!,
        timezoneId,
        referenceDateStr: dateStr,
      })
    : [];

  const preSunriseNightChoghadiya = preSunriseAvailable
    ? buildPeriodsForSpan({
        span: 'pre-sunrise-night',
        sequence: prevNightSequence,
        spanStartMs: prevSunsetMs!,
        spanEndMs: sunriseMs!,
        timezoneId,
        referenceDateStr: dateStr,
      })
    : [];

  const nextNoonUtc = getLocalMidnightUtcMs(nextDateStr, timezoneId) + 12 * 3600_000;
  const nextDateFormattedShort = new Intl.DateTimeFormat('en-US', {
    timeZone: timezoneId,
    month: 'short',
    day: 'numeric',
  }).format(new Date(nextNoonUtc));

  const sunUnavailableReason =
    !dayAvailable || !nightAvailable
      ? 'Continuous polar daylight or polar night prevents standard sunrise/sunset Choghadiya division at this latitude on this date.'
      : undefined;

  const moonUnavailableNote =
    moonriseMs === null || moonsetMs === null
      ? 'Because a lunar day averages ~24h 50m (or due to high latitude), Moonrise or Moonset can naturally skip a calendar date.'
      : undefined;

  const baseReport: ChoghadiyaReport = {
    engineVersion: CHOGHADIYA_ENGINE_VERSION,
    generatedAtUtc: new Date(nowMs).toISOString(),
    location: {
      city,
      state,
      country,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      timezoneId,
      utcOffsetMinutes,
      utcOffsetFormatted: formatUtcOffset(utcOffsetMinutes),
    },
    dateInfo: {
      date: dateStr,
      nextDate: nextDateStr,
      isTodayInLocation: dateStr === todayInZone,
      isPastDate: dateStr < todayInZone,
      isFutureDate: dateStr > todayInZone,
      civilWeekday,
      civilWeekdayIndex,
      civilDateFormatted: formatCivilDateLong(dateStr, timezoneId),
      nextDateFormattedShort,
    },
    sunMoonTimings: {
      sunriseUtc: sunriseMs !== null ? new Date(sunriseMs).toISOString() : null,
      sunriseFormatted: sunriseMs !== null ? formatTimeInZone(sunriseMs, timezoneId, dateStr) : 'No Sunrise',
      sunsetUtc: sunsetMs !== null ? new Date(sunsetMs).toISOString() : null,
      sunsetFormatted: sunsetMs !== null ? formatTimeInZone(sunsetMs, timezoneId, dateStr) : 'No Sunset',
      nextSunriseUtc: nextSunriseMs !== null ? new Date(nextSunriseMs).toISOString() : null,
      nextSunriseFormatted:
        nextSunriseMs !== null ? formatTimeInZone(nextSunriseMs, timezoneId, dateStr) : 'No Sunrise',
      moonriseUtc: moonriseMs !== null ? new Date(moonriseMs).toISOString() : null,
      moonriseFormatted: moonriseMs !== null ? formatTimeInZone(moonriseMs, timezoneId, dateStr) : 'No Moonrise',
      moonsetUtc: moonsetMs !== null ? new Date(moonsetMs).toISOString() : null,
      moonsetFormatted: moonsetMs !== null ? formatTimeInZone(moonsetMs, timezoneId, dateStr) : 'No Moonset',
      sunUnavailableReason,
      moonUnavailableNote,
    },
    durations: {
      dayAvailable,
      dayTotalMs,
      dayTotalFormatted: dayTotalMs !== null ? formatDurationMs(dayTotalMs) : 'Unavailable',
      dayPeriodMs,
      dayPeriodFormatted: dayPeriodMs !== null ? formatDurationExact(dayPeriodMs) : 'Unavailable',
      dayUnavailableReason: !dayAvailable
        ? 'Daytime Choghadiya requires both local Sunrise and local Sunset on this date.'
        : undefined,
      nightAvailable,
      nightTotalMs,
      nightTotalFormatted: nightTotalMs !== null ? formatDurationMs(nightTotalMs) : 'Unavailable',
      nightPeriodMs,
      nightPeriodFormatted: nightPeriodMs !== null ? formatDurationExact(nightPeriodMs) : 'Unavailable',
      nightUnavailableReason: !nightAvailable
        ? 'Nighttime Choghadiya requires both local Sunset and the following morning Sunrise.'
        : undefined,
    },
    dayChoghadiya,
    nightChoghadiya,
    preSunriseNightChoghadiya,
    currentChoghadiya: {
      isLive: false,
      status: 'Unavailable',
      span: null,
      period: null,
      nextPeriod: null,
      remainingMs: null,
      remainingFormatted: null,
      referenceUtc: new Date(nowMs).toISOString(),
      referenceLocalFormatted: formatTimeInZone(nowMs, timezoneId, undefined, true),
      note: '',
    },
  };

  return evaluateLiveChoghadiyaState(baseReport, nowMs);
}
