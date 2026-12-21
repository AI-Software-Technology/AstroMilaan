/**
 * ASTRO MILAAN — Automatic Vedic Rahu Kaal Calculation Engine
 *
 * Built directly on top of the audited Today Panchang engine (`calculateTodayPanchang`):
 *  - Zero duplicated ephemeris, rise/set, Tithi/Nakshatra/Yoga/Karana, or Ashubha Muhurat engines.
 *  - Reuses exact Sunrise, Sunset, Moonrise, Moonset, Rahu Kaal, Yamaganda, Gulika Kaal,
 *    Kantaka/Mrityu, Kaalvela/Ardhayaam, Yamaghanta, and Abhijeet Muhurat directly from Today Panchang.
 *  - Adds classical Muhurta Chintamani (Ch. 1, v. 37) 16-part daytime Kulika Kaal anchored to the
 *    exact same Sunrise–Sunset span, preserving clear distinction from 8-part Gulika Kaal and 15-Muhurta Yamaghanta.
 *  - Provides real-time, timezone-safe status & countdown evaluation (`evaluateLiveRahuKaalState`)
 *    without ever marking historical or future dates as `Currently Running`.
 */

import {
  PanchangReport,
  PanchangTimeWindow,
  calculateTodayPanchang,
  formatDurationMs,
  formatTimeInZone,
  getLocalDateStringInZone,
} from './panchangEngine';
import { formatDurationExact } from './choghadiyaEngine';

export const RAHU_KAAL_ENGINE_VERSION = '2026.1';

export type RahuKaalLiveStatus = 'Currently Running' | 'Upcoming' | 'Completed' | 'Unavailable';

export interface RahuKaalWeekdaySlot {
  weekdayIndex: number; // 0=Sunday .. 6=Saturday
  weekday: string;
  hindiVaar: string;
  slotNumber: number; // 1..8
  slotOrdinal: string;
}

/**
 * Authoritative weekday-to-slot mapping (1-based out of 8 equal daytime segments).
 * Matches `RAHU_KAAL_SEG = [8, 2, 7, 5, 6, 4, 3]` inside `panchangEngine.ts`.
 */
export const RAHU_KAAL_WEEKDAY_SLOTS: readonly RahuKaalWeekdaySlot[] = [
  { weekdayIndex: 0, weekday: 'Sunday', hindiVaar: 'Ravivara', slotNumber: 8, slotOrdinal: '8th' },
  { weekdayIndex: 1, weekday: 'Monday', hindiVaar: 'Somavara', slotNumber: 2, slotOrdinal: '2nd' },
  { weekdayIndex: 2, weekday: 'Tuesday', hindiVaar: 'Mangalavara', slotNumber: 7, slotOrdinal: '7th' },
  { weekdayIndex: 3, weekday: 'Wednesday', hindiVaar: 'Budhavara', slotNumber: 5, slotOrdinal: '5th' },
  { weekdayIndex: 4, weekday: 'Thursday', hindiVaar: 'Guruvara', slotNumber: 6, slotOrdinal: '6th' },
  { weekdayIndex: 5, weekday: 'Friday', hindiVaar: 'Shukravara', slotNumber: 4, slotOrdinal: '4th' },
  { weekdayIndex: 6, weekday: 'Saturday', hindiVaar: 'Shanivara', slotNumber: 3, slotOrdinal: '3rd' },
] as const;

/**
 * Classical Muhurta Chintamani (Chapter 1, Verse 37) 16-part daytime Kulika Kaal mapping
 * (count from weekday to Saturday, doubled: Sun=14, Mon=12, Tue=10, Wed=8, Thu=6, Fri=4, Sat=2 of 16).
 * Distinct from 8-segment Gulika Kaal (~90 min) and 15-Muhurta Yamaghanta (~48 min).
 */
export const KULIKA_SEG16: readonly number[] = [14, 12, 10, 8, 6, 4, 2] as const;

export interface RahuKaalQuery {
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
  /** Optional precision disclosure note (e.g. for state-level estimates) */
  locationPrecisionNote?: string;
  /** Optional UTC timestamp in ms for deterministic testing or live status evaluation */
  referenceUtcMs?: number;
}

export interface RahuKaalLiveEvaluation {
  status: RahuKaalLiveStatus;
  isCurrentlyRunning: boolean;
  remainingMs: number | null;
  remainingFormatted: string | null;
  countdownLabel: 'Ends in' | 'Starts in' | null;
  referenceUtc: string;
  referenceLocalFormatted: string;
  note: string;
}

export interface RahuKaalReport {
  engineVersion: string;
  generatedAtUtc: string;
  location: PanchangReport['location'] & {
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  };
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
  };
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
  rahuKaal: {
    available: boolean;
    slotNumber: number;
    slotOrdinal: string;
    weekday: string;
    startUtc: string | null;
    endUtc: string | null;
    startMs: number | null;
    endMs: number | null;
    startTimeFormatted: string;
    endTimeFormatted: string;
    durationMs: number | null;
    durationMinutes: number | null;
    durationFormatted: string;
    dayDurationFormatted: string;
    basisNote: string;
    unavailableReason?: string;
  };
  liveStatus: RahuKaalLiveEvaluation;
  panchangSummary: {
    tithi: {
      name: string;
      paksha: 'Shukla Paksha' | 'Krishna Paksha';
      endUtc: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    vaar: {
      hinduVaar: string;
      lord: string;
      civilWeekday: string;
    };
    nakshatra: {
      name: string;
      pada: number;
      endUtc: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    yoga: {
      name: string;
      endUtc: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    karana: {
      name: string;
      karanaType: 'Movable' | 'Fixed';
      endUtc: string;
      endTimeFormatted: string;
      nextName?: string;
    };
    paksha: 'Shukla Paksha' | 'Krishna Paksha';
  };
  ashubhaMuhurat: {
    rahuKaal: PanchangTimeWindow;
    yamaganda: PanchangTimeWindow;
    gulikaKaal: PanchangTimeWindow;
    kantakaMrityu: PanchangTimeWindow;
    kaalvelaArdhayaam: PanchangTimeWindow;
    yamaghanta: PanchangTimeWindow;
    kulikaKaal: PanchangTimeWindow;
  };
  abhijeetMuhurat: PanchangTimeWindow;
}

function buildKulikaKaalWindow(params: {
  sunriseMs: number | null;
  sunsetMs: number | null;
  weekdayIndex: number;
  civilWeekday: string;
  timezoneId: string;
  dateStr: string;
}): PanchangTimeWindow {
  const { sunriseMs, sunsetMs, weekdayIndex, civilWeekday, timezoneId, dateStr } = params;
  const segIdx = KULIKA_SEG16[((weekdayIndex % 7) + 7) % 7];
  const basisNote = `16-part daytime Kalamsha ${segIdx} of 16 for ${civilWeekday} (Muhurta Chintamani Ch. 1, v. 37; distinct from 8-part Gulika Kaal and 15-Muhurta Yamaghanta).`;

  if (sunriseMs === null || sunsetMs === null || sunsetMs <= sunriseMs) {
    return {
      key: 'kulikaKaal',
      name: 'Kulika Kaal',
      available: false,
      startUtc: null,
      endUtc: null,
      startTimeFormatted: 'Unavailable',
      endTimeFormatted: 'Unavailable',
      durationMinutes: null,
      statusNote: 'Unavailable because local sunrise or sunset does not occur on this date.',
      basisNote,
    };
  }

  const dayLenMs = sunsetMs - sunriseMs;
  const startMs = Math.round(sunriseMs + ((segIdx - 1) * dayLenMs) / 16);
  const endMs = Math.round(sunriseMs + (segIdx * dayLenMs) / 16);
  const durationMinutes = Math.round((endMs - startMs) / 60_000);

  return {
    key: 'kulikaKaal',
    name: 'Kulika Kaal',
    available: true,
    startUtc: new Date(startMs).toISOString(),
    endUtc: new Date(endMs).toISOString(),
    startTimeFormatted: formatTimeInZone(startMs, timezoneId, dateStr),
    endTimeFormatted: formatTimeInZone(endMs, timezoneId, dateStr),
    durationMinutes,
    basisNote,
  };
}

/**
 * Dynamically evaluates live Rahu Kaal status (`Currently Running` / `Upcoming` / `Completed` / `Unavailable`)
 * and exact ticking countdown in the selected city's IANA timezone at `nowMs`.
 *
 * Strictly enforces:
 *  - Historical and future dates NEVER report `Currently Running`.
 *  - Uses `report.location.timezoneId`, never the visitor's browser timezone.
 */
export function evaluateLiveRahuKaalState(
  report: RahuKaalReport,
  nowMs: number = Date.now()
): RahuKaalReport {
  const { timezoneId, city } = report.location;
  const dateStr = report.dateInfo.date;
  const todayInZone = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const isTodayInLocation = dateStr === todayInZone;
  const isPastDate = dateStr < todayInZone;
  const isFutureDate = dateStr > todayInZone;

  const referenceUtc = new Date(nowMs).toISOString();
  const referenceLocalFormatted = formatTimeInZone(nowMs, timezoneId, undefined, true);

  let liveStatus: RahuKaalLiveEvaluation;

  if (!report.rahuKaal.available || report.rahuKaal.startMs === null || report.rahuKaal.endMs === null) {
    liveStatus = {
      status: 'Unavailable',
      isCurrentlyRunning: false,
      remainingMs: null,
      remainingFormatted: null,
      countdownLabel: null,
      referenceUtc,
      referenceLocalFormatted,
      note:
        report.rahuKaal.unavailableReason ||
        'Rahu Kaal cannot be calculated on this date because local sunrise or sunset does not occur.',
    };
  } else if (!isTodayInLocation) {
    liveStatus = {
      status: isPastDate ? 'Completed' : 'Upcoming',
      isCurrentlyRunning: false,
      remainingMs: null,
      remainingFormatted: null,
      countdownLabel: null,
      referenceUtc,
      referenceLocalFormatted,
      note: isPastDate
        ? `Showing historical Rahu Kaal timing for ${report.dateInfo.civilDateFormatted}. No live period is running for a past date.`
        : `Showing upcoming Rahu Kaal timing for ${report.dateInfo.civilDateFormatted}. Live countdown activates automatically on that date in ${city}.`,
    };
  } else {
    const { startMs, endMs } = report.rahuKaal;
    if (nowMs >= startMs && nowMs < endMs) {
      const remainingMs = Math.max(0, endMs - nowMs);
      liveStatus = {
        status: 'Currently Running',
        isCurrentlyRunning: true,
        remainingMs,
        remainingFormatted: formatDurationExact(remainingMs),
        countdownLabel: 'Ends in',
        referenceUtc,
        referenceLocalFormatted,
        note: `Rahu Kaal (Slot ${report.rahuKaal.slotOrdinal} of 8) is currently active in ${city} (${timezoneId}).`,
      };
    } else if (nowMs < startMs) {
      const remainingMs = Math.max(0, startMs - nowMs);
      liveStatus = {
        status: 'Upcoming',
        isCurrentlyRunning: false,
        remainingMs,
        remainingFormatted: formatDurationExact(remainingMs),
        countdownLabel: 'Starts in',
        referenceUtc,
        referenceLocalFormatted,
        note: `Today's Rahu Kaal for ${city} begins at ${report.rahuKaal.startTimeFormatted} (${timezoneId}).`,
      };
    } else {
      liveStatus = {
        status: 'Completed',
        isCurrentlyRunning: false,
        remainingMs: 0,
        remainingFormatted: null,
        countdownLabel: null,
        referenceUtc,
        referenceLocalFormatted,
        note: `Today's Rahu Kaal for ${city} concluded at ${report.rahuKaal.endTimeFormatted} (${timezoneId}).`,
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
    liveStatus,
  };
}

/**
 * Primary Automatic Rahu Kaal Calculation Function.
 * Reuses `calculateTodayPanchang` so Sunrise/Sunset, Moonrise/Moonset, Panchang summary,
 * 6 existing Ashubha Muhurats, and Abhijeet Muhurat remain 100% consistent across ASTRO MILAAN.
 */
export function calculateRahuKaal(query: RahuKaalQuery = {}): RahuKaalReport {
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
    referenceUtcMs: query.referenceUtcMs,
  });

  const wd = panchang.dateInfo.civilWeekdayIndex;
  const slotMeta = RAHU_KAAL_WEEKDAY_SLOTS[wd];

  const sunriseMs = panchang.sunMoonTimings.sunriseUtc ? Date.parse(panchang.sunMoonTimings.sunriseUtc) : null;
  const sunsetMs = panchang.sunMoonTimings.sunsetUtc ? Date.parse(panchang.sunMoonTimings.sunsetUtc) : null;
  const hasSunDay = sunriseMs !== null && sunsetMs !== null && sunsetMs > sunriseMs;
  const dayDurationMs = hasSunDay ? sunsetMs! - sunriseMs! : null;

  const rahuWindow = panchang.inauspiciousTimings.rahuKaal;
  const rahuStartMs = rahuWindow.available && rahuWindow.startUtc ? Date.parse(rahuWindow.startUtc) : null;
  const rahuEndMs = rahuWindow.available && rahuWindow.endUtc ? Date.parse(rahuWindow.endUtc) : null;
  const rahuDurationMs = rahuStartMs !== null && rahuEndMs !== null ? Math.max(0, rahuEndMs - rahuStartMs) : null;

  const kulikaKaal = buildKulikaKaalWindow({
    sunriseMs,
    sunsetMs,
    weekdayIndex: wd,
    civilWeekday: panchang.dateInfo.civilWeekday,
    timezoneId: panchang.location.timezoneId,
    dateStr: panchang.dateInfo.date,
  });

  const todayInZone = getLocalDateStringInZone(new Date(nowMs), panchang.location.timezoneId);

  const baseReport: RahuKaalReport = {
    engineVersion: RAHU_KAAL_ENGINE_VERSION,
    generatedAtUtc: new Date(nowMs).toISOString(),
    location: {
      ...panchang.location,
      ...(query.isStateEstimate ? { isStateEstimate: true } : {}),
      ...(query.locationPrecisionNote ? { locationPrecisionNote: query.locationPrecisionNote } : {}),
    },
    dateInfo: {
      date: panchang.dateInfo.date,
      isTodayInLocation: panchang.dateInfo.date === todayInZone,
      isPastDate: panchang.dateInfo.date < todayInZone,
      isFutureDate: panchang.dateInfo.date > todayInZone,
      civilWeekday: panchang.dateInfo.civilWeekday,
      civilWeekdayIndex: wd,
      civilDateFormatted: panchang.dateInfo.civilDateFormatted,
      hinduVaar: panchang.dateInfo.hinduVaar,
      hinduVaarLord: panchang.dateInfo.hinduVaarLord,
    },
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
    rahuKaal: {
      available: rahuWindow.available,
      slotNumber: slotMeta.slotNumber,
      slotOrdinal: slotMeta.slotOrdinal,
      weekday: slotMeta.weekday,
      startUtc: rahuWindow.startUtc,
      endUtc: rahuWindow.endUtc,
      startMs: rahuStartMs,
      endMs: rahuEndMs,
      startTimeFormatted: rahuWindow.startTimeFormatted,
      endTimeFormatted: rahuWindow.endTimeFormatted,
      durationMs: rahuDurationMs,
      durationMinutes: rahuWindow.durationMinutes,
      durationFormatted: rahuDurationMs !== null ? formatDurationMs(rahuDurationMs) : 'Unavailable',
      dayDurationFormatted: dayDurationMs !== null ? formatDurationMs(dayDurationMs) : 'Unavailable',
      basisNote: rahuWindow.basisNote,
      unavailableReason: rahuWindow.available
        ? undefined
        : panchang.sunMoonTimings.sunUnavailableReason ||
          'Sunrise or sunset does not occur at this coordinate on this date.',
    },
    liveStatus: {
      status: 'Unavailable',
      isCurrentlyRunning: false,
      remainingMs: null,
      remainingFormatted: null,
      countdownLabel: null,
      referenceUtc: new Date(nowMs).toISOString(),
      referenceLocalFormatted: formatTimeInZone(nowMs, panchang.location.timezoneId, undefined, true),
      note: '',
    },
    panchangSummary: {
      tithi: {
        name: panchang.panchangElements.tithi.name,
        paksha: panchang.panchangElements.tithi.paksha,
        endUtc: panchang.panchangElements.tithi.endUtc,
        endTimeFormatted: panchang.panchangElements.tithi.endTimeFormatted,
        nextName: panchang.panchangElements.tithi.nextName,
      },
      vaar: {
        hinduVaar: panchang.panchangElements.vaar.hinduVaar,
        lord: panchang.panchangElements.vaar.lord,
        civilWeekday: panchang.panchangElements.vaar.civilWeekday,
      },
      nakshatra: {
        name: panchang.panchangElements.nakshatra.name,
        pada: panchang.panchangElements.nakshatra.pada,
        endUtc: panchang.panchangElements.nakshatra.endUtc,
        endTimeFormatted: panchang.panchangElements.nakshatra.endTimeFormatted,
        nextName: panchang.panchangElements.nakshatra.nextName,
      },
      yoga: {
        name: panchang.panchangElements.yoga.name,
        endUtc: panchang.panchangElements.yoga.endUtc,
        endTimeFormatted: panchang.panchangElements.yoga.endTimeFormatted,
        nextName: panchang.panchangElements.yoga.nextName,
      },
      karana: {
        name: panchang.panchangElements.karana.name,
        karanaType: panchang.panchangElements.karana.karanaType,
        endUtc: panchang.panchangElements.karana.endUtc,
        endTimeFormatted: panchang.panchangElements.karana.endTimeFormatted,
        nextName: panchang.panchangElements.karana.nextName,
      },
      paksha: panchang.panchangElements.tithi.paksha,
    },
    ashubhaMuhurat: {
      rahuKaal: panchang.inauspiciousTimings.rahuKaal,
      yamaganda: panchang.inauspiciousTimings.yamaganda,
      gulikaKaal: panchang.inauspiciousTimings.gulikaKaal,
      kantakaMrityu: panchang.inauspiciousTimings.kantakaMrityu,
      kaalvelaArdhayaam: panchang.inauspiciousTimings.kaalvelaArdhayaam,
      yamaghanta: panchang.inauspiciousTimings.yamaghanta,
      kulikaKaal,
    },
    abhijeetMuhurat: panchang.auspiciousTimings.abhijitMuhurat,
  };

  return evaluateLiveRahuKaalState(baseReport, nowMs);
}
