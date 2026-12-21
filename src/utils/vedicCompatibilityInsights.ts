/**
 * ASTRO MILAAN — Hybrid Level 2: Personalized Vedic Compatibility Insights
 *
 * Strictly reuses ASTRO MILAAN's existing Free Kundli calculation infrastructure
 * (`POST /api/kundli/calculate` + canonical `calculateKundli` engine and
 * `/api/kundli/cities` autocomplete). Never builds a duplicate astronomical
 * engine, never persists guest PII to MongoDB, never blends Vedic insights into
 * the Sun Sign percentage, and never fabricates Ascendant, houses, or D9 when
 * birth time is unknown.
 */

import { BirthDetails, CanonicalKundliReport } from './kundli/types';
import { calculateKundli } from './kundliEngine';

export type RashiName =
  | 'Aries'
  | 'Taurus'
  | 'Gemini'
  | 'Cancer'
  | 'Leo'
  | 'Virgo'
  | 'Libra'
  | 'Scorpio'
  | 'Sagittarius'
  | 'Capricorn'
  | 'Aquarius'
  | 'Pisces';
import {
  PartnerBirthInput,
  PartnerValidationErrors,
  validatePartnerBirthInput,
  toBirthDetailsPayload,
  searchMatchingCities,
  MatchingCityOption,
} from '../services/kundliMatchingService';

export type { PartnerBirthInput, PartnerValidationErrors, MatchingCityOption };
export { searchMatchingCities };

export interface VedicPersonSnapshot {
  label: string;
  fullName: string;
  dob: string;
  tob: string;
  timeUnknown: boolean;
  placeLabel: string;
  timezoneId: string;
  moonSign: RashiName;
  moonSignLord: string;
  nakshatra: string;
  nakshatraPada: number;
  sunSignSidereal: RashiName;
  venusSign: RashiName;
  marsSign: RashiName;
  mercurySign: RashiName;
  jupiterSign: RashiName;
  // Time-sensitive fields (strictly null when birth time is unknown)
  ascendantSign: RashiName | null;
  ascendantLord: string | null;
  seventhHouseSign: RashiName | null;
  seventhHouseLord: string | null;
  d9AscendantSign: RashiName | null;
  d9MoonSign: RashiName | null;
  activeMahadasha: string;
  activeAntardasha: string | null;
  dashaApproximate: boolean;
  lunarBoundaryNote: string | null;
}

export interface PlanetaryPairHighlight {
  planet: 'Venus (Shukra)' | 'Mars (Mangal)' | 'Mercury (Budha)' | 'Jupiter (Brihaspati)';
  domain: string;
  person1Sign: RashiName;
  person2Sign: RashiName;
  elementalTone: 'Harmonious' | 'Complementary' | 'Dynamic';
  insight: string;
}

export interface VedicCompatibilityInsightsReport {
  generatedAt: string;
  ayanamsha: string;
  person1: VedicPersonSnapshot;
  person2: VedicPersonSnapshot;
  moonSignCompatibility: {
    moonAxisLabel: string;
    moonAxisTone: 'Supportive' | 'Balanced' | 'Requires Understanding';
    lordFriendshipLabel: string;
    emotionalSummary: string;
  };
  planetaryHighlights: PlanetaryPairHighlight[];
  chartBasedInsights: {
    available: boolean;
    summary: string;
    items: string[];
  };
  timeLimitations: string[];
  methodologyDisclaimer: string;
}

const RASHI_ORDER: RashiName[] = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

const RASHI_LORD: Record<RashiName, string> = {
  Aries: 'Mars',
  Taurus: 'Venus',
  Gemini: 'Mercury',
  Cancer: 'Moon',
  Leo: 'Sun',
  Virgo: 'Mercury',
  Libra: 'Venus',
  Scorpio: 'Mars',
  Sagittarius: 'Jupiter',
  Capricorn: 'Saturn',
  Aquarius: 'Saturn',
  Pisces: 'Jupiter',
};

const RASHI_ELEMENT: Record<RashiName, 'Fire' | 'Earth' | 'Air' | 'Water'> = {
  Aries: 'Fire',
  Leo: 'Fire',
  Sagittarius: 'Fire',
  Taurus: 'Earth',
  Virgo: 'Earth',
  Capricorn: 'Earth',
  Gemini: 'Air',
  Libra: 'Air',
  Aquarius: 'Air',
  Cancer: 'Water',
  Scorpio: 'Water',
  Pisces: 'Water',
};

const VEDIC_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

const VEDIC_ENEMIES: Record<string, string[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

export function createEmptyVedicBirthInput(): PartnerBirthInput {
  return {
    fullName: '',
    gender: 'other',
    dob: '',
    tob: '',
    timeUnknown: false,
    country: 'India',
    state: '',
    place: '',
    lat: '',
    lng: '',
    timezoneId: 'Asia/Kolkata',
  };
}

/**
 * Validates optional Vedic form input (fullName is optional per spec; DOB, place/coords,
 * timezone, and time unless timeUnknown are required when user opts in).
 */
export function validateOptionalVedicBirthInput(
  input: PartnerBirthInput
): PartnerValidationErrors {
  const normalized: PartnerBirthInput = {
    ...input,
    fullName: input.fullName.trim() || 'Partner',
  };
  const baseErrors = validatePartnerBirthInput(normalized);
  delete baseErrors.fullName;
  return baseErrors;
}

function getSignIndex(sign: RashiName): number {
  const idx = RASHI_ORDER.indexOf(sign);
  return idx >= 0 ? idx : 0;
}

function evaluateLordFriendship(l1: string, l2: string): string {
  if (l1 === l2) return `Same Moon Lord (${l1}) — Natural Mental Affinity`;
  const f1 = VEDIC_FRIENDS[l1]?.includes(l2) ? 1 : VEDIC_ENEMIES[l1]?.includes(l2) ? -1 : 0;
  const f2 = VEDIC_FRIENDS[l2]?.includes(l1) ? 1 : VEDIC_ENEMIES[l2]?.includes(l1) ? -1 : 0;
  const total = f1 + f2;
  if (total >= 2) return `Mutual Friends (${l1} & ${l2}) — Warm Emotional Understanding`;
  if (total === 1) return `Friendly-Neutral (${l1} & ${l2}) — Cooperative Outlook`;
  if (total === 0) return `Neutral (${l1} & ${l2}) — Balanced Perspective`;
  if (total === -1) return `Mixed Temperament (${l1} & ${l2}) — Benefits from Clear Dialogue`;
  return `Contrasting Lords (${l1} & ${l2}) — Requires Mindful Patience`;
}

function evaluateMoonAxis(s1: RashiName, s2: RashiName): {
  label: string;
  tone: 'Supportive' | 'Balanced' | 'Requires Understanding';
  note: string;
} {
  const i1 = getSignIndex(s1);
  const i2 = getSignIndex(s2);
  const h1To2 = ((i2 - i1 + 12) % 12) + 1;
  const h2To1 = ((i1 - i2 + 12) % 12) + 1;

  if (h1To2 === 1 && h2To1 === 1) {
    return {
      label: '1/1 Axis (Same Chandra Rashi)',
      tone: 'Supportive',
      note: 'Both sidereal Moons occupy the same sign, creating intuitive emotional recognition and similar comfort needs.',
    };
  }
  if (h1To2 === 7 && h2To1 === 7) {
    return {
      label: '1/7 Axis (Samsaptaka — Complementary Partnership)',
      tone: 'Supportive',
      note: 'Opposite sidereal Moon signs mirror classic partnership attraction, balancing emotional instincts cleanly.',
    };
  }
  const minH = Math.min(h1To2, h2To1);
  const maxH = Math.max(h1To2, h2To1);
  const pair = `${minH}/${maxH}`;

  if (pair === '5/9') {
    return {
      label: '5/9 Axis (Navapanchama — Trinal Harmony)',
      tone: 'Supportive',
      note: 'A classical trinal Moon relationship associated with warm mutual encouragement, shared values, and emotional ease.',
    };
  }
  if (pair === '3/11') {
    return {
      label: '3/11 Axis (Growth & Friendship)',
      tone: 'Supportive',
      note: 'Encourages friendly communication, shared effort, and constructive everyday emotional support.',
    };
  }
  if (pair === '4/10') {
    return {
      label: '4/10 Axis (Kendra — Practical Grounding)',
      tone: 'Balanced',
      note: 'Links emotional comfort with practical goals; thrives when work responsibilities and home tenderness stay balanced.',
    };
  }
  if (pair === '6/8') {
    return {
      label: '6/8 Axis (Shadashtaka — Adjustment Axis)',
      tone: 'Requires Understanding',
      note: 'Indicates contrasting emotional reflexes; classical Jyotish looks at Moon lord friendship, Venus/Jupiter support, and open communication.',
    };
  }
  return {
    label: '2/12 Axis (Dwidwadasha — Perspective Shift)',
    tone: 'Requires Understanding',
    note: 'Adjacent sidereal Moon signs operate on different emotional cadences, rewarding deliberate reassurance and shared boundaries.',
  };
}

function evaluateElementTone(
  s1: RashiName,
  s2: RashiName
): 'Harmonious' | 'Complementary' | 'Dynamic' {
  const e1 = RASHI_ELEMENT[s1];
  const e2 = RASHI_ELEMENT[s2];
  if (e1 === e2) return 'Harmonious';
  const sorted = [e1, e2].sort().join('_');
  if (sorted === 'Air_Fire' || sorted === 'Earth_Water') return 'Complementary';
  return 'Dynamic';
}

function normalizeRashiName(raw: string | null | undefined, fallback: RashiName = 'Aries'): RashiName {
  if (!raw) return fallback;
  const matched = RASHI_ORDER.find(r => r.toLowerCase() === raw.trim().toLowerCase());
  return matched ?? fallback;
}

function extractPlanetSign(
  report: CanonicalKundliReport,
  planetName: string,
  fallback: RashiName
): RashiName {
  const found = report.planetaryPositions?.find(
    p => p.name.toLowerCase() === planetName.toLowerCase()
  );
  return normalizeRashiName(found?.sign, fallback);
}

function mapKundliToSnapshot(
  report: CanonicalKundliReport,
  input: PartnerBirthInput,
  fallbackLabel: string
): VedicPersonSnapshot {
  const timeUnknown =
    input.timeUnknown === true ||
    report.birthDetails.timeUnknown === true ||
    report.unknownTimeLimitations?.isTimeUnknown === true;

  const moonPlanet = report.planetaryPositions?.find(p => p.name.toLowerCase() === 'moon');
  const moonSign = normalizeRashiName(report.moonSign || moonPlanet?.sign || report.avakhada?.rashi);
  const d9Details = report.divisionalChartDetails?.D9;

  // Compute Lagna, 7th house, and D9 strictly when birth time & ascendant are available
  let ascendantSign: RashiName | null = null;
  let ascendantLord: string | null = null;
  let seventhHouseSign: RashiName | null = null;
  let seventhHouseLord: string | null = null;
  let d9AscendantSign: RashiName | null = null;
  let d9MoonSign: RashiName | null = null;

  if (!timeUnknown && report.ascendant?.available && report.ascendant?.sign) {
    ascendantSign = normalizeRashiName(report.ascendant.sign);
    ascendantLord = report.ascendant.lord || RASHI_LORD[ascendantSign];
    const seventhIdx = (getSignIndex(ascendantSign) + 6) % 12;
    seventhHouseSign = RASHI_ORDER[seventhIdx];
    seventhHouseLord = RASHI_LORD[seventhHouseSign];

    if (d9Details?.ascendantSign) {
      d9AscendantSign = normalizeRashiName(d9Details.ascendantSign);
      const d9MoonEntry = d9Details.planetSigns?.Moon || d9Details.planetSigns?.moon;
      d9MoonSign = d9MoonEntry?.sign ? normalizeRashiName(d9MoonEntry.sign) : null;
    }
  }

  const currentMd =
    report.dasha?.currentMahadasha ||
    report.currentMahadasha ||
    report.dasha?.mahadashas?.find(m => m.isCurrent)?.planet ||
    report.dasha?.mahadashas?.[0]?.planet ||
    'Unavailable';

  const currentAd = timeUnknown
    ? null
    : report.dasha?.currentAntardasha ||
      report.currentAntardasha ||
      report.dasha?.mahadashas
        ?.find(m => m.isCurrent)
        ?.antardashas?.find(a => a.isCurrent)?.planet ||
      null;

  const placeParts = [input.place, input.state, input.country].filter(Boolean);
  const nakshatra = moonPlanet?.nakshatra || report.panchang?.nakshatra || 'Unavailable';
  const nakshatraPada = moonPlanet?.pada || report.panchang?.pada || 1;

  const lunarBoundaryNote = timeUnknown
    ? report.unknownTimeLimitations?.moonSignChangesDuringDay
      ? `Birth time is unknown; the Moon transitioned signs on this date (${report.unknownTimeLimitations.moonSignRange.join(' → ')}), so Moon sign and Nakshatra are estimated using a 12:00 local noon reference.`
      : 'Birth time is unknown; sidereal Moon sign and Nakshatra are computed using a 12:00 local noon reference and may shift if a lunar boundary occurred on this date.'
    : null;

  return {
    label: fallbackLabel,
    fullName: input.fullName.trim() || fallbackLabel,
    dob: input.dob,
    tob: timeUnknown ? 'Unknown' : input.tob,
    timeUnknown,
    placeLabel: placeParts.join(', ') || report.birthDetails.place,
    timezoneId: report.timeInfo?.ianaTimezone || report.birthDetails.timezoneId || input.timezoneId,
    moonSign,
    moonSignLord: RASHI_LORD[moonSign],
    nakshatra,
    nakshatraPada,
    sunSignSidereal: extractPlanetSign(report, 'Sun', moonSign),
    venusSign: extractPlanetSign(report, 'Venus', moonSign),
    marsSign: extractPlanetSign(report, 'Mars', moonSign),
    mercurySign: extractPlanetSign(report, 'Mercury', moonSign),
    jupiterSign: extractPlanetSign(report, 'Jupiter', moonSign),
    ascendantSign,
    ascendantLord,
    seventhHouseSign,
    seventhHouseLord,
    d9AscendantSign,
    d9MoonSign,
    activeMahadasha: currentMd,
    activeAntardasha: currentAd,
    dashaApproximate: timeUnknown,
    lunarBoundaryNote,
  };
}

/**
 * Pure report builder from two canonical Free Kundli reports (fully testable in unit tests).
 */
export function buildVedicCompatibilityInsights(
  report1: CanonicalKundliReport,
  input1: PartnerBirthInput,
  report2: CanonicalKundliReport,
  input2: PartnerBirthInput
): VedicCompatibilityInsightsReport {
  const p1 = mapKundliToSnapshot(report1, input1, 'Person 1');
  const p2 = mapKundliToSnapshot(report2, input2, 'Person 2');

  const moonAxis = evaluateMoonAxis(p1.moonSign, p2.moonSign);
  const lordFriendshipLabel = evaluateLordFriendship(p1.moonSignLord, p2.moonSignLord);

  const emotionalSummary = `${p1.fullName} has a sidereal ${p1.moonSign} Moon (ruled by ${p1.moonSignLord}, ${p1.nakshatra} Nakshatra) and ${p2.fullName} has a sidereal ${p2.moonSign} Moon (ruled by ${p2.moonSignLord}, ${p2.nakshatra} Nakshatra). ${moonAxis.note}`;

  const planetaryHighlights: PlanetaryPairHighlight[] = [
    {
      planet: 'Venus (Shukra)',
      domain: 'Affection, Romance & Harmony',
      person1Sign: p1.venusSign,
      person2Sign: p2.venusSign,
      elementalTone: evaluateElementTone(p1.venusSign, p2.venusSign),
      insight: `Sidereal Venus in ${p1.venusSign} (${RASHI_ELEMENT[p1.venusSign]}) and ${p2.venusSign} (${RASHI_ELEMENT[p2.venusSign]}) shows how both partners give and receive tenderness, beauty, and emotional warmth.`,
    },
    {
      planet: 'Mars (Mangal)',
      domain: 'Passion, Drive & Conflict Style',
      person1Sign: p1.marsSign,
      person2Sign: p2.marsSign,
      elementalTone: evaluateElementTone(p1.marsSign, p2.marsSign),
      insight: `Sidereal Mars in ${p1.marsSign} and ${p2.marsSign} reflects how energy, initiative, and disagreements are navigated together.`,
    },
    {
      planet: 'Mercury (Budha)',
      domain: 'Dialogue & Mutual Understanding',
      person1Sign: p1.mercurySign,
      person2Sign: p2.mercurySign,
      elementalTone: evaluateElementTone(p1.mercurySign, p2.mercurySign),
      insight: `Sidereal Mercury in ${p1.mercurySign} and ${p2.mercurySign} highlights everyday conversation patterns, listening pace, and shared decision-making.`,
    },
    {
      planet: 'Jupiter (Brihaspati)',
      domain: 'Shared Values, Growth & Wisdom',
      person1Sign: p1.jupiterSign,
      person2Sign: p2.jupiterSign,
      elementalTone: evaluateElementTone(p1.jupiterSign, p2.jupiterSign),
      insight: `Sidereal Jupiter in ${p1.jupiterSign} and ${p2.jupiterSign} illuminates long-term outlook, family ethics, and how both partners support each other’s growth.`,
    },
  ];

  const chartItems: string[] = [];
  if (!p1.timeUnknown && p1.ascendantSign) {
    chartItems.push(
      `${p1.fullName}: Sidereal Ascendant (Lagna) ${p1.ascendantSign} (Lord: ${p1.ascendantLord}), 7th House in ${p1.seventhHouseSign} (7th Lord: ${p1.seventhHouseLord})${
        p1.d9AscendantSign ? `, D9 Navamsa Lagna ${p1.d9AscendantSign}` : ''
      }${p1.d9MoonSign ? ` / D9 Moon ${p1.d9MoonSign}` : ''}, Active Dasha: ${p1.activeMahadasha} MD${
        p1.activeAntardasha ? ` / ${p1.activeAntardasha} AD` : ''
      }.`
    );
  }
  if (!p2.timeUnknown && p2.ascendantSign) {
    chartItems.push(
      `${p2.fullName}: Sidereal Ascendant (Lagna) ${p2.ascendantSign} (Lord: ${p2.ascendantLord}), 7th House in ${p2.seventhHouseSign} (7th Lord: ${p2.seventhHouseLord})${
        p2.d9AscendantSign ? `, D9 Navamsa Lagna ${p2.d9AscendantSign}` : ''
      }${p2.d9MoonSign ? ` / D9 Moon ${p2.d9MoonSign}` : ''}, Active Dasha: ${p2.activeMahadasha} MD${
        p2.activeAntardasha ? ` / ${p2.activeAntardasha} AD` : ''
      }.`
    );
  }

  const timeLimitations: string[] = [];
  if (p1.timeUnknown) {
    timeLimitations.push(
      `${p1.fullName} (Birth Time Unknown): Ascendant (Lagna), 12 house cusps, 7th House, D9 Navamsa chart, and exact Antardasha are withheld because accurate birth time is required. Sidereal Moon sign (${p1.moonSign}), Nakshatra (${p1.nakshatra}), and planetary sign placements are computed from a local noon date reference.`
    );
  }
  if (p2.timeUnknown) {
    timeLimitations.push(
      `${p2.fullName} (Birth Time Unknown): Ascendant (Lagna), 12 house cusps, 7th House, D9 Navamsa chart, and exact Antardasha are withheld because accurate birth time is required. Sidereal Moon sign (${p2.moonSign}), Nakshatra (${p2.nakshatra}), and planetary sign placements are computed from a local noon date reference.`
    );
  }

  const bothUnknown = p1.timeUnknown && p2.timeUnknown;
  const chartSummary = bothUnknown
    ? 'Both profiles have unknown birth times, so Lagna, 7th house, and D9 Navamsa chart comparisons are intentionally withheld. Valid Moon sign and planetary sign insights remain available above.'
    : p1.timeUnknown || p2.timeUnknown
    ? 'Time-sensitive Lagna, 7th house, D9 Navamsa, and Dasha details are shown only for the partner with a confirmed birth time; unavailable fields are withheld for the unknown-time profile.'
    : 'Both birth times are confirmed, enabling full Lahiri sidereal Ascendant (Lagna), 7th house partnership axis, D9 Navamsa, and active Vimshottari Dasha comparison.';

  return {
    generatedAt: new Date().toISOString(),
    ayanamsha: 'Lahiri Chitrapaksha (Sidereal Vedic Ephemeris)',
    person1: p1,
    person2: p2,
    moonSignCompatibility: {
      moonAxisLabel: moonAxis.label,
      moonAxisTone: moonAxis.tone,
      lordFriendshipLabel,
      emotionalSummary,
    },
    planetaryHighlights,
    chartBasedInsights: {
      available: chartItems.length > 0,
      summary: chartSummary,
      items: chartItems,
    },
    timeLimitations,
    methodologyDisclaimer:
      'These Vedic insights are calculated separately via ASTRO MILAAN’s Free Kundli sidereal engine (Lahiri Ayanamsha) and are NOT merged into the Sun Sign compatibility percentage, nor are they a substitute for full 36-Guna Ashtakoota Kundli Matching.',
  };
}

async function fetchSingleKundliReport(input: PartnerBirthInput): Promise<CanonicalKundliReport> {
  const payload: BirthDetails = toBirthDetailsPayload(
    {
      ...input,
      fullName: input.fullName.trim() || 'Guest',
    },
    'en'
  );

  try {
    const res = await fetch('/api/kundli/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.report) return data.report as CanonicalKundliReport;
      if (data?.moonSign && data?.planetaryPositions) return data as CanonicalKundliReport;
    } else {
      const errData = await res.json().catch(() => null);
      if (res.status >= 400 && res.status < 500 && errData?.error) {
        throw new Error(errData.error);
      }
    }
  } catch (err) {
    // Re-throw explicit validation errors from server
    if (err instanceof Error && !err.message.includes('fetch') && !err.message.includes('Network')) {
      throw err;
    }
  }

  // Deterministic local fallback using the exact same Free Kundli engine
  return calculateKundli(payload);
}

/**
 * Computes optional Level 2 Personalized Vedic Insights by calling the existing
 * Free Kundli engine independently for both people. Zero database writes.
 */
export async function computePersonalizedVedicInsights(
  person1Input: PartnerBirthInput,
  person2Input: PartnerBirthInput
): Promise<VedicCompatibilityInsightsReport> {
  const [report1, report2] = await Promise.all([
    fetchSingleKundliReport(person1Input),
    fetchSingleKundliReport(person2Input),
  ]);

  return buildVedicCompatibilityInsights(report1, person1Input, report2, person2Input);
}
