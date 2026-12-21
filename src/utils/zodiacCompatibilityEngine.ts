/**
 * ASTRO MILAAN — Deterministic 144-Pair Sun Sign Compatibility Engine
 *
 * Evaluates all 12 × 12 = 144 zodiac sign pairs using transparent, rule-based
 * astrological principles:
 *  1. Zodiac aspect geometry (0°, 30°, 60°, 90°, 120°, 150°, 180°)
 *  2. Element harmony (Fire, Earth, Air, Water)
 *  3. Modality rhythm (Cardinal, Fixed, Mutable)
 *  4. Planetary rulership synergy (traditional/Vedic natural friendship)
 *  5. Polarity balance (Active Yang / Receptive Yin)
 *
 * Guarantees:
 *  - Zero randomness; identical inputs always return identical scores.
 *  - Strict score symmetry between (A, B) and (B, A) across all 6 scores.
 *  - Full same-sign (12 pairs) and cross-sign (132 pairs) original insights.
 *  - Transparent methodology basis without claiming scientific certainty.
 */

import { ZodiacSignSlug } from '../types';
import {
  CompatibilityElement,
  CompatibilityFaqItem,
  CompatibilityModality,
  ZodiacCompatibilityProfile,
  getZodiacCompatibilityProfile,
} from '../data/zodiacCompatibilityData';

export type ScoreBandKey = 'excellent' | 'strong' | 'balanced' | 'dynamic' | 'challenging';

export interface CompatibilityDimensionDetail {
  key: 'love' | 'sexual' | 'friendship' | 'communication' | 'emotional';
  label: string;
  score: number;
  bandLabel: string;
  summary: string;
  narrative: string;
}

export interface SunSignPairCompatibility {
  sign1: ZodiacCompatibilityProfile;
  sign2: ZodiacCompatibilityProfile;
  isSameSign: boolean;
  aspectDegrees: 0 | 30 | 60 | 90 | 120 | 150 | 180;
  aspectName: string;
  aspectSummary: string;
  elementPairLabel: string;
  modalityPairLabel: string;
  overallScore: number;
  scoreBandKey: ScoreBandKey;
  scoreBandLabel: string;
  loveScore: number;
  sexualScore: number;
  friendshipScore: number;
  communicationScore: number;
  emotionalScore: number;
  shortOverview: string;
  dimensions: CompatibilityDimensionDetail[];
  strengths: string[];
  challenges: string[];
  tips: string[];
  howToImprove: string[];
  methodologyBasis: string;
  seoTitle: string;
  seoDescription: string;
  faqs: CompatibilityFaqItem[];
}

export interface ScoringBandMeta {
  key: ScoreBandKey;
  label: string;
  range: string;
  summary: string;
}

export const COMPATIBILITY_SCORING_BANDS: ScoringBandMeta[] = [
  {
    key: 'excellent',
    label: 'Natural Harmony',
    range: '84% – 96%',
    summary: 'Effortless instinctive rapport across core elements and shared outlook.',
  },
  {
    key: 'strong',
    label: 'Strong Match',
    range: '72% – 83%',
    summary: 'Warm alignment with complementary strengths that support long-term growth.',
  },
  {
    key: 'balanced',
    label: 'Balanced Potential',
    range: '60% – 71%',
    summary: 'Meaningful attraction paired with distinct rhythms that reward clear dialogue.',
  },
  {
    key: 'dynamic',
    label: 'Dynamic Contrast',
    range: '48% – 59%',
    summary: 'High-energy differences that spark growth when met with patience and respect.',
  },
  {
    key: 'challenging',
    label: 'Mindful Adjustment',
    range: '35% – 47%',
    summary: 'Contrasting instincts requiring deliberate empathy, pacing, and shared boundaries.',
  },
];

export function getScoreBand(score: number): ScoringBandMeta {
  if (score >= 84) return COMPATIBILITY_SCORING_BANDS[0];
  if (score >= 72) return COMPATIBILITY_SCORING_BANDS[1];
  if (score >= 60) return COMPATIBILITY_SCORING_BANDS[2];
  if (score >= 48) return COMPATIBILITY_SCORING_BANDS[3];
  return COMPATIBILITY_SCORING_BANDS[4];
}

function clampScore(value: number): number {
  return Math.max(36, Math.min(96, Math.round(value)));
}

/**
 * Shortest zodiac wheel angular distance between two signs (0..180 in 30° increments).
 * Symmetric for (a, b) and (b, a).
 */
export function computeAspectDegrees(idx1: number, idx2: number): 0 | 30 | 60 | 90 | 120 | 150 | 180 {
  const diff = Math.abs(idx1 - idx2);
  const steps = Math.min(diff, 12 - diff);
  return (steps * 30) as 0 | 30 | 60 | 90 | 120 | 150 | 180;
}

interface AspectRule {
  name: string;
  shortDesc: string;
  base: {
    love: number;
    sexual: number;
    friendship: number;
    communication: number;
    emotional: number;
  };
}

const ASPECT_RULES: Record<0 | 30 | 60 | 90 | 120 | 150 | 180, AspectRule> = {
  0: {
    name: 'Conjunction (Same Sign · 0°)',
    shortDesc: 'Mirrored instincts, immediate familiarity, and amplified shared habits.',
    base: { love: 78, sexual: 80, friendship: 82, communication: 80, emotional: 79 },
  },
  30: {
    name: 'Semi-Sextile (Adjacent Signs · 30°)',
    shortDesc: 'Adjacent zodiac perspectives that teach patience, nuance, and steady curiosity.',
    base: { love: 61, sexual: 63, friendship: 65, communication: 60, emotional: 59 },
  },
  60: {
    name: 'Sextile (Harmonious Opportunity · 60°)',
    shortDesc: 'Easy cooperative energy where differences refresh rather than divide.',
    base: { love: 83, sexual: 81, friendship: 88, communication: 86, emotional: 80 },
  },
  90: {
    name: 'Square (Dynamic Friction · 90°)',
    shortDesc: 'High-voltage momentum and differing styles that invite conscious compromise.',
    base: { love: 59, sexual: 74, friendship: 58, communication: 56, emotional: 54 },
  },
  120: {
    name: 'Trine (Same-Element Flow · 120°)',
    shortDesc: 'Natural elemental resonance that makes understanding and support feel intuitive.',
    base: { love: 89, sexual: 86, friendship: 90, communication: 87, emotional: 88 },
  },
  150: {
    name: 'Quincunx (Creative Adjustment · 150°)',
    shortDesc: 'Unexpected fascination between distinct worlds requiring intentional translation.',
    base: { love: 57, sexual: 66, friendship: 60, communication: 55, emotional: 56 },
  },
  180: {
    name: 'Opposition (Magnetic Polarity · 180°)',
    shortDesc: 'Complementary opposites that attract powerfully and balance each other’s blind spots.',
    base: { love: 81, sexual: 88, friendship: 77, communication: 76, emotional: 75 },
  },
};

type ElementPairCategory =
  | 'same_fire'
  | 'same_earth'
  | 'same_air'
  | 'same_water'
  | 'fire_air'
  | 'earth_water'
  | 'fire_earth'
  | 'air_water'
  | 'fire_water'
  | 'earth_air';

function getElementPairCategory(e1: CompatibilityElement, e2: CompatibilityElement): ElementPairCategory {
  if (e1 === e2) {
    return `same_${e1.toLowerCase()}` as ElementPairCategory;
  }
  const pair = [e1, e2].sort().join('_');
  switch (pair) {
    case 'Air_Fire':
      return 'fire_air';
    case 'Earth_Water':
      return 'earth_water';
    case 'Earth_Fire':
      return 'fire_earth';
    case 'Air_Water':
      return 'air_water';
    case 'Fire_Water':
      return 'fire_water';
    default:
      return 'earth_air';
  }
}

const ELEMENT_ADJUSTMENTS: Record<
  ElementPairCategory,
  {
    label: string;
    dynamic: string;
    delta: { love: number; sexual: number; friendship: number; communication: number; emotional: number };
  }
> = {
  same_fire: {
    label: 'Fire + Fire',
    dynamic: 'Vibrant warmth, mutual courage, and infectious enthusiasm that benefits from mindful cooling pauses.',
    delta: { love: 4, sexual: 7, friendship: 5, communication: 2, emotional: -1 },
  },
  same_earth: {
    label: 'Earth + Earth',
    dynamic: 'Dependable steadiness, shared practicality, and enduring devotion rooted in everyday reliability.',
    delta: { love: 4, sexual: 2, friendship: 4, communication: 3, emotional: 5 },
  },
  same_air: {
    label: 'Air + Air',
    dynamic: 'Effortless conversation, witty curiosity, and mutual respect for mental freedom and ideas.',
    delta: { love: 2, sexual: 1, friendship: 6, communication: 7, emotional: -1 },
  },
  same_water: {
    label: 'Water + Water',
    dynamic: 'Profound empathy, unspoken intuition, and heartfelt sanctuary when clear boundaries are honored.',
    delta: { love: 5, sexual: 5, friendship: 2, communication: 1, emotional: 7 },
  },
  fire_air: {
    label: 'Fire + Air',
    dynamic: 'Air fuels Fire’s inspiration while Fire gives Air’s ideas lively warmth and confident momentum.',
    delta: { love: 4, sexual: 5, friendship: 6, communication: 6, emotional: 1 },
  },
  earth_water: {
    label: 'Earth + Water',
    dynamic: 'Earth steadies Water’s deep feelings while Water brings tenderness and emotional richness to Earth.',
    delta: { love: 5, sexual: 4, friendship: 3, communication: 2, emotional: 7 },
  },
  fire_earth: {
    label: 'Fire + Earth',
    dynamic: 'Fire inspires bold movement while Earth turns vision into tangible stability—best with paced respect.',
    delta: { love: -1, sexual: 3, friendship: 0, communication: -2, emotional: -1 },
  },
  air_water: {
    label: 'Air + Water',
    dynamic: 'Air brings thoughtful clarity and Water brings intuitive heart; translating feelings into words bridges the gap.',
    delta: { love: -1, sexual: 0, friendship: 2, communication: 0, emotional: -3 },
  },
  fire_water: {
    label: 'Fire + Water',
    dynamic: 'Steam-and-spark chemistry: intense passion and deep feeling that thrive when gentleness tempers urgency.',
    delta: { love: 0, sexual: 6, friendship: -2, communication: -3, emotional: -2 },
  },
  earth_air: {
    label: 'Earth + Air',
    dynamic: 'Grounded execution meets inventive curiosity; complementary teamwork emerges when neither dismisses the other’s pace.',
    delta: { love: -2, sexual: -2, friendship: 1, communication: 1, emotional: -2 },
  },
};

function getModalityAdjustment(m1: CompatibilityModality, m2: CompatibilityModality): {
  label: string;
  note: string;
  delta: { love: number; sexual: number; friendship: number; communication: number; emotional: number };
} {
  if (m1 === m2) {
    if (m1 === 'Cardinal') {
      return {
        label: 'Cardinal + Cardinal',
        note: 'Two natural initiators who accomplish much together when leadership is shared intentionally.',
        delta: { love: 0, sexual: 2, friendship: 0, communication: -1, emotional: -1 },
      };
    }
    if (m1 === 'Fixed') {
      return {
        label: 'Fixed + Fixed',
        note: 'Extraordinary loyalty and staying power paired with strong wills that soften through patience.',
        delta: { love: 2, sexual: 3, friendship: -1, communication: -2, emotional: 2 },
      };
    }
    return {
      label: 'Mutable + Mutable',
      note: 'Highly adaptable, curious, and flexible partners who flourish when anchor routines stay clear.',
      delta: { love: 1, sexual: 0, friendship: 4, communication: 4, emotional: 0 },
    };
  }

  const pair = [m1, m2].sort().join('_');
  if (pair === 'Cardinal_Fixed') {
    return {
      label: 'Cardinal + Fixed',
      note: 'Initiative meets persistence—one sparks direction while the other sustains lasting structure.',
      delta: { love: 2, sexual: 2, friendship: 1, communication: 0, emotional: 2 },
    };
  }
  if (pair === 'Cardinal_Mutable') {
    return {
      label: 'Cardinal + Mutable',
      note: 'Decisive leadership harmonizes with agile adaptability, keeping plans lively and responsive.',
      delta: { love: 2, sexual: 1, friendship: 3, communication: 3, emotional: 1 },
    };
  }
  return {
    label: 'Fixed + Mutable',
    note: 'Steady devotion meets refreshing flexibility—grounding meets open-minded perspective.',
    delta: { love: 2, sexual: 1, friendship: 2, communication: 2, emotional: 2 },
  };
}

type PlanetKey = ZodiacCompatibilityProfile['rulingPlanetKey'];

/**
 * Symmetric natural planetary synergy matrix based on classical Vedic/traditional
 * planetary affinity (Naisargika Maitri averaged symmetrically for pair evaluation).
 */
const PLANET_FRIENDS: Record<PlanetKey, PlanetKey[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

const PLANET_ENEMIES: Record<PlanetKey, PlanetKey[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

function getPlanetarySynergy(p1: PlanetKey, p2: PlanetKey): {
  label: string;
  delta: { love: number; sexual: number; friendship: number; communication: number; emotional: number };
} {
  if (p1 === p2) {
    return {
      label: `Shared planetary ruler (${p1})`,
      delta: { love: 3, sexual: 2, friendship: 3, communication: 3, emotional: 3 },
    };
  }
  const p1LikesP2 = PLANET_FRIENDS[p1].includes(p2) ? 1 : PLANET_ENEMIES[p1].includes(p2) ? -1 : 0;
  const p2LikesP1 = PLANET_FRIENDS[p2].includes(p1) ? 1 : PLANET_ENEMIES[p2].includes(p1) ? -1 : 0;
  const sum = p1LikesP2 + p2LikesP1; // -2 .. +2 (strictly symmetric)

  // Classic Venus-Mars romantic spark bonus (strictly symmetric)
  const isVenusMars = (p1 === 'Venus' && p2 === 'Mars') || (p1 === 'Mars' && p2 === 'Venus');
  const sparkBonus = isVenusMars ? 5 : 0;

  if (sum >= 2) {
    return {
      label: `Mutual planetary harmony (${p1} & ${p2})`,
      delta: { love: 4 + sparkBonus, sexual: 3 + sparkBonus, friendship: 4, communication: 4, emotional: 4 },
    };
  }
  if (sum === 1) {
    return {
      label: `Supportive planetary blend (${p1} & ${p2})`,
      delta: { love: 2 + sparkBonus, sexual: 2 + sparkBonus, friendship: 3, communication: 2, emotional: 2 },
    };
  }
  if (sum === 0) {
    return {
      label: `Balanced planetary contrast (${p1} & ${p2})`,
      delta: { love: sparkBonus > 0 ? 3 : 0, sexual: sparkBonus, friendship: 1, communication: 0, emotional: 0 },
    };
  }
  if (sum === -1) {
    return {
      label: `Distinct planetary tempos (${p1} & ${p2})`,
      delta: { love: -2 + sparkBonus, sexual: sparkBonus > 0 ? 3 : -1, friendship: -1, communication: -2, emotional: -2 },
    };
  }
  return {
    label: `Contrasting planetary drives (${p1} & ${p2})`,
    delta: { love: -4, sexual: -1, friendship: -3, communication: -3, emotional: -4 },
  };
}

function buildPairStrengths(
  s1: ZodiacCompatibilityProfile,
  s2: ZodiacCompatibilityProfile,
  aspectDegrees: 0 | 30 | 60 | 90 | 120 | 150 | 180,
  elementCat: ElementPairCategory
): string[] {
  if (s1.slug === s2.slug) {
    return [
      `Instant instinctive understanding: both ${s1.name} partners recognize each other’s ${s1.element.toLowerCase()} pace, priorities, and humor without lengthy explanation.`,
      `Shared ${s1.rulingPlanet} energy fuels natural teamwork around ${s1.coreTraits[0].toLowerCase()} and ${s1.coreTraits[1].toLowerCase()} goals.`,
      `Mutual alignment in love language—both naturally value ${s1.loveLanguage.toLowerCase()}`,
      `Strong emotional recognition that makes building a familiar, supportive rhythm feel effortless.`,
    ];
  }

  const aspectStrength: Record<0 | 30 | 60 | 90 | 120 | 150 | 180, string> = {
    0: `Deep recognition of shared ${s1.element} instincts and values.`,
    30: `Adjacent zodiac wisdom: ${s1.name} and ${s2.name} expand each other’s perspective by combining ${s1.coreTraits[0].toLowerCase()} initiative with ${s2.coreTraits[0].toLowerCase()} poise.`,
    60: `Cooperative 60° Sextile flow makes teamwork, friendship, and open-hearted problem-solving feel refreshingly natural between ${s1.name} and ${s2.name}.`,
    90: `High-energy 90° Square momentum keeps ${s1.name} and ${s2.name} engaged, ambitious, and rarely bored when they channel contrast into shared goals.`,
    120: `Harmonious 120° Trine resonance gives ${s1.name} and ${s2.name} an intuitive sense of belonging and effortless emotional support.`,
    150: `Intriguing 150° Quincunx curiosity encourages ${s1.name} and ${s2.name} to learn new relational skills that neither sign develops alone.`,
    180: `Magnetic 180° Opposition polarity creates unmistakable attraction as ${s1.name}’s ${s1.coreTraits[0].toLowerCase()} nature balances ${s2.name}’s ${s2.coreTraits[0].toLowerCase()} strengths.`,
  };

  return [
    aspectStrength[aspectDegrees],
    `${ELEMENT_ADJUSTMENTS[elementCat].label} synergy: ${ELEMENT_ADJUSTMENTS[elementCat].dynamic}`,
    `${s1.name} brings ${s1.coreTraits.slice(0, 2).join(' and ').toLowerCase()} warmth, while ${s2.name} contributes ${s2.coreTraits.slice(0, 2).join(' and ').toLowerCase()} presence.`,
    `Complementary planetary gifts from ${s1.rulingPlanet} and ${s2.rulingPlanet} enrich how the couple handles affection, planning, and everyday life.`,
  ];
}

function buildPairChallenges(
  s1: ZodiacCompatibilityProfile,
  s2: ZodiacCompatibilityProfile,
  aspectDegrees: 0 | 30 | 60 | 90 | 120 | 150 | 180
): string[] {
  if (s1.slug === s2.slug) {
    return [
      `Mirrored blind spots: when both ${s1.name} partners feel stressed at the same time, shared ${s1.modality.toLowerCase()} habits can intensify rather than balance each other.`,
      `Conflict rhythm can double up—${s1.conflictStyle}`,
      `Risk of falling into overly predictable patterns unless both partners intentionally welcome fresh perspectives.`,
      `Competing for the same role in decision-making unless responsibilities are divided thoughtfully.`,
    ];
  }

  const paceNote =
    s1.element === s2.element
      ? `Sharing the ${s1.element} element creates easy rapport, yet both partners may overlook practical or emotional details outside their shared comfort zone.`
      : `${s1.name} approaches intimacy through ${s1.element} instincts (${s1.emotionalStyle.split(';')[0].toLowerCase()}), while ${s2.name} processes life through ${s2.element} lenses (${s2.emotionalStyle.split(';')[0].toLowerCase()}).`;

  const aspectChallenge =
    aspectDegrees === 90 || aspectDegrees === 150
      ? `Because ${s1.name} and ${s2.name} sit in a ${ASPECT_RULES[aspectDegrees].name.split(' ')[0]} angle, assumptions left unspoken can escalate into avoidable misunderstandings.`
      : aspectDegrees === 180
      ? `Polar-opposite instincts can feel exhilarating during romance yet turn into tug-of-war debates if either partner insists their way is the only right way.`
      : `Even with warm rapport, differing ${s1.modality} and ${s2.modality} pacing can surface during major commitments or stressful weeks.`;

  return [
    paceNote,
    aspectChallenge,
    `Communication contrast: ${s1.name} tends to be ${s1.communicationStyle.toLowerCase()} Meanwhile, ${s2.name} is ${s2.communicationStyle.toLowerCase()}`,
    `Different comfort zones around conflict require conscious patience so neither partner feels rushed or unheard.`,
  ];
}

function buildPairTips(
  s1: ZodiacCompatibilityProfile,
  s2: ZodiacCompatibilityProfile
): string[] {
  if (s1.slug === s2.slug) {
    return [
      `Take turns leading plans and listening first so both ${s1.name} voices feel equally honored.`,
      `Introduce deliberate balance—pair ${s1.name}’s favorite rituals with new experiences outside your shared routine.`,
      `Pause briefly during disagreements before reacting in mirror image; humor restores warmth quickly.`,
      `Keep appreciating the everyday gestures that first drew you to each other’s ${s1.coreTraits[0].toLowerCase()} spirit.`,
    ];
  }

  return [
    `Honor ${s1.name}’s need for ${s1.partnerNeeds.toLowerCase()} while meeting ${s2.name}’s need for ${s2.partnerNeeds.toLowerCase()}`,
    `Translate affection across love languages: blend ${s1.name}’s preference for ${s1.loveLanguage.toLowerCase()} with ${s2.name}’s love of ${s2.loveLanguage.toLowerCase()}`,
    `Agree on a calm check-in ritual during stressful weeks rather than expecting the other sign to guess unspoken feelings.`,
    `Celebrate what ${s2.name}’s ${s2.element} perspective adds to ${s1.name}’s ${s1.element} worldview instead of treating difference as resistance.`,
  ];
}

function buildHowToImprove(
  s1: ZodiacCompatibilityProfile,
  s2: ZodiacCompatibilityProfile,
  aspectDegrees: 0 | 30 | 60 | 90 | 120 | 150 | 180
): string[] {
  return [
    `Align weekly rhythm: set aside uninterrupted time that satisfies ${s1.name}’s ${s1.modality.toLowerCase()} drive and ${s2.name}’s ${s2.modality.toLowerCase()} comfort.`,
    `Practice reflective listening: summarize what ${s2.name} actually meant before offering ${s1.name}’s instinctive reaction—especially helpful in ${ASPECT_RULES[aspectDegrees].name.split(' ')[0].toLowerCase()} pairings.`,
    `Divide shared decisions by natural strength: lean on ${s1.rulingPlanet} qualities where bold clarity helps, and ${s2.rulingPlanet} wisdom where steadiness or nuance shines.`,
    `Look beyond Sun signs for big life commitments: layer optional Vedic Moon sign insights below or review full birth charts before making major assumptions.`,
  ];
}

/**
 * Deterministic Sun Sign Compatibility calculation for any of the 144 pairs.
 */
export function calculateSunSignCompatibility(
  sign1Slug: ZodiacSignSlug,
  sign2Slug: ZodiacSignSlug
): SunSignPairCompatibility {
  const s1 = getZodiacCompatibilityProfile(sign1Slug);
  const s2 = getZodiacCompatibilityProfile(sign2Slug);
  const isSameSign = s1.slug === s2.slug;

  const aspectDegrees = computeAspectDegrees(s1.index, s2.index);
  const aspectRule = ASPECT_RULES[aspectDegrees];
  const elementCat = getElementPairCategory(s1.element, s2.element);
  const elementRule = ELEMENT_ADJUSTMENTS[elementCat];
  const modalityRule = getModalityAdjustment(s1.modality, s2.modality);
  const planetRule = getPlanetarySynergy(s1.rulingPlanetKey, s2.rulingPlanetKey);

  // Strictly symmetric score calculations
  const loveScore = clampScore(
    aspectRule.base.love + elementRule.delta.love + modalityRule.delta.love + planetRule.delta.love
  );
  const sexualScore = clampScore(
    aspectRule.base.sexual + elementRule.delta.sexual + modalityRule.delta.sexual + planetRule.delta.sexual
  );
  const friendshipScore = clampScore(
    aspectRule.base.friendship + elementRule.delta.friendship + modalityRule.delta.friendship + planetRule.delta.friendship
  );
  const communicationScore = clampScore(
    aspectRule.base.communication +
      elementRule.delta.communication +
      modalityRule.delta.communication +
      planetRule.delta.communication
  );
  const emotionalScore = clampScore(
    aspectRule.base.emotional + elementRule.delta.emotional + modalityRule.delta.emotional + planetRule.delta.emotional
  );

  // Weighted composite overall score (Love 25%, Emotional 25%, Communication 20%, Friendship 15%, Chemistry 15%)
  const overallScore = clampScore(
    loveScore * 0.25 +
      emotionalScore * 0.25 +
      communicationScore * 0.2 +
      friendshipScore * 0.15 +
      sexualScore * 0.15
  );
  const overallBand = getScoreBand(overallScore);

  const shortOverview = isSameSign
    ? `Two ${s1.name} partners share a ${overallScore}% overall compatibility match (${overallBand.label}). Sharing the ${s1.element} element and ${s1.rulingPlanet} rulership creates immediate mutual recognition, warm loyalty, and shared instincts—flourishing most when both partners invite balanced perspective during tense moments.`
    : `${s1.name} and ${s2.name} share a ${overallScore}% overall compatibility match (${overallBand.label}), shaped by their ${elementRule.label} elemental interplay and ${aspectRule.name.split(' ')[0]} zodiac relationship. When ${s1.name}’s ${s1.coreTraits[0].toLowerCase()} spirit meets ${s2.name}’s ${s2.coreTraits[0].toLowerCase()} nature, the bond blends distinct gifts with rewarding opportunities for mutual understanding.`;

  const dimensions: CompatibilityDimensionDetail[] = [
    {
      key: 'love',
      label: 'Love Compatibility',
      score: loveScore,
      bandLabel: getScoreBand(loveScore).label,
      summary: isSameSign
        ? `Shared ${s1.name} devotion makes romantic expectations feel intuitive and heartfelt.`
        : `${s1.name}’s ${s1.rulingPlanet}-guided heart meets ${s2.name}’s ${s2.rulingPlanet}-toned affection.`,
      narrative: isSameSign
        ? `In romance, ${s1.name} and ${s2.name} naturally speak the same language of care—valuing ${s1.loveLanguage.toLowerCase()} Because both partners understand what makes the other feel cherished, affection builds sincerely; keeping romance fresh simply requires intentional variety.`
        : `${s1.name} brings ${s1.heroTagline.toLowerCase()} Meanwhile, ${s2.name} offers ${s2.heroTagline.toLowerCase()} Together, their ${elementRule.label} dynamic produces ${getScoreBand(loveScore).label.toLowerCase()} romantic potential when both partners appreciate each other’s distinct style of devotion.`,
    },
    {
      key: 'sexual',
      label: 'Sexual Compatibility',
      score: sexualScore,
      bandLabel: getScoreBand(sexualScore).label,
      summary: `Romantic chemistry shaped by ${s1.polarity.split(' ')[0]} & ${s2.polarity.split(' ')[0]} polarity and ${s1.rulingPlanet}–${s2.rulingPlanet} energy.`,
      narrative: isSameSign
        ? `Physical chemistry between two ${s1.name} partners feels comfortable, instinctive, and warmly synchronized. Because both share the same ${s1.element} tempo, intimacy thrives on emotional trust and playful curiosity rather than guesswork.`
        : `Romantic passion between ${s1.name} and ${s2.name} draws vitality from their ${aspectRule.name.split(' ')[0].toLowerCase()} spark and ${elementRule.label} contrast. ${
            sexualScore >= 78
              ? 'Mutual attraction tends to feel vivid and magnetic, especially when emotional trust and playful openness stay present.'
              : 'Chemistry deepens steadily over time as both partners learn each other’s pace, comfort cues, and preferred ways of building closeness.'
          }`,
    },
    {
      key: 'friendship',
      label: 'Friendship Compatibility',
      score: friendshipScore,
      bandLabel: getScoreBand(friendshipScore).label,
      summary: `Day-to-day camaraderie, shared humor, and mutual backing across ${modalityRule.label}.`,
      narrative: isSameSign
        ? `As friends and companions, two ${s1.name} individuals enjoy easy laughter, shared tastes, and loyal backing. ${modalityRule.note}`
        : `${s1.name} and ${s2.name} build camaraderie through ${modalityRule.label} teamwork: ${modalityRule.note} ${
            friendshipScore >= 75
              ? `Shared curiosity and loyalty make it easy for ${s1.name} and ${s2.name} to stay genuine best friends even through busy seasons.`
              : `Investing in shared hobbies and relaxed social time helps ${s1.name} and ${s2.name} turn differing habits into rewarding companionship.`
          }`,
    },
    {
      key: 'communication',
      label: 'Communication Compatibility',
      score: communicationScore,
      bandLabel: getScoreBand(communicationScore).label,
      summary: `Dialogue rhythm bridging ${s1.name}’s ${s1.element} mind and ${s2.name}’s ${s2.element} perspective.`,
      narrative: isSameSign
        ? `${s1.name} partners rarely struggle to read each other’s tone: both communicate in a way that is ${s1.communicationStyle.toLowerCase()} Staying mindful to pause and listen fully keeps everyday conversations constructive.`
        : `${s1.name} communicates in a way that is ${s1.communicationStyle.toLowerCase()} By contrast, ${s2.name} is ${s2.communicationStyle.toLowerCase()} ${
            communicationScore >= 75
              ? 'Ideas and feelings flow smoothly between them, making problem-solving and future planning notably collaborative.'
              : 'Taking an extra beat to clarify tone and intention turns potential friction into respectful, honest understanding.'
          }`,
    },
    {
      key: 'emotional',
      label: 'Emotional Compatibility',
      score: emotionalScore,
      bandLabel: getScoreBand(emotionalScore).label,
      summary: `Inner trust, vulnerability, and emotional safety across ${elementRule.label}.`,
      narrative: isSameSign
        ? `Emotionally, two ${s1.name} partners share a deeply familiar inner landscape: ${s1.emotionalStyle} Mutual empathy comes readily as long as both remember to offer calm steadiness when moods run high.`
        : `${s1.name}’s emotional nature is ${s1.emotionalStyle.toLowerCase()} ${s2.name}’s emotional rhythm is ${s2.emotionalStyle.toLowerCase()} ${
            emotionalScore >= 75
              ? 'This pairing fosters sincere emotional security where both partners feel seen, respected, and safe to be authentic.'
              : 'Emotional intimacy grows strongest when both partners name their needs kindly rather than expecting automatic mind-reading.'
          }`,
    },
  ];

  const strengths = buildPairStrengths(s1, s2, aspectDegrees, elementCat);
  const challenges = buildPairChallenges(s1, s2, aspectDegrees);
  const tips = buildPairTips(s1, s2);
  const howToImprove = buildHowToImprove(s1, s2, aspectDegrees);

  const methodologyBasis = `ASTRO MILAAN Sun Sign Compatibility Score (${overallScore}% — ${overallBand.label}) is derived deterministically from four classical Western & Vedic symbolic lenses: (1) ${aspectRule.name}, (2) ${elementRule.label} elemental affinity, (3) ${modalityRule.label} modality rhythm, and (4) ${planetRule.label}. Overall score weights Love (25%), Emotional Bond (25%), Communication (20%), Friendship (15%), and Romantic Chemistry (15%). Because Sun Sign compatibility is a traditional symbolic interpretation rather than a scientific prediction, use it for mindful self-reflection and pair it with Vedic birth-chart analysis for deeper personal context.`;

  const seoTitle = `${s1.name} and ${s2.name} Compatibility – Love & Vedic Match | Astro Milaan`;
  const seoDescription = `Explore ${s1.name} and ${s2.name} compatibility (${overallScore}% ${overallBand.label}): love, sexual, friendship, communication, emotional scores, tips, and optional Vedic insights.`;

  const faqs: CompatibilityFaqItem[] = [
    {
      question: `Are ${s1.name} and ${s2.name} compatible in love and marriage?`,
      answer: `${s1.name} and ${s2.name} score ${overallScore}% (${overallBand.label}) in ASTRO MILAAN’s Sun Sign compatibility framework, with ${loveScore}% in Love and ${emotionalScore}% in Emotional Compatibility. Long-term marriage alignment also depends on communication habits and fuller birth-chart factors such as sidereal Moon signs and Ashtakoota Kundli Matching.`,
    },
    {
      question: `Why do ${s1.name} and ${s2.name} have a ${overallScore}% compatibility score?`,
      answer: `Their score reflects the ${aspectRule.name}, ${elementRule.label} elemental dynamics, ${modalityRule.label} pacing, and ${planetRule.label}. Each dimension is calculated deterministically using consistent astrological rules rather than random percentages.`,
    },
    {
      question: `What is the strongest point in a ${s1.name} and ${s2.name} relationship?`,
      answer: strengths[0],
    },
    {
      question: `How can ${s1.name} and ${s2.name} get more personalized Vedic insights?`,
      answer: `Use the optional "Get More Personalized Vedic Compatibility Insights" panel on this page to enter birth dates, cities, and optional birth times for Moon sign and planetary insights—or visit ASTRO MILAAN’s Kundli Matching module for a full 36-Guna Ashtakoota report.`,
    },
  ];

  return {
    sign1: s1,
    sign2: s2,
    isSameSign,
    aspectDegrees,
    aspectName: aspectRule.name,
    aspectSummary: aspectRule.shortDesc,
    elementPairLabel: elementRule.label,
    modalityPairLabel: modalityRule.label,
    overallScore,
    scoreBandKey: overallBand.key,
    scoreBandLabel: overallBand.label,
    loveScore,
    sexualScore,
    friendshipScore,
    communicationScore,
    emotionalScore,
    shortOverview,
    dimensions,
    strengths,
    challenges,
    tips,
    howToImprove,
    methodologyBasis,
    seoTitle,
    seoDescription,
    faqs,
  };
}
