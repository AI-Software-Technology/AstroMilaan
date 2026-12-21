/**
 * ASTRO MILAAN — Automatic Vedic Panchang (Panchangam) Calculation Engine
 *
 * Built directly on top of the existing Free Kundli astronomical stack:
 *  - astronomy-engine (VSOP87, ELP-2000, IAU 2000B Nutation)
 *  - src/utils/kundli/ephemeris.ts (Lahiri Chitrapaksha Ayanamsha, Mean Lunar Nodes, Ascendant)
 *  - src/utils/kundli/vedic.ts (Rashis, Nakshatras, Tithis, Yogas, Planetary Dignities, D1 Chart)
 *  - src/utils/kundli/timezone.ts (IANA Timezone & historical DST resolution)
 *
 * Zero hardcoded daily Panchang results. Every value is dynamically computed from
 * the selected date, geographic coordinates, and IANA timezone.
 */

import * as Astronomy from 'astronomy-engine';
import {
  normalize360,
  calculateLahiriAyanamsha,
  computeAllPlanetsEphemeris,
  computeAngles,
} from '../kundli/ephemeris';
import {
  ZODIAC_SIGNS,
  NAKSHATRA_DATA,
  TITHI_NAMES,
  NITYA_YOGA_NAMES,
  VAARA_INFO,
  getZodiacSign,
  getNakshatraInfo,
  buildVedicPlanets,
  buildAllDivisionalCharts,
} from '../kundli/vedic';
import {
  resolveIanaTimezone,
  isValidIanaTimezone,
  getUtcOffsetMinutesAtInstant,
  formatUtcOffset,
} from '../kundli/timezone';
import { DivisionalChartEntry } from '../kundli/types';
import { DEFAULT_PANCHANG_CITY } from '../../data/panchangCities';

export const PANCHANG_ENGINE_VERSION = '2026.2';

export interface PanchangQuery {
  /** Local civil date in YYYY-MM-DD (defaults to today in the city's local timezone) */
  date?: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
  timezoneId?: string;
  /** True when coordinates come from a state-level representative capital estimate */
  isStateEstimate?: boolean;
  /** Explicit precision disclosure shown when using a state-level representative location */
  locationPrecisionNote?: string;
  /** Optional UTC timestamp in ms for live/custom reference instant */
  referenceUtcMs?: number;
}

export interface PanchangSpanElement {
  index: number;
  name: string;
  startUtc: string;
  endUtc: string;
  startTimeFormatted: string;
  endTimeFormatted: string;
  remainingMs: number;
  remainingFormatted: string;
  nextName?: string;
  nextIndex?: number;
}

export interface PanchangTithiInfo extends PanchangSpanElement {
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  tithiInPaksha: number;
  nextPaksha: 'Shukla Paksha' | 'Krishna Paksha';
}

export interface PanchangNakshatraInfo extends PanchangSpanElement {
  pada: number;
  padaEndUtc: string;
  lord: string;
  gana: string;
}

export interface PanchangKaranaInfo extends PanchangSpanElement {
  karanaType: 'Movable' | 'Fixed';
}

export interface PanchangTimeWindow {
  key: string;
  name: string;
  available: boolean;
  startUtc: string | null;
  endUtc: string | null;
  startTimeFormatted: string;
  endTimeFormatted: string;
  durationMinutes: number | null;
  statusNote?: string;
  basisNote: string;
}

export interface PanchangVedicClock {
  available: boolean;
  convention: '60 Ghati (Ahoratra) / 30 Ghati (Dinamana)';
  referenceUtc: string;
  referenceLocalFormatted: string;
  ghati: number | null;
  pala: number | null;
  vipala: number | null;
  formattedGhatiPala: string;
  dinamanaGhati: number | null;
  dinamanaPala: number | null;
  dinamanaFormatted: string;
  dayProgressPercent: number | null;
  isDaytime: boolean | null;
  timeRemainingUntilSunsetMs: number | null;
  timeRemainingUntilSunsetFormatted: string;
  nextSunriseUtc: string | null;
  nextSunriseFormatted: string;
  activeSunriseUtc: string | null;
  activeNextSunriseUtc: string | null;
  activeSunsetUtc: string | null;
  unavailableReason?: string;
  explanation: string;
}

export interface ChandrabalamSign {
  signIndex: number;
  name: string;
  sanskritName: string;
  houseFromMoon: number;
}

export interface TarabalamNakshatra {
  nakshatraIndex: number;
  name: string;
  taraNumber: number;
  taraName: 'Sampat' | 'Kshema' | 'Sadhana' | 'Mitra' | 'Parama Mitra';
}

export interface PanchangPlanetaryRow {
  planet: string;
  hindiName: string;
  rashi: string;
  hindiRashi: string;
  rashiIndex: number;
  longitude: string;
  longitudeInSign: string;
  siderealLongitude: number;
  nakshatra: string;
  pada: number;
  isRetrograde: boolean;
}

export interface PanchangReport {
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
    isStateEstimate?: boolean;
    locationPrecisionNote?: string;
  };
  dateInfo: {
    date: string;
    isTodayInLocation: boolean;
    civilWeekday: string;
    civilWeekdayIndex: number;
    civilDateFormatted: string;
    hinduVaar: string;
    hinduVaarLord: string;
    hinduVaarIndex: number;
    referenceUtc: string;
    referenceLocalTimeFormatted: string;
    referenceLabel: string;
    ayanamshaName: string;
    ayanamshaValue: string;
  };
  panchangElements: {
    tithi: PanchangTithiInfo;
    vaar: {
      hinduVaar: string;
      lord: string;
      civilWeekday: string;
      civilDateFormatted: string;
      conventionNote: string;
    };
    nakshatra: PanchangNakshatraInfo;
    yoga: PanchangSpanElement;
    karana: PanchangKaranaInfo;
  };
  calendarDetails: {
    ritu: string;
    rituEnglish: string;
    shakaSamvat: number;
    vikramSamvat: number;
    samvatsaraName: string;
    ayan: 'Uttarayan' | 'Dakshinayan';
    amantaMaas: string;
    purnimantaMaas: string;
    isAdhikaMaas: boolean;
    calendarConventionNote: string;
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
  vedicClock: PanchangVedicClock;
  auspiciousTimings: {
    brahmaMuhurat: PanchangTimeWindow;
    abhijitMuhurat: PanchangTimeWindow;
  };
  inauspiciousTimings: {
    kantakaMrityu: PanchangTimeWindow;
    rahuKaal: PanchangTimeWindow;
    kaalvelaArdhayaam: PanchangTimeWindow;
    yamaghanta: PanchangTimeWindow;
    yamaganda: PanchangTimeWindow;
    gulikaKaal: PanchangTimeWindow;
  };
  chandrabalam: {
    transitMoonSign: string;
    transitMoonSignSanskrit: string;
    validUntilFormatted: string;
    favourableSigns: ChandrabalamSign[];
    basisExplanation: string;
  };
  tarabalam: {
    transitNakshatra: string;
    validUntilFormatted: string;
    favourableNakshatras: TarabalamNakshatra[];
    basisExplanation: string;
  };
  signs: {
    moonSign: string;
    moonSignSanskrit: string;
    moonSignIndex: number;
    moonSignEndUtc: string;
    moonSignTransitionFormatted: string;
    nextMoonSign: string;
    sunSign: string;
    sunSignSanskrit: string;
    sunSignIndex: number;
    sunSignEndUtc: string;
    sunSignTransitionFormatted: string;
    nextSunSign: string;
  };
  planetaryPositions: PanchangPlanetaryRow[];
  lagnaChart: DivisionalChartEntry;
  lagnaNote?: string;
}

const MOVABLE_KARANAS = [
  'Bava',
  'Balava',
  'Kaulava',
  'Taitila',
  'Garaja',
  'Vanija',
  'Vishti (Bhadra)',
] as const;

export const HINDU_MAAS_NAMES = [
  'Chaitra',
  'Vaishakha',
  'Jyeshtha',
  'Ashadha',
  'Shravana',
  'Bhadrapada',
  'Ashwin',
  'Kartika',
  'Margashirsha',
  'Pausha',
  'Magha',
  'Phalguna',
] as const;

const SAMVATSARA_60_CYCLE = [
  'Prabhava', 'Vibhava', 'Shukla', 'Pramoda', 'Prajapati', 'Angira',
  'Shrimukha', 'Bhava', 'Yuva', 'Dhata', 'Ishwara', 'Bahudhanya',
  'Pramathi', 'Vikrama', 'Vrisha', 'Chitrabhanu', 'Subhanu', 'Tarana',
  'Parthiva', 'Vyaya', 'Sarvajit', 'Sarvadhari', 'Virodhi', 'Vikriti',
  'Khara', 'Nandana', 'Vijaya', 'Jaya', 'Manmatha', 'Durmukha',
  'Hevilambi', 'Vilambi', 'Vikari', 'Sharvari', 'Plava', 'Shubhakrit',
  'Shobhakrit', 'Krodhi', 'Vishwavasu', 'Parabhava', 'Plavanga', 'Kilaka',
  'Saumya', 'Sadharana', 'Virodhikrit', 'Paridhavi', 'Pramadicha', 'Ananda',
  'Rakshasa', 'Nala', 'Pingala', 'Kalayukti', 'Siddharthi', 'Raudra',
  'Durmati', 'Dundubhi', 'Rudhirodgari', 'Raktakshi', 'Krodhana', 'Akshaya',
] as const;

const DRIK_RITUS = [
  { name: 'Vasant', english: 'Spring' },
  { name: 'Grishma', english: 'Summer' },
  { name: 'Varsha', english: 'Monsoon' },
  { name: 'Sharad', english: 'Autumn' },
  { name: 'Hemant', english: 'Pre-Winter' },
  { name: 'Shishir', english: 'Winter' },
] as const;

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

// 8-segment daytime weekday indices (1-based: 1..8) for Sun(0)..Sat(6)
const RAHU_KAAL_SEG = [8, 2, 7, 5, 6, 4, 3] as const;
const YAMAGANDA_SEG = [5, 4, 3, 2, 1, 7, 6] as const;
const GULIKA_SEG = [7, 6, 5, 4, 3, 2, 1] as const;

// 15-Muhurta daytime weekday indices (1-based: 1..15) for Sun(0)..Sat(6)
// Distinct from 8-segment Yamaganda: on Wednesday Yamaghanta is 8th Muhurta (overlapping Abhijit).
const KANTAKA_MRITYU_MUH = [10, 8, 6, 4, 2, 14, 12] as const;
const KAALVELA_ARDHAYAAM_MUH = [12, 10, 8, 6, 4, 2, 14] as const;
const YAMAGHANTA_MUH = [14, 12, 10, 8, 6, 4, 2] as const;

const TARA_FAVOURABLE_NAMES: Record<number, TarabalamNakshatra['taraName']> = {
  2: 'Sampat',
  4: 'Kshema',
  6: 'Sadhana',
  8: 'Mitra',
  9: 'Parama Mitra',
};

const CHANDRABALAM_FAVOURABLE_HOUSES = [1, 3, 6, 7, 10, 11] as const;

/**
 * Formats a Date in a target IANA timezone as YYYY-MM-DD.
 */
export function getLocalDateStringInZone(date: Date, timezoneId: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezoneId,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

/**
 * Adds or subtracts whole calendar days from a YYYY-MM-DD string (UTC calendar arithmetic).
 */
export function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  const yy = String(dt.getUTCFullYear()).padStart(4, '0');
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Validates YYYY-MM-DD strictly (rejecting invalid calendar dates like 2026-02-30).
 */
export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 1800 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const probe = new Date(Date.UTC(y, m - 1, d));
  return (
    probe.getUTCFullYear() === y &&
    probe.getUTCMonth() + 1 === m &&
    probe.getUTCDate() === d
  );
}

/**
 * Finds the exact UTC timestamp corresponding to local midnight (00:00:00)
 * of a YYYY-MM-DD civil date in an IANA timezone (DST-safe via iterative convergence).
 */
export function getLocalMidnightUtcMs(dateStr: string, timezoneId: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const naiveUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0);
  let guess = naiveUtcMs;
  for (let i = 0; i < 4; i++) {
    const offsetMin = getUtcOffsetMinutesAtInstant(new Date(guess), timezoneId);
    const nextGuess = naiveUtcMs - offsetMin * 60_000;
    if (Math.abs(nextGuess - guess) < 500) {
      guess = nextGuess;
      break;
    }
    guess = nextGuess;
  }
  return guess;
}

/**
 * Formats a UTC instant in the target timezone, appending short date if it crosses
 * onto a different calendar day from `referenceDateStr`.
 */
export function formatTimeInZone(
  utcMs: number,
  timezoneId: string,
  referenceDateStr?: string,
  includeSeconds = false
): string {
  const dt = new Date(utcMs);
  const timeStr = new Intl.DateTimeFormat('en-US', {
    timeZone: timezoneId,
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: true,
  }).format(dt);

  if (!referenceDateStr) return timeStr;
  const localDay = getLocalDateStringInZone(dt, timezoneId);
  if (localDay === referenceDateStr) return timeStr;

  const shortDate = new Intl.DateTimeFormat('en-US', {
    timeZone: timezoneId,
    month: 'short',
    day: 'numeric',
  }).format(dt);
  return `${timeStr}, ${shortDate}`;
}

export function formatCivilDateLong(dateStr: string, timezoneId: string): string {
  const noonUtc = getLocalMidnightUtcMs(dateStr, timezoneId) + 12 * 3600_000;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: timezoneId,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(noonUtc));
}

export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0m';
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${minutes}m`;
}

/**
 * Formats a full 0°–360° sidereal longitude as DMS (e.g. 233° 09' 35") using floored seconds
 * so angles near 359° 59' 59.9" never wrap to 360° or 0°.
 */
export function formatFullLongitudeDMS(deg: number): string {
  const norm = normalize360(deg);
  const totalSec = Math.min(360 * 3600 - 1, Math.floor(norm * 3600 + 1e-6));
  const d = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

/**
 * Formats a sign-relative 0°–30° longitude as DMS (e.g. 23° 09' 35") using floored seconds
 * so angles near 29° 59' 59.9" stay 29° 59' 59" and never wrap to 00° 00' 00".
 */
export function formatSignDegreeDMS(deg: number): string {
  const inSign = ((deg % 30) + 30) % 30;
  const totalSec = Math.min(30 * 3600 - 1, Math.floor(inSign * 3600 + 1e-6));
  const d = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

/**
 * Computes geocentric apparent tropical and Lahiri sidereal longitudes for Sun & Moon at a UTC instant
 * in the exact true-ecliptic-of-date frame used by ephemeris.ts (Rotation_EQJ_ECT).
 */
export function getSunMoonLongitudes(utcMs: number): {
  tropicalSun: number;
  siderealSun: number;
  siderealMoon: number;
  ayanamsha: number;
} {
  const time = Astronomy.MakeTime(new Date(utcMs));
  const ayanamsha = calculateLahiriAyanamsha(time);
  const rotEqjToEct = Astronomy.Rotation_EQJ_ECT(time);
  const sunVec = Astronomy.GeoVector(Astronomy.Body.Sun, time, true);
  const moonVec = Astronomy.GeoVector(Astronomy.Body.Moon, time, true);
  const tropicalSun = normalize360(
    Astronomy.SphereFromVector(Astronomy.RotateVector(rotEqjToEct, sunVec)).lon
  );
  const tropicalMoon = normalize360(
    Astronomy.SphereFromVector(Astronomy.RotateVector(rotEqjToEct, moonVec)).lon
  );
  return {
    tropicalSun,
    siderealSun: normalize360(tropicalSun - ayanamsha),
    siderealMoon: normalize360(tropicalMoon - ayanamsha),
    ayanamsha,
  };
}

/**
 * Signed angular distance in [-180, 180) from targetDeg to currentDeg.
 */
function signedAngleDiff(currentDeg: number, targetDeg: number): number {
  let d = (normalize360(currentDeg) - normalize360(targetDeg)) % 360;
  if (d >= 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/**
 * Numerically solves for the exact UTC timestamp when a monotonically increasing
 * angular function (Tithi, Karana, Nakshatra, Yoga, Moon Rashi) equals `targetDeg`.
 * Converges to < 0.5 seconds via bracketing + 30-step bisection.
 */
export function solveMonotonicAngleCrossing(
  angleFn: (utcMs: number) => number,
  targetDeg: number,
  startSearchMs: number,
  direction: 'backward' | 'forward',
  stepMs = 4 * 3600_000,
  maxSteps = 220
): number {
  const sign = direction === 'forward' ? 1 : -1;
  let tPrev = startSearchMs;
  let dPrev = signedAngleDiff(angleFn(tPrev), targetDeg);

  // If already right on the boundary
  if (Math.abs(dPrev) < 1e-6) return tPrev;

  let lo = tPrev;
  let hi = tPrev;
  let found = false;

  for (let i = 1; i <= maxSteps; i++) {
    const tCurr = startSearchMs + sign * i * stepMs;
    const dCurr = signedAngleDiff(angleFn(tCurr), targetDeg);

    // Check genuine zero-crossing (avoid wrap discontinuity across ±180°)
    const crossedForward = direction === 'forward' && dPrev <= 0 && dCurr >= 0 && (dCurr - dPrev) < 180;
    const crossedBackward = direction === 'backward' && dPrev >= 0 && dCurr <= 0 && (dPrev - dCurr) < 180;

    if (crossedForward) {
      lo = tPrev;
      hi = tCurr;
      found = true;
      break;
    }
    if (crossedBackward) {
      lo = tCurr;
      hi = tPrev;
      found = true;
      break;
    }

    tPrev = tCurr;
    dPrev = dCurr;
  }

  if (!found) {
    return tPrev;
  }

  for (let iter = 0; iter < 30; iter++) {
    const mid = (lo + hi) / 2;
    const dMid = signedAngleDiff(angleFn(mid), targetDeg);
    if (dMid < 0) {
      lo = mid;
    } else {
      hi = mid;
    }
    if (hi - lo < 500) break;
  }

  return Math.round((lo + hi) / 2);
}

export function searchBodyEventInWindow(
  body: Astronomy.Body,
  riseOrSet: 1 | -1,
  lat: number,
  lng: number,
  dayStartUtcMs: number,
  dayEndUtcMs: number
): number | null {
  const observer = new Astronomy.Observer(lat, lng, 0);
  const searchDays = (dayEndUtcMs - dayStartUtcMs) / 86_400_000 + 0.05;
  const ev = Astronomy.SearchRiseSet(body, observer, riseOrSet, new Date(dayStartUtcMs), searchDays);
  if (!ev) return null;
  const ms = ev.date.getTime();
  return ms >= dayStartUtcMs && ms < dayEndUtcMs ? ms : null;
}

export function getTithiName(tithiIndex0To29: number): string {
  const idx = ((tithiIndex0To29 % 30) + 30) % 30;
  if (idx === 14) return 'Purnima';
  if (idx === 29) return 'Amavasya';
  return TITHI_NAMES[idx % 15];
}

export function getKaranaMeta(karanaIndex: number): { name: string; karanaType: 'Movable' | 'Fixed' } {
  const idx = ((karanaIndex % 60) + 60) % 60;
  if (idx === 0) return { name: 'Kimstughna', karanaType: 'Fixed' };
  if (idx === 57) return { name: 'Shakuni', karanaType: 'Fixed' };
  if (idx === 58) return { name: 'Chatushpada', karanaType: 'Fixed' };
  if (idx === 59) return { name: 'Nagava', karanaType: 'Fixed' };
  return { name: MOVABLE_KARANAS[(idx - 1) % 7], karanaType: 'Movable' };
}

/**
 * Computes astronomical Hindu lunar month (Amanta & Purnimanta, including Adhika Masa),
 * Vikram Samvat, Shaka Samvat, 60-year Samvatsara name, Drik Ritu, and Ayan.
 */
export function computeHinduCalendarDetails(
  refUtcMs: number,
  dateStr: string,
  tithiIndex: number
): PanchangReport['calendarDetails'] {
  const { tropicalSun } = getSunMoonLongitudes(refUtcMs);
  const tithiAngleFn = (ms: number) => {
    const { siderealSun, siderealMoon } = getSunMoonLongitudes(ms);
    return normalize360(siderealMoon - siderealSun);
  };

  // Find bounding New Moons (Amavasya = 0° lunar elongation) safely across the 0°/360° seam.
  // Step 12h so we never skip over a ~29.5-day synodic month.
  const currentElongation = tithiAngleFn(refUtcMs);
  let prevNewMoonMs: number;
  let nextNewMoonMs: number;
  if (currentElongation < 0.5) {
    // Just after (or right on) New Moon: previous New Moon is immediately behind, next is ~29.5 days ahead
    prevNewMoonMs =
      currentElongation < 1e-6
        ? refUtcMs
        : solveMonotonicAngleCrossing(tithiAngleFn, 0, refUtcMs, 'backward', 1 * 3600_000, 36);
    nextNewMoonMs = solveMonotonicAngleCrossing(
      tithiAngleFn,
      0,
      refUtcMs + 2 * 86_400_000,
      'forward',
      12 * 3600_000,
      90
    );
  } else if (currentElongation > 359.5) {
    // Just before New Moon: previous New Moon is ~29.5 days behind, next is immediately ahead
    prevNewMoonMs = solveMonotonicAngleCrossing(
      tithiAngleFn,
      0,
      refUtcMs - 2 * 86_400_000,
      'backward',
      12 * 3600_000,
      90
    );
    nextNewMoonMs = solveMonotonicAngleCrossing(tithiAngleFn, 0, refUtcMs, 'forward', 1 * 3600_000, 36);
  } else {
    prevNewMoonMs = solveMonotonicAngleCrossing(tithiAngleFn, 0, refUtcMs, 'backward', 12 * 3600_000, 90);
    nextNewMoonMs = solveMonotonicAngleCrossing(tithiAngleFn, 0, refUtcMs, 'forward', 12 * 3600_000, 90);
  }

  const sunAtPrevNewMoon = getSunMoonLongitudes(prevNewMoonMs).siderealSun;
  const sunAtNextNewMoon = getSunMoonLongitudes(nextNewMoonMs).siderealSun;

  const r1 = Math.floor(sunAtPrevNewMoon / 30) % 12;
  const r2 = Math.floor(sunAtNextNewMoon / 30) % 12;

  const isAdhikaMaas = r1 === r2;
  const amantaIdx = (r1 + 1) % 12;
  const baseAmantaName = HINDU_MAAS_NAMES[amantaIdx];
  const amantaMaas = isAdhikaMaas ? `Adhika ${baseAmantaName}` : baseAmantaName;

  const isKrishnaPaksha = tithiIndex >= 15;
  let purnimantaMaas: string;
  if (isAdhikaMaas) {
    purnimantaMaas = `Adhika ${baseAmantaName}`;
  } else if (isKrishnaPaksha) {
    purnimantaMaas = HINDU_MAAS_NAMES[(amantaIdx + 1) % 12];
  } else {
    purnimantaMaas = baseAmantaName;
  }

  // Samvat year calculation (new year begins on Chaitra Shukla Pratipada, always in March/April).
  // In Jan/Feb (including when Amanta Margashirsha = 8 extends into early Jan), the new year has not started.
  const [gregYear, gregMonth] = dateStr.split('-').map(Number);
  const isBeforeChaitraNewYear = gregMonth <= 2 || (gregMonth <= 4 && amantaIdx >= 8);
  const shakaSamvat = isBeforeChaitraNewYear ? gregYear - 79 : gregYear - 78;
  const vikramSamvat = isBeforeChaitraNewYear ? gregYear + 56 : gregYear + 57;
  const samvatsaraIdx = (((shakaSamvat + 11) % 60) + 60) % 60;
  const samvatsaraName = SAMVATSARA_60_CYCLE[samvatsaraIdx];

  // Ayan (Solstice half-year based on tropical Sun longitude)
  const ayan: 'Uttarayan' | 'Dakshinayan' =
    tropicalSun >= 90 && tropicalSun < 270 ? 'Dakshinayan' : 'Uttarayan';

  // Drik Ritu (6 tropical seasons of 60° starting from 330° / Vernal transition)
  const rituIdx = Math.floor(normalize360(tropicalSun - 330) / 60) % 6;
  const rituMeta = DRIK_RITUS[rituIdx];

  return {
    ritu: rituMeta.name,
    rituEnglish: rituMeta.english,
    shakaSamvat,
    vikramSamvat,
    samvatsaraName,
    ayan,
    amantaMaas,
    purnimantaMaas,
    isAdhikaMaas,
    calendarConventionNote:
      'Lunar months follow Drik Ganita (Lahiri Chitrapaksha); Amanta ends on Amavasya, Purnimanta ends on Purnima. Samvatsara follows the 60-year Shaka/Drik cycle.',
  };
}

/**
 * Computes the Vedic Clock (60 Ghati Ahoratra / 30 Ghati Dinamana) for any timestamp
 * given the active sunrise, sunset, and next sunrise.
 */
export function computeVedicClockAtInstant(params: {
  referenceUtcMs: number;
  activeSunriseMs: number | null;
  activeSunsetMs: number | null;
  activeNextSunriseMs: number | null;
  timezoneId: string;
  dateStr: string;
}): PanchangVedicClock {
  const { referenceUtcMs, activeSunriseMs, activeSunsetMs, activeNextSunriseMs, timezoneId, dateStr } = params;

  const refFormatted = formatTimeInZone(referenceUtcMs, timezoneId, undefined, true);
  const explanation =
    'In the traditional Vedic clock, one full day (Ahoratra) runs from local sunrise to the next sunrise and is divided into 60 Ghatis (roughly 30 Ghatis of daytime / Dinamana and 30 Ghatis of nighttime / Ratrimana on equinoxes). Each Ghati equals 60 Palas (~24 minutes), and each Pala equals 60 Vipalas (~24 seconds).';

  if (activeSunriseMs === null || activeNextSunriseMs === null || activeNextSunriseMs <= activeSunriseMs) {
    return {
      available: false,
      convention: '60 Ghati (Ahoratra) / 30 Ghati (Dinamana)',
      referenceUtc: new Date(referenceUtcMs).toISOString(),
      referenceLocalFormatted: refFormatted,
      ghati: null,
      pala: null,
      vipala: null,
      formattedGhatiPala: 'Unavailable',
      dinamanaGhati: null,
      dinamanaPala: null,
      dinamanaFormatted: 'Unavailable',
      dayProgressPercent: null,
      isDaytime: null,
      timeRemainingUntilSunsetMs: null,
      timeRemainingUntilSunsetFormatted: 'Unavailable',
      nextSunriseUtc: activeNextSunriseMs ? new Date(activeNextSunriseMs).toISOString() : null,
      nextSunriseFormatted: activeNextSunriseMs ? formatTimeInZone(activeNextSunriseMs, timezoneId, dateStr) : 'Unavailable',
      activeSunriseUtc: null,
      activeNextSunriseUtc: null,
      activeSunsetUtc: null,
      unavailableReason: 'Continuous polar daylight or polar night prevents sunrise-to-sunrise Ghati calculation on this date.',
      explanation,
    };
  }

  const ahoratraMs = activeNextSunriseMs - activeSunriseMs;
  const elapsedMs = Math.max(0, Math.min(ahoratraMs - 1, referenceUtcMs - activeSunriseMs));
  const totalGhatis = (elapsedMs / ahoratraMs) * 60;
  const ghati = Math.floor(totalGhatis);
  const palaFloat = (totalGhatis - ghati) * 60;
  const pala = Math.floor(palaFloat);
  const vipala = Math.floor((palaFloat - pala) * 60);

  let dinamanaGhati: number | null = null;
  let dinamanaPala: number | null = null;
  let dinamanaFormatted = 'Unavailable';
  let dayProgressPercent: number | null = null;
  let isDaytime: boolean | null = null;
  let timeRemainingUntilSunsetMs: number | null = null;
  let timeRemainingUntilSunsetFormatted = 'Unavailable';

  if (activeSunsetMs !== null && activeSunsetMs > activeSunriseMs) {
    const dayDurationMs = activeSunsetMs - activeSunriseMs;
    const dinamanaTotalGhatis = (dayDurationMs / ahoratraMs) * 60;
    dinamanaGhati = Math.floor(dinamanaTotalGhatis);
    dinamanaPala = Math.floor((dinamanaTotalGhatis - dinamanaGhati) * 60);
    dinamanaFormatted = `${dinamanaGhati} Gh ${String(dinamanaPala).padStart(2, '0')} Pa`;

    if (referenceUtcMs < activeSunriseMs) {
      dayProgressPercent = 0;
      isDaytime = false;
      timeRemainingUntilSunsetMs = activeSunsetMs - referenceUtcMs;
      timeRemainingUntilSunsetFormatted = formatDurationMs(timeRemainingUntilSunsetMs);
    } else if (referenceUtcMs <= activeSunsetMs) {
      dayProgressPercent = Number((((referenceUtcMs - activeSunriseMs) / dayDurationMs) * 100).toFixed(1));
      isDaytime = true;
      timeRemainingUntilSunsetMs = activeSunsetMs - referenceUtcMs;
      timeRemainingUntilSunsetFormatted = formatDurationMs(timeRemainingUntilSunsetMs);
    } else {
      dayProgressPercent = 100;
      isDaytime = false;
      timeRemainingUntilSunsetMs = 0;
      timeRemainingUntilSunsetFormatted = 'Sunset passed';
    }
  }

  return {
    available: true,
    convention: '60 Ghati (Ahoratra) / 30 Ghati (Dinamana)',
    referenceUtc: new Date(referenceUtcMs).toISOString(),
    referenceLocalFormatted: refFormatted,
    ghati,
    pala,
    vipala,
    formattedGhatiPala: `${String(ghati).padStart(2, '0')} Gh : ${String(pala).padStart(2, '0')} Pa : ${String(vipala).padStart(2, '0')} Vi`,
    dinamanaGhati,
    dinamanaPala,
    dinamanaFormatted,
    dayProgressPercent,
    isDaytime,
    timeRemainingUntilSunsetMs,
    timeRemainingUntilSunsetFormatted,
    nextSunriseUtc: new Date(activeNextSunriseMs).toISOString(),
    nextSunriseFormatted: formatTimeInZone(activeNextSunriseMs, timezoneId, dateStr),
    activeSunriseUtc: new Date(activeSunriseMs).toISOString(),
    activeNextSunriseUtc: new Date(activeNextSunriseMs).toISOString(),
    activeSunsetUtc: activeSunsetMs ? new Date(activeSunsetMs).toISOString() : null,
    explanation,
  };
}

function buildMuhuratWindow(params: {
  key: string;
  name: string;
  startMs: number | null;
  endMs: number | null;
  timezoneId: string;
  dateStr: string;
  basisNote: string;
  available?: boolean;
  statusNote?: string;
}): PanchangTimeWindow {
  const { key, name, startMs, endMs, timezoneId, dateStr, basisNote, available = true, statusNote } = params;
  if (!available || startMs === null || endMs === null) {
    return {
      key,
      name,
      available: false,
      startUtc: startMs ? new Date(startMs).toISOString() : null,
      endUtc: endMs ? new Date(endMs).toISOString() : null,
      startTimeFormatted: 'Unavailable',
      endTimeFormatted: 'Unavailable',
      durationMinutes: null,
      statusNote: statusNote || 'Unavailable because sunrise or sunset does not occur on this date.',
      basisNote,
    };
  }
  const durationMinutes = Math.round((endMs - startMs) / 60_000);
  return {
    key,
    name,
    available: true,
    startUtc: new Date(startMs).toISOString(),
    endUtc: new Date(endMs).toISOString(),
    startTimeFormatted: formatTimeInZone(startMs, timezoneId, dateStr),
    endTimeFormatted: formatTimeInZone(endMs, timezoneId, dateStr),
    durationMinutes,
    statusNote,
    basisNote,
  };
}

/**
 * Primary Automatic Today Panchang Calculation Function.
 * Computes all astronomical, calendar, Muhurat, Vedic Clock, Chandrabalam, Tarabalam,
 * Planetary Positions, and North Indian Lagna Chart details dynamically.
 */
export function calculateTodayPanchang(query: PanchangQuery = {}): PanchangReport {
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

  const nowMs = typeof query.referenceUtcMs === 'number' && Number.isFinite(query.referenceUtcMs)
    ? query.referenceUtcMs
    : Date.now();

  const todayInZone = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const dateStr = query.date && query.date.trim() ? query.date.trim() : todayInZone;

  if (!isValidIsoDate(dateStr)) {
    throw new Error('Date must be a valid YYYY-MM-DD calendar date between 1800 and 2200.');
  }

  const isTodayInLocation = dateStr === todayInZone;
  const city = (query.city || DEFAULT_PANCHANG_CITY.name).trim();
  const state = (query.state ?? (city === DEFAULT_PANCHANG_CITY.name ? DEFAULT_PANCHANG_CITY.state : '')).trim();
  const country = (query.country || DEFAULT_PANCHANG_CITY.country).trim();

  // Exact local day boundaries (handles 23h/25h DST transition days accurately)
  const dayStartUtcMs = getLocalMidnightUtcMs(dateStr, timezoneId);
  const nextDateStr = shiftDateString(dateStr, 1);
  const prevDateStr = shiftDateString(dateStr, -1);
  const dayEndUtcMs = getLocalMidnightUtcMs(nextDateStr, timezoneId);
  const prevDayStartUtcMs = getLocalMidnightUtcMs(prevDateStr, timezoneId);
  const nextDayEndUtcMs = getLocalMidnightUtcMs(shiftDateString(dateStr, 2), timezoneId);

  // Sun & Moon rise/set events strictly inside the local civil day
  const sunriseMs = searchBodyEventInWindow(Astronomy.Body.Sun, +1, lat, lng, dayStartUtcMs, dayEndUtcMs);
  const sunsetMs = searchBodyEventInWindow(Astronomy.Body.Sun, -1, lat, lng, dayStartUtcMs, dayEndUtcMs);
  const nextSunriseMs = searchBodyEventInWindow(Astronomy.Body.Sun, +1, lat, lng, dayEndUtcMs, nextDayEndUtcMs);
  const prevSunriseMs = searchBodyEventInWindow(Astronomy.Body.Sun, +1, lat, lng, prevDayStartUtcMs, dayStartUtcMs);
  const prevSunsetMs = searchBodyEventInWindow(Astronomy.Body.Sun, -1, lat, lng, prevDayStartUtcMs, dayStartUtcMs);

  const moonriseMs = searchBodyEventInWindow(Astronomy.Body.Moon, +1, lat, lng, dayStartUtcMs, dayEndUtcMs);
  const moonsetMs = searchBodyEventInWindow(Astronomy.Body.Moon, -1, lat, lng, dayStartUtcMs, dayEndUtcMs);

  // Choose canonical reference instant:
  // - If viewing Today (or explicit referenceUtcMs inside this local day): use that exact live instant.
  // - Otherwise (historical/future date): use local Sunrise (Udaya Panchang standard), falling back to 06:00 local.
  let referenceUtcMs: number;
  let referenceLabel: string;
  if (typeof query.referenceUtcMs === 'number' && query.referenceUtcMs >= dayStartUtcMs && query.referenceUtcMs < dayEndUtcMs) {
    referenceUtcMs = query.referenceUtcMs;
    referenceLabel = isTodayInLocation ? 'Current Local Time' : 'Selected Reference Time';
  } else if (isTodayInLocation) {
    referenceUtcMs = nowMs;
    referenceLabel = 'Current Local Time';
  } else if (sunriseMs !== null) {
    referenceUtcMs = sunriseMs;
    referenceLabel = 'Local Sunrise (Udaya Lagna)';
  } else {
    referenceUtcMs = dayStartUtcMs + 6 * 3600_000;
    referenceLabel = '06:00 AM Local (Polar Reference)';
  }

  const utcOffsetMinutes = getUtcOffsetMinutesAtInstant(new Date(referenceUtcMs), timezoneId);

  // Civil weekday & Hindu Vaar (Vedic day begins at Sunrise)
  const [yNum, mNum, dNum] = dateStr.split('-').map(Number);
  const civilWeekdayIndex = new Date(Date.UTC(yNum, mNum - 1, dNum)).getUTCDay();
  const civilWeekday = WEEKDAY_NAMES[civilWeekdayIndex];
  const isBeforeTodaySunrise = sunriseMs !== null && referenceUtcMs < sunriseMs;
  const hinduVaarIndex = isBeforeTodaySunrise ? (civilWeekdayIndex + 6) % 7 : civilWeekdayIndex;
  const hinduVaarMeta = VAARA_INFO[hinduVaarIndex];

  // Sidereal Sun & Moon at reference instant
  const { siderealSun, siderealMoon, ayanamsha } = getSunMoonLongitudes(referenceUtcMs);

  // Angular functions for root-finding
  const tithiAngleFn = (ms: number) => {
    const p = getSunMoonLongitudes(ms);
    return normalize360(p.siderealMoon - p.siderealSun);
  };
  const moonAngleFn = (ms: number) => getSunMoonLongitudes(ms).siderealMoon;
  const yogaAngleFn = (ms: number) => {
    const p = getSunMoonLongitudes(ms);
    return normalize360(p.siderealSun + p.siderealMoon);
  };

  // 1. TITHI (30 divisions of 12° each)
  const tithiAngle = normalize360(siderealMoon - siderealSun);
  const tithiIndex = Math.floor(tithiAngle / 12) % 30;
  const tithiStartDeg = tithiIndex * 12;
  const tithiEndDeg = (tithiIndex + 1) * 12;
  const tithiStartMs = solveMonotonicAngleCrossing(tithiAngleFn, tithiStartDeg, referenceUtcMs, 'backward', 4 * 3600_000);
  const tithiEndMs = solveMonotonicAngleCrossing(tithiAngleFn, tithiEndDeg, referenceUtcMs, 'forward', 4 * 3600_000);
  const nextTithiIndex = (tithiIndex + 1) % 30;
  const paksha: 'Shukla Paksha' | 'Krishna Paksha' = tithiIndex < 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const nextPaksha: 'Shukla Paksha' | 'Krishna Paksha' = nextTithiIndex < 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const tithiRemainingMs = Math.max(0, tithiEndMs - referenceUtcMs);

  // 2. NAKSHATRA (27 divisions of 360/27 = 13.333333° each; 108 Padas of 3.333333° each)
  const nakSpan = 360 / 27;
  const padaSpan = 360 / 108;
  const nakInfo = getNakshatraInfo(siderealMoon);
  const nakStartDeg = nakInfo.index * nakSpan;
  const nakEndDeg = (nakInfo.index + 1) * nakSpan;
  const nakStartMs = solveMonotonicAngleCrossing(moonAngleFn, nakStartDeg, referenceUtcMs, 'backward', 4 * 3600_000);
  const nakEndMs = solveMonotonicAngleCrossing(moonAngleFn, nakEndDeg, referenceUtcMs, 'forward', 4 * 3600_000);
  const globalPadaIdx = nakInfo.index * 4 + (nakInfo.pada - 1);
  const padaEndMs = solveMonotonicAngleCrossing(
    moonAngleFn,
    (globalPadaIdx + 1) * padaSpan,
    referenceUtcMs,
    'forward',
    2 * 3600_000
  );
  const nextNakIndex = (nakInfo.index + 1) % 27;
  const nakRemainingMs = Math.max(0, nakEndMs - referenceUtcMs);

  // 3. YOGA (27 divisions of 360/27° of Sun + Moon)
  const yogaAngle = normalize360(siderealSun + siderealMoon);
  const yogaIndex = Math.floor(yogaAngle / nakSpan) % 27;
  const yogaStartMs = solveMonotonicAngleCrossing(yogaAngleFn, yogaIndex * nakSpan, referenceUtcMs, 'backward', 4 * 3600_000);
  const yogaEndMs = solveMonotonicAngleCrossing(yogaAngleFn, (yogaIndex + 1) * nakSpan, referenceUtcMs, 'forward', 4 * 3600_000);
  const nextYogaIndex = (yogaIndex + 1) % 27;
  const yogaRemainingMs = Math.max(0, yogaEndMs - referenceUtcMs);

  // 4. KARANA (60 divisions of 6° each)
  const karanaIndex = Math.floor(tithiAngle / 6) % 60;
  const karanaMeta = getKaranaMeta(karanaIndex);
  const nextKaranaIndex = (karanaIndex + 1) % 60;
  const nextKaranaMeta = getKaranaMeta(nextKaranaIndex);
  const karanaStartMs = solveMonotonicAngleCrossing(tithiAngleFn, karanaIndex * 6, referenceUtcMs, 'backward', 3 * 3600_000);
  const karanaEndMs = solveMonotonicAngleCrossing(tithiAngleFn, (karanaIndex + 1) * 6, referenceUtcMs, 'forward', 3 * 3600_000);
  const karanaRemainingMs = Math.max(0, karanaEndMs - referenceUtcMs);

  // 5. HINDU CALENDAR (Maas, Samvat, Samvatsara, Ritu, Ayan)
  const calendarDetails = computeHinduCalendarDetails(referenceUtcMs, dateStr, tithiIndex);

  // 6. VEDIC CLOCK (using active sunrise-to-sunrise window for referenceUtcMs)
  const activeSunriseMs = isBeforeTodaySunrise ? prevSunriseMs : sunriseMs;
  const activeSunsetMs = isBeforeTodaySunrise ? prevSunsetMs : sunsetMs;
  const activeNextSunriseMs = isBeforeTodaySunrise ? sunriseMs : nextSunriseMs;
  const vedicClock = computeVedicClockAtInstant({
    referenceUtcMs,
    activeSunriseMs,
    activeSunsetMs,
    activeNextSunriseMs,
    timezoneId,
    dateStr,
  });

  // 7. SHUBH & ASHUBHA MUHURATS (all dynamically derived from today's local Sunrise & Sunset)
  const hasSunDay = sunriseMs !== null && sunsetMs !== null && sunsetMs > sunriseMs;
  const dayLenMs = hasSunDay ? sunsetMs! - sunriseMs! : 0;
  const seg8Ms = dayLenMs / 8;
  const muh15Ms = dayLenMs / 15;
  const wd = civilWeekdayIndex; // Daytime muhurats between today's sunrise & sunset belong to today's sunrise weekday

  const brahmaMuhurat = buildMuhuratWindow({
    key: 'brahmaMuhurat',
    name: 'Brahma Muhurat',
    startMs: sunriseMs !== null ? sunriseMs - 96 * 60_000 : null,
    endMs: sunriseMs !== null ? sunriseMs - 48 * 60_000 : null,
    timezoneId,
    dateStr,
    available: sunriseMs !== null,
    basisNote: 'Starts 2 Muhurtas (96 min) before local sunrise and ends 1 Muhurta (48 min) before sunrise.',
  });

  const isWednesday = wd === 3;
  const abhijitStartMs = hasSunDay ? sunriseMs! + 7 * muh15Ms : null;
  const abhijitEndMs = hasSunDay ? sunriseMs! + 8 * muh15Ms : null;
  const abhijitMuhurat = buildMuhuratWindow({
    key: 'abhijitMuhurat',
    name: 'Abhijit Muhurat',
    startMs: abhijitStartMs,
    endMs: abhijitEndMs,
    timezoneId,
    dateStr,
    available: hasSunDay && !isWednesday,
    statusNote: !hasSunDay
      ? 'Unavailable because sunrise or sunset does not occur on this date.'
      : isWednesday
        ? `Avoided on Wednesdays per traditional Panchang convention (overlaps Wednesday Yamaghanta; local midday window is ${formatTimeInZone(abhijitStartMs!, timezoneId, dateStr)} – ${formatTimeInZone(abhijitEndMs!, timezoneId, dateStr)}).`
        : undefined,
    basisNote: '8th of 15 equal daytime Muhurtas, centered on local solar noon (avoided on Wednesdays).',
  });

  const makeSeg8Window = (key: string, name: string, segIdx1Based: number, basisNote: string) =>
    buildMuhuratWindow({
      key,
      name,
      startMs: hasSunDay ? sunriseMs! + (segIdx1Based - 1) * seg8Ms : null,
      endMs: hasSunDay ? sunriseMs! + segIdx1Based * seg8Ms : null,
      timezoneId,
      dateStr,
      available: hasSunDay,
      basisNote,
    });

  const makeMuh15Window = (key: string, name: string, muhIdx1Based: number, basisNote: string) =>
    buildMuhuratWindow({
      key,
      name,
      startMs: hasSunDay ? sunriseMs! + (muhIdx1Based - 1) * muh15Ms : null,
      endMs: hasSunDay ? sunriseMs! + muhIdx1Based * muh15Ms : null,
      timezoneId,
      dateStr,
      available: hasSunDay,
      basisNote,
    });

  const inauspiciousTimings = {
    kantakaMrityu: makeMuh15Window(
      'kantakaMrityu',
      'Kantaka / Mrityu',
      KANTAKA_MRITYU_MUH[wd],
      `Daytime Muhurta ${KANTAKA_MRITYU_MUH[wd]} of 15 for ${civilWeekday} (sunrise-to-sunset division).`
    ),
    rahuKaal: makeSeg8Window(
      'rahuKaal',
      'Rahu Kaal',
      RAHU_KAAL_SEG[wd],
      `Segment ${RAHU_KAAL_SEG[wd]} of 8 equal daytime divisions for ${civilWeekday}.`
    ),
    kaalvelaArdhayaam: makeMuh15Window(
      'kaalvelaArdhayaam',
      'Kaalvela / Ardhayaam',
      KAALVELA_ARDHAYAAM_MUH[wd],
      `Daytime Muhurta ${KAALVELA_ARDHAYAAM_MUH[wd]} of 15 for ${civilWeekday}.`
    ),
    yamaghanta: makeMuh15Window(
      'yamaghanta',
      'Yamaghanta',
      YAMAGHANTA_MUH[wd],
      `Daytime Muhurta ${YAMAGHANTA_MUH[wd]} of 15 for ${civilWeekday} (distinct from 8-part Yamaganda).`
    ),
    yamaganda: makeSeg8Window(
      'yamaganda',
      'Yamaganda',
      YAMAGANDA_SEG[wd],
      `Segment ${YAMAGANDA_SEG[wd]} of 8 equal daytime divisions for ${civilWeekday}.`
    ),
    gulikaKaal: makeSeg8Window(
      'gulikaKaal',
      'Gulika Kaal',
      GULIKA_SEG[wd],
      `Segment ${GULIKA_SEG[wd]} of 8 equal daytime divisions for ${civilWeekday}.`
    ),
  };

  // 8. MOON SIGN & SUN SIGN (BOTH WITH NEXT TRANSITION TIME)
  const moonSignMeta = getZodiacSign(siderealMoon);
  const sunSignMeta = getZodiacSign(siderealSun);
  const moonSignEndDeg = (moonSignMeta.index + 1) * 30;
  const moonSignEndMs = solveMonotonicAngleCrossing(moonAngleFn, moonSignEndDeg, referenceUtcMs, 'forward', 6 * 3600_000);
  const nextMoonSignMeta = ZODIAC_SIGNS[(moonSignMeta.index + 1) % 12];
  const moonSignTransitionFormatted = formatTimeInZone(moonSignEndMs, timezoneId, dateStr);

  const sunAngleFn = (ms: number) => getSunMoonLongitudes(ms).siderealSun;
  const sunSignEndDeg = (sunSignMeta.index + 1) * 30;
  const sunSignEndMs = solveMonotonicAngleCrossing(sunAngleFn, sunSignEndDeg, referenceUtcMs, 'forward', 24 * 3600_000, 45);
  const nextSunSignMeta = ZODIAC_SIGNS[(sunSignMeta.index + 1) % 12];
  const sunSignTransitionFormatted = formatTimeInZone(sunSignEndMs, timezoneId, dateStr);

  // 9. CHANDRABALAM (Birth Rashis for which transit Moon falls in 1, 3, 6, 7, 10, 11)
  const favourableSigns: ChandrabalamSign[] = CHANDRABALAM_FAVOURABLE_HOUSES.map((house) => {
    const birthSignIdx = (moonSignMeta.index - (house - 1) + 12) % 12;
    const z = ZODIAC_SIGNS[birthSignIdx];
    return {
      signIndex: birthSignIdx,
      name: z.en,
      sanskritName: z.hi,
      houseFromMoon: house,
    };
  }).sort((a, b) => a.signIndex - b.signIndex);

  // 10. TARABALAM (Birth Nakshatras for which transit Nakshatra is Sampat 2, Kshema 4, Sadhana 6, Mitra 8, Parama Mitra 9)
  const favourableNakshatras: TarabalamNakshatra[] = [];
  for (let birthNak = 0; birthNak < 27; birthNak++) {
    const dist = (nakInfo.index - birthNak + 27) % 27;
    const taraNumber = (dist % 9) + 1;
    const taraName = TARA_FAVOURABLE_NAMES[taraNumber];
    if (taraName) {
      favourableNakshatras.push({
        nakshatraIndex: birthNak,
        name: NAKSHATRA_DATA[birthNak].name,
        taraNumber,
        taraName,
      });
    }
  }

  // 11. PLANETARY POSITIONS (Ascendant + 9 Grahas) & NORTH INDIAN LAGNA CHART (D1)
  const refDate = new Date(referenceUtcMs);
  const rawPlanets = computeAllPlanetsEphemeris(refDate);
  const angles = computeAngles(refDate, lat, lng);
  const ascSidereal = normalize360(angles.ascTropical - ayanamsha);
  const ascSignMeta = getZodiacSign(ascSidereal);
  const ascNakMeta = getNakshatraInfo(ascSidereal);

  const vedicPlanets = buildVedicPlanets(rawPlanets, ayanamsha, ascSignMeta.index);
  const { divisionalChartDetails } = buildAllDivisionalCharts(vedicPlanets, ascSidereal);

  const ascRow: PanchangPlanetaryRow = {
    planet: 'Ascendant',
    hindiName: 'लग्न (Lagna)',
    rashi: ascSignMeta.en,
    hindiRashi: ascSignMeta.hi,
    rashiIndex: ascSignMeta.index,
    longitude: formatFullLongitudeDMS(ascSidereal),
    longitudeInSign: formatSignDegreeDMS(ascSidereal),
    siderealLongitude: Number(ascSidereal.toFixed(4)),
    nakshatra: ascNakMeta.name,
    pada: ascNakMeta.pada,
    isRetrograde: false,
  };

  // Order: Ascendant, Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Rahu, Ketu
  const orderedNames = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Rahu', 'Ketu'];
  const planetRows: PanchangPlanetaryRow[] = [ascRow];
  for (const name of orderedNames) {
    const p = vedicPlanets.find((vp) => vp.name === name);
    if (!p) continue;
    planetRows.push({
      planet: p.name,
      hindiName: p.hindiName,
      rashi: p.sign,
      hindiRashi: p.hindiSign,
      rashiIndex: p.signIndex,
      longitude: formatFullLongitudeDMS(p.siderealLongitude),
      longitudeInSign: formatSignDegreeDMS(p.siderealLongitude),
      siderealLongitude: Number(p.siderealLongitude.toFixed(4)),
      nakshatra: p.nakshatra,
      pada: p.pada,
      isRetrograde: p.isRetrograde,
    });
  }

  const lagnaNote =
    Math.abs(lat) >= 66.5
      ? 'High-latitude polar notice: above ±66.5° latitude, the ecliptic-horizon Ascendant (Lagna) behaves non-uniformly and Udaya Lagna uses a 06:00 local reference when sunrise does not occur.'
      : undefined;

  const sunUnavailableReason =
    !hasSunDay
      ? 'Sunrise or sunset does not occur at this high-latitude coordinate on this date (polar day or polar night).'
      : undefined;

  const moonUnavailableNote =
    moonriseMs === null || moonsetMs === null
      ? 'Due to the ~24h 50m lunar day cycle (or polar latitude), Moonrise or Moonset can naturally skip a calendar date.'
      : undefined;

  return {
    engineVersion: PANCHANG_ENGINE_VERSION,
    generatedAtUtc: new Date().toISOString(),
    location: {
      city,
      state,
      country,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      timezoneId,
      utcOffsetMinutes,
      utcOffsetFormatted: formatUtcOffset(utcOffsetMinutes),
      ...(query.isStateEstimate
        ? {
            isStateEstimate: true,
            locationPrecisionNote: query.locationPrecisionNote,
          }
        : {}),
    },
    dateInfo: {
      date: dateStr,
      isTodayInLocation,
      civilWeekday,
      civilWeekdayIndex,
      civilDateFormatted: formatCivilDateLong(dateStr, timezoneId),
      hinduVaar: hinduVaarMeta.name,
      hinduVaarLord: hinduVaarMeta.lord,
      hinduVaarIndex,
      referenceUtc: new Date(referenceUtcMs).toISOString(),
      referenceLocalTimeFormatted: formatTimeInZone(referenceUtcMs, timezoneId, undefined, false),
      referenceLabel,
      ayanamshaName: 'Lahiri (Chitrapaksha)',
      ayanamshaValue: formatFullLongitudeDMS(ayanamsha),
    },
    panchangElements: {
      tithi: {
        index: tithiIndex + 1,
        name: getTithiName(tithiIndex),
        paksha,
        tithiInPaksha: (tithiIndex % 15) + 1,
        startUtc: new Date(tithiStartMs).toISOString(),
        endUtc: new Date(tithiEndMs).toISOString(),
        startTimeFormatted: formatTimeInZone(tithiStartMs, timezoneId, dateStr),
        endTimeFormatted: formatTimeInZone(tithiEndMs, timezoneId, dateStr),
        remainingMs: tithiRemainingMs,
        remainingFormatted: formatDurationMs(tithiRemainingMs),
        nextName: getTithiName(nextTithiIndex),
        nextIndex: nextTithiIndex + 1,
        nextPaksha,
      },
      vaar: {
        hinduVaar: hinduVaarMeta.name,
        lord: hinduVaarMeta.lord,
        civilWeekday,
        civilDateFormatted: formatCivilDateLong(dateStr, timezoneId),
        conventionNote: isBeforeTodaySunrise
          ? `Before local sunrise (${formatTimeInZone(sunriseMs!, timezoneId, dateStr)}), the Vedic Vaar remains ${hinduVaarMeta.name} until sunrise.`
          : 'In Vedic astrology, each Vaar (weekday) runs from local sunrise to the next sunrise.',
      },
      nakshatra: {
        index: nakInfo.index + 1,
        name: nakInfo.name,
        pada: nakInfo.pada,
        padaEndUtc: new Date(padaEndMs).toISOString(),
        lord: nakInfo.lord,
        gana: nakInfo.gana,
        startUtc: new Date(nakStartMs).toISOString(),
        endUtc: new Date(nakEndMs).toISOString(),
        startTimeFormatted: formatTimeInZone(nakStartMs, timezoneId, dateStr),
        endTimeFormatted: formatTimeInZone(nakEndMs, timezoneId, dateStr),
        remainingMs: nakRemainingMs,
        remainingFormatted: formatDurationMs(nakRemainingMs),
        nextName: NAKSHATRA_DATA[nextNakIndex].name,
        nextIndex: nextNakIndex + 1,
      },
      yoga: {
        index: yogaIndex + 1,
        name: NITYA_YOGA_NAMES[yogaIndex],
        startUtc: new Date(yogaStartMs).toISOString(),
        endUtc: new Date(yogaEndMs).toISOString(),
        startTimeFormatted: formatTimeInZone(yogaStartMs, timezoneId, dateStr),
        endTimeFormatted: formatTimeInZone(yogaEndMs, timezoneId, dateStr),
        remainingMs: yogaRemainingMs,
        remainingFormatted: formatDurationMs(yogaRemainingMs),
        nextName: NITYA_YOGA_NAMES[nextYogaIndex],
        nextIndex: nextYogaIndex + 1,
      },
      karana: {
        index: karanaIndex + 1,
        name: karanaMeta.name,
        karanaType: karanaMeta.karanaType,
        startUtc: new Date(karanaStartMs).toISOString(),
        endUtc: new Date(karanaEndMs).toISOString(),
        startTimeFormatted: formatTimeInZone(karanaStartMs, timezoneId, dateStr),
        endTimeFormatted: formatTimeInZone(karanaEndMs, timezoneId, dateStr),
        remainingMs: karanaRemainingMs,
        remainingFormatted: formatDurationMs(karanaRemainingMs),
        nextName: nextKaranaMeta.name,
        nextIndex: nextKaranaIndex + 1,
      },
    },
    calendarDetails,
    sunMoonTimings: {
      sunriseUtc: sunriseMs !== null ? new Date(sunriseMs).toISOString() : null,
      sunriseFormatted: sunriseMs !== null ? formatTimeInZone(sunriseMs, timezoneId, dateStr) : 'Unavailable',
      sunsetUtc: sunsetMs !== null ? new Date(sunsetMs).toISOString() : null,
      sunsetFormatted: sunsetMs !== null ? formatTimeInZone(sunsetMs, timezoneId, dateStr) : 'Unavailable',
      moonriseUtc: moonriseMs !== null ? new Date(moonriseMs).toISOString() : null,
      moonriseFormatted: moonriseMs !== null ? formatTimeInZone(moonriseMs, timezoneId, dateStr) : 'No Moonrise',
      moonsetUtc: moonsetMs !== null ? new Date(moonsetMs).toISOString() : null,
      moonsetFormatted: moonsetMs !== null ? formatTimeInZone(moonsetMs, timezoneId, dateStr) : 'No Moonset',
      sunUnavailableReason,
      moonUnavailableNote,
    },
    vedicClock,
    auspiciousTimings: {
      brahmaMuhurat,
      abhijitMuhurat,
    },
    inauspiciousTimings,
    chandrabalam: {
      transitMoonSign: moonSignMeta.en,
      transitMoonSignSanskrit: moonSignMeta.hi,
      validUntilFormatted: moonSignTransitionFormatted,
      favourableSigns,
      basisExplanation:
        'Chandrabalam is favourable for birth Moon signs (Janma Rashis) from which the current transit Moon occupies the 1st, 3rd, 6th, 7th, 10th, or 11th house.',
    },
    tarabalam: {
      transitNakshatra: nakInfo.name,
      validUntilFormatted: formatTimeInZone(nakEndMs, timezoneId, dateStr),
      favourableNakshatras,
      basisExplanation:
        'Tarabalam counts from your birth star (Janma Nakshatra) to the current transit Nakshatra modulo 9; Sampat (2), Kshema (4), Sadhana (6), Mitra (8), and Parama Mitra (9) are auspicious.',
    },
    signs: {
      moonSign: moonSignMeta.en,
      moonSignSanskrit: moonSignMeta.hi,
      moonSignIndex: moonSignMeta.index,
      moonSignEndUtc: new Date(moonSignEndMs).toISOString(),
      moonSignTransitionFormatted,
      nextMoonSign: nextMoonSignMeta.en,
      sunSign: sunSignMeta.en,
      sunSignSanskrit: sunSignMeta.hi,
      sunSignIndex: sunSignMeta.index,
      sunSignEndUtc: new Date(sunSignEndMs).toISOString(),
      sunSignTransitionFormatted,
      nextSunSign: nextSunSignMeta.en,
    },
    planetaryPositions: planetRows,
    lagnaChart: divisionalChartDetails['D1'],
    lagnaNote,
  };
}
