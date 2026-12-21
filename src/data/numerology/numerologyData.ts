/**
 * ASTRO MILAAN — Original Numerology Reference Data (Numbers 1–9, Master Numbers 11/22/33,
 * Karmic Debt 13/14/16/19, Traditions, Explore Topics, Vedic Integration & 10 FAQs).
 *
 * Written in original ASTRO MILAAN editorial voice as a traditional reflective framework
 * without unverified scientific claims or guaranteed outcome promises.
 */

export interface CoreNumberProfile {
  number: number;
  archetype: string;
  planetaryAssociation: string;
  traditionalThemes: string;
  introduction: string;
  traditionalMeaning: string;
  strengths: string[];
  challenges: string[];
  careerTendencies: string;
  relationshipTendencies: string;
  personalDevelopment: string;
  relatedNumbers: number[];
  traditionalMantraNote: string;
}

export interface MasterNumberProfile {
  number: 11 | 22 | 33;
  title: string;
  baseRoot: number;
  symbolicMeaning: string;
  strengths: string[];
  challenges: string[];
  personalityCharacteristics: string;
  careerTendencies: string;
  relationshipTendencies: string;
  personalGrowthThemes: string;
}

export interface KarmicDebtProfile {
  compound: 13 | 14 | 16 | 19;
  reducedTo: number;
  title: string;
  theme: string;
  guidance: string;
}

export interface NumerologyFaqItem {
  question: string;
  answer: string;
}

export const NUMEROLOGY_DISCLAIMER =
  'Numerology on ASTRO MILAAN is presented as a traditional symbolic and reflective belief system rather than an experimentally established predictive science. Calculations are deterministic mathematical reductions of your name and birth date and do not guarantee specific personal, financial, health, or relationship outcomes.';

export const NUMEROLOGY_CORE_NUMBERS: ReadonlyArray<CoreNumberProfile> = [
  {
    number: 1,
    archetype: 'The Pioneer & Leader',
    planetaryAssociation: 'Sun (Surya) — Vedic & Chaldean tradition',
    traditionalThemes: 'Leadership, independence, confidence and initiative.',
    introduction:
      'Number 1 marks the starting point of the 1–9 cycle, traditionally symbolising original thought, self-reliance, and the courage to chart a distinct path.',
    traditionalMeaning:
      'In both Vedic Anka Shastra and Western numerology, 1 represents individual agency, focus, and pioneering momentum. Associated with the Sun in Vedic and Chaldean traditions, it reflects clarity of purpose and a preference for taking ownership of one’s choices.',
    strengths: [
      'Self-motivated initiative and decisive leadership',
      'Original thinking and willingness to begin new projects',
      'Strong sense of personal responsibility and resilience',
      'Clarity of vision under pressure',
    ],
    challenges: [
      'Impatience with slower collaborative paces',
      'Reluctance to ask for help or share authority',
      'Tendency toward stubbornness when feeling unrecognised',
    ],
    careerTendencies:
      'Often drawn to entrepreneurship, executive leadership, independent consulting, product creation, architecture, or roles where autonomy and strategic ownership are valued.',
    relationshipTendencies:
      'Values mutual respect, honesty, and space for personal individuality. Relationships deepen when confident initiative is balanced with attentive listening and shared decision-making.',
    personalDevelopment:
      'Practising collaborative humility, delegating meaningfully, and allowing others to shine alongside your own leadership.',
    relatedNumbers: [3, 5, 9],
    traditionalMantraNote: 'Traditionally linked with Surya (Sun) contemplation and morning discipline.',
  },
  {
    number: 2,
    archetype: 'The Diplomat & Peacemaker',
    planetaryAssociation: 'Moon (Chandra) — Vedic & Chaldean tradition',
    traditionalThemes: 'Cooperation, sensitivity, harmony and partnership.',
    introduction:
      'Number 2 embodies duality, empathy, and the art of bringing differing perspectives into constructive balance.',
    traditionalMeaning:
      'Associated with the Moon in Vedic and Chaldean traditions, 2 symbolises receptivity, emotional intelligence, intuition, and patient teamwork. Rather than pushing through force, Number 2 achieves lasting results through tact, timing, and thoughtful alliance.',
    strengths: [
      'Genuine empathy, diplomacy, and mediation skills',
      'Attentiveness to subtle emotional cues and details',
      'Loyal, supportive presence in teams and families',
      'Natural appreciation for rhythm, art, and harmony',
    ],
    challenges: [
      'Over-sensitivity to criticism or tense environments',
      'Indecisiveness when trying to satisfy everyone',
      'Setting personal boundaries too softly',
    ],
    careerTendencies:
      'Well aligned with counselling, mediation, human resources, diplomacy, healthcare, design, client relations, and collaborative research.',
    relationshipTendencies:
      'Deeply devoted, affectionate, and attentive to emotional security. Thrives with partners who communicate gently, honour trust, and reciprocate warmth.',
    personalDevelopment:
      'Building quiet self-assurance, expressing personal preferences clearly, and trusting intuition without absorbing others’ stress.',
    relatedNumbers: [1, 6, 7],
    traditionalMantraNote: 'Traditionally associated with Chandra (Moon) calm reflection and emotional poise.',
  },
  {
    number: 3,
    archetype: 'The Creative Communicator',
    planetaryAssociation: 'Jupiter (Guru) — Vedic & Chaldean tradition',
    traditionalThemes: 'Creativity, communication, expression and optimism.',
    introduction:
      'Number 3 celebrates articulate expression, imagination, and the uplifting energy of shared ideas and wisdom.',
    traditionalMeaning:
      'Linked with Jupiter (Guru) in Vedic and Chaldean numerology, 3 blends creative enthusiasm with curiosity, teaching, and optimistic expansion. It encourages expressing insights through speech, writing, mentorship, or the arts.',
    strengths: [
      'Natural storytelling, communication, and persuasive warmth',
      'Creative versatility and imaginative problem-solving',
      'Optimistic outlook that lifts group morale',
      'Curiosity for learning, teaching, and cultural exchange',
    ],
    challenges: [
      'Spreading attention across too many simultaneous ideas',
      'Avoiding routine follow-through after initial excitement fades',
      'Speaking impulsively without pausing to verify details',
    ],
    careerTendencies:
      'Frequently drawn to writing, media, teaching, marketing, public speaking, performing arts, coaching, advisory work, and creative entrepreneurship.',
    relationshipTendencies:
      'Brings humour, warmth, and lively conversation to partnerships. Benefits from grounding playful energy with consistent emotional presence during serious moments.',
    personalDevelopment:
      'Channelling creative abundance into focused priorities and pairing inspiration with disciplined completion.',
    relatedNumbers: [1, 5, 6, 9],
    traditionalMantraNote: 'Traditionally associated with Guru (Jupiter) study, gratitude, and ethical speech.',
  },
  {
    number: 4,
    archetype: 'The Architect & Builder',
    planetaryAssociation: 'Rahu (North Lunar Node) — Vedic & Chaldean tradition',
    traditionalThemes: 'Discipline, structure, stability and practicality.',
    introduction:
      'Number 4 represents dependable foundations, methodical craftsmanship, and turning abstract ideas into lasting reality.',
    traditionalMeaning:
      'Across numerology traditions, 4 symbolises the four corners of a sturdy structure—order, patience, and pragmatic execution. In Vedic and Chaldean symbolism, its link with Rahu also highlights unconventional problem-solving and original engineering behind a disciplined exterior.',
    strengths: [
      'Dependable work ethic, precision, and systematic organisation',
      'Ability to build durable processes and long-term plans',
      'Steadfast loyalty and pragmatic judgment',
      'Courage to question outdated norms and engineer better systems',
    ],
    challenges: [
      'Rigidity when unexpected changes disrupt plans',
      'Overworking at the expense of rest and spontaneity',
      'Self-criticism when outcomes are less than flawless',
    ],
    careerTendencies:
      'Suited to engineering, software systems, operations, architecture, finance, auditing, project management, law, and technical crafts.',
    relationshipTendencies:
      'Expresses care through dependability, practical support, and loyalty. Deepens bonds by making room for emotional warmth and unplanned joy alongside commitments.',
    personalDevelopment:
      'Embracing constructive flexibility while preserving the integrity and craftsmanship that make Number 4 reliable.',
    relatedNumbers: [2, 6, 8],
    traditionalMantraNote: 'Traditionally encourages grounded routines, clarity of mind, and patient perseverance.',
  },
  {
    number: 5,
    archetype: 'The Explorer & Catalyst',
    planetaryAssociation: 'Mercury (Budha) — Vedic & Chaldean tradition',
    traditionalThemes: 'Freedom, adaptability, curiosity and change.',
    introduction:
      'Number 5 stands at the dynamic midpoint of 1–9, representing versatility, quick intellect, and engagement with a changing world.',
    traditionalMeaning:
      'Associated with Mercury (Budha) in Vedic and Chaldean traditions, 5 symbolises agile communication, commercial savvy, travel, and learning through direct experience. It thrives where curiosity and movement are welcomed.',
    strengths: [
      'Quick adaptability and resourcefulness in shifting situations',
      'Sharp analytical wit, eloquence, and networking ease',
      'Openness to diverse cultures, technologies, and ideas',
      'Refreshing energy that prevents stagnation',
    ],
    challenges: [
      'Restlessness with repetitive or slow-moving commitments',
      'Overcommitting to novelty before finishing current tasks',
      'Impulsive decisions made under boredom',
    ],
    careerTendencies:
      'Thrives in communications, trade, journalism, travel, product strategy, sales, digital media, consulting, and multi-disciplinary roles.',
    relationshipTendencies:
      'Values intellectual companionship, trust, and shared adventures. Flourishes when personal freedom is paired with clear, dependable communication.',
    personalDevelopment:
      'Cultivating mindful focus and recognising that selective commitment can actually widen long-term freedom.',
    relatedNumbers: [1, 3, 6],
    traditionalMantraNote: 'Traditionally linked with Budha (Mercury) clarity of intellect and measured speech.',
  },
  {
    number: 6,
    archetype: 'The Nurturer & Steward',
    planetaryAssociation: 'Venus (Shukra) — Vedic & Chaldean tradition',
    traditionalThemes: 'Responsibility, care, family and harmony.',
    introduction:
      'Number 6 reflects heartfelt stewardship, aesthetic grace, and the desire to create welcoming, harmonious communities.',
    traditionalMeaning:
      'Linked with Venus (Shukra) in Vedic and Chaldean traditions, 6 brings together warmth, artistic refinement, ethical duty, and domestic care. It symbolises service offered with dignity and beauty.',
    strengths: [
      'Warm hospitality, protectiveness, and sense of responsibility',
      'Refined aesthetic sensibility and eye for harmony',
      'Trustworthy mentorship and steady emotional support',
      'Ability to reconcile differences within families and groups',
    ],
    challenges: [
      'Over-giving or taking on obligations that belong to others',
      'Perfectionism in home or relationship expectations',
      'Neglecting self-care while tending to everyone else',
    ],
    careerTendencies:
      'Well matched to design, hospitality, education, healthcare, family advisory, architecture, wellness, arts, and community leadership.',
    relationshipTendencies:
      'Devoted, romantic, and deeply invested in home and partnership harmony. Thrives when care is balanced with healthy boundaries and mutual appreciation.',
    personalDevelopment:
      'Honouring personal replenishment and allowing loved ones room to learn from their own choices.',
    relatedNumbers: [2, 3, 9],
    traditionalMantraNote: 'Traditionally linked with Shukra (Venus) grace, gratitude, and harmonious living.',
  },
  {
    number: 7,
    archetype: 'The Seeker & Analyst',
    planetaryAssociation: 'Ketu (South Lunar Node) — Vedic & Chaldean tradition',
    traditionalThemes: 'Analysis, introspection, spirituality and knowledge.',
    introduction:
      'Number 7 looks beneath surface appearances, representing contemplative inquiry, pattern recognition, and inner wisdom.',
    traditionalMeaning:
      'Associated with Ketu in Vedic and Chaldean traditions, 7 bridges rational investigation with quiet spiritual reflection. It values authenticity, depth of study, and solitude that refines understanding.',
    strengths: [
      'Penetrating analytical thinking and research depth',
      'Quiet intuition and philosophical perspective',
      'Independence from superficial trends or peer pressure',
      'Sincere devotion to truth and mastery of craft',
    ],
    challenges: [
      'Withdrawing emotionally when misunderstood',
      'Over-analysing decisions into hesitation',
      'Scepticism that can delay warm trust',
    ],
    careerTendencies:
      'Naturally suited to scientific research, analytics, technology architecture, philosophy, writing, psychology, academia, auditing, and spiritual study.',
    relationshipTendencies:
      'Values depth, intellectual sincerity, and respectful personal space over small talk. Builds lasting loyalty when feelings are shared openly rather than held in silence.',
    personalDevelopment:
      'Balancing solitary reflection with warm everyday connection and sharing hard-won insights generously.',
    relatedNumbers: [2, 5, 9],
    traditionalMantraNote: 'Traditionally associated with Ketu contemplation, meditation, and quiet inner clarity.',
  },
  {
    number: 8,
    archetype: 'The Executive & Organiser',
    planetaryAssociation: 'Saturn (Shani) — Vedic & Chaldean tradition',
    traditionalThemes: 'Ambition, organisation, management and material responsibility.',
    introduction:
      'Number 8 represents balanced stewardship of effort, resources, and long-term institutional impact.',
    traditionalMeaning:
      'Associated with Saturn (Shani) in Vedic and Chaldean symbolism, 8 teaches that enduring authority grows through patience, fairness, accountability, and ethical management of material affairs.',
    strengths: [
      'Strategic foresight and organisational capability',
      'Endurance, discipline, and composure under heavy responsibility',
      'Practical judgment in finance, governance, and operations',
      'Strong sense of justice and earned accountability',
    ],
    challenges: [
      'Measuring self-worth strictly by external milestones',
      'Appearing guarded or overly austere during stressful periods',
      'Impatience with disorganisation or vague promises',
    ],
    careerTendencies:
      'Aligned with finance, corporate leadership, law, real estate, manufacturing, institutional governance, entrepreneurship, and large-scale operations.',
    relationshipTendencies:
      'Loyal, protective, and committed to long-term stability. Relationships flourish when work-life balance and gentle emotional openness are intentionally nurtured.',
    personalDevelopment:
      'Pairing ambitious stewardship with compassion, patience, and gratitude for non-material richness.',
    relatedNumbers: [4, 6, 1],
    traditionalMantraNote: 'Traditionally linked with Shani (Saturn) ethical service, humility, and steady perseverance.',
  },
  {
    number: 9,
    archetype: 'The Humanitarian & Finisher',
    planetaryAssociation: 'Mars (Mangal) — Vedic & Chaldean tradition',
    traditionalThemes: 'Compassion, courage, humanitarianism and completion.',
    introduction:
      'Number 9 completes the single-digit cycle, blending courageous initiative with broad-hearted empathy and perspective.',
    traditionalMeaning:
      'Linked with Mars (Mangal) in Vedic and Chaldean numerology, 9 channels decisive vitality toward larger purpose, selfless contribution, and bringing chapters to wise closure.',
    strengths: [
      'Courageous advocacy, generosity, and wide perspective',
      'Creative synthesis and emotional maturity',
      'Natural leadership in community or mission-driven initiatives',
      'Resilience in closing old chapters and inspiring renewal',
    ],
    challenges: [
      'Carrying emotional intensity or righteous frustration too heavily',
      'Difficulty letting go of past grievances or unfinished causes',
      'Overextending energy for others without pacing oneself',
    ],
    careerTendencies:
      'Drawn to medicine, humanitarian leadership, teaching, defence/emergency services, arts, non-profit strategy, architecture, and mentoring.',
    relationshipTendencies:
      'Passionate, protective, and big-hearted. Thrives when idealistic expectations are grounded in everyday patience and forgiveness.',
    personalDevelopment:
      'Channelling dynamic courage with calm detachment and recognising healthy closure as a gateway to growth.',
    relatedNumbers: [1, 3, 6],
    traditionalMantraNote: 'Traditionally linked with Mangal (Mars) courageous discipline and compassionate service.',
  },
];

export const CORE_NUMBER_MAP: Readonly<Record<number, CoreNumberProfile>> = Object.fromEntries(
  NUMEROLOGY_CORE_NUMBERS.map((item) => [item.number, item])
);

export const MASTER_NUMBER_PROFILES: ReadonlyArray<MasterNumberProfile> = [
  {
    number: 11,
    title: 'Master Number 11 — The Intuitive Illuminator',
    baseRoot: 2,
    symbolicMeaning:
      'In Pythagorean numerology, 11 doubles the pioneering spark of 1 while resolving to the intuitive diplomacy of 2. It traditionally symbolises heightened perceptiveness, creative inspiration, and serving as a bridge between insight and practical empathy.',
    strengths: [
      'Sharp intuitive awareness and imaginative foresight',
      'Ability to inspire, counsel, and uplift others through authentic voice',
      'Sensitivity to subtle patterns, aesthetics, and human motivation',
    ],
    challenges: [
      'Heightened nervous tension or overthinking when ungrounded',
      'Self-doubt between ambitious ideals and everyday realities',
      'Absorbing emotional turbulence from surrounding environments',
    ],
    personalityCharacteristics:
      'Often reflective, perceptive, and quietly charismatic, blending the independence of 1 with the empathetic listening of 2.',
    careerTendencies:
      'Commonly resonates with mentoring, counselling, creative arts, spiritual education, diplomacy, writing, architecture, and visionary advisory work.',
    relationshipTendencies:
      'Seeks soulful honesty, calm communication, and emotionally safe partnership rather than surface-level interaction.',
    personalGrowthThemes:
      'Grounding inspiration in steady daily routines, trusting inner perception without perfectionism, and protecting emotional calm.',
  },
  {
    number: 22,
    title: 'Master Number 22 — The Master Builder',
    baseRoot: 4,
    symbolicMeaning:
      'Known in Pythagorean numerology as the Master Builder, 22 combines the collaborative sensitivity of doubled 2 with the structured discipline of root 4. It symbolises translating lofty visions into tangible, enduring systems that benefit many.',
    strengths: [
      'Capacity to pair big-picture vision with methodical execution',
      'Practical leadership, institutional planning, and long-term endurance',
      'Ability to organise people and resources around constructive purpose',
    ],
    challenges: [
      'Heavy self-imposed pressure to achieve monumental outcomes',
      'Frustration when real-world progress moves slower than vision',
      'Tendency to retreat into rigid control under stress',
    ],
    personalityCharacteristics:
      'Pragmatic yet far-sighted, steady under responsibility, and motivated by creating meaningful, lasting work.',
    careerTendencies:
      'Well suited to large-scale architecture, engineering, social enterprise, diplomacy, systems design, finance, and institutional leadership.',
    relationshipTendencies:
      'Dependable, protective, and future-focused; benefits from slowing down to celebrate small everyday moments with loved ones.',
    personalGrowthThemes:
      'Building step by patient step, delegating trustingly, and letting purpose guide ambition rather than anxiety.',
  },
  {
    number: 33,
    title: 'Master Number 33 — The Compassionate Teacher',
    baseRoot: 6,
    symbolicMeaning:
      'In Pythagorean numerology, 33 unites the expressive warmth of doubled 3 with the nurturing stewardship of root 6. Traditionally called the Master Teacher, it represents compassionate mentorship, creative healing, and ethical service.',
    strengths: [
      'Warm, articulate empathy and uplifting teaching presence',
      'Deep commitment to family, community welfare, and creative harmony',
      'Ability to transform personal lessons into encouragement for others',
    ],
    challenges: [
      'Taking excessive emotional responsibility for others’ choices',
      'Burnout from constant giving without restorative boundaries',
      'Idealistic disappointment when others do not reciprocate equally',
    ],
    personalityCharacteristics:
      'Encouraging, expressive, service-minded, and attuned to the emotional wellbeing of families and communities.',
    careerTendencies:
      'Resonates with education, counselling, healthcare, expressive arts, community leadership, social work, and mindful hospitality.',
    relationshipTendencies:
      'Warm, devoted, and nurturing; flourishes in balanced relationships where mutual care replaces one-sided sacrifice.',
    personalGrowthThemes:
      'Practising compassionate boundaries, honouring personal creativity, and teaching by calm example rather than over-functioning.',
  },
];

export const MASTER_NUMBER_MAP: Readonly<Record<number, MasterNumberProfile>> = Object.fromEntries(
  MASTER_NUMBER_PROFILES.map((item) => [item.number, item])
);

export const KARMIC_DEBT_PROFILES: ReadonlyArray<KarmicDebtProfile> = [
  {
    compound: 13,
    reducedTo: 4,
    title: 'Karmic Debt 13/4 — Discipline & Steadfast Craft',
    theme: 'Invites consistent effort, patience with foundational steps, and overcoming shortcuts through honest craftsmanship.',
    guidance: 'Break ambitious goals into structured daily habits and celebrate steady incremental progress.',
  },
  {
    compound: 14,
    reducedTo: 5,
    title: 'Karmic Debt 14/5 — Mindful Freedom & Moderation',
    theme: 'Highlights balancing curiosity and adaptability with self-restraint, follow-through, and thoughtful commitments.',
    guidance: 'Pair openness to change with clear anchors in routine, health, and promises kept.',
  },
  {
    compound: 16,
    reducedTo: 7,
    title: 'Karmic Debt 16/7 — Humility & Authentic Insight',
    theme: 'Encourages letting go of fragile ego expectations in favour of genuine self-awareness and grounded wisdom.',
    guidance: 'Welcome honest feedback, value sincerity over appearances, and nurture quiet inner reflection.',
  },
  {
    compound: 19,
    reducedTo: 1,
    title: 'Karmic Debt 19/1 — Independent Yet Cooperative Leadership',
    theme: 'Calls for uniting self-reliance with openness to mutual support, empathy, and shared credit.',
    guidance: 'Lead decisively while remaining receptive to collaboration, mentorship, and gratitude.',
  },
];

export const NUMEROLOGY_TYPES_CARDS = [
  {
    id: 'pythagorean',
    title: 'Pythagorean Numerology',
    status: 'Interactive Calculator Available',
    isInteractive: true,
    systemKey: 'pythagorean' as const,
    summary:
      'Rooted in classical Greek mathematical philosophy attributed to Pythagoras, assigning letters A–Z sequentially across 1–9 and preserving Master Numbers 11, 22, and 33.',
    ctaLabel: 'Use Pythagorean Calculator',
  },
  {
    id: 'chaldean',
    title: 'Chaldean Numerology',
    status: 'Interactive Calculator Available',
    isInteractive: true,
    systemKey: 'chaldean' as const,
    summary:
      'An ancient Babylonian sound-vibration method mapping letters onto 1–8 (reserving 9 as sacred) and reading the unreduced compound total alongside its single-digit root.',
    ctaLabel: 'Use Chaldean Calculator',
  },
  {
    id: 'tamil',
    title: 'Tamil Numerology (Enn Kanitham)',
    status: 'Educational Overview',
    isInteractive: false,
    systemKey: null,
    summary:
      'A classical South Indian tradition drawing on Vedic planetary associations (1–9), compound birth-day and life-path digits, and traditional Tamil naming conventions.',
    ctaLabel: 'Read Historical Overview',
  },
  {
    id: 'kabbalah',
    title: 'Kabbalah Numerology (Gematria)',
    status: 'Educational Overview',
    isInteractive: false,
    systemKey: null,
    summary:
      'Derived from Hebrew mystical traditions focusing strictly on the numerical value of names (Gematria) rather than birth dates to explore contemplative spiritual themes.',
    ctaLabel: 'Read Historical Overview',
  },
] as const;

export const OTHER_NUMEROLOGY_NUMBERS_CARDS = [
  {
    id: 'life-path',
    title: 'Life Path Numbers (Bhagyank)',
    description: 'Calculated from your complete birth date (day, month, year) to outline overarching life themes and learning cycles.',
    targetId: 'numerology-calculator',
    badge: 'Calculated Live',
  },
  {
    id: 'master-numbers',
    title: 'Master Numbers (11, 22, 33)',
    description: 'Double-digit Pythagorean numbers preserved before single-digit reduction for heightened intuitive, building, or teaching symbolism.',
    targetId: 'master-numbers-section',
    badge: 'Dedicated Guide + Calculator',
  },
  {
    id: 'sun-numbers',
    title: 'Sun Numbers',
    description: 'Derived from your birth day and birth month reduced to 1–9, reflecting your outward rhythm and response to annual cycles.',
    targetId: 'numerology-calculator',
    badge: 'Calculated Live',
  },
  {
    id: 'karmic-debt',
    title: 'Karmic Debt Numbers (13, 14, 16, 19)',
    description: 'Traditional compound totals appearing before reduction that spotlight themes of discipline, moderation, humility, or shared leadership.',
    targetId: 'numerology-calculator',
    badge: 'Detected Automatically',
  },
  {
    id: 'birth-date',
    title: 'Birth Date Numbers (Mulank)',
    description: 'Calculated solely from the calendar day of birth (1–31 reduced to 1–9), representing natural temperament and daily instincts.',
    targetId: 'numerology-calculator',
    badge: 'Calculated Live',
  },
  {
    id: 'destiny-numbers',
    title: 'Destiny / Expression Numbers',
    description: 'Derived from all letters in your full name under Pythagorean or Chaldean mapping to reflect skills, expression, and worldly contribution.',
    targetId: 'numerology-calculator',
    badge: 'Calculated Live',
  },
] as const;

export interface ExploreMoreNumerologyTopic {
  id: string;
  title: string;
  subtitle: string;
  insight: string;
  actionType: 'route' | 'section';
  routeSlug?: string;
  sectionId?: string;
  ctaLabel: string;
}

export const EXPLORE_MORE_NUMEROLOGY_TOPICS: ReadonlyArray<ExploreMoreNumerologyTopic> = [
  {
    id: 'marriage-numerology',
    title: 'Marriage and Numerology',
    subtitle: 'Partnership Harmony & Shared Values',
    insight:
      'In traditional reflective practice, couples compare Mulank (day temperament) and Life Path numbers alongside Vedic Kundli Matching to discuss communication rhythms and long-term priorities.',
    actionType: 'route',
    routeSlug: 'kundli-matching',
    ctaLabel: 'Explore Kundli Matching',
  },
  {
    id: 'finance-numerology',
    title: 'Finance and Numerology',
    subtitle: 'Stewardship & Practical Planning',
    insight:
      'Numbers such as 4, 6, and 8 traditionally emphasise structured budgeting, steady stewardship, and long-term asset responsibility rather than shortcuts or speculative promises.',
    actionType: 'section',
    sectionId: 'numbers-1-to-9',
    ctaLabel: 'Explore Number 8 & 4 Themes',
  },
  {
    id: 'career-numerology',
    title: 'Career and Numerology',
    subtitle: 'Strengths & Work Environments',
    insight:
      'Comparing your Life Path and Destiny numbers helps reflect on whether you thrive in autonomous leadership (1, 8), creative communication (3, 5), research (7), or people-centred care (2, 6, 9).',
    actionType: 'section',
    sectionId: 'numerology-calculator',
    ctaLabel: 'Calculate Your Destiny Number',
  },
  {
    id: 'food-numerology',
    title: 'Food and Numerology',
    subtitle: 'Traditional Planetary Wellness Balance',
    insight:
      'Some Vedic lifestyle traditions pair planetary numbers (Sun, Moon, Jupiter, Mercury, Venus, Saturn, Mars) with seasonal sattvic nourishment and mindful eating habits for everyday balance.',
    actionType: 'section',
    sectionId: 'numerology-benefits',
    ctaLabel: 'Read Reflective Benefits',
  },
  {
    id: 'numerology-compatibility',
    title: 'Numerology Compatibility',
    subtitle: 'Comparing Core Vibrations & Signs',
    insight:
      'Explore how complementary core numbers interact—such as steady 4 grounding lively 5, or empathetic 2 balancing decisive 1—alongside our full Zodiac Compatibility tool.',
    actionType: 'route',
    routeSlug: '__compatibility__',
    ctaLabel: 'Open Zodiac Compatibility',
  },
  {
    id: 'lucky-vehicle-number',
    title: 'Lucky Vehicle Number & Muhurat',
    subtitle: 'Registration Digits & Auspicious Delivery',
    insight:
      'In Indian custom, families often sum vehicle registration digits to 1–9 to check harmony with their Mulank and combine it with an auspicious Vehicle Purchase Shubh Muhurat.',
    actionType: 'route',
    routeSlug: 'shubh-muhurat',
    ctaLabel: 'Check Vehicle Purchase Muhurat',
  },
];

export const NUMEROLOGY_FAQS: ReadonlyArray<NumerologyFaqItem> = [
  {
    question: 'What numbers are considered in numerology?',
    answer:
      'Numerology primarily works with single-digit root numbers from 1 to 9, along with Master Numbers 11, 22, and 33 in Pythagorean numerology and unreduced compound totals (such as 14, 19, 23, 24, or 32) in Chaldean numerology. Some traditions also note Karmic Debt compound totals (13, 14, 16, and 19) before reduction.',
  },
  {
    question: 'Is Number 4 unlucky according to numerology?',
    answer:
      'No. While certain East Asian linguistic traditions associate the pronunciation of four with misfortune, numerology itself views Number 4 constructively as the archetype of structure, discipline, engineering, loyalty, and steady foundation-building.',
  },
  {
    question: 'Why is Number 22 considered a Master Number?',
    answer:
      'In Pythagorean numerology, double-digit repeating numbers (11, 22, and 33) are preserved before single-digit reduction because they symbolically amplify their base digit. Number 22 doubles the collaborative insight of 2 while resolving to the architectural discipline of 4—earning the traditional title of "Master Builder".',
  },
  {
    question: 'Which number is considered the unluckiest in numerology?',
    answer:
      'Authentic numerology does not label any single number from 1 to 9 as universally "unlucky". Every number carries both constructive strengths and growth challenges—for instance, Number 8 emphasises patience and accountability, while Number 4 asks for structured persistence rather than shortcuts.',
  },
  {
    question: 'How is Mulank calculated?',
    answer:
      'Mulank (Birth Number or Psychic Number) is calculated strictly from the calendar day of your birth (1 to 31), reduced to a single digit between 1 and 9. For example, if you were born on 15-12-1998, you add the digits of day 15: 1 + 5 = 6, so your Mulank is 6.',
  },
  {
    question: 'How is Life Path Number calculated?',
    answer:
      'Life Path Number (Bhagyank) uses your complete birth date by reducing the day, month, and year separately and then adding those results together. For 15-12-1998: Day (1+5=6), Month (1+2=3), Year (1+9+9+8=27 → 2+7=9); Final sum: 6 + 3 + 9 = 18 → 1 + 8 = 9. Under Pythagorean convention, sums of 11, 22, or 33 are preserved as Master Numbers.',
  },
  {
    question: 'What is the difference between Pythagorean and Chaldean Numerology?',
    answer:
      'Pythagorean numerology maps letters A–Z sequentially across numbers 1 to 9 and preserves Master Numbers 11, 22, and 33. Chaldean numerology assigns letters based on traditional sound vibrations across numbers 1 to 8 (reserving 9 as sacred and unassigned to any letter) and places special emphasis on the unreduced compound name total alongside its single-digit root.',
  },
  {
    question: 'Can my name affect my numerology calculation?',
    answer:
      'Yes, name-based numbers—specifically your Destiny (Expression), Soul Urge, and Personality numbers—are derived directly from the letters of your full name. Your birth-date numbers (Mulank, Life Path, and Sun Number), however, remain permanently anchored to your date of birth regardless of name changes.',
  },
  {
    question: 'What is the difference between Destiny Number and Life Path Number?',
    answer:
      'Your Life Path Number (Bhagyank) is calculated from your complete date of birth and traditionally symbolises the broader journey, lessons, and recurring themes of life. Your Destiny (Expression) Number is calculated from the letters of your full name and reflects your expressive talents, inclinations, and how you contribute outwardly.',
  },
  {
    question: 'What are Master Numbers 11, 22 and 33?',
    answer:
      'Master Numbers 11, 22, and 33 are double-digit numbers preserved in Pythagorean numerology rather than immediately reduced to 2, 4, and 6. Traditionally, 11 symbolises intuitive illumination, 22 represents large-scale practical building, and 33 reflects compassionate teaching and service.',
  },
];
