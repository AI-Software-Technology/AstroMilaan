/**
 * ASTRO MILAAN — Pythagorean Numerology Engine
 *
 * Independent implementation of the classical Western / Pythagorean letter-to-number system:
 *   1: A, J, S | 2: B, K, T | 3: C, L, U | 4: D, M, V | 5: E, N, W
 *   6: F, O, X | 7: G, P, Y | 8: H, Q, Z | 9: I, R
 *
 * Conventions (explicitly documented in every calculation trace):
 *  - Preserves Master Numbers 11, 22, and 33 during reduction.
 *  - Treats A, E, I, O, U as vowels; treats Y as a vowel when it acts as a vowel sound
 *    within a word (no immediately adjacent standard vowel or word-final Y after a consonant)
 *    and as a consonant when initiating a syllable before a vowel (e.g., Yash, Priya).
 *  - Strips spaces, hyphens, apostrophes, and punctuation from letter summation while
 *    preserving word boundaries for transparent per-word subtotals.
 */

export const PYTHAGOREAN_MAP: Readonly<Record<string, number>> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

export const PYTHAGOREAN_TABLE_ROWS: ReadonlyArray<{ number: number; letters: readonly string[] }> = [
  { number: 1, letters: ['A', 'J', 'S'] },
  { number: 2, letters: ['B', 'K', 'T'] },
  { number: 3, letters: ['C', 'L', 'U'] },
  { number: 4, letters: ['D', 'M', 'V'] },
  { number: 5, letters: ['E', 'N', 'W'] },
  { number: 6, letters: ['F', 'O', 'X'] },
  { number: 7, letters: ['G', 'P', 'Y'] },
  { number: 8, letters: ['H', 'Q', 'Z'] },
  { number: 9, letters: ['I', 'R'] },
];

export const MASTER_NUMBERS_SET = new Set<number>([11, 22, 33]);
export const STANDARD_VOWELS = new Set<string>(['A', 'E', 'I', 'O', 'U']);

export interface LetterEvaluation {
  letter: string;
  value: number;
  isVowel: boolean;
  wordIndex: number;
  yRuleNote?: string;
}

export interface ReductionResult {
  initialTotal: number;
  finalValue: number;
  baseRoot: number;
  isMasterNumber: boolean;
  intermediateTotals: number[];
  steps: string[];
}

export interface NameNumberCalculation {
  number: number;
  baseRoot: number;
  compoundTotal: number;
  isMasterNumber: boolean;
  lettersUsed: LetterEvaluation[];
  wordSubtotals: Array<{ word: string; letters: string; sum: number; reduced: number }>;
  steps: string[];
  conventionNote: string;
  yTreatmentNotes: string[];
}

export interface PythagoreanNameResult {
  system: 'pythagorean';
  normalizedName: string;
  cleanedWords: string[];
  destiny: NameNumberCalculation;
  soulUrge: NameNumberCalculation;
  personality: NameNumberCalculation;
  allLetters: LetterEvaluation[];
  yRuleExplanation: string;
}

/**
 * Normalizes a full name into clean uppercase ASCII words (A–Z only), stripping
 * diacritics, digits, and punctuation while keeping word boundaries.
 */
export function normalizeNameWords(rawName: string): string[] {
  const ascii = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  return ascii
    .split(/[\s\-_.'’]+/)
    .map((token) => token.replace(/[^A-Z]/g, ''))
    .filter((token) => token.length > 0);
}

/**
 * Classifies whether a letter at index `idx` inside uppercase `word` is a vowel.
 * Standard vowels A/E/I/O/U are always vowels.
 * For Y:
 *  - Consonant when starting a word/syllable before a standard vowel (e.g., YASH, YOGESH)
 *    or sitting directly between/adjacent to standard vowels (e.g., PRIYA, MAYANK, ARYAN).
 *  - Vowel when not adjacent to a standard vowel (e.g., MARY, LYNN, SKY, VICKY, JYOTI -> J-Y-O: adjacent to O => consonant; CYNTHIA -> C-Y-N: vowel).
 */
export function classifyLetterVowel(word: string, idx: number): { isVowel: boolean; yRuleNote?: string } {
  const ch = word[idx];
  if (STANDARD_VOWELS.has(ch)) {
    return { isVowel: true };
  }
  if (ch !== 'Y') {
    return { isVowel: false };
  }

  const prev = idx > 0 ? word[idx - 1] : '';
  const next = idx < word.length - 1 ? word[idx + 1] : '';
  const prevIsVowel = STANDARD_VOWELS.has(prev);
  const nextIsVowel = STANDARD_VOWELS.has(next);

  if (idx === 0 && nextIsVowel) {
    return {
      isVowel: false,
      yRuleNote: `Y in "${word}" initiates a syllable before "${next}", so it is counted as a consonant.`,
    };
  }
  if (prevIsVowel || nextIsVowel) {
    return {
      isVowel: false,
      yRuleNote: `Y in "${word}" sits next to a standard vowel, so it is counted as a consonant.`,
    };
  }
  return {
    isVowel: true,
    yRuleNote: `Y in "${word}" carries the vowel sound (no adjacent A/E/I/O/U), so it is counted as a vowel.`,
  };
}

export function sumDigits(n: number): { digits: number[]; sum: number } {
  const digits = String(Math.abs(Math.trunc(n)))
    .split('')
    .map((d) => Number(d));
  const sum = digits.reduce((acc, d) => acc + d, 0);
  return { digits, sum };
}

/**
 * Reduces a positive integer step by step, optionally preserving Master Numbers 11, 22, and 33.
 */
export function reduceNumberWithSteps(
  value: number,
  options: { preserveMasterNumbers: boolean }
): ReductionResult {
  const initialTotal = Math.max(0, Math.trunc(value));
  if (initialTotal === 0) {
    return {
      initialTotal: 0,
      finalValue: 0,
      baseRoot: 0,
      isMasterNumber: false,
      intermediateTotals: [0],
      steps: ['Total = 0 (no qualifying letters found)'],
    };
  }

  const intermediateTotals: number[] = [initialTotal];
  const steps: string[] = [];
  let current = initialTotal;

  while (current > 9) {
    if (options.preserveMasterNumbers && MASTER_NUMBERS_SET.has(current)) {
      const rootDigits = sumDigits(current);
      steps.push(
        `Master Number ${current} preserved under Pythagorean convention (base single-digit root: ${rootDigits.digits.join(' + ')} = ${rootDigits.sum}).`
      );
      return {
        initialTotal,
        finalValue: current,
        baseRoot: rootDigits.sum,
        isMasterNumber: true,
        intermediateTotals,
        steps,
      };
    }

    const { digits, sum } = sumDigits(current);
    steps.push(`${digits.join(' + ')} = ${sum}`);
    current = sum;
    intermediateTotals.push(current);
  }

  return {
    initialTotal,
    finalValue: current,
    baseRoot: current,
    isMasterNumber: false,
    intermediateTotals,
    steps,
  };
}

function buildPythagoreanSubset(
  cleanedWords: string[],
  allLetters: LetterEvaluation[],
  predicate: (l: LetterEvaluation) => boolean,
  label: string
): NameNumberCalculation {
  const used = allLetters.filter(predicate);
  const wordSubtotals: Array<{ word: string; letters: string; sum: number; reduced: number }> = [];

  cleanedWords.forEach((word, wordIndex) => {
    const wordLetters = used.filter((l) => l.wordIndex === wordIndex);
    const sum = wordLetters.reduce((acc, l) => acc + l.value, 0);
    const red = reduceNumberWithSteps(sum, { preserveMasterNumbers: true });
    wordSubtotals.push({
      word,
      letters: wordLetters.map((l) => `${l.letter}(${l.value})`).join(' + ') || '—',
      sum,
      reduced: red.finalValue,
    });
  });

  const compoundTotal = used.reduce((acc, l) => acc + l.value, 0);
  const reduction = reduceNumberWithSteps(compoundTotal, { preserveMasterNumbers: true });

  const steps: string[] = [];
  if (used.length === 0) {
    steps.push(`No ${label.toLowerCase()} letters present in this name.`);
  } else {
    wordSubtotals.forEach((ws) => {
      if (ws.sum > 0) {
        steps.push(`${ws.word}: ${ws.letters} = ${ws.sum}`);
      }
    });
    if (wordSubtotals.filter((ws) => ws.sum > 0).length > 1) {
      const nonZeroSums = wordSubtotals.filter((ws) => ws.sum > 0).map((ws) => ws.sum);
      steps.push(`Combined ${label} total: ${nonZeroSums.join(' + ')} = ${compoundTotal}`);
    } else {
      steps.push(`Total ${label} sum = ${compoundTotal}`);
    }
    steps.push(...reduction.steps);
    steps.push(
      reduction.isMasterNumber
        ? `Final Pythagorean ${label} = Master Number ${reduction.finalValue} (root ${reduction.baseRoot})`
        : `Final Pythagorean ${label} = ${reduction.finalValue}`
    );
  }

  const yTreatmentNotes = used
    .map((l) => l.yRuleNote)
    .filter((note): note is string => Boolean(note));

  return {
    number: reduction.finalValue,
    baseRoot: reduction.baseRoot,
    compoundTotal,
    isMasterNumber: reduction.isMasterNumber,
    lettersUsed: used,
    wordSubtotals,
    steps,
    conventionNote:
      'Pythagorean system (1–9 alphabet cycle). Compound letter sum reduced while preserving Master Numbers 11, 22, and 33.',
    yTreatmentNotes,
  };
}

/**
 * Calculates Pythagorean Destiny/Expression, Soul Urge, and Personality Numbers
 * directly from a user's full name.
 */
export function calculatePythagoreanNameNumbers(rawName: string): PythagoreanNameResult {
  const cleanedWords = normalizeNameWords(rawName);
  const allLetters: LetterEvaluation[] = [];

  cleanedWords.forEach((word, wordIndex) => {
    for (let i = 0; i < word.length; i++) {
      const letter = word[i];
      const value = PYTHAGOREAN_MAP[letter];
      if (!value) continue;
      const { isVowel, yRuleNote } = classifyLetterVowel(word, i);
      allLetters.push({ letter, value, isVowel, wordIndex, yRuleNote });
    }
  });

  const destiny = buildPythagoreanSubset(cleanedWords, allLetters, () => true, 'Destiny / Expression Number');
  const soulUrge = buildPythagoreanSubset(cleanedWords, allLetters, (l) => l.isVowel, 'Soul Urge Number');
  const personality = buildPythagoreanSubset(cleanedWords, allLetters, (l) => !l.isVowel, 'Personality Number');

  const yRuleExplanation =
    'Standard vowels are A, E, I, O, U. Under Pythagorean convention, Y is treated as a vowel when it forms the vowel sound without an adjacent standard vowel (e.g., Mary, Lynn) and as a consonant when paired with a vowel (e.g., Yash, Priya). Spaces and punctuation are excluded from summation.';

  return {
    system: 'pythagorean',
    normalizedName: cleanedWords.join(' '),
    cleanedWords,
    destiny,
    soulUrge,
    personality,
    allLetters,
    yRuleExplanation,
  };
}
