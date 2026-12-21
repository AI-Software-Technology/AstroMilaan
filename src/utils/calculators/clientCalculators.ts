/**
 * ASTRO MILAAN — Client-Side Pure Calculation Engines
 * Covers 12 client-side calculators (plus reuses existing Numerology engine for #3):
 *  1. Love Calculator
 *  4. Sun Sign Calculator (Astronomical Tropical & Lahiri Sidereal via astronomy-engine)
 * 11. Moon Phase Calculator (Astronomical illumination, age, waxing/waning, next New/Full Moon)
 * 13. FLAMES Calculator
 * 14. Lucky Vehicle Number Calculator
 * 15. Friendship Calculator
 * 18. Lo Shu Grid Calculator
 * 20. Name Compatibility Calculator (Pythagorean & Chaldean)
 * 21. Mulank Calculator
 * 22. Destiny Number Calculator
 * 23. Age Calculator
 * 24. Mobile Number Numerology Calculator (zero storage, strict masking)
 */

import * as Astronomy from 'astronomy-engine';
import { calculateLahiriAyanamsha, normalize360, formatDegreeDM } from '../kundli/ephemeris';
import { ZODIAC_SIGNS as VEDIC_SIGNS, TITHI_NAMES } from '../kundli/vedic';
import { calculatePythagoreanNameNumbers } from '../numerology/pythagorean';
import { calculateChaldeanNameNumbers } from '../numerology/chaldean';
import {
  calculateLifePathNumber,
  calculateMulank,
  parseBirthDateStrict,
  ParsedBirthDate,
  NumerologySystemId,
} from '../numerology/numerologyEngine';
import {
  CORE_NUMBER_MAP,
  MASTER_NUMBER_MAP,
  CoreNumberProfile,
  MasterNumberProfile,
} from '../../data/numerology/numerologyData';

// ---------------------------------------------------------------------------
// SHARED HELPERS
// ---------------------------------------------------------------------------

function parseBirthDate(rawDob: string): ParsedBirthDate {
  const parsed = parseBirthDateStrict(rawDob);
  if (!parsed) {
    throw new Error('Please enter a valid calendar date in YYYY-MM-DD format (between 1900 and 2100).');
  }
  return parsed;
}

function normalizeAlpha(input: string): string {
  return input.toUpperCase().replace(/[^A-Z]/g, '');
}

function sumDigits(digits: number[]): number {
  return digits.reduce((acc, d) => acc + d, 0);
}

export function reduceNumberWithSteps(
  total: number,
  preserveMasterNumbers: boolean
): { finalNumber: number; baseRoot: number; isMasterNumber: boolean; steps: number[] } {
  if (total <= 0) {
    return { finalNumber: 0, baseRoot: 0, isMasterNumber: false, steps: [0] };
  }
  const steps: number[] = [total];
  let current = total;
  while (current > 9) {
    if (preserveMasterNumbers && (current === 11 || current === 22 || current === 33)) {
      const baseRoot = current === 11 ? 2 : current === 22 ? 4 : 6;
      return { finalNumber: current, baseRoot, isMasterNumber: true, steps };
    }
    current = String(current)
      .split('')
      .reduce((acc, ch) => acc + Number(ch), 0);
    steps.push(current);
  }
  return { finalNumber: current, baseRoot: current, isMasterNumber: false, steps };
}

// Numerological natural harmony matrix (1–9)
const NUMBER_FRIENDS: Record<number, number[]> = {
  1: [1, 2, 3, 5, 9],
  2: [1, 2, 3, 5, 6],
  3: [1, 2, 3, 6, 9],
  4: [1, 4, 5, 6, 8],
  5: [1, 2, 4, 5, 6],
  6: [2, 3, 4, 5, 6, 9],
  7: [2, 5, 7, 9],
  8: [4, 5, 6, 8],
  9: [1, 3, 6, 7, 9],
};

function numerologyPairScore(aRoot: number, bRoot: number): number {
  const a = ((aRoot - 1 + 9) % 9) + 1;
  const b = ((bRoot - 1 + 9) % 9) + 1;
  if (a === b) return 88;
  const aLikesB = NUMBER_FRIENDS[a]?.includes(b) ?? false;
  const bLikesA = NUMBER_FRIENDS[b]?.includes(a) ?? false;
  if (aLikesB && bLikesA) return 92;
  if (aLikesB || bLikesA) return 76;
  return 62;
}

// ---------------------------------------------------------------------------
// 1. LOVE CALCULATOR (Deterministic Entertainment & Reflective Harmony)
// ---------------------------------------------------------------------------

export type GenderChoice = 'male' | 'female' | 'other';

export interface LoveCalculatorResult {
  yourName: string;
  yourGender: GenderChoice;
  partnerName: string;
  partnerGender: GenderChoice;
  percentage: number;
  tier: string;
  emotionalResonance: number;
  communicationScore: number;
  trustScore: number;
  yourNameNumber: number;
  partnerNameNumber: number;
  summary: string;
  strengths: string[];
  growthAreas: string[];
  methodologyNote: string;
}

export function calculateLoveCompatibility(
  yourName: string,
  yourGender: GenderChoice,
  partnerName: string,
  partnerGender: GenderChoice
): LoveCalculatorResult {
  const cleanA = yourName.trim();
  const cleanB = partnerName.trim();
  const alphaA = normalizeAlpha(cleanA);
  const alphaB = normalizeAlpha(cleanB);

  if (alphaA.length < 2) {
    throw new Error('Please enter your name with at least 2 alphabetic letters.');
  }
  if (alphaB.length < 2) {
    throw new Error("Please enter your partner's name with at least 2 alphabetic letters.");
  }

  const pythA = calculatePythagoreanNameNumbers(cleanA);
  const pythB = calculatePythagoreanNameNumbers(cleanB);

  // Order-invariant letter-pair resonance seed
  const sortedPair = [alphaA, alphaB].sort().join('::');
  let hash = 0;
  for (let i = 0; i < sortedPair.length; i++) {
    hash = (hash * 31 + sortedPair.charCodeAt(i)) % 1000003;
  }

  // Shared vowel & letter resonance
  const setA = new Set(alphaA.split(''));
  const setB = new Set(alphaB.split(''));
  let overlap = 0;
  setA.forEach(ch => {
    if (setB.has(ch)) overlap++;
  });
  const overlapRatio = overlap / Math.max(1, new Set([...setA, ...setB]).size);

  const destinyHarmony = numerologyPairScore(pythA.destiny.baseRoot, pythB.destiny.baseRoot);
  const soulHarmony = numerologyPairScore(pythA.soulUrge.baseRoot, pythB.soulUrge.baseRoot);
  const personalityHarmony = numerologyPairScore(pythA.personality.baseRoot, pythB.personality.baseRoot);

  // Combine numerological harmony + phonetic overlap + deterministic spread in 52..98
  const rawScore =
    destinyHarmony * 0.42 +
    soulHarmony * 0.33 +
    personalityHarmony * 0.15 +
    overlapRatio * 18 +
    (hash % 9) -
    4;
  const percentage = Math.max(50, Math.min(98, Math.round(rawScore)));

  const emotionalResonance = Math.max(52, Math.min(98, Math.round((soulHarmony + percentage) / 2)));
  const communicationScore = Math.max(50, Math.min(98, Math.round((personalityHarmony + percentage + (hash % 7) - 3) / 2)));
  const trustScore = Math.max(52, Math.min(98, Math.round((destinyHarmony + percentage + ((hash >> 3) % 7) - 3) / 2)));

  let tier = 'Balanced & Growing Connection';
  let summary = `${cleanA} and ${cleanB} share a thoughtful, evolving rapport where open listening and mutual patience bring out the best in each other.`;
  if (percentage >= 88) {
    tier = 'Radiant Heart Harmony';
    summary = `${cleanA} and ${cleanB} show bright name-vibration harmony, suggesting natural warmth, expressive affection, and strong emotional intuition when nurtured with honesty.`;
  } else if (percentage >= 76) {
    tier = 'Warm & Complementary Bond';
    summary = `${cleanA} and ${cleanB} balance each other’s energies gracefully—blending lively communication with steady mutual support.`;
  } else if (percentage >= 64) {
    tier = 'Thoughtful & Curiously Matched';
    summary = `${cleanA} and ${cleanB} carry contrasting strengths that spark curiosity and personal growth when approached with empathy and clear dialogue.`;
  }

  const profA = CORE_NUMBER_MAP[pythA.destiny.baseRoot];
  const profB = CORE_NUMBER_MAP[pythB.destiny.baseRoot];

  return {
    yourName: cleanA,
    yourGender,
    partnerName: cleanB,
    partnerGender,
    percentage,
    tier,
    emotionalResonance,
    communicationScore,
    trustScore,
    yourNameNumber: pythA.destiny.number,
    partnerNameNumber: pythB.destiny.number,
    summary,
    strengths: [
      `${cleanA} brings ${profA.archetype} energy (${profA.strengths[0].toLowerCase()}), complementing ${cleanB}’s ${profB.archetype} warmth.`,
      `Emotional resonance (${emotionalResonance}%) highlights shared values around care, attentiveness, and meaningful conversation.`,
      `Trust alignment (${trustScore}%) supports building dependable routines and celebrating milestones together.`,
    ],
    growthAreas: [
      `Honor each other’s natural pace—${profA.archetype} and ${profB.archetype} styles handle stress differently.`,
      `Keep expectations transparent during busy seasons so small misunderstandings do not linger.`,
    ],
    methodologyNote:
      'Entertainment & self-reflection tool: score is computed deterministically from Pythagorean letter values (Destiny, Soul Urge, Personality) and phonetic letter overlap. For traditional Vedic marriage compatibility, explore our 36-Guna Kundli Matching tool.',
  };
}

// ---------------------------------------------------------------------------
// 4. SUN SIGN CALCULATOR (Real Astronomical Tropical & Sidereal Surya Rashi)
// ---------------------------------------------------------------------------

export interface SunSignMeta {
  index: number;
  name: string;
  sanskrit: string;
  symbol: string;
  element: string;
  modality: string;
  rulingPlanet: string;
  tropicalRange: string;
  siderealRange: string;
  traits: string[];
  overview: string;
}

export const SUN_SIGN_CATALOG: SunSignMeta[] = [
  { index: 0, name: 'Aries', sanskrit: 'Mesha', symbol: '♈', element: 'Fire', modality: 'Cardinal (Movable)', rulingPlanet: 'Mars', tropicalRange: 'Mar 21 – Apr 19', siderealRange: 'Apr 14 – May 14', traits: ['Courageous', 'Direct', 'Pioneering', 'Energetic'], overview: 'Driven by initiative, enthusiasm, and bold forward momentum.' },
  { index: 1, name: 'Taurus', sanskrit: 'Vrishabha', symbol: '♉', element: 'Earth', modality: 'Fixed', rulingPlanet: 'Venus', tropicalRange: 'Apr 20 – May 20', siderealRange: 'May 15 – Jun 14', traits: ['Steadfast', 'Grounded', 'Artistic', 'Loyal'], overview: 'Anchored in patience, aesthetic appreciation, and enduring reliability.' },
  { index: 2, name: 'Gemini', sanskrit: 'Mithuna', symbol: '♊', element: 'Air', modality: 'Mutable (Dual)', rulingPlanet: 'Mercury', tropicalRange: 'May 21 – Jun 20', siderealRange: 'Jun 15 – Jul 15', traits: ['Curious', 'Articulate', 'Adaptable', 'Witty'], overview: 'Energized by ideas, conversation, learning, and versatile connections.' },
  { index: 3, name: 'Cancer', sanskrit: 'Karka', symbol: '♋', element: 'Water', modality: 'Cardinal (Movable)', rulingPlanet: 'Moon', tropicalRange: 'Jun 21 – Jul 22', siderealRange: 'Jul 16 – Aug 16', traits: ['Nurturing', 'Intuitive', 'Protective', 'Empathetic'], overview: 'Guided by emotional depth, family devotion, and heartfelt intuition.' },
  { index: 4, name: 'Leo', sanskrit: 'Simha', symbol: '♌', element: 'Fire', modality: 'Fixed', rulingPlanet: 'Sun', tropicalRange: 'Jul 23 – Aug 22', siderealRange: 'Aug 17 – Sep 16', traits: ['Warm-hearted', 'Creative', 'Confident', 'Generous'], overview: 'Radiates creative leadership, loyalty, and heartfelt self-expression.' },
  { index: 5, name: 'Virgo', sanskrit: 'Kanya', symbol: '♍', element: 'Earth', modality: 'Mutable (Dual)', rulingPlanet: 'Mercury', tropicalRange: 'Aug 23 – Sep 22', siderealRange: 'Sep 17 – Oct 16', traits: ['Analytical', 'Helpful', 'Discerning', 'Practical'], overview: 'Excels at thoughtful craftsmanship, clarity, and practical service.' },
  { index: 6, name: 'Libra', sanskrit: 'Tula', symbol: '♎', element: 'Air', modality: 'Cardinal (Movable)', rulingPlanet: 'Venus', tropicalRange: 'Sep 23 – Oct 22', siderealRange: 'Oct 17 – Nov 15', traits: ['Diplomatic', 'Fair-minded', 'Graceful', 'Collaborative'], overview: 'Seeks harmony, balanced partnerships, and refined aesthetics.' },
  { index: 7, name: 'Scorpio', sanskrit: 'Vrishchika', symbol: '♏', element: 'Water', modality: 'Fixed', rulingPlanet: 'Mars', tropicalRange: 'Oct 23 – Nov 21', siderealRange: 'Nov 16 – Dec 15', traits: ['Perceptive', 'Resilient', 'Passionate', 'Focused'], overview: 'Marked by deep emotional insight, loyalty, and transformative strength.' },
  { index: 8, name: 'Sagittarius', sanskrit: 'Dhanu', symbol: '♐', element: 'Fire', modality: 'Mutable (Dual)', rulingPlanet: 'Jupiter', tropicalRange: 'Nov 22 – Dec 21', siderealRange: 'Dec 16 – Jan 14', traits: ['Optimistic', 'Philosophical', 'Adventurous', 'Candid'], overview: 'Inspired by wisdom, exploration, higher learning, and open horizons.' },
  { index: 9, name: 'Capricorn', sanskrit: 'Makara', symbol: '♑', element: 'Earth', modality: 'Cardinal (Movable)', rulingPlanet: 'Saturn', tropicalRange: 'Dec 22 – Jan 19', siderealRange: 'Jan 15 – Feb 12', traits: ['Disciplined', 'Responsible', 'Ambitious', 'Pragmatic'], overview: 'Builds lasting achievements through steady effort and clear vision.' },
  { index: 10, name: 'Aquarius', sanskrit: 'Kumbha', symbol: '♒', element: 'Air', modality: 'Fixed', rulingPlanet: 'Saturn', tropicalRange: 'Jan 20 – Feb 18', siderealRange: 'Feb 13 – Mar 14', traits: ['Original', 'Humanitarian', 'Independent', 'Visionary'], overview: 'Champions innovative thinking, community progress, and intellectual freedom.' },
  { index: 11, name: 'Pisces', sanskrit: 'Meena', symbol: '♓', element: 'Water', modality: 'Mutable (Dual)', rulingPlanet: 'Jupiter', tropicalRange: 'Feb 19 – Mar 20', siderealRange: 'Mar 15 – Apr 13', traits: ['Compassionate', 'Imaginative', 'Reflective', 'Gentle'], overview: 'Attuned to empathy, artistic inspiration, and contemplative serenity.' },
];

export interface SunSignCalculatorResult {
  dob: string;
  system: 'tropical' | 'sidereal';
  primarySign: SunSignMeta;
  secondarySign: SunSignMeta;
  tropicalDegree: string;
  siderealDegree: string;
  tropicalLongitude: number;
  siderealLongitude: number;
  lahiriAyanamshaDeg: number;
  isNearCusp: boolean;
  cuspNotice: string | null;
}

export function calculateSunSign(
  dob: string,
  system: 'tropical' | 'sidereal' = 'tropical'
): SunSignCalculatorResult {
  const parsed = parseBirthDate(dob);
  // Compute Sun's true geocentric apparent ecliptic longitude at 12:00 UTC on DOB
  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day, 12, 0, 0));
  const astroTime = Astronomy.MakeTime(utcDate);
  const sunPos = Astronomy.SunPosition(astroTime);
  const tropicalLon = normalize360(sunPos.elon);
  const ayanamsha = calculateLahiriAyanamsha(astroTime);
  const siderealLon = normalize360(tropicalLon - ayanamsha);

  const tropIdx = Math.floor(tropicalLon / 30) % 12;
  const sidIdx = Math.floor(siderealLon / 30) % 12;

  const activeLon = system === 'tropical' ? tropicalLon : siderealLon;
  const degInSign = activeLon % 30;
  const isNearCusp = degInSign < 1.2 || degInSign > 28.8;

  return {
    dob: parsed.isoDate,
    system,
    primarySign: system === 'tropical' ? SUN_SIGN_CATALOG[tropIdx] : SUN_SIGN_CATALOG[sidIdx],
    secondarySign: system === 'tropical' ? SUN_SIGN_CATALOG[sidIdx] : SUN_SIGN_CATALOG[tropIdx],
    tropicalDegree: formatDegreeDM(tropicalLon),
    siderealDegree: formatDegreeDM(siderealLon),
    tropicalLongitude: Number(tropicalLon.toFixed(4)),
    siderealLongitude: Number(siderealLon.toFixed(4)),
    lahiriAyanamshaDeg: Number(ayanamsha.toFixed(4)),
    isNearCusp,
    cuspNotice: isNearCusp
      ? `Your birth date falls near a zodiac sign transition (${formatDegreeDM(activeLon)} in ${
          (system === 'tropical' ? SUN_SIGN_CATALOG[tropIdx] : SUN_SIGN_CATALOG[sidIdx]).name
        }). The exact Sun ingress depends on your birth time and timezone.`
      : null,
  };
}

// ---------------------------------------------------------------------------
// 11. MOON PHASE CALCULATOR (Real Astronomical Lunar Illumination & Ephemeris)
// ---------------------------------------------------------------------------

export interface MoonPhaseResult {
  date: string;
  timeUtc: string;
  phaseAngleDeg: number;
  illuminationPct: number;
  moonAgeDays: number;
  synodicCycleDays: number;
  phaseName: string;
  isWaxing: boolean;
  paksha: 'Shukla Paksha (Waxing)' | 'Krishna Paksha (Waning)';
  tithiName: string;
  tithiNumber: number;
  moonSignSidereal: string;
  nextNewMoonIso: string;
  nextFullMoonIso: string;
  nextNewMoonDisplay: string;
  nextFullMoonDisplay: string;
  interpretation: string;
}

const SYNODIC_MONTH = 29.530588853;

function formatUtcTimestamp(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }) + ' · ' + date.toISOString().slice(11, 16) + ' UTC';
}

export function calculateMoonPhase(dateStr: string, timeStr = '12:00'): MoonPhaseResult {
  const parsed = parseBirthDate(dateStr);
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  const hh = timeMatch ? Math.min(23, Math.max(0, Number(timeMatch[1]))) : 12;
  const mm = timeMatch ? Math.min(59, Math.max(0, Number(timeMatch[2]))) : 0;

  const utcDate = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day, hh, mm, 0));
  const astroTime = Astronomy.MakeTime(utcDate);

  const phaseAngleDeg = normalize360(Astronomy.MoonPhase(astroTime));
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, astroTime);
  const illuminationPct = Number((illum.phase_fraction * 100).toFixed(1));
  const moonAgeDays = Number(((phaseAngleDeg / 360) * SYNODIC_MONTH).toFixed(2));
  const isWaxing = phaseAngleDeg < 180;

  let phaseName = 'New Moon';
  let interpretation = 'A quiet lunar reset ideal for setting clear intentions, reflection, and fresh beginnings.';
  if (phaseAngleDeg < 11.25 || phaseAngleDeg >= 348.75) {
    phaseName = 'New Moon (Amavasya)';
    interpretation = 'The Moon is closely aligned with the Sun—traditionally associated with stillness, inner clarity, and planting seeds for new projects.';
  } else if (phaseAngleDeg < 78.75) {
    phaseName = 'Waxing Crescent';
    interpretation = 'Emerging moonlight supports early momentum, gathering information, and taking small committed first steps.';
  } else if (phaseAngleDeg < 101.25) {
    phaseName = 'First Quarter';
    interpretation = 'Half-illuminated waxing Moon signals decisive action, overcoming initial friction, and refining plans.';
  } else if (phaseAngleDeg < 168.75) {
    phaseName = 'Waxing Gibbous';
    interpretation = 'Growing illumination favors polishing details, collaboration, and preparing efforts for completion.';
  } else if (phaseAngleDeg < 191.25) {
    phaseName = 'Full Moon (Purnima)';
    interpretation = 'Peak lunar illumination brings heightened emotional awareness, culmination, gratitude, and clear visibility.';
  } else if (phaseAngleDeg < 258.75) {
    phaseName = 'Waning Gibbous';
    interpretation = 'After peak fullness, this phase supports sharing wisdom, expressing gratitude, and integrating lessons.';
  } else if (phaseAngleDeg < 281.25) {
    phaseName = 'Last Quarter';
    interpretation = 'Balanced waning light invites releasing outdated habits, decluttering priorities, and quiet recalibration.';
  } else {
    phaseName = 'Waning Crescent';
    interpretation = 'The closing slender crescent favors rest, gentle completion, and contemplative preparation for the next lunar cycle.';
  }

  // Exact Vedic Tithi from Sun-Moon elongation (= phaseAngleDeg)
  const tithiIdx0 = Math.floor(phaseAngleDeg / 12) % 30;
  const paksha: MoonPhaseResult['paksha'] =
    tithiIdx0 < 15 ? 'Shukla Paksha (Waxing)' : 'Krishna Paksha (Waning)';
  const tithiInPaksha = tithiIdx0 % 15;
  const tithiName =
    tithiIdx0 === 14
      ? 'Shukla Purnima'
      : tithiIdx0 === 29
      ? 'Krishna Amavasya'
      : `${tithiIdx0 < 15 ? 'Shukla' : 'Krishna'} ${TITHI_NAMES[tithiInPaksha]}`;

  // Sidereal Moon sign (Lahiri)
  const moonEcl = Astronomy.EclipticGeoMoon(astroTime);
  const ayan = calculateLahiriAyanamsha(astroTime);
  const moonSid = normalize360(moonEcl.lon - ayan);
  const moonSignObj = VEDIC_SIGNS[Math.floor(moonSid / 30) % 12];

  // Next New Moon (0 deg) and Full Moon (180 deg)
  const nextNew = Astronomy.SearchMoonPhase(0, astroTime, 35);
  const nextFull = Astronomy.SearchMoonPhase(180, astroTime, 35);

  const nextNewDate = nextNew ? nextNew.date : new Date(utcDate.getTime() + (SYNODIC_MONTH - moonAgeDays) * 86400000);
  const nextFullDate = nextFull ? nextFull.date : new Date(utcDate.getTime() + 14.76 * 86400000);

  return {
    date: parsed.isoDate,
    timeUtc: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} UTC`,
    phaseAngleDeg: Number(phaseAngleDeg.toFixed(2)),
    illuminationPct,
    moonAgeDays,
    synodicCycleDays: Number(SYNODIC_MONTH.toFixed(2)),
    phaseName,
    isWaxing,
    paksha,
    tithiName,
    tithiNumber: tithiIdx0 + 1,
    moonSignSidereal: `${moonSignObj.en} (${moonSignObj.hi})`,
    nextNewMoonIso: nextNewDate.toISOString(),
    nextFullMoonIso: nextFullDate.toISOString(),
    nextNewMoonDisplay: formatUtcTimestamp(nextNewDate),
    nextFullMoonDisplay: formatUtcTimestamp(nextFullDate),
    interpretation,
  };
}

// ---------------------------------------------------------------------------
// 13. FLAMES CALCULATOR (Exact Classic Letter-Cancellation & Elimination)
// ---------------------------------------------------------------------------

export type FlamesCode = 'F' | 'L' | 'A' | 'M' | 'E' | 'S';

export interface FlamesOutcomeInfo {
  code: FlamesCode;
  label: string;
  tagline: string;
  description: string;
  colorClass: string;
}

export const FLAMES_CATALOG: Record<FlamesCode, FlamesOutcomeInfo> = {
  F: {
    code: 'F',
    label: 'Friends',
    tagline: 'Easygoing camaraderie & dependable loyalty',
    description:
      'Signals a warm, natural friendship built on shared humor, honest conversations, and effortless comfort in each other’s company.',
    colorClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  L: {
    code: 'L',
    label: 'Love',
    tagline: 'Spark of romance & heartfelt attraction',
    description:
      'Points to magnetic affection, genuine emotional warmth, and an uplifting romantic curiosity between both personalities.',
    colorClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  A: {
    code: 'A',
    label: 'Affection',
    tagline: 'Tender fondness & caring admiration',
    description:
      'Highlights deep fondness, protective care, and gentle appreciation—a bond that blossoms steadily through thoughtful gestures.',
    colorClass: 'bg-pink-100 text-pink-900 border-pink-300',
  },
  M: {
    code: 'M',
    label: 'Marriage',
    tagline: 'Long-term partnership & shared commitment',
    description:
      'Symbolizes lasting companionship, mutual respect, and strong potential for building shared goals and home life together.',
    colorClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  E: {
    code: 'E',
    label: 'Enemies',
    tagline: 'Playful rivalry & contrasting sparks',
    description:
      'In classic FLAMES lore, “Enemies” reflects spicy banter, strong opinions, and playful teasing—often turning into memorable chemistry once both sides laugh together.',
    colorClass: 'bg-orange-100 text-orange-900 border-orange-300',
  },
  S: {
    code: 'S',
    label: 'Siblings',
    tagline: 'Protective kinship & lifelong familiarity',
    description:
      'Represents a comforting, family-like closeness filled with loyalty, candid advice, and unconditional support.',
    colorClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  },
};

export interface FlamesEliminationStep {
  step: number;
  removed: FlamesCode;
  remaining: FlamesCode[];
}

export interface FlamesCalculatorResult {
  yourName: string;
  partnerName: string;
  cancelledLetters: string[];
  remainingLetters: string[];
  remainingCount: number;
  outcome: FlamesOutcomeInfo;
  eliminationSteps: FlamesEliminationStep[];
  identicalLettersNote: string | null;
}

export function calculateFlames(yourName: string, partnerName: string): FlamesCalculatorResult {
  const cleanA = yourName.trim();
  const cleanB = partnerName.trim();
  const lettersA = normalizeAlpha(cleanA).split('');
  const lettersB = normalizeAlpha(cleanB).split('');

  if (lettersA.length < 1) {
    throw new Error('Please enter your name using English alphabet letters.');
  }
  if (lettersB.length < 1) {
    throw new Error("Please enter your partner's name using English alphabet letters.");
  }

  // One-for-one common letter cancellation
  const poolB = [...lettersB];
  const cancelledLetters: string[] = [];
  const unmatchedA: string[] = [];

  for (const ch of lettersA) {
    const idx = poolB.indexOf(ch);
    if (idx !== -1) {
      cancelledLetters.push(ch);
      poolB.splice(idx, 1);
    } else {
      unmatchedA.push(ch);
    }
  }

  const remainingLetters = [...unmatchedA, ...poolB];
  const remainingCount = remainingLetters.length;

  // Edge case: all letters cancelled (identical or anagram names)
  if (remainingCount === 0) {
    return {
      yourName: cleanA,
      partnerName: cleanB,
      cancelledLetters,
      remainingLetters: [],
      remainingCount: 0,
      outcome: FLAMES_CATALOG.S,
      eliminationSteps: [],
      identicalLettersNote:
        'Every letter in both names matched and cancelled out (0 remaining letters). By traditional FLAMES convention, mirrored names default to Siblings / Twin Kinship.',
    };
  }

  // Standard circular FLAMES elimination starting from index 0, resuming from the removed position
  const flames: FlamesCode[] = ['F', 'L', 'A', 'M', 'E', 'S'];
  const eliminationSteps: FlamesEliminationStep[] = [];
  let startIdx = 0;

  for (let step = 1; step <= 5; step++) {
    const removeIdx = (startIdx + remainingCount - 1) % flames.length;
    const [removed] = flames.splice(removeIdx, 1);
    startIdx = removeIdx % flames.length;
    eliminationSteps.push({
      step,
      removed,
      remaining: [...flames],
    });
  }

  const finalCode = flames[0];

  return {
    yourName: cleanA,
    partnerName: cleanB,
    cancelledLetters,
    remainingLetters,
    remainingCount,
    outcome: FLAMES_CATALOG[finalCode],
    eliminationSteps,
    identicalLettersNote: null,
  };
}

// ---------------------------------------------------------------------------
// 14. LUCKY VEHICLE NUMBER CALCULATOR
// ---------------------------------------------------------------------------

export interface VehicleNumerologyResult {
  normalizedRegistration: string;
  extractedDigits: number[];
  digitSum: number;
  finalNumber: number;
  baseRoot: number;
  isMasterNumber: boolean;
  reductionSteps: number[];
  coreProfile: CoreNumberProfile;
  masterProfile: MasterNumberProfile | null;
  vehicleTraits: string;
  ownerHarmony: {
    ownerMulank: number;
    status: 'Highly Harmonious' | 'Balanced & Supportive' | 'Requires Mindful Maintenance';
    note: string;
  } | null;
  disclaimer: string;
}

const VEHICLE_MEANINGS: Record<number, string> = {
  1: 'Associated with Sun energy—symbolizes independent journeys, leadership travel, and confident road presence.',
  2: 'Associated with Moon energy—symbolizes smooth family commutes, calm driving rhythm, and peaceful trips.',
  3: 'Associated with Jupiter energy—symbolizes cheerful outings, social travel, expansion, and upbeat journeys.',
  4: 'Associated with Rahu/Uranus energy—symbolizes practical durability, disciplined commuting, and structured mileage.',
  5: 'Associated with Mercury energy—symbolizes brisk business travel, agile city driving, and versatile road adventures.',
  6: 'Associated with Venus energy—symbolizes comfort, aesthetic pride, family leisure trips, and smooth hospitality.',
  7: 'Associated with Ketu/Neptune energy—symbolizes contemplative drives, spiritual retreats, and serene solo cruising.',
  8: 'Associated with Saturn energy—symbolizes endurance, long-haul dependability, and executive utility vehicles.',
  9: 'Associated with Mars energy—symbolizes spirited performance, dynamic road trips, and bold momentum.',
};

export function calculateVehicleNumerology(
  registrationNumber: string,
  preserveMasterNumbers = true,
  ownerDob?: string
): VehicleNumerologyResult {
  const cleaned = registrationNumber.trim().toUpperCase().replace(/\s+/g, ' ');
  const digitChars = cleaned.match(/\d/g) ?? [];
  if (digitChars.length === 0) {
    throw new Error('Please enter a valid vehicle registration number containing digits (e.g., MH 12 AB 1234).');
  }
  if (digitChars.length > 16) {
    throw new Error('Vehicle registration number appears too long. Please enter a standard registration format.');
  }

  const extractedDigits = digitChars.map(Number);
  const digitSum = sumDigits(extractedDigits);
  const reduced = reduceNumberWithSteps(digitSum, preserveMasterNumbers);
  const baseRoot = reduced.baseRoot || 9;
  const coreProfile = CORE_NUMBER_MAP[baseRoot];
  const masterProfile = reduced.isMasterNumber ? MASTER_NUMBER_MAP[reduced.finalNumber] ?? null : null;

  let ownerHarmony: VehicleNumerologyResult['ownerHarmony'] = null;
  if (ownerDob && ownerDob.trim()) {
    const parsedDob = parseBirthDate(ownerDob.trim());
    const ownerMulank = calculateMulank(parsedDob).number;
    const pairScore = numerologyPairScore(ownerMulank, baseRoot);
    ownerHarmony = {
      ownerMulank,
      status:
        pairScore >= 85
          ? 'Highly Harmonious'
          : pairScore >= 72
          ? 'Balanced & Supportive'
          : 'Requires Mindful Maintenance',
      note:
        pairScore >= 85
          ? `Your Mulank (${ownerMulank}) and vehicle root (${baseRoot}) share natural planetary friendship in traditional numerology.`
          : pairScore >= 72
          ? `Your Mulank (${ownerMulank}) and vehicle root (${baseRoot}) carry a steady, neutral-to-supportive vibration.`
          : `Your Mulank (${ownerMulank}) and vehicle root (${baseRoot}) hold contrasting elemental styles—keep routine servicing and calm driving habits front of mind.`,
    };
  }

  return {
    normalizedRegistration: cleaned,
    extractedDigits,
    digitSum,
    finalNumber: reduced.finalNumber,
    baseRoot,
    isMasterNumber: reduced.isMasterNumber,
    reductionSteps: reduced.steps,
    coreProfile,
    masterProfile,
    vehicleTraits: VEHICLE_MEANINGS[baseRoot] || VEHICLE_MEANINGS[1],
    ownerHarmony,
    disclaimer:
      'Traditional numerological interpretation only. Vehicle number vibrations offer cultural reflection and do not replace safe driving, mechanical maintenance, or traffic rules.',
  };
}

// ---------------------------------------------------------------------------
// 15. FRIENDSHIP CALCULATOR
// ---------------------------------------------------------------------------

export interface FriendshipCalculatorResult {
  yourName: string;
  friendName: string;
  score: number;
  tier: string;
  communicationScore: number;
  trustScore: number;
  bondingScore: number;
  dobBonusApplied: boolean;
  summary: string;
  strengths: string[];
  challenges: string[];
  methodNote: string;
}

export function calculateFriendship(
  yourName: string,
  friendName: string,
  yourDob?: string,
  friendDob?: string
): FriendshipCalculatorResult {
  const cleanA = yourName.trim();
  const cleanB = friendName.trim();
  if (normalizeAlpha(cleanA).length < 2) {
    throw new Error('Please enter your name with at least 2 letters.');
  }
  if (normalizeAlpha(cleanB).length < 2) {
    throw new Error("Please enter your friend's name with at least 2 letters.");
  }

  const pythA = calculatePythagoreanNameNumbers(cleanA);
  const pythB = calculatePythagoreanNameNumbers(cleanB);

  const destinyPair = numerologyPairScore(pythA.destiny.baseRoot, pythB.destiny.baseRoot);
  const soulPair = numerologyPairScore(pythA.soulUrge.baseRoot, pythB.soulUrge.baseRoot);
  const persPair = numerologyPairScore(pythA.personality.baseRoot, pythB.personality.baseRoot);

  let dobHarmony = 0;
  let dobBonusApplied = false;
  if (yourDob?.trim() && friendDob?.trim()) {
    const dA = parseBirthDate(yourDob.trim());
    const dB = parseBirthDate(friendDob.trim());
    const mA = calculateMulank(dA).number;
    const mB = calculateMulank(dB).number;
    dobHarmony = numerologyPairScore(mA, mB);
    dobBonusApplied = true;
  }

  const combined = dobBonusApplied
    ? destinyPair * 0.3 + soulPair * 0.25 + persPair * 0.2 + dobHarmony * 0.25
    : destinyPair * 0.4 + soulPair * 0.35 + persPair * 0.25;

  const score = Math.max(54, Math.min(98, Math.round(combined)));
  const communicationScore = Math.max(52, Math.min(98, Math.round((persPair + score) / 2)));
  const trustScore = Math.max(52, Math.min(98, Math.round((soulPair + score) / 2)));
  const bondingScore = Math.max(54, Math.min(98, Math.round((destinyPair + score) / 2)));

  let tier = 'Steady & Dependable Companions';
  if (score >= 88) tier = 'Kindred Spirits & Lifelong Allies';
  else if (score >= 76) tier = 'Vibrant & Supportive Friendship';
  else if (score < 66) tier = 'Complementary Opposites';

  return {
    yourName: cleanA,
    friendName: cleanB,
    score,
    tier,
    communicationScore,
    trustScore,
    bondingScore,
    dobBonusApplied,
    summary: `${cleanA} and ${cleanB} demonstrate a ${tier.toLowerCase()} dynamic (${score}%), blending ${
      CORE_NUMBER_MAP[pythA.destiny.baseRoot].archetype
    } drive with ${CORE_NUMBER_MAP[pythB.destiny.baseRoot].archetype} perspective.`,
    strengths: [
      `Natural conversation flow (${communicationScore}%) makes brainstorming and catching up effortless.`,
      `Mutual trust (${trustScore}%) creates a safe space for candid advice without judgment.`,
      `Shared loyalty (${bondingScore}%) helps this friendship bounce back even after long intervals apart.`,
    ],
    challenges: [
      'Different communication styles during busy weeks can occasionally feel like distance—a quick check-in resets rhythm.',
      'Respect each other’s boundaries when giving unsolicited advice.',
    ],
    methodNote: dobBonusApplied
      ? 'Calculated deterministically using Pythagorean name numerology (Destiny, Soul Urge, Personality) combined with both friends’ Mulank birth-day harmony.'
      : 'Calculated deterministically using Pythagorean name numerology (Destiny, Soul Urge, and Personality resonance). Add both birth dates for a Mulank harmony layer.',
  };
}

// ---------------------------------------------------------------------------
// 18. LO SHU GRID CALCULATOR (3×3 Sacred Square, Missing/Repeated & 8 Planes)
// ---------------------------------------------------------------------------

export interface LoShuPlaneResult {
  id: string;
  name: string;
  digits: [number, number, number];
  direction: 'Horizontal' | 'Vertical' | 'Diagonal';
  isComplete: boolean;
  presentDigits: number[];
  missingDigits: number[];
  meaning: string;
}

export interface LoShuGridResult {
  dob: string;
  displayDate: string;
  includeDriverConductor: boolean;
  driverNumber: number;
  conductorNumber: number;
  extractedDigits: number[];
  gridLayout: [[number, number, number], [number, number, number], [number, number, number]];
  counts: Record<number, number>;
  presentNumbers: number[];
  missingNumbers: number[];
  repeatedNumbers: Array<{ digit: number; count: number; note: string }>;
  planes: LoShuPlaneResult[];
  completePlanes: LoShuPlaneResult[];
  missingNumberGuidance: Array<{ digit: number; element: string; meaning: string }>;
}

const LO_SHU_PLANES_DEF: Array<{
  id: string;
  name: string;
  digits: [number, number, number];
  direction: 'Horizontal' | 'Vertical' | 'Diagonal';
  meaning: string;
}> = [
  { id: 'mental', name: 'Mental Plane (Intellect)', digits: [4, 9, 2], direction: 'Horizontal', meaning: 'Sharp memory, analytical clarity, structured planning, and strong conceptual thinking.' },
  { id: 'emotional', name: 'Emotional Plane (Heart)', digits: [3, 5, 7], direction: 'Horizontal', meaning: 'Empathy, warmth, spiritual sensitivity, and heartfelt intuition in relationships.' },
  { id: 'practical', name: 'Practical Plane (Material)', digits: [8, 1, 6], direction: 'Horizontal', meaning: 'Hands-on execution, financial pragmatism, discipline, and grounded craftsmanship.' },
  { id: 'thought', name: 'Thought Plane (Vision)', digits: [4, 3, 8], direction: 'Vertical', meaning: 'Creative ideation, foresight, original planning, and strategic vision.' },
  { id: 'will', name: 'Will Plane (Determination)', digits: [9, 5, 1], direction: 'Vertical', meaning: 'Resilience, inner drive, perseverance, and ability to rebound from setbacks.' },
  { id: 'action', name: 'Action Plane (Execution)', digits: [2, 7, 6], direction: 'Vertical', meaning: 'Decisive follow-through, physical vitality, and turning plans into tangible outcomes.' },
  { id: 'golden', name: 'Golden Plane (Raj Yoga)', digits: [4, 5, 6], direction: 'Diagonal', meaning: 'Classical balance of organization (4), adaptability (5), and harmony/prosperity (6).' },
  { id: 'silver', name: 'Silver Plane (Stability & Property)', digits: [2, 5, 8], direction: 'Diagonal', meaning: 'Steadiness, patience, real-world grounding, and long-term asset building.' },
];

const LO_SHU_NUMBER_META: Record<number, { element: string; missingMeaning: string; repeatNote: string }> = {
  1: { element: 'Water · Communication & Career', missingMeaning: 'Cultivate assertive self-expression and share your ideas openly without waiting to be asked.', repeatNote: 'Amplifies independence and expressive communication; balance speaking with active listening.' },
  2: { element: 'Earth · Intuition & Partnerships', missingMeaning: 'Practice trusting your subtle intuition and nurturing patient emotional cooperation.', repeatNote: 'Heightens empathy and sensitivity; maintain healthy emotional boundaries.' },
  3: { element: 'Wood · Family & Creativity', missingMeaning: 'Build regular creative outlets and structured planning habits for long-term ideas.', repeatNote: 'Boosts imagination and optimism; channel abundant ideas into focused completion.' },
  4: { element: 'Wood · Order & Prosperity', missingMeaning: 'Use checklists, financial budgets, and calm daily routines to strengthen organization.', repeatNote: 'Strong practical detail and methodical persistence; stay open to flexible detours.' },
  5: { element: 'Earth · Balance & Freedom', missingMeaning: 'Practice setting clear personal goals and adapting calmly when plans shift unexpectedly.', repeatNote: 'Intense drive for variety and versatility; anchor your energy with steady core priorities.' },
  6: { element: 'Metal · Home & Mentors', missingMeaning: 'Invest time in family warmth, supportive friendships, and asking trusted mentors for perspective.', repeatNote: 'Deep devotion to family and aesthetics; avoid over-carrying others’ responsibilities.' },
  7: { element: 'Metal · Introspection & Learning', missingMeaning: 'Carve out quiet reflection, reading, or mentorship to deepen self-trust.', repeatNote: 'Profound philosophical curiosity and analytical depth; balance introspection with social joy.' },
  8: { element: 'Earth · Wisdom & Discipline', missingMeaning: 'Strengthen financial patience and see long projects calmly through to completion.', repeatNote: 'High conscientiousness and analytical rigor; avoid perfectionism or overworking.' },
  9: { element: 'Fire · Recognition & Idealism', missingMeaning: 'Celebrate your accomplishments visibly and balance pragmatic goals with humanitarian warmth.', repeatNote: 'Strong idealism, humanitarian passion, and energetic ambition; pace yourself to avoid burnout.' },
};

export function calculateLoShuGrid(
  dob: string,
  includeDriverConductor = false
): LoShuGridResult {
  const parsed = parseBirthDate(dob);
  const driverNumber = calculateMulank(parsed).number;
  const conductorNumber = calculateLifePathNumber(parsed, 'chaldean').number;

  // Extract non-zero digits from DDMMYYYY
  const rawStr = `${String(parsed.day).padStart(2, '0')}${String(parsed.month).padStart(2, '0')}${parsed.year}`;
  const digits = rawStr
    .split('')
    .map(Number)
    .filter(d => d >= 1 && d <= 9);

  if (includeDriverConductor) {
    // Standard Lo Shu extension adds Driver (if day > 9 and not 10/20/30) and Conductor
    if (parsed.day > 9 && parsed.day !== 10 && parsed.day !== 20 && parsed.day !== 30) {
      digits.push(driverNumber);
    }
    digits.push(conductorNumber);
  }

  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (const d of digits) {
    counts[d] = (counts[d] || 0) + 1;
  }

  const presentNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => counts[n] > 0);
  const missingNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => counts[n] === 0);
  const repeatedNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .filter(n => counts[n] >= 2)
    .map(digit => ({
      digit,
      count: counts[digit],
      note: LO_SHU_NUMBER_META[digit].repeatNote,
    }));

  const planes: LoShuPlaneResult[] = LO_SHU_PLANES_DEF.map(p => {
    const presentDigits = p.digits.filter(d => counts[d] > 0);
    const missingDigits = p.digits.filter(d => counts[d] === 0);
    return {
      ...p,
      isComplete: missingDigits.length === 0,
      presentDigits,
      missingDigits,
    };
  });

  const completePlanes = planes.filter(p => p.isComplete);
  const missingNumberGuidance = missingNumbers.map(digit => ({
    digit,
    element: LO_SHU_NUMBER_META[digit].element,
    meaning: LO_SHU_NUMBER_META[digit].missingMeaning,
  }));

  return {
    dob: parsed.isoDate,
    displayDate: parsed.displayDate,
    includeDriverConductor,
    driverNumber,
    conductorNumber,
    extractedDigits: digits,
    gridLayout: [
      [4, 9, 2],
      [3, 5, 7],
      [8, 1, 6],
    ],
    counts,
    presentNumbers,
    missingNumbers,
    repeatedNumbers,
    planes,
    completePlanes,
    missingNumberGuidance,
  };
}

// ---------------------------------------------------------------------------
// 20. NAME COMPATIBILITY CALCULATOR (Pythagorean & Chaldean)
// ---------------------------------------------------------------------------

export interface NameCompatibilityResult {
  firstName: string;
  secondName: string;
  system: NumerologySystemId;
  firstNumbers: {
    destiny: number;
    destinyCompound: number;
    soulUrge: number;
    personality: number;
    archetype: string;
  };
  secondNumbers: {
    destiny: number;
    destinyCompound: number;
    soulUrge: number;
    personality: number;
    archetype: string;
  };
  overallScore: number;
  destinyHarmony: number;
  soulUrgeHarmony: number;
  personalityHarmony: number;
  verdict: string;
  analysis: string;
  highlights: string[];
}

export function calculateNameCompatibility(
  firstName: string,
  secondName: string,
  system: NumerologySystemId = 'pythagorean'
): NameCompatibilityResult {
  const cleanA = firstName.trim();
  const cleanB = secondName.trim();
  if (normalizeAlpha(cleanA).length < 2) {
    throw new Error('Please enter the first name with at least 2 alphabetic letters.');
  }
  if (normalizeAlpha(cleanB).length < 2) {
    throw new Error('Please enter the second name with at least 2 alphabetic letters.');
  }

  const resA =
    system === 'pythagorean'
      ? calculatePythagoreanNameNumbers(cleanA)
      : calculateChaldeanNameNumbers(cleanA);
  const resB =
    system === 'pythagorean'
      ? calculatePythagoreanNameNumbers(cleanB)
      : calculateChaldeanNameNumbers(cleanB);

  const destinyHarmony = numerologyPairScore(resA.destiny.baseRoot, resB.destiny.baseRoot);
  const soulUrgeHarmony = numerologyPairScore(resA.soulUrge.baseRoot, resB.soulUrge.baseRoot);
  const personalityHarmony = numerologyPairScore(resA.personality.baseRoot, resB.personality.baseRoot);

  const overallScore = Math.round(
    destinyHarmony * 0.45 + soulUrgeHarmony * 0.35 + personalityHarmony * 0.2
  );

  let verdict = 'Balanced & Complementary Resonance';
  if (overallScore >= 86) verdict = 'High Name Vibration Harmony';
  else if (overallScore >= 74) verdict = 'Supportive & Constructive Alignment';
  else if (overallScore < 66) verdict = 'Dynamic Contrast & Learning Pair';

  const archA = CORE_NUMBER_MAP[resA.destiny.baseRoot].archetype;
  const archB = CORE_NUMBER_MAP[resB.destiny.baseRoot].archetype;

  return {
    firstName: cleanA,
    secondName: cleanB,
    system,
    firstNumbers: {
      destiny: resA.destiny.number,
      destinyCompound: resA.destiny.compoundTotal,
      soulUrge: resA.soulUrge.number,
      personality: resA.personality.number,
      archetype: archA,
    },
    secondNumbers: {
      destiny: resB.destiny.number,
      destinyCompound: resB.destiny.compoundTotal,
      soulUrge: resB.soulUrge.number,
      personality: resB.personality.number,
      archetype: archB,
    },
    overallScore,
    destinyHarmony,
    soulUrgeHarmony,
    personalityHarmony,
    verdict,
    analysis: `Under ${
      system === 'pythagorean' ? 'Pythagorean (1–9)' : 'Chaldean (1–8)'
    } numerology, ${cleanA} carries Expression ${resA.destiny.number} (${archA}) while ${cleanB} carries Expression ${resB.destiny.number} (${archB}). Together they form a ${verdict.toLowerCase()} (${overallScore}%).`,
    highlights: [
      `Expression / Destiny pairing (${resA.destiny.number} & ${resB.destiny.number}) scores ${destinyHarmony}% for shared goals and direction.`,
      `Soul Urge pairing (${resA.soulUrge.number} & ${resB.soulUrge.number}) scores ${soulUrgeHarmony}% for inner emotional motivation.`,
      `Outer Personality pairing (${resA.personality.number} & ${resB.personality.number}) scores ${personalityHarmony}% for social style and first impressions.`,
    ],
  };
}

// ---------------------------------------------------------------------------
// 21. MULANK CALCULATOR (Birth Day Reduced 1–9)
// ---------------------------------------------------------------------------

export interface MulankCalculatorResult {
  dob: string;
  displayDate: string;
  birthDay: number;
  mulank: number;
  reductionChain: string;
  profile: CoreNumberProfile;
}

export function calculateMulankReport(dob: string): MulankCalculatorResult {
  const parsed = parseBirthDate(dob);
  const res = calculateMulank(parsed);
  const profile = CORE_NUMBER_MAP[res.number];

  return {
    dob: parsed.isoDate,
    displayDate: parsed.displayDate,
    birthDay: parsed.day,
    mulank: res.number,
    reductionChain: res.steps.join(' → '),
    profile,
  };
}

// ---------------------------------------------------------------------------
// 22. DESTINY NUMBER (BHAGYANK / LIFE PATH) CALCULATOR
// ---------------------------------------------------------------------------

export interface DestinyNumberResult {
  dob: string;
  displayDate: string;
  preserveMasterNumbers: boolean;
  destinyNumber: number;
  baseRoot: number;
  isMasterNumber: boolean;
  compoundTotal: number;
  formulaDisplay: string;
  reductionSteps: number[];
  mulankComparison: number;
  coreProfile: CoreNumberProfile;
  masterProfile: MasterNumberProfile | null;
}

export function calculateDestinyNumberReport(
  dob: string,
  preserveMasterNumbers = true
): DestinyNumberResult {
  const parsed = parseBirthDate(dob);
  const lp = calculateLifePathNumber(parsed, preserveMasterNumbers ? 'pythagorean' : 'chaldean');
  const mulank = calculateMulank(parsed).number;

  const digitChars = `${String(parsed.day).padStart(2, '0')}${String(parsed.month).padStart(2, '0')}${parsed.year}`.split('');
  const compoundTotal = digitChars.reduce((acc, ch) => acc + Number(ch), 0);
  const reduced = reduceNumberWithSteps(compoundTotal, preserveMasterNumbers);

  return {
    dob: parsed.isoDate,
    displayDate: parsed.displayDate,
    preserveMasterNumbers,
    destinyNumber: reduced.finalNumber,
    baseRoot: reduced.baseRoot,
    isMasterNumber: reduced.isMasterNumber,
    compoundTotal,
    formulaDisplay: `${digitChars.join(' + ')} = ${compoundTotal}${
      reduced.steps.length > 1 ? ` → ${reduced.steps.slice(1).join(' → ')}` : ''
    }`,
    reductionSteps: reduced.steps,
    mulankComparison: mulank,
    coreProfile: CORE_NUMBER_MAP[lp.baseRoot],
    masterProfile: reduced.isMasterNumber ? MASTER_NUMBER_MAP[reduced.finalNumber] ?? null : null,
  };
}

// ---------------------------------------------------------------------------
// 23. AGE CALCULATOR (Exact Civil Calendar Years, Months, Days & Leap Years)
// ---------------------------------------------------------------------------

export interface AgeCalculatorResult {
  dob: string;
  asOfDate: string;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  remainingWeekDays: number;
  totalMonths: number;
  totalHours: number;
  birthWeekday: string;
  nextBirthdayIso: string;
  nextBirthdayDisplay: string;
  nextBirthdayWeekday: string;
  daysUntilNextBirthday: number;
  isBirthdayToday: boolean;
  bornOnLeapDay: boolean;
}

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysInMonth(y: number, m1Based: number): number {
  return new Date(Date.UTC(y, m1Based, 0)).getUTCDate();
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function calculateExactAge(dobStr: string, asOfStr?: string): AgeCalculatorResult {
  const dob = parseBirthDate(dobStr);
  const todayIso = new Date().toISOString().slice(0, 10);
  const asOf = parseBirthDate(asOfStr?.trim() ? asOfStr.trim() : todayIso);

  const dobUtc = Date.UTC(dob.year, dob.month - 1, dob.day);
  const asOfUtc = Date.UTC(asOf.year, asOf.month - 1, asOf.day);

  if (dobUtc > asOfUtc) {
    throw new Error('Date of birth cannot be later than the target "Calculate Age As Of" date.');
  }

  let years = asOf.year - dob.year;
  let months = asOf.month - dob.month;
  let days = asOf.day - dob.day;

  if (days < 0) {
    months -= 1;
    // Days in the month immediately preceding asOf.month
    const prevMonthYear = asOf.month === 1 ? asOf.year - 1 : asOf.year;
    const prevMonth = asOf.month === 1 ? 12 : asOf.month - 1;
    days += daysInMonth(prevMonthYear, prevMonth);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((asOfUtc - dobUtc) / 86400000);
  const totalWeeks = Math.floor(totalDays / 7);
  const remainingWeekDays = totalDays % 7;
  const totalMonths = years * 12 + months;
  const totalHours = totalDays * 24;

  const bornOnLeapDay = dob.month === 2 && dob.day === 29;
  const birthWeekday = WEEKDAYS[new Date(dobUtc).getUTCDay()];

  // Compute next birthday relative to asOfDate
  const getBirthdayForYear = (yr: number) => {
    const bDay = bornOnLeapDay && !isLeapYear(yr) ? 28 : dob.day;
    return { yr, mo: dob.month, dy: bDay, ms: Date.UTC(yr, dob.month - 1, bDay) };
  };

  let nextBd = getBirthdayForYear(asOf.year);
  const isBirthdayToday = nextBd.ms === asOfUtc;
  if (nextBd.ms <= asOfUtc) {
    nextBd = getBirthdayForYear(asOf.year + 1);
  }
  const daysUntilNextBirthday = isBirthdayToday
    ? 0
    : Math.round((nextBd.ms - asOfUtc) / 86400000);

  const nextBirthdayIso = `${nextBd.yr}-${String(nextBd.mo).padStart(2, '0')}-${String(nextBd.dy).padStart(2, '0')}`;
  const nextBirthdayDisplay = `${String(nextBd.dy).padStart(2, '0')} ${SHORT_MONTHS[nextBd.mo - 1]} ${nextBd.yr}`;
  const nextBirthdayWeekday = WEEKDAYS[new Date(nextBd.ms).getUTCDay()];

  return {
    dob: dob.isoDate,
    asOfDate: asOf.isoDate,
    years,
    months,
    days,
    totalDays,
    totalWeeks,
    remainingWeekDays,
    totalMonths,
    totalHours,
    birthWeekday,
    nextBirthdayIso,
    nextBirthdayDisplay,
    nextBirthdayWeekday,
    daysUntilNextBirthday,
    isBirthdayToday,
    bornOnLeapDay,
  };
}

// ---------------------------------------------------------------------------
// 24. MOBILE NUMBER NUMEROLOGY CALCULATOR (Privacy-First: Masked, Zero Storage)
// ---------------------------------------------------------------------------

export interface MobileNumerologyResult {
  maskedNumber: string;
  digitCount: number;
  compoundTotal: number;
  finalNumber: number;
  baseRoot: number;
  isMasterNumber: boolean;
  reductionSteps: number[];
  dominantDigit: { digit: number; count: number };
  coreProfile: CoreNumberProfile;
  masterProfile: MasterNumberProfile | null;
  communicationTheme: string;
  privacyNotice: string;
  disclaimer: string;
}

const MOBILE_THEMES: Record<number, string> = {
  1: 'Leadership & Initiative — Favors independent professionals, entrepreneurs, and clear executive outreach.',
  2: 'Harmony & Cooperation — Favors counseling, hospitality, partnerships, and diplomatic client conversations.',
  3: 'Expression & Creativity — Favors teaching, media, marketing, writing, and uplifting social networking.',
  4: 'Structure & Reliability — Favors engineering, operations, banking, and methodical project coordination.',
  5: 'Agility & Commerce — Favors sales, travel, trading, consulting, and fast-moving communication.',
  6: 'Care & Aesthetics — Favors family connection, design, wellness, real estate, and warm community building.',
  7: 'Research & Insight — Favors scholarship, technology, spiritual reflection, and analytical problem-solving.',
  8: 'Authority & Enterprise — Favors finance, law, management, and disciplined long-term business growth.',
  9: 'Service & Global Reach — Favors philanthropy, medicine, mentorship, and broad inspiring connections.',
};

export function maskMobileNumber(digitsOnly: string): string {
  if (digitsOnly.length <= 4) return '****';
  const visible = digitsOnly.slice(-4);
  return `${'*'.repeat(digitsOnly.length - 4)}${visible}`;
}

export function calculateMobileNumerology(
  rawMobile: string,
  preserveMasterNumbers = true
): MobileNumerologyResult {
  const digitsOnly = rawMobile.replace(/\D/g, '');
  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    throw new Error('Please enter a valid mobile number with 7 to 15 digits (spaces, dashes, or + allowed).');
  }

  const digits = digitsOnly.split('').map(Number);
  const compoundTotal = sumDigits(digits);
  if (compoundTotal === 0) {
    throw new Error('Mobile number cannot consist solely of zeros.');
  }

  const reduced = reduceNumberWithSteps(compoundTotal, preserveMasterNumbers);
  const baseRoot = reduced.baseRoot || 9;

  // Digit frequency (excluding zero for dominant planetary digit if non-zero exists)
  const freq: Record<number, number> = {};
  for (const d of digits) {
    freq[d] = (freq[d] || 0) + 1;
  }
  let dominantDigit = { digit: digits[0], count: 0 };
  for (const [k, v] of Object.entries(freq)) {
    const num = Number(k);
    if (v > dominantDigit.count) {
      dominantDigit = { digit: num, count: v };
    }
  }

  const coreProfile = CORE_NUMBER_MAP[baseRoot];
  const masterProfile = reduced.isMasterNumber ? MASTER_NUMBER_MAP[reduced.finalNumber] ?? null : null;

  return {
    maskedNumber: maskMobileNumber(digitsOnly),
    digitCount: digitsOnly.length,
    compoundTotal,
    finalNumber: reduced.finalNumber,
    baseRoot,
    isMasterNumber: reduced.isMasterNumber,
    reductionSteps: reduced.steps,
    dominantDigit,
    coreProfile,
    masterProfile,
    communicationTheme: MOBILE_THEMES[baseRoot] || MOBILE_THEMES[1],
    privacyNotice:
      'Privacy Protected: Your mobile number is computed locally in your browser, masked on screen, and never stored, logged, or sent to any server.',
    disclaimer:
      'Traditional Pythagorean & Vedic numerology perspective for personal reflection only. A mobile number does not guarantee financial, personal, or luck outcomes.',
  };
}
