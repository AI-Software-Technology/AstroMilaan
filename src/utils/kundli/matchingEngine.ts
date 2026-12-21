/**
 * ASTRO MILAAN — Verified 36-Point Ashtakoota Guna Milan & Marriage Compatibility Engine
 *
 * Built strictly on top of the existing canonical `calculateKundli` ephemeris engine
 * (astronomy-engine VSOP87 + ELP-2000, Lahiri Chitrapaksha Ayanamsha).
 *
 * Reference Convention (documented in docs/KUNDLI_MATCHING_METHODOLOGY.md):
 *  - Classical North Indian Ashtakoota (Muhurta Chintamani — Vivaha Prakarana & BPHS)
 *    aligned with standard North Indian Panchang tables (e.g., Drik Panchang).
 *  - Classical North Indian 5-house Manglik convention (Houses 1, 4, 7, 8, 12), with
 *    Lagna Manglik (primary) and Moon-chart Manglik (secondary) evaluated separately.
 *  - Strict Unknown Birth Time safeguards: never fabricates Lagna, houses, 7th house,
 *    D9 Navamsa, D9 Moon Bhakoot cancellation, Pada-based Nadi cancellation, or exact
 *    Vimshottari Antardasha when birth time is unknown.
 */

import * as Astronomy from 'astronomy-engine';
import {
  calculateKundli,
  resolveHistoricalBirthTime,
  calculateLahiriAyanamsha,
  computeAllPlanetsEphemeris,
  normalize360,
  getZodiacSign,
  getNakshatraInfo,
} from '../kundliEngine';
import { BirthDetails, CanonicalKundliReport, DoshaResult } from './types';
import { ZODIAC_SIGNS, NAKSHATRA_DATA } from './vedic';
import { MatchingLanguage, localizeDoshaStatus } from './matchingLocalization';

export type KootaCompatibilityLevel = 'Excellent' | 'Good' | 'Average' | 'Low';
export type ScoreBandKey = 'Below 18' | '18 to 23.5' | '24 to 31.5' | '32 to 36';

export interface KootaItem {
  id: 'varna' | 'vashya' | 'tara' | 'yoni' | 'graha_maitri' | 'gana' | 'bhakoot' | 'nadi';
  name: string;
  hindiName: string;
  maxPoints: number;
  obtainedPoints: number;
  groomValue: string;
  brideValue: string;
  compatibilityResult: KootaCompatibilityLevel;
  explanation: string;
  traditionalSignificance: string;
  uncertainDueToTime?: boolean;
}

export interface PartnerSummary {
  fullName: string;
  gender: string;
  dob: string;
  tob: string;
  timeUnknown: boolean;
  placeLabel: string;
  lat: number;
  lng: number;
  ianaTimezone: string;
  utcOffsetHours: number;
  isDst: boolean;
  ascendantSign: string | null;
  ascendantDegree: string | null;
  ascendantLord: string | null;
  moonSign: string;
  moonHindiSign: string;
  moonSignIndex: number;
  moonSignLord: string;
  sunSign: string;
  nakshatra: string;
  nakshatraIndex: number;
  nakshatraPada: number;
  nakshatraLord: string;
  varna: string;
  vashya: string;
  yoni: string;
  gana: string;
  nadi: string;
  currentMahadasha: string;
  currentAntardasha: string | null;
  dashaApproximate: boolean;
  seventhHouseSign: string | null;
  seventhHouseLord: string | null;
  d9Available: boolean;
  d9MoonSign: string | null;
  d9AscendantSign: string | null;
  moonChangesDuringDay: boolean;
  moonNakshatraChangesDuringDay: boolean;
  moonPadaChangesDuringDay: boolean;
  moonVashyaChangesDuringDay: boolean;
  affectedByUnknownTime: string[];
}

export interface PartnerManglikDetail {
  partnerLabel: 'Groom' | 'Bride';
  fullName: string;
  /** Primary Lagna-based Manglik status (Houses 1, 4, 7, 8, 12 from Ascendant). */
  status: DoshaResult['status'];
  /** Secondary Moon-chart (Chandra) Manglik status (Houses 1, 4, 7, 8, 12 from Moon). */
  moonChartStatus: 'Present' | 'Not Present' | 'Uncertain (Time Unknown)';
  marsSign: string;
  marsDegree: string;
  marsHouseFromLagna: number | null;
  marsHouseFromMoon: number;
  marsDignity: string;
  secondHouseNote: string | null;
  relevantPositions: string[];
  cancellationFactors: string[];
  description: string;
}

export interface ManglikComparison {
  houseConvention: string;
  groom: PartnerManglikDetail;
  bride: PartnerManglikDetail;
  overallStatus:
    | 'Compatible'
    | 'Balanced (Both Active Manglik)'
    | 'Mitigated'
    | 'Requires Astrologer Review'
    | 'Mismatch Noted'
    | 'Inconclusive';
  summary: string;
  moonChartComparisonNote: string;
  cancellationRulesEvaluated: string[];
}

export interface NadiDoshaAnalysis {
  groomNadi: string;
  brideNadi: string;
  isSameNadi: boolean;
  doshaStatus: 'Not Present' | 'Cancellation Indicated' | 'Requires Astrologer Review' | 'Present';
  obtainedPoints: number;
  maxPoints: 8;
  cancellationRulesApplied: string[];
  explanation: string;
}

export interface BhakootDoshaAnalysis {
  groomMoonSign: string;
  brideMoonSign: string;
  groomToBrideHouse: number;
  brideToGroomHouse: number;
  relationshipLabel: string;
  doshaStatus: 'Not Present' | 'Cancellation Indicated' | 'Present';
  obtainedPoints: number;
  maxPoints: 7;
  rawScoreRetainedNote: string | null;
  cancellationRulesApplied: string[];
  explanation: string;
}

export interface GanaCompatibilityAnalysis {
  groomGana: string;
  brideGana: string;
  obtainedPoints: number;
  maxPoints: 6;
  doshaStatus: 'Not Present' | 'Mild Variance' | 'Gana Dosha Indicated';
  interpretation: string;
}

export interface SupportedChartComparison {
  seventhHouseAvailable: boolean;
  seventhHouseSummary: string;
  navamsaAvailable: boolean;
  navamsaSummary: string;
  dashaSummary: string;
  kaalSarpSeparateCheck: {
    groomStatus: DoshaResult['status'];
    brideStatus: DoshaResult['status'];
    note: string;
  };
  pitraDoshaNote: string;
}

export interface KundliMatchingReport {
  id: string;
  generatedAt: string;
  language: MatchingLanguage;
  groom: PartnerSummary;
  bride: PartnerSummary;
  groomCharts: {
    D1: CanonicalKundliReport['divisionalChartDetails']['D1'];
    D9: CanonicalKundliReport['divisionalChartDetails']['D9'] | null;
  };
  brideCharts: {
    D1: CanonicalKundliReport['divisionalChartDetails']['D1'];
    D9: CanonicalKundliReport['divisionalChartDetails']['D9'] | null;
  };
  totalScore: number;
  maxScore: 36;
  percentage: number;
  scoreBand: ScoreBandKey;
  scoreBandTitle: string;
  scoreBandDescription: string;
  kootas: KootaItem[];
  manglikAnalysis: ManglikComparison;
  nadiAnalysis: NadiDoshaAnalysis;
  bhakootAnalysis: BhakootDoshaAnalysis;
  ganaAnalysis: GanaCompatibilityAnalysis;
  supportedFactors: SupportedChartComparison;
  positiveObservations: string[];
  factorsRequiringInterpretation: string[];
  detailedExplanation: string;
  methodologyNotes: string[];
  unknownTimeNotice: string | null;
  limitations: string[];
  disclaimer: string;
  metadata: {
    ayanamsha: string;
    ephemerisModel: string;
    groomLahiriDeg: number;
    brideLahiriDeg: number;
    scoringConvention: string;
  };
}

// ============================================================================
// VERIFIED CLASSICAL NORTH INDIAN ASHTAKOOTA LOOKUP TABLES
// (Muhurta Chintamani — Vivaha Prakarana & BPHS / Drik Panchang Convention)
// ============================================================================

export const VARNA_RANK: Record<string, number> = {
  Shudra: 1,
  Vaishya: 2,
  Kshatriya: 3,
  Brahmin: 4,
};

export type VashyaKey = 'Manava' | 'Chatushpada' | 'Jalachara' | 'Vanachara' | 'Keeta';

export function normalizeVashyaKey(raw: string): VashyaKey {
  if (raw.startsWith('Manava')) return 'Manava';
  if (raw.startsWith('Chatushpada')) return 'Chatushpada';
  if (raw.startsWith('Jalachara')) return 'Jalachara';
  if (raw.startsWith('Vanachara')) return 'Vanachara';
  if (raw.startsWith('Keeta')) return 'Keeta';
  throw new Error(`Unrecognized Vashya classification "${raw}" from Kundli engine.`);
}

/**
 * Standard North Indian 5x5 Vashya Koota matrix (Muhurta Chintamani — Vivaha Prakarana /
 * Drik Panchang convention, max score = 2 points).
 *
 * 12 Zodiac Sign (Sidereal Moon Rashi) Vashya Classifications:
 *  - Chatushpada (Quadruped): Aries (0), Taurus (1), Sagittarius 15°–30° (8), Capricorn 0°–15° (9)
 *  - Manava / Dwipada (Human): Gemini (2), Virgo (5), Libra (6), Aquarius (10), Sagittarius 0°–15° (8)
 *  - Jalachara (Aquatic): Cancer (3), Pisces (11), Capricorn 15°–30° (9)
 *  - Vanachara (Wild / Forest): Leo (4)
 *  - Keeta (Insect): Scorpio (7)
 *
 * Scoring Convention & Known Regional Variances:
 *  - Symmetric table with valid point values {0, 0.5, 1, 2} and strict maximum 2.
 *  - Vanachara (Leo) vs Chatushpada (Quadruped) = 0 in BOTH directions under classical
 *    Bhakshya / Vairi (predator-prey) rules.
 *  - Known Panchang variances: some regional almanacs score Manava–Jalachara as 0.5 (used here
 *    per Drik Panchang) while others score 1.0 or 1.5; a few North Indian print tables also
 *    treat Vanachara–Chatushpada asymmetrically (0 vs 0.5 or 1). These regional differences are
 *    documented in docs/KUNDLI_MATCHING_METHODOLOGY.md and disclosed in the report methodology.
 */
export const VASHYA_MATRIX: Record<VashyaKey, Record<VashyaKey, number>> = {
  Chatushpada: { Chatushpada: 2, Manava: 1,   Jalachara: 1,   Vanachara: 0, Keeta: 1 },
  Manava:      { Chatushpada: 1, Manava: 2,   Jalachara: 0.5, Vanachara: 0, Keeta: 1 },
  Jalachara:   { Chatushpada: 1, Manava: 0.5, Jalachara: 2,   Vanachara: 1, Keeta: 1 },
  Vanachara:   { Chatushpada: 0, Manava: 0,   Jalachara: 1,   Vanachara: 2, Keeta: 0 },
  Keeta:       { Chatushpada: 1, Manava: 1,   Jalachara: 1,   Vanachara: 0, Keeta: 2 },
};

/**
 * Single canonical Vashya scorer shared by the calculation engine, screen report, PDF, and tests.
 * Validates inputs, looks up the documented North Indian 5x5 VASHYA_MATRIX, and enforces [0, 2].
 */
export function scoreVashya(groomVashyaRaw: string, brideVashyaRaw: string): number {
  const gKey = normalizeVashyaKey(groomVashyaRaw);
  const bKey = normalizeVashyaKey(brideVashyaRaw);
  const score = VASHYA_MATRIX[gKey][bKey];
  if (typeof score !== 'number' || score < 0 || score > 2) {
    throw new Error(`Invalid Vashya score (${score}) for pair ${gKey} x ${bKey}.`);
  }
  return score;
}

/** Consistent classical Tara names (aligned across engine, UI, PDF, and educational guide). */
export const TARA_NAMES: Record<number, string> = {
  1: 'Janma',
  2: 'Sampat',
  3: 'Vipat',
  4: 'Kshema',
  5: 'Pratyari',
  6: 'Sadhaka',
  7: 'Naidhana (Vadha)',
  8: 'Mitra',
  9: 'Ati-Mitra',
};

export const AUSPICIOUS_TARAS = new Set([1, 2, 4, 6, 8, 9]);

// 14 classical Yoni archetypes in canonical order
export const YONI_ORDER = [
  'Ashwa (Horse)',
  'Gaja (Elephant)',
  'Mesha (Sheep)',
  'Sarpa (Serpent)',
  'Shwan (Dog)',
  'Marjara (Cat)',
  'Mushaka (Rat)',
  'Gau (Cow)',
  'Mahisha (Buffalo)',
  'Vyaghra (Tiger)',
  'Mriga (Deer)',
  'Vanara (Monkey)',
  'Nakula (Mongoose)',
  'Simha (Lion)',
] as const;

/**
 * Verified symmetric 14x14 classical North Indian Muhurta Chintamani Yoni Koota matrix (0..4).
 * Sworn-enemy pairs = 0: Horse-Buffalo, Elephant-Lion, Sheep-Monkey, Serpent-Mongoose,
 * Dog-Deer, Cat-Rat, Cow-Tiger.
 * Same-animal pairs award 4 under the widely used North Indian simplified convention
 * (gender-polarity sub-splitting 4 vs 3 is disclosed as a lineage option).
 */
export const YONI_MATRIX: number[][] = [
  // As Ga Me Sa Sh Ma Mu Gu Mh Vy Mr Va Nk Si
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1], // 0  Ashwa (Horse)
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], // 1  Gaja (Elephant)
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1], // 2  Mesha (Sheep)
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2], // 3  Sarpa (Serpent)
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], // 4  Shwan (Dog)
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1], // 5  Marjara (Cat)
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 2, 2], // 6  Mushaka (Rat)
  [1, 2, 3, 1, 2, 2, 2, 4, 2, 0, 2, 2, 2, 2], // 7  Gau (Cow)
  [0, 3, 3, 1, 2, 2, 2, 2, 4, 2, 2, 1, 2, 2], // 8  Mahisha (Buffalo)
  [1, 1, 1, 2, 1, 1, 2, 0, 2, 4, 2, 1, 1, 2], // 9  Vyaghra (Tiger)
  [3, 2, 2, 2, 0, 3, 2, 2, 2, 2, 4, 2, 2, 2], // 10 Mriga (Deer)
  [3, 3, 0, 2, 2, 3, 2, 2, 1, 1, 2, 4, 2, 2], // 11 Vanara (Monkey)
  [2, 2, 3, 0, 1, 2, 2, 2, 2, 1, 2, 2, 4, 2], // 12 Nakula (Mongoose)
  [1, 0, 1, 2, 1, 1, 2, 2, 2, 2, 2, 2, 2, 4], // 13 Simha (Lion)
];

// Natural planetary friendships (Naisargika Maitri) per BPHS
const PLANET_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

const PLANET_ENEMIES: Record<string, string[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

type RelationType = 'Friend' | 'Neutral' | 'Enemy';

function getPlanetaryRelation(fromLord: string, toLord: string): RelationType {
  if (fromLord === toLord) return 'Friend';
  if (PLANET_FRIENDS[fromLord]?.includes(toLord)) return 'Friend';
  if (PLANET_ENEMIES[fromLord]?.includes(toLord)) return 'Enemy';
  return 'Neutral';
}

export function scoreGrahaMaitri(
  groomLord: string,
  brideLord: string,
  language: MatchingLanguage = 'en'
): { score: number; relationSummary: string } {
  if (groomLord === brideLord) {
    return {
      score: 5,
      relationSummary:
        language === 'hi'
          ? `समान राशि स्वामी / Same Rashi Lord (${groomLord})`
          : `Same Rashi Lord (${groomLord})`,
    };
  }
  const r1 = getPlanetaryRelation(groomLord, brideLord);
  const r2 = getPlanetaryRelation(brideLord, groomLord);

  if (r1 === 'Friend' && r2 === 'Friend') {
    return {
      score: 5,
      relationSummary:
        language === 'hi'
          ? `परस्पर नैसर्गिक मित्र / Mutual Natural Friends (${groomLord} & ${brideLord})`
          : `Mutual Natural Friends (${groomLord} & ${brideLord})`,
    };
  }
  if ((r1 === 'Friend' && r2 === 'Neutral') || (r1 === 'Neutral' && r2 === 'Friend')) {
    return {
      score: 4,
      relationSummary:
        language === 'hi'
          ? `मित्र–सम संबंध / Friend–Neutral (${groomLord} & ${brideLord})`
          : `Friend–Neutral (${groomLord} & ${brideLord})`,
    };
  }
  if (r1 === 'Neutral' && r2 === 'Neutral') {
    return {
      score: 3,
      relationSummary:
        language === 'hi'
          ? `परस्पर सम संबंध / Mutual Neutrals (${groomLord} & ${brideLord})`
          : `Mutual Neutrals (${groomLord} & ${brideLord})`,
    };
  }
  if ((r1 === 'Friend' && r2 === 'Enemy') || (r1 === 'Enemy' && r2 === 'Friend')) {
    return {
      score: 1,
      relationSummary:
        language === 'hi'
          ? `मित्र–शत्रु संबंध / Friend–Enemy (${groomLord} & ${brideLord})`
          : `Friend–Enemy (${groomLord} & ${brideLord})`,
    };
  }
  if ((r1 === 'Neutral' && r2 === 'Enemy') || (r1 === 'Enemy' && r2 === 'Neutral')) {
    return {
      score: 0.5,
      relationSummary:
        language === 'hi'
          ? `सम–शत्रु संबंध / Neutral–Enemy (${groomLord} & ${brideLord})`
          : `Neutral–Enemy (${groomLord} & ${brideLord})`,
    };
  }
  return {
    score: 0,
    relationSummary:
      language === 'hi'
        ? `परस्पर शत्रु संबंध / Mutual Enemies (${groomLord} & ${brideLord})`
        : `Mutual Enemies (${groomLord} & ${brideLord})`,
  };
}

/**
 * Standard North Indian Muhurta Chintamani / Drik Panchang Gana Koota matrix
 * Indexed strictly as GANA_MATRIX[groomGana][brideGana] (Partner 1 row x Partner 2 column):
 *  - Deva Groom x Manushya Bride = 5
 *  - Manushya Groom x Deva Bride = 6
 *  - Rakshasa Groom x Deva Bride = 1
 *  - Deva Groom x Rakshasa Bride = 0
 *  - Manushya x Rakshasa (both directions) = 0
 */
export const GANA_MATRIX: Record<'Deva' | 'Manushya' | 'Rakshasa', Record<'Deva' | 'Manushya' | 'Rakshasa', number>> = {
  Deva:      { Deva: 6, Manushya: 5, Rakshasa: 0 },
  Manushya:  { Deva: 6, Manushya: 6, Rakshasa: 0 },
  Rakshasa:  { Deva: 1, Manushya: 0, Rakshasa: 6 },
};

const MANGLIK_HOUSES_NORTH_INDIAN = new Set([1, 4, 7, 8, 12]);

function levelFromRatio(obtained: number, max: number): KootaCompatibilityLevel {
  const ratio = max > 0 ? obtained / max : 0;
  if (ratio >= 0.85) return 'Excellent';
  if (ratio >= 0.55) return 'Good';
  if (ratio >= 0.25) return 'Average';
  return 'Low';
}

/**
 * Derives the classical North Indian Vashya classification directly from sidereal Moon longitude.
 * Handles all 12 Rashis including the classical 15° half-sign splits in Sagittarius (Dhanu)
 * and Capricorn (Makara). Matches `src/utils/kundli/vedic.ts#getVashya` identically.
 */
export function deriveVashyaFromSiderealMoon(moonSid: number): VashyaKey {
  const signIdx = getZodiacSign(moonSid).index;
  const degInSign = normalize360(moonSid) % 30;
  switch (signIdx) {
    case 0: // Aries (Mesha)
    case 1: // Taurus (Vrishabha)
      return 'Chatushpada';
    case 2: // Gemini (Mithuna)
    case 5: // Virgo (Kanya)
    case 6: // Libra (Tula)
    case 10: // Aquarius (Kumbha)
      return 'Manava';
    case 3: // Cancer (Karka)
    case 11: // Pisces (Meena)
      return 'Jalachara';
    case 4: // Leo (Simha)
      return 'Vanachara';
    case 7: // Scorpio (Vrishchika)
      return 'Keeta';
    case 8: // Sagittarius (Dhanu): 0°–15° Manava, 15°–30° Chatushpada
      return degInSign < 15 ? 'Manava' : 'Chatushpada';
    case 9: // Capricorn (Makara): 0°–15° Chatushpada, 15°–30° Jalachara
      return degInSign < 15 ? 'Chatushpada' : 'Jalachara';
    default:
      throw new Error(`Invalid Moon sign index ${signIdx} during Vashya calculation.`);
  }
}

/**
 * Matching-specific 24-hour lunar boundary scanner for unknown birth time charts.
 * Samples every 2 hours across the local birth date without altering Free Kundli's engine,
 * detecting Sign (Rashi), Nakshatra, Pada, and 15° Sagittarius/Capricorn Vashya transitions.
 */
function analyzeUnknownTimeLunarBoundaries(details: BirthDetails): {
  moonSignChanges: boolean;
  moonNakshatraChanges: boolean;
  moonPadaChanges: boolean;
  moonVashyaChanges: boolean;
  affectedAreas: string[];
} {
  if (!details.timeUnknown) {
    return {
      moonSignChanges: false,
      moonNakshatraChanges: false,
      moonPadaChanges: false,
      moonVashyaChanges: false,
      affectedAreas: [],
    };
  }

  const sampleTimes = [
    '00:00', '02:00', '04:00', '06:00', '08:00', '10:00',
    '12:00', '14:00', '16:00', '18:00', '20:00', '22:00', '23:59',
  ];
  const signs = new Set<number>();
  const naks = new Set<number>();
  const padas = new Set<string>();
  const vashyas = new Set<VashyaKey>();

  for (const tStr of sampleTimes) {
    const { utcDate } = resolveHistoricalBirthTime(
      details.dob,
      tStr,
      details.lat,
      details.lng,
      details.timezoneId,
      details.timezone
    );
    const astroTime = Astronomy.MakeTime(utcDate);
    const ayan = calculateLahiriAyanamsha(astroTime);
    const rawPlanets = computeAllPlanetsEphemeris(utcDate);
    const moonRaw = rawPlanets.find(p => p.name === 'Moon');
    if (!moonRaw) {
      throw new Error('Unable to compute Moon ephemeris during unknown-time lunar boundary check.');
    }
    const moonSid = normalize360(moonRaw.tropicalLongitude - ayan);
    const sign = getZodiacSign(moonSid);
    const nak = getNakshatraInfo(moonSid);
    signs.add(sign.index);
    naks.add(nak.index);
    padas.add(`${nak.index}-${nak.pada}`);
    vashyas.add(deriveVashyaFromSiderealMoon(moonSid));
  }

  const moonSignChanges = signs.size > 1;
  const moonNakshatraChanges = naks.size > 1;
  const moonPadaChanges = padas.size > 1;
  const moonVashyaChanges = vashyas.size > 1;

  const affectedAreas: string[] = [];
  if (moonSignChanges) {
    affectedAreas.push('Moon Sign (Rashi) — affects Varna, Vashya, Graha Maitri, Bhakoot & Moon-chart Manglik');
  } else if (moonVashyaChanges) {
    affectedAreas.push('15° Vashya boundary (Sagittarius/Capricorn split) — affects Vashya Koota');
  }
  if (moonNakshatraChanges) {
    affectedAreas.push('Janma Nakshatra — affects Tara, Yoni, Gana & Nadi Kootas');
  }
  if (moonPadaChanges) {
    affectedAreas.push('Nakshatra Pada — changes every ~6 hours; Pada-based Nadi checks are withheld');
  }

  return {
    moonSignChanges,
    moonNakshatraChanges,
    moonPadaChanges,
    moonVashyaChanges,
    affectedAreas,
  };
}

function buildPartnerSummary(
  report: CanonicalKundliReport,
  rawDetails: BirthDetails
): PartnerSummary {
  const moonPos = report.planetaryPositions.find(p => p.name === 'Moon');
  if (!moonPos) {
    throw new Error(`Moon planetary position missing from Kundli report for ${report.birthDetails.fullName}.`);
  }

  const nakIdx = NAKSHATRA_DATA.findIndex(n => n.name === report.panchang.nakshatra);
  if (nakIdx < 0) {
    throw new Error(`Unrecognized Nakshatra "${report.panchang.nakshatra}" for ${report.birthDetails.fullName}.`);
  }

  const placeLabel = [report.birthDetails.place, report.birthDetails.state, report.birthDetails.country]
    .filter(Boolean)
    .join(', ');

  const timeUnknown = report.birthDetails.timeUnknown === true;

  let seventhHouseSign: string | null = null;
  let seventhHouseLord: string | null = null;
  if (!timeUnknown && report.ascendant.available && report.ascendant.signIndex !== null) {
    const seventhIdx = (report.ascendant.signIndex + 6) % 12;
    seventhHouseSign = ZODIAC_SIGNS[seventhIdx].en;
    seventhHouseLord = ZODIAC_SIGNS[seventhIdx].lord;
  }

  // Strict Unknown Birth Time Safeguard: D9 Navamsa requires accurate birth time
  // (Moon changes Navamsa every ~2.2 hours; Ascendant every ~13 minutes).
  const d9Available = !timeUnknown && Boolean(report.divisionalChartDetails.D9);
  const d9Moon = d9Available ? (report.divisionalChartDetails.D9?.planetSigns?.Moon?.sign ?? null) : null;
  const d9Asc = d9Available ? (report.divisionalChartDetails.D9?.ascendantSign ?? null) : null;

  const lunarBoundaries = analyzeUnknownTimeLunarBoundaries(rawDetails);

  return {
    fullName: report.birthDetails.fullName,
    gender: report.birthDetails.gender || 'other',
    dob: report.birthDetails.dob,
    tob: timeUnknown ? 'Unknown' : report.birthDetails.tob,
    timeUnknown,
    placeLabel,
    lat: report.birthDetails.lat,
    lng: report.birthDetails.lng,
    ianaTimezone: report.metadata.ianaTimezone,
    utcOffsetHours: report.metadata.timeZoneUsed,
    isDst: report.timeInfo.isDst,
    ascendantSign: !timeUnknown && report.ascendant.available ? report.ascendant.sign : null,
    ascendantDegree: !timeUnknown && report.ascendant.available ? report.ascendant.degree : null,
    ascendantLord: !timeUnknown && report.ascendant.available ? report.ascendant.lord : null,
    moonSign: report.moonSign,
    moonHindiSign: moonPos.hindiSign,
    moonSignIndex: moonPos.signIndex,
    moonSignLord: report.avakhada.rashiLord,
    sunSign: report.sunSign,
    nakshatra: report.panchang.nakshatra,
    nakshatraIndex: nakIdx,
    nakshatraPada: report.panchang.pada,
    nakshatraLord: report.panchang.nakshatraLord,
    varna: report.avakhada.varna,
    vashya: report.avakhada.vashya,
    yoni: report.avakhada.yoni,
    gana: report.avakhada.gana,
    nadi: report.avakhada.nadi,
    currentMahadasha: report.currentMahadasha,
    // Never present exact Antardasha as definitive when birth time is unknown
    currentAntardasha: timeUnknown ? null : report.currentAntardasha,
    dashaApproximate: timeUnknown,
    seventhHouseSign,
    seventhHouseLord,
    d9Available,
    d9MoonSign: d9Moon,
    d9AscendantSign: d9Asc,
    moonChangesDuringDay:
      report.unknownTimeLimitations.moonSignChangesDuringDay || lunarBoundaries.moonSignChanges,
    moonNakshatraChangesDuringDay:
      report.unknownTimeLimitations.moonNakshatraChangesDuringDay || lunarBoundaries.moonNakshatraChanges,
    moonPadaChangesDuringDay: lunarBoundaries.moonPadaChanges,
    moonVashyaChangesDuringDay: lunarBoundaries.moonVashyaChanges,
    affectedByUnknownTime: lunarBoundaries.affectedAreas,
  };
}

function buildPartnerManglikDetail(
  label: 'Groom' | 'Bride',
  report: CanonicalKundliReport,
  summary: PartnerSummary,
  language: MatchingLanguage
): PartnerManglikDetail {
  const manglik = report.doshas.find(d => d.name.toLowerCase().includes('manglik'));
  if (!manglik) {
    throw new Error(`Manglik Dosha evaluation missing from Kundli report for ${report.birthDetails.fullName}.`);
  }
  const mars = report.planetaryPositions.find(p => p.name === 'Mars');
  const moon = report.planetaryPositions.find(p => p.name === 'Moon');
  if (!mars || !moon) {
    throw new Error(`Mars or Moon planetary position missing for ${report.birthDetails.fullName}.`);
  }

  const marsFromMoon = ((mars.signIndex - moon.signIndex + 12) % 12) + 1;
  const moonChartManglik = MANGLIK_HOUSES_NORTH_INDIAN.has(marsFromMoon);

  const moonChartStatus: PartnerManglikDetail['moonChartStatus'] =
    summary.timeUnknown && summary.moonChangesDuringDay
      ? 'Uncertain (Time Unknown)'
      : moonChartManglik
        ? 'Present'
        : 'Not Present';

  let secondHouseNote: string | null = null;
  if (mars.house === 2 || marsFromMoon === 2) {
    const where: string[] = [];
    if (mars.house === 2) where.push(language === 'hi' ? 'लग्न से द्वितीय भाव (House 2)' : 'House 2 from Lagna');
    if (marsFromMoon === 2) where.push(language === 'hi' ? 'चंद्र से द्वितीय भाव (House 2)' : 'House 2 from Moon');
    secondHouseNote =
      language === 'hi'
        ? `मंगल ${where.join(' व ')} में स्थित है। यह इंजन पारंपरिक उत्तर भारतीय 5-भाव नियम (1, 4, 7, 8, 12) अपनाता है; यदि आप 6-भाव (द्वितीय भाव सहित) परंपरा मानते हैं तो ज्योतिषी से समीक्षा कराएँ।`
        : `Mars occupies ${where.join(' and ')}. This calculator applies the classical North Indian 5-house convention (1, 4, 7, 8, 12); if your family follows the 6-house regional convention including House 2, consult an astrologer.`;
  }

  let description = manglik.description;
  if (language === 'hi') {
    if (manglik.status === 'Inconclusive') {
      description =
        'अज्ञात जन्म समय के कारण लग्न से प्राथमिक मांगलिक स्थिति निर्णायक नहीं है। चंद्र कुंडली से मंगल की स्थिति द्वितीयक संदर्भ के रूप में दिखाई गई है।';
    } else if (manglik.status === 'Not Present') {
      description = `लग्न से मंगल भाव ${mars.house} (${mars.sign}) में है, जो पारंपरिक मांगलिक भावों (1, 4, 7, 8, 12) से बाहर है।`;
    } else if (manglik.status === 'Conditional') {
      description = `लग्न से मंगल भाव ${mars.house} (${mars.sign}) में होने से मांगलिक योग बनता है, किंतु व्यक्तिगत कुंडली में शास्त्रीय परिहार कारक उपस्थित हैं।`;
    } else {
      description = `लग्न से मंगल भाव ${mars.house} (${mars.sign}) में बिना किसी स्वचालित राशि या गुरु-दृष्टि परिहार के स्थित है।`;
    }
  }

  const localizeCancellationFactor = (raw: string): string => {
    if (language !== 'hi') return raw;
    if (/Benefic Jupiter/i.test(raw) && /aspect onto Mars/i.test(raw)) {
      return `शुभ गुरु की मंगल पर दृष्टि या युति — शास्त्रीय मांगलिक परिहार (${raw})`;
    }
    if (/own sign|exaltation/i.test(raw)) {
      return `मंगल स्वराशि या उच्च राशि में स्थित — शास्त्रीय परिहार (${raw})`;
    }
    if (/Leo|Aquarius/i.test(raw)) {
      return `सिंह/कुंभ राशिगत मंगल परिहार (${raw})`;
    }
    return raw;
  };

  return {
    partnerLabel: label,
    fullName: report.birthDetails.fullName,
    status: manglik.status,
    moonChartStatus,
    marsSign: mars.sign,
    marsDegree: mars.degree,
    marsHouseFromLagna: summary.timeUnknown ? null : mars.house,
    marsHouseFromMoon: marsFromMoon,
    marsDignity: mars.dignity,
    secondHouseNote,
    relevantPositions: manglik.relevantPositions,
    cancellationFactors:
      manglik.status === 'Conditional'
        ? manglik.cancellationFactors.map(localizeCancellationFactor)
        : [],
    description,
  };
}

function evaluateManglikComparison(
  groomReport: CanonicalKundliReport,
  brideReport: CanonicalKundliReport,
  groomSummary: PartnerSummary,
  brideSummary: PartnerSummary,
  language: MatchingLanguage
): ManglikComparison {
  const groom = buildPartnerManglikDetail('Groom', groomReport, groomSummary, language);
  const bride = buildPartnerManglikDetail('Bride', brideReport, brideSummary, language);
  const rules: string[] = [];

  const houseConvention =
    language === 'hi'
      ? 'उत्तर भारतीय पाराशरी 5-भाव नियम (लग्न से भाव 1, 4, 7, 8, 12 प्राथमिक; चंद्र से भाव 1, 4, 7, 8, 12 द्वितीयक पृथक जांच; द्वितीय भाव शामिल नहीं)'
      : 'Classical North Indian Parashari 5-house convention (Houses 1, 4, 7, 8, 12 from Lagna primary; Houses 1, 4, 7, 8, 12 from Moon evaluated separately; House 2 excluded)';

  // Build explicit separate Moon-chart (Chandra Manglik) note
  const moonChartComparisonNote =
    language === 'hi'
      ? `चंद्र कुंडली (द्वितीयक जांच): वर (${groom.fullName}) — ${localizeDoshaStatus(groom.moonChartStatus, 'hi')} (चंद्र से भाव ${groom.marsHouseFromMoon}); वधू (${bride.fullName}) — ${localizeDoshaStatus(bride.moonChartStatus, 'hi')} (चंद्र से भाव ${bride.marsHouseFromMoon})।`
      : `Moon-Chart (Secondary Chandra Manglik Check): ${groom.fullName} — ${groom.moonChartStatus} (House ${groom.marsHouseFromMoon} from Moon); ${bride.fullName} — ${bride.moonChartStatus} (House ${bride.marsHouseFromMoon} from Moon).`;

  if (groom.secondHouseNote) rules.push(groom.secondHouseNote);
  if (bride.secondHouseNote) rules.push(bride.secondHouseNote);

  if (groom.status === 'Inconclusive' || bride.status === 'Inconclusive') {
    rules.push(
      language === 'hi'
        ? 'प्राथमिक लग्न-आधारित मांगलिक निर्धारण हेतु दोनों जन्म कुंडलियों का सटीक जन्म समय आवश्यक है।'
        : 'Primary Lagna-based Manglik confirmation requires an exact birth time for both partners.'
    );
    return {
      houseConvention,
      groom,
      bride,
      overallStatus: 'Inconclusive',
      summary:
        language === 'hi'
          ? 'कम से कम एक जन्म विवरण में सही जन्म समय उपलब्ध नहीं है। चूँकि प्राथमिक मांगलिक दोष लग्न से मंगल के भाव पर निर्भर करता है, सटीक जन्म समय की पुष्टि होने तक लग्न मांगलिक तुलना अनिर्णायक है।'
          : 'At least one birth profile does not include an exact birth time. Because primary Manglik Dosha depends on Mars house placement from the Ascendant (Lagna), Lagna Manglik comparison is inconclusive until exact birth times are confirmed.',
      moonChartComparisonNote,
      cancellationRulesEvaluated: rules,
    };
  }

  const gActive = groom.status === 'Present';
  const bActive = bride.status === 'Present';
  const gCond = groom.status === 'Conditional';
  const bCond = bride.status === 'Conditional';

  // Case 1: Neither partner is Lagna Manglik
  if (!gActive && !bActive && !gCond && !bCond) {
    const anyMoonManglik = groom.moonChartStatus === 'Present' || bride.moonChartStatus === 'Present';
    rules.push(
      language === 'hi'
        ? 'दोनों में से किसी की लग्न कुंडली में मंगल भाव 1, 4, 7, 8 या 12 में नहीं है।'
        : 'Neither partner has Mars in the classical Manglik houses (1, 4, 7, 8, or 12) from Lagna.'
    );
    if (anyMoonManglik) {
      rules.push(
        language === 'hi'
          ? 'नोट: चंद्र कुंडली (द्वितीयक जांच) में एक या दोनों के मंगल 1, 4, 7, 8 या 12वें स्थान में हैं — पारंपरिक परामर्श में इसे लग्न की तुलना में गौण माना जाता है।'
          : 'Note: Secondary Moon-chart Manglik indicator is present for at least one partner; classical traditions weight Moon-chart Mars as secondary to Lagna.'
      );
    }
    return {
      houseConvention,
      groom,
      bride,
      overallStatus: 'Compatible',
      summary:
        language === 'hi'
          ? anyMoonManglik
            ? 'दोनों जन्म कुंडलियों में लग्न से मांगलिक दोष नहीं है (लग्न तुलना अनुकूल)। द्वितीयक चंद्र कुंडली स्थिति ऊपर पृथक रूप से दर्शाई गई है।'
            : 'दोनों जन्म कुंडलियों में लग्न या चंद्र किसी से भी मांगलिक दोष असंगति नहीं है।'
          : anyMoonManglik
            ? 'Neither partner shows primary Lagna Manglik Dosha. Secondary Moon-chart Mars placement is reported separately above for complete transparency.'
            : 'Neither partner shows Manglik Dosha from Lagna or Moon under the 5-house convention. No Manglik mismatch is indicated.',
      moonChartComparisonNote,
      cancellationRulesEvaluated: rules,
    };
  }

  // Case 2: Both partners have Active (uncancelled) Lagna Manglik
  if (gActive && bActive) {
    rules.push(
      language === 'hi'
        ? 'परस्पर सक्रिय मांगलिक संतुलन: दोनों कुंडलियों में लग्न से मंगल 1, 4, 7, 8 या 12वें भाव में सक्रिय है, जिसे पारंपरिक विवाह मिलान में परस्पर संतुलित माना जाता है।'
        : 'Mutual Active Manglik alignment: both charts show active (uncancelled) Mars in Lagna houses 1, 4, 7, 8, or 12, which traditional matchmaking lineages regard as mutually balancing.'
    );
    return {
      houseConvention,
      groom,
      bride,
      overallStatus: 'Balanced (Both Active Manglik)',
      summary:
        language === 'hi'
          ? 'दोनों कुंडलियों में लग्न से सक्रिय मांगलिक योग है। पारंपरिक वैदिक पद्धति में दोनों पक्षों में समान सक्रिय मांगलिक स्थिति को परस्पर संतुलित माना जाता है।'
          : 'Both charts show active Lagna Manglik placements. Traditional Vedic compatibility systems regard matching active Manglik placements across both charts as mutually balanced.',
      moonChartComparisonNote,
      cancellationRulesEvaluated: rules,
    };
  }

  // Case 3: Both partners have Conditional (individually mitigated) Lagna Manglik
  if (gCond && bCond) {
    rules.push(
      language === 'hi'
        ? 'दोनों कुंडलियों में मांगलिक भाव में मंगल है और दोनों में व्यक्तिगत कुंडली परिहार (स्वराशि/उच्च/गुरु दृष्टि आदि) मौजूद हैं।'
        : 'Both charts show Mars in Manglik houses with individual natal-chart mitigating factors present in each chart.'
    );
    return {
      houseConvention,
      groom,
      bride,
      overallStatus: 'Mitigated',
      summary:
        language === 'hi'
          ? 'दोनों कुंडलियों में सशर्त (परिहार युक्त) मांगलिक स्थिति है। पारंपरिक दृष्टि से दोनों ओर व्यक्तिगत परिहार होने के कारण तीव्र असंतुलन नहीं दिखता, फिर भी पूर्ण कुंडली समीक्षा उपयोगी है।'
          : 'Both charts show Conditional (individually mitigated) Lagna Manglik placements. While individual cancellations apply on both sides, reviewing both 7th houses and D9 charts remains recommended.',
      moonChartComparisonNote,
      cancellationRulesEvaluated: rules,
    };
  }

  // Case 4: One Active (Present) + One Conditional (Self-Cancelled) — DO NOT mark as fully Balanced!
  if ((gActive && bCond) || (bActive && gCond)) {
    const activePartner = gActive ? groom : bride;
    const condPartner = gCond ? groom : bride;
    rules.push(
      language === 'hi'
        ? `${activePartner.fullName} में सक्रिय (अपरिहृत) लग्न मांगलिक है, जबकि ${condPartner.fullName} का मांगलिक व्यक्तिगत कुंडली कारकों से सशर्त/कम प्रभाव वाला है। पारंपरिक परंपराओं में मतभेद है कि क्या सशर्त मांगलिक, सक्रिय मांगलिक को पूर्णतः संतुलित करता है।`
        : `${activePartner.fullName} has Active (uncancelled) Lagna Manglik, whereas ${condPartner.fullName}’s Manglik placement already carries individual natal cancellations (Conditional). Classical schools differ on whether a self-cancelled Manglik fully balances an active Manglik.`
    );
    return {
      houseConvention,
      groom,
      bride,
      overallStatus: 'Requires Astrologer Review',
      summary:
        language === 'hi'
          ? `${activePartner.fullName} में सक्रिय मांगलिक और ${condPartner.fullName} में सशर्त (परिहार युक्त) मांगलिक स्थिति है। इसे स्वतः पूर्ण संतुलित नहीं माना गया है; अनुभवी वैदिक ज्योतिषी से सप्तम भाव और नवांश (D9) की समीक्षा कराएँ।`
          : `${activePartner.fullName} shows Active Lagna Manglik while ${condPartner.fullName} shows Conditional (mitigated) Manglik. Because traditional lineages disagree on whether a mitigated Manglik fully neutralizes an active one, this pairing is flagged as Requires Astrologer Review rather than automatically balanced.`,
      moonChartComparisonNote,
      cancellationRulesEvaluated: rules,
    };
  }

  // Case 5: Only one partner has Manglik (Present or Conditional) and the other is Non-Manglik
  const manglikPartner = gActive || gCond ? groom : bride;
  const otherReport = gActive || gCond ? brideReport : groomReport;
  const otherPartner = gActive || gCond ? bride : groom;

  // Subcase 5A: Single Manglik partner already has documented individual natal-chart cancellations (Conditional)
  if (manglikPartner.status === 'Conditional') {
    rules.push(
      language === 'hi'
        ? `${manglikPartner.fullName} की कुंडली में व्यक्तिगत शास्त्रीय परिहार कारक उपलब्ध हैं: ${manglikPartner.cancellationFactors.join(' ')}`
        : `${manglikPartner.fullName} has documented individual natal-chart mitigating factors: ${manglikPartner.cancellationFactors.join(' ')}`
    );
    return {
      houseConvention,
      groom,
      bride,
      overallStatus: 'Mitigated',
      summary:
        language === 'hi'
          ? `${manglikPartner.fullName} में लग्न से भाव ${manglikPartner.marsHouseFromLagna} (${manglikPartner.marsSign}) में मंगल होने पर भी व्यक्तिगत कुंडली परिहार (जैसे स्वराशि/उच्च/गुरु दृष्टि) मौजूद हैं, जबकि ${otherPartner.fullName} अमांगलिक हैं। अंतिम निर्णय से पूर्व ज्योतिषी से दोनों कुंडलियों का पूर्ण मूल्यांकन अनुशंसित है।`
          : `${manglikPartner.fullName} has Mars in House ${manglikPartner.marsHouseFromLagna} (${manglikPartner.marsSign}) with documented individual natal-chart mitigating factors, while ${otherPartner.fullName} is Non-Manglik. Reviewing both full charts with a Vedic astrologer is still recommended.`,
      moonChartComparisonNote,
      cancellationRulesEvaluated: rules,
    };
  }

  // Subcase 5B: Uncancelled Active Manglik vs Non-Manglik.
  // STRICT RULE: Do NOT auto-cancel based on arbitrary Saturn/Rahu/Ketu in any of [1,4,7,8,12].
  // Only check strict same-house Saturn correspondence as an observation requiring astrologer review.
  const saturnInSameHouse = otherReport.planetaryPositions.find(
    p => p.name === 'Saturn' && p.house !== null && p.house === manglikPartner.marsHouseFromLagna
  );

  if (saturnInSameHouse) {
    rules.push(
      language === 'hi'
        ? `समान-भाव शनि अवलोकन: ${otherPartner.fullName} की कुंडली में शनि ठीक उसी भाव (भाव ${saturnInSameHouse.house}) में है जहाँ ${manglikPartner.fullName} का मंगल है। कुछ परंपराएँ इसे आंशिक संतुलन मानती हैं, किंतु यह स्वचालित परिहार नहीं है — ज्योतिषीय समीक्षा आवश्यक है।`
        : `Exact same-house Saturn observation: ${otherPartner.fullName} has Saturn in the exact same Lagna house (House ${saturnInSameHouse.house}) as ${manglikPartner.fullName}’s Mars. Some classical traditions consider this a comparative moderation, but it is NOT treated as an automatic cancellation and requires human astrologer review.`
    );
    return {
      houseConvention,
      groom,
      bride,
      overallStatus: 'Requires Astrologer Review',
      summary:
        language === 'hi'
          ? `${manglikPartner.fullName} में सक्रिय लग्न मांगलिक (भाव ${manglikPartner.marsHouseFromLagna}, ${manglikPartner.marsSign}) है और ${otherPartner.fullName} अमांगलिक हैं, परंतु ${otherPartner.fullName} के समान भाव (${saturnInSameHouse.house}) में शनि स्थित है। इसे स्वतः रद्द नहीं माना गया है; कृपया योग्य वैदिक ज्योतिषी से परामर्श लें।`
          : `${manglikPartner.fullName} shows Active Lagna Manglik (House ${manglikPartner.marsHouseFromLagna}, ${manglikPartner.marsSign}) while ${otherPartner.fullName} is Non-Manglik, with Saturn occupying the exact same house (House ${saturnInSameHouse.house}) in ${otherPartner.fullName}’s chart. Because this comparative rule is school-dependent, the status is marked Requires Astrologer Review rather than automatically cancelled.`,
      moonChartComparisonNote,
      cancellationRulesEvaluated: rules,
    };
  }

  rules.push(
    language === 'hi'
      ? `एक पक्ष में सक्रिय लग्न मांगलिक है जबकि दूसरे पक्ष में न तो मांगलिक योग है और न ही समान-भाव शनि संतुलन। (अन्य भावों में राहु/केतु/शनि होने से स्वचालित परिहार नहीं दिया जाता।)`
      : 'One partner shows active (uncancelled) Lagna Manglik while the other partner is Non-Manglik without matching Manglik or exact same-house Saturn correspondence. General Rahu/Ketu/Saturn placements in other houses are not treated as automatic cancellation.'
  );
  return {
    houseConvention,
    groom,
    bride,
    overallStatus: 'Mismatch Noted',
    summary:
      language === 'hi'
        ? `${manglikPartner.fullName} में सक्रिय लग्न मांगलिक दोष (मंगल भाव ${manglikPartner.marsHouseFromLagna}, ${manglikPartner.marsSign}) बिना स्वचालित परिहार के है, जबकि ${otherPartner.fullName} अमांगलिक हैं। पारंपरिक ज्योतिष में ऐसे प्रकरण में सप्तम भाव, शुक्र/गुरु बल, नवांश (D9) और दशा की समग्र समीक्षा योग्य ज्योतिषी से कराई जाती है।`
        : `${manglikPartner.fullName} shows Active Lagna Manglik Dosha (Mars in House ${manglikPartner.marsHouseFromLagna}, ${manglikPartner.marsSign}) without automatic individual cancellations, while ${otherPartner.fullName} is Non-Manglik. Traditional consultation evaluates the 7th house, Venus/Jupiter strength, Navamsa (D9), and Dasha periods before drawing conclusions.`,
    moonChartComparisonNote,
    cancellationRulesEvaluated: rules,
  };
}

/**
 * Checks whether two different Padas within the same Nakshatra form a classical Pada Vedha pair
 * (1-4 or 2-3), where classical authorities disagree on Nadi cancellation.
 */
export function isPadaVedhaPair(padaA: number, padaB: number): boolean {
  const low = Math.min(padaA, padaB);
  const high = Math.max(padaA, padaB);
  return (low === 1 && high === 4) || (low === 2 && high === 3);
}

export interface KundliMatchingOptions {
  transitDate?: string;
  generatedAt?: string;
}

/**
 * Computes the complete canonical 36-point Ashtakoota & Compatibility Matching Report
 * from two validated `BirthDetails` inputs by reusing `calculateKundli`.
 */
export function calculateKundliMatching(
  groomDetails: BirthDetails,
  brideDetails: BirthDetails,
  language: MatchingLanguage = 'en',
  options?: KundliMatchingOptions
): KundliMatchingReport {
  const isHi = language === 'hi';
  const snapshotTransitDate =
    options?.transitDate && /^\d{4}-\d{2}-\d{2}$/.test(options.transitDate)
      ? options.transitDate
      : undefined;

  const normalizedGroomInput: BirthDetails = {
    ...groomDetails,
    timeUnknown: groomDetails.timeUnknown === true,
    language,
    transitDate: snapshotTransitDate ?? groomDetails.transitDate,
  };
  const normalizedBrideInput: BirthDetails = {
    ...brideDetails,
    timeUnknown: brideDetails.timeUnknown === true,
    language,
    transitDate: snapshotTransitDate ?? brideDetails.transitDate,
  };

  const groomReport = calculateKundli(normalizedGroomInput);
  const brideReport = calculateKundli(normalizedBrideInput);

  const groom = buildPartnerSummary(groomReport, normalizedGroomInput);
  const bride = buildPartnerSummary(brideReport, normalizedBrideInput);

  const anyTimeUnknown = groom.timeUnknown || bride.timeUnknown;
  const anyMoonSignUncertain =
    (groom.timeUnknown && groom.moonChangesDuringDay) ||
    (bride.timeUnknown && bride.moonChangesDuringDay);
  const anyVashyaUncertain =
    anyMoonSignUncertain ||
    (groom.timeUnknown && groom.moonVashyaChangesDuringDay) ||
    (bride.timeUnknown && bride.moonVashyaChangesDuringDay);
  const anyNakUncertain =
    (groom.timeUnknown && groom.moonNakshatraChangesDuringDay) ||
    (bride.timeUnknown && bride.moonNakshatraChangesDuringDay);

  // -------------------------------------------------------------------------
  // 1. VARNA KOOTA (Max 1) — Traditional Partner 1 (Groom slot) >= Partner 2 (Bride slot)
  // -------------------------------------------------------------------------
  const gVarnaRank = VARNA_RANK[groom.varna];
  const bVarnaRank = VARNA_RANK[bride.varna];
  if (gVarnaRank === undefined || bVarnaRank === undefined) {
    throw new Error(`Unrecognized Varna value ("${groom.varna}" / "${bride.varna}") from Kundli engine.`);
  }
  const varnaScore = gVarnaRank >= bVarnaRank ? 1 : 0;

  // -------------------------------------------------------------------------
  // 2. VASHYA KOOTA (Max 2) — Standard North Indian 5x5 Matrix
  // -------------------------------------------------------------------------
  const vashyaScore = scoreVashya(groom.vashya, bride.vashya);

  // -------------------------------------------------------------------------
  // 3. TARA / DINA KOOTA (Max 3) — Bidirectional 27-Nakshatra count mod 9
  // -------------------------------------------------------------------------
  const countBtoG = ((groom.nakshatraIndex - bride.nakshatraIndex + 27) % 27) + 1;
  const countGtoB = ((bride.nakshatraIndex - groom.nakshatraIndex + 27) % 27) + 1;
  const taraBtoG = ((countBtoG - 1) % 9) + 1;
  const taraGtoB = ((countGtoB - 1) % 9) + 1;
  const bToGAusp = AUSPICIOUS_TARAS.has(taraBtoG);
  const gToBAusp = AUSPICIOUS_TARAS.has(taraGtoB);
  const taraScore = bToGAusp && gToBAusp ? 3 : bToGAusp || gToBAusp ? 1.5 : 0;

  // -------------------------------------------------------------------------
  // 4. YONI KOOTA (Max 4) — Verified Symmetric 14x14 Muhurta Chintamani Matrix
  // -------------------------------------------------------------------------
  const gYoniIdx = YONI_ORDER.indexOf(groom.yoni as (typeof YONI_ORDER)[number]);
  const bYoniIdx = YONI_ORDER.indexOf(bride.yoni as (typeof YONI_ORDER)[number]);
  if (gYoniIdx < 0 || bYoniIdx < 0) {
    throw new Error(`Unrecognized Yoni classification ("${groom.yoni}" / "${bride.yoni}") from Kundli engine.`);
  }
  const yoniScore = YONI_MATRIX[gYoniIdx][bYoniIdx];

  // -------------------------------------------------------------------------
  // 5. GRAHA MAITRI KOOTA (Max 5) — BPHS Naisargika Maitri
  // -------------------------------------------------------------------------
  const grahaMaitri = scoreGrahaMaitri(groom.moonSignLord, bride.moonSignLord, language);

  // -------------------------------------------------------------------------
  // 6. GANA KOOTA (Max 6) — Groom (Partner 1) row x Bride (Partner 2) column
  // -------------------------------------------------------------------------
  const gGana = groom.gana as keyof typeof GANA_MATRIX;
  const bGana = bride.gana as keyof typeof GANA_MATRIX;
  if (!GANA_MATRIX[gGana] || GANA_MATRIX[gGana][bGana] === undefined) {
    throw new Error(`Unrecognized Gana classification ("${groom.gana}" / "${bride.gana}") from Kundli engine.`);
  }
  const ganaScore = GANA_MATRIX[gGana][bGana];

  // -------------------------------------------------------------------------
  // 7. NADI KOOTA (Max 8) + DOCUMENTED CANCELLATION & PADA VEDHA SAFEGUARDS
  // (Evaluated before Bhakoot so Bhakoot can check concurrent Nadi purity per Muhurta Chintamani)
  // -------------------------------------------------------------------------
  const isSameNadi = groom.nadi === bride.nadi;
  const nadiScore = isSameNadi ? 0 : 8;
  const nadiCancellations: string[] = [];
  let nadiRequiresReview = false;

  if (isSameNadi) {
    if (groom.moonSignIndex === bride.moonSignIndex && groom.nakshatraIndex !== bride.nakshatraIndex) {
      nadiCancellations.push(
        isHi
          ? `समान चंद्र राशि (${groom.moonSign}), भिन्न नक्षत्र (${groom.nakshatra} व ${bride.nakshatra}) — मुहूर्त चिंतामणि (विवाह प्रकरण 6.36) के अनुसार प्रचलित नाड़ी परिहार।`
          : `Same Moon Sign (${groom.moonSign}), Different Nakshatras (${groom.nakshatra} vs ${bride.nakshatra}) — recognized classical Nadi Dosha exemption (Muhurta Chintamani, Vivaha Prakarana).`
      );
    }
    if (groom.moonSignIndex !== bride.moonSignIndex && groom.nakshatraIndex === bride.nakshatraIndex) {
      nadiCancellations.push(
        isHi
          ? `भिन्न चंद्र राशि (${groom.moonSign} व ${bride.moonSign}), समान नक्षत्र (${groom.nakshatra}) — शास्त्रीय नाड़ी परिहार नियम लागू।`
          : `Different Moon Signs (${groom.moonSign} vs ${bride.moonSign}), Same Nakshatra (${groom.nakshatra}) — documented classical Nadi exemption.`
      );
    }
    if (
      groom.moonSignIndex === bride.moonSignIndex &&
      groom.nakshatraIndex === bride.nakshatraIndex
    ) {
      if (anyTimeUnknown) {
        // Strict Unknown Birth Time Safeguard: Never apply Pada-based Nadi cancellation!
        nadiRequiresReview = true;
        nadiCancellations.push(
          isHi
            ? `जन्म समय अज्ञात होने के कारण नक्षत्र पाद (जो लगभग हर 6 घंटे में बदलता है) के आधार पर नाड़ी परिहार लागू नहीं किया जा सकता। सटीक समय की पुष्टि करें।`
            : `Because birth time is unknown for at least one partner, Nakshatra Pada (which changes every ~6 hours) cannot be verified for Nadi cancellation.`
        );
      } else if (groom.nakshatraPada !== bride.nakshatraPada) {
        if (isPadaVedhaPair(groom.nakshatraPada, bride.nakshatraPada)) {
          // Classical Pada Vedha (1-4 or 2-3): Do NOT auto-cancel!
          nadiRequiresReview = true;
          nadiCancellations.push(
            isHi
              ? `समान नक्षत्र (${groom.nakshatra}) में भिन्न पाद (पाद ${groom.nakshatraPada} व पाद ${bride.nakshatraPada}) हैं, किंतु 1–4 तथा 2–3 को पारंपरिक रूप से 'पाद वेध' माना जाता है। परंपराओं में मतभेद के कारण इसे स्वतः रद्द न कर ज्योतिषीय समीक्षा हेतु चिह्नित किया गया है।`
              : `Same Nakshatra (${groom.nakshatra}) with Pada ${groom.nakshatraPada} vs Pada ${bride.nakshatraPada}: although Padas differ, pairs 1–4 and 2–3 form classical Pada Vedha where lineages disagree on Nadi exemption. Not automatically cancelled — requires astrologer review.`
          );
        } else {
          nadiCancellations.push(
            isHi
              ? `समान नक्षत्र (${groom.nakshatra}), भिन्न अ-वेध पाद (पाद ${groom.nakshatraPada} व पाद ${bride.nakshatraPada}) — मुहूर्त चिंतामणि के अनुसार पाद-भेद नाड़ी परिहार संकेतित (मानव ज्योतिषी द्वारा पुष्टि अनुशंसित)।`
              : `Same Nakshatra (${groom.nakshatra}), Different non-Vedha Padas (Pada ${groom.nakshatraPada} vs Pada ${bride.nakshatraPada}) — Muhurta Chintamani different-Pada exemption indicated (astrologer verification recommended).`
          );
        }
      }
    }
  }

  const nadiStatus: NadiDoshaAnalysis['doshaStatus'] = !isSameNadi
    ? 'Not Present'
    : nadiRequiresReview
      ? 'Requires Astrologer Review'
      : nadiCancellations.length > 0
        ? 'Cancellation Indicated'
        : 'Present';

  const nadiAnalysis: NadiDoshaAnalysis = {
    groomNadi: groom.nadi,
    brideNadi: bride.nadi,
    isSameNadi,
    doshaStatus: nadiStatus,
    obtainedPoints: nadiScore,
    maxPoints: 8,
    cancellationRulesApplied: nadiCancellations,
    explanation: !isSameNadi
      ? isHi
        ? `${groom.fullName} की नाड़ी ${groom.nadi} और ${bride.fullName} की नाड़ी ${bride.nadi} है। भिन्न नाड़ी होने से पूर्ण 8/8 अंक प्राप्त होते हैं और नाड़ी दोष नहीं है।`
        : `${groom.fullName} has ${groom.nadi} Nadi and ${bride.fullName} has ${bride.nadi} Nadi. Distinct Nadis award full 8 out of 8 points with no Nadi Dosha.`
      : nadiStatus === 'Cancellation Indicated'
        ? isHi
          ? `दोनों की नाड़ी समान (${groom.nadi}, मूल प्राप्तांक 0/8) है, किंतु चंद्र राशि/नक्षत्र/पाद के आधार पर शास्त्रीय नाड़ी परिहार संकेतित है। मूल 0/8 अंक अष्टकूट योग में अपरिवर्तित रखे गए हैं।`
          : `Both partners share ${groom.nadi} Nadi (0/8 raw Ashtakoota points retained), and a documented classical Nadi exemption condition was detected.`
        : nadiStatus === 'Requires Astrologer Review'
          ? isHi
            ? `दोनों की नाड़ी समान (${groom.nadi}, 0/8 अंक) है। पाद वेध या अज्ञात जन्म समय के कारण स्वतः परिहार नहीं दिया जा सकता — अनुभवी वैदिक ज्योतिषी द्वारा समीक्षा आवश्यक है।`
            : `Both partners share ${groom.nadi} Nadi (0/8 points). Because of classical Pada Vedha or unknown birth time, automatic cancellation cannot be granted — human astrologer review is required.`
          : isHi
            ? `दोनों की नाड़ी समान (${groom.nadi} — ${groom.nakshatra} पाद ${groom.nakshatraPada} व ${bride.nakshatra} पाद ${bride.nakshatraPada}) होने से नाड़ी दोष (0/8 अंक) बनता है। पारंपरिक पद्धति में अंतिम निर्णय से पूर्व दोनों पूर्ण कुंडलियों की समीक्षा की जाती है।`
            : `Both partners share ${groom.nadi} Nadi (${groom.nakshatra} Pada ${groom.nakshatraPada} and ${bride.nakshatra} Pada ${bride.nakshatraPada}), indicating Nadi Dosha (0/8 points). Traditional practice reviews both complete horoscopes with a qualified astrologer before drawing conclusions.`,
  };

  // -------------------------------------------------------------------------
  // 8. BHAKOOT KOOTA (Max 7) + STRICT TIME-AWARE CANCELLATION RULES
  // -------------------------------------------------------------------------
  const gToBHouse = ((bride.moonSignIndex - groom.moonSignIndex + 12) % 12) + 1;
  const bToGHouse = ((groom.moonSignIndex - bride.moonSignIndex + 12) % 12) + 1;
  // Opposite Moon signs are 7th from each other in both directions — canonical classical axis is 1/7 (Samsaptaka)
  const pairAxis =
    gToBHouse === 7 && bToGHouse === 7
      ? '1/7'
      : [Math.min(gToBHouse, bToGHouse), Math.max(gToBHouse, bToGHouse)].join('/');

  const unfavorableBhakootAxes: Record<string, string> = isHi
    ? {
        '2/12': '2/12 (द्विर्द्वादश — आर्थिक व जीवन-प्रवाह समायोजन अक्ष)',
        '5/9': '5/9 (नवपंचम — पारंपरिक दृष्टिकोण व प्राथमिकता परीक्षण अक्ष)',
        '6/8': '6/8 (षडाष्टक — भावनात्मक व स्वास्थ्य समायोजन अक्ष)',
      }
    : {
        '2/12': '2/12 (Dwirdwadasha — Financial & Life-Flow Adjustment Axis)',
        '5/9': '5/9 (Navapanchama — Divergent Priorities / Traditional Check)',
        '6/8': '6/8 (Shadashtaka — Emotional & Health Adjustment Axis)',
      };

  const favorableBhakootAxes: Record<string, string> = isHi
    ? {
        '1/1': '1/1 (समान चंद्र राशि — साझा भावनात्मक तरंगदैर्ध्य)',
        '1/7': '1/7 (समसप्तक — पूरक साझेदारी अक्ष)',
        '3/11': '3/11 (तृतीय–एकादश — विकास व परस्पर सहयोग अक्ष)',
        '4/10': '4/10 (चतुर्थ–दशम — स्थिरता व साझा उद्देश्य अक्ष)',
      }
    : {
        '1/1': '1/1 (Same Moon Sign — Shared Emotional Wavelength)',
        '1/7': '1/7 (Samsaptaka — Complementary Partnership Axis)',
        '3/11': '3/11 (Tritiya–Ekadasha — Growth & Mutual Support Axis)',
        '4/10': '4/10 (Chaturtha–Dashama — Stability & Shared Purpose Axis)',
      };

  const isBhakootUnfavorable = Boolean(unfavorableBhakootAxes[pairAxis]);
  const bhakootScore = isBhakootUnfavorable ? 0 : 7;
  const bhakootRelLabel =
    unfavorableBhakootAxes[pairAxis] || favorableBhakootAxes[pairAxis] || `${pairAxis} Rashi Axis`;

  const bhakootCancellations: string[] = [];
  if (isBhakootUnfavorable) {
    if (groom.moonSignLord === bride.moonSignLord) {
      bhakootCancellations.push(
        isHi
          ? `समान राशि स्वामी (एकाधिपत्य): ${groom.moonSign} व ${bride.moonSign} दोनों के स्वामी ${groom.moonSignLord} हैं, जो मुहूर्त चिंतामणि (6.32) के अनुसार प्रमुख भकूट परिहार है।`
          : `Same Moon Sign Lord (Eka-Adhipatya): both ${groom.moonSign} and ${bride.moonSign} are ruled by ${groom.moonSignLord}, a primary classical Bhakoot cancellation (Muhurta Chintamani 6.32).`
      );
    } else if (grahaMaitri.score === 5) {
      bhakootCancellations.push(
        isHi
          ? `परस्पर ग्रह मैत्री (5/5): राशि स्वामी ${groom.moonSignLord} व ${bride.moonSignLord} नैसर्गिक मित्र हैं, जो पारंपरिक रूप से भकूट दोष का परिहार करता है।`
          : `Mutual Planetary Friendship: Moon Sign lords ${groom.moonSignLord} and ${bride.moonSignLord} are natural friends (Graha Maitri 5/5), traditionally neutralizing Bhakoot Dosha.`
      );
    }

    // STRICT UNKNOWN BIRTH TIME SAFEGUARD:
    // Never use noon-assumed D9 Navamsa Moon for Bhakoot cancellation when either birth time is unknown!
    if (!anyTimeUnknown && groom.d9Available && bride.d9Available) {
      const gD9MoonSign = groomReport.divisionalChartDetails.D9?.planetSigns?.Moon;
      const bD9MoonSign = brideReport.divisionalChartDetails.D9?.planetSigns?.Moon;
      if (gD9MoonSign && bD9MoonSign) {
        const gD9Lord = ZODIAC_SIGNS[gD9MoonSign.signIndex].lord;
        const bD9Lord = ZODIAC_SIGNS[bD9MoonSign.signIndex].lord;
        const d9Maitri = scoreGrahaMaitri(gD9Lord, bD9Lord, language);
        if (d9Maitri.score === 5) {
          bhakootCancellations.push(
            isHi
              ? `नवांश (D9) चंद्र मैत्री: दोनों के D9 चंद्र राशि स्वामी (${gD9MoonSign.sign} स्वामी ${gD9Lord} व ${bD9MoonSign.sign} स्वामी ${bD9Lord}) परस्पर मित्र/समान हैं।`
              : `Navamsa (D9) Lunar Support: D9 Moon signs (${gD9MoonSign.sign} ruled by ${gD9Lord} and ${bD9MoonSign.sign} ruled by ${bD9Lord}) share mutual lordship friendship.`
          );
        }
      }
    } else if (anyTimeUnknown) {
      bhakootCancellations.push(
        isHi
          ? `नोट: जन्म समय अज्ञात होने के कारण नवांश (D9) चंद्र मैत्री आधारित भकूट परिहार की जांच रोक दी गई है (D9 चंद्र लगभग हर 2.2 घंटे में बदलता है)।`
          : `Note: Navamsa (D9) lunar friendship Bhakoot check is withheld because at least one birth time is unknown (D9 Moon shifts approximately every 2.2 hours).`
      );
    }
  }

  const substantiveBhakootCancellations = bhakootCancellations.filter(
    c => !c.startsWith('Note:') && !c.startsWith('नोट:')
  );
  if (substantiveBhakootCancellations.length > 0 && isSameNadi) {
    bhakootCancellations.push(
      isHi
        ? `अतिरिक्त टिप्पणी: मुहूर्त चिंतामणि के अनुसार साथ में नाड़ी दोष (0/8) होने पर भकूट परिहार की पुष्टि योग्य ज्योतिषी से कराना उचित होता है।`
        : `Qualification: Classical texts (Muhurta Chintamani) qualify Bhakoot cancellation when Nadi Dosha (0/8) is simultaneously present; human astrologer review is advised.`
    );
  }

  const bhakootStatus: BhakootDoshaAnalysis['doshaStatus'] = !isBhakootUnfavorable
    ? 'Not Present'
    : substantiveBhakootCancellations.length > 0
      ? 'Cancellation Indicated'
      : 'Present';

  const rawScoreRetainedNote =
    bhakootStatus === 'Cancellation Indicated'
      ? isHi
        ? 'अष्टकूट अंक-योग की पारदर्शिता हेतु मूल भकूट प्राप्तांक 0/7 ही रखा गया है; शास्त्रीय परिहार गुणात्मक रूप से पृथक दर्शाया गया है।'
        : 'Raw Ashtakoota score (0/7) is intentionally retained in the numeric 36-point total; classical Bhakoot cancellation is shown qualitatively alongside it.'
      : null;

  const bhakootAnalysis: BhakootDoshaAnalysis = {
    groomMoonSign: `${groom.moonSign} (${groom.moonHindiSign})`,
    brideMoonSign: `${bride.moonSign} (${bride.moonHindiSign})`,
    groomToBrideHouse: gToBHouse,
    brideToGroomHouse: bToGHouse,
    relationshipLabel: bhakootRelLabel,
    doshaStatus: bhakootStatus,
    obtainedPoints: bhakootScore,
    maxPoints: 7,
    rawScoreRetainedNote,
    cancellationRulesApplied: bhakootCancellations,
    explanation: !isBhakootUnfavorable
      ? isHi
        ? `दोनों चंद्र राशियाँ (${groom.moonSign} व ${bride.moonSign}) अनुकूल ${pairAxis} राशि संबंध बनाती हैं, जिससे भकूट में पूर्ण 7/7 अंक मिलते हैं।`
        : `Both Moon signs (${groom.moonSign} and ${bride.moonSign}) form a favorable ${pairAxis} Rashi relationship, awarding full 7 out of 7 Bhakoot points.`
      : bhakootStatus === 'Cancellation Indicated'
        ? isHi
          ? `${pairAxis} चंद्र राशि अक्ष में मूल भकूट अंक 0/7 हैं (योग में 0/7 ही रखा गया है), किंतु शास्त्रीय परिहार नियम लागू होते हैं। पारंपरिक ज्योतिष में इन परिहार कारकों को पूर्ण कुंडली के साथ तौला जाता है।`
          : `The ${pairAxis} Moon sign axis yields 0/7 raw Bhakoot points (retained in the numeric total), while classical cancellation conditions apply (${substantiveBhakootCancellations.length} detected). Traditional scholars weigh these mitigating factors alongside the full charts.`
        : isHi
          ? `${pairAxis} चंद्र राशि संबंध (${groom.moonSign} व ${bride.moonSign}) बिना स्वचालित राशि-स्वामी परिहार के भकूट दोष (0/7 अंक) दर्शाता है। सप्तम भाव, नवांश (D9) और दशा की समग्र समीक्षा अनुशंसित है।`
          : `The ${pairAxis} Moon sign relationship (${groom.moonSign} and ${bride.moonSign}) indicates Bhakoot Dosha (0/7 points) without automatic Rashi-lord cancellation. Full chart context (7th house, Navamsa, Dasha) should be reviewed.`,
  };

  // -------------------------------------------------------------------------
  // BUILD ALL 8 KOOTA ITEMS (EXACT SUM = totalScore / 36)
  // -------------------------------------------------------------------------
  const yoniTierLabel = (score: number): string => {
    if (isHi) {
      if (score === 4) return 'समान योनि (4/4)';
      if (score === 3) return 'मित्र योनि (3/4)';
      if (score === 2) return 'सम योनि (2/4)';
      if (score === 1) return 'शत्रु योनि (1/4)';
      return 'वैरी / विरुद्ध योनि (0/4)';
    }
    if (score === 4) return 'same-archetype (4/4)';
    if (score === 3) return 'friendly (3/4)';
    if (score === 2) return 'neutral (2/4)';
    if (score === 1) return 'unfriendly (1/4)';
    return 'contrasting sworn-enemy pair (0/4)';
  };

  const kootas: KootaItem[] = [
    {
      id: 'varna',
      name: 'Varna',
      hindiName: 'वर्ण',
      maxPoints: 1,
      obtainedPoints: varnaScore,
      groomValue: groom.varna,
      brideValue: bride.varna,
      compatibilityResult: levelFromRatio(varnaScore, 1),
      uncertainDueToTime: anyMoonSignUncertain,
      explanation: isHi
        ? varnaScore === 1
          ? `पारंपरिक वर्ण क्रम में व्यक्ति 1 / वर का वर्ण (${groom.varna}) व्यक्ति 2 / वधू के वर्ण (${bride.varna}) के समान या ऊपर है — प्राप्तांक 1/1।`
          : `पारंपरिक वर्ण क्रम में व्यक्ति 1 / वर का वर्ण (${groom.varna}) व्यक्ति 2 / वधू के वर्ण (${bride.varna}) से नीचे आता है — प्राप्तांक 0/1 (अष्टकूट में सबसे कम भार वाला कारक)।`
        : varnaScore === 1
          ? `Partner 1 / Groom slot Varna (${groom.varna}) meets or exceeds Partner 2 / Bride slot Varna (${bride.varna}) under the classical Varna ordering, awarding 1/1 point.`
          : `Partner 1 / Groom slot Varna (${groom.varna}) ranks below Partner 2 / Bride slot Varna (${bride.varna}) in the traditional ordering, yielding 0/1 point (lowest weighted factor in Ashtakoota).`,
      traditionalSignificance: isHi
        ? 'कार्यशैली, आध्यात्मिक दृष्टिकोण और अहं के संतुलन को दर्शाता है।'
        : 'Reflects traditional work ethic, spiritual outlook, and ego balance.',
    },
    {
      id: 'vashya',
      name: 'Vashya',
      hindiName: 'वश्य',
      maxPoints: 2,
      obtainedPoints: vashyaScore,
      groomValue: groom.vashya,
      brideValue: bride.vashya,
      compatibilityResult: levelFromRatio(vashyaScore, 2),
      uncertainDueToTime: anyVashyaUncertain,
      explanation: isHi
        ? `${groom.vashya} (वर) और ${bride.vashya} (वधू) की तुलना मानक उत्तर भारतीय 5×5 वश्य तालिका के अनुसार ${vashyaScore}/2 अंक देती है।`
        : `Comparing ${groom.vashya} (Partner 1) with ${bride.vashya} (Partner 2) yields ${vashyaScore} out of 2 points in the standard North Indian 5×5 Vashya matrix.`,
      traditionalSignificance: isHi
        ? 'आपसी आकर्षण, सहयोग और एक-दूसरे के प्रति अनुकूलन क्षमता का मूल्यांकन करता है।'
        : 'Assesses mutual magnetism, cooperation, and willingness to adapt to one another.',
    },
    {
      id: 'tara',
      name: 'Tara / Dina',
      hindiName: 'तारा / दिन',
      maxPoints: 3,
      obtainedPoints: taraScore,
      groomValue: `${groom.nakshatra} (Tara ${taraBtoG}: ${TARA_NAMES[taraBtoG]})`,
      brideValue: `${bride.nakshatra} (Tara ${taraGtoB}: ${TARA_NAMES[taraGtoB]})`,
      compatibilityResult: levelFromRatio(taraScore, 3),
      uncertainDueToTime: anyNakUncertain,
      explanation: isHi
        ? `वधू से वर की गणना ${TARA_NAMES[taraBtoG]} तारा (${bToGAusp ? 'शुभ' : 'अशुभ'}) और वर से वधू की गणना ${TARA_NAMES[taraGtoB]} तारा (${gToBAusp ? 'शुभ' : 'अशुभ'}) में आती है — प्राप्तांक ${taraScore}/3।`
        : `Count from Bride to Groom falls in ${TARA_NAMES[taraBtoG]} Tara (${bToGAusp ? 'favorable' : 'challenging'}); count from Groom to Bride falls in ${TARA_NAMES[taraGtoB]} Tara (${gToBAusp ? 'favorable' : 'challenging'}), awarding ${taraScore}/3 points.`,
      traditionalSignificance: isHi
        ? 'जन्म-नक्षत्र की शुभता, दैनिक सामंजस्य और पारस्परिक भाग्य-लय को दर्शाता है।'
        : 'Evaluates birth-star fortune, day-to-day well-being, and mutual destiny rhythm.',
    },
    {
      id: 'yoni',
      name: 'Yoni',
      hindiName: 'योनि',
      maxPoints: 4,
      obtainedPoints: yoniScore,
      groomValue: groom.yoni,
      brideValue: bride.yoni,
      compatibilityResult: levelFromRatio(yoniScore, 4),
      uncertainDueToTime: anyNakUncertain,
      explanation: isHi
        ? `वर की ${groom.yoni} और वधू की ${bride.yoni} पारंपरिक 14×14 मुहूर्त चिंतामणि योनि तालिका में ${yoniTierLabel(yoniScore)} दर्शाती हैं।`
        : `Partner 1’s ${groom.yoni} and Partner 2’s ${bride.yoni} correspond to a ${yoniTierLabel(yoniScore)} match in the verified 14×14 Muhurta Chintamani Yoni table.`,
      traditionalSignificance: isHi
        ? 'सहज आत्मीयता, स्नेह और पारस्परिक भावनात्मक-शारीरिक सहजता का प्रतीक है।'
        : 'Represents instinctive affinity, affection, and mutual comfort.',
    },
    {
      id: 'graha_maitri',
      name: 'Graha Maitri',
      hindiName: 'ग्रह मैत्री',
      maxPoints: 5,
      obtainedPoints: grahaMaitri.score,
      groomValue: `${groom.moonSign} (${isHi ? 'स्वामी' : 'Lord'}: ${groom.moonSignLord})`,
      brideValue: `${bride.moonSign} (${isHi ? 'स्वामी' : 'Lord'}: ${bride.moonSignLord})`,
      compatibilityResult: levelFromRatio(grahaMaitri.score, 5),
      uncertainDueToTime: anyMoonSignUncertain,
      explanation: isHi
        ? `${grahaMaitri.relationSummary} — पाराशरी नैसर्गिक ग्रह मैत्री के अनुसार ${grahaMaitri.score}/5 अंक प्राप्त हुए।`
        : `${grahaMaitri.relationSummary}, scoring ${grahaMaitri.score} out of 5 points under Parashari natural planetary friendship (Naisargika Maitri).`,
      traditionalSignificance: isHi
        ? 'मानसिक तालमेल, मित्रता, संवाद-सुगमता और साझा जीवन मूल्यों को दर्शाता है।'
        : 'Indicates mental rapport, friendship, communication ease, and shared values.',
    },
    {
      id: 'gana',
      name: 'Gana',
      hindiName: 'गण',
      maxPoints: 6,
      obtainedPoints: ganaScore,
      groomValue: `${groom.gana} (${groom.nakshatra})`,
      brideValue: `${bride.gana} (${bride.nakshatra})`,
      compatibilityResult: levelFromRatio(ganaScore, 6),
      uncertainDueToTime: anyNakUncertain,
      explanation: isHi
        ? ganaScore >= 5
          ? `${groom.gana} (वर) और ${bride.gana} (वधू) का स्वभाव परस्पर अनुकूल है — उत्तर भारतीय गण तालिका में ${ganaScore}/6 अंक।`
          : `${groom.gana} (वर) और ${bride.gana} (वधू) भिन्न स्वभाव वर्ग दर्शाते हैं (${ganaScore}/6 अंक), जिसके लिए धैर्य और स्पष्ट संवाद उपयोगी होता है।`
        : ganaScore >= 5
          ? `${groom.gana} (Partner 1) and ${bride.gana} (Partner 2) align smoothly in temperament under the standard North Indian Gana matrix, scoring ${ganaScore}/6 points.`
          : `${groom.gana} (Partner 1) and ${bride.gana} (Partner 2) represent contrasting temperament classes (${ganaScore}/6 points), traditionally suggesting conscious communication and patience.`,
      traditionalSignificance: isHi
        ? 'स्वभाव, दैनिक आदतों और भावनात्मक प्रतिक्रिया (देव, मनुष्य, राक्षस) को दर्शाता है।'
        : 'Reflects behavioural temperament, daily habits, and emotional outlook (Deva, Manushya, Rakshasa).',
    },
    {
      id: 'bhakoot',
      name: 'Bhakoot',
      hindiName: 'भकूट',
      maxPoints: 7,
      obtainedPoints: bhakootScore,
      groomValue: `${groom.moonSign} (${groom.moonHindiSign})`,
      brideValue: `${bride.moonSign} (${bride.moonHindiSign})`,
      compatibilityResult: levelFromRatio(bhakootScore, 7),
      uncertainDueToTime: anyMoonSignUncertain,
      explanation: bhakootAnalysis.explanation,
      traditionalSignificance: isHi
        ? 'पारिवारिक समरसता, भावनात्मक संतुलन और दीर्घकालिक समृद्धि से संबंधित है।'
        : 'Relates to family harmony, emotional reciprocity, and long-term prosperity.',
    },
    {
      id: 'nadi',
      name: 'Nadi',
      hindiName: 'नाड़ी',
      maxPoints: 8,
      obtainedPoints: nadiScore,
      groomValue: groom.nadi,
      brideValue: bride.nadi,
      compatibilityResult: levelFromRatio(nadiScore, 8),
      uncertainDueToTime: anyNakUncertain,
      explanation: nadiAnalysis.explanation,
      traditionalSignificance: isHi
        ? 'अष्टकूट में सर्वाधिक भार (8 अंक) वाला कूट, जो पारंपरिक रूप से प्रकृति-संतुलन व जीवन-ऊर्जा का प्रतीक है।'
        : 'Highest weighted Koota (8 points), traditionally associated with constitutional balance and vitality.',
    },
  ];

  // Runtime invariant check: every Koota stays within [0, maxPoints] and exact sum stays within [0, 36]
  for (const k of kootas) {
    if (
      !Number.isFinite(k.obtainedPoints) ||
      k.obtainedPoints < 0 ||
      k.obtainedPoints > k.maxPoints
    ) {
      throw new Error(
        `Ashtakoota invariant violation on ${k.name}: ${k.obtainedPoints} outside [0, ${k.maxPoints}].`
      );
    }
  }
  const maxSum = kootas.reduce((acc, k) => acc + k.maxPoints, 0);
  if (maxSum !== 36) {
    throw new Error(`Ashtakoota max-points invariant violation: expected 36, got ${maxSum}.`);
  }

  // Exact sum of the 8 Kootas (rounded cleanly to 1 decimal to avoid IEEE-754 drift)
  const rawTotal = kootas.reduce((acc, k) => acc + k.obtainedPoints, 0);
  const totalScore = Math.round(rawTotal * 10) / 10;
  if (totalScore < 0 || totalScore > 36) {
    throw new Error(`Ashtakoota totalScore invariant violation: ${totalScore} outside [0, 36].`);
  }
  const percentage = Math.round((totalScore / 36) * 100);

  // Continuous Score Bands accommodating half-point totals (17.5, 23.5, 31.5)
  let scoreBand: ScoreBandKey;
  let scoreBandTitle: string;
  let scoreBandDescription: string;

  if (totalScore < 18) {
    scoreBand = 'Below 18';
    scoreBandTitle = isHi
      ? 'पारंपरिक न्यूनतम सीमा (18) से कम — विस्तृत कुंडली समीक्षा अनुशंसित'
      : 'Below Traditional Threshold — Detailed Chart Review Recommended';
    scoreBandDescription = isHi
      ? 'पारंपरिक अष्टकूट मिलान में 36 में से 18 से कम अंक प्रमुख चंद्र कारकों में अंतर दर्शाते हैं। इसे अंतिम निर्णय न मानकर योग्य वैदिक ज्योतिषी द्वारा पूर्ण कुंडली, दोष परिहार, सप्तम भाव और नवांश (D9) की समीक्षा कराना उचित होता है।'
      : 'In classical Ashtakoota matching, scores below 18 out of 36 indicate notable variances across key lunar factors. Rather than treating a low score as a final verdict, traditional astrologers inspect full birth charts, Dosha cancellations, 7th houses, and Navamsa (D9) before offering counsel.';
  } else if (totalScore < 24) {
    scoreBand = '18 to 23.5';
    scoreBandTitle = isHi
      ? 'स्वीकार्य पारंपरिक मिलान — व्यावहारिक समझ के साथ संतुलित'
      : 'Acceptable Traditional Match — Balanced with Practical Awareness';
    scoreBandDescription = isHi
      ? '18 से 23.5 अंक पारंपरिक आधारभूत सीमा को पूरा करते हैं। ग्रह मैत्री, भकूट, नाड़ी और मांगलिक स्थिति का पृथक अध्ययन करने से संबंध की मजबूती और ध्यान देने योग्य पहलुओं की स्पष्ट समझ मिलती है।'
      : 'Scores from 18 to 23.5 out of 36 meet the commonly cited traditional baseline. Reviewing individual Kootas (especially Graha Maitri, Bhakoot, Nadi) and Manglik alignment helps identify strengths and areas that benefit from mindful understanding.';
  } else if (totalScore < 32) {
    scoreBand = '24 to 31.5';
    scoreBandTitle = isHi
      ? 'उत्तम पारंपरिक अनुकूलता (Strong Compatibility)'
      : 'Strong Traditional Compatibility';
    scoreBandDescription = isHi
      ? '24 से 31.5 अंक मानसिक, भावनात्मक और स्वभावगत कारकों में सशक्त अष्टकूट तालमेल दर्शाते हैं। किसी भी स्कोर की तरह, पूर्ण जन्म कुंडली समीक्षा और आपसी संवाद समान रूप से महत्वपूर्ण रहते हैं।'
      : 'Scores from 24 to 31.5 out of 36 are traditionally viewed as a very supportive Ashtakoota alignment across mental, emotional, and temperament factors. As with any score, complete birth charts and mutual communication remain essential.';
  } else {
    scoreBand = '32 to 36';
    scoreBandTitle = isHi
      ? 'अत्युत्तम पारंपरिक गुण मिलान (Exceptionally High Alignment)'
      : 'Exceptionally High Traditional Guna Alignment';
    scoreBandDescription = isHi
      ? '32 से 36 अंक लगभग सभी आठ अष्टकूट कारकों में दुर्लभ सामंजस्य दर्शाते हैं। उच्च गुण स्कोर होने पर भी वैदिक परंपरा में मांगलिक स्थिति, दशा चक्र और व्यक्तिगत तालमेल की समीक्षा की जाती है।'
      : 'Scores from 32 to 36 out of 36 reflect rare harmony across almost all eight Ashtakoota factors. Even with an elevated Guna score, Vedic tradition still reviews Manglik balance, planetary periods (Dasha), and personal compatibility.';
  }

  // Gana Compatibility Analysis
  const ganaAnalysis: GanaCompatibilityAnalysis = {
    groomGana: groom.gana,
    brideGana: bride.gana,
    obtainedPoints: ganaScore,
    maxPoints: 6,
    doshaStatus:
      ganaScore >= 5 ? 'Not Present' : ganaScore >= 1 ? 'Mild Variance' : 'Gana Dosha Indicated',
    interpretation: isHi
      ? ganaScore === 6
        ? `दोनों के गण (${groom.gana} व ${bride.gana}) में पूर्ण तालमेल (6/6) है, जो दैनिक जीवनशैली और आपसी समझ में सहजता का संकेत देता है।`
        : ganaScore === 5
          ? `वर (${groom.gana}) और वधू (${bride.gana}) में उच्च पारंपरिक अनुकूलता (5/6) है, जो संवेदनशीलता और व्यावहारिकता का अच्छा संतुलन बनाती है।`
          : `वर (${groom.gana}) और वधू (${bride.gana}) के गण स्वभाव भिन्न हैं (${ganaScore}/6)। पारंपरिक ज्योतिष के अनुसार मजबूत ग्रह मैत्री और स्पष्ट संवाद होने पर भिन्न स्वभाव भी सामंजस्यपूर्ण रहते हैं।`
      : ganaScore === 6
        ? `Both partners align closely in Gana (${groom.gana} & ${bride.gana}, 6/6), traditionally indicating natural ease in day-to-day lifestyle rhythm and mutual understanding.`
        : ganaScore === 5
          ? `Partner 1 (${groom.gana}) and Partner 2 (${bride.gana}) show high classical compatibility (5/6), combining sensitivity with practicality.`
          : `Partner 1 (${groom.gana}) and Partner 2 (${bride.gana}) have differing Gana temperaments (${ganaScore}/6). Traditional astrology notes that contrasting styles can still work harmoniously when Graha Maitri and overall communication are strong.`,
  };

  // Manglik Analysis
  const manglikAnalysis = evaluateManglikComparison(
    groomReport,
    brideReport,
    groom,
    bride,
    language
  );

  // Additional Supported Chart Comparison (strictly guarded — no unsafe `!`)
  const groomKaalSarp = groomReport.doshas.find(d => d.name.toLowerCase().includes('kaal sarp'));
  const brideKaalSarp = brideReport.doshas.find(d => d.name.toLowerCase().includes('kaal sarp'));

  const groomHas7th = Boolean(!groom.timeUnknown && groom.seventhHouseSign && groom.seventhHouseLord);
  const brideHas7th = Boolean(!bride.timeUnknown && bride.seventhHouseSign && bride.seventhHouseLord);
  const seventhHouseAvailable = groomHas7th || brideHas7th;
  const seventhHouseSummary =
    groomHas7th && brideHas7th
      ? isHi
        ? `${groom.fullName} का सप्तम भाव ${groom.seventhHouseSign} (स्वामी: ${groom.seventhHouseLord}) तथा ${bride.fullName} का सप्तम भाव ${bride.seventhHouseSign} (स्वामी: ${bride.seventhHouseLord}) है। पारंपरिक विवाह विश्लेषण में अष्टकूट के साथ सप्तमेश के बल व दृष्टि की समीक्षा की जाती है।`
        : `${groom.fullName}’s 7th House is ${groom.seventhHouseSign} (Lord: ${groom.seventhHouseLord}); ${bride.fullName}’s 7th House is ${bride.seventhHouseSign} (Lord: ${bride.seventhHouseLord}). Traditional marriage analysis reviews the dignity and aspects of both 7th lords alongside Ashtakoota.`
      : groomHas7th
        ? isHi
          ? `${groom.fullName} का सप्तम भाव ${groom.seventhHouseSign} (स्वामी: ${groom.seventhHouseLord}) है। ${bride.fullName} का जन्म समय अज्ञात होने के कारण उनका सप्तम भाव अनुपलब्ध है।`
          : `${groom.fullName}’s 7th House is ${groom.seventhHouseSign} (Lord: ${groom.seventhHouseLord}). ${bride.fullName}’s 7th House is withheld because birth time is unknown.`
        : brideHas7th
          ? isHi
            ? `${bride.fullName} का सप्तम भाव ${bride.seventhHouseSign} (स्वामी: ${bride.seventhHouseLord}) है। ${groom.fullName} का जन्म समय अज्ञात होने के कारण उनका सप्तम भाव अनुपलब्ध है।`
            : `${bride.fullName}’s 7th House is ${bride.seventhHouseSign} (Lord: ${bride.seventhHouseLord}). ${groom.fullName}’s 7th House is withheld because birth time is unknown.`
          : isHi
            ? 'सटीक सप्तम भाव और सप्तमेश विश्लेषण हेतु सही जन्म समय आवश्यक है; अज्ञात जन्म समय होने पर यह विवरण प्रदर्शित नहीं किया जाता।'
            : 'Accurate birth time is required for reliable Lagna, house and Navamsa (D9) interpretation. 7th House and 7th Lord comparison is withheld where birth time is unknown.';

  const navamsaAvailable = groom.d9Available || bride.d9Available;
  const navamsaSummary =
    groom.d9Available && bride.d9Available
      ? isHi
        ? `नवांश (D9) चंद्र राशि: ${groom.fullName} — ${groom.d9MoonSign}, ${bride.fullName} — ${bride.d9MoonSign}; D9 लग्न: ${groom.d9AscendantSign} व ${bride.d9AscendantSign}।`
        : `Navamsa (D9) Moon signs are ${groom.d9MoonSign} (${groom.fullName}) and ${bride.d9MoonSign} (${bride.fullName}), with D9 Ascendants in ${groom.d9AscendantSign} and ${bride.d9AscendantSign}.`
      : groom.d9Available
        ? isHi
          ? `${groom.fullName} — D9 लग्न: ${groom.d9AscendantSign}, D9 चंद्र: ${groom.d9MoonSign}। ${bride.fullName} का जन्म समय अज्ञात होने के कारण उनका D9 नवांश चार्ट अनुपलब्ध है (D9 चंद्र लगभग हर 2.2 घंटे में बदलता है)।`
          : `${groom.fullName} — D9 Ascendant: ${groom.d9AscendantSign}, D9 Moon: ${groom.d9MoonSign}. ${bride.fullName}’s Navamsa (D9) is withheld because birth time is unknown (D9 Moon shifts roughly every 2.2 hours).`
        : bride.d9Available
          ? isHi
            ? `${bride.fullName} — D9 लग्न: ${bride.d9AscendantSign}, D9 चंद्र: ${bride.d9MoonSign}। ${groom.fullName} का जन्म समय अज्ञात होने के कारण उनका D9 नवांश चार्ट अनुपलब्ध है (D9 चंद्र लगभग हर 2.2 घंटे में बदलता है)।`
            : `${bride.fullName} — D9 Ascendant: ${bride.d9AscendantSign}, D9 Moon: ${bride.d9MoonSign}. ${groom.fullName}’s Navamsa (D9) is withheld because birth time is unknown (D9 Moon shifts roughly every 2.2 hours).`
          : isHi
            ? 'नवांश (D9) चार्ट और D9 चंद्र सटीक जन्म समय पर अत्यधिक निर्भर होते हैं (D9 चंद्र लगभग हर 2.2 घंटे में बदलता है)। अज्ञात जन्म समय होने पर D9 परिणाम प्रदर्शित नहीं किए गए हैं।'
            : 'Navamsa (D9) chart and D9 Moon are withheld when birth time is unknown because D9 Moon changes roughly every 2.2 hours and D9 Ascendant requires exact birth time.';

  const formatDashaEntry = (p: PartnerSummary): string => {
    if (p.dashaApproximate) {
      return isHi
        ? `${p.fullName}: ${p.currentMahadasha} महादशा (अनुमानित — सटीक अंतर्दशा हेतु जन्म समय आवश्यक)`
        : `${p.fullName}: ${p.currentMahadasha} Mahadasha (Approximate — exact Antardasha requires birth time)`;
    }
    return isHi
      ? `${p.fullName}: ${p.currentMahadasha} महादशा / ${p.currentAntardasha} अंतर्दशा`
      : `${p.fullName}: ${p.currentMahadasha} MD / ${p.currentAntardasha} AD`;
  };

  const dashaSummary = isHi
    ? `वर्तमान विंशोत्तरी दशा: ${formatDashaEntry(groom)}; ${formatDashaEntry(bride)}।`
    : `Active Vimshottari periods: ${formatDashaEntry(groom)}; ${formatDashaEntry(bride)}.`;

  const supportedFactors: SupportedChartComparison = {
    seventhHouseAvailable,
    seventhHouseSummary,
    navamsaAvailable,
    navamsaSummary,
    dashaSummary,
    kaalSarpSeparateCheck: {
      groomStatus: groomKaalSarp?.status ?? 'Inconclusive',
      brideStatus: brideKaalSarp?.status ?? 'Inconclusive',
      note: isHi
        ? 'कालसर्प योग प्रत्येक व्यक्ति की कुंडली में राहु–केतु अक्ष से पृथक जांचा जाता है और यह 36-गुण अष्टकूट स्कोर का हिस्सा नहीं है।'
        : 'Kaal Sarp Dosha is evaluated individually from each chart’s Rahu–Ketu nodal axis and is NOT part of the 36-point Ashtakoota score.',
    },
    pitraDoshaNote: isHi
      ? 'पितृ दोष एक पृथक पारंपरिक व्यक्तिगत कुंडली विषय है और अष्टकूट मिलान का हिस्सा नहीं है। इस इंजन में स्वचालित पितृ दोष गणना लागू नहीं है, इसलिए इसे गणनाकृत स्थिति के रूप में नहीं दिखाया जाता।'
      : 'Pitra Dosha is a separate traditional birth-chart consideration and is not part of the 36-point Ashtakoota system. Automated Pitra Dosha calculation is not currently implemented in this engine and is therefore not reported as a calculated status.',
  };

  // Positive observations & factors requiring further interpretation
  const positiveObservations: string[] = [];
  const factorsRequiringInterpretation: string[] = [];

  if (grahaMaitri.score >= 4) {
    positiveObservations.push(
      isHi
        ? `ग्रह मैत्री में सशक्त मानसिक तालमेल (${grahaMaitri.score}/5 — ${grahaMaitri.relationSummary})।`
        : `Strong mental harmony in Graha Maitri (${grahaMaitri.score}/5 — ${grahaMaitri.relationSummary}).`
    );
  } else if (grahaMaitri.score <= 1) {
    factorsRequiringInterpretation.push(
      isHi
        ? `कम ग्रह मैत्री (${grahaMaitri.score}/5) संवाद शैली और भावनात्मक अपेक्षाओं की समीक्षा का संकेत देती है।`
        : `Low Graha Maitri (${grahaMaitri.score}/5) suggests reviewing communication styles and emotional expectations.`
    );
  }

  if (nadiScore === 8) {
    positiveObservations.push(
      isHi
        ? `पूर्ण नाड़ी अनुकूलता (8/8) — भिन्न नाड़ी (${groom.nadi} व ${bride.nadi})।`
        : `Full Nadi compatibility (8/8) with distinct Nadis (${groom.nadi} and ${bride.nadi}).`
    );
  } else if (nadiAnalysis.doshaStatus === 'Cancellation Indicated') {
    factorsRequiringInterpretation.push(
      isHi
        ? `समान नाड़ी (${groom.nadi}, मूल 0/8 अंक) के साथ शास्त्रीय नाड़ी परिहार संकेतित है — विद्वान ज्योतिषी से पुष्टि उपयोगी है।`
        : `Same Nadi (${groom.nadi}) scores 0/8 raw points, though classical Nadi cancellation conditions are indicated and merit scholarly review.`
    );
  } else if (nadiAnalysis.doshaStatus === 'Requires Astrologer Review') {
    factorsRequiringInterpretation.push(
      isHi
        ? `समान नाड़ी (${groom.nadi}, 0/8 अंक) — पाद वेध या अज्ञात जन्म समय के कारण ज्योतिषीय समीक्षा आवश्यक है।`
        : `Same Nadi (${groom.nadi}, 0/8 points) — Pada Vedha or unknown birth time requires human astrologer review.`
    );
  } else {
    factorsRequiringInterpretation.push(
      isHi
        ? `नाड़ी दोष संकेतित (दोनों की नाड़ी ${groom.nadi}, 0/8 अंक)।`
        : `Nadi Dosha indicated (both partners share ${groom.nadi}, 0/8 points).`
    );
  }

  if (bhakootScore === 7) {
    positiveObservations.push(
      isHi
        ? `अनुकूल भकूट राशि संबंध (${bhakootAnalysis.relationshipLabel}, 7/7 अंक)।`
        : `Favorable Bhakoot Rashi relationship (${bhakootAnalysis.relationshipLabel}, 7/7 points).`
    );
  } else if (bhakootAnalysis.doshaStatus === 'Cancellation Indicated') {
    factorsRequiringInterpretation.push(
      isHi
        ? `भकूट अक्ष (${bhakootAnalysis.groomToBrideHouse}/${bhakootAnalysis.brideToGroomHouse}) में मूल 0/7 अंक हैं, किंतु शास्त्रीय राशि-स्वामी/नवांश परिहार पाया गया।`
        : `Bhakoot axis (${bhakootAnalysis.groomToBrideHouse}/${bhakootAnalysis.brideToGroomHouse}) scores 0/7 raw points (retained), with classical Rashi-lord / Navamsa mitigation detected.`
    );
  } else {
    factorsRequiringInterpretation.push(
      isHi
        ? `भकूट दोष संकेतित (${bhakootAnalysis.relationshipLabel}, 0/7 अंक)।`
        : `Bhakoot Dosha indicated (${bhakootAnalysis.relationshipLabel}, 0/7 points).`
    );
  }

  if (ganaScore >= 5) {
    positiveObservations.push(
      isHi
        ? `अनुकूल गण स्वभाव तालमेल (${groom.gana} व ${bride.gana}, ${ganaScore}/6 अंक)।`
        : `Harmonious Gana temperament alignment (${groom.gana} & ${bride.gana}, ${ganaScore}/6 points).`
    );
  } else {
    factorsRequiringInterpretation.push(
      isHi
        ? `भिन्न गण वर्ग (${groom.gana} व ${bride.gana}, ${ganaScore}/6 अंक) में धैर्य और परस्पर समझ लाभकारी होती है।`
        : `Contrasting Gana classes (${groom.gana} & ${bride.gana}, ${ganaScore}/6 points) benefit from patience and mutual understanding.`
    );
  }

  if (yoniScore >= 3) {
    positiveObservations.push(
      isHi
        ? `सहायक योनि अनुकूलता (${groom.yoni} व ${bride.yoni}, ${yoniScore}/4 अंक)।`
        : `Supportive Yoni affinity (${groom.yoni} & ${bride.yoni}, ${yoniScore}/4 points).`
    );
  } else if (yoniScore === 0) {
    factorsRequiringInterpretation.push(
      isHi
        ? `विरुद्ध योनि वर्ग (${groom.yoni} व ${bride.yoni}, 0/4 अंक)।`
        : `Contrasting Yoni archetypes (${groom.yoni} & ${bride.yoni}, 0/4 points).`
    );
  }

  if (taraScore === 3) {
    positiveObservations.push(
      isHi
        ? `दोनों दिशाओं से शुभ तारा / दिन अनुकूलता (3/3 अंक)।`
        : `Auspicious mutual Tara / Dina resonance (3/3 points).`
    );
  } else if (taraScore === 0) {
    factorsRequiringInterpretation.push(
      isHi
        ? `दोनों दिशाओं से चुनौतीपूर्ण तारा गणना (0/3 अंक) — पूर्ण कुंडली संदर्भ में देखना उचित है।`
        : `Challenging bidirectional Tara count (0/3 points) warrants full-chart context.`
    );
  }

  const localizedManglikStatus = localizeDoshaStatus(manglikAnalysis.overallStatus, language);
  if (
    manglikAnalysis.overallStatus === 'Compatible' ||
    manglikAnalysis.overallStatus === 'Balanced (Both Active Manglik)'
  ) {
    positiveObservations.push(
      isHi
        ? `मांगलिक दोष तुलना संतुलित है (${localizedManglikStatus})।`
        : `Manglik Dosha comparison is balanced (${manglikAnalysis.overallStatus}).`
    );
  } else {
    factorsRequiringInterpretation.push(
      isHi
        ? `मांगलिक स्थिति (${localizedManglikStatus}): ${manglikAnalysis.summary}`
        : `Manglik status (${manglikAnalysis.overallStatus}): ${manglikAnalysis.summary}`
    );
  }

  if (positiveObservations.length === 0) {
    positiveObservations.push(
      isHi
        ? 'संतुलित दृष्टिकोण के लिए व्यक्तिगत कूट बल और पूर्ण कुंडली कारकों (सप्तम भाव, नवांश D9 व दशा) का अध्ययन ज्योतिषी के साथ किया जा सकता है।'
        : 'Individual Koota strengths and full natal placements (such as 7th house, Navamsa D9, and Dasha alignment) can be explored with an astrologer for balanced perspective.'
    );
  }
  if (factorsRequiringInterpretation.length === 0) {
    factorsRequiringInterpretation.push(
      isHi
        ? 'कोई प्रमुख अष्टकूट या मांगलिक अवरोध नहीं पाया गया; फिर भी दशा काल और व्यक्तिगत तालमेल की समीक्षा उपयोगी रहती है।'
        : 'No major Ashtakoota or Manglik red flags were detected; reviewing planetary Dasha timing and personal compatibility remains valuable.'
    );
  }

  // Exact Unknown Birth Time Notice (required verbatim when either time is unknown)
  const unknownTimeNotice = anyTimeUnknown
    ? isHi
      ? 'सटीक लग्न, भाव (House) और नवांश (D9) विश्लेषण के लिए सही जन्म समय आवश्यक है। कुछ समय-संवेदनशील गणनाएँ अनुपलब्ध या अनुमानित हैं। (Accurate birth time is required for reliable Lagna, house and Navamsa (D9) interpretation. Some time-sensitive calculations may be unavailable.)'
      : 'Accurate birth time is required for reliable Lagna, house and Navamsa (D9) interpretation. Some time-sensitive calculations may be unavailable.'
    : null;

  // Transparent Methodology Notes (directional assumption, regional variations, convention)
  const methodologyNotes: string[] = isHi
    ? [
        'पद्धति: उत्तर भारतीय अष्टकूट गुण मिलान (मुहूर्त चिंतामणि — विवाह प्रकरण एवं पाराशरी बृहत् पाराशर होरा शास्त्र / मानक उत्तर भारतीय पंचांग)।',
        'दिशात्मक स्लॉट नियम: पारंपरिक वर्ण (Varna) व गण (Gana) में व्यक्ति 1 को वर (Groom slot) और व्यक्ति 2 को वधू (Bride slot) मानकर गणना की जाती है (भले ही लिंग विकल्प कुछ भी चुना गया हो)।',
        'क्षेत्रीय परंपरा अंतर: वश्य (0.5–1 अंक), गण (देव–राक्षस) तथा योनि लिंग-भेद में विभिन्न क्षेत्रीय पंचांगों में सूक्ष्म अंतर हो सकता है; मांगलिक जांच 5-भाव (1, 4, 7, 8, 12) नियम पर आधारित है।',
      ]
    : [
        'Reference convention: Classical North Indian 36-point Ashtakoota Guna Milan (Muhurta Chintamani — Vivaha Prakarana & Parashari BPHS / standard North Indian Panchang).',
        'Directional slot assumption: Asymmetric rules in Varna and Gana evaluate Partner 1 as the traditional Groom slot and Partner 2 as the traditional Bride slot regardless of the optional Gender selection.',
        'Regional tradition note: Minor fractional variances (0.5–1 pt in Vashya, Deva–Rakshasa Gana, or same-animal Yoni gender polarity) exist across regional Panchangs; Manglik evaluation follows the 5-house convention (Houses 1, 4, 7, 8, 12).',
      ];

  // Honest Limitations list
  const limitations: string[] = [];
  if (anyTimeUnknown) {
    limitations.push(
      isHi
        ? 'अज्ञात जन्म समय सुरक्षा: अज्ञात समय वाले पक्ष के लिए लग्न, 12 भाव, सप्तम भाव, D9 नवांश चार्ट, D9 चंद्र भकूट परिहार, पाद-आधारित नाड़ी परिहार, निर्णायक लग्न मांगलिक तथा सटीक अंतर्दशा रोक दी गई है।'
        : 'Unknown birth time safeguards active: Ascendant (Lagna), 12 houses, 7th House, D9 Navamsa chart/Moon, D9 Bhakoot cancellation, Pada-based Nadi cancellation, definitive Lagna Manglik, and exact Antardasha are withheld for unknown-time charts.'
    );
  }
  if (groom.affectedByUnknownTime.length > 0) {
    limitations.push(
      isHi
        ? `${groom.fullName} (अज्ञात समय) के जन्म दिन पर चंद्र संक्रमण पाया गया: ${groom.affectedByUnknownTime.join('; ')}।`
        : `${groom.fullName} (unknown birth time) lunar boundary transitions detected on ${groom.dob}: ${groom.affectedByUnknownTime.join('; ')}.`
    );
  }
  if (bride.affectedByUnknownTime.length > 0) {
    limitations.push(
      isHi
        ? `${bride.fullName} (अज्ञात समय) के जन्म दिन पर चंद्र संक्रमण पाया गया: ${bride.affectedByUnknownTime.join('; ')}।`
        : `${bride.fullName} (unknown birth time) lunar boundary transitions detected on ${bride.dob}: ${bride.affectedByUnknownTime.join('; ')}.`
    );
  }
  limitations.push(
    isHi
      ? 'यह टूल उत्तर भारतीय 36-गुण अष्टकूट तथा 5-भाव लग्न/चंद्र मांगलिक जांच करता है। दक्षिण भारतीय 10-कूट पोरुथम (दशकूट) और स्वचालित पितृ दोष इसमें शामिल नहीं हैं।'
      : 'This calculator computes the North Indian 36-point Ashtakoota system and separate 5-house Lagna & Moon-chart Manglik checks. South Indian 10-factor Porutham (Dashakoota) and automated Pitra Dosha calculations are not included.'
  );

  const localizedBandStr = isHi
    ? scoreBand === 'Below 18'
      ? '18 से कम'
      : scoreBand.replace(' to ', ' से ')
    : scoreBand;

  const detailedExplanation = isHi
    ? `${groom.fullName} (${groom.moonSign}, ${groom.nakshatra} पाद ${groom.nakshatraPada}) और ${bride.fullName} (${bride.moonSign}, ${bride.nakshatra} पाद ${bride.nakshatraPada}) को लाहिड़ी निरयण अष्टकूट गुण मिलान पद्धति में 36 में से ${totalScore} अंक (${percentage}%) प्राप्त हुए हैं, जो "${localizedBandStr}" श्रेणी में आता है। ${scoreBandDescription}`
    : `${groom.fullName} (${groom.moonSign}, ${groom.nakshatra} Pada ${groom.nakshatraPada}) and ${bride.fullName} (${bride.moonSign}, ${bride.nakshatra} Pada ${bride.nakshatraPada}) obtained ${totalScore} out of 36 points (${percentage}%) under the Lahiri sidereal North Indian Ashtakoota Guna Milan system, placing the match in the "${scoreBand}" band. ${scoreBandDescription}`;

  const disclaimer = isHi
    ? 'ग्रहों के निरयण अंश, चंद्र राशि और नक्षत्र की गणना VSOP87 खगोलीय पंचांग (लाहिड़ी चित्रापक्ष अयनांश) द्वारा की गई है। अष्टकूट गुण मिलान, दोष विश्लेषण और अनुकूलता व्याख्या पारंपरिक वैदिक ज्योतिषीय दृष्टिकोण है — यह विवाह की सफलता, स्वास्थ्य या जीवन घटनाओं की वैज्ञानिक गारंटी नहीं है।'
    : 'Astronomical planetary longitudes, Moon signs, and Nakshatras are computed deterministically via the VSOP87 ephemeris (Lahiri Chitrapaksha Ayanamsha). Ashtakoota Guna Milan, Dosha analyses, and compatibility interpretations reflect a traditional Vedic astrological compatibility assessment for cultural guidance and reflection, not a scientific guarantee of marriage, health, or life outcomes.';

  const resolvedGeneratedAt =
    options?.generatedAt && !Number.isNaN(Date.parse(options.generatedAt))
      ? new Date(options.generatedAt).toISOString()
      : new Date().toISOString();

  const groomD1 = groomReport.divisionalChartDetails.D1;
  const groomD9 = groom.d9Available ? groomReport.divisionalChartDetails.D9 : null;
  const brideD1 = brideReport.divisionalChartDetails.D1;
  const brideD9 = bride.d9Available ? brideReport.divisionalChartDetails.D9 : null;

  return {
    id: `km_${Date.now()}`,
    generatedAt: resolvedGeneratedAt,
    language,
    groom,
    bride,
    groomCharts: {
      D1: groomD1,
      D9: groomD9,
    },
    brideCharts: {
      D1: brideD1,
      D9: brideD9,
    },
    totalScore,
    maxScore: 36,
    percentage,
    scoreBand,
    scoreBandTitle,
    scoreBandDescription,
    kootas,
    manglikAnalysis,
    nadiAnalysis,
    bhakootAnalysis,
    ganaAnalysis,
    supportedFactors,
    positiveObservations,
    factorsRequiringInterpretation,
    detailedExplanation,
    methodologyNotes,
    unknownTimeNotice,
    limitations,
    disclaimer,
    metadata: {
      ayanamsha: groomReport.metadata.ayanamsha,
      ephemerisModel: groomReport.metadata.ephemerisModel,
      groomLahiriDeg: groomReport.metadata.lahiriAyanamshaDeg,
      brideLahiriDeg: brideReport.metadata.lahiriAyanamshaDeg,
      scoringConvention: 'North Indian Ashtakoota (Muhurta Chintamani / BPHS) · 5-House Manglik',
    },
  };
}
