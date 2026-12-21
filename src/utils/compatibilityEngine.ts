import { ZodiacSignSlug } from '../types';
import {
  PersonFormInput,
  PersonCalculatedProfile,
  CompatibilityResult,
  CompatibilityDimensionScore,
  FormValidationErrors,
  ZodiacExtendedMeta,
  ZodiacElement,
  ZodiacModality
} from '../types/compatibilityTypes';

export const LOVE_COMPATIBILITY_ASSETS = {
  heroCoupleIllustration: 'https://i.ibb.co/TBvJZRGT/01-love-compatibility-hq.png',
  spinWheelThumb: 'https://i.ibb.co/LDxRhnBy/02-zodiac-wheel-hq.png',
  guessZodiacThumb: 'https://i.ibb.co/1tLZ7R36/04-guess-zodiac-hq.png',
  dailyLuckyCardThumb: 'https://i.ibb.co/wFLbsJRp/05-lucky-card-hq.png',
  perfectMatchThumb: 'https://i.ibb.co/XZSVQDG3/03-perfect-match-hq.png',
  treasureHuntThumb: 'https://i.ibb.co/S7vQkdgP/06-treasure-hunt-hq.png',
  background: 'https://i.ibb.co/b5mMQCwM/07-background-hq.png',
  loveEnergyIcon: 'https://i.ibb.co/hxFGvcWs/13-love-energy-icon.png',
  communicationIcon: 'https://i.ibb.co/s93zByHd/14-communication-icon.png',
  emotionalBondIcon: 'https://i.ibb.co/fV37182g/15-emotional-bond-icon.png'
};

export const ZODIAC_EXTENDED_CATALOG: Record<ZodiacSignSlug, ZodiacExtendedMeta> = {
  aries: {
    slug: 'aries',
    name: 'Aries',
    glyph: '♈',
    element: 'Fire',
    modality: 'Cardinal',
    startMonth: 3,
    startDay: 21,
    endMonth: 4,
    endDay: 19
  },
  taurus: {
    slug: 'taurus',
    name: 'Taurus',
    glyph: '♉',
    element: 'Earth',
    modality: 'Fixed',
    startMonth: 4,
    startDay: 20,
    endMonth: 5,
    endDay: 20
  },
  gemini: {
    slug: 'gemini',
    name: 'Gemini',
    glyph: '♊',
    element: 'Air',
    modality: 'Mutable',
    startMonth: 5,
    startDay: 21,
    endMonth: 6,
    endDay: 20
  },
  cancer: {
    slug: 'cancer',
    name: 'Cancer',
    glyph: '♋',
    element: 'Water',
    modality: 'Cardinal',
    startMonth: 6,
    startDay: 21,
    endMonth: 7,
    endDay: 22
  },
  leo: {
    slug: 'leo',
    name: 'Leo',
    glyph: '♌',
    element: 'Fire',
    modality: 'Fixed',
    startMonth: 7,
    startDay: 23,
    endMonth: 8,
    endDay: 22
  },
  virgo: {
    slug: 'virgo',
    name: 'Virgo',
    glyph: '♍',
    element: 'Earth',
    modality: 'Mutable',
    startMonth: 8,
    startDay: 23,
    endMonth: 9,
    endDay: 22
  },
  libra: {
    slug: 'libra',
    name: 'Libra',
    glyph: '♎',
    element: 'Air',
    modality: 'Cardinal',
    startMonth: 9,
    startDay: 23,
    endMonth: 10,
    endDay: 22
  },
  scorpio: {
    slug: 'scorpio',
    name: 'Scorpio',
    glyph: '♏',
    element: 'Water',
    modality: 'Fixed',
    startMonth: 10,
    startDay: 23,
    endMonth: 11,
    endDay: 21
  },
  sagittarius: {
    slug: 'sagittarius',
    name: 'Sagittarius',
    glyph: '♐',
    element: 'Fire',
    modality: 'Mutable',
    startMonth: 11,
    startDay: 22,
    endMonth: 12,
    endDay: 21
  },
  capricorn: {
    slug: 'capricorn',
    name: 'Capricorn',
    glyph: '♑',
    element: 'Earth',
    modality: 'Cardinal',
    startMonth: 12,
    startDay: 22,
    endMonth: 1,
    endDay: 19
  },
  aquarius: {
    slug: 'aquarius',
    name: 'Aquarius',
    glyph: '♒',
    element: 'Air',
    modality: 'Fixed',
    startMonth: 1,
    startDay: 20,
    endMonth: 2,
    endDay: 18
  },
  pisces: {
    slug: 'pisces',
    name: 'Pisces',
    glyph: '♓',
    element: 'Water',
    modality: 'Mutable',
    startMonth: 2,
    startDay: 19,
    endMonth: 3,
    endDay: 20
  }
};

export const ALL_ZODIAC_SLUGS: ZodiacSignSlug[] = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces'
];

/**
 * Parses date string in either YYYY-MM-DD or DD/MM/YYYY format without timezone shifts.
 */
export function parseDateParts(dateStr: string): { year: number; month: number; day: number } | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();

  // Format YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  const isoMatch = trimmed.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10);
    const day = parseInt(isoMatch[3], 10);
    if (isValidDateValues(year, month, day)) {
      return { year, month, day };
    }
  }

  // Format DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    const year = parseInt(dmyMatch[3], 10);
    if (isValidDateValues(year, month, day)) {
      return { year, month, day };
    }
  }

  return null;
}

function isValidDateValues(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const daysInMonths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonths[month - 1];
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Derives Western Sun sign from month and day (1-based).
 * Handles boundary conditions cleanly.
 */
export function deriveSunSignFromDate(month: number, day: number): ZodiacSignSlug {
  if (month === 3) return day >= 21 ? 'aries' : 'pisces';
  if (month === 4) return day >= 20 ? 'taurus' : 'aries';
  if (month === 5) return day >= 21 ? 'gemini' : 'taurus';
  if (month === 6) return day >= 21 ? 'cancer' : 'gemini';
  if (month === 7) return day >= 23 ? 'leo' : 'cancer';
  if (month === 8) return day >= 23 ? 'virgo' : 'leo';
  if (month === 9) return day >= 23 ? 'libra' : 'virgo';
  if (month === 10) return day >= 23 ? 'scorpio' : 'libra';
  if (month === 11) return day >= 22 ? 'sagittarius' : 'scorpio';
  if (month === 12) return day >= 22 ? 'capricorn' : 'sagittarius';
  if (month === 1) return day >= 20 ? 'aquarius' : 'capricorn';
  if (month === 2) return day >= 19 ? 'pisces' : 'aquarius';
  return 'aries';
}

/**
 * Normalizes input name.
 */
export function normalizeName(name: string): string {
  if (!name) return '';
  return name.trim().replace(/\s+/g, ' ');
}

/**
 * Pythagorean numerology table:
 * 1: A, J, S
 * 2: B, K, T
 * 3: C, L, U
 * 4: D, M, V
 * 5: E, N, W
 * 6: F, O, X
 * 7: G, P, Y
 * 8: H, Q, Z
 * 9: I, R
 */
export function calculateNameNumber(name: string): number {
  const clean = name.toUpperCase().replace(/[^A-Z]/g, '');
  if (!clean) return 1;

  const letterMap: Record<string, number> = {
    A: 1, J: 1, S: 1,
    B: 2, K: 2, T: 2,
    C: 3, L: 3, U: 3,
    D: 4, M: 4, V: 4,
    E: 5, N: 5, W: 5,
    F: 6, O: 6, X: 6,
    G: 7, P: 7, Y: 7,
    H: 8, Q: 8, Z: 8,
    I: 9, R: 9
  };

  let sum = 0;
  for (let i = 0; i < clean.length; i++) {
    sum += letterMap[clean[i]] || 0;
  }

  // Reduce to single digit 1-9
  return reduceToSingleDigit(sum);
}

/**
 * Calculates Life Path Number from Year, Month, Day.
 */
export function calculateLifePathNumber(year: number, month: number, day: number): number {
  const sum = sumDigits(year) + sumDigits(month) + sumDigits(day);
  return reduceToSingleDigit(sum);
}

function sumDigits(num: number): number {
  return num
    .toString()
    .split('')
    .reduce((acc, digit) => acc + parseInt(digit, 10), 0);
}

function reduceToSingleDigit(num: number): number {
  let val = num;
  while (val > 9) {
    val = sumDigits(val);
  }
  return val === 0 ? 9 : val;
}

/**
 * Parses optional time of birth into minutes from midnight (0..1439).
 */
export function parseTimeOfBirth(timeStr?: string): number | null {
  if (!timeStr || !timeStr.trim()) return null;
  const trimmed = timeStr.trim().toUpperCase();

  // 12-hour format with AM/PM (e.g., "06:30 PM", "2:15 AM")
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const modifier = match12[3];

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  // 24-hour format (e.g., "14:30")
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return hours * 60 + minutes;
    }
  }

  return null;
}

/**
 * Calculates Zodiac Element Harmony (65..95).
 */
export function calculateElementHarmony(el1: ZodiacElement, el2: ZodiacElement): number {
  if (el1 === el2) return 92; // Same element: natural resonance

  const pairKey = [el1, el2].sort().join('+');
  const matrix: Record<string, number> = {
    'Air+Fire': 90,     // Air fans Fire, Fire warms Air
    'Earth+Water': 89,   // Water nourishes Earth, Earth grounds Water
    'Air+Water': 76,    // Intellectual thought meets emotional depth
    'Earth+Fire': 72,   // Pragmatic structure meets spontaneous passion
    'Air+Earth': 74,    // Ideation meets practical realism
    'Fire+Water': 70    // Passionate warmth meets emotional sea
  };

  return matrix[pairKey] || 75;
}

/**
 * Calculates Zodiac Modality Harmony (72..90).
 */
export function calculateModalityHarmony(mod1: ZodiacModality, mod2: ZodiacModality): number {
  if (mod1 === mod2) {
    if (mod1 === 'Mutable') return 84;
    if (mod1 === 'Cardinal') return 76;
    return 74; // Fixed + Fixed can be stubborn but loyal
  }

  const pairKey = [mod1, mod2].sort().join('+');
  const matrix: Record<string, number> = {
    'Cardinal+Mutable': 88, // Leadership meets adaptability
    'Fixed+Mutable': 82,    // Persistence meets flexibility
    'Cardinal+Fixed': 78    // Initiator meets steady builder
  };

  return matrix[pairKey] || 80;
}

/**
 * Calculates Life Path Harmony (65..95).
 */
export function calculateLifePathHarmony(lp1: number, lp2: number): number {
  if (lp1 === lp2) return 90;

  // Well-established numerology harmonic groups
  const diff = Math.abs(lp1 - lp2);
  const sum = (lp1 + lp2) % 9;

  // Harmonious triplicity groups:
  // (1, 5, 7) visionary explorers
  // (2, 4, 8) pragmatic builders & supporters
  // (3, 6, 9) creative nurturers & humanitarians
  const group1 = [1, 5, 7];
  const group2 = [2, 4, 8];
  const group3 = [3, 6, 9];

  const inSameGroup =
    (group1.includes(lp1) && group1.includes(lp2)) ||
    (group2.includes(lp1) && group2.includes(lp2)) ||
    (group3.includes(lp1) && group3.includes(lp2));

  if (inSameGroup) return 88;
  if (diff === 2 || diff === 4) return 82;
  if (sum === 0 || sum === 3 || sum === 6) return 85;

  return 75;
}

/**
 * Calculates Name Harmony (68..92).
 */
export function calculateNameHarmony(name1: string, name2: string, num1: number, num2: number): number {
  let score = 76;

  if (num1 === num2) score += 10;
  else if ((num1 + num2) % 2 === 0) score += 6;
  else score += 4;

  // Shared letter sound rhythm
  const set1 = new Set(name1.toUpperCase().replace(/[^A-Z]/g, ''));
  const set2 = new Set(name2.toUpperCase().replace(/[^A-Z]/g, ''));
  let shared = 0;
  set1.forEach((char) => {
    if (set2.has(char)) shared++;
  });

  score += Math.min(shared * 2, 8);
  return Math.min(Math.max(score, 65), 95);
}

/**
 * Calculates Birth-Time Rhythm (68..96) when both times are provided.
 */
export function calculateBirthTimeRhythm(time1Minutes: number, time2Minutes: number): number {
  // Difference in circular 12-hour dial (720 minutes)
  const diffMinutes = Math.abs(time1Minutes - time2Minutes) % 720;
  const harmonicDistance = Math.min(diffMinutes, 720 - diffMinutes);

  // Trine (4 hours = 240 mins) or Sextile (2 hours = 120 mins) or Conjunction (0 mins)
  const distFromTrine = Math.abs(harmonicDistance - 240);
  const distFromSextile = Math.abs(harmonicDistance - 120);
  const distFromConj = harmonicDistance;

  const minHarmonicDiff = Math.min(distFromTrine, distFromSextile, distFromConj);
  const rhythmScore = 95 - Math.round(minHarmonicDiff / 10);

  return Math.min(Math.max(rhythmScore, 68), 96);
}

/**
 * Validates inputs for Person 1 and Person 2.
 */
export function validateCompatibilityInputs(
  p1: PersonFormInput,
  p2: PersonFormInput
): { isValid: boolean; errors: FormValidationErrors } {
  const errors: FormValidationErrors = {};

  const name1 = normalizeName(p1.fullName);
  if (!name1) {
    errors.person1Name = 'Please enter Full Name for Person 1.';
  } else if (name1.length < 2) {
    errors.person1Name = 'Name must be at least 2 characters.';
  }

  const name2 = normalizeName(p2.fullName);
  if (!name2) {
    errors.person2Name = 'Please enter Full Name for Person 2.';
  } else if (name2.length < 2) {
    errors.person2Name = 'Name must be at least 2 characters.';
  }

  const dob1 = parseDateParts(p1.dateOfBirth);
  if (!dob1) {
    errors.person1Dob = 'Please enter a valid Date of Birth for Person 1.';
  } else {
    const d1 = new Date(dob1.year, dob1.month - 1, dob1.day);
    const now = new Date();
    if (d1 > now) {
      errors.person1Dob = 'Date of Birth cannot be in the future.';
    }
  }

  const dob2 = parseDateParts(p2.dateOfBirth);
  if (!dob2) {
    errors.person2Dob = 'Please enter a valid Date of Birth for Person 2.';
  } else {
    const d2 = new Date(dob2.year, dob2.month - 1, dob2.day);
    const now = new Date();
    if (d2 > now) {
      errors.person2Dob = 'Date of Birth cannot be in the future.';
    }
  }

  const isValid = Object.keys(errors).length === 0;
  return { isValid, errors };
}

/**
 * Deterministic Compatibility Calculation Engine.
 * Pure function: identical inputs always yield identical outputs.
 * No Math.random() is used.
 */
export function calculateLoveCompatibility(
  person1Input: PersonFormInput,
  person2Input: PersonFormInput,
  options?: {
    useDerivedSignForP1?: boolean;
    useDerivedSignForP2?: boolean;
  }
): CompatibilityResult {
  const name1 = normalizeName(person1Input.fullName);
  const name2 = normalizeName(person2Input.fullName);

  const dobParts1 = parseDateParts(person1Input.dateOfBirth) || { year: 1995, month: 4, day: 15 };
  const dobParts2 = parseDateParts(person2Input.dateOfBirth) || { year: 1996, month: 8, day: 22 };

  const derivedSign1 = deriveSunSignFromDate(dobParts1.month, dobParts1.day);
  const derivedSign2 = deriveSunSignFromDate(dobParts2.month, dobParts2.day);

  // Respect user's selected sign or fallback to derived
  const selectedSign1 = (person1Input.zodiacSign as ZodiacSignSlug) || derivedSign1;
  const selectedSign2 = (person2Input.zodiacSign as ZodiacSignSlug) || derivedSign2;

  const finalSign1 = options?.useDerivedSignForP1 ? derivedSign1 : selectedSign1;
  const finalSign2 = options?.useDerivedSignForP2 ? derivedSign2 : selectedSign2;

  const meta1 = ZODIAC_EXTENDED_CATALOG[finalSign1];
  const meta2 = ZODIAC_EXTENDED_CATALOG[finalSign2];

  const lifePath1 = calculateLifePathNumber(dobParts1.year, dobParts1.month, dobParts1.day);
  const lifePath2 = calculateLifePathNumber(dobParts2.year, dobParts2.month, dobParts2.day);

  const nameNum1 = calculateNameNumber(name1);
  const nameNum2 = calculateNameNumber(name2);

  const timeMinutes1 = parseTimeOfBirth(person1Input.timeOfBirth);
  const timeMinutes2 = parseTimeOfBirth(person2Input.timeOfBirth);
  const hasBothTimes = timeMinutes1 !== null && timeMinutes2 !== null;

  // Core component scores
  const elementScore = calculateElementHarmony(meta1.element, meta2.element);
  const modalityScore = calculateModalityHarmony(meta1.modality, meta2.modality);
  const zodiacHarmony = Math.round(elementScore * 0.65 + modalityScore * 0.35);

  const birthDateHarmony = calculateLifePathHarmony(lifePath1, lifePath2);
  const nameHarmony = calculateNameHarmony(name1, name2, nameNum1, nameNum2);

  let birthTimeScore: number | undefined = undefined;
  if (hasBothTimes) {
    birthTimeScore = calculateBirthTimeRhythm(timeMinutes1, timeMinutes2);
  }

  // Weightings
  let overallScoreRaw: number;
  let weightsUsed: { zodiac: number; birthDate: number; name: number; birthTime?: number };

  if (hasBothTimes && birthTimeScore !== undefined) {
    weightsUsed = { zodiac: 45, birthDate: 25, name: 20, birthTime: 10 };
    overallScoreRaw =
      zodiacHarmony * 0.45 +
      birthDateHarmony * 0.25 +
      nameHarmony * 0.20 +
      birthTimeScore * 0.10;
  } else {
    // Re-normalize weights to 100%
    weightsUsed = { zodiac: 50, birthDate: 28, name: 22 };
    overallScoreRaw =
      zodiacHarmony * 0.50 +
      birthDateHarmony * 0.28 +
      nameHarmony * 0.22;
  }

  let overallScore = Math.round(overallScoreRaw);
  overallScore = Math.min(Math.max(overallScore, 62), 97);

  // Derive the 3 distinct insight category scores
  // Love Energy emphasizes element harmony (50%), birth-date harmony (30%), name harmony (20%)
  let loveEnergyScore = Math.round(
    elementScore * 0.50 + birthDateHarmony * 0.30 + nameHarmony * 0.20
  );

  // Communication emphasizes modality harmony (45%), name harmony (35%), time rhythm if available (20%)
  let communicationScore: number;
  if (birthTimeScore !== undefined) {
    communicationScore = Math.round(
      modalityScore * 0.45 + nameHarmony * 0.35 + birthTimeScore * 0.20
    );
  } else {
    communicationScore = Math.round(
      modalityScore * 0.55 + nameHarmony * 0.45
    );
  }

  // Emotional Bond emphasizes water/earth affinity and life path resonance
  const emotionalElementBonus =
    meta1.element === 'Water' || meta2.element === 'Water' ? 4 : 0;
  let emotionalBondScore = Math.round(
    elementScore * 0.40 + birthDateHarmony * 0.40 + nameHarmony * 0.20 + emotionalElementBonus
  );

  // Bound scores to 0-100
  loveEnergyScore = Math.min(Math.max(loveEnergyScore, 60), 98);
  communicationScore = Math.min(Math.max(communicationScore, 60), 98);
  emotionalBondScore = Math.min(Math.max(emotionalBondScore, 60), 98);

  // Ensure deterministic tie-breaking: overallScore and the 3 category scores must NOT all be identical
  const scoresSet = new Set([overallScore, loveEnergyScore, communicationScore, emotionalBondScore]);
  if (scoresSet.size === 1) {
    // Deterministic offset based on name letters sum
    const seed = (name1.length + name2.length + dobParts1.day + dobParts2.day) % 4;
    loveEnergyScore = Math.min(loveEnergyScore + 3, 98);
    communicationScore = Math.max(communicationScore - (seed + 1), 60);
    emotionalBondScore = Math.min(emotionalBondScore + 2, 98);
  } else if (scoresSet.size < 3) {
    // Minor deterministic tweak if too many match
    if (loveEnergyScore === overallScore) {
      loveEnergyScore = Math.min(overallScore + 2, 98);
    }
    if (communicationScore === overallScore) {
      communicationScore = Math.max(overallScore - 3, 60);
    }
  }

  // Generate personalized copy
  const headline = getHeadlineForScore(overallScore, meta1, meta2);
  const summary = getSummaryForCouple(name1, name2, meta1, meta2, overallScore, birthDateHarmony);

  const loveEnergyExplanation = getLoveEnergyExplanation(
    meta1,
    meta2,
    loveEnergyScore,
    name1,
    name2
  );
  const communicationExplanation = getCommunicationExplanation(
    meta1,
    meta2,
    communicationScore,
    name1,
    name2
  );
  const emotionalBondExplanation = getEmotionalBondExplanation(
    meta1,
    meta2,
    emotionalBondScore,
    name1,
    name2
  );

  const person1Calculated: PersonCalculatedProfile = {
    name: name1,
    dob: person1Input.dateOfBirth,
    time: person1Input.timeOfBirth,
    sign: finalSign1,
    signName: meta1.name,
    glyph: meta1.glyph,
    element: meta1.element,
    modality: meta1.modality,
    lifePathNumber: lifePath1,
    nameNumber: nameNum1,
    timeMinutes: timeMinutes1 !== null ? timeMinutes1 : undefined
  };

  const person2Calculated: PersonCalculatedProfile = {
    name: name2,
    dob: person2Input.dateOfBirth,
    time: person2Input.timeOfBirth,
    sign: finalSign2,
    signName: meta2.name,
    glyph: meta2.glyph,
    element: meta2.element,
    modality: meta2.modality,
    lifePathNumber: lifePath2,
    nameNumber: nameNum2,
    timeMinutes: timeMinutes2 !== null ? timeMinutes2 : undefined
  };

  return {
    overallScore,
    headline,
    summary,
    person1: person1Calculated,
    person2: person2Calculated,
    breakdown: {
      loveEnergy: {
        key: 'loveEnergy',
        title: 'Love Energy',
        score: loveEnergyScore,
        explanation: loveEnergyExplanation,
        iconUrl: LOVE_COMPATIBILITY_ASSETS.loveEnergyIcon
      },
      communication: {
        key: 'communication',
        title: 'Communication',
        score: communicationScore,
        explanation: communicationExplanation,
        iconUrl: LOVE_COMPATIBILITY_ASSETS.communicationIcon
      },
      emotionalBond: {
        key: 'emotionalBond',
        title: 'Emotional Bond',
        score: emotionalBondScore,
        explanation: emotionalBondExplanation,
        iconUrl: LOVE_COMPATIBILITY_ASSETS.emotionalBondIcon
      }
    },
    weightsUsed,
    calculatedAt: new Date().toISOString()
  };
}

function getHeadlineForScore(score: number, meta1: ZodiacExtendedMeta, meta2: ZodiacExtendedMeta): string {
  if (score >= 90) {
    return `${meta1.name} & ${meta2.name}: Exceptional Celestial Synergy`;
  }
  if (score >= 82) {
    return `${meta1.name} & ${meta2.name}: Harmonious Cosmic Alignment`;
  }
  if (score >= 74) {
    return `${meta1.name} & ${meta2.name}: Dynamic Balance & Magnetic Potential`;
  }
  return `${meta1.name} & ${meta2.name}: Intriguing Chemistry with Room to Grow`;
}

function getSummaryForCouple(
  name1: string,
  name2: string,
  meta1: ZodiacExtendedMeta,
  meta2: ZodiacExtendedMeta,
  score: number,
  lifePathHarmony: number
): string {
  const sameElement = meta1.element === meta2.element;
  const elementsPair = `${meta1.element} & ${meta2.element}`;

  if (score >= 85) {
    return `${name1} (${meta1.name}) and ${name2} (${meta2.name}) share a vibrant connection rooted in complementary ${elementsPair} dynamics. Your birth rhythms indicate a natural ease in inspiring one another, creating an atmosphere of shared joy, warm mutual respect, and inspiring conversation.`;
  }
  if (score >= 75) {
    return `${name1} (${meta1.name}) and ${name2} (${meta2.name}) blend ${sameElement ? `kindred ${meta1.element}` : `creative ${elementsPair}`} qualities. While your instinctive approaches bring fresh viewpoints to the table, your shared numbers highlight an enduring curiosity and genuine magnetic rapport.`;
  }
  return `${name1} (${meta1.name}) and ${name2} (${meta2.name}) present a uniquely multifaceted match. Where ${meta1.name}'s ${meta1.element} perspective meets ${meta2.name}'s ${meta2.element} expression, intentional listening turns natural contrasts into your strongest shared assets.`;
}

function getLoveEnergyExplanation(
  meta1: ZodiacExtendedMeta,
  meta2: ZodiacExtendedMeta,
  score: number,
  name1: string,
  name2: string
): string {
  if (meta1.element === meta2.element) {
    return `Both being ${meta1.element} signs, ${name1} and ${name2} ignite each other's passion with effortless warmth and mutual understanding.`;
  }
  if (
    (meta1.element === 'Fire' && meta2.element === 'Air') ||
    (meta1.element === 'Air' && meta2.element === 'Fire')
  ) {
    return `Fire and Air create a vibrant dance of enthusiasm and visionary excitement, keeping your romantic spark continually refreshed.`;
  }
  if (
    (meta1.element === 'Earth' && meta2.element === 'Water') ||
    (meta1.element === 'Water' && meta2.element === 'Earth')
  ) {
    return `Earth and Water deeply nourish one another, blending tangible stability with heartfelt warmth and tender care.`;
  }
  return `Your distinct elements bring a captivating spark of contrast, inviting each of you to discover fresh dimensions in romance.`;
}

function getCommunicationExplanation(
  meta1: ZodiacExtendedMeta,
  meta2: ZodiacExtendedMeta,
  score: number,
  name1: string,
  name2: string
): string {
  if (meta1.modality === meta2.modality) {
    return `Sharing ${meta1.modality} modalities, you think on similar wavelengths. Honest clarity helps navigate moments when both hold firm views.`;
  }
  return `With ${meta1.name}'s ${meta1.modality} rhythm meeting ${meta2.name}'s ${meta2.modality} pace, conversations flow with an engaging mix of direction and adaptability.`;
}

function getEmotionalBondExplanation(
  meta1: ZodiacExtendedMeta,
  meta2: ZodiacExtendedMeta,
  score: number,
  name1: string,
  name2: string
): string {
  if (score >= 85) {
    return `A tender and trusting emotional frequency binds your hearts, allowing vulnerability to feel safe, valued, and uplifting.`;
  }
  if (score >= 75) {
    return `A solid emotional groundwork exists between you. Taking time for quiet, meaningful check-ins continually deepens your intimacy.`;
  }
  return `Your emotional styles offer valuable learning: patience and gentle empathy help translate different feelings into deep, lasting trust.`;
}
