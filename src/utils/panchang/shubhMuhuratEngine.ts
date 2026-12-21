/**
 * ASTRO MILAAN — Astronomical Shubh Muhurat 2026–27 Calculation Engine
 *
 * Reuses the existing Panchang & Free Kundli astronomical stack — ZERO duplicate engines:
 *  - src/utils/panchang/panchangEngine.ts (Sun/Moon sidereal longitudes, sunrise/sunset, Tithi,
 *    Nakshatra, Yoga, Karana, Hindu calendar/Maas/Ayan, exact monotonic boundary solver, timezone formatting)
 *  - src/utils/panchang/rahuKaalEngine.ts (Classical weekday 8-part Rahu Kaal slots)
 *  - src/utils/kundli/ephemeris.ts (Lahiri Ayanamsha, Jupiter & Venus combustion/Asta ephemeris)
 *  - src/utils/kundli/vedic.ts (Nakshatra, Yoga, Vaar, Zodiac sign metadata)
 *  - src/utils/kundli/timezone.ts (IANA timezone validation & UTC offset formatting)
 *
 * Strictly transparent & honest:
 *  - Zero hardcoded or fabricated auspicious dates/timings.
 *  - Separate classical Muhurta Shastra rule configuration for each of the 8 occasions.
 *  - Excludes Rahu Kaal, Yamaganda, Gulika Kaal, and Vishti (Bhadra) Karana from every window.
 *  - Returns empty results honestly with astronomical reason when no date satisfies the rules.
 */

import * as Astronomy from 'astronomy-engine';
import {
  calculateLahiriAyanamsha,
  computeAllPlanetsEphemeris,
  normalize360,
} from '../kundli/ephemeris';
import {
  NAKSHATRA_DATA,
  NITYA_YOGA_NAMES,
  VAARA_INFO,
  getNakshatraInfo,
  getZodiacSign,
} from '../kundli/vedic';
import {
  formatUtcOffset,
  getUtcOffsetMinutesAtInstant,
  isValidIanaTimezone,
  resolveIanaTimezone,
} from '../kundli/timezone';
import { DEFAULT_PANCHANG_CITY } from '../../data/panchangCities';
import {
  computeHinduCalendarDetails,
  formatCivilDateLong,
  formatDurationMs,
  formatTimeInZone,
  getKaranaMeta,
  getLocalDateStringInZone,
  getLocalMidnightUtcMs,
  getSunMoonLongitudes,
  getTithiName,
  searchBodyEventInWindow,
  shiftDateString,
  solveMonotonicAngleCrossing,
} from './panchangEngine';
import { RAHU_KAAL_WEEKDAY_SLOTS } from './rahuKaalEngine';

export const SHUBH_MUHURAT_ENGINE_VERSION = '2026.1';

export type ShubhMuhuratOccasionId =
  | 'marriage'
  | 'griha-pravesh'
  | 'vehicle-purchase'
  | 'bhumi-pujan'
  | 'namkaran'
  | 'mundan'
  | 'annaprashan'
  | 'business-opening';

export const VALID_MUHURAT_OCCASIONS: readonly ShubhMuhuratOccasionId[] = [
  'marriage',
  'griha-pravesh',
  'vehicle-purchase',
  'bhumi-pujan',
  'namkaran',
  'mundan',
  'annaprashan',
  'business-opening',
] as const;

export const SUPPORTED_MUHURAT_YEARS = [2026, 2027] as const;
export type SupportedMuhuratYear = (typeof SUPPORTED_MUHURAT_YEARS)[number];

export function isValidMuhuratOccasion(value: string): value is ShubhMuhuratOccasionId {
  return (VALID_MUHURAT_OCCASIONS as readonly string[]).includes(value);
}

/** Classical weekday 8-part segments (1-based) matching panchangEngine.ts exactly */
const YAMAGANDA_SEG: readonly number[] = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_SEG: readonly number[] = [7, 6, 5, 4, 3, 2, 1];

/** Inauspicious Nitya Yogas (0-based indices in NITYA_YOGA_NAMES) */
const AVOIDED_YOGA_INDICES = new Set<number>([
  0,  // Vishkumbha
  5,  // Atiganda
  8,  // Shula
  9,  // Ganda
  12, // Vyaghata
  14, // Vajra
  16, // Vyatipata
  18, // Parigha
  26, // Vaidhriti
]);

/**
 * Classical 1-based Tithi numbers within Paksha (1..15, where 15 = Purnima in Shukla or Amavasya in Krishna).
 * Rikta Tithis are 4, 9, 14; Amavasya is Krishna 15 (30th Tithi).
 */
export interface OccasionRuleConfig {
  id: ShubhMuhuratOccasionId;
  label: string;
  sanskritLabel: string;
  /** Allowed civil/sunrise weekday indices (0=Sun .. 6=Sat) */
  allowedWeekdayIndices: readonly number[];
  /** Allowed Tithi numbers within Paksha (1..15) */
  allowedTithisInPaksha: readonly number[];
  /** Allowed Pakshas */
  allowedPakshas: readonly ('Shukla Paksha' | 'Krishna Paksha')[];
  /** Whether Purnima (Shukla 15) is permitted */
  allowPurnima: boolean;
  /** Allowed Nakshatra names (exact match against NAKSHATRA_DATA[i].name) */
  allowedNakshatras: readonly string[];
  /** Require Uttarayan (Sun in Capricorn..Gemini) */
  requireUttarayan: boolean;
  /** Exclude Chaturmas (Ashadha Shukla Ekadashi through Kartika Shukla Ekadashi) */
  excludeChaturmas: boolean;
  /** Exclude Kharmas / Malmas (Sun in Sagittarius or Pisces) */
  excludeKharmas: boolean;
  /** Exclude Adhika Maas (intercalary lunar month) */
  excludeAdhikaMaas: boolean;
  /** Exclude Guru Asta (Jupiter combustion <= 11 deg from Sun) & Shukra Asta (Venus combustion <= 10 deg from Sun) */
  excludeGuruShukraAsta: boolean;
  /** Optional restricted Amanta/Purnimanta lunar months (null = all non-excluded months allowed) */
  preferredLunarMonths: readonly string[] | null;
  /** Exclude inauspicious Yogas (Vyatipata, Vaidhriti, etc.) */
  strictYogaFilter: boolean;
  /** Minimum clean daylight Muhurat duration in minutes */
  minWindowMinutes: number;
  /** Whether personalised Kundali verification is required/recommended */
  personalisedRequirement: 'essential' | 'recommended' | 'optional';
  /** Concise methodology note displayed transparently to the user */
  methodologySummary: string;
  /** Explicit limitation disclosure for general vs personalised Muhurat */
  limitationDisclosure: string;
}

export const OCCASION_RULE_CONFIGS: Record<ShubhMuhuratOccasionId, OccasionRuleConfig> = {
  marriage: {
    id: 'marriage',
    label: 'Marriage Muhurat',
    sanskritLabel: 'विवाह मुहूर्त',
    allowedWeekdayIndices: [0, 1, 3, 4, 5], // Sun, Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [2, 3, 5, 7, 11, 13],
    allowedPakshas: ['Shukla Paksha', 'Krishna Paksha'],
    allowPurnima: false,
    allowedNakshatras: [
      'Rohini',
      'Mrigashira',
      'Magha',
      'Uttara Phalguni',
      'Hasta',
      'Swati',
      'Anuradha',
      'Moola',
      'Uttara Ashadha',
      'Uttara Bhadrapada',
      'Revati',
    ],
    requireUttarayan: false,
    excludeChaturmas: true,
    excludeKharmas: true,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: true,
    preferredLunarMonths: ['Magha', 'Phalguna', 'Vaishakha', 'Jyeshtha', 'Margashirsha', 'Kartika', 'Ashadha'],
    strictYogaFilter: true,
    minWindowMinutes: 60,
    personalisedRequirement: 'essential',
    methodologySummary:
      'Classical Vivah Nakshatras (11 stars), Tithis 2/3/5/7/11/13, non-combust Guru & Shukra, excluding Chaturmas, Kharmas, Adhika Maas, Vishti/Bhadra, Rahu Kaal, Yamaganda, and Gulika Kaal.',
    limitationDisclosure:
      'General Panchang-based Marriage Muhurat only. Classical Hindu marriage finalisation also requires Bride & Groom Ashtakoota Kundali Matching, personal Tara Bala, Chandra Bala, and regional Vivah Lagna Shuddhi.',
  },
  'griha-pravesh': {
    id: 'griha-pravesh',
    label: 'Griha Pravesh Muhurat',
    sanskritLabel: 'गृह प्रवेश मुहूर्त',
    allowedWeekdayIndices: [1, 3, 4, 5], // Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [2, 3, 5, 7, 10, 11, 12, 13],
    allowedPakshas: ['Shukla Paksha'],
    allowPurnima: false,
    allowedNakshatras: [
      'Rohini',
      'Mrigashira',
      'Uttara Phalguni',
      'Chitra',
      'Anuradha',
      'Uttara Ashadha',
      'Uttara Bhadrapada',
      'Revati',
    ],
    requireUttarayan: false,
    excludeChaturmas: true,
    excludeKharmas: true,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: true,
    preferredLunarMonths: ['Magha', 'Phalguna', 'Vaishakha', 'Jyeshtha', 'Kartika', 'Margashirsha'],
    strictYogaFilter: true,
    minWindowMinutes: 60,
    personalisedRequirement: 'recommended',
    methodologySummary:
      'Auspicious Griha Pravesh months (Magha, Phalguna, Vaishakha, Jyeshtha, Kartika, Margashirsha), Shukla Paksha Tithis, Sthira/Mridu Nakshatras, Mon/Wed/Thu/Fri, non-combust Guru & Shukra, excluding Chaturmas, Kharmas, Bhadra, and Rahu Kaal.',
    limitationDisclosure:
      'General Panchang-based Griha Pravesh Muhurat. Confirm homeowner Janma Rashi Chandrabalam, Vastu alignment, and regional Kalash Puja Lagna with an astrologer before moving in.',
  },
  'vehicle-purchase': {
    id: 'vehicle-purchase',
    label: 'Vehicle Purchase Muhurat',
    sanskritLabel: 'वाहन खरीद मुहूर्त',
    allowedWeekdayIndices: [0, 1, 3, 4, 5], // Sun, Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [1, 2, 3, 5, 6, 8, 10, 11, 13],
    allowedPakshas: ['Shukla Paksha', 'Krishna Paksha'],
    allowPurnima: true,
    allowedNakshatras: [
      'Ashwini',
      'Mrigashira',
      'Punarvasu',
      'Pushya',
      'Hasta',
      'Chitra',
      'Swati',
      'Anuradha',
      'Shravana',
      'Dhanishta',
      'Shatabhisha',
      'Revati',
    ],
    requireUttarayan: false,
    excludeChaturmas: false,
    excludeKharmas: false,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: false,
    preferredLunarMonths: null,
    strictYogaFilter: false,
    minWindowMinutes: 45,
    personalisedRequirement: 'optional',
    methodologySummary:
      'Chara, Laghu & Mridu Nakshatras suited to travel and vehicles, auspicious non-Rikta Tithis, Mon/Wed/Thu/Fri/Sun, excluding Amavasya, Vishti/Bhadra Karana, Rahu Kaal, Yamaganda, and Gulika Kaal.',
    limitationDisclosure:
      'General Panchang-based Vehicle Purchase Muhurat suitable for scheduling delivery or booking. Verifying the primary owner’s Chandrabalam adds personalised alignment.',
  },
  'bhumi-pujan': {
    id: 'bhumi-pujan',
    label: 'Bhumi Pujan Muhurat',
    sanskritLabel: 'भूमि पूजन मुहूर्त',
    allowedWeekdayIndices: [1, 3, 4, 5], // Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [2, 3, 5, 7, 10, 11, 13],
    allowedPakshas: ['Shukla Paksha'],
    allowPurnima: false,
    allowedNakshatras: [
      'Rohini',
      'Mrigashira',
      'Pushya',
      'Uttara Phalguni',
      'Hasta',
      'Chitra',
      'Swati',
      'Anuradha',
      'Uttara Ashadha',
      'Shravana',
      'Dhanishta',
      'Shatabhisha',
      'Uttara Bhadrapada',
      'Revati',
    ],
    requireUttarayan: false,
    excludeChaturmas: false,
    excludeKharmas: true,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: true,
    preferredLunarMonths: null,
    strictYogaFilter: true,
    minWindowMinutes: 60,
    personalisedRequirement: 'recommended',
    methodologySummary:
      'Sthira and auspicious Nakshatras for foundation stability, Shukla Paksha Tithis, Mon/Wed/Thu/Fri, non-combust Guru & Shukra, excluding Kharmas, Adhika Maas, Bhadra, and Rahu Kaal.',
    limitationDisclosure:
      'General Panchang-based Bhumi Pujan Muhurat. Plot Vastu orientation (Bhumi Shuddhi) and the landowner’s birth chart should be reviewed before excavation.',
  },
  namkaran: {
    id: 'namkaran',
    label: 'Namkaran Muhurat',
    sanskritLabel: 'नामकरण मुहूर्त',
    allowedWeekdayIndices: [1, 3, 4, 5], // Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [2, 3, 5, 7, 10, 11, 12, 13],
    allowedPakshas: ['Shukla Paksha', 'Krishna Paksha'],
    allowPurnima: false,
    allowedNakshatras: [
      'Ashwini',
      'Rohini',
      'Mrigashira',
      'Punarvasu',
      'Pushya',
      'Uttara Phalguni',
      'Hasta',
      'Anuradha',
      'Uttara Ashadha',
      'Shravana',
      'Dhanishta',
      'Shatabhisha',
      'Uttara Bhadrapada',
      'Revati',
    ],
    requireUttarayan: false,
    excludeChaturmas: false,
    excludeKharmas: false,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: false,
    preferredLunarMonths: null,
    strictYogaFilter: false,
    minWindowMinutes: 45,
    personalisedRequirement: 'recommended',
    methodologySummary:
      'Auspicious Namkaran Nakshatras, soft weekdays (Mon/Wed/Thu/Fri), non-Rikta Tithis, excluding Adhika Maas, Amavasya, Vishti/Bhadra, Rahu Kaal, Yamaganda, and Gulika Kaal.',
    limitationDisclosure:
      'General Panchang-based Namkaran Muhurat. Align the selected date with your newborn’s Janma Nakshatra, Akshara syllable, and family custom (typically 11th/12th/21st day or early months).',
  },
  mundan: {
    id: 'mundan',
    label: 'Mundan Muhurat',
    sanskritLabel: 'मुंडन मुहूर्त',
    allowedWeekdayIndices: [1, 3, 4, 5], // Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [2, 3, 5, 7, 10, 11, 13],
    allowedPakshas: ['Shukla Paksha'],
    allowPurnima: false,
    allowedNakshatras: [
      'Ashwini',
      'Mrigashira',
      'Punarvasu',
      'Pushya',
      'Hasta',
      'Chitra',
      'Swati',
      'Jyeshtha',
      'Shravana',
      'Dhanishta',
      'Shatabhisha',
      'Revati',
    ],
    requireUttarayan: true,
    excludeChaturmas: true,
    excludeKharmas: true,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: true,
    preferredLunarMonths: null,
    strictYogaFilter: true,
    minWindowMinutes: 45,
    personalisedRequirement: 'recommended',
    methodologySummary:
      'Uttarayan solar period only, Shukla Paksha Tithis, Laghu/Chara/Mridu Nakshatras, Mon/Wed/Thu/Fri, non-combust Guru & Shukra, excluding Kharmas, Adhika Maas, Bhadra, and Rahu Kaal.',
    limitationDisclosure:
      'General Panchang-based Mundan Muhurat. Classical Chudakarana also checks the child’s odd year of age, avoids the child’s Janma Maas and Janma Nakshatra, and verifies personal Tara Bala.',
  },
  annaprashan: {
    id: 'annaprashan',
    label: 'Annaprashan Muhurat',
    sanskritLabel: 'अन्नप्राशन मुहूर्त',
    allowedWeekdayIndices: [1, 3, 4, 5], // Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [2, 3, 5, 7, 10, 11, 12, 13],
    allowedPakshas: ['Shukla Paksha', 'Krishna Paksha'],
    allowPurnima: false,
    allowedNakshatras: [
      'Ashwini',
      'Rohini',
      'Mrigashira',
      'Punarvasu',
      'Pushya',
      'Uttara Phalguni',
      'Hasta',
      'Chitra',
      'Swati',
      'Anuradha',
      'Uttara Ashadha',
      'Shravana',
      'Dhanishta',
      'Shatabhisha',
      'Uttara Bhadrapada',
      'Revati',
    ],
    requireUttarayan: false,
    excludeChaturmas: false,
    excludeKharmas: false,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: false,
    preferredLunarMonths: null,
    strictYogaFilter: false,
    minWindowMinutes: 45,
    personalisedRequirement: 'recommended',
    methodologySummary:
      'Nourishing and auspicious Annaprashan Nakshatras, soft weekdays (Mon/Wed/Thu/Fri), non-Rikta Tithis, excluding Adhika Maas, Amavasya, Vishti/Bhadra, Rahu Kaal, Yamaganda, and Gulika Kaal.',
    limitationDisclosure:
      'General Panchang-based Annaprashan Muhurat. Match the date with your baby’s appropriate age milestone (commonly 6th–12th month per family custom) and personal birth chart.',
  },
  'business-opening': {
    id: 'business-opening',
    label: 'Business Opening Muhurat',
    sanskritLabel: 'व्यापार आरंभ मुहूर्त',
    allowedWeekdayIndices: [0, 1, 3, 4, 5], // Sun, Mon, Wed, Thu, Fri
    allowedTithisInPaksha: [2, 3, 5, 6, 7, 10, 11, 12, 13],
    allowedPakshas: ['Shukla Paksha', 'Krishna Paksha'],
    allowPurnima: false,
    allowedNakshatras: [
      'Ashwini',
      'Rohini',
      'Mrigashira',
      'Punarvasu',
      'Pushya',
      'Uttara Phalguni',
      'Hasta',
      'Chitra',
      'Swati',
      'Anuradha',
      'Uttara Ashadha',
      'Shravana',
      'Dhanishta',
      'Uttara Bhadrapada',
      'Revati',
    ],
    requireUttarayan: false,
    excludeChaturmas: false,
    excludeKharmas: true,
    excludeAdhikaMaas: true,
    excludeGuruShukraAsta: false,
    preferredLunarMonths: null,
    strictYogaFilter: true,
    minWindowMinutes: 45,
    personalisedRequirement: 'optional',
    methodologySummary:
      'Commercial & growth-oriented Nakshatras, auspicious non-Rikta Tithis, Mon/Wed/Thu/Fri/Sun, excluding Kharmas, Adhika Maas, Vishti/Bhadra, Rahu Kaal, Yamaganda, and Gulika Kaal.',
    limitationDisclosure:
      'General Panchang-based Business Opening Muhurat. Founders launching major enterprises may also consult an astrologer for personal Dasha and Lagna alignment.',
  },
};

export interface MuhuratExclusionInterval {
  name: string;
  startUtc: string;
  endUtc: string;
  startFormatted: string;
  endFormatted: string;
  reason: string;
}

export interface ShubhMuhuratItem {
  id: string;
  occasion: ShubhMuhuratOccasionId;
  occasionLabel: string;
  date: string;
  civilDateFormatted: string;
  month: number;
  year: number;
  weekday: string;
  hinduVaar: string;
  hinduVaarLord: string;
  muhuratStartUtc: string;
  muhuratEndUtc: string;
  muhuratStartFormatted: string;
  muhuratEndFormatted: string;
  durationMinutes: number;
  durationFormatted: string;
  tithi: string;
  tithiEndFormatted: string;
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  nakshatra: string;
  nakshatraEndFormatted: string;
  yoga: string;
  karana: string;
  hinduMaas: string;
  ayan: 'Uttarayan' | 'Dakshinayan';
  vikramSamvat: number;
  sunriseFormatted: string;
  sunsetFormatted: string;
  abhijitMuhuratFormatted: string | null;
  overlapsAbhijit: boolean;
  inauspiciousExclusions: MuhuratExclusionInterval[];
  suitabilityReason: string;
  calculationScope: 'general-panchang';
  personalisedNote: string;
}

export interface ShubhMuhuratQuery {
  occasion: ShubhMuhuratOccasionId;
  year: SupportedMuhuratYear;
  /** 'all' or 1..12 */
  month?: 'all' | number;
  onlyUpcoming?: boolean;
  includeDetailedPanchang?: boolean;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
  timezoneId?: string;
  isStateEstimate?: boolean;
  locationPrecisionNote?: string;
  referenceUtcMs?: number;
}

export interface ShubhMuhuratReport {
  engineVersion: string;
  generatedAtUtc: string;
  occasion: {
    id: ShubhMuhuratOccasionId;
    label: string;
    sanskritLabel: string;
    personalisedRequirement: 'essential' | 'recommended' | 'optional';
    methodologySummary: string;
    limitationDisclosure: string;
    allowedNakshatras: readonly string[];
    allowedWeekdays: string[];
  };
  filters: {
    year: SupportedMuhuratYear;
    month: 'all' | number;
    onlyUpcoming: boolean;
    includeDetailedPanchang: boolean;
    scannedStartDate: string;
    scannedEndDate: string;
    daysScanned: number;
  };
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
  muhurats: ShubhMuhuratItem[];
  emptyStateExplanation: string | null;
  exclusionSummary: {
    chaturmasDays: number;
    kharmasDays: number;
    adhikaMaasDays: number;
    dakshinayanDays: number;
    combustionDays: number;
    polarDays: number;
  };
  generalVsPersonalisedNote: {
    generalBasis: string;
    personalisedBasis: string;
  };
}

export interface UpcomingMuhuratsSummary {
  engineVersion: string;
  generatedAtUtc: string;
  referenceDateInLocation: string;
  location: ShubhMuhuratReport['location'];
  items: ShubhMuhuratItem[];
  countsByOccasion: Record<ShubhMuhuratOccasionId, number>;
}

interface TimeRangeMs {
  startMs: number;
  endMs: number;
}

function intersectRanges(a: TimeRangeMs, b: TimeRangeMs): TimeRangeMs | null {
  const startMs = Math.max(a.startMs, b.startMs);
  const endMs = Math.min(a.endMs, b.endMs);
  return endMs > startMs ? { startMs, endMs } : null;
}

function subtractRanges(base: TimeRangeMs[], exclusions: TimeRangeMs[]): TimeRangeMs[] {
  let current = base.filter((r) => r.endMs > r.startMs);
  for (const ex of exclusions) {
    if (ex.endMs <= ex.startMs) continue;
    const next: TimeRangeMs[] = [];
    for (const seg of current) {
      if (ex.endMs <= seg.startMs || ex.startMs >= seg.endMs) {
        next.push(seg);
      } else {
        if (ex.startMs > seg.startMs) {
          next.push({ startMs: seg.startMs, endMs: ex.startMs });
        }
        if (ex.endMs < seg.endMs) {
          next.push({ startMs: ex.endMs, endMs: seg.endMs });
        }
      }
    }
    current = next;
    if (current.length === 0) break;
  }
  return current;
}

function angularSeparationDeg(a: number, b: number): number {
  const diff = Math.abs(normalize360(a) - normalize360(b));
  return diff > 180 ? 360 - diff : diff;
}

function daysInMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

function formatIsoYmd(year: number, month1To12: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month1To12).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getWeekdayIndexForIsoDate(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

function isChaturmas(amantaMaas: string, tithiIndex0To29: number): boolean {
  // Classical Chaturmas runs from Ashadha Shukla Ekadashi (tithiIndex 10)
  // through Kartika Shukla Ekadashi (tithiIndex 10)
  if (amantaMaas === 'Shravana' || amantaMaas === 'Bhadrapada' || amantaMaas === 'Ashwin') {
    return true;
  }
  if (amantaMaas === 'Ashadha' && tithiIndex0To29 >= 10) {
    return true;
  }
  if (amantaMaas === 'Kartika' && tithiIndex0To29 <= 10) {
    return true;
  }
  return false;
}

interface DayEvaluationResult {
  item: ShubhMuhuratItem | null;
  exclusionTag?: 'chaturmas' | 'kharmas' | 'adhikaMaas' | 'dakshinayan' | 'combustion' | 'polar';
}

/**
 * Evaluates a single calendar date at exact city coordinates for a specific occasion
 * using the existing Panchang astronomical helpers.
 */
function evaluateDateForOccasion(params: {
  dateStr: string;
  rule: OccasionRuleConfig;
  lat: number;
  lng: number;
  timezoneId: string;
  allowedNakshatraSet: Set<string>;
  allowedTithiSet: Set<number>;
  allowedPakshaSet: Set<'Shukla Paksha' | 'Krishna Paksha'>;
  allowedWeekdaySet: Set<number>;
  preferredMonthsSet: Set<string> | null;
}): DayEvaluationResult {
  const {
    dateStr,
    rule,
    lat,
    lng,
    timezoneId,
    allowedNakshatraSet,
    allowedTithiSet,
    allowedPakshaSet,
    allowedWeekdaySet,
    preferredMonthsSet,
  } = params;

  const wd = getWeekdayIndexForIsoDate(dateStr);
  if (!allowedWeekdaySet.has(wd)) {
    return { item: null };
  }

  // Compute exact local sunrise & sunset using existing astronomy-engine helper
  const midnightUtcMs = getLocalMidnightUtcMs(dateStr, timezoneId);
  const nextMidnightUtcMs = getLocalMidnightUtcMs(shiftDateString(dateStr, 1), timezoneId);
  const sunriseMs = searchBodyEventInWindow(Astronomy.Body.Sun, +1, lat, lng, midnightUtcMs, nextMidnightUtcMs);
  const sunsetMs = searchBodyEventInWindow(Astronomy.Body.Sun, -1, lat, lng, midnightUtcMs, nextMidnightUtcMs);

  if (sunriseMs === null || sunsetMs === null || sunsetMs <= sunriseMs) {
    return { item: null, exclusionTag: 'polar' };
  }

  const middayMs = Math.round((sunriseMs + sunsetMs) / 2);
  const { siderealSun: sunMid, siderealMoon: moonMid } = getSunMoonLongitudes(middayMs);
  const sunSignIdx = getZodiacSign(sunMid).index; // 0=Aries .. 8=Sagittarius, 9=Capricorn .. 11=Pisces

  // 1. Uttarayan check (Sun in Capricorn 9, Aquarius 10, Pisces 11, Aries 0, Taurus 1, Gemini 2)
  const isUttarayan = sunSignIdx >= 9 || sunSignIdx <= 2;
  if (rule.requireUttarayan && !isUttarayan) {
    return { item: null, exclusionTag: 'dakshinayan' };
  }

  // 2. Kharmas / Malmas check (Sun in Sagittarius=8 or Pisces=11)
  const isKharmas = sunSignIdx === 8 || sunSignIdx === 11;
  if (rule.excludeKharmas && isKharmas) {
    return { item: null, exclusionTag: 'kharmas' };
  }

  // 3. Fast Tithi & Nakshatra screening at sunrise and sunset before heavier calendar/ephemeris checks
  const atSunrise = getSunMoonLongitudes(sunriseMs);
  const atSunset = getSunMoonLongitudes(sunsetMs);

  const getTithiIndexAt = (s: number, m: number) => Math.floor(normalize360(m - s) / 12) % 30;
  const getNakIndexAt = (m: number) => Math.floor(normalize360(m) / (360 / 27)) % 27;

  const tithiStartIdx = getTithiIndexAt(atSunrise.siderealSun, atSunrise.siderealMoon);
  const tithiEndIdx = getTithiIndexAt(atSunset.siderealSun, atSunset.siderealMoon);
  const nakStartIdx = getNakIndexAt(atSunrise.siderealMoon);
  const nakEndIdx = getNakIndexAt(atSunset.siderealMoon);

  const isTithiAllowed = (idx0To29: number): boolean => {
    const paksha: 'Shukla Paksha' | 'Krishna Paksha' = idx0To29 < 15 ? 'Shukla Paksha' : 'Krishna Paksha';
    if (!allowedPakshaSet.has(paksha)) return false;
    const tithiInPaksha = (idx0To29 % 15) + 1;
    if (idx0To29 === 29) return false; // Never Amavasya
    if (idx0To29 === 14) return rule.allowPurnima; // Purnima
    return allowedTithiSet.has(tithiInPaksha);
  };

  const isNakAllowed = (nakIdx: number): boolean => allowedNakshatraSet.has(NAKSHATRA_DATA[nakIdx].name);

  // Collect candidate Tithi & Nakshatra indices occurring between sunrise and sunset
  const dayTithiIndices = tithiStartIdx === tithiEndIdx ? [tithiStartIdx] : [tithiStartIdx, tithiEndIdx];
  const dayNakIndices = nakStartIdx === nakEndIdx ? [nakStartIdx] : [nakStartIdx, nakEndIdx];

  const qualifyingTithiIndices = dayTithiIndices.filter(isTithiAllowed);
  const qualifyingNakIndices = dayNakIndices.filter(isNakAllowed);

  if (qualifyingTithiIndices.length === 0 || qualifyingNakIndices.length === 0) {
    return { item: null };
  }

  // 4. Hindu Calendar check (Adhika Maas, Chaturmas, preferred Lunar Months)
  const calDetails = computeHinduCalendarDetails(middayMs, dateStr, getTithiIndexAt(sunMid, moonMid));
  if (rule.excludeAdhikaMaas && calDetails.isAdhikaMaas) {
    return { item: null, exclusionTag: 'adhikaMaas' };
  }

  if (rule.excludeChaturmas && isChaturmas(calDetails.amantaMaas, getTithiIndexAt(sunMid, moonMid))) {
    return { item: null, exclusionTag: 'chaturmas' };
  }

  if (
    preferredMonthsSet &&
    !preferredMonthsSet.has(calDetails.amantaMaas) &&
    !preferredMonthsSet.has(calDetails.purnimantaMaas)
  ) {
    return { item: null };
  }

  // 5. Guru Asta (Jupiter combustion) & Shukra Asta (Venus combustion) check using existing ephemeris
  if (rule.excludeGuruShukraAsta) {
    const midDate = new Date(middayMs);
    const ayanamsha = calculateLahiriAyanamsha(Astronomy.MakeTime(midDate));
    const planets = computeAllPlanetsEphemeris(midDate);
    const sunObj = planets.find((p) => p.name === 'Sun');
    const jupObj = planets.find((p) => p.name === 'Jupiter');
    const venObj = planets.find((p) => p.name === 'Venus');
    if (sunObj && jupObj && venObj) {
      const sunLon = normalize360(sunObj.tropicalLongitude - ayanamsha);
      const jupLon = normalize360(jupObj.tropicalLongitude - ayanamsha);
      const venLon = normalize360(venObj.tropicalLongitude - ayanamsha);
      const jupSep = angularSeparationDeg(sunLon, jupLon);
      const venSep = angularSeparationDeg(sunLon, venLon);
      if (jupSep <= 11 || venSep <= 10) {
        return { item: null, exclusionTag: 'combustion' };
      }
    }
  }

  // 6. Compute exact Tithi & Nakshatra active windows within [sunriseMs, sunsetMs]
  const tithiAngleFn = (ms: number) => {
    const l = getSunMoonLongitudes(ms);
    return normalize360(l.siderealMoon - l.siderealSun);
  };
  const moonAngleFn = (ms: number) => getSunMoonLongitudes(ms).siderealMoon;

  const tithiValidSpans: TimeRangeMs[] = [];
  if (tithiStartIdx === tithiEndIdx) {
    tithiValidSpans.push({ startMs: sunriseMs, endMs: sunsetMs });
  } else {
    const tithiCrossMs = solveMonotonicAngleCrossing(tithiAngleFn, (tithiStartIdx + 1) * 12, sunriseMs, 'forward', 2 * 3600_000);
    if (isTithiAllowed(tithiStartIdx) && tithiCrossMs > sunriseMs) {
      tithiValidSpans.push({ startMs: sunriseMs, endMs: Math.min(tithiCrossMs, sunsetMs) });
    }
    if (isTithiAllowed(tithiEndIdx) && tithiCrossMs < sunsetMs) {
      tithiValidSpans.push({ startMs: Math.max(tithiCrossMs, sunriseMs), endMs: sunsetMs });
    }
  }

  const nakValidSpans: TimeRangeMs[] = [];
  const NAK_SPAN = 360 / 27;
  if (nakStartIdx === nakEndIdx) {
    nakValidSpans.push({ startMs: sunriseMs, endMs: sunsetMs });
  } else {
    const nakCrossMs = solveMonotonicAngleCrossing(moonAngleFn, (nakStartIdx + 1) * NAK_SPAN, sunriseMs, 'forward', 2 * 3600_000);
    if (isNakAllowed(nakStartIdx) && nakCrossMs > sunriseMs) {
      nakValidSpans.push({ startMs: sunriseMs, endMs: Math.min(nakCrossMs, sunsetMs) });
    }
    if (isNakAllowed(nakEndIdx) && nakCrossMs < sunsetMs) {
      nakValidSpans.push({ startMs: Math.max(nakCrossMs, sunriseMs), endMs: sunsetMs });
    }
  }

  // Intersect qualifying Tithi spans with qualifying Nakshatra spans
  const overlappingSpans: TimeRangeMs[] = [];
  for (const ts of tithiValidSpans) {
    for (const ns of nakValidSpans) {
      const inter = intersectRanges(ts, ns);
      if (inter) overlappingSpans.push(inter);
    }
  }
  if (overlappingSpans.length === 0) {
    return { item: null };
  }

  // 7. Compute daytime inauspicious exclusions (Rahu Kaal, Yamaganda, Gulika Kaal, Vishti/Bhadra Karana)
  const dayDurationMs = sunsetMs - sunriseMs;
  const seg8Ms = dayDurationMs / 8;
  const muh15Ms = dayDurationMs / 15;

  const rahuSlot = RAHU_KAAL_WEEKDAY_SLOTS[wd].slotNumber;
  const rahuRange: TimeRangeMs = {
    startMs: Math.round(sunriseMs + (rahuSlot - 1) * seg8Ms),
    endMs: Math.round(sunriseMs + rahuSlot * seg8Ms),
  };
  const yamaSlot = YAMAGANDA_SEG[wd];
  const yamaRange: TimeRangeMs = {
    startMs: Math.round(sunriseMs + (yamaSlot - 1) * seg8Ms),
    endMs: Math.round(sunriseMs + yamaSlot * seg8Ms),
  };
  const gulikaSlot = GULIKA_SEG[wd];
  const gulikaRange: TimeRangeMs = {
    startMs: Math.round(sunriseMs + (gulikaSlot - 1) * seg8Ms),
    endMs: Math.round(sunriseMs + gulikaSlot * seg8Ms),
  };

  const exclusionRanges: TimeRangeMs[] = [rahuRange, yamaRange, gulikaRange];
  const exclusionDetails: MuhuratExclusionInterval[] = [
    {
      name: 'Rahu Kaal',
      startUtc: new Date(rahuRange.startMs).toISOString(),
      endUtc: new Date(rahuRange.endMs).toISOString(),
      startFormatted: formatTimeInZone(rahuRange.startMs, timezoneId, dateStr),
      endFormatted: formatTimeInZone(rahuRange.endMs, timezoneId, dateStr),
      reason: `Segment ${rahuSlot} of 8 daytime divisions (${WEEKDAY_NAMES[wd]}).`,
    },
    {
      name: 'Yamaganda',
      startUtc: new Date(yamaRange.startMs).toISOString(),
      endUtc: new Date(yamaRange.endMs).toISOString(),
      startFormatted: formatTimeInZone(yamaRange.startMs, timezoneId, dateStr),
      endFormatted: formatTimeInZone(yamaRange.endMs, timezoneId, dateStr),
      reason: `Segment ${yamaSlot} of 8 daytime divisions (${WEEKDAY_NAMES[wd]}).`,
    },
    {
      name: 'Gulika Kaal',
      startUtc: new Date(gulikaRange.startMs).toISOString(),
      endUtc: new Date(gulikaRange.endMs).toISOString(),
      startFormatted: formatTimeInZone(gulikaRange.startMs, timezoneId, dateStr),
      endFormatted: formatTimeInZone(gulikaRange.endMs, timezoneId, dateStr),
      reason: `Segment ${gulikaSlot} of 8 daytime divisions (${WEEKDAY_NAMES[wd]}).`,
    },
  ];

  // Check for Vishti (Bhadra) Karana anywhere inside [sunriseMs, sunsetMs]
  const startKaranaIdx = Math.floor(normalize360(atSunrise.siderealMoon - atSunrise.siderealSun) / 6) % 60;
  const endKaranaIdx = Math.floor(normalize360(atSunset.siderealMoon - atSunset.siderealSun) / 6) % 60;
  const checkedKaranas = new Set<number>();
  let kCursor = startKaranaIdx;
  for (let steps = 0; steps < 4; steps++) {
    checkedKaranas.add(kCursor);
    if (kCursor === endKaranaIdx) break;
    kCursor = (kCursor + 1) % 60;
  }
  for (const kIdx of checkedKaranas) {
    if (getKaranaMeta(kIdx).name === 'Vishti (Bhadra)') {
      const kStartMs =
        kIdx === startKaranaIdx
          ? sunriseMs
          : solveMonotonicAngleCrossing(tithiAngleFn, kIdx * 6, sunriseMs, 'forward', 2 * 3600_000);
      const kEndMs =
        kIdx === endKaranaIdx
          ? sunsetMs
          : solveMonotonicAngleCrossing(tithiAngleFn, (kIdx + 1) * 6, sunriseMs, 'forward', 2 * 3600_000);
      const bhadraClamped = intersectRanges({ startMs: kStartMs, endMs: kEndMs }, { startMs: sunriseMs, endMs: sunsetMs });
      if (bhadraClamped) {
        exclusionRanges.push(bhadraClamped);
        exclusionDetails.push({
          name: 'Bhadra (Vishti Karana)',
          startUtc: new Date(bhadraClamped.startMs).toISOString(),
          endUtc: new Date(bhadraClamped.endMs).toISOString(),
          startFormatted: formatTimeInZone(bhadraClamped.startMs, timezoneId, dateStr),
          endFormatted: formatTimeInZone(bhadraClamped.endMs, timezoneId, dateStr),
          reason: 'Vishti (Bhadra) Karana is traditionally excluded from auspicious Shubh Muhurats.',
        });
      }
    }
  }

  // Subtract all inauspicious intervals from valid Tithi∩Nakshatra spans
  const cleanWindows = subtractRanges(overlappingSpans, exclusionRanges).filter(
    (w) => (w.endMs - w.startMs) / 60_000 >= rule.minWindowMinutes
  );

  if (cleanWindows.length === 0) {
    return { item: null };
  }

  // Abhijit Muhurat (8th of 15 daytime Muhurtas, avoided on Wednesdays)
  const isWednesday = wd === 3;
  const abhijitRange: TimeRangeMs | null = !isWednesday
    ? {
        startMs: Math.round(sunriseMs + 7 * muh15Ms),
        endMs: Math.round(sunriseMs + 8 * muh15Ms),
      }
    : null;

  // Prefer a clean window that overlaps Abhijit Muhurat (if >= minWindowMinutes), otherwise pick the longest clean daytime window
  let bestWindow = cleanWindows[0];
  let bestScore = -1;
  for (const w of cleanWindows) {
    const durMin = (w.endMs - w.startMs) / 60_000;
    const hasAbhijit = abhijitRange !== null && intersectRanges(w, abhijitRange) !== null;
    const score = durMin + (hasAbhijit ? 120 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestWindow = w;
    }
  }

  // Evaluate exact Panchang elements at the midpoint of the selected clean Muhurat window
  const sampleMs = Math.round((bestWindow.startMs + bestWindow.endMs) / 2);
  const sampleLon = getSunMoonLongitudes(sampleMs);
  const sampleTithiIdx = getTithiIndexAt(sampleLon.siderealSun, sampleLon.siderealMoon);
  const sampleNakInfo = getNakshatraInfo(sampleLon.siderealMoon);
  const sampleYogaIdx = Math.floor(normalize360(sampleLon.siderealSun + sampleLon.siderealMoon) / (360 / 27)) % 27;
  const sampleKaranaIdx = Math.floor(normalize360(sampleLon.siderealMoon - sampleLon.siderealSun) / 6) % 60;

  if (rule.strictYogaFilter && AVOIDED_YOGA_INDICES.has(sampleYogaIdx)) {
    return { item: null };
  }

  const sampleKaranaMeta = getKaranaMeta(sampleKaranaIdx);
  if (sampleKaranaMeta.name === 'Vishti (Bhadra)') {
    return { item: null };
  }

  const paksha: 'Shukla Paksha' | 'Krishna Paksha' = sampleTithiIdx < 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const tithiEndMs = solveMonotonicAngleCrossing(tithiAngleFn, (sampleTithiIdx + 1) * 12, sampleMs, 'forward', 3 * 3600_000);
  const nakEndMs = solveMonotonicAngleCrossing(moonAngleFn, (sampleNakInfo.index + 1) * NAK_SPAN, sampleMs, 'forward', 3 * 3600_000);

  const vaarMeta = VAARA_INFO[wd];
  const durationMinutes = Math.round((bestWindow.endMs - bestWindow.startMs) / 60_000);
  const overlapsAbhijit = abhijitRange !== null && intersectRanges(bestWindow, abhijitRange) !== null;
  const abhijitFormatted = abhijitRange
    ? `${formatTimeInZone(abhijitRange.startMs, timezoneId, dateStr)} – ${formatTimeInZone(abhijitRange.endMs, timezoneId, dateStr)}`
    : null;

  const [yNum, mNum] = dateStr.split('-').map(Number);
  const tithiName = getTithiName(sampleTithiIdx);
  const yogaName = NITYA_YOGA_NAMES[sampleYogaIdx];

  const suitabilityParts = [
    `${paksha} ${tithiName} combines with ${sampleNakInfo.name} Nakshatra on ${vaarMeta.name} (${WEEKDAY_NAMES[wd]})`,
    `during ${yogaName} Yoga and ${sampleKaranaMeta.name} Karana`,
    overlapsAbhijit ? 'and encompasses Abhijit Muhurat' : '',
    'with Rahu Kaal, Yamaganda, Gulika Kaal, and Bhadra excluded.',
  ].filter(Boolean);

  return {
    item: {
      id: `${rule.id}:${dateStr}:${lat.toFixed(2)}:${lng.toFixed(2)}`,
      occasion: rule.id,
      occasionLabel: rule.label,
      date: dateStr,
      civilDateFormatted: formatCivilDateLong(dateStr, timezoneId),
      month: mNum,
      year: yNum,
      weekday: WEEKDAY_NAMES[wd],
      hinduVaar: vaarMeta.name,
      hinduVaarLord: vaarMeta.lord,
      muhuratStartUtc: new Date(bestWindow.startMs).toISOString(),
      muhuratEndUtc: new Date(bestWindow.endMs).toISOString(),
      muhuratStartFormatted: formatTimeInZone(bestWindow.startMs, timezoneId, dateStr),
      muhuratEndFormatted: formatTimeInZone(bestWindow.endMs, timezoneId, dateStr),
      durationMinutes,
      durationFormatted: formatDurationMs(bestWindow.endMs - bestWindow.startMs),
      tithi: tithiName,
      tithiEndFormatted: formatTimeInZone(tithiEndMs, timezoneId, dateStr),
      paksha,
      nakshatra: sampleNakInfo.name,
      nakshatraEndFormatted: formatTimeInZone(nakEndMs, timezoneId, dateStr),
      yoga: yogaName,
      karana: sampleKaranaMeta.name,
      hinduMaas: `${calDetails.isAdhikaMaas ? 'Adhika ' : ''}${calDetails.purnimantaMaas}`,
      ayan: calDetails.ayan,
      vikramSamvat: calDetails.vikramSamvat,
      sunriseFormatted: formatTimeInZone(sunriseMs, timezoneId, dateStr),
      sunsetFormatted: formatTimeInZone(sunsetMs, timezoneId, dateStr),
      abhijitMuhuratFormatted: abhijitFormatted,
      overlapsAbhijit,
      inauspiciousExclusions: exclusionDetails,
      suitabilityReason: suitabilityParts.join(' '),
      calculationScope: 'general-panchang',
      personalisedNote: rule.limitationDisclosure,
    },
  };
}

/**
 * Calculates genuine city-specific Shubh Muhurats for any supported occasion, year (2026–2027),
 * and month ('all' or 1–12) using the existing ASTRO MILAAN Panchang astronomy stack.
 */
export function calculateShubhMuhurats(query: ShubhMuhuratQuery): ShubhMuhuratReport {
  const rule = OCCASION_RULE_CONFIGS[query.occasion];
  if (!rule) {
    throw new Error(`Unsupported Shubh Muhurat occasion: ${String(query.occasion)}`);
  }

  const year = query.year;
  if (year !== 2026 && year !== 2027) {
    throw new Error(`Unsupported year "${String(year)}". Please select 2026 or 2027.`);
  }

  const month = query.month ?? 'all';
  if (month !== 'all' && (!Number.isInteger(month) || month < 1 || month > 12)) {
    throw new Error(`Invalid month "${String(month)}". Expected "all" or an integer between 1 and 12.`);
  }

  const lat = typeof query.lat === 'number' && Number.isFinite(query.lat) ? query.lat : DEFAULT_PANCHANG_CITY.lat;
  const lng = typeof query.lng === 'number' && Number.isFinite(query.lng) ? query.lng : DEFAULT_PANCHANG_CITY.lng;
  const city = query.city?.trim() || DEFAULT_PANCHANG_CITY.name;
  const state = query.state?.trim() ?? DEFAULT_PANCHANG_CITY.state;
  const country = query.country?.trim() || DEFAULT_PANCHANG_CITY.country;

  let timezoneId = query.timezoneId?.trim() || '';
  if (!timezoneId || !isValidIanaTimezone(timezoneId)) {
    timezoneId = resolveIanaTimezone(lat, lng);
  }

  const nowMs = typeof query.referenceUtcMs === 'number' && Number.isFinite(query.referenceUtcMs) ? query.referenceUtcMs : Date.now();
  const todayInCity = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const onlyUpcoming = Boolean(query.onlyUpcoming);
  const includeDetailedPanchang = query.includeDetailedPanchang !== false;

  const startMonth = month === 'all' ? 1 : month;
  const endMonth = month === 'all' ? 12 : month;
  const rangeStartDate = formatIsoYmd(year, startMonth, 1);
  const rangeEndDate = formatIsoYmd(year, endMonth, daysInMonth(year, endMonth));

  let effectiveStartDate = rangeStartDate;
  if (onlyUpcoming && todayInCity > effectiveStartDate) {
    effectiveStartDate = todayInCity;
  }

  const allowedNakshatraSet = new Set<string>(rule.allowedNakshatras);
  const allowedTithiSet = new Set<number>(rule.allowedTithisInPaksha);
  const allowedPakshaSet = new Set<'Shukla Paksha' | 'Krishna Paksha'>(rule.allowedPakshas);
  const allowedWeekdaySet = new Set<number>(rule.allowedWeekdayIndices);
  const preferredMonthsSet = rule.preferredLunarMonths ? new Set<string>(rule.preferredLunarMonths) : null;

  const muhurats: ShubhMuhuratItem[] = [];
  const exclusionSummary = {
    chaturmasDays: 0,
    kharmasDays: 0,
    adhikaMaasDays: 0,
    dakshinayanDays: 0,
    combustionDays: 0,
    polarDays: 0,
  };

  let daysScanned = 0;
  if (effectiveStartDate <= rangeEndDate) {
    let cursor = effectiveStartDate;
    while (cursor <= rangeEndDate) {
      daysScanned++;
      const evalRes = evaluateDateForOccasion({
        dateStr: cursor,
        rule,
        lat,
        lng,
        timezoneId,
        allowedNakshatraSet,
        allowedTithiSet,
        allowedPakshaSet,
        allowedWeekdaySet,
        preferredMonthsSet,
      });

      if (evalRes.item) {
        muhurats.push(evalRes.item);
      } else if (evalRes.exclusionTag) {
        if (evalRes.exclusionTag === 'chaturmas') exclusionSummary.chaturmasDays++;
        else if (evalRes.exclusionTag === 'kharmas') exclusionSummary.kharmasDays++;
        else if (evalRes.exclusionTag === 'adhikaMaas') exclusionSummary.adhikaMaasDays++;
        else if (evalRes.exclusionTag === 'dakshinayan') exclusionSummary.dakshinayanDays++;
        else if (evalRes.exclusionTag === 'combustion') exclusionSummary.combustionDays++;
        else if (evalRes.exclusionTag === 'polar') exclusionSummary.polarDays++;
      }

      cursor = shiftDateString(cursor, 1);
    }
  }

  let emptyStateExplanation: string | null = null;
  if (muhurats.length === 0) {
    const reasons: string[] = [];
    if (onlyUpcoming && effectiveStartDate > rangeEndDate) {
      reasons.push(`the selected period (${rangeStartDate} to ${rangeEndDate}) is already in the past relative to ${todayInCity}`);
    }
    if (exclusionSummary.chaturmasDays > 0) {
      reasons.push('Chaturmas (Ashadha Shukla Ekadashi to Kartika Shukla Ekadashi) falls in this period');
    }
    if (exclusionSummary.kharmasDays > 0) {
      reasons.push('Kharmas / Malmas (Sun transiting Sagittarius or Pisces) restricts auspicious ceremonies');
    }
    if (exclusionSummary.dakshinayanDays > 0) {
      reasons.push('Dakshinayan applies during these dates (classical Mundan requires Uttarayan)');
    }
    if (exclusionSummary.adhikaMaasDays > 0) {
      reasons.push('an Adhika Maas (intercalary lunar month) occurs during this window');
    }
    if (exclusionSummary.combustionDays > 0) {
      reasons.push('Jupiter (Guru Asta) or Venus (Shukra Asta) solar combustion occurs during these dates');
    }
    if (exclusionSummary.polarDays > 0) {
      reasons.push('local sunrise or sunset does not occur at this high-latitude coordinate');
    }
    emptyStateExplanation =
      reasons.length > 0
        ? `No suitable Muhurat found for the selected filters because ${reasons.join('; ')}. Try another month, toggle "Show all eligible dates", or consult an astrologer for personalised alternatives.`
        : 'No suitable Muhurat found for the selected filters under classical Panchang rules. Try exploring another month or year.';
  }

  const utcOffsetMinutes = getUtcOffsetMinutesAtInstant(new Date(nowMs), timezoneId);

  return {
    engineVersion: SHUBH_MUHURAT_ENGINE_VERSION,
    generatedAtUtc: new Date(nowMs).toISOString(),
    occasion: {
      id: rule.id,
      label: rule.label,
      sanskritLabel: rule.sanskritLabel,
      personalisedRequirement: rule.personalisedRequirement,
      methodologySummary: rule.methodologySummary,
      limitationDisclosure: rule.limitationDisclosure,
      allowedNakshatras: rule.allowedNakshatras,
      allowedWeekdays: rule.allowedWeekdayIndices.map((idx) => WEEKDAY_NAMES[idx]),
    },
    filters: {
      year,
      month,
      onlyUpcoming,
      includeDetailedPanchang,
      scannedStartDate: effectiveStartDate,
      scannedEndDate: rangeEndDate,
      daysScanned,
    },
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
    muhurats,
    emptyStateExplanation,
    exclusionSummary,
    generalVsPersonalisedNote: {
      generalBasis:
        'General Panchang-Based Muhurat evaluates astronomically computed city sunrise/sunset, Tithi, Paksha, Nakshatra, Vaar, Yoga, Karana, lunar month, Uttarayan/Chaturmas/Kharmas, Guru/Shukra combustion, and excludes Rahu Kaal, Yamaganda, Gulika Kaal, and Bhadra.',
      personalisedBasis:
        'Personalised Kundali-Based Muhurat additionally evaluates each participant’s Janma Kundali (birth chart), Janma Rashi Chandrabalam, Janma Nakshatra Tarabalam, Ashtakoota Guna Milan (for marriage), and exact Lagna Shuddhi with a Vedic astrologer.',
    },
  };
}

/**
 * Computes genuine upcoming Shubh Muhurat dates across all occasions within 2026–2027
 * for the user's selected city (starting from local today or 2026-01-01 if earlier).
 */
export function calculateUpcomingMuhuratsSummary(params: {
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
  timezoneId?: string;
  isStateEstimate?: boolean;
  locationPrecisionNote?: string;
  referenceUtcMs?: number;
  perOccasionLimit?: number;
}): UpcomingMuhuratsSummary {
  const lat = typeof params.lat === 'number' && Number.isFinite(params.lat) ? params.lat : DEFAULT_PANCHANG_CITY.lat;
  const lng = typeof params.lng === 'number' && Number.isFinite(params.lng) ? params.lng : DEFAULT_PANCHANG_CITY.lng;
  const city = params.city?.trim() || DEFAULT_PANCHANG_CITY.name;
  const state = params.state?.trim() ?? DEFAULT_PANCHANG_CITY.state;
  const country = params.country?.trim() || DEFAULT_PANCHANG_CITY.country;

  let timezoneId = params.timezoneId?.trim() || '';
  if (!timezoneId || !isValidIanaTimezone(timezoneId)) {
    timezoneId = resolveIanaTimezone(lat, lng);
  }

  const nowMs = typeof params.referenceUtcMs === 'number' && Number.isFinite(params.referenceUtcMs) ? params.referenceUtcMs : Date.now();
  const todayInCity = getLocalDateStringInZone(new Date(nowMs), timezoneId);
  const perOccasionLimit = Math.max(1, Math.min(params.perOccasionLimit ?? 4, 8));

  // Clamp upcoming scan window inside 2026-01-01 .. 2027-12-31
  const scanStart = todayInCity < '2026-01-01' ? '2026-01-01' : todayInCity;
  const scanEnd = '2027-12-31';

  const countsByOccasion: Record<ShubhMuhuratOccasionId, number> = {
    marriage: 0,
    'griha-pravesh': 0,
    'vehicle-purchase': 0,
    'bhumi-pujan': 0,
    namkaran: 0,
    mundan: 0,
    annaprashan: 0,
    'business-opening': 0,
  };

  const items: ShubhMuhuratItem[] = [];

  if (scanStart <= scanEnd) {
    // Prepare precomputed rule sets for all 8 occasions
    const compiledRules = VALID_MUHURAT_OCCASIONS.map((id) => {
      const rule = OCCASION_RULE_CONFIGS[id];
      return {
        rule,
        allowedNakshatraSet: new Set<string>(rule.allowedNakshatras),
        allowedTithiSet: new Set<number>(rule.allowedTithisInPaksha),
        allowedPakshaSet: new Set<'Shukla Paksha' | 'Krishna Paksha'>(rule.allowedPakshas),
        allowedWeekdaySet: new Set<number>(rule.allowedWeekdayIndices),
        preferredMonthsSet: rule.preferredLunarMonths ? new Set<string>(rule.preferredLunarMonths) : null,
      };
    });

    let cursor = scanStart;
    let scannedDays = 0;
    const maxScanDays = 210; // ~7 months forward covers Chaturmas/Dakshinayan gaps honestly

    while (cursor <= scanEnd && scannedDays < maxScanDays) {
      const allFull = VALID_MUHURAT_OCCASIONS.every((id) => countsByOccasion[id] >= perOccasionLimit);
      if (allFull) break;

      for (const compiled of compiledRules) {
        if (countsByOccasion[compiled.rule.id] >= perOccasionLimit) continue;
        const res = evaluateDateForOccasion({
          dateStr: cursor,
          rule: compiled.rule,
          lat,
          lng,
          timezoneId,
          allowedNakshatraSet: compiled.allowedNakshatraSet,
          allowedTithiSet: compiled.allowedTithiSet,
          allowedPakshaSet: compiled.allowedPakshaSet,
          allowedWeekdaySet: compiled.allowedWeekdaySet,
          preferredMonthsSet: compiled.preferredMonthsSet,
        });
        if (res.item) {
          items.push(res.item);
          countsByOccasion[compiled.rule.id]++;
        }
      }

      cursor = shiftDateString(cursor, 1);
      scannedDays++;
    }
  }

  items.sort((a, b) => a.date.localeCompare(b.date) || a.muhuratStartUtc.localeCompare(b.muhuratStartUtc));

  const utcOffsetMinutes = getUtcOffsetMinutesAtInstant(new Date(nowMs), timezoneId);

  return {
    engineVersion: SHUBH_MUHURAT_ENGINE_VERSION,
    generatedAtUtc: new Date(nowMs).toISOString(),
    referenceDateInLocation: todayInCity,
    location: {
      city,
      state,
      country,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      timezoneId,
      utcOffsetMinutes,
      utcOffsetFormatted: formatUtcOffset(utcOffsetMinutes),
      ...(params.isStateEstimate
        ? {
            isStateEstimate: true,
            locationPrecisionNote: params.locationPrecisionNote,
          }
        : {}),
    },
    items,
    countsByOccasion,
  };
}
