/**
 * ASTRO MILAAN — Original Choghadiya Educational Content, Guides, Legend & FAQs
 *
 * Shared cleanly by ChoghadiyaView UI and the centralized SEO Registry (FAQPage JSON-LD).
 */

import { ChoghadiyaClassification, ChoghadiyaName } from '../utils/panchang/choghadiyaEngine';

export interface ChoghadiyaLegendItem {
  classification: ChoghadiyaClassification;
  label: string;
  members: string;
  description: string;
}

export interface ChoghadiyaTypeGuide {
  key: ChoghadiyaName;
  title: string;
  rulingPlanet: string;
  sanskritPlanet: string;
  classification: ChoghadiyaClassification;
  summary: string;
  traditionalUse: string;
}

export interface ChoghadiyaCalcStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface ChoghadiyaFaqItem {
  question: string;
  answer: string;
}

export const CHOGHADIYA_LEGEND: readonly ChoghadiyaLegendItem[] = [
  {
    classification: 'Good',
    label: 'Good (Auspicious)',
    members: 'Amrit, Shubh, Labh',
    description:
      'Traditionally preferred for auspicious beginnings, spiritual routines, education, commerce, and constructive decisions.',
  },
  {
    classification: 'Neutral',
    label: 'Neutral (Dynamic)',
    members: 'Chal / Char',
    description:
      'Traditionally associated with movement, travel, and routine adaptable tasks when a strictly auspicious slot is not available.',
  },
  {
    classification: 'Bad',
    label: 'Bad (Unsettled)',
    members: 'Udveg',
    description:
      'Traditionally associated with mental restlessness and avoided for peaceful ventures, though sometimes referenced for formal administrative tasks.',
  },
  {
    classification: 'Evil',
    label: 'Evil (Inauspicious)',
    members: 'Kaal, Rog',
    description:
      'Traditionally avoided for launching major new undertakings, celebrations, or sensitive commitments.',
  },
] as const;

export const CHOGHADIYA_SEVEN_TYPES: readonly ChoghadiyaTypeGuide[] = [
  {
    key: 'Udveg',
    title: 'Udveg Choghadiya',
    rulingPlanet: 'Sun',
    sanskritPlanet: 'Surya',
    classification: 'Bad',
    summary:
      'Ruled by Surya (the Sun), Udveg is traditionally associated with heightened urgency, restlessness, or anxiety. In classical Panchang practice it is generally set aside for calm personal milestones.',
    traditionalUse:
      'While classified as Bad for general auspicious beginnings, traditional almanacs note an exception for formal government, civic, or administrative correspondence.',
  },
  {
    key: 'Chal',
    title: 'Chal / Char Choghadiya',
    rulingPlanet: 'Venus',
    sanskritPlanet: 'Shukra',
    classification: 'Neutral',
    summary:
      'Ruled by Shukra (Venus), Chal (also written Char) carries a mobile, dynamic quality rather than a fixed outcome. It sits in the middle of the Choghadiya scale.',
    traditionalUse:
      'Traditionally considered suitable for travel, transit, vehicle journeys, errands, and flexible everyday work where momentum matters.',
  },
  {
    key: 'Labh',
    title: 'Labh Choghadiya',
    rulingPlanet: 'Mercury',
    sanskritPlanet: 'Budha',
    classification: 'Good',
    summary:
      'Ruled by Budha (Mercury), Labh signifies gain, clarity, and intellectual fluency. It is one of the three auspicious Choghadiya windows sought in daily planning.',
    traditionalUse:
      'Traditionally favoured for learning, writing, communication, accounting, trade discussions, and initiating skill-building projects.',
  },
  {
    key: 'Amrit',
    title: 'Amrit Choghadiya',
    rulingPlanet: 'Moon',
    sanskritPlanet: 'Chandra',
    classification: 'Good',
    summary:
      'Ruled by Chandra (the Moon), Amrit translates to "nectar" and is traditionally viewed as the most harmoniously balanced period in the Choghadiya cycle.',
    traditionalUse:
      'Traditionally selected for auspicious beginnings, spiritual practices, family gatherings, study, and meaningful daily initiatives.',
  },
  {
    key: 'Kaal',
    title: 'Kaal Choghadiya',
    rulingPlanet: 'Saturn',
    sanskritPlanet: 'Shani',
    classification: 'Evil',
    summary:
      'Ruled by Shani (Saturn), Kaal represents time, austerity, and slow heavy effort. Traditional Muhurat texts advise caution before starting celebratory or major ventures during this window.',
    traditionalUse:
      'Generally avoided for new auspicious undertakings; in traditional lore it is reserved only for disciplined routine maintenance or Saturn-aligned duties.',
  },
  {
    key: 'Shubh',
    title: 'Shubh Choghadiya',
    rulingPlanet: 'Jupiter',
    sanskritPlanet: 'Guru',
    classification: 'Good',
    summary:
      'Ruled by Guru (Jupiter), Shubh denotes auspiciousness, wisdom, and ethical growth. Alongside Amrit and Labh, it forms the favourable core of daily Choghadiya.',
    traditionalUse:
      'Traditionally preferred for auspicious ceremonies, partnerships, educational milestones, counselling, and thoughtfully planned new ventures.',
  },
  {
    key: 'Rog',
    title: 'Rog Choghadiya',
    rulingPlanet: 'Mars',
    sanskritPlanet: 'Mangal',
    classification: 'Evil',
    summary:
      'Ruled by Mangal (Mars), Rog is traditionally linked with friction, fatigue, disputes, or avoidable obstacles.',
    traditionalUse:
      'Traditionally avoided for harmonious celebrations, contracts, or delicate negotiations, favouring patience and measured routine tasks instead.',
  },
] as const;

export const CHOGHADIYA_CALCULATION_STEPS: readonly ChoghadiyaCalcStep[] = [
  {
    stepNumber: 1,
    title: 'Identify Local Sunrise and Sunset Timings',
    description:
      'Determine the exact astronomical Sunrise and Sunset for your chosen city, latitude, longitude, and IANA timezone on the selected calendar date.',
  },
  {
    stepNumber: 2,
    title: 'Calculate Total Daytime Duration',
    description:
      'Subtract local Sunrise from local Sunset to find the exact daytime span (Dinamana) in hours, minutes, and seconds.',
  },
  {
    stepNumber: 3,
    title: 'Divide Daytime Duration by 8',
    description:
      'Split the exact daytime span into 8 equal intervals. Because day length changes with season and latitude, each daytime Choghadiya is rarely an exact 90 minutes.',
  },
  {
    stepNumber: 4,
    title: 'Identify the Weekday and Daytime Sequence',
    description:
      'Match the date’s weekday to its ruling planet (Sunday → Udveg, Monday → Amrit, Tuesday → Rog, Wednesday → Labh, Thursday → Shubh, Friday → Chal, Saturday → Kaal) and follow the canonical 7-name planetary cycle.',
  },
  {
    stepNumber: 5,
    title: 'Calculate Each Daytime Period',
    description:
      'Assign each of the 8 consecutive intervals from Sunrise to Sunset to the weekday’s 8-slot daytime sequence, keeping full second precision so no rounding drift accumulates.',
  },
  {
    stepNumber: 6,
    title: 'Calculate Nighttime Separately (Sunset to Next Sunrise)',
    description:
      'Compute the following morning’s local Sunrise for the same city, then subtract today’s Sunset from tomorrow’s Sunrise to obtain the exact nighttime span (Ratrimana).',
  },
  {
    stepNumber: 7,
    title: 'Divide Nighttime Duration by 8 and Apply the Night Sequence',
    description:
      'Divide the nighttime span into 8 equal periods and map them using the dedicated traditional nighttime sequence (which starts with the evening’s ruling Hora and follows its own planetary progression rather than repeating daytime).',
  },
] as const;

export const CHOGHADIYA_FAQS: readonly ChoghadiyaFaqItem[] = [
  {
    question: 'Which Choghadiya is considered the best?',
    answer:
      'In traditional Vedic Panchang usage, Amrit, Shubh, and Labh are considered the three most favourable (Good) Choghadiya periods. Amrit (ruled by the Moon) is widely regarded as the most balanced all-purpose auspicious window, followed closely by Shubh (Jupiter) for ceremonies and Labh (Mercury) for learning and trade.',
  },
  {
    question: 'Which Choghadiya is traditionally suitable for marriage?',
    answer:
      'Among daily Choghadiya windows, Shubh and Amrit are traditionally regarded as favourable. However, marriage (Vivah) and major life ceremonies require a complete Vedic Muhurat evaluation—including Tithi, Nakshatra, Lagna Shuddhi, Tara Bala, Chandra Bala, and individual horoscopes—rather than relying on Choghadiya alone.',
  },
  {
    question: 'Which Choghadiya Muhurat is considered auspicious?',
    answer:
      'Three of the seven Choghadiya types are classified as auspicious (Good): Amrit (Moon), Shubh (Jupiter), and Labh (Mercury). Chal / Char (Venus) is treated as Neutral and is traditionally considered acceptable for travel or flexible daily movement.',
  },
  {
    question: 'Is Amrit Choghadiya good or bad?',
    answer:
      'Amrit Choghadiya is classified as Good (auspicious). Ruled by the Moon (Chandra), it is traditionally associated with harmony, spiritual practices, and constructive new beginnings.',
  },
  {
    question: 'What is the difference between day and night Choghadiya?',
    answer:
      'Day Choghadiya divides the span from local Sunrise to local Sunset into 8 equal periods, starting with the weekday’s ruling planet. Night Choghadiya is calculated separately from local Sunset to the following morning’s Sunrise, uses a distinct traditional nighttime planetary sequence, and naturally has a different per-slot duration whenever day and night are unequal.',
  },
  {
    question: 'How is Choghadiya calculated?',
    answer:
      'Choghadiya is calculated astronomically for a specific location and date by dividing the Sunrise-to-Sunset span into 8 equal daytime periods and the Sunset-to-next-Sunrise span into 8 equal nighttime periods, then assigning the traditional weekday-specific day and night Choghadiya names to each interval.',
  },
  {
    question: 'How long does one Choghadiya last?',
    answer:
      'On an equinox (12 hours of daylight), one Choghadiya lasts approximately 90 minutes (hence the name "Chau-Ghadi", roughly four Vedic Ghatis of 24 minutes each). In practice, its exact length varies daily with season and latitude—longer daytime periods in summer and shorter daytime periods in winter, with the opposite length at night.',
  },
  {
    question: 'How can I find today’s Choghadiya for my city?',
    answer:
      'Use the city search field at the top of this page to select your city or tap any major city below. ASTRO MILAAN automatically resolves your city’s coordinates and IANA timezone, computes exact Sunrise and Sunset, and highlights the currently active Choghadiya in your city’s local time.',
  },
  {
    question: 'What happens if a Choghadiya crosses midnight?',
    answer:
      'Night Choghadiya spans continuously from local Sunset to the following morning’s Sunrise, so the middle nighttime periods naturally cross midnight (12:00 AM) into the next calendar date. ASTRO MILAAN preserves the exact continuous astronomical interval and clearly labels post-midnight times with the following morning’s date.',
  },
  {
    question: 'Does Choghadiya change according to location?',
    answer:
      'Yes. Because Sunrise and Sunset occur at different clock times depending on latitude, longitude, and timezone—and day length shifts with latitude—every Choghadiya start time, end time, and slot duration changes according to your selected city.',
  },
] as const;
