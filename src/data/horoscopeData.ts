import {
  ZodiacSignSlug,
  ZodiacSignMeta,
  HoroscopePeriod,
  HoroscopeDayVariant,
  HoroscopeCategoryKey,
  HoroscopeCategoryContent,
  HoroscopeEntryRecord
} from '../types';

export const DEFAULT_PUBLISH_TIME_IST = '00:05'; // 12:05 AM Asia/Kolkata

export const HOROSCOPE_CATEGORY_ORDER: HoroscopeCategoryKey[] = [
  'overall',
  'love',
  'career',
  'money',
  'wellbeing'
];

export const HOROSCOPE_CATEGORY_LABELS: Record<HoroscopeCategoryKey, string> = {
  overall: 'Overall',
  love: 'Love',
  career: 'Career',
  money: 'Money',
  wellbeing: 'Wellbeing'
};

export const ZODIAC_SIGNS: ZodiacSignMeta[] = [
  {
    slug: 'aries',
    name: 'Aries',
    sanskritName: 'Mesha',
    glyph: '♈',
    dateRange: 'Mar 21 – Apr 19',
    element: 'Fire',
    rulingPlanet: 'Mars (Mangal)',
    traits: ['Courageous', 'Pioneering', 'Direct', 'Warm-Hearted'],
    oneLineSummary: 'Bold initiative and clear-hearted action open meaningful doors today.',
    defaultLuckyColors: ['Amber Flame', 'Saffron Gold', 'Coral Red', 'Warm Terracotta'],
    defaultLuckyNumbers: [1, 7, 9, 18],
    imageUrl: 'https://i.ibb.co/pvLq4m55/Ornate-Golden-Aries-Ram-Mandala.png'
  },
  {
    slug: 'taurus',
    name: 'Taurus',
    sanskritName: 'Vrishabha',
    glyph: '♉',
    dateRange: 'Apr 20 – May 20',
    element: 'Earth',
    rulingPlanet: 'Venus (Shukra)',
    traits: ['Grounded', 'Devoted', 'Patient', 'Refined'],
    oneLineSummary: 'Steady patience and practical wisdom strengthen both security and relationships.',
    defaultLuckyColors: ['Emerald Green', 'Warm Cream', 'Rose Gold', 'Sandstone'],
    defaultLuckyNumbers: [6, 2, 15, 24],
    imageUrl: 'https://i.ibb.co/wNxDgxtc/Golden-Taurus-Zodiac-Medallion.png'
  },
  {
    slug: 'gemini',
    name: 'Gemini',
    sanskritName: 'Mithuna',
    glyph: '♊',
    dateRange: 'May 21 – Jun 20',
    element: 'Air',
    rulingPlanet: 'Mercury (Budha)',
    traits: ['Articulate', 'Curious', 'Adaptable', 'Perceptive'],
    oneLineSummary: 'Thoughtful dialogue and intellectual agility bring fresh clarity to key plans.',
    defaultLuckyColors: ['Sunlit Yellow', 'Mint Sage', 'Ivory Pearl', 'Citrine Gold'],
    defaultLuckyNumbers: [5, 14, 3, 23],
    imageUrl: 'https://i.ibb.co/Y7k7YBrz/Gemini-Twins-in-Celestial-Gold.png'
  },
  {
    slug: 'cancer',
    name: 'Cancer',
    sanskritName: 'Karka',
    glyph: '♋',
    dateRange: 'Jun 21 – Jul 22',
    element: 'Water',
    rulingPlanet: 'Moon (Chandra)',
    traits: ['Intuitive', 'Nurturing', 'Protective', 'Empathetic'],
    oneLineSummary: 'Emotional intuition and domestic harmony guide your best decisions.',
    defaultLuckyColors: ['Moonlit Silver', 'Pearl White', 'Soft Seafoam', 'Warm Ivory'],
    defaultLuckyNumbers: [2, 7, 11, 20],
    imageUrl: 'https://i.ibb.co/4Ztm72DD/Ornate-Golden-Cancer-Zodiac-Emblem.png'
  },
  {
    slug: 'leo',
    name: 'Leo',
    sanskritName: 'Simha',
    glyph: '♌',
    dateRange: 'Jul 23 – Aug 22',
    element: 'Fire',
    rulingPlanet: 'Sun (Surya)',
    traits: ['Radiant', 'Generous', 'Assured', 'Loyal'],
    oneLineSummary: 'Creative confidence and generous leadership inspire trust in your circle.',
    defaultLuckyColors: ['Royal Gold', 'Marigold Orange', 'Sunburst Amber', 'Warm Bronze'],
    defaultLuckyNumbers: [1, 10, 19, 4],
    imageUrl: 'https://i.ibb.co/hJqm9LN6/Regal-Leo-Zodiac-Emblem.png'
  },
  {
    slug: 'virgo',
    name: 'Virgo',
    sanskritName: 'Kanya',
    glyph: '♍',
    dateRange: 'Aug 23 – Sep 22',
    element: 'Earth',
    rulingPlanet: 'Mercury (Budha)',
    traits: ['Discerning', 'Methodical', 'Attentive', 'Graceful'],
    oneLineSummary: 'Mindful organization and refined attention to detail turn effort into lasting progress.',
    defaultLuckyColors: ['Olive Green', 'Wheat Gold', 'Warm Linen', 'Forest Moss'],
    defaultLuckyNumbers: [5, 8, 14, 23],
    imageUrl: 'https://i.ibb.co/chD0SQdd/Luminous-Virgo-Zodiac-Emblem.png'
  },
  {
    slug: 'libra',
    name: 'Libra',
    sanskritName: 'Tula',
    glyph: '♎',
    dateRange: 'Sep 23 – Oct 22',
    element: 'Air',
    rulingPlanet: 'Venus (Shukra)',
    traits: ['Harmonious', 'Diplomatic', 'Fair-Minded', 'Gracious'],
    oneLineSummary: 'Balanced perspective and sincere diplomacy restore harmony in partnerships.',
    defaultLuckyColors: ['Champagne Gold', 'Soft Ivory', 'Alabaster', 'Pastel Peach'],
    defaultLuckyNumbers: [6, 15, 9, 24],
    imageUrl: 'https://i.ibb.co/fG4C9mWd/Ornate-Golden-Libra-Celestial-Emblem.png'
  },
  {
    slug: 'scorpio',
    name: 'Scorpio',
    sanskritName: 'Vrishchika',
    glyph: '♏',
    dateRange: 'Oct 23 – Nov 21',
    element: 'Water',
    rulingPlanet: 'Mars & Ketu',
    traits: ['Focused', 'Resilient', 'Discerning', 'Transformative'],
    oneLineSummary: 'Deep focus and quiet determination help you uncover what truly matters.',
    defaultLuckyColors: ['Deep Maroon', 'Rust Gold', 'Copper Bronze', 'Warm Ochre'],
    defaultLuckyNumbers: [9, 18, 4, 27],
    imageUrl: 'https://i.ibb.co/cXJmdvK7/Golden-Scorpio-Celestial-Emblem.png'
  },
  {
    slug: 'sagittarius',
    name: 'Sagittarius',
    sanskritName: 'Dhanu',
    glyph: '♐',
    dateRange: 'Nov 22 – Dec 21',
    element: 'Fire',
    rulingPlanet: 'Jupiter (Brihaspati)',
    traits: ['Optimistic', 'Philosophical', 'Expansive', 'Honest'],
    oneLineSummary: 'Expansive vision and higher learning illuminate your next personal milestone.',
    defaultLuckyColors: ['Turmeric Yellow', 'Saffron Gold', 'Warm Amber', 'Sand Gold'],
    defaultLuckyNumbers: [3, 12, 21, 9],
    imageUrl: 'https://i.ibb.co/SDvB7kDz/Golden-Sagittarius-Archer-Zodiac-Emblem.png'
  },
  {
    slug: 'capricorn',
    name: 'Capricorn',
    sanskritName: 'Makara',
    glyph: '♑',
    dateRange: 'Dec 22 – Jan 19',
    element: 'Earth',
    rulingPlanet: 'Saturn (Shani)',
    traits: ['Disciplined', 'Strategic', 'Steadfast', 'Principled'],
    oneLineSummary: 'Structured discipline and long-term vision reward your steady commitment.',
    defaultLuckyColors: ['Earthy Slate', 'Warm Bronze', 'Deep Taupe', 'Antique Gold'],
    defaultLuckyNumbers: [8, 17, 4, 26],
    imageUrl: 'https://i.ibb.co/DHT6QpLs/Golden-Capricorn-Goat-in-Cosmic-Frame.png'
  },
  {
    slug: 'aquarius',
    name: 'Aquarius',
    sanskritName: 'Kumbha',
    glyph: '♒',
    dateRange: 'Jan 20 – Feb 18',
    element: 'Air',
    rulingPlanet: 'Saturn (Shani)',
    traits: ['Visionary', 'Independent', 'Humanitarian', 'Original'],
    oneLineSummary: 'Original ideas and collaborative alliances spark constructive breakthroughs.',
    defaultLuckyColors: ['Sapphire Blue', 'Electric Teal', 'Silver Mist', 'Warm Gold'],
    defaultLuckyNumbers: [4, 11, 22, 8],
    imageUrl: 'https://i.ibb.co/BHHRY9sD/Ornate-Aquarius-Water-Bearer-Zodiac-Emblem.png'
  },
  {
    slug: 'pisces',
    name: 'Pisces',
    sanskritName: 'Meena',
    glyph: '♓',
    dateRange: 'Feb 19 – Mar 20',
    element: 'Water',
    rulingPlanet: 'Jupiter (Brihaspati)',
    traits: ['Compassionate', 'Imaginative', 'Spiritual', 'Gentle'],
    oneLineSummary: 'Spiritual poise and creative empathy bring gentle renewal to your path.',
    defaultLuckyColors: ['Sea Green', 'Soft Gold', 'Lavender Mist', 'Warm Cream'],
    defaultLuckyNumbers: [3, 7, 12, 21],
    imageUrl: 'https://i.ibb.co/ns0mfS2k/Golden-Pisces-Koi-Constellation.png'
  }
];

export const ZODIAC_SIGN_MAP: Record<ZodiacSignSlug, ZodiacSignMeta> = ZODIAC_SIGNS.reduce(
  (acc, item) => {
    acc[item.slug] = item;
    return acc;
  },
  {} as Record<ZodiacSignSlug, ZodiacSignMeta>
);

export function isValidZodiacSign(val?: string | null): val is ZodiacSignSlug {
  if (!val) return false;
  return Object.prototype.hasOwnProperty.call(ZODIAC_SIGN_MAP, val.toLowerCase());
}

/**
 * Returns current date & time components in Asia/Kolkata (IST)
 */
export function getIstNowParts(referenceDate: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  isoDate: string;
} {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const parts = formatter.formatToParts(referenceDate);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = p.value;
    }
  }

  const year = parseInt(map.year || '2026', 10);
  const month = parseInt(map.month || '10', 10);
  const day = parseInt(map.day || '25', 10);
  const hour = parseInt(map.hour === '24' ? '0' : map.hour || '0', 10);
  const minute = parseInt(map.minute || '0', 10);
  const isoDate = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return { year, month, day, hour, minute, isoDate };
}

/**
 * Shifts an ISO date string (YYYY-MM-DD) by `days` calendar days cleanly in UTC
 */
export function shiftIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  const ry = dt.getUTCFullYear();
  const rm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

/**
 * Computes the effective "Today" date in Asia/Kolkata based on `publishTimeIst` (default 00:05 IST).
 * Before 00:05 IST, yesterday's cycle remains active; at/after 00:05 IST, today's cycle is active.
 */
export function getEffectiveIstToday(
  publishTimeIst: string = DEFAULT_PUBLISH_TIME_IST,
  referenceDate: Date = new Date()
): string {
  const { hour, minute, isoDate } = getIstNowParts(referenceDate);
  const [pubHourStr, pubMinStr] = publishTimeIst.split(':');
  const pubHour = parseInt(pubHourStr || '0', 10);
  const pubMin = parseInt(pubMinStr || '5', 10);

  const currentMinutes = hour * 60 + minute;
  const publishMinutes = pubHour * 60 + pubMin;

  if (currentMinutes < publishMinutes) {
    return shiftIsoDate(isoDate, -1);
  }
  return isoDate;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) as "Friday, Apr 24, 2026"
 */
export function formatHoroscopeDateLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(dt);
}

export function formatMonthDayShort(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(dt);
}

export function formatShortDateRange(startIso: string, endIso: string): string {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const sDate = new Date(Date.UTC(sy, sm - 1, sd, 12, 0, 0));
  const eDate = new Date(Date.UTC(ey, em - 1, ed, 12, 0, 0));

  const sFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(sDate);
  const eFmt = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(eDate);
  return `${sFmt} – ${eFmt}`;
}

export function getPeriodWindow(
  period: HoroscopePeriod,
  effectiveTodayIst: string,
  offset: number = 0,
  customDate?: string
): {
  startDate: string;
  endDate: string;
  displayDateLabel: string;
  dayVariant?: HoroscopeDayVariant;
} {
  if (period === 'daily') {
    let targetDate = customDate || shiftIsoDate(effectiveTodayIst, offset);
    const yesterdayIso = shiftIsoDate(effectiveTodayIst, -1);
    const tomorrowIso = shiftIsoDate(effectiveTodayIst, 1);

    let dayVariant: HoroscopeDayVariant | undefined;
    if (targetDate === effectiveTodayIst) dayVariant = 'today';
    else if (targetDate === yesterdayIso) dayVariant = 'yesterday';
    else if (targetDate === tomorrowIso) dayVariant = 'tomorrow';

    return {
      startDate: targetDate,
      endDate: targetDate,
      displayDateLabel: formatHoroscopeDateLabel(targetDate),
      dayVariant
    };
  }

  if (period === 'weekly') {
    const [y, m, d] = effectiveTodayIst.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    // Monday-start week
    const dayOfWeek = dt.getUTCDay(); // 0=Sun..6=Sat
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayIso = shiftIsoDate(effectiveTodayIst, diffToMonday + offset * 7);
    const sundayIso = shiftIsoDate(mondayIso, 6);
    return {
      startDate: mondayIso,
      endDate: sundayIso,
      displayDateLabel: `Week of ${formatShortDateRange(mondayIso, sundayIso)}`
    };
  }

  if (period === 'monthly') {
    const [y, m] = effectiveTodayIst.split('-').map(Number);
    const targetMonthDate = new Date(Date.UTC(y, m - 1 + offset, 1, 12, 0, 0));
    const ty = targetMonthDate.getUTCFullYear();
    const tm = targetMonthDate.getUTCMonth();
    const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();

    const startDate = `${ty}-${String(tm + 1).padStart(2, '0')}-01`;
    const endDate = `${ty}-${String(tm + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC'
    }).format(targetMonthDate);

    return {
      startDate,
      endDate,
      displayDateLabel: label
    };
  }

  // yearly
  const [y] = effectiveTodayIst.split('-').map(Number);
  const targetYear = (y || 2026) + offset;
  return {
    startDate: `${targetYear}-01-01`,
    endDate: `${targetYear}-12-31`,
    displayDateLabel: `Year ${targetYear} Vedic Forecast`
  };
}

interface SignSeedProfile {
  overviewThemes: string[];
  overallPreviews: string[];
  overallBodies: string[][];
  lovePreviews: string[];
  loveBodies: string[][];
  careerPreviews: string[];
  careerBodies: string[][];
  moneyPreviews: string[];
  moneyBodies: string[][];
  wellbeingPreviews: string[];
  wellbeingBodies: string[][];
  vedicTips: Record<HoroscopeCategoryKey, string>;
}

const SIGN_READING_PROFILES: Record<ZodiacSignSlug, SignSeedProfile> = {
  aries: {
    overviewThemes: [
      'A dynamic day lies ahead, Aries. The planetary energy encourages you to take initiative and trust your instincts. Stay focused, be open to new opportunities, and maintain balance in your relationships.',
      'Dynamic fire energy surrounds your chart, helping you cut through hesitation and initiate meaningful dialogue. Balancing boldness with patient listening turns a promising spark into lasting progress.',
      'A supportive transit through your house of initiative brings fresh creative confidence. Step forward with sincerity while leaving space for collaborative input from those who share your vision.'
    ],
    overallPreviews: [
      'A positive and productive day. Your confidence helps you make steady progress.',
      'Constructive planetary alignment favors decisive yet thoughtful action.',
      'Clear priorities and calm confidence open doors in personal matters.'
    ],
    overallBodies: [
      [
        'Today brings a refreshing wave of clarity and self-assurance for Aries natives. Where recent days may have felt scattered with competing priorities, the current transit helps you distinguish between urgent distractions and goals that genuinely matter.',
        'People around you respond warmly to your candor when it is paired with patience. Take the lead on a conversation or personal plan you have been postponing, and trust that steady follow-through will speak louder than grand promises.'
      ],
      [
        'Your natural pioneering spirit is highlighted, encouraging you to take a constructive first step on an important objective. Even a small adjustment to your daily schedule creates noticeable breathing room.',
        'Keep your pace measured during the afternoon hours. When you combine your signature courage with grounded reflection, others naturally rally behind your direction.'
      ]
    ],
    lovePreviews: [
      'Meaningful conversations bring you closer to your loved ones. Express your feelings with honesty.',
      'Sincere affection and attentive listening deepen emotional bonds.',
      'Open-hearted dialogue brings refreshing harmony to relationships.'
    ],
    loveBodies: [
      [
        'Your relationships benefit from patient and honest communication today. Make room for the other person’s point of view before making a decision. If you are single, a friendly conversation may help you understand what you value in a connection. Treat this as general guidance, not a guaranteed prediction.',
        'The stars bring warmth and deeper understanding to your relationships, Aries. Expressing your feelings with sincerity and patience helps strengthen mutual trust.'
      ],
      [
        'Your relationships benefit from patient and honest communication today. Make room for the other person’s point of view before making a decision. If you are single, a friendly conversation may help you understand what you value in a connection. Treat this as general guidance, not a guaranteed prediction.',
        'Heartfelt presence matters far more than dramatic gestures in your close relationships right now. Sharing your genuine hopes with your partner invites reassuring reciprocity and mutual warmth.'
      ]
    ],
    careerPreviews: [
      'New opportunities may arise at work. Your leadership and problem-solving skills get noticed.',
      'Focused execution and clear communication earn quiet recognition.',
      'Strategic leadership helps resolve a long-standing workplace bottleneck.'
    ],
    careerBodies: [
      [
        'Professional momentum builds steadily when you concentrate on completing high-impact tasks before taking on new commitments. Colleagues and mentors appreciate your direct, solution-oriented approach during team discussions.',
        'If you are preparing a proposal, presentation, or career transition, outline your key milestones clearly—practical structure will make your ambitious ideas shine.'
      ],
      [
        'Your ability to act decisively sets a constructive tone at work. Use the morning window to tackle analytical or high-concentration responsibilities while your focus is sharpest.',
        'Collaborative projects benefit when you invite quieter team members to share their perspective before finalizing the plan.'
      ]
    ],
    moneyPreviews: [
      'Financially stable day. Avoid impulsive spending and focus on long-term goals.',
      'Mindful budgeting and measured choices protect your long-term goals.',
      'Review recurring commitments before approving new discretionary expenses.'
    ],
    moneyBodies: [
      [
        'Financial steadiness comes from honoring your planned budget rather than giving in to impulse purchases. It is a favorable window to review savings targets, organize upcoming household bills, or compare practical options before committing funds.',
        'Long-term security grows when every rupee is aligned with your core priorities rather than momentary convenience.'
      ],
      [
        'A measured approach to finances serves you well. If an appealing offer or upgrade catches your eye, give yourself twenty-four hours to evaluate whether it truly adds lasting value.',
        'Discussing shared financial goals transparently with family members brings peace of mind.'
      ]
    ],
    wellbeingPreviews: [
      'Your energy levels are high. A short walk or meditation can help you stay centered and maintain mental clarity.',
      'Gentle stretching and unhurried evening wind-down restore vitality.',
      'Mindful breathing and outdoor movement keep your energy centered.'
    ],
    wellbeingBodies: [
      [
        'Your physical stamina is strong, yet Mars energy can occasionally tempt you to push past subtle signs of fatigue. Balance brisk movement or exercise with consistent hydration and unhurried meals.',
        'Setting aside fifteen minutes of screen-free quiet before sleep will help your mind unwind and restore deep, restful energy.'
      ],
      [
        'Channel restless mental energy into a grounding walk, light mobility work, or pranayama breathing. Maintaining a steady rhythm between activity and pause keeps both mood and vitality resilient.'
      ]
    ],
    vedicTips: {
      overall: 'Begin your morning with two minutes of quiet gratitude facing east.',
      love: 'Speak from warmth rather than urgency when discussing sensitive topics.',
      career: 'Complete your single most important task before checking routine messages.',
      money: 'Pause overnight before confirming non-essential purchases.',
      wellbeing: 'Include warm herbal infusion and neck-shoulder stretches in your evening routine.'
    }
  },
  taurus: {
    overviewThemes: [
      'Venus blesses your sign with grounded poise, helping you cultivate stability in both relationships and material plans. Trust your steady pace—what you build methodically now carries enduring value.',
      'A calm, restorative planetary influence encourages you to simplify your commitments and focus on quality over quantity across work and home life.'
    ],
    overallPreviews: [
      'Steady patience and grounded choices bring reassuring progress.',
      'Practical wisdom helps you create harmony at home and work.'
    ],
    overallBodies: [
      [
        'Taurus natives thrive today by leaning into their natural appreciation for steadiness and craftsmanship. Rather than rushing to match someone else’s hurried tempo, honor the deliberate rhythm that lets you do your best work.',
        'A supportive conversation with a trusted family member or colleague reinforces your confidence in a long-term plan.'
      ]
    ],
    lovePreviews: [
      'Gentle consistency and shared comfort deepen affectionate bonds.',
      'Thoughtful loyalty creates a safe harbor for honest conversation.'
    ],
    loveBodies: [
      [
        'Affection expresses itself through reliability, warmth, and unhurried presence. Couples find joy in simple shared routines—a quiet meal or planning an upcoming family milestone together. Single Taurus natives attract sincere admirers who value emotional maturity and authenticity.',
        'Letting go of stubbornness around a minor preference opens the door to deeper mutual appreciation.'
      ]
    ],
    careerPreviews: [
      'Methodical follow-through strengthens your professional reputation.',
      'Careful quality checks and steady pacing deliver standout results.'
    ],
    careerBodies: [
      [
        'Your dependability is your greatest professional asset right now. Projects requiring patience, financial accuracy, or long-range planning move forward smoothly under your stewardship.',
        'Remain open to a workflow refinement suggested by a peer—it may save you valuable time without compromising quality.'
      ]
    ],
    moneyPreviews: [
      'Sound resource management and value-focused choices pay off.',
      'Favorable alignment for reviewing savings and long-term assets.'
    ],
    moneyBodies: [
      [
        'Your instinctive eye for lasting value keeps your finances on solid ground. This is a constructive period to consolidate savings, review household budgets, or prioritize durable investments over short-lived trends.',
        'Avoid lending or committing funds out of social obligation; clear boundaries protect both your wallet and your relationships.'
      ]
    ],
    wellbeingPreviews: [
      'Nourishing meals and restorative sleep anchor your physical vitality.',
      'Time near nature and unhurried breathing soothe tension.'
    ],
    wellbeingBodies: [
      [
        'Your body responds best to wholesome, freshly prepared meals and a predictable sleep schedule. Pay gentle attention to throat and neck tension by taking short posture breaks during desk work.',
        'An evening stroll or soothing music helps release accumulated stress.'
      ]
    ],
    vedicTips: {
      overall: 'Keep a tidy, fragrant workspace to invite clarity and calm.',
      love: 'Express appreciation aloud for a small kindness you usually take for granted.',
      career: 'Focus on depth and craftsmanship rather than multitasking.',
      money: 'Prioritize long-term utility over fleeting luxury.',
      wellbeing: 'Savor warm, freshly cooked meals without screen distractions.'
    }
  },
  gemini: {
    overviewThemes: [
      'Mercury sharpens your curiosity and expressive grace, making this a wonderful period for meaningful dialogue, learning, and connecting the dots between creative ideas.',
      'Your adaptability shines as you bridge different viewpoints with diplomacy and wit. Anchor your best ideas in a written checklist so inspiration turns into completion.'
    ],
    overallPreviews: [
      'Clear communication and quick insight help you connect the right people.',
      'Curiosity and structured follow-through turn fresh ideas into results.'
    ],
    overallBodies: [
      [
        'Mental agility and lively exchanges define your outlook. You may find yourself synthesizing information from multiple sources to solve a practical puzzle that had others stumped.',
        'To make the most of this bright Mercury influence, choose two core priorities and see them through before branching into new tangents.'
      ]
    ],
    lovePreviews: [
      'Sparkling conversation and shared laughter bring hearts closer.',
      'Intellectual kinship and honest listening spark romantic warmth.'
    ],
    loveBodies: [
      [
        'Connection flows through words, humor, and genuine curiosity about your partner’s inner world. Sharing a new book, travel idea, or heartfelt reflection invigorates existing bonds. Single Geminis may experience an engaging conversation that effortlessly deepens into mutual interest.',
        'Make sure your words match your emotional availability so mixed signals never arise.'
      ]
    ],
    careerPreviews: [
      'Strong writing, negotiation, and brainstorming open new avenues.',
      'Collaborative exchanges and agile problem-solving win support.'
    ],
    careerBodies: [
      [
        'Presentations, client correspondence, and cross-functional teamwork are strongly favored. Your ability to translate complex concepts into clear, actionable language makes you an indispensable bridge on your team.',
        'Document agreements in writing so everyone leaves the discussion aligned.'
      ]
    ],
    moneyPreviews: [
      'Compare options carefully and track small recurring expenses.',
      'Information gathering before financial decisions prevents waste.'
    ],
    moneyBodies: [
      [
        'Smart research pays dividends in your personal finances. Comparing service plans, subscriptions, or professional tools reveals easy ways to streamline costs without sacrificing convenience.',
        'Keep financial records organized so upcoming planning remains effortless.'
      ]
    ],
    wellbeingPreviews: [
      'Quiet mental pauses and digital detox windows refresh your nervous system.',
      'Deep diaphragmatic breathing balances an active, curious mind.'
    ],
    wellbeingBodies: [
      [
        'Because your mind processes so much information throughout the day, your nervous system benefits immensely from intentional quiet intervals. Step away from notifications during meals and practice slow pranayama breathing.',
        'Light stretching for shoulders, wrists, and hands keeps physical restlessness at bay.'
      ]
    ],
    vedicTips: {
      overall: 'Write down your top three intentions each morning to focus Mercury’s energy.',
      love: 'Listen with full presence before formulating your reply.',
      career: 'Summarize key action items after important meetings.',
      money: 'Review small recurring subscriptions for hidden leaks.',
      wellbeing: 'Enjoy a thirty-minute digital sunset before bedtime.'
    }
  },
  cancer: {
    overviewThemes: [
      'Guided by the Moon, your intuitive radar is exceptionally clear. Honoring your emotional truth while maintaining gentle boundaries creates peace both within your home and in your wider commitments.',
      'Nurturing connections and tending to your personal sanctuary bring deep replenishment and quiet confidence.'
    ],
    overallPreviews: [
      'Intuitive clarity and emotional poise guide your decisions gently.',
      'Creating harmony at home strengthens your confidence everywhere else.'
    ],
    overallBodies: [
      [
        'Your sensitivity works as a quiet superpower, allowing you to read the subtle undercurrents of any room. Trust your first instinct when evaluating situations, while giving yourself permission not to absorb other people’s stress.',
        'Tending to a domestic priority or family matter brings immediate relief and grounding.'
      ]
    ],
    lovePreviews: [
      'Emotional honesty and tender reassurance nurture deep trust.',
      'Heartfelt empathy creates a warm, supportive atmosphere in love.'
    ],
    loveBodies: [
      [
        'Tenderness and emotional safety take center stage in your relationships. Expressing your needs directly—rather than hoping your partner guesses them—opens the door to comforting support. Single Cancer natives feel drawn to individuals who demonstrate kindness, consistency, and respect for family values.',
        'Shared memories and quiet warmth strengthen your bond.'
      ]
    ],
    careerPreviews: [
      'Empathetic leadership and perceptive timing foster team trust.',
      'Steady concentration in a calm environment yields high-quality output.'
    ],
    careerBodies: [
      [
        'You excel in roles that require emotional intelligence, client care, and thoughtful stewardship. Colleagues value your ability to sense what a project or stakeholder needs before issues escalate.',
        'Protect your focus by blocking uninterrupted time for deep work.'
      ]
    ],
    moneyPreviews: [
      'Security-minded planning and home-focused budgeting bring peace.',
      'Prudent saving habits strengthen your long-term nest egg.'
    ],
    moneyBodies: [
      [
        'Financial choices centered on household comfort, family security, and emergency reserves feel especially rewarding. Avoid emotional spending when tired; instead, channel your desire for comfort into reviewing your savings milestones.',
        'Clear long-range planning reassures your spirit.'
      ]
    ],
    wellbeingPreviews: [
      'Hydration, comforting nutrition, and emotional rest restore balance.',
      'Gentle evening rituals and peaceful surroundings uplift your mood.'
    ],
    wellbeingBodies: [
      [
        'Your physical vitality is closely tied to your emotional environment. Prioritize warm, digestible foods, ample water intake, and spaces that feel calm and uncluttered.',
        'Journaling or quiet reflection near water helps release lingering worries.'
      ]
    ],
    vedicTips: {
      overall: 'Spend a few quiet moments under the evening sky to center your mood.',
      love: 'Share appreciation openly with those who make you feel at home.',
      career: 'Trust your intuitive read on project timing and team dynamics.',
      money: 'Build your reserve fund steadily for lasting emotional ease.',
      wellbeing: 'Stay well hydrated and favor warm, soothing meals.'
    }
  },
  leo: {
    overviewThemes: [
      'Ruled by the radiant Sun, your warmth, integrity, and creative vitality naturally draw constructive opportunities toward you. Lead by example and celebrate shared wins generously.',
      'Authentic self-expression paired with humility turns everyday interactions into inspiring moments.'
    ],
    overallPreviews: [
      'Warm confidence and purposeful action inspire everyone around you.',
      'Creative vitality and generous spirit highlight your natural leadership.'
    ],
    overallBodies: [
      [
        'Solar clarity illuminates your path, encouraging you to step forward with dignity and warmth. When you align your actions with your core values rather than seeking external applause, your efforts carry unmistakable authority.',
        'Generously acknowledging the contributions of others multiplies your own success.'
      ]
    ],
    lovePreviews: [
      'Wholehearted warmth and loyal affection brighten your love life.',
      'Playful romance and sincere appreciation deepen mutual devotion.'
    ],
    loveBodies: [
      [
        'Your heart is generous and expressive, bringing warmth and celebration into your relationships. Planning a thoughtful surprise or offering sincere praise reminds your partner how deeply they are valued. Single Leos radiate magnetic charm when they are engaged in passions they genuinely love.',
        'Let vulnerability sit alongside confidence for true intimacy.'
      ]
    ],
    careerPreviews: [
      'Visible leadership and creative problem-solving earn respect.',
      'Taking ownership of a flagship initiative showcases your strengths.'
    ],
    careerBodies: [
      [
        'This is an auspicious window to present creative concepts, mentor junior colleagues, or step into a visible coordination role. Your enthusiasm lifts team morale and keeps everyone focused on the bigger picture.',
        'Welcome constructive feedback with grace—it polishes your work to gold standard.'
      ]
    ],
    moneyPreviews: [
      'Balance generous impulses with structured wealth-building goals.',
      'Focus on dignified, long-term financial growth over display.'
    ],
    moneyBodies: [
      [
        'While you enjoy treating loved ones and investing in quality, keeping your long-term financial independence front and center ensures lasting prosperity. Review your major goals before committing to celebratory expenses.',
        'Steady, disciplined allocations build royal peace of mind.'
      ]
    ],
    wellbeingPreviews: [
      'Morning sunlight, heart-opening posture, and joyful movement energize you.',
      'Balancing high activity with restorative rest keeps your vitality bright.'
    ],
    wellbeingBodies: [
      [
        'Morning sunlight and invigorating cardiovascular or yoga practice awaken your natural vitality. Pay attention to upper-back posture and heart health by balancing busy schedules with genuine downtime.',
        'Creative hobbies recharge your spirit faster than passive entertainment.'
      ]
    ],
    vedicTips: {
      overall: 'Greet the morning sun with a moment of stillness and upright posture.',
      love: 'Offer generous, specific praise to the people you cherish.',
      career: 'Lead with encouragement and clear standards.',
      money: 'Align your spending with enduring self-respect and security.',
      wellbeing: 'Enjoy ten minutes of morning daylight and back-opening stretches.'
    }
  },
  virgo: {
    overviewThemes: [
      'Mercury blesses your sign with keen discernment and practical grace. Streamlining your daily systems and letting go of unnecessary perfectionism frees your energy for what truly counts.',
      'Thoughtful service and methodical organization bring calm mastery to complex tasks.'
    ],
    overallPreviews: [
      'Thoughtful organization and clear priorities bring calm efficiency.',
      'Refined attention to detail turns small improvements into major gains.'
    ],
    overallBodies: [
      [
        'Your analytical clarity allows you to spot practical solutions that others overlook. By organizing your schedule and simplifying a complicated workflow, you create immediate calm for yourself and those around you.',
        'Remember that progress is more valuable than unattainable perfection.'
      ]
    ],
    lovePreviews: [
      'Acts of thoughtful care and gentle communication nurture trust.',
      'Releasing self-criticism allows natural warmth and closeness to bloom.'
    ],
    loveBodies: [
      [
        'In relationships, your devotion shines through attentive listening and practical support. Today, pair your helpfulness with verbal warmth so your partner feels cherished rather than analyzed. Single Virgos connect deeply with people who value sincerity, intellect, and mindful living.',
        'Allow imperfections to be part of the beauty of human connection.'
      ]
    ],
    careerPreviews: [
      'Precision, research, and process improvements set your work apart.',
      'Analytical clarity helps you resolve a complex technical or planning task.'
    ],
    careerBodies: [
      [
        'Detailed audits, editorial refinement, strategic planning, and skill mastery are strongly supported. Your thorough preparation gives you quiet authority in meetings and decision reviews.',
        'Delegate routine errands where possible so your expertise stays focused on high-value work.'
      ]
    ],
    moneyPreviews: [
      'Prudent accounting and smart optimization strengthen your budget.',
      'Practical value comparisons keep your financial plans right on track.'
    ],
    moneyBodies: [
      [
        'Your disciplined approach to budgeting and record-keeping keeps your finances admirably organized. Reviewing upcoming expenses or optimizing utility and savings plans brings tangible satisfaction.',
        'Invest in tools or learning that genuinely enhance your daily productivity.'
      ]
    ],
    wellbeingPreviews: [
      'Digestive mindfulness, clean nutrition, and unhurried walks support vitality.',
      'Quieting the inner critic before rest promotes deeper sleep.'
    ],
    wellbeingBodies: [
      [
        'Digestive harmony and nervous-system calm are closely linked for Virgo natives. Favor fresh, lightly spiced, seasonal foods and regular meal timings.',
        'A short evening walk without podcasts or phone screens helps quiet analytical thoughts before sleep.'
      ]
    ],
    vedicTips: {
      overall: 'Clear one small area of physical or digital clutter to refresh your focus.',
      love: 'Replace helpful critique with warm encouragement today.',
      career: 'Set a clear stopping point so perfectionism never delays delivery.',
      money: 'Track weekly expenses with calm gratitude rather than worry.',
      wellbeing: 'Support digestion with warm water and unhurried, mindful meals.'
    }
  },
  libra: {
    overviewThemes: [
      'Guided by Venus, your gift for harmony, fairness, and aesthetic grace brings balance to every interaction. Making clear, timely choices keeps your energy flowing smoothly.',
      'Cooperative partnerships and diplomatic poise open doors that force alone could never unlock.'
    ],
    overallPreviews: [
      'Balanced judgment and gracious diplomacy create win-win outcomes.',
      'Centering your own priorities brings deeper harmony to your relationships.'
    ],
    overallBodies: [
      [
        'Libra natives find their stride when inner poise matches outer grace. While you naturally see every side of a question, today rewards making a clear, heartfelt choice rather than weighing options endlessly.',
        'Surrounding yourself with beauty, order, and respectful company uplifts your entire outlook.'
      ]
    ],
    lovePreviews: [
      'Mutual respect, romance, and heartfelt dialogue enrich your bond.',
      'Honest harmony grows when you voice your true feelings with grace.'
    ],
    loveBodies: [
      [
        'Partnership energy is warm, reciprocal, and refined. Sharing an artistic experience, a meaningful conversation, or a peaceful evening together deepens romantic harmony. Single Libras attract admirers who appreciate elegance, fairness, and emotional reciprocity.',
        'Remember that true peace includes speaking your own needs gently rather than always accommodating.'
      ]
    ],
    careerPreviews: [
      'Negotiation, client relations, and design sensibility shine at work.',
      'Building consensus across different viewpoints advances a key project.'
    ],
    careerBodies: [
      [
        'Your diplomatic tact makes you a natural mediator and strategist in collaborative environments. Whether aligning stakeholders, refining visual or written work, or structuring an agreement, your balanced perspective wins trust.',
        'Set clear timelines so consensus-building stays brisk and productive.'
      ]
    ],
    moneyPreviews: [
      'Equitable financial planning and mindful spending keep accounts balanced.',
      'Review shared expenses clearly and avoid aesthetic impulse buys.'
    ],
    moneyBodies: [
      [
        'Maintain equilibrium between enjoying life’s refinements and strengthening your financial reserves. If you share expenses with a partner or family, a transparent, collaborative review keeps everyone comfortable and aligned.',
        'Quality and longevity matter more than impulse aesthetics.'
      ]
    ],
    wellbeingPreviews: [
      'Hydration, gentle posture alignment, and peaceful surroundings restore ease.',
      'Stepping away from noisy environments replenishes your inner equilibrium.'
    ],
    wellbeingBodies: [
      [
        'Your wellbeing flourishes when your schedule balances social engagement with quiet personal restoration. Drink plenty of water to support kidney and lower-back vitality, and incorporate gentle stretching.',
        'Calming music and soft lighting in the evening help you unwind completely.'
      ]
    ],
    vedicTips: {
      overall: 'Make small decisions promptly to conserve mental energy for big ones.',
      love: 'Express your genuine preference alongside your kindness.',
      career: 'Use your diplomatic gift to unite differing team perspectives.',
      money: 'Balance beauty and practicality in every purchase.',
      wellbeing: 'Stay well hydrated and stretch your lower back gently.'
    }
  },
  scorpio: {
    overviewThemes: [
      'Your perceptive depth and unwavering focus allow you to cut straight to the heart of any matter. Channeling your intensity into constructive transformation brings lasting breakthroughs.',
      'Quiet resilience and strategic patience work in your favor behind the scenes.'
    ],
    overallPreviews: [
      'Deep focus and perceptive insight help you make transformative progress.',
      'Strategic patience and emotional authenticity strengthen your position.'
    ],
    overallBodies: [
      [
        'Scorpio natives possess extraordinary concentration right now. Where surface-level answers fall short, your willingness to look deeper reveals the root cause and the most effective path forward.',
        'Trustworthy alliances grow stronger when you pair your natural discretion with selective openness.'
      ]
    ],
    lovePreviews: [
      'Soulful honesty and loyal devotion deepen emotional intimacy.',
      'Releasing old guardedness invites refreshing trust and closeness.'
    ],
    loveBodies: [
      [
        'Superficial small talk holds little appeal—you crave genuine emotional depth and loyalty. In committed relationships, sharing a vulnerable truth or letting go of an old grievance creates powerful renewal. Single Scorpios feel a magnetic pull toward someone with quiet integrity and emotional depth.',
        'Trust builds steadily when you allow warmth to replace defensiveness.'
      ]
    ],
    careerPreviews: [
      'Deep research, strategic planning, and decisive execution excel.',
      'Quiet preparation behind the scenes sets up a major professional win.'
    ],
    careerBodies: [
      [
        'Complex problem-solving, research, financial analysis, and high-stakes troubleshooting play directly to your strengths. You work best when given autonomy to investigate thoroughly and deliver a comprehensive solution.',
        'Keep key allies informed of your progress so your dedication is recognized.'
      ]
    ],
    moneyPreviews: [
      'Astute review of long-term investments, taxes, or shared resources.',
      'Strategic discipline strengthens your financial independence.'
    ],
    moneyBodies: [
      [
        'Your long-range financial instincts are sharp. This is a favorable window to review insurance, long-term savings, debt reduction, or joint financial arrangements with clear-eyed precision.',
        'Avoid secretive or all-or-nothing financial moves; steady compounding wins.'
      ]
    ],
    wellbeingPreviews: [
      'Emotional release, restorative sleep, and detoxifying hydration renew you.',
      'Physical movement helps release held intensity and restore calm.'
    ],
    wellbeingBodies: [
      [
        'Because you experience emotions and commitments with such depth, regular physical release is essential. Swimming, brisk walking, or focused strength work helps discharge accumulated tension.',
        'Prioritize deep, uninterrupted sleep and ample water intake.'
      ]
    ],
    vedicTips: {
      overall: 'Direct your intensity toward building rather than over-analyzing.',
      love: 'Let forgiveness and present-moment warmth lighten your heart.',
      career: 'Focus on one high-impact objective until it is complete.',
      money: 'Review long-term financial structures with calm precision.',
      wellbeing: 'Release physical tension through mindful movement and deep exhalations.'
    }
  },
  sagittarius: {
    overviewThemes: [
      'Ruled by Jupiter (Brihaspati), your spirit is buoyed by wisdom, optimism, and a desire for meaningful growth. Grounding your big-picture vision in practical daily steps makes this a highly rewarding phase.',
      'Generous perspective and honest inquiry open inspiring horizons in learning and relationships.'
    ],
    overallPreviews: [
      'Optimistic vision and practical follow-through open exciting horizons.',
      'Wisdom, candor, and open-minded learning guide your next step.'
    ],
    overallBodies: [
      [
        'Jupiter’s benevolent influence encourages you to look beyond temporary obstacles toward the larger arc of your growth. A conversation with a mentor, teacher, or well-traveled friend sparks a fresh perspective.',
        'Pair your enthusiasm with realistic scheduling so every promise is fulfilled with ease.'
      ]
    ],
    lovePreviews: [
      'Shared adventure, candor, and uplifting laughter brighten romance.',
      'Honest communication and mutual freedom strengthen heart connections.'
    ],
    loveBodies: [
      [
        'Affection thrives on shared growth, humor, and philosophical kinship. Exploring a new interest together or discussing future aspirations brings fresh vitality to committed partnerships. Single Sagittarians are drawn to open-minded, upbeat companions who value authenticity and personal growth.',
        'Season your trademark honesty with gentle tact so your words always uplift.'
      ]
    ],
    careerPreviews: [
      'Big-picture strategy, teaching, publishing, and expansion are favored.',
      'Your enthusiasm and ethical clarity inspire confidence in stakeholders.'
    ],
    careerBodies: [
      [
        'You shine when connecting daily work to a meaningful mission. Strategic planning, training, client advisory, and cross-regional collaboration move forward with buoyancy.',
        'Double-check operational details and timelines before signing off on a broad initiative.'
      ]
    ],
    moneyPreviews: [
      'Generous optimism balanced with realistic budgeting protects growth.',
      'Invest in knowledge and long-term value rather than impulsive leaps.'
    ],
    moneyBodies: [
      [
        'While Jupiter often brings confidence around abundance, your finances benefit most when optimism is paired with structured guardrails. Educational investments and well-researched long-term plans are favored over speculative shortcuts.',
        'Set aside a fixed percentage of income before planning discretionary travel or gifts.'
      ]
    ],
    wellbeingPreviews: [
      'Outdoor movement, hip-opening stretches, and fresh air invigorate you.',
      'Mindful moderation in food and schedule keeps your energy buoyant.'
    ],
    wellbeingBodies: [
      [
        'Fresh air, open spaces, and leg or hip-mobility exercises keep your fiery spirit grounded and energized. Avoid overcommitting your calendar so your enthusiasm never tips into exhaustion.',
        'Simple, wholesome meals support steady vitality throughout the day.'
      ]
    ],
    vedicTips: {
      overall: 'Read or reflect on an inspiring philosophical passage each morning.',
      love: 'Pair your refreshing honesty with gentle empathy.',
      career: 'Anchor your big-picture vision in three concrete action steps.',
      money: 'Channel abundance into structured savings and skill growth.',
      wellbeing: 'Spend time outdoors and stretch your hips and legs daily.'
    }
  },
  capricorn: {
    overviewThemes: [
      'Guided by Saturn (Shani), your patient perseverance, integrity, and structural wisdom turn steady effort into enduring achievement. Remember to acknowledge how far you have already climbed.',
      'Practical mastery and calm authority earn deep respect from peers and elders alike.'
    ],
    overallPreviews: [
      'Disciplined effort and strategic clarity build lasting achievement.',
      'Steady leadership and practical realism keep your goals on solid ground.'
    ],
    overallBodies: [
      [
        'Capricorn natives are in a constructive position to consolidate progress and lay durable foundations. Where others look for instant shortcuts, your willingness to build brick by brick gives you an unmistakable advantage.',
        'Allow yourself a moment of quiet pride in the responsibilities you handle so capably.'
      ]
    ],
    lovePreviews: [
      'Steadfast devotion and quiet reliability speak louder than words.',
      'Making unhurried time for loved ones softens a busy schedule.'
    ],
    loveBodies: [
      [
        'Your love language is loyalty, protection, and showing up when it counts. Today, intentionally setting aside work concerns to be fully present with your partner brings warmth and emotional ease. Single Capricorns connect meaningfully with grounded, accomplished individuals who respect commitment.',
        'Letting your softer, humorous side show invites effortless closeness.'
      ]
    ],
    careerPreviews: [
      'Executive organization, long-term planning, and accountability shine.',
      'Senior figures take note of your reliability and composed judgment.'
    ],
    careerBodies: [
      [
        'Career and institutional responsibilities respond well to your structured approach. Whether managing a complex timeline, mentoring a team, or negotiating long-term terms, your composed authority sets the standard.',
        'Delegate routine tasks so you can focus on high-level architecture and strategy.'
      ]
    ],
    moneyPreviews: [
      'Conservative, long-horizon planning strengthens your financial fortress.',
      'Disciplined budgeting and asset stewardship yield steady returns.'
    ],
    moneyBodies: [
      [
        'Financial prudence comes naturally to you, making this an excellent window to review retirement goals, property plans, or structured savings. Every measured decision you make reinforces your future independence.',
        'Allow yourself a modest, meaningful reward for a milestone well earned.'
      ]
    ],
    wellbeingPreviews: [
      'Joint mobility, warm oil massage, and scheduled rest support resilience.',
      'Stepping out of work mode in the evening restores body and mind.'
    ],
    wellbeingBodies: [
      [
        'Saturn rules structure, bones, and joints—so gentle mobility exercises, warm baths, and proper ergonomics during work hours are especially beneficial. Avoid carrying the weight of the world on your shoulders late into the night.',
        'Consistent sleep and warm, grounding meals replenish your reserves.'
      ]
    ],
    vedicTips: {
      overall: 'Honor your commitments while leaving space for personal rest.',
      love: 'Give your loved ones your undivided, phone-free presence.',
      career: 'Build systems that sustain success without constant overtime.',
      money: 'Focus on steady, time-tested financial foundations.',
      wellbeing: 'Support joints and posture with gentle evening stretching.'
    }
  },
  aquarius: {
    overviewThemes: [
      'Your progressive insight and humanitarian perspective help you see possibilities ahead of the curve. Grounding your innovative ideas in practical collaboration brings them to life.',
      'Authentic individuality paired with community spirit creates meaningful momentum.'
    ],
    overallPreviews: [
      'Original thinking and collaborative networks spark fresh solutions.',
      'Clear perspective helps you innovate while staying grounded.'
    ],
    overallBodies: [
      [
        'Aquarius natives benefit from a clear, objective vantage point today. When faced with a familiar routine or challenge, you can spot an inventive, fairer way to organize the effort.',
        'Sharing your vision with like-minded peers turns a solo concept into a supported initiative.'
      ]
    ],
    lovePreviews: [
      'Friendship, intellectual respect, and emotional candor enrich love.',
      'Balancing personal space with warm presence strengthens your bond.'
    ],
    loveBodies: [
      [
        'The strongest romantic connections for Aquarius are built on deep friendship and mutual respect for individuality. Sharing your unconventional dreams—and listening warmly to your partner’s feelings—bridges head and heart. Single Aquarians may meet someone intriguing through a community interest, professional network, or shared cause.',
        'Remember to translate your caring thoughts into warm, tangible expressions.'
      ]
    ],
    careerPreviews: [
      'Systems thinking, technology, and team innovation are highlighted.',
      'Your objective analysis helps modernize an outdated workflow.'
    ],
    careerBodies: [
      [
        'Projects involving technology, research, community impact, or process modernization thrive under your input. Your ability to step back from office politics and focus on objective outcomes earns respect across the organization.',
        'Pair your future-facing ideas with a practical implementation roadmap.'
      ]
    ],
    moneyPreviews: [
      'Forward-looking financial planning and ethical priorities align.',
      'Review long-term goals and keep an organized buffer for flexibility.'
    ],
    moneyBodies: [
      [
        'Take a systematic, future-oriented view of your finances. Automating savings and reviewing technology or professional subscriptions keeps your cash flow clean and predictable.',
        'Favor transparent, well-understood financial instruments over hype.'
      ]
    ],
    wellbeingPreviews: [
      'Circulation, ankle mobility, and nervous-system grounding are key.',
      'Unplugging from screens and breathing fresh air restores mental calm.'
    ],
    wellbeingBodies: [
      [
        'An active, inventive mind needs regular grounding in the physical body. Brisk walks to support lower-leg circulation, breathwork, and stepping away from digital feeds in the evening help you sleep deeply.',
        'Connecting with supportive friends in person uplifts your spirits.'
      ]
    ],
    vedicTips: {
      overall: 'Turn one innovative idea into a concrete, measurable daily habit.',
      love: 'Combine intellectual companionship with warm emotional reassurance.',
      career: 'Share credit generously within your collaborative network.',
      money: 'Automate your core savings so future plans grow effortlessly.',
      wellbeing: 'Take a brisk outdoor walk and rest your eyes from screens.'
    }
  },
  pisces: {
    overviewThemes: [
      'Guided by Jupiter (Brihaspati), your intuitive wisdom, artistic sensitivity, and compassionate heart illuminate your path. Gentle structure helps turn your soulful inspiration into reality.',
      'Spiritual serenity and creative flow bring peaceful resolution to recent questions.'
    ],
    overallPreviews: [
      'Intuitive grace and creative imagination guide you toward harmony.',
      'Compassionate wisdom paired with clear boundaries brings peace.'
    ],
    overallBodies: [
      [
        'Pisces natives are attuned to subtle inspiration and emotional truth today. Whether through creative work, quiet contemplation, or helping someone in need, your gentle presence leaves a lasting positive impression.',
        'Anchoring your day with a simple routine keeps your sensitive energy protected and focused.'
      ]
    ],
    lovePreviews: [
      'Soulful empathy, poetic warmth, and gentle understanding deepen love.',
      'Clear communication keeps romantic ideals grounded in mutual trust.'
    ],
    loveBodies: [
      [
        'Romance carries a tender, soulful quality. In committed partnerships, quiet understanding and shared spiritual or artistic moments bring deep closeness. Single Pisces natives are drawn to kind-hearted, perceptive individuals who appreciate emotional depth.',
        'See loved ones clearly for who they are today, celebrating real connection alongside romantic dreams.'
      ]
    ],
    careerPreviews: [
      'Creative vision, counseling, design, and intuitive problem-solving shine.',
      'Translating your imaginative ideas into clear steps wins strong backing.'
    ],
    careerBodies: [
      [
        'Your ability to envision possibilities and empathize with human needs sets your work apart. Creative projects, healing or advisory roles, and strategic storytelling flow effortlessly when you have a quiet space to concentrate.',
        'Use checklists and clear deadlines so your best inspirations cross the finish line smoothly.'
      ]
    ],
    moneyPreviews: [
      'Bring clear structure and written tracking to your financial goals.',
      'Combine generosity with practical boundaries to protect your savings.'
    ],
    moneyBodies: [
      [
        'Financial peace grows when you pair your natural generosity with clear, practical record-keeping. Review upcoming bills and savings targets with calm attention rather than postponing administrative details.',
        'Supporting causes or loved ones feels best when your own foundation is secure.'
      ]
    ],
    wellbeingPreviews: [
      'Restorative sleep, foot care, meditation, and peaceful music renew you.',
      'Protecting your quiet time prevents emotional fatigue.'
    ],
    wellbeingBodies: [
      [
        'Your sensitive constitution thrives on peaceful surroundings, adequate sleep, and gentle water-based or meditative practices. Soaking your feet in warm water in the evening or listening to devotional or classical music melts away the day’s impressions.',
        'Maintain healthy energetic boundaries around draining situations.'
      ]
    ],
    vedicTips: {
      overall: 'Begin and end your day with five minutes of silent meditation.',
      love: 'Express your feelings clearly alongside your natural empathy.',
      career: 'Pair creative inspiration with a simple written checklist.',
      money: 'Review your budget weekly in a calm, unhurried setting.',
      wellbeing: 'Prioritize restful sleep and soothing evening rituals.'
    }
  }
};

function simpleHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

const COSMIC_HIGHLIGHTS = [
  'waxing Moon trine Jupiter (Shubha Yoga)',
  'benefic Venus–Mercury alignment in transit',
  'steady Saturn aspect supporting disciplined progress',
  'auspicious Nakshatra Pada favoring clarity and harmony',
  'Surya–Chandra balance enhancing intuition and willpower',
  'Brihaspati drishti strengthening wisdom and constructive dialogue'
];

const MOOD_LABELS = [
  'Centered & Inspired',
  'Warm & Decisive',
  'Calm & Perceptive',
  'Optimistic & Grounded',
  'Focused & Harmonious',
  'Reflective & Assured'
];

/**
 * Generates a deterministic, complete, non-repetitive HoroscopeEntryRecord for any sign, period, and date/offset.
 */
export function generateHoroscopeRecord(params: {
  sign: ZodiacSignSlug;
  period: HoroscopePeriod;
  offset?: number;
  dayVariant?: HoroscopeDayVariant;
  customDate?: string;
  publishTimeIst?: string;
  referenceDate?: Date;
}): HoroscopeEntryRecord {
  const publishTimeIst = params.publishTimeIst || DEFAULT_PUBLISH_TIME_IST;
  const effectiveTodayIst = getEffectiveIstToday(publishTimeIst, params.referenceDate);

  let offset = params.offset ?? 0;
  if (params.period === 'daily' && params.dayVariant) {
    if (params.dayVariant === 'yesterday') offset = -1;
    else if (params.dayVariant === 'today') offset = 0;
    else if (params.dayVariant === 'tomorrow') offset = 1;
  }

  const windowInfo = getPeriodWindow(params.period, effectiveTodayIst, offset, params.customDate);
  const signMeta = ZODIAC_SIGN_MAP[params.sign] || ZODIAC_SIGNS[0];
  const seedProfile = SIGN_READING_PROFILES[signMeta.slug];

  const seedKey = `${signMeta.slug}:${params.period}:${windowInfo.startDate}:${windowInfo.endDate}`;
  const hash = simpleHash(seedKey);

  const luckyColor = signMeta.defaultLuckyColors[hash % signMeta.defaultLuckyColors.length];
  const luckyNumber = signMeta.defaultLuckyNumbers[hash % signMeta.defaultLuckyNumbers.length];
  const cosmicHighlight = COSMIC_HIGHLIGHTS[hash % COSMIC_HIGHLIGHTS.length];
  const mood = MOOD_LABELS[hash % MOOD_LABELS.length];

  const periodContextPrefix =
    params.period === 'daily'
      ? windowInfo.dayVariant === 'yesterday'
        ? `Reflecting on ${windowInfo.displayDateLabel}, `
        : windowInfo.dayVariant === 'tomorrow'
        ? `Looking ahead to ${windowInfo.displayDateLabel}, `
        : `For ${windowInfo.displayDateLabel}, `
      : params.period === 'weekly'
      ? `Throughout the ${windowInfo.displayDateLabel}, `
      : params.period === 'monthly'
      ? `Across ${windowInfo.displayDateLabel}, `
      : `In your ${windowInfo.displayDateLabel}, `;

  const baseOverview = seedProfile.overviewThemes[hash % seedProfile.overviewThemes.length];
  const overview =
    params.period === 'daily' && windowInfo.dayVariant === 'today'
      ? baseOverview
      : `${periodContextPrefix}${baseOverview.charAt(0).toLowerCase()}${baseOverview.slice(1)}`;

  const pickPreview = (arr: string[], salt: number) => arr[(hash + salt) % arr.length];
  const pickBody = (arr: string[][], salt: number) => arr[(hash + salt) % arr.length];

  // Ensure Aries Today Love always uses the exact canonical sample reading from the specification
  const isAriesTodayOrDefault =
    signMeta.slug === 'aries' &&
    params.period === 'daily' &&
    (windowInfo.dayVariant === 'today' || offset === 0);

  const overallPreview = isAriesTodayOrDefault
    ? seedProfile.overallPreviews[0]
    : pickPreview(seedProfile.overallPreviews, 1);
  const lovePreview = isAriesTodayOrDefault
    ? seedProfile.lovePreviews[0]
    : pickPreview(seedProfile.lovePreviews, 2);
  const careerPreview = isAriesTodayOrDefault
    ? seedProfile.careerPreviews[0]
    : pickPreview(seedProfile.careerPreviews, 3);
  const moneyPreview = isAriesTodayOrDefault
    ? seedProfile.moneyPreviews[0]
    : pickPreview(seedProfile.moneyPreviews, 4);
  const wellbeingPreview = isAriesTodayOrDefault
    ? seedProfile.wellbeingPreviews[0]
    : pickPreview(seedProfile.wellbeingPreviews, 5);

  const periodNote = (categoryLabel: string) => {
    if (params.period === 'weekly') {
      return `Over this seven-day cycle (${formatShortDateRange(windowInfo.startDate, windowInfo.endDate)}), pacing your ${categoryLabel.toLowerCase()} priorities between early-week planning and mid-week execution brings the smoothest results for ${signMeta.name}.`;
    }
    if (params.period === 'monthly') {
      return `During ${windowInfo.displayDateLabel}, the lunar fortnight shifts encourage ${signMeta.name} natives to review progress at mid-month and consolidate gains steadily before month’s end.`;
    }
    if (params.period === 'yearly') {
      return `Across ${windowInfo.displayDateLabel}, major Jupiter and Saturn transits highlight sustainable growth, deeper self-knowledge, and milestone decisions in ${categoryLabel.toLowerCase()} for ${signMeta.name}.`;
    }
    if (windowInfo.dayVariant === 'yesterday') {
      return `This reading captures the planetary tone of ${windowInfo.displayDateLabel}, helping you integrate recent lessons and carry forward what worked best.`;
    }
    if (windowInfo.dayVariant === 'tomorrow') {
      return `Preparing mindfully for ${windowInfo.displayDateLabel} allows you to step into tomorrow’s transit window with calm readiness.`;
    }
    return `Aligned with ${cosmicHighlight}, steady mindfulness supports ${signMeta.name} throughout ${windowInfo.displayDateLabel}.`;
  };

  const categories: Record<HoroscopeCategoryKey, HoroscopeCategoryContent> = {
    overall: {
      key: 'overall',
      title: 'Overall',
      preview: overallPreview,
      fullReading: [
        ...(isAriesTodayOrDefault ? seedProfile.overallBodies[0] : pickBody(seedProfile.overallBodies, 1)),
        periodNote('Overall')
      ],
      keyTakeaway: overallPreview,
      vedicTip: seedProfile.vedicTips.overall
    },
    love: {
      key: 'love',
      title: 'Love',
      preview: lovePreview,
      fullReading: isAriesTodayOrDefault
        ? seedProfile.loveBodies[0]
        : [...pickBody(seedProfile.loveBodies, 2), periodNote('Love')],
      keyTakeaway: lovePreview,
      vedicTip: seedProfile.vedicTips.love
    },
    career: {
      key: 'career',
      title: 'Career',
      preview: careerPreview,
      fullReading: [
        ...(isAriesTodayOrDefault ? seedProfile.careerBodies[0] : pickBody(seedProfile.careerBodies, 3)),
        periodNote('Career')
      ],
      keyTakeaway: careerPreview,
      vedicTip: seedProfile.vedicTips.career
    },
    money: {
      key: 'money',
      title: 'Money',
      preview: moneyPreview,
      fullReading: [
        ...(isAriesTodayOrDefault ? seedProfile.moneyBodies[0] : pickBody(seedProfile.moneyBodies, 4)),
        periodNote('Money')
      ],
      keyTakeaway: moneyPreview,
      vedicTip: seedProfile.vedicTips.money
    },
    wellbeing: {
      key: 'wellbeing',
      title: 'Wellbeing',
      preview: wellbeingPreview,
      fullReading: [
        ...(isAriesTodayOrDefault ? seedProfile.wellbeingBodies[0] : pickBody(seedProfile.wellbeingBodies, 5)),
        periodNote('Wellbeing')
      ],
      keyTakeaway: wellbeingPreview,
      vedicTip: seedProfile.vedicTips.wellbeing
    }
  };

  return {
    id: `horo_${signMeta.slug}_${params.period}_${windowInfo.startDate}`,
    sign: signMeta.slug,
    signName: signMeta.name,
    period: params.period,
    dayVariant: windowInfo.dayVariant,
    offset,
    startDate: windowInfo.startDate,
    endDate: windowInfo.endDate,
    displayDateLabel: windowInfo.displayDateLabel,
    effectiveTodayIst,
    publishTimeIst,
    luckyColor,
    luckyNumber,
    mood,
    cosmicHighlight,
    overview,
    categories,
    isSampleGuidance: true
  };
}

export const HOW_TO_USE_HOROSCOPE_STEPS = [
  {
    step: 1,
    title: 'Select your sign',
    description: 'Choose your Sun sign or Vedic Moon sign (Chandra Rashi) from the 12-sign selector.'
  },
  {
    step: 2,
    title: 'Read your insights',
    description: 'Review the general overview and tap any of the five category cards for detailed guidance.'
  },
  {
    step: 3,
    title: 'Reflect and apply',
    description: 'Use the astrological insights as a calm mirror for mindful decision-making and self-reflection.'
  },
  {
    step: 4,
    title: 'Stay updated',
    description: 'Return daily after 12:05 AM IST or switch to Weekly, Monthly, and Yearly forecasts anytime.'
  }
];

export const HOROSCOPE_FAQS = [
  {
    id: 'faq_sun_vs_moon',
    question: 'Should I read my Sun sign or Moon sign?',
    answer:
      'In Western astrology, your Sun sign (based on your birth date) reflects core personality and conscious direction. In Vedic Jyotish, your Moon sign (Chandra Rashi) and Ascendant (Lagna) offer deeper insight into daily emotional patterns and planetary transit effects. You can read either—or both—on ASTRO MILAAN.'
  },
  {
    id: 'faq_update_time',
    question: 'When do daily horoscopes update on ASTRO MILAAN?',
    answer:
      'Daily horoscopes follow the Asia/Kolkata (IST) timezone and automatically roll over every night at 12:05 AM IST (00:05). Yesterday, Today, and Tomorrow windows shift together so your daily guidance is always current.'
  },
  {
    id: 'faq_period_diff',
    question: 'What is the difference between Daily, Weekly, Monthly, and Yearly horoscopes?',
    answer:
      'Daily horoscopes focus on fast-moving lunar transits and immediate daily rhythms. Weekly and Monthly forecasts track Mercury, Venus, Mars, and Sun ingresses across houses, while Yearly horoscopes examine major Jupiter (Guru), Saturn (Shani), and Rahu-Ketu cycles.'
  },
  {
    id: 'faq_accuracy',
    question: 'Are these horoscope readings guaranteed predictions?',
    answer:
      'No. All horoscopes on ASTRO MILAAN are non-superstitious reflective guidance crafted for mindfulness and personal perspective. They should never replace professional medical, legal, or financial counsel.'
  },
  {
    id: 'faq_personalized',
    question: 'How can I get a personalized birth-chart reading?',
    answer:
      'While sign horoscopes cover broad planetary transits for your sign, a personalized Janam Kundli consultation evaluates your exact birth time, birthplace coordinates, Navamsha (D9), and Vimshottari Dasha. Click Chat or Call on any Featured Astrologer to connect 1-on-1.'
  }
];
