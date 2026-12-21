/**
 * ASTRO MILAAN — Original Rahu Kaal Educational Content, Avoidance Guidance & 12 FAQs
 *
 * Shared cleanly by RahuKaalView / RahuKaalEducationSection UI and the centralized SEO Registry (FAQPage JSON-LD).
 */

export interface RahuKaalCalcStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface RahuKaalAvoidItem {
  title: string;
  category: string;
  guidance: string;
}

export interface RahuKaalFaqItem {
  question: string;
  answer: string;
}

export const RAHU_KAAL_CALCULATION_STEPS: readonly RahuKaalCalcStep[] = [
  {
    stepNumber: 1,
    title: 'Identify Exact Local Sunrise and Sunset Timings',
    description:
      'Compute the astronomical Sunrise and Sunset for your specific city, geographic coordinates (latitude and longitude), and IANA timezone on the chosen date.',
  },
  {
    stepNumber: 2,
    title: 'Calculate Total Daytime Duration',
    description:
      'Subtract local Sunrise from local Sunset to determine the exact daytime span (Dinamana) in hours, minutes, and seconds.',
  },
  {
    stepNumber: 3,
    title: 'Divide Daytime Duration into Eight Equal Parts',
    description:
      'Divide the total daytime span by 8. Because daylight length shifts daily with season and latitude, each segment is approximately 90 minutes only near the equinoxes and varies throughout the year.',
  },
  {
    stepNumber: 4,
    title: 'Identify the Weekday',
    description:
      'Determine the civil weekday (Sunday through Saturday) of the selected calendar date for daytime Muhurat mapping.',
  },
  {
    stepNumber: 5,
    title: 'Select the Weekday Rahu Kaal Slot',
    description:
      'Apply the traditional Vedic weekday mapping: Sunday = 8th, Monday = 2nd, Tuesday = 7th, Wednesday = 5th, Thursday = 6th, Friday = 4th, and Saturday = 3rd.',
  },
  {
    stepNumber: 6,
    title: 'Calculate Start and End Times from Sunrise',
    description:
      'Add (slot − 1) × segment duration to local Sunrise to get the exact start time, and add slot × segment duration to Sunrise to get the exact end time.',
  },
  {
    stepNumber: 7,
    title: 'Display Local Rahu Kaal Timing',
    description:
      'Format the resulting start and end timestamps in the selected city’s local timezone so they align with your local wall clock.',
  },
] as const;

export const RAHU_KAAL_AVOID_ITEMS: readonly RahuKaalAvoidItem[] = [
  {
    title: 'Starting a New Business Venture',
    category: 'Commerce & Enterprise',
    guidance:
      'Traditional Vedic Panchang practice recommends choosing a favourable Muhurat outside Rahu Kaal for inaugurating a shop, launching a company, or opening a new office.',
  },
  {
    title: 'Signing Important New Contracts',
    category: 'Agreements & Commitments',
    guidance:
      'When scheduling is flexible, many people prefer executing binding agreements or formal partnership deeds before or after the Rahu Kaal window.',
  },
  {
    title: 'Starting a Major Project',
    category: 'Professional Milestones',
    guidance:
      'Launching a landmark initiative or ceremonial kickoff is traditionally deferred to an auspicious slot, while ongoing project work continues normally.',
  },
  {
    title: 'Planning Marriage or Traditional Ceremonies',
    category: 'Sacred Samskaras',
    guidance:
      'Weddings, engagements, and Vedic rituals follow comprehensive Muhurat calculations that traditionally exclude Rahu Kaal and other Ashubha windows.',
  },
  {
    title: 'Graha Pravesh (Housewarming)',
    category: 'Home & Property',
    guidance:
      'Entering a new residence ceremonially or performing Vastu rituals is traditionally timed during auspicious Tithi, Nakshatra, and non-Rahu Kaal hours.',
  },
  {
    title: 'Beginning Long-Distance Journeys',
    category: 'Travel',
    guidance:
      'In classical travel Muhurat customs, departing on an optional long trip is often scheduled outside Rahu Kaal when convenient, while essential or booked transit proceeds normally.',
  },
  {
    title: 'Making Important New Financial Commitments',
    category: 'Financial Decisions',
    guidance:
      'Major voluntary financial pledges or formal property closings are traditionally scheduled during calmer Panchang windows when timelines permit.',
  },
  {
    title: 'Purchasing Expensive Items',
    category: 'High-Value Purchases',
    guidance:
      'Buying gold, vehicles, real estate, or ceremonial gifts is traditionally preferred during Shubh or Labh timings rather than Rahu Kaal.',
  },
  {
    title: 'Starting Other Major Auspicious Activities',
    category: 'New Beginnings',
    guidance:
      'Inaugurations, naming ceremonies (Naamkaran), and new educational enrolments are traditionally planned outside Rahu Kaal as a mindful cultural practice.',
  },
] as const;

export const RAHU_KAAL_FAQS: readonly RahuKaalFaqItem[] = [
  {
    question: 'What happens during Rahu Kaal?',
    answer:
      'Rahu Kaal is a traditional Vedic astrology daytime period associated with the shadow lunar node Rahu. In Hindu cultural practice it is considered less favourable for initiating major new ventures or ceremonies, though it is not a scientifically established danger period and ordinary daily routines continue normally.',
  },
  {
    question: 'How can I check Rahu Kaal today?',
    answer:
      'Select your city in the autocomplete field above (or choose any major Indian city below). ASTRO MILAAN automatically resolves your city’s coordinates and IANA timezone, computes exact local Sunrise and Sunset, and displays today’s Rahu Kaal start time, end time, live status, and countdown.',
  },
  {
    question: 'How is Rahu Kaal calculated?',
    answer:
      'Rahu Kaal is calculated by measuring the exact span from local Sunrise to local Sunset, dividing that daytime duration into 8 equal parts, and selecting the weekday-specific slot (Sunday 8th, Monday 2nd, Tuesday 7th, Wednesday 5th, Thursday 6th, Friday 4th, Saturday 3rd).',
  },
  {
    question: 'How long does Rahu Kaal last?',
    answer:
      'Because Rahu Kaal equals exactly one-eighth (1/8) of local daytime, it lasts about 90 minutes near the spring and autumn equinoxes (when daylight is ~12 hours). In summer it can exceed 100 minutes in northern cities, and in winter it can be shorter than 80 minutes.',
  },
  {
    question: 'Does Rahu Kaal change every day?',
    answer:
      'Yes. Both the weekday slot number (which shifts every day of the week) and the exact Sunrise and Sunset times change daily, causing Rahu Kaal’s start time, end time, and exact duration to update every single day.',
  },
  {
    question: 'Does Rahu Kaal depend on location?',
    answer:
      'Yes. Sunrise and Sunset occur at different times depending on latitude, longitude, and timezone. For example, Guwahati experiences sunrise much earlier than Mumbai even within the same IST timezone, so their Rahu Kaal timings differ significantly.',
  },
  {
    question: 'Can I perform daily activities during Rahu Kaal?',
    answer:
      'Yes. Traditional Panchang guidance applies only to optionally initiating major new auspicious ventures. Routine office work, studying, cooking, commuting, ongoing tasks, and necessary medical or emergency actions should always continue normally.',
  },
  {
    question: 'Should I avoid starting a new business during Rahu Kaal?',
    answer:
      'Followers of Vedic Muhurat tradition generally prefer inaugurating a new business or signing major launch documents outside Rahu Kaal when schedules are flexible. However, this is a traditional cultural preference rather than a guaranteed determinant of business outcomes.',
  },
  {
    question: 'What is the difference between Rahu Kaal and Yamaganda?',
    answer:
      'Both Rahu Kaal and Yamaganda are 1/8th divisions of daytime from Sunrise to Sunset, but they occupy different weekday slots and carry distinct traditional associations: Rahu Kaal maps to slots [8, 2, 7, 5, 6, 4, 3] (Sun–Sat), whereas Yamaganda maps to slots [5, 4, 3, 2, 1, 7, 6].',
  },
  {
    question: 'Is Rahu Kaal the same across all cities?',
    answer:
      'No. Because every city has unique geographic coordinates, local Sunrise, Sunset, and total daylight length differ by location. Relying on a single fixed clock table across cities can be inaccurate by 30 to 90 minutes or more.',
  },
  {
    question: 'Can Rahu Kaal cross noon?',
    answer:
      'Yes. On Wednesdays (5th of 8 segments, beginning right at local solar noon), Fridays (4th of 8 segments, ending right at local solar noon), and depending on local longitude relative to standard timezone meridians, Rahu Kaal frequently begins before 12:00 PM and ends after 12:00 PM.',
  },
  {
    question: 'Is Rahu Kaal calculated using sunrise or sunset?',
    answer:
      'Rahu Kaal uses BOTH local Sunrise and local Sunset. Sunrise anchors the start of the daytime span, Sunset defines its end, and the total Sunrise-to-Sunset interval is divided into 8 equal segments to compute the exact Rahu Kaal window.',
  },
] as const;
