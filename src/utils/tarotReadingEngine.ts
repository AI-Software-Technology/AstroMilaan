/**
 * ASTRO MILAAN — Reusable Tarot Reading Engine (Phase 9)
 *
 * Pure, testable TypeScript module powering all four Tarot experiences:
 *   1. One Card Reading
 *   2. Three Card Reading (Past · Present · Future)
 *   3. Love Card Reading (3-Card Heart Spread + 7 optional categories)
 *   4. Yes/No Card Reading (Curated 78-card upright/reversed matrix)
 *
 * Guarantees:
 *   - Uses the full 78-card deck (`TAROT_CARDS`).
 *   - Cryptographically seeded Fisher-Yates shuffle when `crypto.getRandomValues` is available.
 *   - Zero duplicate cards within any single spread.
 *   - Deterministic curated interpretation lookup from `tarotCardData.ts` after cards are drawn.
 *   - Grounded, non-superstitious, reflective guidance without fatalistic predictions.
 */

import {
  TAROT_CARDS,
  TarotCard,
  TarotElement,
  TarotOrientation,
  LoveQuestionCategory,
  YesNoAnswer,
} from '../data/tarotCardData';

export type RandomSource = () => number;

export interface DrawnTarotCard {
  card: TarotCard;
  orientation: TarotOrientation;
  positionKey: string;
  positionTitle: string;
  positionPrompt: string;
}

export interface OneCardReadingResult {
  spreadType: 'one-card';
  drawnAt: string;
  question: string;
  drawn: DrawnTarotCard;
  generalGuidance: string;
  loveInterpretation: string;
  careerInterpretation: string;
  financeInterpretation: string;
  personalGrowth: string;
  keywords: string[];
  reflectionQuestion: string;
  shareText: string;
}

export interface ThreeCardReadingResult {
  spreadType: 'three-card';
  drawnAt: string;
  question: string;
  cards: [DrawnTarotCard, DrawnTarotCard, DrawnTarotCard];
  whatShaped: string;
  happeningNow: string;
  directionAhead: string;
  overallGuidance: string;
  elementalTheme: string;
  reflectionQuestions: string[];
  futureDisclaimer: string;
  shareText: string;
}

export interface LoveReadingResult {
  spreadType: 'love';
  drawnAt: string;
  category: LoveQuestionCategory;
  question: string;
  cards: [DrawnTarotCard, DrawnTarotCard, DrawnTarotCard];
  individualInsights: [string, string, string];
  combinedReading: string;
  communicationGuidance: string[];
  reflectionQuestions: string[];
  ethicalReminder: string;
  shareText: string;
}

export interface YesNoReadingResult {
  spreadType: 'yes-no';
  drawnAt: string;
  question: string;
  drawn: DrawnTarotCard;
  answer: YesNoAnswer;
  reason: string;
  additionalGuidance: string;
  reflectionQuestion: string;
  reflectiveReminder: string;
  shareText: string;
}

/**
 * Reliable uniform random float in [0, 1) using Web/Node Crypto API when available.
 */
export function secureRandomFloat(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 0x100000000;
  }
  return Math.random();
}

/**
 * Fisher-Yates unbiased shuffle returning a fresh 78-card array without mutating `TAROT_CARDS`.
 */
export function createShuffledDeck(rng: RandomSource = secureRandomFloat): TarotCard[] {
  const deck = [...TAROT_CARDS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

/**
 * Randomly determines upright or reversed orientation.
 * Traditional reading decks balance both states clearly (~65% upright, ~35% reversed).
 */
export function pickCardOrientation(
  rng: RandomSource = secureRandomFloat,
  reversedProbability = 0.35
): TarotOrientation {
  return rng() < reversedProbability ? 'reversed' : 'upright';
}

/**
 * Draws `count` unique cards from a shuffled deck (guaranteeing zero duplicates).
 */
export function drawUniqueCards(
  count: number,
  deck: TarotCard[] = createShuffledDeck(),
  rng: RandomSource = secureRandomFloat
): Array<{ card: TarotCard; orientation: TarotOrientation }> {
  if (count < 1 || count > deck.length) {
    throw new Error(`Invalid draw count ${count}. Must be between 1 and ${deck.length}.`);
  }
  const seen = new Set<string>();
  const picked: Array<{ card: TarotCard; orientation: TarotOrientation }> = [];
  for (const card of deck) {
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    picked.push({ card, orientation: pickCardOrientation(rng) });
    if (picked.length === count) break;
  }
  return picked;
}

/**
 * Deterministic lookup of a card's primary curated meaning based on orientation.
 */
export function getCardCoreMeaning(card: TarotCard, orientation: TarotOrientation): string {
  return orientation === 'upright' ? card.uprightMeaning : card.reversedMeaning;
}

export function getCardOrientationLabel(orientation: TarotOrientation): string {
  return orientation === 'upright' ? 'Upright' : 'Reversed';
}

function summarizeElementsAndArcana(cards: DrawnTarotCard[]): string {
  const majorCount = cards.filter(c => c.card.arcana === 'Major Arcana').length;
  const counts: Partial<Record<TarotElement, number>> = {};
  for (const item of cards) {
    counts[item.card.element] = (counts[item.card.element] ?? 0) + 1;
  }

  const dominantEntry = Object.entries(counts).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];
  const dominantElement = dominantEntry?.[0] as TarotElement | undefined;

  const elementMeaning: Record<TarotElement, string> = {
    Fire: 'Fire energy leads this spread, emphasizing initiative, courage, creative drive, and intentional action.',
    Water: 'Water energy leads this spread, highlighting emotional honesty, empathy, healing, and intuitive listening.',
    Air: 'Air energy leads this spread, inviting clear analysis, candid dialogue, perspective shifts, and healthy boundaries.',
    Earth: 'Earth energy leads this spread, grounding your focus in steady craftsmanship, practical planning, and tangible wellbeing.',
    Spirit: 'Balanced elemental energy runs through this spread, inviting holistic reflection across thought, heart, and action.',
  };

  const arcanaNote =
    majorCount >= 2
      ? `With ${majorCount} of 3 cards from the Major Arcana, this spread reflects meaningful personal turning points rather than minor passing habits.`
      : majorCount === 1
      ? 'One Major Arcana card anchors this spread alongside two everyday Minor Arcana cards, linking a broader life lesson to practical daily choices.'
      : 'All three cards belong to the Minor Arcana, indicating a situation you can actively reshape through everyday habits, conversations, and choices.';

  return `${dominantElement ? elementMeaning[dominantElement] : elementMeaning.Spirit} ${arcanaNote}`;
}

/**
 * 1. ONE CARD READING — Deterministic interpretation from the selected card.
 */
export function buildOneCardReading(
  card: TarotCard,
  orientation: TarotOrientation,
  question = ''
): OneCardReadingResult {
  const cleanQuestion = question.trim();
  const orientLabel = getCardOrientationLabel(orientation);
  const generalGuidance = getCardCoreMeaning(card, orientation);
  const loveInterpretation = card.loveMeaning[orientation];
  const careerInterpretation = card.careerMeaning[orientation];
  const financeInterpretation = card.financeMeaning[orientation];
  const personalGrowth = card.personalGrowth[orientation];
  const keywords = card.keywords[orientation];

  const shareText = [
    `ASTRO MILAAN — One Card Tarot Reading`,
    cleanQuestion ? `Focus: "${cleanQuestion}"` : null,
    `Card Drawn: ${card.name} (${orientLabel})`,
    `Theme: ${keywords.slice(0, 3).join(' · ')}`,
    `Guidance: ${generalGuidance}`,
    `Reflection: ${card.reflectionQuestion}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    spreadType: 'one-card',
    drawnAt: new Date().toISOString(),
    question: cleanQuestion,
    drawn: {
      card,
      orientation,
      positionKey: 'focus',
      positionTitle: 'Present Focus & Guidance',
      positionPrompt: 'Core theme illuminating your question today',
    },
    generalGuidance,
    loveInterpretation,
    careerInterpretation,
    financeInterpretation,
    personalGrowth,
    keywords,
    reflectionQuestion: card.reflectionQuestion,
    shareText,
  };
}

/**
 * 2. THREE CARD READING — Past · Present · Future
 */
export function buildThreeCardReading(
  selections: [
    { card: TarotCard; orientation: TarotOrientation },
    { card: TarotCard; orientation: TarotOrientation },
    { card: TarotCard; orientation: TarotOrientation }
  ],
  question = ''
): ThreeCardReadingResult {
  const ids = new Set(selections.map(s => s.card.id));
  if (ids.size !== 3) {
    throw new Error('Three Card Reading requires three distinct Tarot cards.');
  }

  const cleanQuestion = question.trim();
  const [pastSel, presentSel, futureSel] = selections;

  const pastCard: DrawnTarotCard = {
    card: pastSel.card,
    orientation: pastSel.orientation,
    positionKey: 'past',
    positionTitle: 'Past',
    positionPrompt: 'What shaped this situation',
  };
  const presentCard: DrawnTarotCard = {
    card: presentSel.card,
    orientation: presentSel.orientation,
    positionKey: 'present',
    positionTitle: 'Present',
    positionPrompt: 'What is unfolding now',
  };
  const futureCard: DrawnTarotCard = {
    card: futureSel.card,
    orientation: futureSel.orientation,
    positionKey: 'future',
    positionTitle: 'Future',
    positionPrompt: 'Emerging direction & possibility ahead',
  };

  const cards: [DrawnTarotCard, DrawnTarotCard, DrawnTarotCard] = [
    pastCard,
    presentCard,
    futureCard,
  ];

  const whatShaped = `${pastCard.card.name} (${getCardOrientationLabel(pastCard.orientation)}) reveals the foundation beneath your situation: ${getCardCoreMeaning(pastCard.card, pastCard.orientation)}`;
  const happeningNow = `${presentCard.card.name} (${getCardOrientationLabel(presentCard.orientation)}) mirrors what asks for your mindful attention right now: ${getCardCoreMeaning(presentCard.card, presentCard.orientation)}`;
  const directionAhead = `${futureCard.card.name} (${getCardOrientationLabel(futureCard.orientation)}) illuminates a likely direction—not fixed fate—if current patterns continue: ${getCardCoreMeaning(futureCard.card, futureCard.orientation)}`;

  const elementalTheme = summarizeElementsAndArcana(cards);

  const reversedCount = cards.filter(c => c.orientation === 'reversed').length;
  const paceNote =
    reversedCount >= 2
      ? 'With multiple reversed cards appearing, the spread encourages thoughtful inward reflection and gentle recalibration before rushing into dramatic outer changes.'
      : reversedCount === 1
      ? 'A balance of upright and reversed cards suggests combining steady forward action with one mindful inner adjustment.'
      : 'All three cards appear upright, pointing toward open, visible momentum where honest initiative responds clearly to your choices.';

  const overallGuidance = `Your reading traces a movement from ${pastCard.card.name} (${pastCard.card.keywords[pastCard.orientation][0]}) through ${presentCard.card.name} (${presentCard.card.keywords[presentCard.orientation][0]}) toward the emerging possibility of ${futureCard.card.name} (${futureCard.card.keywords[futureCard.orientation][0]}). ${paceNote} Focus especially on how today’s choices in the Present position actively shape how the Future card expresses itself.`;

  const reflectionQuestions = [
    `Past (${pastCard.card.name}): ${pastCard.card.reflectionQuestion}`,
    `Present (${presentCard.card.name}): ${presentCard.card.reflectionQuestion}`,
    `Future Possibility (${futureCard.card.name}): What intentional habit today helps me welcome the healthiest side of ${futureCard.card.name}?`,
  ];

  const futureDisclaimer =
    'Note: The Future card reflects current momentum and emerging possibility—not a fixed or guaranteed prediction. Your present choices always remain yours.';

  const shareText = [
    `ASTRO MILAAN — Three Card Tarot Reading`,
    cleanQuestion ? `Question: "${cleanQuestion}"` : null,
    `1. Past: ${pastCard.card.name} (${getCardOrientationLabel(pastCard.orientation)})`,
    `2. Present: ${presentCard.card.name} (${getCardOrientationLabel(presentCard.orientation)})`,
    `3. Future: ${futureCard.card.name} (${getCardOrientationLabel(futureCard.orientation)})`,
    `Overall Guidance: ${overallGuidance}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    spreadType: 'three-card',
    drawnAt: new Date().toISOString(),
    question: cleanQuestion,
    cards,
    whatShaped,
    happeningNow,
    directionAhead,
    overallGuidance,
    elementalTheme,
    reflectionQuestions,
    futureDisclaimer,
    shareText,
  };
}

const LOVE_CATEGORY_CONTEXT: Record<LoveQuestionCategory, string> = {
  'Current Relationship':
    'Framed around your current relationship, this spread reflects mutual rhythm, everyday care, and constructive next steps.',
  'New Love':
    'Framed around welcoming new love, this spread highlights emotional readiness, genuine openness, and grounded discernment.',
  'Marriage and Commitment':
    'Framed around long-term commitment, this spread reflects shared values, emotional dependability, and honest alignment.',
  'Feelings and Emotions':
    'Framed around feelings and emotions, this spread mirrors your inner emotional landscape and healthy ways to voice what matters.',
  'Relationship Challenges':
    'Framed around navigating challenges, this spread highlights where calm clarity, boundaries, and compassionate listening ease tension.',
  'Relationship Growth':
    'Framed around deepening connection, this spread illuminates how mutual respect and intentional effort help love mature.',
  'Self-Love':
    'Framed around self-love, this spread centers on emotional nourishment, healthy boundaries, and treating yourself with warm respect.',
};

/**
 * 3. LOVE CARD READING — 3-Card Heart Spread
 * Positions:
 *   1. Your Emotional Energy
 *   2. Relationship or Love Situation
 *   3. Guidance for Your Next Step
 */
export function buildLoveReading(
  selections: [
    { card: TarotCard; orientation: TarotOrientation },
    { card: TarotCard; orientation: TarotOrientation },
    { card: TarotCard; orientation: TarotOrientation }
  ],
  category: LoveQuestionCategory = 'Current Relationship',
  question = ''
): LoveReadingResult {
  const ids = new Set(selections.map(s => s.card.id));
  if (ids.size !== 3) {
    throw new Error('Love Tarot Reading requires three distinct Tarot cards.');
  }

  const cleanQuestion = question.trim();
  const [energySel, situationSel, guidanceSel] = selections;

  const card1: DrawnTarotCard = {
    card: energySel.card,
    orientation: energySel.orientation,
    positionKey: 'emotional-energy',
    positionTitle: 'Your Emotional Energy',
    positionPrompt: 'What your heart is carrying and expressing right now',
  };
  const card2: DrawnTarotCard = {
    card: situationSel.card,
    orientation: situationSel.orientation,
    positionKey: 'love-situation',
    positionTitle: 'Relationship or Love Situation',
    positionPrompt: 'The core relational dynamic shaping this season',
  };
  const card3: DrawnTarotCard = {
    card: guidanceSel.card,
    orientation: guidanceSel.orientation,
    positionKey: 'next-step',
    positionTitle: 'Guidance for Your Next Step',
    positionPrompt: 'Constructive mindset and care moving forward',
  };

  const cards: [DrawnTarotCard, DrawnTarotCard, DrawnTarotCard] = [card1, card2, card3];

  const insight1 = card1.card.loveMeaning[card1.orientation];
  const insight2 = card2.card.loveMeaning[card2.orientation];
  const insight3 = `${card3.card.loveMeaning[card3.orientation]} ${card3.card.personalGrowth[card3.orientation]}`;

  const combinedReading = `${LOVE_CATEGORY_CONTEXT[category]} Your emotional space resonates with ${card1.card.name} (${getCardOrientationLabel(card1.orientation)}), meeting the broader love theme of ${card2.card.name} (${getCardOrientationLabel(card2.orientation)}). As a grounded next step, ${card3.card.name} (${getCardOrientationLabel(card3.orientation)}) invites you to prioritize ${card3.card.keywords[card3.orientation].slice(0, 3).join(', ').toLowerCase()} rather than rushing or guessing unspoken outcomes.`;

  const communicationGuidance = [
    `Speak from your own experience ("I feel..." / "I value...") guided by ${card1.card.name}’s emphasis on ${card1.card.keywords[card1.orientation][0].toLowerCase()}, rather than trying to read another person’s unspoken mind.`,
    `Address the active theme of ${card2.card.name} through calm, unhurried listening—check assumptions gently instead of filling silence with worry.`,
    `Translate ${card3.card.name} into one small, consistent everyday gesture of warmth, honesty, or respectful boundary-setting this week.`,
  ];

  const reflectionQuestions = [
    `Your Emotional Energy (${card1.card.name}): ${card1.card.reflectionQuestion}`,
    `Love Situation (${card2.card.name}): What honest need or appreciation wants to be voiced plainly in this situation?`,
    `Next Step (${card3.card.name}): What single compassionate action honors both my self-respect and heartfelt openness?`,
  ];

  const ethicalReminder =
    'Ethical Guidance: Tarot reflects your emotional awareness, patterns, and communication choices. It cannot read another person’s private mind or guarantee marriage, reunion, or specific relationship outcomes.';

  const shareText = [
    `ASTRO MILAAN — Love Tarot Reading (${category})`,
    cleanQuestion ? `Focus: "${cleanQuestion}"` : null,
    `1. Your Emotional Energy: ${card1.card.name} (${getCardOrientationLabel(card1.orientation)})`,
    `2. Love Situation: ${card2.card.name} (${getCardOrientationLabel(card2.orientation)})`,
    `3. Next Step Guidance: ${card3.card.name} (${getCardOrientationLabel(card3.orientation)})`,
    `Summary: ${combinedReading}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    spreadType: 'love',
    drawnAt: new Date().toISOString(),
    category,
    question: cleanQuestion,
    cards,
    individualInsights: [insight1, insight2, insight3],
    combinedReading,
    communicationGuidance,
    reflectionQuestions,
    ethicalReminder,
    shareText,
  };
}

/**
 * 4. YES/NO TAROT READING — Documented 78-card upright/reversed matrix
 */
export function buildYesNoReading(
  card: TarotCard,
  orientation: TarotOrientation,
  question = ''
): YesNoReadingResult {
  const cleanQuestion = question.trim();
  const mapping = card.yesNo[orientation];
  const coreMeaning = getCardCoreMeaning(card, orientation);
  const growth = card.personalGrowth[orientation];

  const additionalGuidance = `${coreMeaning} ${growth}`;
  const reflectiveReminder =
    'Reflective Reminder: A Yes/No Tarot draw offers symbolic perspective to clarify your own intuition and priorities—it is not certainty or a substitute for personal judgment, medical, legal, or financial advice.';

  const shareText = [
    `ASTRO MILAAN — Yes/No Tarot Reading`,
    cleanQuestion ? `Question: "${cleanQuestion}"` : null,
    `Card Drawn: ${card.name} (${getCardOrientationLabel(orientation)})`,
    `Guidance Signal: ${mapping.answer}`,
    `Reason: ${mapping.reason}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    spreadType: 'yes-no',
    drawnAt: new Date().toISOString(),
    question: cleanQuestion,
    drawn: {
      card,
      orientation,
      positionKey: 'yes-no',
      positionTitle: 'Yes / No Guidance Card',
      positionPrompt: 'Curated symbolic perspective for your specific question',
    },
    answer: mapping.answer,
    reason: mapping.reason,
    additionalGuidance,
    reflectionQuestion: card.reflectionQuestion,
    reflectiveReminder,
    shareText,
  };
}
