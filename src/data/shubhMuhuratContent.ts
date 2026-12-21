/**
 * ASTRO MILAAN — Shubh Muhurat 2026–27 Content, Educational Copy, Occasion Profiles & FAQs
 *
 * Original ASTRO MILAAN educational content aligned with traditional Vedic Muhurta Shastra.
 * Zero hardcoded Muhurat dates or timings — all dates/timings are calculated dynamically
 * by `src/utils/panchang/shubhMuhuratEngine.ts`.
 */

import type { ShubhMuhuratOccasionId } from '../utils/panchang/shubhMuhuratEngine';

export interface OccasionProfileContent {
  id: ShubhMuhuratOccasionId;
  title: string;
  shortLabel: string;
  sanskritName: string;
  description: string;
  imagePath: string;
  imageAlt: string;
  showInActivitySection: boolean;
  keyFactorsSummary: string;
  traditionalGuidance: string;
  requiresPersonalisedKundali: 'essential' | 'recommended' | 'optional';
  personalisedNote: string;
  relatedServiceSlug?: string;
  relatedServiceLabel?: string;
  ctaLabel: string;
}

export const SHUBH_MUHURAT_OCCASION_PROFILES: readonly OccasionProfileContent[] = [
  {
    id: 'marriage',
    title: 'Marriage Muhurat',
    shortLabel: 'Marriage',
    sanskritName: 'विवाह मुहूर्त (Vivah Muhurat)',
    description:
      'Marriage is an important life event. In Vedic astrology, astrologers traditionally consider the birth charts of both individuals, Nakshatras, Tithi, Vaar, planetary placements and other factors to select a suitable marriage Muhurat.',
    imagePath: '/images/muhurat-marriage.webp',
    imageAlt: 'Traditional Hindu wedding mandap with marigold and jasmine garlands, brass kalash, and sacred fire',
    showInActivitySection: true,
    keyFactorsSummary:
      'Classical Vivah Nakshatras (Rohini, Mrigashirsha, Magha, Uttara Phalguni, Hasta, Swati, Anuradha, Mula, Uttara Ashadha, Uttara Bhadrapada, Revati), auspicious Tithis, Guru & Shukra Udita (non-combust), and exclusion of Chaturmas, Kharmas, and Adhika Maas.',
    traditionalGuidance:
      'After shortlisting general Panchang-compatible dates, families traditionally verify Ashtakoota Guna Milan, individual Tara Bala, Chandra Bala, and Lagna Shuddhi (wedding ascendant purity) for both bride and groom.',
    requiresPersonalisedKundali: 'essential',
    personalisedNote:
      'General Panchang-based marriage dates exclude major macro-level prohibitions (Chaturmas, Kharmas, Adhika Maas, Guru/Shukra combustion, Bhadra, and Rahu Kaal), but finalising a Vivah Muhurat traditionally requires bride and groom Janma Kundali matching and regional Lagna Shuddhi.',
    relatedServiceSlug: 'kundli-matching',
    relatedServiceLabel: 'Check Kundli Matching (36-Guna Milan)',
    ctaLabel: 'Explore Marriage Muhurat',
  },
  {
    id: 'griha-pravesh',
    title: 'Griha Pravesh Muhurat',
    shortLabel: 'Griha Pravesh',
    sanskritName: 'गृह प्रवेश मुहूर्त',
    description:
      'Griha Pravesh is a traditional Hindu ceremony performed when entering a new home for the first time. Astrologers consider the month, Tithi, Nakshatra, Vaar and planetary positions.',
    imagePath: '/images/muhurat-griha-pravesh.webp',
    imageAlt: 'Traditional Indian home entrance decorated with mango leaf toran, marigold garlands, brass lamps, and copper kalash for Griha Pravesh',
    showInActivitySection: true,
    keyFactorsSummary:
      'Favourable lunar months (Magha, Phalguna, Vaishakha, Jyeshtha, Kartika, Margashirsha), Sthira/Mridu Nakshatras, Shukla Paksha auspicious Tithis, favourable weekdays, and exclusion of Chaturmas, Kharmas, and Bhadra.',
    traditionalGuidance:
      'Traditional Griha Pravesh distinguishes between Apoorva (newly built home), Sapoorva (re-entry after travel), and Dwandwah (renovated home). Perform Kalash Puja and Vastu Shanti within the clean daylight Muhurat window.',
    requiresPersonalisedKundali: 'recommended',
    personalisedNote:
      'General Panchang Griha Pravesh windows exclude Chaturmas, Kharmas, Guru/Shukra combustion, and Rahu Kaal. For optimal harmony, verify Chandra Bala and Tara Bala for the homeowner’s Janma Rashi and Nakshatra.',
    ctaLabel: 'Explore Griha Pravesh Muhurat',
  },
  {
    id: 'vehicle-purchase',
    title: 'Vehicle Purchase Muhurat',
    shortLabel: 'Vehicle Purchase',
    sanskritName: 'वाहन खरीद मुहूर्त (Vahan Muhurat)',
    description:
      'Many families prefer selecting an auspicious period for purchasing a new car, bike or other vehicle. Traditional considerations include Vaar, Nakshatra and Tithi.',
    imagePath: '/images/muhurat-vehicle-purchase.webp',
    imageAlt: 'New white car decorated with marigold garlands beside a brass puja thali, coconut, flowers, and lit diya for Vehicle Purchase Muhurat',
    showInActivitySection: true,
    keyFactorsSummary:
      'Chara (movable) and Laghu (swift) Nakshatras such as Ashwini, Punarvasu, Pushya, Hasta, Chitra, Swati, Shravana, Dhanishta, Shatabhisha, and Revati; favourable weekdays (Mon, Wed, Thu, Fri, Sun); excluding Rikta Tithis, Amavasya, Bhadra, and Rahu Kaal.',
    traditionalGuidance:
      'Schedule showroom delivery, key handover, or the first drive during the clean Muhurat window outside Rahu Kaal and Yamaganda. Many families also perform a brief Vahan Puja before the first journey.',
    requiresPersonalisedKundali: 'optional',
    personalisedNote:
      'General Panchang vehicle purchase timings are widely used for showroom bookings and deliveries; checking the primary owner’s Moon sign (Chandrabalam) adds personalised alignment.',
    ctaLabel: 'Explore Vehicle Purchase Muhurat',
  },
  {
    id: 'bhumi-pujan',
    title: 'Bhumi Pujan Muhurat',
    shortLabel: 'Bhumi Pujan',
    sanskritName: 'भूमि पूजन मुहूर्त',
    description:
      'Bhumi Pujan is a traditional Hindu ceremony performed before starting construction on land or property. Tithi, Nakshatra, Vaar and planetary positions are traditionally considered.',
    imagePath: '/images/muhurat-bhumi-pujan.webp',
    imageAlt: 'Traditional Bhoomi Pujan ceremony at a sunlit construction plot with brass kalash, coconut, marigold flowers, ceremonial bricks, and havan rituals',
    showInActivitySection: true,
    keyFactorsSummary:
      'Sthira & auspicious Nakshatras (Rohini, Mrigashirsha, Pushya, Uttara Phalguni, Hasta, Chitra, Swati, Anuradha, Uttara Ashadha, Shravana, Dhanishta, Shatabhisha, Uttara Bhadrapada, Revati), Shukla Paksha non-Rikta Tithis, and exclusion of Kharmas, Adhika Maas, and Bhadra.',
    traditionalGuidance:
      'Before foundation excavation (Neenv Pujan), families traditionally consult Vastu orientation (Bhumi Shuddhi) alongside the Panchang Muhurat window.',
    requiresPersonalisedKundali: 'recommended',
    personalisedNote:
      'General Panchang dates reflect classical land-worship Tithi, Nakshatra, and Vaar rules; consulting a Vastu and Jyotish scholar for plot orientation and owner’s Kundali is recommended before major construction.',
    ctaLabel: 'Explore Bhumi Pujan Muhurat',
  },
  {
    id: 'namkaran',
    title: 'Namkaran Muhurat',
    shortLabel: 'Namkaran',
    sanskritName: 'नामकरण संस्कार मुहूर्त',
    description:
      "Namkaran is the traditional Hindu naming ceremony for a newborn baby. Families may consider the baby's birth details, Nakshatra, Tithi and planetary positions.",
    imagePath: '/images/muhurat-namkaran.webp',
    imageAlt: 'Traditional Hindu Namkaran newborn naming ceremony with baby resting in a flower-decorated wooden cradle surrounded by family blessings',
    showInActivitySection: true,
    keyFactorsSummary:
      'Gentle and auspicious Nakshatras (Ashwini, Rohini, Mrigashirsha, Punarvasu, Pushya, Uttara Phalguni, Hasta, Anuradha, Uttara Ashadha, Shravana, Dhanishta, Shatabhisha, Uttara Bhadrapada, Revati), peaceful weekdays (Mon, Wed, Thu, Fri), and non-Rikta Tithis.',
    traditionalGuidance:
      'Namkaran is traditionally observed after the initial postpartum period (commonly on the 11th, 12th, or 21st day, or on a suitable date in the early months) in accordance with family custom.',
    requiresPersonalisedKundali: 'recommended',
    personalisedNote:
      'Because Namkaran involves the newborn’s Janma Nakshatra (birth star) and Akshara (auspicious starting syllable), pairing a general Panchang date with the baby’s birth chart is strongly recommended.',
    relatedServiceSlug: 'free-kundli',
    relatedServiceLabel: 'Generate Newborn Free Kundli',
    ctaLabel: 'Explore Namkaran Muhurat',
  },
  {
    id: 'mundan',
    title: 'Mundan Muhurat',
    shortLabel: 'Mundan',
    sanskritName: 'मुंडन / चूड़ाकरण मुहूर्त',
    description:
      "Mundan is a traditional first haircut ceremony performed during a child's early years. Astrologers may consider age, Nakshatra, Tithi and planetary positions.",
    imagePath: '/images/muhurat-mundan.webp',
    imageAlt: 'Traditional Hindu Mundan ceremony in a sunlit temple courtyard showing a smiling child receiving a respectful ceremonial first haircut',
    showInActivitySection: true,
    keyFactorsSummary:
      'Uttarayan solar half (Sun in Capricorn through Gemini), Shukla Paksha non-Rikta Tithis, gentle/swift Nakshatras (Ashwini, Mrigashirsha, Punarvasu, Pushya, Hasta, Chitra, Swati, Jyeshtha, Shravana, Dhanishta, Shatabhisha, Revati), and Mon/Wed/Thu/Fri.',
    traditionalGuidance:
      'Traditionally performed in an odd year of the child’s age (such as the 1st, 3rd, or 5th year) during Uttarayan, avoiding the child’s Janma Maas and Janma Nakshatra where family custom applies.',
    requiresPersonalisedKundali: 'recommended',
    personalisedNote:
      'Classical Mundan rules restrict ceremonies to Uttarayan and exclude Kharmas, Adhika Maas, and Guru/Shukra combustion; months in Dakshinayan will naturally show no general Mundan dates. Individual child Kundali verification is advised.',
    ctaLabel: 'Explore Mundan Muhurat',
  },
  {
    id: 'annaprashan',
    title: 'Annaprashan Muhurat',
    shortLabel: 'Annaprashan',
    sanskritName: 'अन्नप्राशन संस्कार मुहूर्त',
    description:
      "Annaprashan is a traditional Hindu ceremony marking a baby's first intake of solid food. Families traditionally consider birth details, Nakshatra, Tithi and planetary positions.",
    imagePath: '/images/muhurat-annaprashan.webp',
    imageAlt: 'Traditional Hindu Annaprashan first-feeding ceremony with a smiling baby being lovingly offered saffron kheer from a silver spoon and bowl',
    showInActivitySection: true,
    keyFactorsSummary:
      'Nourishing and gentle Nakshatras (Ashwini, Rohini, Mrigashirsha, Punarvasu, Pushya, Uttara Phalguni, Hasta, Chitra, Swati, Anuradha, Uttara Ashadha, Shravana, Dhanishta, Shatabhisha, Uttara Bhadrapada, Revati), Mon/Wed/Thu/Fri, and auspicious Tithis.',
    traditionalGuidance:
      'Traditionally observed in even months (6th, 8th, 10th, or 12th month) for boys and odd months (5th, 7th, 9th, or 11th month) for girls per regional family custom, alongside pediatrician guidance.',
    requiresPersonalisedKundali: 'recommended',
    personalisedNote:
      'General Panchang Annaprashan timings ensure auspicious Tithi, Nakshatra, and Rahu Kaal exclusion. Families should align the date with the baby’s age milestone and birth chart.',
    ctaLabel: 'Explore Annaprashan Muhurat',
  },
  {
    id: 'business-opening',
    title: 'Business Opening Muhurat',
    shortLabel: 'Business Opening',
    sanskritName: 'व्यापार आरंभ मुहूर्त (Vyapar Arambh)',
    description:
      'Selecting an auspicious Muhurat for opening a new shop, office, clinic, or venture draws on classical Vyapar Arambh rules combining Nakshatra, Tithi, Vaar, and clean daytime hours.',
    imagePath: '/images/muhurat-business-opening.webp',
    imageAlt: 'Traditional Indian Business Opening inauguration with marigold toran entrance, red ribbon-cutting ceremony, brass Ganesha idol, and kalash puja',
    showInActivitySection: true,
    keyFactorsSummary:
      'Commercial & growth-oriented Nakshatras (Ashwini, Rohini, Mrigashirsha, Punarvasu, Pushya, Uttara Phalguni, Hasta, Chitra, Swati, Anuradha, Uttara Ashadha, Shravana, Dhanishta, Uttara Bhadrapada, Revati), auspicious non-Rikta Tithis, and Mon/Wed/Thu/Fri/Sun.',
    traditionalGuidance:
      'Begin inaugural Puja, ribbon-cutting, or first billing transaction within the clean daytime Muhurat window outside Rahu Kaal, Yamaganda, and Bhadra.',
    requiresPersonalisedKundali: 'optional',
    personalisedNote:
      'General Panchang business opening dates cover classical commercial Muhurta principles; founders seeking deeper alignment may also review their personal Dasha and Lagna with an astrologer.',
    ctaLabel: 'Explore Business Opening Muhurat',
  },
];

export const PANCHANG_FIVE_ELEMENTS_GUIDE = [
  {
    number: '01',
    title: 'Tithi',
    sanskrit: 'तिथि (Lunar Day)',
    body: 'Tithi is based on the angular distance between the Sun and Moon (each 12° separation forms one Tithi across Shukla and Krishna Paksha). Different Tithis are traditionally preferred for different activities, while Rikta Tithis (Chaturthi, Navami, Chaturdashi) and Amavasya are generally avoided for auspicious beginnings.',
  },
  {
    number: '02',
    title: 'Vaar',
    sanskrit: 'वार (Vedic Weekday)',
    body: 'Vaar represents the weekday and its ruling planet (Dinapathi). The weekday is calculated according to the sunrise-to-next-sunrise Panchang convention, with soft and benefic days such as Monday, Wednesday, Thursday, and Friday widely favoured for auspicious ceremonies.',
  },
  {
    number: '03',
    title: 'Nakshatra',
    sanskrit: 'नक्षत्र (Lunar Constellation)',
    body: "Nakshatra represents the Moon's position among the 27 lunar constellations (13°20′ each). Classical Muhurta Shastra groups Nakshatras into Fixed (Sthira), Movable (Chara), Gentle (Mridu), Swift (Laghu), and Fierce (Ugra) qualities to match each ceremony's purpose.",
  },
  {
    number: '04',
    title: 'Yoga',
    sanskrit: 'योग (Luni-Solar Combination)',
    body: 'Yoga is calculated from the combined sidereal longitudes of the Sun and Moon. There are 27 traditional Yogas; auspicious Yogas support harmonious undertakings while Vyatipata, Vaidhriti, and similar inauspicious Yogas are noted carefully.',
  },
  {
    number: '05',
    title: 'Karana',
    sanskrit: 'करण (Half-Tithi)',
    body: 'Karana represents half of a Tithi (6° of Sun–Moon separation). There are 11 named Karanas in traditional Panchang calculations (7 movable and 4 fixed). Vishti (Bhadra) Karana is classically excluded from auspicious Muhurat windows.',
  },
] as const;

export const ADDITIONAL_MUHURAT_CONSIDERATIONS = [
  {
    title: 'Lagna (Ascendant)',
    description:
      'The zodiac sign rising on the eastern horizon at the exact ceremony time and city. Fixed and dual Lagnas with strong benefic support are traditionally chosen for long-lasting ceremonies.',
  },
  {
    title: 'Planetary Placements',
    description:
      'Macro astronomical states such as Jupiter (Guru) and Venus (Shukra) visibility (avoiding solar combustion/Asta), solar ingress periods (Kharmas), and Adhika Maas directly govern major ceremonies.',
  },
  {
    title: 'Rahu Kaal',
    description:
      'One of eight equal daytime segments (roughly 90 minutes) ruled by Rahu each weekday. ASTRO MILAAN automatically excludes Rahu Kaal from every calculated Muhurat window.',
  },
  {
    title: 'Yamaganda',
    description:
      'A daytime segment calculated from local sunrise to sunset by weekday. Excluded from calculated Shubh Muhurat windows for cleaner, uninterrupted auspicious intervals.',
  },
  {
    title: 'Gulika Kaal',
    description:
      'The weekday segment associated with Gulika (Mandi). Subtracted alongside Rahu Kaal and Yamaganda when deriving clean general Panchang Muhurat timings.',
  },
  {
    title: 'Abhijit Muhurat',
    description:
      'The 8th of 15 equal daytime Muhurtas centered around local solar noon (avoided on Wednesdays). When a qualifying Muhurat overlaps Abhijit Muhurat, ASTRO MILAAN highlights it clearly.',
  },
  {
    title: 'Tara Bala',
    description:
      "Measures compatibility between an individual's Janma Nakshatra (birth star) and the transit Nakshatra on the ceremony day across a 9-fold cycle (Sampat, Kshema, Sadhana, Mitra, Parama Mitra).",
  },
  {
    title: 'Chandra Bala',
    description:
      "Evaluates the transit Moon's house position from an individual's Janma Rashi (birth Moon sign). Houses 1, 3, 6, 7, 10, and 11 from the natal Moon are classically considered supportive.",
  },
] as const;

export const HOW_TO_CHOOSE_STEPS = [
  {
    step: '01',
    title: 'Identify the activity',
    description:
      'Choose the specific ceremony or milestone—such as Marriage, Griha Pravesh, Vehicle Purchase, Bhumi Pujan, Namkaran, Mundan, Annaprashan, or Business Opening—because each follows distinct Muhurta Shastra rules.',
  },
  {
    step: '02',
    title: 'Select the date and location',
    description:
      'Enter the exact city, state, and year/month where the ceremony will take place. Local latitude, longitude, and timezone determine sunrise, sunset, and exact transition boundaries.',
  },
  {
    step: '03',
    title: 'Check the Panchang',
    description:
      'Review the active Tithi, Paksha, Nakshatra, Vaar, Yoga, and Karana during the ceremony window to confirm all five Panchang limbs align with the occasion.',
  },
  {
    step: '04',
    title: 'Review auspicious and inauspicious timings',
    description:
      'Verify that the ceremony start and key rituals fall inside the clean Muhurat window—outside Rahu Kaal, Yamaganda, Gulika Kaal, and Vishti (Bhadra) Karana.',
  },
  {
    step: '05',
    title: 'Consider Kundali where relevant',
    description:
      'For marriage, Griha Pravesh, Namkaran, Mundan, and other deeply personal milestones, check individual Tara Bala, Chandra Bala, and Janma Kundali compatibility.',
  },
  {
    step: '06',
    title: 'Follow regional and family traditions',
    description:
      'Respect Amanta vs Purnimanta lunar month customs, regional Panchang conventions, and family Kulachara practices before finalising the ceremony schedule.',
  },
] as const;

export const WHY_CHOOSE_ASTRO_MILAAN_ITEMS = [
  {
    title: 'Transparent Calculation Methodology',
    description:
      'Every occasion displays the exact classical Tithi, Nakshatra, Vaar, seasonal, and combustion rules used to evaluate eligible dates—no hidden black-box lists.',
  },
  {
    title: 'Panchang-Based Information',
    description:
      'Powered directly by ASTRO MILAAN’s sidereal Lahiri astronomical engine computing exact Sun–Moon longitudes, transitions, sunrise, sunset, and planetary states.',
  },
  {
    title: 'City-Specific Timings',
    description:
      'Timings recalculate dynamically for your selected city’s actual geographic coordinates and IANA timezone rather than reusing a single static city table.',
  },
  {
    title: 'Occasion-Specific Guidance',
    description:
      'Marriage, Griha Pravesh, Vehicle Purchase, Bhumi Pujan, Namkaran, Mundan, Annaprashan, and Business Opening each apply dedicated Muhurta rules.',
  },
  {
    title: 'Easy-to-Understand Information',
    description:
      'Clear explanations of Tithi, Vaar, Nakshatra, Yoga, Karana, and excluded inauspicious periods make classical Vedic Panchang practical for every family.',
  },
  {
    title: 'Astrology Consultation',
    description:
      'When your ceremony requires personalised Janma Kundali Milan, Tara Bala, Chandra Bala, or Lagna Shuddhi, connect directly with verified Vedic astrologers.',
  },
] as const;

export interface ShubhMuhuratFaqItem {
  question: string;
  answer: string;
}

export const SHUBH_MUHURAT_FAQS: readonly ShubhMuhuratFaqItem[] = [
  {
    question: 'What is Shubh Muhurat in Vedic astrology?',
    answer:
      'In Vedic astrology, Shubh Muhurat is a favourable time window selected for performing sacred ceremonies or beginning important life ventures. It aligns human effort with supportive Panchang elements—Tithi, Vaar, Nakshatra, Yoga, and Karana—while avoiding traditionally inauspicious intervals.',
  },
  {
    question: 'How is Shubh Muhurat calculated?',
    answer:
      'Shubh Muhurat is calculated astronomically from the local sunrise, sunset, sidereal Sun and Moon positions (using Lahiri Ayanamsha), and planetary placements for a specific city and date. Occasion-specific classical rules filter suitable Tithis, Nakshatras, Vaars, and lunar months, then subtract Rahu Kaal, Yamaganda, Gulika Kaal, and Bhadra (Vishti Karana) to derive clean auspicious time windows.',
  },
  {
    question: 'Can Shubh Muhurat change depending on the city?',
    answer:
      'Yes. Sunrise, sunset, Rahu Kaal, Yamaganda, Gulika Kaal, and Abhijit Muhurat depend directly on local latitude, longitude, and timezone. A Tithi or Nakshatra transition also occurs at different local clock times in Mumbai, Kolkata, Bengaluru, New Delhi, or international cities, which shifts exact Muhurat start and end timings.',
  },
  {
    question: 'Is it necessary to check Kundali before choosing a Shubh Muhurat?',
    answer:
      'For general everyday milestones such as buying a vehicle, general Panchang-based Muhurats are often used as a helpful starting point. For marriage (Vivah), Griha Pravesh, Namkaran, and Mundan, checking individual Janma Kundali—including Tara Bala, Chandra Bala, and Lagna Shuddhi—is traditionally recommended because general Panchang dates do not account for personal birth charts.',
  },
  {
    question: 'What is the difference between Shubh Muhurat and Abhijit Muhurat?',
    answer:
      'Shubh Muhurat is an occasion-specific auspicious window evaluated using Tithi, Nakshatra, Vaar, Karana, lunar month, and planetary conditions tailored to a particular ceremony. Abhijit Muhurat is a short daily midday window (roughly 48 minutes around local solar noon, avoided on Wednesdays) that serves as a general supportive period for routine positive tasks but does not replace full event-specific rules for major ceremonies like marriage.',
  },
  {
    question: 'What should I do if I cannot perform a ceremony during the Shubh Muhurat?',
    answer:
      'If practical constraints prevent using a listed general Muhurat window, avoid rushing or feeling anxious. You can check another eligible date in the Muhurat Finder, explore nearby months, or consult a qualified Vedic astrologer who can evaluate personalised Lagna Shuddhi, Tara Bala, and Choghadiya alternatives suited to your family schedule.',
  },
  {
    question: 'Which Panchang elements are important for marriage Muhurat?',
    answer:
      'Classical Vivah Muhurat evaluates auspicious marriage Nakshatras (such as Rohini, Mrigashirsha, Magha, Uttara Phalguni, Hasta, Swati, Anuradha, Mula, Uttara Ashadha, Uttara Bhadrapada, and Revati), favourable non-Rikta Tithis, benefic weekdays, and non-combust Jupiter (Guru) and Venus (Shukra). It also excludes Chaturmas, Kharmas, Adhika Maas, Bhadra, and Rahu Kaal, followed by personalised Kundali Matching and Lagna Shuddhi.',
  },
  {
    question: 'What is the importance of Nakshatra in Muhurat?',
    answer:
      'Nakshatra reflects the Moon’s exact lunar constellation among 27 stars and carries distinct traditional qualities: Fixed (Sthira) Nakshatras suit lasting ceremonies like Griha Pravesh and Bhumi Pujan, Movable (Chara) and Swift (Laghu) Nakshatras suit vehicle purchases and travel, and Gentle (Mridu) Nakshatras suit marriages and naming ceremonies.',
  },
  {
    question: 'Can the same Muhurat be used for every occasion?',
    answer:
      'No. A time window that is favourable for purchasing a vehicle or opening a shop is not automatically valid for Marriage, Griha Pravesh, or Mundan. Each ceremony has distinct classical Nakshatra, Tithi, Vaar, and seasonal rules (for example, Mundan traditionally requires Uttarayan, and Marriage excludes Chaturmas and Guru/Shukra combustion).',
  },
  {
    question: 'How can I find Shubh Muhurat for 2027?',
    answer:
      'In the ASTRO MILAAN Shubh Muhurat Finder above, select your desired occasion, choose your city (and state if needed), switch the Year selector to 2027, and pick either All Months or a specific month from January to December. The astronomical engine dynamically computes city-specific 2027 dates and timings on demand.',
  },
];

export const RELATED_MUHURAT_SERVICES = [
  {
    slug: 'today-panchang',
    label: 'Today Panchang',
    description: 'Complete daily Tithi, Nakshatra, Yoga, Karana, Vedic clock & Lagna chart.',
  },
  {
    slug: 'today-tithi',
    label: 'Today Tithi',
    description: 'Exact Shukla/Krishna Paksha Tithi start and end timings for your city.',
  },
  {
    slug: 'today-vaar',
    label: 'Today Vaar',
    description: 'Sunrise-to-sunrise Hindu weekday, Dinapathi ruling planet & daily guide.',
  },
  {
    slug: 'rahu-kaal',
    label: 'Rahu Kaal',
    description: 'City-specific Rahu Kaal, Yamaganda, and Gulika Kaal timings.',
  },
  {
    slug: 'choghadiya',
    label: 'Choghadiya',
    description: 'Day and night Amrit, Shubh, Labh, and Char Muhurat periods.',
  },
  {
    slug: 'kundli-matching',
    label: 'Kundli Matching',
    description: '36-point Ashtakoota Guna Milan and Manglik compatibility for marriage.',
  },
  {
    slug: 'free-kundli',
    label: 'Free Kundli',
    description: 'Detailed Vedic Janam Kundli, Navamsha, Dasha & Nakshatra report.',
  },
] as const;

export const SHUBH_MUHURAT_DISCLAIMER =
  'General Panchang-based Shubh Muhurat calculations are derived from classical Vedic Muhurta Shastra rules and sidereal astronomical computations for your selected city. They serve as traditional cultural guidance and do not guarantee specific life outcomes. For marriage, Griha Pravesh, and milestone family ceremonies, personalised Janma Kundali analysis (Tara Bala, Chandra Bala, and Lagna Shuddhi) is recommended.';
