/**
 * ASTRO MILAAN — Original Today Tithi Educational Content, 30-Tithi Reference Table & FAQs
 *
 * Shared cleanly by TodayTithiView / TodayTithiEducationSection UI and the centralized
 * SEO Registry (`FAQPage` JSON-LD).
 */

export interface TithiImportanceSection {
  title: string;
  body: string;
}

export interface TithiManualStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface ThirtyTithiRow {
  number: number;
  shuklaName: string;
  krishnaName: string;
  shuklaArc: string;
  krishnaArc: string;
  note: string;
}

export interface TithiFaqItem {
  question: string;
  answer: string;
}

export interface RelatedTithiGuideLink {
  label: string;
  href: string;
  slug?: string;
  description: string;
}

export const TITHI_IMPORTANCE_SECTIONS: readonly TithiImportanceSection[] = [
  {
    title: 'It Forms the Hindu Calendar',
    body: 'Traditional Hindu lunar months (Amanta and Purnimanta Maas) are structured directly around the sequence of 30 Tithis from Shukla Pratipada through Purnima and Krishna Pratipada through Amavasya. Major regional and pan-Indian festivals—such as Navratri, Diwali, Mahashivratri, Janmashtami, and Holi—are fixed on specific lunar Tithis rather than fixed Gregorian dates, which is why festival dates shift each solar year.',
  },
  {
    title: 'It Helps in Determining Muhurat',
    body: 'In classical Vedic electional astrology (Muhurat Shastra), Tithi is one of the five limbs (Panchanga) consulted alongside Vaar (weekday), Nakshatra, Yoga, and Karana when choosing dates for ceremonies, housewarmings, or traditional milestones. A favourable Tithi contributes context to the overall almanac, though classical tradition always evaluates all five Panchang elements and personal horoscope alignment together rather than relying on Tithi alone.',
  },
  {
    title: 'It Is Used for Ancestral Rites',
    body: 'Hindu custom closely links lunar Tithis with Pitru (ancestral) remembrance. Families traditionally observe annual Shraddha and Tarpan on the specific lunar Tithi of a forebear’s passing, and Krishna Paksha—especially the fifteen-day Pitru Paksha fortnight culminating in Sarva Pitru Amavasya—holds special significance for paying quiet homage to ancestors.',
  },
  {
    title: 'It Guides Fasting and Vrat Observances',
    body: 'Devotional fasts and spiritual vows follow exact lunar milestones rather than civil weekdays. Ekadashi (the 11th Tithi of both fortnights), Pradosh Vrat (Trayodashi dusk), Sankashti and Vinayaka Chaturthi (4th Tithi), Purnima (Full Moon), and Amavasya (New Moon) are all scheduled by calculating when the corresponding Tithi prevails at sunrise, midday, or twilight according to traditional rules.',
  },
  {
    title: 'Traditional Agricultural and Seasonal Practices',
    body: 'Historically across agrarian communities in South Asia, lunar fortnights and seasonal Maas-Ritu cycles served as an accessible timekeeping rhythm for sowing calendars, harvest festivals (such as Makar Sankranti, Akshaya Tritiya, and Sharad Purnima), and regional fairs. These cultural customs reflect heritage and seasonal storytelling rather than modern agronomic prescriptions.',
  },
] as const;

export const TITHI_MANUAL_CALCULATION_STEPS: readonly TithiManualStep[] = [
  {
    stepNumber: 1,
    title: 'Identify the Lunar Phase and Paksha',
    description:
      'Observe whether the Moon is waxing from New Moon toward Full Moon (Shukla Paksha, bright fortnight, 0° to 180° ahead of the Sun) or waning from Full Moon back toward New Moon (Krishna Paksha, dark fortnight, 180° to 360° ahead of the Sun).',
  },
  {
    stepNumber: 2,
    title: 'Understand the 12-Degree Tithi Interval',
    description:
      'One complete synodic lunar cycle spans 360° of relative separation between the Moon and the Sun. Dividing 360° into 30 equal lunar days assigns exactly 12° of elongation to each Tithi.',
  },
  {
    stepNumber: 3,
    title: 'Find the Sun’s and Moon’s Ecliptic Longitudes',
    description:
      'Look up the geocentric ecliptic longitudes of the Sun and Moon at your desired UTC/local time from a Vedic ephemeris (Lahiri Chitrapaksha sidereal or apparent tropical—note that the Ayanamsha cancels identically when subtracting Sun longitude from Moon longitude).',
  },
  {
    stepNumber: 4,
    title: 'Calculate the Angular Separation (Elongation)',
    description:
      'Compute Elongation = (Moon longitude − Sun longitude + 360) % 360. Adding 360° before taking the modulo ensures the angle always stays cleanly inside [0°, 360°), even when the Moon has crossed the 0° Aries / 360° Pisces boundary ahead of the Sun.',
  },
  {
    stepNumber: 5,
    title: 'Divide the Angular Separation into 12-Degree Intervals',
    description:
      'Compute Tithi Index = floor(Elongation / 12), which yields an integer from 0 to 29. Because the Moon’s orbital speed varies with its elliptical orbit, each 12° span can last anywhere from roughly 19 hours to nearly 27 hours.',
  },
  {
    stepNumber: 6,
    title: 'Determine the Tithi Number and Paksha',
    description:
      'If Tithi Index is 0 to 14, it belongs to Shukla Paksha (number = Index + 1, where 15 is Purnima). If Tithi Index is 15 to 29, it belongs to Krishna Paksha (number = Index − 14, where 15 is Amavasya).',
  },
] as const;

export const THIRTY_TITHIS_TABLE: readonly ThirtyTithiRow[] = [
  { number: 1, shuklaName: 'Shukla Pratipada', krishnaName: 'Krishna Pratipada', shuklaArc: '0° – 12°', krishnaArc: '180° – 192°', note: 'First lunar day of each fortnight (Nanda)' },
  { number: 2, shuklaName: 'Shukla Dwitiya', krishnaName: 'Krishna Dwitiya', shuklaArc: '12° – 24°', krishnaArc: '192° – 204°', note: 'Second lunar day (Bhadra)' },
  { number: 3, shuklaName: 'Shukla Tritiya', krishnaName: 'Krishna Tritiya', shuklaArc: '24° – 36°', krishnaArc: '204° – 216°', note: 'Third lunar day (Jaya)' },
  { number: 4, shuklaName: 'Shukla Chaturthi', krishnaName: 'Krishna Chaturthi', shuklaArc: '36° – 48°', krishnaArc: '216° – 228°', note: 'Vinayaka / Sankashti Chaturthi (Rikta)' },
  { number: 5, shuklaName: 'Shukla Panchami', krishnaName: 'Krishna Panchami', shuklaArc: '48° – 60°', krishnaArc: '228° – 240°', note: 'Fifth lunar day (Purna)' },
  { number: 6, shuklaName: 'Shukla Shashthi', krishnaName: 'Krishna Shashthi', shuklaArc: '60° – 72°', krishnaArc: '240° – 252°', note: 'Sixth lunar day (Nanda)' },
  { number: 7, shuklaName: 'Shukla Saptami', krishnaName: 'Krishna Saptami', shuklaArc: '72° – 84°', krishnaArc: '252° – 264°', note: 'Seventh lunar day (Bhadra)' },
  { number: 8, shuklaName: 'Shukla Ashtami', krishnaName: 'Krishna Ashtami', shuklaArc: '84° – 96°', krishnaArc: '264° – 276°', note: 'Eighth lunar day (Jaya)' },
  { number: 9, shuklaName: 'Shukla Navami', krishnaName: 'Krishna Navami', shuklaArc: '96° – 108°', krishnaArc: '276° – 288°', note: 'Ninth lunar day (Rikta)' },
  { number: 10, shuklaName: 'Shukla Dashami', krishnaName: 'Krishna Dashami', shuklaArc: '108° – 120°', krishnaArc: '288° – 300°', note: 'Tenth lunar day (Purna)' },
  { number: 11, shuklaName: 'Shukla Ekadashi', krishnaName: 'Krishna Ekadashi', shuklaArc: '120° – 132°', krishnaArc: '300° – 312°', note: 'Traditional Ekadashi Vrat (Nanda)' },
  { number: 12, shuklaName: 'Shukla Dwadashi', krishnaName: 'Krishna Dwadashi', shuklaArc: '132° – 144°', krishnaArc: '312° – 324°', note: 'Twelfth lunar day; Ekadashi Parana (Bhadra)' },
  { number: 13, shuklaName: 'Shukla Trayodashi', krishnaName: 'Krishna Trayodashi', shuklaArc: '144° – 156°', krishnaArc: '324° – 336°', note: 'Pradosh Vrat lunar day (Jaya)' },
  { number: 14, shuklaName: 'Shukla Chaturdashi', krishnaName: 'Krishna Chaturdashi', shuklaArc: '156° – 168°', krishnaArc: '336° – 348°', note: 'Masik Shivaratri in Krishna Paksha (Rikta)' },
  { number: 15, shuklaName: 'Shukla Purnima', krishnaName: 'Krishna Amavasya', shuklaArc: '168° – 180°', krishnaArc: '348° – 360°', note: 'Full Moon (Purnima) & New Moon (Amavasya)' },
] as const;

/**
 * Only links to verified existing routes in ASTRO MILAAN so zero broken links are ever emitted.
 */
export const EXISTING_RELATED_TITHI_LINKS: readonly RelatedTithiGuideLink[] = [
  {
    label: 'Hora (Planetary Hours)',
    href: '/astrology/services/hora',
    slug: 'hora',
    description: '24 hourly planetary rulers (Surya, Chandra, Mangal, Budha, Guru, Shukra, Shani) from sunrise.',
  },
  {
    label: 'Today Panchang',
    href: '/astrology/services/today-panchang',
    slug: 'today-panchang',
    description: 'Full 5-limb Panchang with Tithi, Nakshatra, Yoga, Karana, and Muhurat.',
  },
  {
    label: 'Tomorrow Panchang',
    href: '/astrology/services/tomorrow-panchang',
    slug: 'tomorrow-panchang',
    description: 'Preview tomorrow’s Tithi transitions, Sunrise, and auspicious periods.',
  },
  {
    label: 'Karana (Half-Tithi)',
    href: '/astrology/services/karana',
    slug: 'karana',
    description: 'Each Tithi splits into two 6-degree Karanas across 7 Chara and 4 Sthira divisions.',
  },
  {
    label: 'Shubh Muhurat',
    href: '/astrology/services/shubh-muhurat',
    slug: 'shubh-muhurat',
    description: 'Explore auspicious Muhurat windows combining Tithi, Nakshatra, and Vaar.',
  },
  {
    label: 'Moon Phase Calculator',
    href: '/astrology/services/moon-phase-calculator',
    slug: 'moon-phase-calculator',
    description: 'Calculate natal Tithi, Paksha, and Sun-Moon angular phase for any birth date.',
  },
  {
    label: 'Choghadiya Timings',
    href: '/astrology/services/choghadiya',
    slug: 'choghadiya',
    description: 'Day and night Amrit, Shubh, Labh, and Chal time slots for your city.',
  },
  {
    label: 'Rahu Kaal Today',
    href: '/astrology/services/rahu-kaal',
    slug: 'rahu-kaal',
    description: 'Live daily Rahu Kaal and Ashubha Muhurat timings for your location.',
  },
] as const;

export const TODAY_TITHI_FAQS: readonly TithiFaqItem[] = [
  {
    question: 'What is Today Tithi in the Hindu calendar?',
    answer:
      'A Tithi is a Vedic lunar day defined by each 12-degree increment in the angular distance between the Moon and the Sun. Because the lunar cycle spans 360 degrees, there are 30 Tithis in a lunar month—15 in Shukla Paksha (waxing Moon) and 15 in Krishna Paksha (waning Moon).',
  },
  {
    question: 'What is the difference between Current Moment Tithi and Sunrise (Udaya) Tithi?',
    answer:
      'Current Moment Tithi shows the exact lunar day active right now at the present clock time in your chosen city. Sunrise (Udaya) Tithi is the Tithi prevailing at local sunrise on that date; traditional Hindu calendars commonly name a civil date after its Udaya Tithi even if a transition occurs later during the day.',
  },
  {
    question: 'Why do Tithi start and end timings vary between cities?',
    answer:
      'The astronomical instant when the Moon reaches a 12-degree separation from the Sun occurs simultaneously worldwide in UTC, so its local clock time shifts according to each city’s timezone and daylight saving rules. Additionally, because Sunrise occurs earlier in eastern cities (like Guwahati or Kolkata) than in western cities (like Mumbai or Ahmedabad), the Udaya Tithi at sunrise can occasionally differ between locations on the same calendar date.',
  },
  {
    question: 'Why does a Tithi sometimes last shorter or longer than 24 hours?',
    answer:
      'The Moon travels around Earth in an elliptical orbit, moving faster near perigee and slower near apogee. Consequently, covering 12 degrees of angular separation from the Sun can take anywhere from roughly 19 hours to nearly 27 hours.',
  },
  {
    question: 'What are Shukla Paksha and Krishna Paksha?',
    answer:
      'Shukla Paksha is the bright waxing fortnight lasting 15 Tithis from just after Amavasya (0°) up to Purnima (180°). Krishna Paksha is the dark waning fortnight lasting 15 Tithis from just after Purnima (180°) back to Amavasya (360°/0°).',
  },
  {
    question: 'What are Kshaya Tithi and Vriddhi Tithi?',
    answer:
      'A Kshaya Tithi occurs when a shorter Tithi starts after one day’s sunrise and finishes before the next day’s sunrise, so it does not touch sunrise on either civil date. A Vriddhi Tithi occurs when a longer Tithi spans two consecutive sunrises, causing the same Udaya Tithi to appear on two back-to-back calendar days.',
  },
  {
    question: 'Why do Amanta and Purnimanta lunar month names sometimes differ?',
    answer:
      'Both systems share identical month names during Shukla Paksha. In Krishna Paksha, the Amanta calendar (widely followed in Maharashtra, Gujarat, Karnataka, Andhra Pradesh, and Tamil Nadu) ends the month on Amavasya, whereas the Purnimanta calendar (common in North India) begins the next month immediately after Purnima.',
  },
  {
    question: 'How does ASTRO MILAAN calculate Tithi timings automatically?',
    answer:
      'ASTRO MILAAN uses real-time geocentric Sun and Moon ecliptic ephemeris calculations (reusing the same Drik Ganita astronomical engine as Today Panchang) and solves exact 12-degree boundary crossings numerically to sub-second precision, then formats every transition in your selected city’s IANA timezone.',
  },
  {
    question: 'Can a Tithi change before sunrise or after midnight?',
    answer:
      'Yes. Because Tithi transitions follow orbital astronomy rather than civil midnight, a Tithi can begin or end at any hour—before sunrise, during the daytime, after sunset, or across midnight. The Tithi Transitions section on this page lists every Tithi active during your selected calendar date.',
  },
  {
    question: 'Does checking a past or future date show a live running Tithi?',
    answer:
      'No. When you select a past or future calendar date, the calculator clearly displays the Udaya (Sunrise) Tithi applicable to that date and all transitions touching that day, without falsely labelling a historical or future date as currently running.',
  },
] as const;
