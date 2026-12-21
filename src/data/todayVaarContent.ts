/**
 * ASTRO MILAAN — Today Vaar Content, 7-Vaar Vedic Guide, Related Links & FAQs
 *
 * Shared between TodayVaarView, TodayVaarGuideSection, and src/config/seoRegistry.ts (FAQPage JSON-LD).
 * All recommendations represent traditional Vedic astrological beliefs — never medical,
 * legal, or financial advice, and never advising users to delay emergency or necessary care.
 */

export interface VaarGuideEntry {
  /** Standard JS/UTC weekday index: 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
  weekdayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  englishName: string;
  hindiName: string;
  sanskritName: string;
  rulingPlanet: string;
  rulingPlanetSanskrit: string;
  planetSymbol: string;
  deityAssociation: string;
  traditionalColor: string;
  traditionalThemeShort: string;
  traditionalThemes: string;
  planetarySignificance: string;
  traditionalCharacteristics: string;
  whatToDo: readonly string[];
  whatNotToDo: readonly string[];
  educationalExplanation: string;
  /** Distinct subtle badge accent token aligned with ASTRO MILAAN cream/gold/brown palette */
  accentTone: string;
}

export interface RelatedPanchangLink {
  label: string;
  href: string;
  slug: string;
  description: string;
}

export interface VaarFaqItem {
  question: string;
  answer: string;
}

export const VAAR_TRADITIONAL_DISCLAIMER =
  'Traditional Vedic Guidance Note: Vaar associations and daily activity suggestions reflect classical Hindu Panchang traditions and cultural beliefs, not guaranteed outcomes or scientific predictions. Never delay necessary medical care, surgery, legal assistance, emergency action, or prudent financial decisions based on weekday traditions.';

/**
 * Indexed by standard weekday index (0 = Sunday .. 6 = Saturday) for O(1) lookup from astronomical calculations.
 */
export const VAAR_GUIDE_BY_INDEX: Record<0 | 1 | 2 | 3 | 4 | 5 | 6, VaarGuideEntry> = {
  0: {
    weekdayIndex: 0,
    englishName: 'Sunday',
    hindiName: 'Ravivar',
    sanskritName: 'Ravivara',
    rulingPlanet: 'Sun',
    rulingPlanetSanskrit: 'Surya',
    planetSymbol: '☉',
    deityAssociation: 'Lord Surya (Sun)',
    traditionalColor: 'Warm Gold & Saffron',
    traditionalThemeShort: 'Leadership, Vitality, Confidence and Clarity',
    traditionalThemes: 'Leadership, authority, confidence, identity and independence.',
    planetarySignificance:
      'Ruled by Surya (the Sun), the source of light, vitality, and rhythmic time in Jyotish. Surya symbolizes self-respect, responsibility, clarity of purpose, and steady energy.',
    traditionalCharacteristics:
      'Traditionally viewed as a bright, active day suited to setting direction, reviewing personal goals, honoring elders, and tending to health and physical vitality.',
    whatToDo: [
      'Focus on leadership and planning.',
      'Review personal goals.',
      'Work on professional responsibilities.',
      'Focus on health and well-being.',
      'Plan major purchases after proper evaluation.',
    ],
    whatNotToDo: [
      'Avoid ego-driven arguments.',
      'Avoid unnecessary conflicts.',
      'Balance individual decisions with teamwork.',
      'Avoid overconfidence.',
    ],
    educationalExplanation:
      'In the classical planetary-hour (Hora) sequence, the first Hora after local sunrise on Sunday belongs to Surya, which is why the Hindu Panchang names this sunrise-to-sunrise day Ravivar (or Adityavar).',
    accentTone: 'bg-[#FFF3CC] text-[#7A3510] border-[#E4B852]',
  },
  1: {
    weekdayIndex: 1,
    englishName: 'Monday',
    hindiName: 'Somwar',
    sanskritName: 'Somavara',
    rulingPlanet: 'Moon',
    rulingPlanetSanskrit: 'Chandra (Soma)',
    planetSymbol: '☽',
    deityAssociation: 'Lord Shiva & Chandra',
    traditionalColor: 'Pearl White & Silver',
    traditionalThemeShort: 'Mind, Emotions, Creativity and Serenity',
    traditionalThemes: 'Mind, emotions, creativity, water and agriculture.',
    planetarySignificance:
      'Ruled by Chandra (the Moon), known in Vedic texts as Soma, the significator of mind (Manas), emotional steadiness, nourishment, and imagination.',
    traditionalCharacteristics:
      'Traditionally associated with calm reflection, artistic pursuits, domestic harmony, agriculture, water-related undertakings, and devotional worship of Lord Shiva.',
    whatToDo: [
      'Explore creative and artistic activities.',
      'Purchase clothes or jewellery according to personal preference.',
      'Begin agricultural or farming-related activities.',
      'Plan personal trips.',
    ],
    whatNotToDo: [
      'Avoid unnecessary arguments.',
      'Take time before making emotionally driven decisions.',
      'Review long-term commitments carefully.',
    ],
    educationalExplanation:
      'Monday begins at local sunrise under the Hora of Chandra. In Hindu tradition, Somwar is closely linked with meditative stillness, Lord Shiva worship, and mindful emotional balance.',
    accentTone: 'bg-[#F8F4EC] text-[#5C3618] border-[#D8C5A0]',
  },
  2: {
    weekdayIndex: 2,
    englishName: 'Tuesday',
    hindiName: 'Mangalwar',
    sanskritName: 'Mangalavara',
    rulingPlanet: 'Mars',
    rulingPlanetSanskrit: 'Mangala (Kuja)',
    planetSymbol: '♂',
    deityAssociation: 'Lord Hanuman & Kartikeya',
    traditionalColor: 'Terracotta Red & Coral',
    traditionalThemeShort: 'Courage, Energy, Discipline and Determination',
    traditionalThemes: 'Courage, energy, ambition, land and physical strength.',
    planetarySignificance:
      'Ruled by Mangala (Mars), representing drive, physical vigor, decisive action, land, engineering, and protective courage.',
    traditionalCharacteristics:
      'Traditionally considered a vigorous day suited to disciplined exertion, athletics, technical or construction planning, and focused effort requiring willpower.',
    whatToDo: [
      'Begin sports or physical activities.',
      'Focus on construction-related planning.',
      'Work on property-related matters.',
      'Take up disciplined and challenging tasks.',
    ],
    whatNotToDo: [
      'Avoid unnecessary confrontations.',
      'Exercise caution in impulsive decisions.',
      'Do not delay necessary medical treatment or emergency care based on weekday beliefs.',
    ],
    educationalExplanation:
      'Mangalwar is governed by the first sunrise Hora of Mangala (Mars). While folklore often cautions against hasty quarrels on Tuesdays, classical Panchang scholarship always evaluates complete Tithi, Nakshatra, and real-world prudence rather than weekday labels alone.',
    accentTone: 'bg-[#FCECE4] text-[#7E2B14] border-[#E0A992]',
  },
  3: {
    weekdayIndex: 3,
    englishName: 'Wednesday',
    hindiName: 'Budhwar',
    sanskritName: 'Budhavara',
    rulingPlanet: 'Mercury',
    rulingPlanetSanskrit: 'Budha',
    planetSymbol: '☿',
    deityAssociation: 'Lord Ganesha & Vishnu',
    traditionalColor: 'Sage Green & Emerald',
    traditionalThemeShort: 'Intelligence, Communication, Learning and Trade',
    traditionalThemes: 'Communication, logic, intelligence, calculation and learning.',
    planetarySignificance:
      'Ruled by Budha (Mercury), the Vedic significator of intellect (Buddhi), speech, writing, mathematics, commerce, and clear analysis.',
    traditionalCharacteristics:
      'Traditionally regarded as favorable for study, accounting, publishing, commercial negotiations, and organized planning where precision matters.',
    whatToDo: [
      'Begin educational courses.',
      'Undertake writing and publishing tasks.',
      'Start business planning.',
      'Focus on communication and analytical work.',
      'Plan Grah Pravesh according to the complete Muhurat.',
    ],
    whatNotToDo: [
      'Avoid careless communication.',
      'Avoid decisions based only on assumptions.',
      'Review important business documents carefully.',
    ],
    educationalExplanation:
      'Budhwar starts at sunrise with the Hora of Budha. Its association with clear reasoning makes it a traditional favorite for academic milestones, documentation, and commercial reviews.',
    accentTone: 'bg-[#EEF5EA] text-[#355528] border-[#BDD3B2]',
  },
  4: {
    weekdayIndex: 4,
    englishName: 'Thursday',
    hindiName: 'Guruwar',
    sanskritName: 'Guruvara (Brihaspativara)',
    rulingPlanet: 'Jupiter',
    rulingPlanetSanskrit: 'Brihaspati (Guru)',
    planetSymbol: '♃',
    deityAssociation: 'Lord Brihaspati & Vishnu',
    traditionalColor: 'Turmeric Yellow & Ochre',
    traditionalThemeShort: 'Wisdom, Knowledge and Spiritual Growth',
    traditionalThemes: 'Wisdom, knowledge, righteousness, spirituality, expansion and prosperity.',
    planetarySignificance:
      'Ruled by Guru / Brihaspati (Jupiter), revered in Vedic astrology as the preceptor of wisdom, ethics (Dharma), higher learning, mentorship, and benevolent growth.',
    traditionalCharacteristics:
      'Widely regarded in Panchang tradition as one of the most auspicious weekdays for study, spiritual practice, seeking counsel from teachers, and constructive long-term plans.',
    whatToDo: [
      'Focus on spiritual and religious activities.',
      'Seek guidance from teachers and elders.',
      'Plan educational activities.',
      'Consider career development and professional opportunities.',
      'Review marriage-related decisions with appropriate Muhurat guidance.',
    ],
    whatNotToDo: [
      'Avoid unnecessary arguments with elders or teachers.',
      'Avoid overconfidence.',
      'Make important decisions after proper evaluation.',
    ],
    educationalExplanation:
      'Guruwar begins at local sunrise under the Hora of Brihaspati (Jupiter). In classical Muhurta texts, Guruwar combined with supportive Tithi and Nakshatra is frequently favored for teaching, spiritual study, and auspicious beginnings.',
    accentTone: 'bg-[#FFF4D1] text-[#6B3B0A] border-[#E6BE58]',
  },
  5: {
    weekdayIndex: 5,
    englishName: 'Friday',
    hindiName: 'Shukrawar',
    sanskritName: 'Shukravara',
    rulingPlanet: 'Venus',
    rulingPlanetSanskrit: 'Shukra',
    planetSymbol: '♀',
    deityAssociation: 'Goddess Lakshmi & Devi',
    traditionalColor: 'Ivory Cream & Soft Rose',
    traditionalThemeShort: 'Harmony, Arts, Beauty and Relationships',
    traditionalThemes: 'Luxury, beauty, romance, arts, creativity and relationships.',
    planetarySignificance:
      'Ruled by Shukra (Venus), associated in Jyotish with aesthetics, music, dance, diplomacy, grace, comforts, and affectionate bonds.',
    traditionalCharacteristics:
      'Traditionally viewed as a pleasant, creative day well suited to cultural gatherings, fine arts, family harmony, and thoughtful personal care.',
    whatToDo: [
      'Explore music, dance and artistic activities.',
      'Plan social gatherings.',
      'Focus on relationships.',
      'Purchase personal or lifestyle items according to budget.',
    ],
    whatNotToDo: [
      'Avoid unnecessary luxury spending.',
      'Avoid impulsive financial decisions.',
      'Evaluate commitments carefully.',
    ],
    educationalExplanation:
      'Shukrawar takes its name from the sunrise Hora of Shukra (Venus). Traditional Panchang guidance balances its creative, social qualities with mindful moderation in spending and commitments.',
    accentTone: 'bg-[#FBF0F0] text-[#742E3B] border-[#E2BDC3]',
  },
  6: {
    weekdayIndex: 6,
    englishName: 'Saturday',
    hindiName: 'Shanivaar',
    sanskritName: 'Shanivara',
    rulingPlanet: 'Saturn',
    rulingPlanetSanskrit: 'Shani',
    planetSymbol: '♄',
    deityAssociation: 'Lord Shani & Hanuman',
    traditionalColor: 'Deep Indigo & Charcoal',
    traditionalThemeShort: 'Discipline, Patience, Justice and Service',
    traditionalThemes: 'Discipline, justice, patience, hard work, responsibility and service.',
    planetarySignificance:
      'Ruled by Shani (Saturn), the Vedic teacher of perseverance, accountability, fairness, humility, and enduring craftsmanship.',
    traditionalCharacteristics:
      'Traditionally suited to steady long-term work, maintenance, charitable service, structural tasks, and patient reflection rather than hurried shortcuts.',
    whatToDo: [
      'Focus on disciplined and long-term work.',
      'Help needy people.',
      'Undertake household maintenance.',
      'Work on iron, steel or oil-related professional activities where relevant.',
      'Practice patience and responsibility.',
    ],
    whatNotToDo: [
      'Avoid unnecessary conflicts.',
      'Avoid careless or rushed decisions.',
      'Do not postpone necessary healthcare, legal assistance or emergency action because of traditional weekday beliefs.',
    ],
    educationalExplanation:
      'Shanivaar begins at local sunrise under the Hora of Shani (Saturn). In authentic Jyotish, Saturn rewards sincerity, patience, and ethical service—not fear or superstition.',
    accentTone: 'bg-[#EFECE8] text-[#3F2E24] border-[#C9BCAD]',
  },
};

/**
 * Ordered Monday -> Sunday for the "Complete Guide to All 7 Vaars of the Week" educational section.
 */
export const SEVEN_VAARS_MONDAY_FIRST: readonly VaarGuideEntry[] = [
  VAAR_GUIDE_BY_INDEX[1], // Monday - Somwar
  VAAR_GUIDE_BY_INDEX[2], // Tuesday - Mangalwar
  VAAR_GUIDE_BY_INDEX[3], // Wednesday - Budhwar
  VAAR_GUIDE_BY_INDEX[4], // Thursday - Guruwar
  VAAR_GUIDE_BY_INDEX[5], // Friday - Shukrawar
  VAAR_GUIDE_BY_INDEX[6], // Saturday - Shanivaar
  VAAR_GUIDE_BY_INDEX[0], // Sunday - Ravivar
];

/**
 * Verified existing Panchang routes in ASTRO MILAAN (zero broken links).
 */
export const RELATED_VAAR_PANCHANG_LINKS: readonly RelatedPanchangLink[] = [
  {
    label: 'Today Panchang',
    href: '/astrology/services/today-panchang',
    slug: 'today-panchang',
    description: 'Complete five-limb Hindu Panchang with Tithi, Nakshatra, Yoga, Karana, and Muhurat.',
  },
  {
    label: 'Tomorrow Panchang',
    href: '/astrology/services/tomorrow-panchang',
    slug: 'tomorrow-panchang',
    description: 'Preview tomorrow’s sunrise, Tithi transitions, and daily Vedic almanac.',
  },
  {
    label: 'Today Tithi',
    href: '/astrology/services/today-tithi',
    slug: 'today-tithi',
    description: 'Live lunar day, Shukla & Krishna Paksha, sunrise Udaya Tithi, and exact timings.',
  },
  {
    label: 'Choghadiya',
    href: '/astrology/services/choghadiya',
    slug: 'choghadiya',
    description: 'Day and night Amrit, Shubh, Labh, Char, Rog, Kaal, and Udveg Muhurat periods.',
  },
  {
    label: 'Rahu Kaal',
    href: '/astrology/services/rahu-kaal',
    slug: 'rahu-kaal',
    description: 'City-wise daily Rahu Kaal, Yamagandam, and Gulika Kaal windows from sunrise to sunset.',
  },
  {
    label: 'Hora',
    href: '/astrology/services/hora',
    slug: 'hora',
    description: '24 hourly planetary rulers starting with the day’s Vaar lord at local sunrise.',
  },
  {
    label: 'Karana',
    href: '/astrology/services/karana',
    slug: 'karana',
    description: 'Half-Tithi lunar divisions across the 7 movable (Chara) and 4 fixed (Sthira) Karanas.',
  },
];

/**
 * 10 educational FAQs for Today Vaar — shared with src/config/seoRegistry.ts for FAQPage JSON-LD.
 */
export const TODAY_VAAR_FAQS: readonly VaarFaqItem[] = [
  {
    question: 'What is Vaar in Hindu Panchang?',
    answer:
      'Vaar (also spelled Vara) is the Hindu solar weekday and one of the five essential limbs (Panch-Anga) of the Vedic Panchang alongside Tithi, Nakshatra, Yoga, and Karana. Each of the seven Vaars—Somwar, Mangalwar, Budhwar, Guruwar, Shukrawar, Shanivaar, and Ravivar—is traditionally associated with a ruling planet (Graha).',
  },
  {
    question: 'How is Vaar calculated?',
    answer:
      'In the Vedic Panchang system, Vaar is calculated astronomically from local sunrise to the next local sunrise for a specific latitude, longitude, and IANA timezone. The planetary ruler of the first Hora (planetary hour) at sunrise defines the Vaar for that entire sunrise-to-sunrise cycle.',
  },
  {
    question: 'Does Hindu Vaar change at midnight or sunrise?',
    answer:
      'Hindu Vaar changes at local sunrise, not at civil midnight (12:00 AM). For example, on a Thursday civil calendar date before Thursday’s local sunrise, Wednesday’s Vaar (Budhwar) remains in force until the Sun rises, at which point Thursday’s Vaar (Guruwar) begins and continues until Friday’s sunrise.',
  },
  {
    question: 'Which planet rules each weekday?',
    answer:
      'The seven Vedic weekdays and their classical planetary lords are: Sunday (Ravivar) ruled by the Sun (Surya), Monday (Somwar) ruled by the Moon (Chandra), Tuesday (Mangalwar) ruled by Mars (Mangala), Wednesday (Budhwar) ruled by Mercury (Budha), Thursday (Guruwar) ruled by Jupiter (Brihaspati), Friday (Shukrawar) ruled by Venus (Shukra), and Saturday (Shanivaar) ruled by Saturn (Shani).',
  },
  {
    question: 'What is the significance of Guruwar?',
    answer:
      'Guruwar (Thursday) is ruled by Jupiter (Brihaspati), the planet of wisdom, righteousness, teaching, and expansion in Vedic astrology. Traditionally, Guruwar is valued for learning, spiritual reflection, seeking advice from mentors or elders, and planning constructive educational or career milestones.',
  },
  {
    question: 'What is the significance of Somwar?',
    answer:
      'Somwar (Monday) is ruled by the Moon (Chandra/Soma), symbolizing the mind, emotions, creativity, water, and nourishment. It is traditionally associated with calm reflection, artistic work, agricultural activities, and devotional remembrance of Lord Shiva.',
  },
  {
    question: 'Which Vaar is associated with Lord Shiva?',
    answer:
      'Somwar (Monday) is traditionally associated with Lord Shiva, who is also revered as Someshwara—the bearer of the crescent Moon (Soma). Many devotees observe peaceful prayers, meditation, or traditional Somwar fasting on Mondays.',
  },
  {
    question: 'Why is Saturday associated with Shani?',
    answer:
      'Saturday is called Shanivaar because the first planetary Hora after sunrise on Saturday belongs to Shani (Saturn). In Vedic tradition, Shani represents discipline, justice, patience, accountability, and humble service, encouraging steady long-term effort rather than rushed actions.',
  },
  {
    question: 'Does Vaar alone determine an auspicious Muhurat?',
    answer:
      'No. In classical Vedic Muhurta shastra, Vaar is only one of five Panchang limbs. An authentic Muhurat evaluates Tithi, Vaar, Nakshatra, Yoga, Karana, Lagna, and personal factors together—and weekday traditions should never be used to postpone urgent medical, legal, or practical decisions.',
  },
  {
    question: "How can I check today's Vaar for my city?",
    answer:
      "Select your state or search your city in the Today Vaar calculator at the top of this page. ASTRO MILAAN resolves your city's exact coordinates and IANA timezone, computes your local sunrise and next sunrise, and displays the currently active sunrise-based Vaar with a live transition countdown.",
  },
];
