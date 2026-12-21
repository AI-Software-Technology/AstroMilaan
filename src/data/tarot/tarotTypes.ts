/**
 * ASTRO MILAAN — Tarot Module Core Types, Route Parser, Spread Metadata & Educational Content
 *
 * Pure TypeScript module (zero React or image-module imports) so Express SSR SEO
 * and Sitemap generators can safely import Tarot route and metadata definitions.
 */

export type TarotArcana = 'Major Arcana' | 'Minor Arcana';
export type TarotSuit = 'Wands' | 'Cups' | 'Swords' | 'Pentacles';
export type TarotElement = 'Fire' | 'Water' | 'Air' | 'Earth' | 'Spirit';
export type TarotOrientation = 'upright' | 'reversed';

export type YesNoAnswer =
  | 'Yes'
  | 'No'
  | 'Maybe / Wait'
  | 'Unclear – Reflect Further';

export type TarotReadingMode =
  | 'one-card'
  | 'three-card'
  | 'love'
  | 'yes-no';

export type LoveQuestionCategory =
  | 'Current Relationship'
  | 'New Love'
  | 'Marriage and Commitment'
  | 'Feelings and Emotions'
  | 'Relationship Challenges'
  | 'Relationship Growth'
  | 'Self-Love';

export const LOVE_QUESTION_CATEGORIES: LoveQuestionCategory[] = [
  'Current Relationship',
  'New Love',
  'Marriage and Commitment',
  'Feelings and Emotions',
  'Relationship Challenges',
  'Relationship Growth',
  'Self-Love',
];

export interface TarotFaqItem {
  question: string;
  answer: string;
}

export interface TarotCardYesNoMapping {
  upright: {
    answer: YesNoAnswer;
    reason: string;
  };
  reversed: {
    answer: YesNoAnswer;
    reason: string;
  };
}

export interface TarotCard {
  id: string;
  slug: string;
  name: string;
  number: number; // 0-21 for Major Arcana, 1-14 for Minor Arcana
  romanNumeral: string;
  arcana: TarotArcana;
  suit: TarotSuit | null;
  element: TarotElement;
  astrologyAssociation: string;
  artworkMotif: string;
  shortDescription: string;
  symbolism: string;
  uprightMeaning: string;
  reversedMeaning: string;
  loveMeaning: {
    upright: string;
    reversed: string;
  };
  careerMeaning: {
    upright: string;
    reversed: string;
  };
  financeMeaning: {
    upright: string;
    reversed: string;
  };
  personalGrowth: {
    upright: string;
    reversed: string;
  };
  reflectionQuestion: string;
  keywords: {
    upright: string[];
    reversed: string[];
  };
  yesNo: TarotCardYesNoMapping;
  relatedCardSlugs: string[];
  faqs: TarotFaqItem[];
}

export type TarotRouteView =
  | 'landing'
  | 'one-card'
  | 'three-card'
  | 'love'
  | 'yes-no'
  | 'library'
  | 'card-detail'
  | 'invalid';

export interface TarotRouteState {
  isActive: boolean;
  view: TarotRouteView;
  cardSlug: string | null;
  rawPath: string;
}

export const DEFAULT_TAROT_ROUTE: TarotRouteState = {
  isActive: false,
  view: 'landing',
  cardSlug: null,
  rawPath: '/tarot',
};

export const TAROT_ARTWORK_PATHS = {
  heroBanner: '/images/tarot_hero_banner.jpg',
  oneCard: '/images/tarot_spread_one_card.jpg',
  threeCard: '/images/tarot_spread_three_card.jpg',
  loveReading: '/images/tarot_spread_love.jpg',
  yesNo: '/images/tarot_spread_yes_no.jpg',
  cardBack: '/images/tarot_card_back.jpg',
} as const;

export interface TarotReadingOptionMeta {
  id: TarotReadingMode;
  title: string;
  subtitle: string;
  description: string;
  cardCountLabel: string;
  route: string;
  imagePath: string;
  imageAlt: string;
}

export const TAROT_READING_OPTIONS: TarotReadingOptionMeta[] = [
  {
    id: 'one-card',
    title: 'One Card Reading',
    subtitle: 'Daily clarity & immediate focus',
    description:
      'Draw a single card from the shuffled 78-card deck to illuminate today’s core theme across love, career, finances, and personal growth.',
    cardCountLabel: '1 Card · Quick Reflection',
    route: '/tarot/one-card-reading',
    imagePath: TAROT_ARTWORK_PATHS.oneCard,
    imageAlt: 'Single golden Tarot card illustration with celestial starburst on warm parchment',
  },
  {
    id: 'three-card',
    title: 'Three Card Reading',
    subtitle: 'Past, Present & Future trajectory',
    description:
      'Explore what shaped your situation, what is unfolding right now, and which possibilities lie ahead through a classic three-card timeline spread.',
    cardCountLabel: '3 Cards · Past · Present · Future',
    route: '/tarot/three-card-reading',
    imagePath: TAROT_ARTWORK_PATHS.threeCard,
    imageAlt: 'Three golden Tarot cards aligned beneath waxing moon, full sun, and crescent motifs',
  },
  {
    id: 'love',
    title: 'Love Card Reading',
    subtitle: 'Emotional clarity & relationship guidance',
    description:
      'Reflect on your emotional energy, the heart of your relationship or love situation, and grounded communication guidance for your next step.',
    cardCountLabel: '3 Cards · Heart & Partnership',
    route: '/tarot/love-reading',
    imagePath: TAROT_ARTWORK_PATHS.loveReading,
    imageAlt: 'Two golden chalices entwined with roses beside three Tarot cards on warm ivory parchment',
  },
  {
    id: 'yes-no',
    title: 'Yes/No Card Reading',
    subtitle: 'Focused discernment for one clear question',
    description:
      'Ask a direct question and draw one card backed by a documented, card-specific 78-card Yes, No, Maybe/Wait, or Reflect Further framework.',
    cardCountLabel: '1 Card · Curated Yes/No Matrix',
    route: '/tarot/yes-no-reading',
    imagePath: TAROT_ARTWORK_PATHS.yesNo,
    imageAlt: 'Balanced golden scales with solar and lunar emblems above an illuminated Tarot card',
  },
];

export interface TarotEducationalTopic {
  id: string;
  number: string;
  title: string;
  summary: string;
  body: string;
}

/**
 * Original ASTRO MILAAN educational guide covering all 13 Tarot foundations (Phase 8).
 */
export const TAROT_EDUCATIONAL_TOPICS: TarotEducationalTopic[] = [
  {
    id: 'how-to-read',
    number: '01',
    title: 'How to Read Tarot Cards',
    summary: 'Approaching Tarot as a structured mirror for intuition, symbolism, and thoughtful decision-making.',
    body:
      'Reading Tarot begins with stillness and clear intention. Rather than searching for fixed fate, observe the card’s symbols, posture, elements, and emotional tone, then connect those motifs to the real circumstances of your question. Traditional meanings offer a reliable anchor, while your lived context reveals which detail matters most right now.',
  },
  {
    id: 'major-arcana',
    number: '02',
    title: 'What Are Major Arcana Cards?',
    summary: '22 archetypal milestones tracing the human journey from new beginnings to integration.',
    body:
      'The 22 Major Arcana cards—numbered 0 (The Fool) through XXI (The World)—represent pivotal life chapters, inner awakenings, ethical turning points, and enduring lessons. When Major Arcana cards dominate a spread, they signal that a situation carries deeper personal significance beyond routine day-to-day habits.',
  },
  {
    id: 'minor-arcana',
    number: '03',
    title: 'What Are Minor Arcana Cards?',
    summary: '56 cards capturing everyday choices, relationships, creative effort, thoughts, and material stewardship.',
    body:
      'The 56 Minor Arcana cards are organized into four suits of fourteen cards each—Ace through Ten plus Page, Knight, Queen, and King. They illuminate practical situations you can actively influence: conversations, workplace milestones, emotional boundaries, financial habits, and daily attitudes.',
  },
  {
    id: 'major-vs-minor',
    number: '04',
    title: 'Difference Between Major and Minor Arcana',
    summary: 'Understanding long-horizon life themes alongside actionable day-to-day dynamics.',
    body:
      'Think of the Major Arcana as the overarching chapters of a biography and the Minor Arcana as the scenes within each chapter. Major Arcana cards ask what larger lesson or identity shift is unfolding, while Minor Arcana cards show the specific habits, feelings, or conversations shaping your immediate week or month.',
  },
  {
    id: 'four-suits',
    number: '05',
    title: 'The Four Minor Arcana Suits',
    summary: 'How Wands, Cups, Swords, and Pentacles map the four dimensions of human experience.',
    body:
      'Each Minor Arcana suit pairs with one classical element—Fire (Wands), Water (Cups), Air (Swords), and Earth (Pentacles). Noticing which suit appears most frequently in a multi-card reading immediately highlights whether your situation calls for bold initiative, emotional empathy, clear analysis, or grounded practical action.',
  },
  {
    id: 'suit-wands',
    number: '06',
    title: 'Wands – Fire Element',
    summary: 'Inspiration, willpower, creative ambition, courage, and energetic momentum.',
    body:
      'Wands embody the spark of Fire: passion, enterprise, vision, and self-expression. Upright Wands encourage courageous action and authentic enthusiasm; reversed Wands invite you to check for burnout, scattered priorities, or impatience before pushing harder.',
  },
  {
    id: 'suit-cups',
    number: '07',
    title: 'Cups – Water Element',
    summary: 'Emotions, empathy, romantic bonds, artistic sensitivity, and intuitive flow.',
    body:
      'Cups carry the reflective depth of Water: love, belonging, compassion, grief, and inner peace. When Cups appear, pay attention to emotional honesty, listening with care, and how well you nourish both your own heart and your closest relationships.',
  },
  {
    id: 'suit-swords',
    number: '08',
    title: 'Swords – Air Element',
    summary: 'Clarity of thought, truth, communication, boundaries, and navigating mental friction.',
    body:
      'Swords reflect the sharpness of Air: intellect, discernment, speech, and courageous honesty. Because thoughts can clarify or wound depending on how they are held, Swords often highlight moments where objective truth, calm dialogue, or releasing overthinking brings relief.',
  },
  {
    id: 'suit-pentacles',
    number: '09',
    title: 'Pentacles – Earth Element',
    summary: 'Craftsmanship, financial steadiness, physical wellbeing, home life, and patient growth.',
    body:
      'Pentacles express the steady reliability of Earth: career craft, savings, health routines, generosity, and tangible results built over time. They remind you that meaningful security grows through consistent, mindful stewardship rather than overnight shortcuts.',
  },
  {
    id: 'upright-vs-reversed',
    number: '10',
    title: 'Upright vs Reversed Cards',
    summary: 'Why reversed cards signal inward reflection, timing delays, or subtle imbalance rather than bad luck.',
    body:
      'An upright card expresses its archetype openly in the outer world. A reversed card is never a curse or guarantee of misfortune—instead, it suggests energy turned inward, a lesson still maturing, an excess or blockage of the card’s trait, or an invitation to pause and reconsider your approach.',
  },
  {
    id: 'understanding-spreads',
    number: '11',
    title: 'Understanding Tarot Spreads',
    summary: 'How card positions create structure and turn individual symbols into a coherent story.',
    body:
      'A Tarot spread assigns a clear role to each drawn card—such as a single daily focus, a Past–Present–Future arc, or an emotional relationship mirror. Reading each card strictly within its position prevents vague generalizations and helps you apply the insight practically.',
  },
  {
    id: 'ask-good-question',
    number: '12',
    title: 'How to Ask a Good Tarot Question',
    summary: 'Framing open, self-empowering questions that invite clarity instead of fatalism.',
    body:
      'Tarot works best when your question centers on your own choices, growth, and awareness. Questions like “What should I understand about this career decision?” or “How can I communicate more openly in my relationship?” unlock far richer guidance than fatalistic questions that surrender personal agency.',
  },
  {
    id: 'interpret-multiple-cards',
    number: '13',
    title: 'How to Interpret Multiple Cards Together',
    summary: 'Synthesizing elemental balance, Arcana weight, and narrative flow across a spread.',
    body:
      'When reading three cards together, look first at the visual and elemental bridge between them: Are Fire and Air accelerating action, or are Water and Earth asking for patience? Notice whether a Major Arcana card anchors the spread, then trace how the Present card bridges lessons from the Past toward intentional choices for the Future.',
  },
];

export const TAROT_LANDING_FAQS: TarotFaqItem[] = [
  {
    question: 'Do I need an account or birth details to take a Tarot reading on ASTRO MILAAN?',
    answer:
      'No. All four ASTRO MILAAN Tarot spreads—One Card, Three Card, Love Reading, and Yes/No Reading—as well as the complete 78-card library are completely free to use immediately without login or birth details.',
  },
  {
    question: 'Does ASTRO MILAAN use the complete 78-card Tarot deck?',
    answer:
      'Yes. Every reading shuffles the full 78-card traditional deck comprising all 22 Major Arcana cards and all 56 Minor Arcana cards across Wands, Cups, Swords, and Pentacles, ensuring no duplicate cards appear within a single spread.',
  },
  {
    question: 'Are Tarot card readings guaranteed predictions of the future?',
    answer:
      'No. ASTRO MILAAN presents Tarot strictly as a contemplative tool for self-reflection, perspective, and mindful decision-making. Future-position cards highlight current trajectories and possibilities—never fixed fate—and Tarot is never a substitute for medical, legal, financial, or psychological professionals.',
  },
  {
    question: 'How does the Yes/No Tarot Reading determine its answer?',
    answer:
      'Rather than blindly treating every upright card as Yes and every reversed card as No, ASTRO MILAAN uses a documented, card-specific 78-card matrix where each card’s upright and reversed meanings map thoughtfully to Yes, No, Maybe / Wait, or Unclear – Reflect Further with a clear rationale.',
  },
  {
    question: 'What does it mean if I draw a reversed Tarot card?',
    answer:
      'A reversed card does not mean bad luck. It usually highlights an inward process, a subtle delay, an aspect asking for gentle recalibration, or an opportunity to release an unhelpful pattern before moving forward.',
  },
];
