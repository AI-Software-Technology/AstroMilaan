/**
 * ASTRO MILAAN — Centralized Zodiac Compatibility Data Layer
 *
 * Single source of truth for all 12 zodiac signs, date ranges, elements, modalities,
 * planetary rulers, original sign-specific editorial copy, love characteristics,
 * SEO metadata, FAQs, and route parsing for `/compatibility`, `/compatibility/:sign`,
 * and `/compatibility/:sign1/:sign2`.
 */

import { ZodiacSignSlug } from '../types';

const ZODIAC_IMAGE_MAP: Record<ZodiacSignSlug, string> = {
  aries: 'https://i.ibb.co/pvLq4m55/Ornate-Golden-Aries-Ram-Mandala.png',
  taurus: 'https://i.ibb.co/wNxDgxtc/Golden-Taurus-Zodiac-Medallion.png',
  gemini: 'https://i.ibb.co/Y7k7YBrz/Gemini-Twins-in-Celestial-Gold.png',
  cancer: 'https://i.ibb.co/4Ztm72DD/Ornate-Golden-Cancer-Zodiac-Emblem.png',
  leo: 'https://i.ibb.co/hJqm9LN6/Regal-Leo-Zodiac-Emblem.png',
  virgo: 'https://i.ibb.co/chD0SQdd/Luminous-Virgo-Zodiac-Emblem.png',
  libra: 'https://i.ibb.co/fG4C9mWd/Ornate-Golden-Libra-Celestial-Emblem.png',
  scorpio: 'https://i.ibb.co/cXJmdvK7/Golden-Scorpio-Celestial-Emblem.png',
  sagittarius: 'https://i.ibb.co/SDvB7kDz/Golden-Sagittarius-Archer-Zodiac-Emblem.png',
  capricorn: 'https://i.ibb.co/DHT6QpLs/Golden-Capricorn-Goat-in-Cosmic-Frame.png',
  aquarius: 'https://i.ibb.co/BHHRY9sD/Ornate-Aquarius-Water-Bearer-Zodiac-Emblem.png',
  pisces: 'https://i.ibb.co/ns0mfS2k/Golden-Pisces-Koi-Constellation.png',
};

export type CompatibilityElement = 'Fire' | 'Earth' | 'Air' | 'Water';
export type CompatibilityModality = 'Cardinal' | 'Fixed' | 'Mutable';
export type CompatibilityPolarity = 'Active (Yang)' | 'Receptive (Yin)';

export interface CompatibilityFaqItem {
  question: string;
  answer: string;
}

export interface ZodiacCompatibilityProfile {
  slug: ZodiacSignSlug;
  index: number; // 0 (Aries) .. 11 (Pisces)
  name: string;
  sanskritName: string;
  symbol: string;
  dateRange: string;
  shortDateRange: string;
  element: CompatibilityElement;
  modality: CompatibilityModality;
  polarity: CompatibilityPolarity;
  rulingPlanet: string;
  vedicRulingPlanet: string;
  rulingPlanetKey: 'Mars' | 'Venus' | 'Mercury' | 'Moon' | 'Sun' | 'Jupiter' | 'Saturn';
  imageUrl: string;
  heroTagline: string;
  introduction: string;
  personalityOverview: string;
  coreTraits: string[];
  loveCharacteristics: string;
  partnerNeeds: string;
  communicationStyle: string;
  emotionalStyle: string;
  conflictStyle: string;
  loveLanguage: string;
  bestNaturalElements: string;
  seoTitle: string;
  seoDescription: string;
  faqs: CompatibilityFaqItem[];
}

export interface CompatibilityRouteState {
  isActive: boolean;
  mode: 'landing' | 'sign' | 'pair' | 'invalid';
  sign1: ZodiacSignSlug | null;
  sign2: ZodiacSignSlug | null;
  rawPath: string;
}

export const DEFAULT_COMPATIBILITY_ROUTE: CompatibilityRouteState = {
  isActive: false,
  mode: 'landing',
  sign1: null,
  sign2: null,
  rawPath: '/compatibility',
};

export const COMPATIBILITY_HERO_IMAGE = '/images/zodiac_compatibility_hero.jpg';

export const ZODIAC_COMPATIBILITY_PROFILES: ZodiacCompatibilityProfile[] = [
  {
    slug: 'aries',
    index: 0,
    name: 'Aries',
    sanskritName: 'Mesha',
    symbol: '\u2648\uFE0E',
    dateRange: 'March 21 – April 19',
    shortDateRange: 'Mar 21 – Apr 19',
    element: 'Fire',
    modality: 'Cardinal',
    polarity: 'Active (Yang)',
    rulingPlanet: 'Mars',
    vedicRulingPlanet: 'Mars (Mangal)',
    rulingPlanetKey: 'Mars',
    imageUrl: ZODIAC_IMAGE_MAP.aries,
    heroTagline: 'Bold devotion, fearless initiative, and wholehearted passion in love.',
    introduction:
      'Aries opens the zodiac wheel with unmistakable momentum, warmth, and directness. Ruled by Mars, Aries brings refreshing honesty into relationships—preferring clear intentions over quiet guesswork and thriving with partners who match their spirit, courage, and zest for shared experiences.',
    personalityOverview:
      'As a Cardinal Fire sign, Aries approaches life through decisive action, independent thinking, and natural leadership. They energize rooms with enthusiasm, recover quickly after setbacks, and admire authenticity above polished appearances. While impatience can flare when progress stalls, Aries is fiercely loyal and protective of the people they choose.',
    coreTraits: ['Courageous', 'Direct', 'Spontaneous', 'Protective', 'Independent', 'Enthusiastic'],
    loveCharacteristics:
      'In love, Aries is expressive, ardent, and unmistakably present. They enjoy taking the initiative, planning lively dates, and championing their partner’s ambitions. Aries flourishes in relationships where affection stays active, appreciation is spoken openly, and minor disagreements are addressed cleanly instead of lingering unspoken.',
    partnerNeeds:
      'A partner who communicates plainly, respects personal autonomy, and shares an appetite for growth and adventure.',
    communicationStyle: 'Candid, brisk, and solution-oriented—prefers immediate clarity over subtle hints.',
    emotionalStyle: 'Passionate, protective, and quick to forgive once feelings are aired honestly.',
    conflictStyle: 'Direct and reactive in the moment, then ready to move forward without holding grudges.',
    loveLanguage: 'Shared adventures, vocal encouragement, and spontaneous physical affection.',
    bestNaturalElements: 'Fire & Air signs (Leo, Sagittarius, Gemini, Aquarius)',
    seoTitle: 'Aries Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Explore Aries compatibility (March 21 – April 19) with all 12 zodiac signs. Check love, friendship, communication scores and optional Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs are naturally most compatible with Aries?',
        answer:
          'In traditional Sun Sign astrology, Aries often shares lively flow with fellow Fire signs (Leo and Sagittarius) and stimulating rapport with Air signs (Gemini, Aquarius, and Libra). Deeper birth-chart factors such as Moon sign and Venus placement further refine any match.',
      },
      {
        question: 'How does Aries behave in long-term romantic relationships?',
        answer:
          'Aries stays deeply devoted when a relationship retains honesty, shared goals, and mutual respect. They show care through decisive action, loyalty, and encouraging their partner’s independence.',
      },
      {
        question: 'What is the biggest relationship challenge for Aries?',
        answer:
          'Mars-ruled urgency can sometimes make Aries move faster than a slower-paced partner feels comfortable with. Practicing patient listening and leaving room for emotional processing strengthens long-term harmony.',
      },
      {
        question: 'Does Aries Sun Sign compatibility replace Vedic Kundli Matching?',
        answer:
          'No. Sun Sign compatibility reflects broad elemental and temperamental dynamics, while Vedic Kundli Matching uses exact Moon sign, Nakshatra, and 36-point Ashtakoota rules. You can add optional Vedic insights right on this page or open our dedicated Kundli Matching tool.',
      },
    ],
  },
  {
    slug: 'taurus',
    index: 1,
    name: 'Taurus',
    sanskritName: 'Vrishabha',
    symbol: '\u2649\uFE0E',
    dateRange: 'April 20 – May 20',
    shortDateRange: 'Apr 20 – May 20',
    element: 'Earth',
    modality: 'Fixed',
    polarity: 'Receptive (Yin)',
    rulingPlanet: 'Venus',
    vedicRulingPlanet: 'Venus (Shukra)',
    rulingPlanetKey: 'Venus',
    imageUrl: ZODIAC_IMAGE_MAP.taurus,
    heroTagline: 'Steadfast devotion, sensual warmth, and enduring loyalty built to last.',
    introduction:
      'Taurus anchors relationships in reliability, quiet grace, and genuine presence. Ruled by Venus, Taurus values consistency over fleeting drama—cultivating trust step by step and turning everyday routines into warm, comforting rituals shared with someone they deeply cherish.',
    personalityOverview:
      'As a Fixed Earth sign, Taurus combines practical judgement with an acute appreciation for beauty, music, good food, and peaceful surroundings. They think carefully before committing, stand firm under pressure, and rarely make promises they do not intend to keep. Their strong will becomes a stabilizing gift when balanced with flexibility.',
    coreTraits: ['Steadfast', 'Sensual', 'Patient', 'Reliable', 'Resourceful', 'Devoted'],
    loveCharacteristics:
      'In relationships, Taurus expresses affection through consistency, physical tenderness, and tangible acts of care. They take time to open up completely, but once trust is earned, Taurus offers rare emotional steadiness and fierce loyalty. Sudden unpredictability or careless words unsettle them far more than calm, honest conversation.',
    partnerNeeds:
      'Emotional dependability, sincerity, unhurried quality time, and shared respect for comfort and financial grounding.',
    communicationStyle: 'Measured, calm, and practical—values follow-through far more than dramatic declarations.',
    emotionalStyle: 'Deeply loyal, slow to anger, and comforted by steady affection and predictable warmth.',
    conflictStyle: 'Composed at first, yet firm if boundaries feel rushed; resolves best in calm, private dialogue.',
    loveLanguage: 'Physical touch, thoughtful hospitality, and consistent everyday dependability.',
    bestNaturalElements: 'Earth & Water signs (Virgo, Capricorn, Cancer, Pisces)',
    seoTitle: 'Taurus Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Discover Taurus compatibility (April 20 – May 20) with all 12 zodiac signs. Review love, emotional, communication scores and optional Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs match best with Taurus?',
        answer:
          'Taurus commonly harmonizes with Earth signs (Virgo and Capricorn) through shared steadiness and with Water signs (Cancer, Pisces, and Scorpio) through emotional depth and devotion. Individual Moon and Venus placements add personal nuance.',
      },
      {
        question: 'What does Taurus look for in a life partner?',
        answer:
          'Taurus seeks emotional reliability, honesty, warmth, and shared values around home and long-term security. Consistent actions matter much more to Taurus than grand, short-lived gestures.',
      },
      {
        question: 'How can a partner handle Taurus stubbornness constructively?',
        answer:
          'Giving Taurus advance notice before major changes and explaining the practical benefit behind new ideas helps them adapt willingly without feeling pressured.',
      },
      {
        question: 'How do Vedic insights complement Taurus Sun Sign compatibility?',
        answer:
          'Adding birth dates, times, and places lets ASTRO MILAAN calculate both partners’ sidereal Moon signs (Chandra Rashi) and Venus/Mars placements using our Free Kundli engine for deeper emotional context.',
      },
    ],
  },
  {
    slug: 'gemini',
    index: 2,
    name: 'Gemini',
    sanskritName: 'Mithuna',
    symbol: '\u264A\uFE0E',
    dateRange: 'May 21 – June 21',
    shortDateRange: 'May 21 – Jun 21',
    element: 'Air',
    modality: 'Mutable',
    polarity: 'Active (Yang)',
    rulingPlanet: 'Mercury',
    vedicRulingPlanet: 'Mercury (Budha)',
    rulingPlanetKey: 'Mercury',
    imageUrl: ZODIAC_IMAGE_MAP.gemini,
    heroTagline: 'Sparkling dialogue, nimble curiosity, and playful mental chemistry.',
    introduction:
      'Gemini brings wit, curiosity, and fresh perspective to every connection. Ruled by Mercury, Gemini falls in love first through conversation—bonding deeply with partners who enjoy exchanging ideas, exploring new places, and keeping laughter woven into daily life.',
    personalityOverview:
      'As a Mutable Air sign, Gemini is quick-minded, socially versatile, and naturally observant. They synthesize multiple viewpoints effortlessly and bring light-hearted energy into heavy moments. Because their mind moves rapidly, Gemini thrives when relationships balance mental variety with clear, reassuring commitments.',
    coreTraits: ['Articulate', 'Curious', 'Witty', 'Adaptable', 'Perceptive', 'Playful'],
    loveCharacteristics:
      'Gemini shows affection through attentive conversation, thoughtful messages, humor, and shared learning. They love being best friends with their romantic partner first. Rigid routines or silent resentment drain Gemini quickly, whereas open curiosity and playful intellectual rapport keep their devotion vibrant for years.',
    partnerNeeds:
      'Mental engagement, humor, breathing room for personal interests, and open two-way communication.',
    communicationStyle: 'Lively, expressive, and inquisitive—processes feelings by talking through possibilities.',
    emotionalStyle: 'Light-footed and reflective; deepens steadily when emotional safety never feels restrictive.',
    conflictStyle: 'Prefers rational discussion and humor over heavy confrontation; benefits from staying present with deeper feelings.',
    loveLanguage: 'Engaging conversation, witty banter, shared books/travel, and verbal affirmation.',
    bestNaturalElements: 'Air & Fire signs (Libra, Aquarius, Aries, Leo)',
    seoTitle: 'Gemini Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Explore Gemini compatibility (May 21 – June 21) across all 12 signs. Check love, friendship, communication scores and personalized Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs are most compatible with Gemini?',
        answer:
          'Gemini typically enjoys effortless mental flow with fellow Air signs (Libra and Aquarius) and upbeat momentum with Fire signs (Aries, Leo, and Sagittarius). Full birth-chart analysis reveals emotional compatibility beyond Sun signs.',
      },
      {
        question: 'What keeps a Gemini engaged in a committed relationship?',
        answer:
          'Ongoing curiosity, honest dialogue, mutual trust without micromanagement, and shared new experiences keep Gemini deeply invested and loyal over the long term.',
      },
      {
        question: 'What misunderstandings commonly arise with Gemini?',
        answer:
          'Because Gemini processes emotions verbally and enjoys varied perspectives, more sensitive partners can sometimes misread their lightness as detachment. Slowing down for heartfelt reassurance bridges this gap.',
      },
      {
        question: 'Can I check Vedic Moon sign compatibility alongside Gemini Sun Sign matching?',
        answer:
          'Yes. Use the optional Personalized Vedic Insights section to compute sidereal Moon signs and planetary positions via ASTRO MILAAN’s Free Kundli engine without needing to register.',
      },
    ],
  },
  {
    slug: 'cancer',
    index: 3,
    name: 'Cancer',
    sanskritName: 'Karka',
    symbol: '\u264B\uFE0E',
    dateRange: 'June 22 – July 22',
    shortDateRange: 'Jun 22 – Jul 22',
    element: 'Water',
    modality: 'Cardinal',
    polarity: 'Receptive (Yin)',
    rulingPlanet: 'Moon',
    vedicRulingPlanet: 'Moon (Chandra)',
    rulingPlanetKey: 'Moon',
    imageUrl: ZODIAC_IMAGE_MAP.cancer,
    heroTagline: 'Intuitive devotion, protective care, and heartfelt emotional sanctuary.',
    introduction:
      'Cancer leads the heart of the zodiac with empathy, memory, and quiet strength. Ruled by the Moon, Cancer senses emotional undercurrents effortlessly—building relationships anchored in sincerity, family warmth, and a deep desire to make the people they love feel genuinely safe and understood.',
    personalityOverview:
      'As a Cardinal Water sign, Cancer combines gentle intuition with surprising resilience and quiet initiative. They remember meaningful dates, protect their inner circle fiercely, and create welcoming spaces wherever they go. Though they may retreat into their shell when hurt, Cancer’s loyalty and emotional courage run remarkably deep.',
    coreTraits: ['Empathetic', 'Nurturing', 'Intuitive', 'Protective', 'Loyal', 'Sentimental'],
    loveCharacteristics:
      'In love, Cancer gives wholeheartedly once emotional trust is established. They express devotion through attentive listening, home-cooked comfort, emotional presence, and remembering the small details others overlook. Cancer blossoms beside partners who speak kindly, honor commitments, and treat vulnerability as a strength rather than an inconvenience.',
    partnerNeeds:
      'Emotional reassurance, kindness during disagreements, loyalty, and shared care for home and inner peace.',
    communicationStyle: 'Intuitive, warm, and tone-sensitive—listens closely to both words and unspoken care.',
    emotionalStyle: 'Deeply feeling, devoted, and protective; opens fully where consistency replaces guesswork.',
    conflictStyle: 'May withdraw initially to protect a tender heart; heals rapidly when met with gentle honesty.',
    loveLanguage: 'Quality time at home, heartfelt reassurance, protective care, and remembered traditions.',
    bestNaturalElements: 'Water & Earth signs (Scorpio, Pisces, Taurus, Virgo)',
    seoTitle: 'Cancer Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Check Cancer compatibility (June 22 – July 22) with all 12 zodiac signs. Explore love, emotional, communication scores and Vedic Moon insights.',
    faqs: [
      {
        question: 'Which zodiac signs are considered most compatible with Cancer?',
        answer:
          'Cancer traditionally resonates strongly with Water signs (Scorpio and Pisces) for shared emotional intuition, and with Earth signs (Taurus, Virgo, and Capricorn) for grounding reliability and domestic stability.',
      },
      {
        question: 'How does Cancer show love in a relationship?',
        answer:
          'Cancer expresses love through nurturing care, emotional attentiveness, fierce loyalty, and creating a warm, supportive home environment where their partner can truly unwind.',
      },
      {
        question: 'What helps a Cancer partner open up after a disagreement?',
        answer:
          'Calm reassurance, patience, and validating their emotional perspective before jumping to solutions helps Cancer step out of their protective shell and reconnect warmly.',
      },
      {
        question: 'Why does Vedic Moon Sign matter especially for Cancer compatibility?',
        answer:
          'Because Cancer is ruled by the Moon and Vedic Jyotish centers emotional compatibility on Chandra Rashi (sidereal Moon sign), checking optional Vedic insights alongside Sun Sign compatibility gives a richer view of emotional harmony.',
      },
    ],
  },
  {
    slug: 'leo',
    index: 4,
    name: 'Leo',
    sanskritName: 'Simha',
    symbol: '\u264C\uFE0E',
    dateRange: 'July 23 – August 22',
    shortDateRange: 'Jul 23 – Aug 22',
    element: 'Fire',
    modality: 'Fixed',
    polarity: 'Active (Yang)',
    rulingPlanet: 'Sun',
    vedicRulingPlanet: 'Sun (Surya)',
    rulingPlanetKey: 'Sun',
    imageUrl: ZODIAC_IMAGE_MAP.leo,
    heroTagline: 'Radiant warmth, generous loyalty, and wholehearted romantic pride.',
    introduction:
      'Leo illuminates relationships with warmth, generosity, and unmistakable heart. Ruled by the Sun, Leo loves grandly and loyally—bringing celebration into ordinary days, defending their partner with steady pride, and thriving where mutual admiration and heartfelt sincerity shine brightly.',
    personalityOverview:
      'As a Fixed Fire sign, Leo blends creative flair with steadfast determination. They lead naturally, uplift friends and family with optimism, and carry a strong sense of personal honor. While pride can occasionally make Leo sensitive to dismissal, their generosity and warm-hearted loyalty make them unforgettable companions.',
    coreTraits: ['Generous', 'Loyal', 'Warm-Hearted', 'Confident', 'Creative', 'Protective'],
    loveCharacteristics:
      'In romance, Leo is expressive, gallant, and devoted. They delight in celebrating milestones, showering their partner with encouragement, and keeping romance vivid and heartfelt. Leo flourishes when appreciation flows both ways and when both partners take pride in building a joyful, respectful life together.',
    partnerNeeds:
      'Sincere appreciation, loyalty, warmth, and a partner who celebrates mutual joy without quiet rivalry.',
    communicationStyle: 'Warm, expressive, and candid—speaks from the heart and responds warmly to respect.',
    emotionalStyle: 'Generous, proud, and steadfastly loyal once their heart is committed.',
    conflictStyle: 'Dramatic if dignity feels slighted, yet quick to soften when sincerity and respect are restored.',
    loveLanguage: 'Words of admiration, thoughtful gifts, proud public support, and passionate affection.',
    bestNaturalElements: 'Fire & Air signs (Aries, Sagittarius, Gemini, Libra)',
    seoTitle: 'Leo Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Explore Leo compatibility (July 23 – August 22) with all 12 zodiac signs. Check love, romance, friendship scores and optional Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs match best with Leo?',
        answer:
          'Leo often shares vibrant enthusiasm with fellow Fire signs (Aries and Sagittarius) and graceful warmth with Air signs (Libra, Gemini, and Aquarius). Individual birth charts further shape emotional depth.',
      },
      {
        question: 'What makes a Leo feel deeply loved?',
        answer:
          'Genuine appreciation, loyal backing, playful romance, and knowing their partner truly values their generosity and effort make Leo feel cherished.',
      },
      {
        question: 'How can couples balance Fixed Fire pride with Leo?',
        answer:
          'Addressing sensitive issues privately with respect rather than public criticism allows Leo’s natural generosity and fairness to lead the conversation.',
      },
      {
        question: 'Can I compare Leo Sun Sign compatibility with Vedic Kundli Matching?',
        answer:
          'Yes. Explore any Leo pair instantly for Sun Sign compatibility, add optional birth details for Vedic Moon and planetary insights, or jump directly to our full 36-Guna Kundli Matching module.',
      },
    ],
  },
  {
    slug: 'virgo',
    index: 5,
    name: 'Virgo',
    sanskritName: 'Kanya',
    symbol: '\u264D\uFE0E',
    dateRange: 'August 23 – September 22',
    shortDateRange: 'Aug 23 – Sep 22',
    element: 'Earth',
    modality: 'Mutable',
    polarity: 'Receptive (Yin)',
    rulingPlanet: 'Mercury',
    vedicRulingPlanet: 'Mercury (Budha)',
    rulingPlanetKey: 'Mercury',
    imageUrl: ZODIAC_IMAGE_MAP.virgo,
    heroTagline: 'Thoughtful devotion, observant care, and steady grace in every detail.',
    introduction:
      'Virgo expresses love through attentiveness, integrity, and practical devotion. Ruled by Mercury, Virgo notices what makes their partner’s life smoother and calmer—offering quiet reliability, insightful conversation, and a sincere commitment to growing thoughtfully side by side.',
    personalityOverview:
      'As a Mutable Earth sign, Virgo pairs sharp analytical clarity with humble service and quiet warmth. They excel at solving complex problems, refining daily habits, and keeping promises without fanfare. Although high standards can occasionally turn into overthinking, Virgo’s care is rooted in wanting the very best for the people they love.',
    coreTraits: ['Observant', 'Thoughtful', 'Reliable', 'Analytical', 'Sincere', 'Helpful'],
    loveCharacteristics:
      'Virgo prefers meaningful actions over performative romance. They show love by remembering preferences, offering sound counsel, showing up punctually, and tending to shared responsibilities with grace. When a partner appreciates their quiet effort and reassures them gently, Virgo relaxes into a deeply tender, devoted companion.',
    partnerNeeds:
      'Honesty, follow-through, intellectual clarity, kindness, and genuine appreciation for thoughtful care.',
    communicationStyle: 'Clear, observant, and constructive—values honest specifics and thoughtful listening.',
    emotionalStyle: 'Reserved at first, yet deeply tender, steadfast, and loyal once trust feels safe.',
    conflictStyle: 'Analytical and detail-focused; resolves best when both partners focus on solutions rather than perfection.',
    loveLanguage: 'Acts of service, attentive listening, reliability, and calm quality time.',
    bestNaturalElements: 'Earth & Water signs (Taurus, Capricorn, Cancer, Scorpio)',
    seoTitle: 'Virgo Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Check Virgo compatibility (August 23 – September 22) across all 12 signs. Review love, emotional, communication scores and Vedic chart insights.',
    faqs: [
      {
        question: 'Which zodiac signs are most compatible with Virgo?',
        answer:
          'Virgo commonly builds strong harmony with Earth signs (Taurus and Capricorn) through shared reliability and with Water signs (Cancer, Scorpio, and Pisces) through complementary empathy and devotion.',
      },
      {
        question: 'How does Virgo show affection in relationships?',
        answer:
          'Virgo shows love through practical support, noticing subtle needs, honest loyalty, and making everyday life calmer and more organized for their partner.',
      },
      {
        question: 'How can Virgo and their partner navigate overthinking?',
        answer:
          'Replacing subtle perfectionism with open reassurance—and celebrating progress rather than flawlessness—helps Virgo relax and enjoy deeper emotional closeness.',
      },
      {
        question: 'Does ASTRO MILAAN provide Vedic insights for Virgo couples?',
        answer:
          'Yes. You can optionally enter birth details for both people to view sidereal Moon signs, Mercury and Venus placements, and available chart insights powered by our Free Kundli engine.',
      },
    ],
  },
  {
    slug: 'libra',
    index: 6,
    name: 'Libra',
    sanskritName: 'Tula',
    symbol: '\u264E\uFE0E',
    dateRange: 'September 23 – October 23',
    shortDateRange: 'Sep 23 – Oct 23',
    element: 'Air',
    modality: 'Cardinal',
    polarity: 'Active (Yang)',
    rulingPlanet: 'Venus',
    vedicRulingPlanet: 'Venus (Shukra)',
    rulingPlanetKey: 'Venus',
    imageUrl: ZODIAC_IMAGE_MAP.libra,
    heroTagline: 'Gracious partnership, refined romance, and balanced heartfelt dialogue.',
    introduction:
      'Libra is the sign most naturally attuned to partnership, reciprocity, and grace. Ruled by Venus, Libra brings diplomacy, aesthetic warmth, and thoughtful fairness into love—seeking a true teammate with whom conversation flows smoothly and mutual respect shapes every shared decision.',
    personalityOverview:
      'As a Cardinal Air sign, Libra initiates harmony with charm, tact, and social intelligence. They weigh perspectives carefully before judging, appreciate art and beauty, and strive to keep relationships fair and uplifting. When Libra balances their love of peace with honest boundary-setting, their partnerships become deeply resilient.',
    coreTraits: ['Diplomatic', 'Romantic', 'Fair-Minded', 'Charming', 'Articulate', 'Cooperative'],
    loveCharacteristics:
      'In love, Libra thrives on companionship, shared culture, affectionate gestures, and genuine teamwork. They love creating beautiful shared moments and ensuring both voices feel equally heard. Harsh conflict or one-sided effort unsettles Libra, while kindness, elegance, and reciprocal care bring out their most devoted self.',
    partnerNeeds:
      'Reciprocity, gracious communication, romantic attentiveness, and shared decision-making.',
    communicationStyle: 'Tactful, articulate, and balanced—seeks mutual understanding and respectful tone.',
    emotionalStyle: 'Affectionate, partnership-oriented, and calmed by fairness and harmonious dialogue.',
    conflictStyle: 'Prefers calm negotiation over confrontation; thrives when encouraged to state personal needs directly.',
    loveLanguage: 'Thoughtful dates, words of appreciation, aesthetic gestures, and true teamwork.',
    bestNaturalElements: 'Air & Fire signs (Gemini, Aquarius, Leo, Sagittarius)',
    seoTitle: 'Libra Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Explore Libra compatibility (September 23 – October 23) with all 12 zodiac signs. Check love, communication, trust scores and Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs are most compatible with Libra?',
        answer:
          'Libra naturally harmonizes with Air signs (Gemini and Aquarius) through effortless dialogue and with Fire signs (Leo, Sagittarius, and Aries) through lively warmth and shared inspiration.',
      },
      {
        question: 'What matters most to Libra in a romantic partner?',
        answer:
          'Fairness, thoughtful communication, emotional grace, and genuine partnership where both people invest equally in the relationship.',
      },
      {
        question: 'What is a common relationship growth area for Libra?',
        answer:
          'Because Libra dislikes disharmony, they can sometimes delay voicing personal boundaries. Practicing gentle directness strengthens authenticity and prevents quiet resentment.',
      },
      {
        question: 'How does Libra Sun Sign matching differ from Vedic Ashtakoota matching?',
        answer:
          'Sun Sign matching explores elemental and personality synergy, whereas Vedic Ashtakoota evaluates lunar Nakshatras and 8 Koota factors. Both are clearly separated on ASTRO MILAAN so you get transparent guidance.',
      },
    ],
  },
  {
    slug: 'scorpio',
    index: 7,
    name: 'Scorpio',
    sanskritName: 'Vrishchika',
    symbol: '\u264F\uFE0E',
    dateRange: 'October 24 – November 21',
    shortDateRange: 'Oct 24 – Nov 21',
    element: 'Water',
    modality: 'Fixed',
    polarity: 'Receptive (Yin)',
    rulingPlanet: 'Mars & Pluto',
    vedicRulingPlanet: 'Mars (Mangal)',
    rulingPlanetKey: 'Mars',
    imageUrl: ZODIAC_IMAGE_MAP.scorpio,
    heroTagline: 'Magnetic depth, unwavering devotion, and transformative emotional honesty.',
    introduction:
      'Scorpio approaches love with rare depth, discernment, and unshakeable loyalty. Traditionally ruled by Mars, Scorpio looks far past surface pleasantries—valuing emotional truth, fierce devotion, and partnerships capable of genuine trust, passion, and lifelong transformation.',
    personalityOverview:
      'As a Fixed Water sign, Scorpio pairs penetrating intuition with quiet self-control and extraordinary resilience. They observe carefully before granting full trust, guard their loved ones fiercely, and commit with their entire heart once convinced of a partner’s sincerity. Transparency and emotional courage unlock Scorpio’s deepest warmth.',
    coreTraits: ['Passionate', 'Perceptive', 'Loyal', 'Resilient', 'Magnetic', 'Devoted'],
    loveCharacteristics:
      'In relationships, Scorpio brings intensity, soulful presence, and protective devotion. They crave authentic intimacy—wanting to know their partner’s real dreams, fears, and convictions. Half-hearted games erode trust quickly, whereas radical honesty, loyalty, and shared emotional depth inspire Scorpio’s lifelong commitment.',
    partnerNeeds:
      'Total honesty, emotional courage, unwavering loyalty, and respect for deep privacy and trust.',
    communicationStyle: 'Focused, perceptive, and sincere—reads subtext accurately and prizes unvarnished truth.',
    emotionalStyle: 'Intense, deeply loyal, and transformative; thrives where emotional safety is mutual.',
    conflictStyle: 'Private and resolute; heals deeply when transparency replaces defensiveness or secrecy.',
    loveLanguage: 'Undivided presence, fierce loyalty, emotional vulnerability, and passionate intimacy.',
    bestNaturalElements: 'Water & Earth signs (Cancer, Pisces, Virgo, Capricorn)',
    seoTitle: 'Scorpio Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Discover Scorpio compatibility (October 24 – November 21) with all 12 signs. Explore love, passion, emotional depth scores and Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs are naturally most compatible with Scorpio?',
        answer:
          'Scorpio often connects deeply with fellow Water signs (Cancer and Pisces) through intuitive loyalty, and with Earth signs (Virgo, Capricorn, and Taurus) through grounded constancy and shared determination.',
      },
      {
        question: 'What builds lasting trust with a Scorpio partner?',
        answer:
          'Consistent honesty, keeping confidences private, following through on promises, and meeting emotional conversations with genuine openness.',
      },
      {
        question: 'How can couples balance Scorpio’s emotional intensity?',
        answer:
          'Naming feelings clearly rather than testing loyalty silently—and respecting each other’s need for quiet recharge time—channels Scorpio’s passion into enduring devotion.',
      },
      {
        question: 'Can I view Vedic Mars and Moon placements for a Scorpio match?',
        answer:
          'Yes. Enter optional birth details in the Personalized Vedic Insights panel to view sidereal Moon signs, Mars and Venus placements, and available chart indicators.',
      },
    ],
  },
  {
    slug: 'sagittarius',
    index: 8,
    name: 'Sagittarius',
    sanskritName: 'Dhanu',
    symbol: '\u2650\uFE0E',
    dateRange: 'November 22 – December 21',
    shortDateRange: 'Nov 22 – Dec 21',
    element: 'Fire',
    modality: 'Mutable',
    polarity: 'Active (Yang)',
    rulingPlanet: 'Jupiter',
    vedicRulingPlanet: 'Jupiter (Brihaspati)',
    rulingPlanetKey: 'Jupiter',
    imageUrl: ZODIAC_IMAGE_MAP.sagittarius,
    heroTagline: 'Expansive optimism, candid humor, and love rooted in shared horizons.',
    introduction:
      'Sagittarius brings buoyancy, honesty, and philosophical curiosity into relationships. Ruled by Jupiter, Sagittarius views love as a shared journey of discovery—valuing laughter, openness, personal freedom, and a partner who inspires them to explore wider horizons together.',
    personalityOverview:
      'As a Mutable Fire sign, Sagittarius is optimistic, truth-seeking, and naturally adventurous. They love meaningful conversations about ideas, culture, and life purpose, and they lift moods with candor and humor. When Sagittarius pairs their love of independence with mindful follow-through, they become wonderfully encouraging partners.',
    coreTraits: ['Optimistic', 'Honest', 'Adventurous', 'Philosophical', 'Generous', 'Independent'],
    loveCharacteristics:
      'In love, Sagittarius is upbeat, playful, and refreshingly transparent. They value friendship as the backbone of romance and thrive when both partners encourage each other’s growth, travel, and curiosity. Possessiveness or heavy guilt trips feel stifling, whereas trust, humor, and shared purpose keep Sagittarius deeply devoted.',
    partnerNeeds:
      'Honesty, mutual trust, intellectual curiosity, humor, and space to grow individually and together.',
    communicationStyle: 'Candid, enthusiastic, and big-picture—loves spirited debate and honest laughter.',
    emotionalStyle: 'Warm, resilient, and future-focused; deepens most when freedom and commitment coexist.',
    conflictStyle: 'Direct and occasionally blunt, yet forgiving and eager to restore good spirits swiftly.',
    loveLanguage: 'Shared travel and learning, humor, enthusiastic encouragement, and honest conversation.',
    bestNaturalElements: 'Fire & Air signs (Aries, Leo, Libra, Aquarius)',
    seoTitle: 'Sagittarius Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Explore Sagittarius compatibility (November 22 – December 21) with all 12 signs. Check love, friendship, communication scores and Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs are most compatible with Sagittarius?',
        answer:
          'Sagittarius typically thrives with fellow Fire signs (Aries and Leo) for shared warmth and zest, and with Air signs (Aquarius, Libra, and Gemini) for lively ideas and mutual independence.',
      },
      {
        question: 'How does Sagittarius show commitment?',
        answer:
          'Sagittarius shows commitment by including their partner in future plans, sharing complete honesty, championing their dreams, and building shared adventures together.',
      },
      {
        question: 'What helps Sagittarius navigate sensitive conversations?',
        answer:
          'Pairing natural candor with gentle timing—and pausing to acknowledge a partner’s feelings before offering big-picture advice—deepens emotional closeness.',
      },
      {
        question: 'How do Jupiter-ruled Vedic insights enhance Sagittarius compatibility?',
        answer:
          'Adding birth details unlocks sidereal Moon sign and Jupiter/Venus relationship insights calculated by ASTRO MILAAN’s Free Kundli engine, clearly separated from Sun Sign scores.',
      },
    ],
  },
  {
    slug: 'capricorn',
    index: 9,
    name: 'Capricorn',
    sanskritName: 'Makara',
    symbol: '\u2651\uFE0E',
    dateRange: 'December 22 – January 19',
    shortDateRange: 'Dec 22 – Jan 19',
    element: 'Earth',
    modality: 'Cardinal',
    polarity: 'Receptive (Yin)',
    rulingPlanet: 'Saturn',
    vedicRulingPlanet: 'Saturn (Shani)',
    rulingPlanetKey: 'Saturn',
    imageUrl: ZODIAC_IMAGE_MAP.capricorn,
    heroTagline: 'Enduring commitment, principled respect, and love built on solid ground.',
    introduction:
      'Capricorn approaches love with quiet dignity, patience, and remarkable staying power. Ruled by Saturn, Capricorn values depth over spectacle—investing steadily in relationships built on mutual respect, shared responsibility, and long-term partnership that grows richer with every passing year.',
    personalityOverview:
      'As a Cardinal Earth sign, Capricorn combines strategic ambition with grounded loyalty and dry wit. They take commitments seriously, plan ahead for the people they care about, and remain calm when life gets demanding. Beneath their composed exterior lies a deeply protective, affectionate heart.',
    coreTraits: ['Principled', 'Steadfast', 'Ambitious', 'Protective', 'Practical', 'Loyal'],
    loveCharacteristics:
      'Capricorn demonstrates love through reliability, long-term planning, unwavering backing, and quiet thoughtfulness. They rarely rush into promises, preferring to let trust prove itself over time. Once committed, Capricorn is a pillar of strength who values shared goals, mutual integrity, and creating a secure, dignified life together.',
    partnerNeeds:
      'Integrity, maturity, dependability, mutual ambition or purpose, and genuine warmth behind closed doors.',
    communicationStyle: 'Composed, clear, and purposeful—values substance, honesty, and respect for time.',
    emotionalStyle: 'Guarded at first, then deeply loyal, protective, and tender in trusted privacy.',
    conflictStyle: 'Structured and solution-driven; benefits from making space for emotional warmth alongside logic.',
    loveLanguage: 'Dependable actions, building shared stability, thoughtful loyalty, and unhurried private time.',
    bestNaturalElements: 'Earth & Water signs (Taurus, Virgo, Scorpio, Pisces)',
    seoTitle: 'Capricorn Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Check Capricorn compatibility (December 22 – January 19) with all 12 signs. Review love, trust, emotional scores and personalized Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs match best with Capricorn?',
        answer:
          'Capricorn traditionally harmonizes well with Earth signs (Taurus and Virgo) through shared reliability and with Water signs (Scorpio, Pisces, and Cancer) through complementary warmth and devotion.',
      },
      {
        question: 'How can you tell when a Capricorn is genuinely in love?',
        answer:
          'A Capricorn in love makes steady time for you despite a busy schedule, includes you in long-term plans, shares their quiet vulnerabilities, and backs you consistently.',
      },
      {
        question: 'What helps Capricorn balance ambition and romance?',
        answer:
          'Scheduling protected, phone-free quality time and voicing appreciation openly ensures work dedication never overshadows emotional intimacy.',
      },
      {
        question: 'Are Capricorn Sun Sign scores the same as Vedic marriage matching?',
        answer:
          'No. Sun Sign scores reflect elemental and character synergy, while Vedic marriage compatibility examines sidereal Moon signs and 36-Guna Ashtakoota rules via our Kundli Matching module.',
      },
    ],
  },
  {
    slug: 'aquarius',
    index: 10,
    name: 'Aquarius',
    sanskritName: 'Kumbha',
    symbol: '\u2652\uFE0E',
    dateRange: 'January 20 – February 18',
    shortDateRange: 'Jan 20 – Feb 18',
    element: 'Air',
    modality: 'Fixed',
    polarity: 'Active (Yang)',
    rulingPlanet: 'Saturn & Uranus',
    vedicRulingPlanet: 'Saturn (Shani)',
    rulingPlanetKey: 'Saturn',
    imageUrl: ZODIAC_IMAGE_MAP.aquarius,
    heroTagline: 'Original friendship, visionary trust, and authentic respect for individuality.',
    introduction:
      'Aquarius reimagines love as an equal alliance of minds, ideals, and genuine friendship. Traditionally ruled by Saturn (and associated with Uranus in modern astrology), Aquarius prizes authenticity over convention—offering steady loyalty to partners who celebrate individuality and shared purpose.',
    personalityOverview:
      'As a Fixed Air sign, Aquarius combines inventive curiosity with principled conviction and calm objectivity. They care deeply about community, fairness, and future-oriented ideas, and they value friends and partners who think independently. Though emotionally self-contained at first, Aquarius is remarkably steadfast once deeply connected.',
    coreTraits: ['Original', 'Principled', 'Friendly', 'Independent', 'Visionary', 'Loyal'],
    loveCharacteristics:
      'In relationships, Aquarius shines brightest when romance grows from deep friendship and intellectual respect. They love exploring ideas, supporting each other’s passions, and crafting relationship rhythms that feel genuine rather than scripted. Emotional pressure or jealousy feels jarring, while trust, curiosity, and warmth keep Aquarius deeply devoted.',
    partnerNeeds:
      'Authentic friendship, respect for personal space, stimulating ideas, and shared humanitarian or personal values.',
    communicationStyle: 'Thoughtful, candid, and inventive—excels at open-minded discussion and honest reasoning.',
    emotionalStyle: 'Steady, principled, and quietly caring; expresses depth more comfortably through loyalty than drama.',
    conflictStyle: 'Objective and calm; thrives when emotional feelings are voiced clearly without guilt or pressure.',
    loveLanguage: 'Deep conversation, shared ideals, trusting freedom, and quirky thoughtful gestures.',
    bestNaturalElements: 'Air & Fire signs (Gemini, Libra, Aries, Sagittarius)',
    seoTitle: 'Aquarius Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Explore Aquarius compatibility (January 20 – February 18) with all 12 signs. Check love, friendship, communication scores and Vedic insights.',
    faqs: [
      {
        question: 'Which zodiac signs are naturally most compatible with Aquarius?',
        answer:
          'Aquarius often shares easy mental rapport with fellow Air signs (Gemini and Libra) and inspiring momentum with Fire signs (Sagittarius, Aries, and Leo). Individual Moon and Venus signs add deeper nuance.',
      },
      {
        question: 'How does Aquarius express affection?',
        answer:
          'Aquarius shows love through loyal friendship, genuine interest in their partner’s mind, supporting their independence, and sharing meaningful projects or ideals together.',
      },
      {
        question: 'How can couples deepen emotional warmth with Aquarius?',
        answer:
          'Pairing intellectual rapport with clear, low-pressure emotional check-ins helps Aquarius share their tender inner world comfortably.',
      },
      {
        question: 'Can I add Vedic birth chart insights for an Aquarius match?',
        answer:
          'Yes. Optional Vedic Insights compute both partners’ sidereal Moon signs and planetary relationships using ASTRO MILAAN’s existing Free Kundli engine.',
      },
    ],
  },
  {
    slug: 'pisces',
    index: 11,
    name: 'Pisces',
    sanskritName: 'Meena',
    symbol: '\u2653\uFE0E',
    dateRange: 'February 19 – March 20',
    shortDateRange: 'Feb 19 – Mar 20',
    element: 'Water',
    modality: 'Mutable',
    polarity: 'Receptive (Yin)',
    rulingPlanet: 'Jupiter & Neptune',
    vedicRulingPlanet: 'Jupiter (Brihaspati)',
    rulingPlanetKey: 'Jupiter',
    imageUrl: ZODIAC_IMAGE_MAP.pisces,
    heroTagline: 'Compassionate imagination, soulful tenderness, and intuitive devotion.',
    introduction:
      'Pisces completes the zodiac with compassion, artistry, and quiet spiritual depth. Traditionally ruled by Jupiter (and linked with Neptune in modern astrology), Pisces loves with poetic empathy—creating gentle, forgiving relationships where emotional understanding and shared imagination flourish.',
    personalityOverview:
      'As a Mutable Water sign, Pisces is adaptable, perceptive, and deeply attuned to mood, beauty, and unspoken feelings. They offer grace where others judge quickly and bring creative wonder into everyday moments. Pairing their generous intuition with clear boundaries helps Pisces thrive in lasting, healthy partnerships.',
    coreTraits: ['Compassionate', 'Imaginative', 'Intuitive', 'Gentle', 'Adaptable', 'Devoted'],
    loveCharacteristics:
      'In love, Pisces is tender, romantic, and deeply empathetic. They value soulful connection, kindness, shared music or creative rituals, and the quiet comfort of being truly understood without masks. Harsh cynicism wounds Pisces easily, whereas patience, honesty, and affectionate consistency inspire their most radiant devotion.',
    partnerNeeds:
      'Gentleness, emotional sincerity, shared imagination or spiritual warmth, and supportive grounding.',
    communicationStyle: 'Empathetic, poetic, and intuitive—attentive to kindness, nuance, and heartfelt meaning.',
    emotionalStyle: 'Deeply compassionate, romantic, and sensitive; flourishes with clear reassurance and calm boundaries.',
    conflictStyle: 'Avoids harshness and may drift inward if overwhelmed; resolves smoothly through gentle, direct honesty.',
    loveLanguage: 'Tender affection, creative thoughtfulness, empathetic listening, and unhurried togetherness.',
    bestNaturalElements: 'Water & Earth signs (Cancer, Scorpio, Taurus, Capricorn)',
    seoTitle: 'Pisces Compatibility – Love, Trust & Zodiac Matches | Astro Milaan',
    seoDescription:
      'Discover Pisces compatibility (February 19 – March 20) with all 12 signs. Check love, emotional, communication scores and Vedic Moon insights.',
    faqs: [
      {
        question: 'Which zodiac signs are most compatible with Pisces?',
        answer:
          'Pisces often shares intuitive emotional flow with fellow Water signs (Cancer and Scorpio) and comforting stability with Earth signs (Taurus, Capricorn, and Virgo).',
      },
      {
        question: 'What does Pisces need to feel secure in a relationship?',
        answer:
          'Emotional honesty, gentle communication, steady follow-through, and a partner who honors their sensitivity while offering grounded support.',
      },
      {
        question: 'How can couples maintain healthy clarity with Pisces?',
        answer:
          'Speaking openly about practical plans and boundaries with warmth prevents unspoken assumptions and lets Pisces’ natural devotion shine.',
      },
      {
        question: 'How does ASTRO MILAAN’s hybrid approach help Pisces couples?',
        answer:
          'You receive instant Sun Sign compatibility across 5 relationship dimensions plus optional sidereal Moon sign and planetary insights from our Free Kundli engine—without blending the two systems artificially.',
      },
    ],
  },
];

export const ZODIAC_COMPATIBILITY_MAP: Record<ZodiacSignSlug, ZodiacCompatibilityProfile> =
  ZODIAC_COMPATIBILITY_PROFILES.reduce(
    (acc, profile) => {
      acc[profile.slug] = profile;
      return acc;
    },
    {} as Record<ZodiacSignSlug, ZodiacCompatibilityProfile>
  );

export const ALL_COMPATIBILITY_SLUGS: ZodiacSignSlug[] = ZODIAC_COMPATIBILITY_PROFILES.map(
  p => p.slug
);

export function isCompatibilityZodiacSlug(val?: string | null): val is ZodiacSignSlug {
  if (!val) return false;
  return Object.prototype.hasOwnProperty.call(ZODIAC_COMPATIBILITY_MAP, val.toLowerCase());
}

export function getZodiacCompatibilityProfile(slug: ZodiacSignSlug): ZodiacCompatibilityProfile {
  return ZODIAC_COMPATIBILITY_MAP[slug];
}

/**
 * Parses `/compatibility`, `/compatibility/:sign`, `/compatibility/:sign1/:sign2`
 * cleanly and flags unknown or overly nested routes as `mode: 'invalid'` so they
 * render a helpful recovery view and remain non-indexable (`noindex`).
 */
export function parseCompatibilityPath(pathname: string): CompatibilityRouteState {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const lower = clean.toLowerCase();

  if (lower !== '/compatibility' && !lower.startsWith('/compatibility/')) {
    return DEFAULT_COMPATIBILITY_ROUTE;
  }

  if (lower === '/compatibility') {
    return {
      isActive: true,
      mode: 'landing',
      sign1: null,
      sign2: null,
      rawPath: '/compatibility',
    };
  }

  const segments = lower
    .replace(/^\/compatibility\/?/, '')
    .split('/')
    .filter(Boolean);

  if (segments.length === 1) {
    const s1 = segments[0];
    if (isCompatibilityZodiacSlug(s1)) {
      return {
        isActive: true,
        mode: 'sign',
        sign1: s1,
        sign2: null,
        rawPath: `/compatibility/${s1}`,
      };
    }
    return {
      isActive: true,
      mode: 'invalid',
      sign1: null,
      sign2: null,
      rawPath: clean,
    };
  }

  if (segments.length === 2) {
    const [s1, s2] = segments;
    if (isCompatibilityZodiacSlug(s1) && isCompatibilityZodiacSlug(s2)) {
      return {
        isActive: true,
        mode: 'pair',
        sign1: s1,
        sign2: s2,
        rawPath: `/compatibility/${s1}/${s2}`,
      };
    }
    return {
      isActive: true,
      mode: 'invalid',
      sign1: null,
      sign2: null,
      rawPath: clean,
    };
  }

  return {
    isActive: true,
    mode: 'invalid',
    sign1: null,
    sign2: null,
    rawPath: clean,
  };
}

export const COMPATIBILITY_LANDING_EDUCATIONAL_SECTIONS = [
  {
    heading: 'How Sun Sign Compatibility Works',
    body:
      'Sun Sign compatibility examines how two zodiac signs interact through four classical lenses: elemental affinity (Fire, Earth, Air, Water), modality rhythm (Cardinal initiation, Fixed endurance, Mutable adaptability), angular aspect geometry around the 12-sign wheel, and the relationship between each sign’s ruling planets. Together, these patterns illuminate where communication flows naturally and where mindful adjustment builds lasting strength.',
  },
  {
    heading: 'Why ASTRO MILAAN Uses a Hybrid Approach',
    body:
      'A Sun Sign check gives quick, accessible insight into personality expression and romantic chemistry without requiring birth charts or login. Yet traditional Vedic astrology (Jyotish) places deeper weight on the sidereal Moon sign (Chandra Rashi), Venus, Mars, and—when exact birth time is available—the Ascendant (Lagna), 7th house, and Navamsa (D9). ASTRO MILAAN keeps these two methodologies clearly separated so you can explore instant Sun Sign compatibility first and optionally layer personalized Vedic chart insights whenever you wish.',
  },
  {
    heading: 'Interpreting Compatibility Scores Mindfully',
    body:
      'High compatibility scores highlight ease and shared instincts, while moderate or contrasting scores often reflect pairs that learn tremendously from one another through clear communication and mutual respect. Zodiac compatibility is a reflective guide for self-awareness and empathy—never a fatalistic verdict or scientific guarantee about marriage or relationship outcomes.',
  },
];

export const COMPATIBILITY_LANDING_FAQS: CompatibilityFaqItem[] = [
  {
    question: 'Do I need my birth time or an account to check Zodiac Compatibility?',
    answer:
      'No. Instant Sun Sign Compatibility across all 144 zodiac combinations works immediately without login, registration, or birth details. You can optionally enter birth dates, times, and cities to unlock personalized Vedic Moon and planetary insights.',
  },
  {
    question: 'How are ASTRO MILAAN’s Sun Sign compatibility scores calculated?',
    answer:
      'Every pair is evaluated deterministically using four traditional astrological dimensions: elemental harmony, modality dynamics, zodiac aspect angle (Conjunction, Sextile, Square, Trine, Opposition, Semi-sextile, Quincunx), and planetary rulership synergy. The same pair always produces consistent, transparent scores rather than random numbers.',
  },
  {
    question: 'What is the difference between Zodiac Compatibility and 36-Guna Kundli Matching?',
    answer:
      'Zodiac Compatibility compares Sun Signs (and optional sidereal Moon/planetary placements) for broad love, friendship, communication, and emotional dynamics. Traditional Kundli Matching calculates 8-fold Ashtakoota Guna Milan (36 points), Manglik Dosha, Nadi, Bhakoot, and D1/D9 charts specifically for Vedic marriage compatibility.',
  },
  {
    question: 'What happens if I do not know my exact birth time for Vedic Insights?',
    answer:
      'ASTRO MILAAN never fabricates Ascendant (Lagna), houses, or D9 Navamsa charts when birth time is unknown. If you check "Birth Time Unknown", we still provide valid sidereal Moon sign and planetary sign insights while clearly explaining which time-sensitive metrics are withheld.',
  },
  {
    question: 'Are same-sign zodiac matches compatible?',
    answer:
      'Yes. Same-sign couples share an instant instinctive understanding of each other’s needs, humor, and pace. Their main growth area is balancing mirrored habits so both partners bring fresh perspective when stress arises.',
  },
];
