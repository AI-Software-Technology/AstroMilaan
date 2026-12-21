/**
 * ASTRO MILAAN — Core Numerology Calculation Engine
 *
 * Orchestrates birth-date calculations (Mulank / Birth Number, Bhagyank / Life Path Number,
 * Sun Number, Karmic Debt detection) and delegates name calculations cleanly to either:
 *  - `pythagorean.ts` (Western 1–9 letter cycle, Master Numbers 11/22/33 preserved)
 *  - `chaldean.ts` (Babylonian 1–8 vibration table, compound totals + single-digit root)
 *
 * Pure, deterministic, stateless — zero personal data storage, zero API latency.
 */

import {
  MASTER_NUMBERS_SET,
  NameNumberCalculation,
  PythagoreanNameResult,
  calculatePythagoreanNameNumbers,
  normalizeNameWords,
  reduceNumberWithSteps,
  sumDigits,
} from './pythagorean';
import {
  ChaldeanCompoundMeaning,
  ChaldeanNameNumberCalculation,
  ChaldeanNameResult,
  calculateChaldeanNameNumbers,
} from './chaldean';

export type NumerologySystemId = 'pythagorean' | 'chaldean';

export interface ParsedBirthDate {
  isoDate: string; // YYYY-MM-DD
  displayDate: string; // DD-MM-YYYY
  day: number;
  month: number;
  year: number;
}

export interface MulankResult {
  number: number; // Always 1..9
  birthDay: number; // Original day 1..31
  steps: string[];
  conventionNote: string;
  isMasterBirthDay: boolean; // true if born on 11th or 22nd (noted transparently without altering 1-9 Mulank)
}

export interface LifePathResult {
  number: number; // 1..9, or 11/22/33 in Pythagorean
  baseRoot: number; // 1..9
  isMasterNumber: boolean;
  compoundTotal: number;
  dayReduced: number;
  monthReduced: number;
  yearReduced: number;
  steps: string[];
  conventionNote: string;
}

export interface SunNumberResult {
  number: number; // 1..9
  dayMonthSum: number;
  steps: string[];
  conventionNote: string;
}

export interface MasterNumberFinding {
  number: 11 | 22 | 33;
  baseRoot: number;
  sources: string[];
}

export interface KarmicDebtFinding {
  compound: 13 | 14 | 16 | 19;
  reducedTo: number;
  sources: string[];
}

export interface NumerologyProfileReport {
  system: NumerologySystemId;
  systemLabel: string;
  fullName: string;
  normalizedName: string;
  birthDate: ParsedBirthDate;
  birthDateNumbers: {
    mulank: MulankResult;
    lifePath: LifePathResult;
    sunNumber: SunNumberResult;
  };
  nameNumbers: {
    destiny: NameNumberCalculation | ChaldeanNameNumberCalculation;
    soulUrge: NameNumberCalculation | ChaldeanNameNumberCalculation;
    personality: NameNumberCalculation | ChaldeanNameNumberCalculation;
    yRuleExplanation: string;
    destinyCompoundInterpretation: ChaldeanCompoundMeaning | null;
  };
  masterNumbers: MasterNumberFinding[];
  karmicDebtNumbers: KarmicDebtFinding[];
  rawNameAnalysis: PythagoreanNameResult | ChaldeanNameResult;
  systemConventionSummary: string;
}

export interface NumerologyValidationResult {
  valid: boolean;
  errors: {
    fullName?: string;
    dateOfBirth?: string;
  };
  parsedBirthDate?: ParsedBirthDate;
}

const ISO_DOB_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DOB_RE = /^(\d{2})-(\d{2})-(\d{4})$/;
const KARMIC_DEBT_COMPOUNDS = new Set<number>([13, 14, 16, 19]);

/**
 * Strictly validates a civil date string in YYYY-MM-DD (or DD-MM-YYYY) format
 * and guards against calendar rollover such as 1998-02-30.
 */
export function parseBirthDateStrict(rawDob: string): ParsedBirthDate | null {
  if (typeof rawDob !== 'string') return null;
  const trimmed = rawDob.trim();

  let year: number;
  let month: number;
  let day: number;

  const isoMatch = ISO_DOB_RE.exec(trimmed);
  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    const dmyMatch = DMY_DOB_RE.exec(trimmed);
    if (!dmyMatch) return null;
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  }

  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;

  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }

  const yyyy = String(year).padStart(4, '0');
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    isoDate: `${yyyy}-${mm}-${dd}`,
    displayDate: `${dd}-${mm}-${yyyy}`,
    day,
    month,
    year,
  };
}

export function validateNumerologyInputs(
  fullName: string,
  dateOfBirth: string
): NumerologyValidationResult {
  const errors: NumerologyValidationResult['errors'] = {};
  const trimmedName = (fullName || '').trim();
  const words = normalizeNameWords(trimmedName);

  if (!trimmedName) {
    errors.fullName = 'Please enter your full name to calculate name-based numerology numbers.';
  } else if (words.length === 0) {
    errors.fullName = 'Please enter a valid name containing English alphabet letters (A–Z).';
  }

  const parsedBirthDate = parseBirthDateStrict(dateOfBirth);
  if (!dateOfBirth || !dateOfBirth.trim()) {
    errors.dateOfBirth = 'Please select your date of birth.';
  } else if (!parsedBirthDate) {
    errors.dateOfBirth = 'Please enter a valid calendar date of birth (between 1900 and 2100).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    parsedBirthDate: parsedBirthDate ?? undefined,
  };
}

/**
 * Calculates Vedic Mulank / Birth Number from the day of birth ONLY,
 * strictly reduced to a single digit from 1 to 9.
 * Example: 15-12-1998 -> Day 15 -> 1 + 5 = 6 -> Mulank = 6.
 */
export function calculateMulank(parsedDob: ParsedBirthDate): MulankResult {
  const { day, displayDate } = parsedDob;
  const reduction = reduceNumberWithSteps(day, { preserveMasterNumbers: false });
  const isMasterBirthDay = day === 11 || day === 22;

  const steps: string[] = [
    `Original Date of Birth: ${displayDate} (Birth Day = ${day})`,
  ];
  if (day <= 9) {
    steps.push(`Birth day ${day} is already a single digit (1–9).`);
  } else {
    steps.push(...reduction.steps);
  }
  steps.push(`Mulank (Birth Number) = ${reduction.finalValue}`);

  return {
    number: reduction.finalValue,
    birthDay: day,
    steps,
    isMasterBirthDay,
    conventionNote: isMasterBirthDay
      ? `Traditional Vedic Mulank reduces the day of birth strictly to 1–9 (${day} → ${reduction.finalValue}), while acknowledging that day ${day} carries Master-number resonance in Western traditions.`
      : 'Calculated solely from the day component of your birth date and reduced to a single digit from 1 to 9.',
  };
}

/**
 * Calculates Bhagyank / Life Path Number using consistent component reduction
 * (Day + Month + Year reduced individually, then summed and reduced).
 *
 * Example: 15-12-1998
 *   Day:   1 + 5 = 6
 *   Month: 1 + 2 = 3
 *   Year:  1 + 9 + 9 + 8 = 27 -> 2 + 7 = 9
 *   Final: 6 + 3 + 9 = 18 -> 1 + 8 = 9  (Life Path Number = 9)
 *
 * Convention:
 *  - Pythagorean: preserves Master Numbers 11, 22, and 33.
 *  - Chaldean: displays the unreduced compound sum (e.g., 18, 22, 11) and reduces to 1–9
 *    for Bhagyank planetary alignment without forcing Western Master Number rules.
 */
export function calculateLifePathNumber(
  parsedDob: ParsedBirthDate,
  system: NumerologySystemId
): LifePathResult {
  const preserveMaster = system === 'pythagorean';
  const { day, month, year, displayDate } = parsedDob;

  const dayRed = reduceNumberWithSteps(day, { preserveMasterNumbers: preserveMaster });
  const monthRed = reduceNumberWithSteps(month, { preserveMasterNumbers: preserveMaster });
  const yearDigitSum = sumDigits(year);
  const yearRed = reduceNumberWithSteps(yearDigitSum.sum, { preserveMasterNumbers: preserveMaster });

  const combinedSum = dayRed.finalValue + monthRed.finalValue + yearRed.finalValue;
  const finalRed = reduceNumberWithSteps(combinedSum, { preserveMasterNumbers: preserveMaster });

  const steps: string[] = [
    `Date of Birth: ${displayDate}`,
    day > 9
      ? `Day (${day}): ${dayRed.steps.join(' → ')} → ${dayRed.finalValue}`
      : `Day (${day}): ${dayRed.finalValue}`,
    month > 9
      ? `Month (${month}): ${monthRed.steps.join(' → ')} → ${monthRed.finalValue}`
      : `Month (${month}): ${monthRed.finalValue}`,
    `Year (${year}): ${yearDigitSum.digits.join(' + ')} = ${yearDigitSum.sum}${
      yearRed.steps.length > 0 ? ` → ${yearRed.steps.join(' → ')}` : ''
    } → ${yearRed.finalValue}`,
    `Combined Total: ${dayRed.finalValue} + ${monthRed.finalValue} + ${yearRed.finalValue} = ${combinedSum}`,
    ...finalRed.steps,
    finalRed.isMasterNumber
      ? `Bhagyank / Life Path Number = Master Number ${finalRed.finalValue} (root ${finalRed.baseRoot})`
      : `Bhagyank / Life Path Number = ${finalRed.finalValue}${
          !preserveMaster && combinedSum >= 10 ? ` (from compound ${combinedSum})` : ''
        }`,
  ];

  const conventionNote = preserveMaster
    ? 'Component-reduction Life Path method under Pythagorean convention: Day, Month, and Year are reduced separately, then combined, preserving Master Numbers 11, 22, and 33.'
    : 'Component-reduction Bhagyank method under Chaldean convention: Day, Month, and Year are reduced separately, summed to the compound total, and resolved to the single-digit planetary root (1–9).';

  return {
    number: finalRed.finalValue,
    baseRoot: finalRed.baseRoot,
    isMasterNumber: finalRed.isMasterNumber,
    compoundTotal: combinedSum,
    dayReduced: dayRed.finalValue,
    monthReduced: monthRed.finalValue,
    yearReduced: yearRed.finalValue,
    steps,
    conventionNote,
  };
}

/**
 * Calculates the Sun Number (Birth Day + Birth Month reduced to a single digit 1–9).
 */
export function calculateSunNumber(parsedDob: ParsedBirthDate): SunNumberResult {
  const dayRed = reduceNumberWithSteps(parsedDob.day, { preserveMasterNumbers: false });
  const monthRed = reduceNumberWithSteps(parsedDob.month, { preserveMasterNumbers: false });
  const sum = dayRed.finalValue + monthRed.finalValue;
  const finalRed = reduceNumberWithSteps(sum, { preserveMasterNumbers: false });

  const steps = [
    `Birth Day (${parsedDob.day}) → ${dayRed.finalValue}; Birth Month (${parsedDob.month}) → ${monthRed.finalValue}`,
    `Day + Month: ${dayRed.finalValue} + ${monthRed.finalValue} = ${sum}`,
    ...finalRed.steps,
    `Sun Number = ${finalRed.finalValue}`,
  ];

  return {
    number: finalRed.finalValue,
    dayMonthSum: sum,
    steps,
    conventionNote:
      'Derived from your Birth Day and Birth Month reduced to a single digit (1–9), symbolising your outer creative rhythm.',
  };
}

/**
 * Computes the complete Numerology Profile for a user's Full Name, Date of Birth,
 * and chosen Numerology System ('pythagorean' | 'chaldean').
 */
export function calculateNumerologyProfile(params: {
  fullName: string;
  dateOfBirth: string;
  system: NumerologySystemId;
}): NumerologyProfileReport {
  const validation = validateNumerologyInputs(params.fullName, params.dateOfBirth);
  if (!validation.valid || !validation.parsedBirthDate) {
    const firstErr = validation.errors.fullName || validation.errors.dateOfBirth || 'Invalid numerology input.';
    throw new Error(firstErr);
  }

  const parsedDob = validation.parsedBirthDate;
  const mulank = calculateMulank(parsedDob);
  const lifePath = calculateLifePathNumber(parsedDob, params.system);
  const sunNumber = calculateSunNumber(parsedDob);

  const rawNameAnalysis =
    params.system === 'pythagorean'
      ? calculatePythagoreanNameNumbers(params.fullName)
      : calculateChaldeanNameNumbers(params.fullName);

  // Collect Master Numbers ONLY when the chosen convention preserves them (Pythagorean)
  const masterMap = new Map<11 | 22 | 33, string[]>();
  const recordMaster = (num: number, source: string) => {
    if (num === 11 || num === 22 || num === 33) {
      const existing = masterMap.get(num) || [];
      existing.push(source);
      masterMap.set(num, existing);
    }
  };

  if (params.system === 'pythagorean') {
    if (lifePath.isMasterNumber) recordMaster(lifePath.number, 'Bhagyank / Life Path Number');
    if (rawNameAnalysis.destiny.isMasterNumber) recordMaster(rawNameAnalysis.destiny.number, 'Destiny / Expression Number');
    if (rawNameAnalysis.soulUrge.isMasterNumber) recordMaster(rawNameAnalysis.soulUrge.number, 'Soul Urge Number');
    if (rawNameAnalysis.personality.isMasterNumber) recordMaster(rawNameAnalysis.personality.number, 'Personality Number');
  }

  const masterNumbers: MasterNumberFinding[] = Array.from(masterMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([num, sources]) => ({
      number: num,
      baseRoot: sumDigits(num).sum,
      sources,
    }));

  // Detect Karmic Debt compound numbers (13, 14, 16, 19) transparently across core compounds
  const karmicMap = new Map<13 | 14 | 16 | 19, string[]>();
  const checkKarmic = (val: number, source: string) => {
    if (KARMIC_DEBT_COMPOUNDS.has(val)) {
      const key = val as 13 | 14 | 16 | 19;
      const list = karmicMap.get(key) || [];
      if (!list.includes(source)) list.push(source);
      karmicMap.set(key, list);
    }
  };

  checkKarmic(parsedDob.day, 'Birth Day (Mulank compound)');
  checkKarmic(lifePath.compoundTotal, 'Life Path / Bhagyank compound');
  checkKarmic(rawNameAnalysis.destiny.compoundTotal, 'Destiny / Expression compound');
  checkKarmic(rawNameAnalysis.soulUrge.compoundTotal, 'Soul Urge compound');
  checkKarmic(rawNameAnalysis.personality.compoundTotal, 'Personality compound');

  const karmicDebtNumbers: KarmicDebtFinding[] = Array.from(karmicMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([compound, sources]) => ({
      compound,
      reducedTo: reduceNumberWithSteps(compound, { preserveMasterNumbers: false }).finalValue,
      sources,
    }));

  const destinyCompoundInterpretation =
    rawNameAnalysis.system === 'chaldean' ? rawNameAnalysis.destiny.compoundInterpretation : null;

  return {
    system: params.system,
    systemLabel: params.system === 'pythagorean' ? 'Pythagorean Numerology' : 'Chaldean Numerology',
    fullName: params.fullName.trim(),
    normalizedName: rawNameAnalysis.normalizedName,
    birthDate: parsedDob,
    birthDateNumbers: {
      mulank,
      lifePath,
      sunNumber,
    },
    nameNumbers: {
      destiny: rawNameAnalysis.destiny,
      soulUrge: rawNameAnalysis.soulUrge,
      personality: rawNameAnalysis.personality,
      yRuleExplanation: rawNameAnalysis.yRuleExplanation,
      destinyCompoundInterpretation,
    },
    masterNumbers,
    karmicDebtNumbers,
    rawNameAnalysis,
    systemConventionSummary:
      params.system === 'pythagorean'
        ? 'Pythagorean Numerology (1–9 alphabet cycle). Master Numbers 11, 22, and 33 are preserved in Life Path, Destiny, Soul Urge, and Personality calculations. Mulank reduces strictly to 1–9.'
        : 'Chaldean Numerology (1–8 sound-vibration mapping; 9 reserved as sacred). Unreduced compound name totals are preserved and interpreted alongside single-digit planetary roots (1–9).',
  };
}

export { MASTER_NUMBERS_SET };
