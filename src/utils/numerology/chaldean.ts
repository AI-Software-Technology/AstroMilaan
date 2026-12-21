/**
 * ASTRO MILAAN — Chaldean Numerology Engine
 *
 * Independent implementation of the traditional Babylonian / Chaldean alphabet vibration system:
 *   1: A, I, J, Q, Y | 2: B, K, R | 3: C, G, L, S | 4: D, M, T
 *   5: E, H, N, X    | 6: U, V, W | 7: O, Z      | 8: F, P
 *
 * Note: Number 9 is traditionally considered sacred in Chaldean numerology and is never
 * assigned to an alphabet letter, though 9 can appear as a summed compound reduction.
 *
 * Unlike Western Pythagorean numerology, Chaldean numerology places primary symbolic
 * importance on the unreduced compound total together with its single-digit root (1–9),
 * and does not force Western Master Number rules (11/22/33 are preserved as compound totals
 * and then shown alongside their single-digit planetary vibration).
 */

import {
  LetterEvaluation,
  NameNumberCalculation,
  classifyLetterVowel,
  normalizeNameWords,
  reduceNumberWithSteps,
} from './pythagorean';

export const CHALDEAN_MAP: Readonly<Record<string, number>> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

export const CHALDEAN_TABLE_ROWS: ReadonlyArray<{ number: number; letters: readonly string[] }> = [
  { number: 1, letters: ['A', 'I', 'J', 'Q', 'Y'] },
  { number: 2, letters: ['B', 'K', 'R'] },
  { number: 3, letters: ['C', 'G', 'L', 'S'] },
  { number: 4, letters: ['D', 'M', 'T'] },
  { number: 5, letters: ['E', 'H', 'N', 'X'] },
  { number: 6, letters: ['U', 'V', 'W'] },
  { number: 7, letters: ['O', 'Z'] },
  { number: 8, letters: ['F', 'P'] },
];

export interface ChaldeanCompoundMeaning {
  compound: number;
  title: string;
  summary: string;
  reducedRoot: number;
}

/**
 * Original ASTRO MILAAN traditional Chaldean compound-number interpretations (10–52).
 */
export const CHALDEAN_COMPOUND_INTERPRETATIONS: Readonly<Record<number, { title: string; summary: string }>> = {
  10: { title: 'Wheel of Cycles', summary: 'Symbolises fresh cycles, self-reliance, and rises through initiative; encourages steady integrity during turning points.' },
  11: { title: 'Twin Pillars of Awareness', summary: 'Chaldean compound 11 (root 2) highlights intuitive testing, partnership discernment, and balancing idealism with grounded action.' },
  12: { title: 'Reflective Service', summary: 'Represents learning through perspective, patience, and constructive cooperation rather than reacting hastily to outside pressure.' },
  13: { title: 'Disciplined Renewal', summary: 'Symbolises steady transformation through practical effort, clear planning, and rebuilding stronger foundations.' },
  14: { title: 'Movement & Communication', summary: 'Associated with adaptability, travel, commerce, and persuasive speech; benefits from moderation and mindful commitments.' },
  15: { title: 'Charisma & Harmony', summary: 'Linked with warmth, artistic charm, family affection, and drawing goodwill through ethical, heartfelt expression.' },
  16: { title: 'Inner Awakening', summary: 'Encourages humility, self-inquiry, and building lasting values rather than relying on fragile external appearances.' },
  17: { title: 'Enduring Vision', summary: 'Traditional emblem of resilience, spiritual dignity, and leaving a meaningful legacy through perseverance.' },
  18: { title: 'Courageous Integrity', summary: 'Calls for principled leadership, emotional steadiness, and transforming friction into humanitarian strength.' },
  19: { title: 'Solar Fulfilment', summary: 'Classic Chaldean symbol of confidence, independence, and earned honour when paired with generosity of spirit.' },
  20: { title: 'Quiet Awakening', summary: 'Signifies patience, thoughtful preparation, and achieving meaningful goals through calm diplomacy rather than haste.' },
  21: { title: 'Crown of Achievement', summary: 'Associated with gradual advancement, creative synthesis, and recognition earned through consistent dedication.' },
  22: { title: 'Cautious Builder', summary: 'Chaldean compound 22 (root 4) pairs visionary ambition with the need for realism, careful verification, and structured execution.' },
  23: { title: 'Royal Star of Harmony', summary: 'Traditionally regarded as supportive for communication, mentorship, leadership, and collaborative ventures.' },
  24: { title: 'Devoted Prosperity', summary: 'Linked with domestic warmth, trusted friendships, artistic appreciation, and steady support from family and peers.' },
  25: { title: 'Wisdom Through Experience', summary: 'Symbolises insight gained through observation, research, and thoughtful reflection before major decisions.' },
  26: { title: 'Stewardship & Responsibility', summary: 'Highlights practical organisation, careful partnership selection, and disciplined financial planning.' },
  27: { title: 'Command & Compassion', summary: 'Combines decisive intellect with humanitarian purpose, rewarding self-directed leadership and clear conviction.' },
  28: { title: 'Independent Renewal', summary: 'Encourages self-reliance, transparent agreements, and turning lessons from past efforts into stronger fresh starts.' },
  29: { title: 'Tested Intuition', summary: 'Suggests deep sensitivity and spiritual insight; thrives when paired with clear boundaries and calm discernment.' },
  30: { title: 'Thoughtful Expression', summary: 'Emphasises intellectual depth, creative communication, and prioritising purposeful work over distractions.' },
  31: { title: 'Original Mind', summary: 'Reflects independent thinking, inventive problem-solving, and the value of translating ideas into structured routines.' },
  32: { title: 'Magnetic Communication', summary: 'Harmonious vibration for public speaking, networking, travel, and engaging diverse groups with poise.' },
  33: { title: 'Nurturing Guidance', summary: 'Chaldean compound 33 (root 6) reflects warmth, artistic sensibility, family care, and service-oriented influence.' },
  34: { title: 'Grounded Insight', summary: 'Mirrors experiential wisdom, analytical patience, and steady progress built on verifiable knowledge.' },
  35: { title: 'Practical Adaptability', summary: 'Blends disciplined work ethic with versatility; benefits from balanced routines and prudent financial habits.' },
  36: { title: 'Creative Determination', summary: 'Pairs expressive flair with steadfast resolve, favouring ventures driven by personal conviction and care.' },
  37: { title: 'Friendly Leadership', summary: 'Traditionally linked with cooperative alliances, warm rapport, and constructive progress in partnerships.' },
  38: { title: 'Balanced Partnership', summary: 'Encourages clear mutual expectations, emotional steadiness, and patience in collaborative commitments.' },
  39: { title: 'Expressive Courage', summary: 'Unites creative enthusiasm with compassionate initiative, inspiring others through optimistic leadership.' },
  40: { title: 'Focused Organisation', summary: 'Represents methodical planning, quiet concentration, and building durable long-term structures.' },
  41: { title: 'Versatile Influence', summary: 'Combines practical curiosity with dynamic communication, well-suited to learning, trade, and creative adaptability.' },
  42: { title: 'Harmonious Stewardship', summary: 'Reflects domestic care, aesthetic taste, and building welcoming spaces and supportive communities.' },
  43: { title: 'Contemplative Growth', summary: 'Invites patience during change, steady self-discipline, and turning deliberate study into quiet mastery.' },
  44: { title: 'Enduring Enterprise', summary: 'Signals organisational persistence, material responsibility, and balancing ambition with personal wellbeing.' },
  45: { title: 'Compassionate Action', summary: 'Connects adaptable thinking with humanitarian drive, rewarding service-minded leadership.' },
  46: { title: 'Dignified Initiative', summary: 'Reflects self-confidence, ethical ambition, and steady recognition through disciplined work.' },
  47: { title: 'Intuitive Diplomacy', summary: 'Unites thoughtful sensitivity with analytical insight, supporting mediation, teaching, and counselling.' },
  48: { title: 'Structured Creativity', summary: 'Combines executive order with expressive vision, helping bring imaginative concepts into tangible form.' },
  49: { title: 'Resilient Discipline', summary: 'Highlights perseverance, methodical habits, and steady mastery through practical commitment.' },
  50: { title: 'Expressive Freedom', summary: 'Blends curiosity, wit, and quick perception; flourishes when freedom is anchored by focus.' },
  51: { title: 'Courageous Enterprise', summary: 'Traditionally linked with bold initiative, decisive leadership, and turning challenges into growth.' },
  52: { title: 'Reflective Independence', summary: 'Encourages calm self-reliance, thoughtful research, and grounding intuition in clear everyday steps.' },
};

export function getChaldeanCompoundInterpretation(compoundTotal: number): ChaldeanCompoundMeaning | null {
  if (compoundTotal < 10) return null;
  const reduced = reduceNumberWithSteps(compoundTotal, { preserveMasterNumbers: false }).finalValue;
  const direct = CHALDEAN_COMPOUND_INTERPRETATIONS[compoundTotal];
  if (direct) {
    return {
      compound: compoundTotal,
      title: direct.title,
      summary: direct.summary,
      reducedRoot: reduced,
    };
  }
  const tens = Math.floor(compoundTotal / 10);
  const ones = compoundTotal % 10;
  return {
    compound: compoundTotal,
    title: `Compound ${compoundTotal} (Root ${reduced})`,
    summary: `In Chaldean numerology, compound ${compoundTotal} blends the outer expression of ${tens} with the supporting undertone of ${ones}, resolving into single-digit root ${reduced}.`,
    reducedRoot: reduced,
  };
}

export interface ChaldeanNameNumberCalculation extends NameNumberCalculation {
  compoundInterpretation: ChaldeanCompoundMeaning | null;
}

export interface ChaldeanNameResult {
  system: 'chaldean';
  normalizedName: string;
  cleanedWords: string[];
  destiny: ChaldeanNameNumberCalculation;
  soulUrge: ChaldeanNameNumberCalculation;
  personality: ChaldeanNameNumberCalculation;
  allLetters: LetterEvaluation[];
  yRuleExplanation: string;
}

function buildChaldeanSubset(
  cleanedWords: string[],
  allLetters: LetterEvaluation[],
  predicate: (l: LetterEvaluation) => boolean,
  label: string
): ChaldeanNameNumberCalculation {
  const used = allLetters.filter(predicate);
  const wordSubtotals: Array<{ word: string; letters: string; sum: number; reduced: number }> = [];

  cleanedWords.forEach((word, wordIndex) => {
    const wordLetters = used.filter((l) => l.wordIndex === wordIndex);
    const sum = wordLetters.reduce((acc, l) => acc + l.value, 0);
    const red = reduceNumberWithSteps(sum, { preserveMasterNumbers: false });
    wordSubtotals.push({
      word,
      letters: wordLetters.map((l) => `${l.letter}(${l.value})`).join(' + ') || '—',
      sum,
      reduced: red.finalValue,
    });
  });

  const compoundTotal = used.reduce((acc, l) => acc + l.value, 0);
  // Chaldean traditionally reads compound total + single-digit planetary vibration (1–9)
  const reduction = reduceNumberWithSteps(compoundTotal, { preserveMasterNumbers: false });
  const compoundInterpretation = getChaldeanCompoundInterpretation(compoundTotal);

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
      steps.push(`Chaldean compound ${label} total: ${nonZeroSums.join(' + ')} = ${compoundTotal}`);
    } else {
      steps.push(`Chaldean compound ${label} total = ${compoundTotal}`);
    }
    steps.push(...reduction.steps);
    steps.push(
      compoundTotal >= 10
        ? `Final Chaldean ${label} = ${reduction.finalValue} (from compound ${compoundTotal})`
        : `Final Chaldean ${label} = ${reduction.finalValue}`
    );
  }

  const yTreatmentNotes = used
    .map((l) => l.yRuleNote)
    .filter((note): note is string => Boolean(note));

  return {
    number: reduction.finalValue,
    baseRoot: reduction.baseRoot,
    compoundTotal,
    isMasterNumber: false,
    compoundInterpretation,
    lettersUsed: used,
    wordSubtotals,
    steps,
    conventionNote:
      'Chaldean system (1–8 sound-vibration mapping; 9 is reserved as sacred). Compound total is preserved and interpreted alongside its single-digit planetary root (1–9).',
    yTreatmentNotes,
  };
}

/**
 * Calculates Chaldean Destiny/Expression, Soul Urge, and Personality Numbers
 * strictly using the Chaldean 1–8 alphabet table.
 */
export function calculateChaldeanNameNumbers(rawName: string): ChaldeanNameResult {
  const cleanedWords = normalizeNameWords(rawName);
  const allLetters: LetterEvaluation[] = [];

  cleanedWords.forEach((word, wordIndex) => {
    for (let i = 0; i < word.length; i++) {
      const letter = word[i];
      const value = CHALDEAN_MAP[letter];
      if (!value) continue;
      const { isVowel, yRuleNote } = classifyLetterVowel(word, i);
      allLetters.push({ letter, value, isVowel, wordIndex, yRuleNote });
    }
  });

  const destiny = buildChaldeanSubset(cleanedWords, allLetters, () => true, 'Destiny / Expression Number');
  const soulUrge = buildChaldeanSubset(cleanedWords, allLetters, (l) => l.isVowel, 'Soul Urge Number');
  const personality = buildChaldeanSubset(cleanedWords, allLetters, (l) => !l.isVowel, 'Personality Number');

  const yRuleExplanation =
    'In Chaldean name analysis, A, E, I, O, U are vowels; Y (value 1) is counted as a vowel when carrying the vowel sound without an adjacent standard vowel and as a consonant otherwise. Both the compound sum and single-digit root are displayed.';

  return {
    system: 'chaldean',
    normalizedName: cleanedWords.join(' '),
    cleanedWords,
    destiny,
    soulUrge,
    personality,
    allLetters,
    yRuleExplanation,
  };
}
