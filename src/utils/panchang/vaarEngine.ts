/**
 * ASTRO MILAAN — Automatic Sunrise-to-Next-Sunrise Today Vaar Calculation Engine
 *
 * Built directly on top of the audited Today Panchang astronomical engine (`panchangEngine.ts`):
 *  - Zero duplicated astronomy, rise/set, ephemeris, or Panchang calculations.
 *  - Implements the authentic Hindu Panchang Vaar rule: sunrise-to-next-sunrise, NOT midnight-to-midnight.
 *  - Before local sunrise on the selected civil date (when viewing Today), preserves the previous
 *    sunrise's Vaar as `activeVaar` while also displaying `selectedDateVaar` separately.
 *  - Transitions cleanly at exact local sunrise and next sunrise across DST, timezones, and midnight rollover.
 *  - Handles polar / no-sunrise latitudes honestly without fabricating sunrise or Vaar boundaries.
 *  - Supports real-time 1-second countdown evaluation via `evaluateLiveVaarState`.
 */

import {
  PanchangReport,
  calculateTodayPanchang,
  formatDurationMs,
  formatTimeInZone,
  getLocalDateStringInZone,
  shiftDateString,
} from './panchangEngine';
import { formatDurationExact } from './choghadiyaEngine';
import { VAAR_GUIDE_BY_INDEX, VaarGuideEntry } from '../../data/todayVaarContent';

export const VAAR_ENGINE_VERSION = '2026.1';

export type VaarLiveStatus = 'Currently Running' | 'Upcoming' | 'Completed' | 'Unavailable';

export interface VaarQuery {
  /** Local civil date YYYY-MM-DD (defaults to Today in the selected city's IANA timezone) */
  date?: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
  timezoneId?: string;
  /** True when coordinates represent a state-level capital estimate rather than an exact city */
  isStateEstimate?: boolean;
  /** Optional disclosure note for state-level representative locations */
  locationPrecisionNote?: string;
  /** Optional UTC timestamp in ms for deterministic testing or live evaluation */
  referenceUtcMs?: number;
}

export interface VaarDetailSummary {
  weekdayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  englishName: string;
  hindiName: string;
  sanskritName: string;
  rulingPlanet: string;
  rulingPlanetSanskrit: string;
  planetSymbol: string;
  deityAssociation: string;
  traditionalColor: string;
  traditionalThemeShort: string;
  traditionalThemes: string;
  planetarySignificance: string;
  traditionalCharacteristics: string;
  whatToDo: readonly string[];
  whatNotToDo: readonly string[];
  educationalExplanation: string;
  accentTone: string;
}

export interface VaarIntervalWindow {
  available: boolean;
  startUtc: string | null;
  endUtc: string | null;
  startMs: number | null;
  endMs: number | null;
  startFormatted: string;
  endFormatted: string;
  durationMs: number | null;
  durationFormatted: string;
  /** Civil date YYYY-MM-DD on which this sunrise-to-sunrise Vaar begins */
  startCivilDate: string;
  /** Civil date YYYY-MM-DD on which this sunrise-to-sunrise Vaar ends (next sunrise) */
  endCivilDate: string;
}

export interface VaarLiveEvaluation {
  status: VaarLiveStatus;
  isCurrentlyRunning: boolean;
  remainingMs: number | null;
  remainingFormatted: string | null;
  countdownLabel: 'Next Vaar in' | 'Changes at sunrise in' | null;
  progressPercent: number | null;
  referenceUtc: string;
  referenceLocalFormatted: string;
  /** True when `nowMs` has crossed the active Vaar's end sunrise and a fresh recompute is needed */
  needsRecalculation: boolean;
  note: string;
}

export interface TodayVaarReport {
  engineVersion: string;
  generatedAtUtc: string;
  location: PanchangReport['location'];
  dateInfo: {
    date: string;
    isTodayInLocation: boolean;
    isPastDate: boolean;
    isFutureDate: boolean;
    civilWeekday: string;
    civilWeekdayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    civilDateFormatted: string;
    ayanamshaName: string;
    ayanamshaValue: string;
  };
  /** True when both sunrise boundaries of the active Vaar were astronomically resolved */
  vaarTimingAvailable: boolean;
  unavailableReason?: string;
  /**
   * True when viewing Today before local sunrise, meaning the currently active Vedic Vaar
   * still belongs to the previous civil day's sunrise until today's sunrise arrives.
   */
  isBeforeSunrise: boolean;
  /** True whenever `activeVaar.weekdayIndex !== selectedDateVaar.weekdayIndex` */
  differsFromSelectedCalendarDate: boolean;
  /** The Vaar in force for the evaluated sunrise-to-next-sunrise interval */
  activeVaar: VaarDetailSummary;
  /** The Vaar beginning at local sunrise on the selected civil calendar date */
  selectedDateVaar: VaarDetailSummary;
  /** The next Vaar that begins at `activeInterval.endUtc` */
  nextVaar: VaarDetailSummary;
  /** Exact sunrise-to-next-sunrise interval governing `activeVaar` */
  activeInterval: VaarIntervalWindow;
  /** Local sunrise on the selected civil calendar date (even when pre-sunrise is active) */
  selectedDateSunriseUtc: string | null;
  selectedDateSunriseFormatted: string;
  liveStatus: VaarLiveEvaluation;
  /** Reused verbatim from `calculateTodayPanchang` (zero duplicated Panchang calculation) */
  panchangSummary: {
    tithi: {
      name: string;
      fullName: string;
      paksha: 'Shukla Paksha' | 'Krishna Paksha';
      startUtc: string;
      endUtc: string;
      startTimeFormatted: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    vaar: {
      hinduVaar: string;
      hindiName: string;
      lord: string;
      civilWeekday: string;
      conventionNote: string;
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
  };
  calendarDetails: PanchangReport['calendarDetails'];
  sunMoonTimings: PanchangReport['sunMoonTimings'];
}

function toWeekdayIndex(n: number): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const normalized = ((Math.trunc(n) % 7) + 7) % 7;
  return normalized as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

export function getVaarDetailsByIndex(weekdayIndex: number): VaarDetailSummary {
  const entry: VaarGuideEntry = VAAR_GUIDE_BY_INDEX[toWeekdayIndex(weekdayIndex)];
  return {
    weekdayIndex: entry.weekdayIndex,
    englishName: entry.englishName,
    hindiName: entry.hindiName,
    sanskritName: entry.sanskritName,
    rulingPlanet: entry.rulingPlanet,
    rulingPlanetSanskrit: entry.rulingPlanetSanskrit,
    planetSymbol: entry.planetSymbol,
    deityAssociation: entry.deityAssociation,
    traditionalColor: entry.traditionalColor,
    traditionalThemeShort: entry.traditionalThemeShort,
    traditionalThemes: entry.traditionalThemes,
    planetarySignificance: entry.planetarySignificance,
    traditionalCharacteristics: entry.traditionalCharacteristics,
    whatToDo: entry.whatToDo,
    whatNotToDo: entry.whatNotToDo,
    educationalExplanation: entry.educationalExplanation,
    accentTone: entry.accentTone,
  };
}

/**
 * Pure, synchronous 1-second live evaluator for Today Vaar.
 * Recomputes countdown and boundary status from already-resolved sunrise timestamps
 * without re-running astronomical ephemeris on every clock tick.
 */
export function evaluateLiveVaarState(report: TodayVaarReport, nowMs = Date.now()): TodayVaarReport {
  const tz = report.location.timezoneId;
  const refUtc = new Date(nowMs).toISOString();
  const refLocal = formatTimeInZone(nowMs, tz, undefined, false);

  if (!report.vaarTimingAvailable || report.activeInterval.startMs === null || report.activeInterval.endMs === null) {
    return {
      ...report,
      liveStatus: {
        status: 'Unavailable',
        isCurrentlyRunning: false,
        remainingMs: null,
        remainingFormatted: null,
        countdownLabel: null,
        progressPercent: null,
        referenceUtc: refUtc,
        referenceLocalFormatted: refLocal,
        needsRecalculation: false,
        note:
          report.unavailableReason ||
          'Sunrise-to-next-sunrise Vaar boundaries are unavailable at this location on the selected date.',
      },
    };
  }

  const startMs = report.activeInterval.startMs;
  const endMs = report.activeInterval.endMs;
  const totalMs = Math.max(1, endMs - startMs);

  // Case 1: `nowMs` is strictly inside [activeStartMs, activeEndMs) — actively running right now!
  if (nowMs >= startMs && nowMs < endMs) {
    const remainingMs = Math.max(0, endMs - nowMs);
    const progressPercent = Number(Math.min(100, Math.max(0, ((nowMs - startMs) / totalMs) * 100)).toFixed(1));
    const countdownLabel: 'Next Vaar in' | 'Changes at sunrise in' = report.isBeforeSunrise
      ? 'Changes at sunrise in'
      : 'Next Vaar in';

    const note = report.isBeforeSunrise
      ? `Before ${report.dateInfo.civilWeekday}'s local sunrise (${report.selectedDateSunriseFormatted}), ${report.activeVaar.hindiName} (${report.activeVaar.englishName}) remains active until ${report.nextVaar.hindiName} begins at sunrise.`
      : `${report.activeVaar.hindiName} (${report.activeVaar.englishName}) runs from local sunrise (${report.activeInterval.startFormatted}) until next sunrise (${report.activeInterval.endFormatted}).`;

    return {
      ...report,
      liveStatus: {
        status: 'Currently Running',
        isCurrentlyRunning: true,
        remainingMs,
        remainingFormatted: formatDurationExact(remainingMs),
        countdownLabel,
        progressPercent,
        referenceUtc: refUtc,
        referenceLocalFormatted: refLocal,
        needsRecalculation: false,
        note,
      },
    };
  }

  // Case 2: Viewing Today and `nowMs` has just crossed the active sunrise boundary (sunrise or next sunrise)
  if (report.dateInfo.isTodayInLocation && nowMs >= endMs) {
    return {
      ...report,
      liveStatus: {
        status: 'Completed',
        isCurrentlyRunning: false,
        remainingMs: 0,
        remainingFormatted: '00m 00s',
        countdownLabel: null,
        progressPercent: 100,
        referenceUtc: refUtc,
        referenceLocalFormatted: refLocal,
        needsRecalculation: true,
        note: `Local sunrise transition reached. Updating to ${report.nextVaar.hindiName} (${report.nextVaar.englishName}).`,
      },
    };
  }

  // Case 3: Future sunrise-to-sunrise Vaar
  if (nowMs < startMs) {
    return {
      ...report,
      liveStatus: {
        status: 'Upcoming',
        isCurrentlyRunning: false,
        remainingMs: null,
        remainingFormatted: null,
        countdownLabel: null,
        progressPercent: 0,
        referenceUtc: refUtc,
        referenceLocalFormatted: refLocal,
        needsRecalculation: false,
        note: `${report.activeVaar.hindiName} (${report.activeVaar.englishName}) begins at local sunrise (${report.activeInterval.startFormatted}) on ${report.dateInfo.civilDateFormatted}.`,
      },
    };
  }

  // Case 4: Historical / Completed Vaar
  return {
    ...report,
    liveStatus: {
      status: 'Completed',
      isCurrentlyRunning: false,
      remainingMs: null,
      remainingFormatted: null,
      countdownLabel: null,
      progressPercent: 100,
      referenceUtc: refUtc,
      referenceLocalFormatted: refLocal,
      needsRecalculation: false,
      note: `${report.activeVaar.hindiName} (${report.activeVaar.englishName}) completed at ${report.activeInterval.endFormatted}.`,
    },
  };
}

/**
 * Calculates the complete sunrise-to-next-sunrise Today Vaar report by reusing
 * `calculateTodayPanchang` from `panchangEngine.ts` with zero duplicated ephemeris.
 */
export function calculateTodayVaar(query: VaarQuery = {}): TodayVaarReport {
  const nowMs = typeof query.referenceUtcMs === 'number' ? query.referenceUtcMs : Date.now();

  // Reuse the audited Today Panchang astronomical engine directly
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

  const tz = panchang.location.timezoneId;
  const dateStr = panchang.dateInfo.date;
  const todayInLocation = getLocalDateStringInZone(new Date(nowMs), tz);
  const isTodayInLocation = dateStr === todayInLocation;
  const isPastDate = dateStr < todayInLocation;
  const isFutureDate = dateStr > todayInLocation;

  const civilWeekdayIndex = toWeekdayIndex(panchang.dateInfo.civilWeekdayIndex);
  const selectedDateVaar = getVaarDetailsByIndex(civilWeekdayIndex);

  const selectedDateSunriseMs = panchang.sunMoonTimings.sunriseUtc
    ? Date.parse(panchang.sunMoonTimings.sunriseUtc)
    : null;
  const activeStartMs = panchang.vedicClock.activeSunriseUtc
    ? Date.parse(panchang.vedicClock.activeSunriseUtc)
    : null;
  const activeEndMs = panchang.vedicClock.activeNextSunriseUtc
    ? Date.parse(panchang.vedicClock.activeNextSunriseUtc)
    : null;

  // Polar / exceptional latitude where sunrise or next sunrise cannot be computed
  const vaarTimingAvailable =
    selectedDateSunriseMs !== null &&
    activeStartMs !== null &&
    activeEndMs !== null &&
    Number.isFinite(activeStartMs) &&
    Number.isFinite(activeEndMs) &&
    activeEndMs > activeStartMs;

  // Pre-sunrise detection: applies when viewing Today (or explicit referenceUtcMs on this civil day)
  // strictly before local sunrise.
  const evaluatedReferenceMs = Date.parse(panchang.dateInfo.referenceUtc);
  const isBeforeSunrise =
    vaarTimingAvailable &&
    selectedDateSunriseMs !== null &&
    evaluatedReferenceMs < selectedDateSunriseMs;

  const activeVaarIndex = toWeekdayIndex(panchang.dateInfo.hinduVaarIndex);
  const activeVaar = getVaarDetailsByIndex(activeVaarIndex);
  const nextVaar = getVaarDetailsByIndex((activeVaarIndex + 1) % 7);
  const differsFromSelectedCalendarDate = activeVaar.weekdayIndex !== selectedDateVaar.weekdayIndex;

  const startCivilDate = isBeforeSunrise ? shiftDateString(dateStr, -1) : dateStr;
  const endCivilDate = isBeforeSunrise ? dateStr : shiftDateString(dateStr, 1);

  const durationMs =
    vaarTimingAvailable && activeStartMs !== null && activeEndMs !== null
      ? activeEndMs - activeStartMs
      : null;

  const activeInterval: VaarIntervalWindow = vaarTimingAvailable && activeStartMs !== null && activeEndMs !== null
    ? {
        available: true,
        startUtc: new Date(activeStartMs).toISOString(),
        endUtc: new Date(activeEndMs).toISOString(),
        startMs: activeStartMs,
        endMs: activeEndMs,
        startFormatted: formatTimeInZone(activeStartMs, tz, dateStr),
        endFormatted: formatTimeInZone(activeEndMs, tz, dateStr),
        durationMs,
        durationFormatted: durationMs !== null ? formatDurationMs(durationMs) : 'Unavailable',
        startCivilDate,
        endCivilDate,
      }
    : {
        available: false,
        startUtc: null,
        endUtc: null,
        startMs: null,
        endMs: null,
        startFormatted: 'Unavailable',
        endFormatted: 'Unavailable',
        durationMs: null,
        durationFormatted: 'Unavailable',
        startCivilDate: dateStr,
        endCivilDate: shiftDateString(dateStr, 1),
      };

  const unavailableReason = !vaarTimingAvailable
    ? panchang.sunMoonTimings.sunUnavailableReason ||
      'Local sunrise or next sunrise does not occur on this date at this latitude (polar day/night). Sunrise-to-sunrise Vaar boundaries cannot be determined without fabricating times.'
    : undefined;

  const pakshaShort = panchang.panchangElements.tithi.paksha === 'Shukla Paksha' ? 'Shukla' : 'Krishna';
  const tithiFullName = `${pakshaShort} ${panchang.panchangElements.tithi.name}`;

  const baseReport: TodayVaarReport = {
    engineVersion: VAAR_ENGINE_VERSION,
    generatedAtUtc: new Date(nowMs).toISOString(),
    location: panchang.location,
    dateInfo: {
      date: dateStr,
      isTodayInLocation,
      isPastDate,
      isFutureDate,
      civilWeekday: panchang.dateInfo.civilWeekday,
      civilWeekdayIndex,
      civilDateFormatted: panchang.dateInfo.civilDateFormatted,
      ayanamshaName: panchang.dateInfo.ayanamshaName,
      ayanamshaValue: panchang.dateInfo.ayanamshaValue,
    },
    vaarTimingAvailable,
    ...(unavailableReason ? { unavailableReason } : {}),
    isBeforeSunrise,
    differsFromSelectedCalendarDate,
    activeVaar,
    selectedDateVaar,
    nextVaar,
    activeInterval,
    selectedDateSunriseUtc: panchang.sunMoonTimings.sunriseUtc,
    selectedDateSunriseFormatted:
      selectedDateSunriseMs !== null ? panchang.sunMoonTimings.sunriseFormatted : 'No Sunrise',
    liveStatus: {
      status: 'Unavailable',
      isCurrentlyRunning: false,
      remainingMs: null,
      remainingFormatted: null,
      countdownLabel: null,
      progressPercent: null,
      referenceUtc: new Date(nowMs).toISOString(),
      referenceLocalFormatted: formatTimeInZone(nowMs, tz, undefined, false),
      needsRecalculation: false,
      note: '',
    },
    panchangSummary: {
      tithi: {
        name: panchang.panchangElements.tithi.name,
        fullName: tithiFullName,
        paksha: panchang.panchangElements.tithi.paksha,
        startUtc: panchang.panchangElements.tithi.startUtc,
        endUtc: panchang.panchangElements.tithi.endUtc,
        startTimeFormatted: panchang.panchangElements.tithi.startTimeFormatted,
        endTimeFormatted: panchang.panchangElements.tithi.endTimeFormatted,
        nextName: panchang.panchangElements.tithi.nextName,
      },
      vaar: {
        hinduVaar: panchang.panchangElements.vaar.hinduVaar,
        hindiName: activeVaar.hindiName,
        lord: panchang.panchangElements.vaar.lord,
        civilWeekday: panchang.panchangElements.vaar.civilWeekday,
        conventionNote:
          panchang.panchangElements.vaar.conventionNote ||
          'In Vedic astrology, each Vaar (weekday) runs from local sunrise to the next sunrise.',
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
    },
    calendarDetails: panchang.calendarDetails,
    sunMoonTimings: panchang.sunMoonTimings,
  };

  return evaluateLiveVaarState(baseReport, nowMs);
}
