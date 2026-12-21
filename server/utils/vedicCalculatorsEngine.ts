/**
 * ASTRO MILAAN — Server-Side Vedic Astronomy Calculators Engine
 * Reuses the existing canonical Free Kundli VSOP87/ELP-2000 + Lahiri Ayanamsa engine
 * (`src/utils/kundliEngine.ts`) and `astronomy-engine` for all astronomical Vedic calculators:
 *  - Atmakaraka & Darakaraka (Jaimini 7-planet & 8-planet Chara Karaka)
 *  - Rising Sign (Ascendant / Udaya Lagna)
 *  - Rashi Calculator (Sidereal Janma Rashi)
 *  - Dasha Calculator (Vimshottari Mahadasha, Antardasha & Pratyantardasha)
 *  - Nakshatra Calculator (27 Janma Nakshatras & Pada 1–4)
 *  - Mangal Dosha Calculator (Mars from Lagna, Moon & Venus + cancellation rules)
 *  - Shani Sade Sati Calculator (Real astronomical Saturn sidereal ingress dates!)
 *  - Kaal Sarp Dosh Calculator (Exact Rahu–Ketu hemisphere evaluation + 12 types)
 *  - Ishta Devata Calculator (Jaimini D1→D9 Karakamsa → 12th house deity mapping)
 *  - Transit Chart Calculator (Real natal vs Gochar transit longitudes & houses)
 */

import * as Astronomy from 'astronomy-engine';
import {
  BirthDetails,
  CanonicalKundliReport,
  DivisionalChartEntry,
  PlanetPosition,
  calculateKundli,
  calculateLahiriAyanamsha,
  computeAllPlanetsEphemeris,
  formatDegreeDM,
  getNakshatraInfo,
  getZodiacSign,
  normalize360,
  ZODIAC_SIGNS,
} from '../../src/utils/kundliEngine';
import { buildVedicPlanets, calculateDivisionalSignIndex, NAKSHATRA_DATA } from '../../src/utils/kundli/vedic';

function houseDistance(fromSign: number, toSign: number): number {
  return ((toSign - fromSign + 12) % 12) + 1;
}

// ---------------------------------------------------------------------------
// 2. ATMAKARAKA & DARAKARAKA CALCULATOR (Jaimini Chara Karakas)
// ---------------------------------------------------------------------------

const KARAKA_ROLES_7 = [
  { code: 'AK', name: 'Atmakaraka', role: 'Soul Significator — Core spiritual purpose, deepest life lessons, and inner calling' },
  { code: 'AmK', name: 'Amatyakaraka', role: 'Career & Counsel Significator — Vocation, leadership, and advisory strengths' },
  { code: 'BK', name: 'Bhratrikaraka', role: 'Mentor & Sibling Significator — Courage, guidance, teachers, and ethical allies' },
  { code: 'MK', name: 'Matrikaraka', role: 'Nurturing & Home Significator — Emotional peace, mother, and domestic foundation' },
  { code: 'PK', name: 'Putrakaraka', role: 'Creativity & Discernment Significator — Intelligence, progeny, and creative legacy' },
  { code: 'GK', name: 'Gnatikaraka', role: 'Growth & Resilience Significator — Overcoming obstacles, service, and transformation' },
  { code: 'DK', name: 'Darakaraka', role: 'Spouse & Partnership Significator — Qualities sought in committed partner & alliances' },
];

const KARAKA_ROLES_8 = [
  KARAKA_ROLES_7[0],
  KARAKA_ROLES_7[1],
  KARAKA_ROLES_7[2],
  KARAKA_ROLES_7[3],
  { code: 'PiK', name: 'Pitrikaraka', role: 'Lineage & Father Significator — Heritage, paternal grace, and dharmic duty' },
  KARAKA_ROLES_7[4],
  KARAKA_ROLES_7[5],
  KARAKA_ROLES_7[6],
];

const ATMAKARAKA_THEMES: Record<string, string> = {
  Sun: 'Developing humble, steady leadership without ego—learning authentic self-confidence and service.',
  Moon: 'Cultivating emotional compassion, nurturing presence, and deep empathetic balance.',
  Mars: 'Channeling courage, protective drive, and discipline toward constructive justice rather than anger.',
  Mercury: 'Refining truthfulness, clear communication, intellectual curiosity, and ethical speech.',
  Jupiter: 'Honoring wisdom, teachers, gratitude, ethical generosity, and philosophical grace.',
  Venus: 'Practicing refined devotion, creative harmony, loyalty, and balanced sensory appreciation.',
  Saturn: 'Embracing patience, humility, perseverance, and compassionate solidarity with those who struggle.',
  Rahu: 'Navigating worldly ambition with transparency, authenticity, and grounded discernment.',
};

const DARAKARAKA_THEMES: Record<string, string> = {
  Sun: 'A partner with dignified presence, warmth, self-respect, and strong personal convictions.',
  Moon: 'A caring, emotionally intuitive, family-centered partner who values heartfelt connection.',
  Mars: 'An energetic, protective, candid, and enterprising partner with lively determination.',
  Mercury: 'An articulate, witty, intellectually curious, and communicative partner.',
  Jupiter: 'A wise, principled, supportive, and optimistic partner who encourages mutual growth.',
  Venus: 'An affectionate, artistic, harmonious, and refined partner who treasures beauty and warmth.',
  Saturn: 'A loyal, mature, dependable, and patient partner who builds lasting long-term commitment.',
  Rahu: 'An unconventional, ambitious, or cross-cultural partner who broadens your worldview.',
};

export interface CharaKarakaRow {
  rank: number;
  karakaCode: string;
  karakaName: string;
  role: string;
  planet: string;
  hindiName: string;
  sign: string;
  degreeFormatted: string;
  effectiveDegree: number;
  house: number | null;
  dignity: string;
  note?: string;
}

export interface AtmakarakaDarakarakaReport {
  scheme: '7-planet' | '8-planet';
  atmakaraka: CharaKarakaRow;
  darakaraka: CharaKarakaRow;
  karakaTable: CharaKarakaRow[];
  atmakarakaInterpretation: string;
  darakarakaInterpretation: string;
  ayanamsha: string;
  birthSummary: { dob: string; tob: string; place: string; timezone: string };
}

export function computeAtmakarakaDarakaraka(
  details: BirthDetails,
  scheme: '7-planet' | '8-planet' = '7-planet'
): AtmakarakaDarakarakaReport {
  const report = calculateKundli(details);
  const includedNames =
    scheme === '8-planet'
      ? ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu']
      : ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

  const candidates = report.planetaryPositions
    .filter(p => includedNames.includes(p.name))
    .map(p => {
      const effectiveDegree = p.name === 'Rahu' ? Number((30 - p.rawDegree).toFixed(4)) : p.rawDegree;
      return {
        planet: p,
        effectiveDegree,
        note: p.name === 'Rahu' ? `Reversed Jaimini longitude (30° − ${p.rawDegree.toFixed(2)}°)` : undefined,
      };
    })
    .sort((a, b) => b.effectiveDegree - a.effectiveDegree);

  const roles = scheme === '8-planet' ? KARAKA_ROLES_8 : KARAKA_ROLES_7;
  const karakaTable: CharaKarakaRow[] = candidates.map((c, idx) => ({
    rank: idx + 1,
    karakaCode: roles[idx].code,
    karakaName: roles[idx].name,
    role: roles[idx].role,
    planet: c.planet.name,
    hindiName: c.planet.hindiName,
    sign: c.planet.sign,
    degreeFormatted: c.planet.degree,
    effectiveDegree: c.effectiveDegree,
    house: c.planet.house,
    dignity: c.planet.dignity,
    note: c.note,
  }));

  const atmakaraka = karakaTable[0];
  const darakaraka = karakaTable[karakaTable.length - 1];

  return {
    scheme,
    atmakaraka,
    darakaraka,
    karakaTable,
    atmakarakaInterpretation: ATMAKARAKA_THEMES[atmakaraka.planet] || ATMAKARAKA_THEMES.Sun,
    darakarakaInterpretation: DARAKARAKA_THEMES[darakaraka.planet] || DARAKARAKA_THEMES.Venus,
    ayanamsha: `Lahiri (${report.metadata.lahiriAyanamshaDeg.toFixed(4)}°)`,
    birthSummary: {
      dob: details.dob,
      tob: details.timeUnknown ? 'Unknown (Midday Ref)' : details.tob,
      place: details.place,
      timezone: report.timeInfo.ianaTimezone,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. RISING SIGN (ASCENDANT / UDAYA LAGNA) CALCULATOR
// ---------------------------------------------------------------------------

const LAGNA_TRAITS: Record<string, { persona: string; approach: string; strengths: string[] }> = {
  Aries: { persona: 'Direct, pioneering, and action-ready first impression.', approach: 'Leads with initiative, candid enthusiasm, and decisive momentum.', strengths: ['Courage', 'Quick initiative', 'Natural candor'] },
  Taurus: { persona: 'Calm, grounded, graceful, and reassuring presence.', approach: 'Builds steadily with patience, taste, and practical dependability.', strengths: ['Stability', 'Aesthetic eye', 'Endurance'] },
  Gemini: { persona: 'Curious, articulate, youthful, and mentally agile presence.', approach: 'Connects through conversation, learning, and adaptable problem-solving.', strengths: ['Communication', 'Versatility', 'Quick wit'] },
  Cancer: { persona: 'Warm, empathetic, observant, and protective presence.', approach: 'Navigates life through emotional intelligence, care, and strong intuition.', strengths: ['Empathy', 'Loyalty', 'Intuition'] },
  Leo: { persona: 'Radiant, dignified, creative, and magnanimous presence.', approach: 'Steps forward with self-assurance, loyalty, and expressive warmth.', strengths: ['Leadership', 'Generosity', 'Creative spark'] },
  Virgo: { persona: 'Poised, thoughtful, observant, and methodical presence.', approach: 'Refines environments through practical analysis, clarity, and service.', strengths: ['Precision', 'Discernment', 'Reliability'] },
  Libra: { persona: 'Balanced, diplomatic, charming, and fair-minded presence.', approach: 'Creates harmony through partnership, refined taste, and thoughtful dialogue.', strengths: ['Diplomacy', 'Harmony', 'Grace'] },
  Scorpio: { persona: 'Composed, magnetic, perceptive, and deeply resilient presence.', approach: 'Looks beneath surfaces with strategic focus and emotional courage.', strengths: ['Depth', 'Focus', 'Resilience'] },
  Sagittarius: { persona: 'Optimistic, open-hearted, philosophical, and spirited presence.', approach: 'Seeks meaning, exploration, wisdom, and generous honesty.', strengths: ['Vision', 'Optimism', 'Integrity'] },
  Capricorn: { persona: 'Dignified, structured, conscientious, and dependable presence.', approach: 'Achieves long-term goals through patient strategy and discipline.', strengths: ['Discipline', 'Pragmatism', 'Steadiness'] },
  Aquarius: { persona: 'Original, thoughtful, independent, and progressive presence.', approach: 'Values authenticity, community impact, and forward-thinking ideas.', strengths: ['Innovation', 'Objectivity', 'Humanitarian spirit'] },
  Pisces: { persona: 'Gentle, imaginative, compassionate, and serene presence.', approach: 'Moves through life with empathy, artistic sensitivity, and quiet wisdom.', strengths: ['Compassion', 'Imagination', 'Serenity'] },
};

export function computeRisingSign(details: BirthDetails) {
  if (details.timeUnknown || !details.tob || details.tob === 'Unknown') {
    throw new Error(
      'Exact birth time is required to calculate your Rising Sign (Ascendant / Lagna) accurately. Ascendant changes sign approximately every 2 hours and cannot be approximated from date of birth alone.'
    );
  }
  const report = calculateKundli(details);
  const ascIdx = report.ascendant.signIndex!;
  const signMeta = ZODIAC_SIGNS[ascIdx];
  const traits = LAGNA_TRAITS[signMeta.en];

  const houses = Array.from({ length: 12 }, (_, idx) => {
    const hSign = ZODIAC_SIGNS[(ascIdx + idx) % 12];
    const occupants = report.planetaryPositions
      .filter(p => p.house === idx + 1)
      .map(p => p.name);
    return {
      house: idx + 1,
      sign: hSign.en,
      hindiSign: hSign.hi,
      lord: hSign.lord,
      planets: occupants,
    };
  });

  return {
    ascendant: report.ascendant,
    element: signMeta.element,
    modality: signMeta.modality,
    traits,
    d1Chart: report.divisionalChartDetails.D1,
    houses,
    moonSign: report.moonSign,
    sunSign: report.sunSign,
    metadata: {
      ianaTimezone: report.timeInfo.ianaTimezone,
      utcOffsetHours: report.timeInfo.utcOffsetHours,
      lahiriAyanamshaDeg: report.metadata.lahiriAyanamshaDeg,
      lat: details.lat,
      lng: details.lng,
      place: details.place,
    },
  };
}

// ---------------------------------------------------------------------------
// 6. RASHI CALCULATOR (Sidereal Chandra Rashi / Moon Sign)
// ---------------------------------------------------------------------------

export function computeRashiCalculator(details: BirthDetails) {
  const report = calculateKundli(details);
  const moon = report.planetaryPositions.find(p => p.name === 'Moon')!;
  const rashiMeta = ZODIAC_SIGNS[moon.signIndex];
  const nak = NAKSHATRA_DATA[moon.nakshatraIndex];

  return {
    rashi: moon.sign,
    hindiRashi: moon.hindiSign,
    rashiLord: moon.signLord,
    element: rashiMeta.element,
    modality: rashiMeta.modality,
    moonDegree: moon.degree,
    moonSiderealLongitude: moon.siderealLongitude,
    nakshatra: moon.nakshatra,
    nakshatraLord: moon.nakshatraLord,
    pada: moon.pada,
    birthSyllable: nak.syllables[moon.pada - 1],
    avakhada: report.avakhada,
    sunSign: report.sunSign,
    ascendant: report.ascendant.available ? report.ascendant.sign : null,
    unknownTimeNote: report.unknownTimeLimitations.isTimeUnknown
      ? report.unknownTimeLimitations.explanation
      : null,
    metadata: {
      ayanamsha: `Lahiri (${report.metadata.lahiriAyanamshaDeg.toFixed(4)}°)`,
      timezone: report.timeInfo.ianaTimezone,
      place: details.place,
    },
  };
}

// ---------------------------------------------------------------------------
// 7. DASHA CALCULATOR (Vimshottari Mahadasha, Antardasha & Pratyantardasha)
// ---------------------------------------------------------------------------

export function computeDashaCalculator(details: BirthDetails) {
  const report = calculateKundli(details);
  const moon = report.planetaryPositions.find(p => p.name === 'Moon')!;

  const activeMd = report.mahadashas.find(m => m.isCurrent) ?? report.mahadashas[0];
  const activeAd = activeMd?.antardashas.find(a => a.isCurrent) ?? activeMd?.antardashas[0];
  const activePd = activeAd?.pratyantars.find(p => p.isCurrent) ?? activeAd?.pratyantars[0];

  return {
    moonSign: moon.sign,
    moonNakshatra: moon.nakshatra,
    moonPada: moon.pada,
    moonDegree: moon.degree,
    dashaBalanceAtBirth: report.dasha.dashaBalanceAtBirth,
    currentMahadasha: activeMd
      ? { planet: activeMd.planet, startDate: activeMd.startDate, endDate: activeMd.endDate, durationYears: activeMd.durationYears }
      : null,
    currentAntardasha: activeAd
      ? {
          planet: activeAd.planet,
          startDate: activeAd.startDate,
          endDate: activeAd.endDate,
          durationMonths: Math.round((activeAd.durationDays / 30.4375) * 10) / 10,
        }
      : null,
    currentPratyantardasha: activePd
      ? { planet: activePd.planet, startDate: activePd.startDate, endDate: activePd.endDate, durationDays: activePd.durationDays }
      : null,
    mahadashas: report.mahadashas,
    unknownTimeNote: report.unknownTimeLimitations.isTimeUnknown
      ? report.unknownTimeLimitations.explanation
      : null,
    metadata: {
      ayanamsha: `Lahiri (${report.metadata.lahiriAyanamshaDeg.toFixed(4)}°)`,
      timezone: report.timeInfo.ianaTimezone,
      referenceDate: report.metadata.transitDateUsed,
    },
  };
}

// ---------------------------------------------------------------------------
// 8. NAKSHATRA CALCULATOR (27 Lunar Mansions & Pada 1–4)
// ---------------------------------------------------------------------------

const NAKSHATRA_DEITIES: Record<string, { deity: string; symbol: string; summary: string }> = {
  Ashwini: { deity: 'Ashwini Kumaras', symbol: 'Horse’s Head', summary: 'Swift initiative, healing instinct, vitality, and pioneering enthusiasm.' },
  Bharani: { deity: 'Yama', symbol: 'Yoni / Vessel', summary: 'Creative endurance, moral courage, transformation, and deep commitment.' },
  Krittika: { deity: 'Agni', symbol: 'Flame / Razor', summary: 'Purifying clarity, sharp discernment, protective warmth, and determination.' },
  Rohini: { deity: 'Brahma (Prajapati)', symbol: 'Chariot', summary: 'Artistic grace, fertile creativity, warmth, and steady material flourishing.' },
  Mrigashira: { deity: 'Soma', symbol: 'Deer’s Head', summary: 'Gentle curiosity, quest for knowledge, adaptability, and refined sensitivity.' },
  Ardra: { deity: 'Rudra', symbol: 'Teardrop / Diamond', summary: 'Intellectual depth, emotional renewal, analytical rigor, and resilience.' },
  Punarvasu: { deity: 'Aditi', symbol: 'Quiver of Arrows', summary: 'Renewal, generosity, philosophical optimism, and welcoming home energy.' },
  Pushya: { deity: 'Brihaspati', symbol: 'Lotus / Udder', summary: 'Nurturing wisdom, dependability, ethical counsel, and spiritual steadiness.' },
  Ashlesha: { deity: 'Nagas (Sarpa)', symbol: 'Coiled Serpent', summary: 'Penetrating psychological insight, strategic intelligence, and protective intuition.' },
  Magha: { deity: 'Pitris', symbol: 'Royal Throne', summary: 'Dignity, ancestral reverence, natural leadership, and noble generosity.' },
  'Purva Phalguni': { deity: 'Bhaga', symbol: 'Hammock / Couch', summary: 'Warm sociability, creative joy, artistic appreciation, and affectionate spirit.' },
  'Uttara Phalguni': { deity: 'Aryaman', symbol: 'Bedstead', summary: 'Dependable loyalty, helpful leadership, contract honor, and steady kindness.' },
  Hasta: { deity: 'Savitar', symbol: 'Open Hand', summary: 'Skillful craftsmanship, resourcefulness, wit, and practical mastery.' },
  Chitra: { deity: 'Tvastar (Vishwakarma)', symbol: 'Bright Jewel', summary: 'Architectural vision, aesthetic brilliance, charisma, and creative precision.' },
  Swati: { deity: 'Vayu', symbol: 'Young Shoot in Wind', summary: 'Independent spirit, diplomatic grace, commercial skill, and adaptability.' },
  Vishakha: { deity: 'Indra & Agni', symbol: 'Triumphal Arch', summary: 'Focused ambition, perseverance, eloquence, and goal-oriented drive.' },
  Anuradha: { deity: 'Mitra', symbol: 'Lotus Flower', summary: 'Devoted friendship, organizational talent, balance, and quiet resilience.' },
  Jyeshtha: { deity: 'Indra', symbol: 'Protective Talisman', summary: 'Protective responsibility, sharp discernment, and mature leadership.' },
  Moola: { deity: 'Nirriti', symbol: 'Tied Roots', summary: 'Root-level inquiry, philosophical courage, candor, and transformative insight.' },
  'Purva Ashadha': { deity: 'Apas', symbol: 'Winnowing Fan', summary: 'Invincible optimism, persuasive warmth, philosophical flair, and vigor.' },
  'Uttara Ashadha': { deity: 'Vishvedevas', symbol: 'Elephant Tusk', summary: 'Enduring integrity, patient triumph, ethical leadership, and universal respect.' },
  Shravana: { deity: 'Vishnu', symbol: 'Three Footprints / Ear', summary: 'Deep listening, scholarly absorption, connection, and thoughtful counsel.' },
  Dhanishta: { deity: 'Ashta Vasus', symbol: 'Drum (Mridanga)', summary: 'Rhythmic timing, enterprise, musical sensibility, and collaborative ambition.' },
  Shatabhisha: { deity: 'Varuna', symbol: 'Empty Circle (100 Stars)', summary: 'Independent vision, healing inquiry, scientific originality, and candor.' },
  'Purva Bhadrapada': { deity: 'Aja Ekapada', symbol: 'Sword / Front Legs of Cot', summary: 'Visionary intensity, philosophical depth, idealism, and fearless insight.' },
  'Uttara Bhadrapada': { deity: 'Ahir Budhnya', symbol: 'Twins / Back Legs of Cot', summary: 'Calm endurance, deep compassion, meditative wisdom, and steady discipline.' },
  Revati: { deity: 'Pushan', symbol: 'Drum / Pair of Fish', summary: 'Nurturing guidance, safe journeys, empathy, and gentle creative imagination.' },
};

export function computeNakshatraCalculator(details: BirthDetails) {
  const report = calculateKundli(details);
  const moon = report.planetaryPositions.find(p => p.name === 'Moon')!;
  const nakMeta = NAKSHATRA_DATA[moon.nakshatraIndex];
  const deityInfo = NAKSHATRA_DEITIES[nakMeta.name] ?? {
    deity: 'Vedic Presiding Deity',
    symbol: 'Lunar Star',
    summary: 'Classical Janma Nakshatra calculated from exact sidereal Moon longitude.',
  };

  return {
    nakshatra: nakMeta.name,
    nakshatraNumber: nakMeta.index + 1,
    pada: moon.pada,
    lord: nakMeta.lord,
    deity: deityInfo.deity,
    symbol: deityInfo.symbol,
    summary: deityInfo.summary,
    rashi: moon.sign,
    hindiRashi: moon.hindiSign,
    rashiLord: moon.signLord,
    moonDegree: moon.degree,
    moonSiderealLongitude: moon.siderealLongitude,
    gana: nakMeta.gana,
    yoni: nakMeta.yoni,
    nadi: nakMeta.nadi,
    yunja: nakMeta.yunja,
    syllables: nakMeta.syllables,
    birthSyllable: nakMeta.syllables[moon.pada - 1],
    unknownTimeNote: report.unknownTimeLimitations.isTimeUnknown
      ? report.unknownTimeLimitations.explanation
      : null,
    metadata: {
      ayanamsha: `Lahiri (${report.metadata.lahiriAyanamshaDeg.toFixed(4)}°)`,
      timezone: report.timeInfo.ianaTimezone,
    },
  };
}

// ---------------------------------------------------------------------------
// 9. MANGAL DOSHA CALCULATOR (Lagna, Moon & Venus + Cancellation Rules)
// ---------------------------------------------------------------------------

export function computeMangalDosha(details: BirthDetails) {
  const report = calculateKundli(details);
  const mars = report.planetaryPositions.find(p => p.name === 'Mars')!;
  const moon = report.planetaryPositions.find(p => p.name === 'Moon')!;
  const venus = report.planetaryPositions.find(p => p.name === 'Venus')!;
  const jupiter = report.planetaryPositions.find(p => p.name === 'Jupiter')!;

  const northHouses = [1, 4, 7, 8, 12];
  const southHouses = [1, 2, 4, 7, 8, 12];

  const marsFromLagna = mars.house;
  const marsFromMoon = houseDistance(moon.signIndex, mars.signIndex);
  const marsFromVenus = houseDistance(venus.signIndex, mars.signIndex);

  const inLagnaNorth = marsFromLagna !== null && northHouses.includes(marsFromLagna);
  const inLagnaSecond = marsFromLagna === 2;
  const inMoonNorth = northHouses.includes(marsFromMoon);
  const inVenusNorth = northHouses.includes(marsFromVenus);

  const cancellations: string[] = [];
  if (['Own Sign', 'Exalted', 'Moolatrikona'].includes(mars.dignity)) {
    cancellations.push(`Mars is ${mars.dignity} in ${mars.sign}, a classical BPHS cancellation / mitigation rule.`);
  }
  if (marsFromLagna !== null) {
    if (
      (marsFromLagna === 1 && mars.sign === 'Aries') ||
      (marsFromLagna === 4 && mars.sign === 'Scorpio') ||
      (marsFromLagna === 7 && (mars.sign === 'Capricorn' || mars.sign === 'Cancer')) ||
      (marsFromLagna === 8 && mars.sign === 'Cancer') ||
      (marsFromLagna === 12 && mars.sign === 'Sagittarius')
    ) {
      cancellations.push(`Classical sign-house exception: Mars in ${mars.sign} in House ${marsFromLagna}.`);
    }
  }
  const jupToMars = houseDistance(jupiter.signIndex, mars.signIndex);
  if ([1, 5, 7, 9].includes(jupToMars)) {
    cancellations.push(`Benefic Jupiter (${jupiter.sign}) conjuncts or casts a full drishti (aspect) onto Mars.`);
  }
  if (marsFromLagna === 2 && (mars.sign === 'Gemini' || mars.sign === 'Virgo')) {
    cancellations.push(`South Indian 2nd-house Manglik exception applies for Mars in ${mars.sign}.`);
  }

  let status: 'Inconclusive' | 'Not Present' | 'Conditional / Mitigated' | 'Present';
  let summary: string;

  if (report.unknownTimeLimitations.isTimeUnknown || marsFromLagna === null) {
    status = 'Inconclusive';
    summary =
      'Birth time is unknown, so primary Lagna house placement cannot be verified. Mangal Dosha is never declared conclusively from an incomplete chart—only Moon and Venus reference positions are shown below.';
  } else if (!inLagnaNorth && !inLagnaSecond) {
    status = 'Not Present';
    summary = `Mars is placed in House ${marsFromLagna} (${mars.sign}) from Lagna, outside the traditional Manglik houses (1, 2, 4, 7, 8, 12).`;
  } else if (inLagnaSecond && !inLagnaNorth) {
    status = 'Conditional / Mitigated';
    summary = `Mars is in House 2 (${mars.sign}) from Lagna—considered non-Manglik in the standard North Indian 5-house convention (1, 4, 7, 8, 12) and mild/conditional in the South Indian 6-house convention.`;
  } else if (cancellations.length > 0) {
    status = 'Conditional / Mitigated';
    summary = `Mars occupies House ${marsFromLagna} (${mars.sign}) from Lagna, forming a Kuja indicator, but ${cancellations.length} classical mitigation/cancellation rule(s) apply.`;
  } else {
    status = 'Present';
    summary = `Mars occupies House ${marsFromLagna} (${mars.sign}) from Lagna without automatic sign or Jupiter-aspect cancellation. In constructive Jyotish matchmaking, both partners’ charts are reviewed together rather than viewing this as a barrier.`;
  }

  return {
    status,
    summary,
    marsPosition: {
      sign: mars.sign,
      hindiSign: mars.hindiSign,
      degree: mars.degree,
      dignity: mars.dignity,
      nakshatra: mars.nakshatra,
      isRetrograde: mars.isRetrograde,
    },
    chartChecks: {
      fromLagna: {
        house: marsFromLagna,
        northIndianTrigger: inLagnaNorth,
        southIndianTrigger: marsFromLagna !== null && southHouses.includes(marsFromLagna),
      },
      fromMoon: {
        house: marsFromMoon,
        moonSign: moon.sign,
        trigger: inMoonNorth,
      },
      fromVenus: {
        house: marsFromVenus,
        venusSign: venus.sign,
        trigger: inVenusNorth,
      },
    },
    cancellations,
    d1Chart: report.divisionalChartDetails.D1,
    metadata: {
      convention: 'Evaluated across Lagna, Moon & Venus (North Indian 1/4/7/8/12 primary + South Indian 2nd-house noted)',
      ayanamsha: `Lahiri (${report.metadata.lahiriAyanamshaDeg.toFixed(4)}°)`,
    },
  };
}

// ---------------------------------------------------------------------------
// 10. SHANI SADE SATI CALCULATOR (Real Astronomical Sidereal Saturn Transits!)
// ---------------------------------------------------------------------------

function getSiderealSaturnInfo(utcDate: Date): { lon: number; signIndex: number; sign: string; degree: string; isRetrograde: boolean } {
  const astroTime = Astronomy.MakeTime(utcDate);
  const ayan = calculateLahiriAyanamsha(astroTime);
  const vec = Astronomy.GeoVector(Astronomy.Body.Saturn, astroTime, true);
  const ecl = Astronomy.Ecliptic(vec);
  const lon = normalize360(ecl.elon - ayan);

  // Retrograde check via 1-day delta
  const nextTime = Astronomy.MakeTime(new Date(utcDate.getTime() + 86400000));
  const nextVec = Astronomy.GeoVector(Astronomy.Body.Saturn, nextTime, true);
  const nextLon = normalize360(Astronomy.Ecliptic(nextVec).elon - ayan);
  let delta = nextLon - lon;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;

  const signIdx = Math.floor(lon / 30) % 12;
  return {
    lon,
    signIndex: signIdx,
    sign: ZODIAC_SIGNS[signIdx].en,
    degree: formatDegreeDM(lon),
    isRetrograde: delta < 0,
  };
}

function binarySearchIngressDate(startMs: number, endMs: number, targetSignIndex: number): Date {
  let lo = startMs;
  let hi = endMs;
  while (hi - lo > 43200000) {
    // 12-hour precision
    const mid = Math.floor((lo + hi) / 2);
    const s = getSiderealSaturnInfo(new Date(mid)).signIndex;
    if (s === targetSignIndex) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return new Date(hi);
}

function binarySearchExitDate(startMs: number, endMs: number, leavingSignIndex: number): Date {
  let lo = startMs;
  let hi = endMs;
  while (hi - lo > 43200000) {
    const mid = Math.floor((lo + hi) / 2);
    const s = getSiderealSaturnInfo(new Date(mid)).signIndex;
    if (s === leavingSignIndex) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return new Date(hi);
}

export interface SadeSatiPhaseWindow {
  phase: 'Rising (1st Phase)' | 'Peak (2nd Phase)' | 'Setting (3rd Phase)';
  saturnSign: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface SadeSatiCycle {
  cycleNumber: number;
  startDate: string;
  endDate: string;
  status: 'Completed' | 'Currently Active' | 'Upcoming';
  phases: SadeSatiPhaseWindow[];
}

export interface SadeSatiReport {
  moonSign: string;
  moonSignIndex: number;
  hindiMoonSign: string;
  inputMode: 'birth' | 'moon-sign';
  currentSaturn: {
    sign: string;
    degree: string;
    isRetrograde: boolean;
    houseFromMoon: number;
    asOfDate: string;
  };
  isCurrentlyInSadeSati: boolean;
  isCurrentlyInDhaiya: boolean;
  currentStatusLabel: string;
  currentPhaseSummary: string;
  cycles: SadeSatiCycle[];
  methodologyNote: string;
}

export function computeShaniSadeSati(params: {
  mode: 'birth' | 'moon-sign';
  birthDetails?: BirthDetails;
  moonSignIndex?: number;
  birthYear?: number;
}): SadeSatiReport {
  let moonSignIndex: number;
  let scanStartYear: number;

  if (params.mode === 'birth') {
    if (!params.birthDetails) {
      throw new Error('Birth details are required when calculating Sade Sati by date of birth.');
    }
    const report = calculateKundli(params.birthDetails);
    const moon = report.planetaryPositions.find(p => p.name === 'Moon')!;
    moonSignIndex = moon.signIndex;
    scanStartYear = Number(params.birthDetails.dob.slice(0, 4));
  } else {
    if (
      typeof params.moonSignIndex !== 'number' ||
      params.moonSignIndex < 0 ||
      params.moonSignIndex > 11
    ) {
      throw new Error('Please select a valid Moon Sign (Rashi) from Aries to Pisces.');
    }
    moonSignIndex = Math.floor(params.moonSignIndex);
    const currentYr = new Date().getUTCFullYear();
    scanStartYear = params.birthYear && params.birthYear >= 1920 && params.birthYear <= currentYr
      ? params.birthYear
      : currentYr - 30;
  }

  const now = new Date();
  const nowIso = now.toISOString().slice(0, 10);
  const currentSaturn = getSiderealSaturnInfo(now);
  const houseFromMoon = houseDistance(moonSignIndex, currentSaturn.signIndex);

  const risingSign = (moonSignIndex + 11) % 12; // 12th from Moon
  const peakSign = moonSignIndex;               // 1st (Moon sign)
  const settingSign = (moonSignIndex + 1) % 12; // 2nd from Moon
  const sadeSigns = new Set([risingSign, peakSign, settingSign]);

  // Scan Saturn's real sidereal sign every 15 days across a 95-year span from scanStartYear
  const startMs = Date.UTC(Math.max(1920, scanStartYear - 2), 0, 1);
  const endMs = Date.UTC(Math.min(2100, Math.max(scanStartYear + 90, now.getUTCFullYear() + 35)), 11, 31);
  const stepMs = 15 * 86400000;

  interface SignInterval {
    signIndex: number;
    start: Date;
    end: Date;
  }
  const rawIntervals: SignInterval[] = [];
  let prevSign = getSiderealSaturnInfo(new Date(startMs)).signIndex;
  let intervalStart = new Date(startMs);

  for (let t = startMs + stepMs; t <= endMs; t += stepMs) {
    const curSign = getSiderealSaturnInfo(new Date(t)).signIndex;
    if (curSign !== prevSign) {
      const changeDate = binarySearchExitDate(t - stepMs, t, prevSign);
      if (sadeSigns.has(prevSign)) {
        rawIntervals.push({ signIndex: prevSign, start: intervalStart, end: changeDate });
      }
      intervalStart = binarySearchIngressDate(t - stepMs, t, curSign);
      prevSign = curSign;
    }
  }
  if (sadeSigns.has(prevSign)) {
    rawIntervals.push({ signIndex: prevSign, start: intervalStart, end: new Date(endMs) });
  }

  // Group contiguous Sade Sati intervals (within 400 days to absorb brief retrograde dips across cusp) into distinct 7.5-year cycles
  const grouped: SignInterval[][] = [];
  for (const iv of rawIntervals) {
    const lastGroup = grouped[grouped.length - 1];
    if (lastGroup && iv.start.getTime() - lastGroup[lastGroup.length - 1].end.getTime() < 400 * 86400000) {
      lastGroup.push(iv);
    } else {
      grouped.push([iv]);
    }
  }

  const fmtDate = (d: Date) => d.toISOString().slice(0, 10);

  const cycles: SadeSatiCycle[] = grouped
    .filter(g => g.length > 0)
    .map((group, idx) => {
      const cycleStart = group[0].start;
      const cycleEnd = group[group.length - 1].end;
      const isActive = now.getTime() >= cycleStart.getTime() && now.getTime() <= cycleEnd.getTime();
      const status: SadeSatiCycle['status'] = isActive
        ? 'Currently Active'
        : cycleEnd.getTime() < now.getTime()
        ? 'Completed'
        : 'Upcoming';

      const buildPhase = (signIdx: number, label: SadeSatiPhaseWindow['phase']): SadeSatiPhaseWindow | null => {
        const matches = group.filter(iv => iv.signIndex === signIdx);
        if (matches.length === 0) return null;
        const pStart = matches[0].start;
        const pEnd = matches[matches.length - 1].end;
        return {
          phase: label,
          saturnSign: ZODIAC_SIGNS[signIdx].en,
          startDate: fmtDate(pStart),
          endDate: fmtDate(pEnd),
          isCurrent: now.getTime() >= pStart.getTime() && now.getTime() <= pEnd.getTime() && currentSaturn.signIndex === signIdx,
        };
      };

      const phases = [
        buildPhase(risingSign, 'Rising (1st Phase)'),
        buildPhase(peakSign, 'Peak (2nd Phase)'),
        buildPhase(settingSign, 'Setting (3rd Phase)'),
      ].filter((p): p is SadeSatiPhaseWindow => p !== null);

      return {
        cycleNumber: idx + 1,
        startDate: fmtDate(cycleStart),
        endDate: fmtDate(cycleEnd),
        status,
        phases,
      };
    });

  const isCurrentlyInSadeSati = houseFromMoon === 12 || houseFromMoon === 1 || houseFromMoon === 2;
  const isCurrentlyInDhaiya = houseFromMoon === 4 || houseFromMoon === 8;

  let currentStatusLabel = 'Sade Sati Not Active';
  let currentPhaseSummary = `Transit Saturn is currently in ${currentSaturn.sign} (${houseFromMoon}th sign from your ${ZODIAC_SIGNS[moonSignIndex].en} Moon), outside the 12th/1st/2nd Sade Sati corridor.`;

  if (houseFromMoon === 12) {
    currentStatusLabel = 'Active — 1st Phase (Rising / Udaya)';
    currentPhaseSummary = `Saturn is transiting ${currentSaturn.sign}, the 12th sign from your natal Moon (${ZODIAC_SIGNS[moonSignIndex].en}). Traditionally encourages financial prudence, calm planning, and steady discipline.`;
  } else if (houseFromMoon === 1) {
    currentStatusLabel = 'Active — 2nd Phase (Peak / Shikhar)';
    currentPhaseSummary = `Saturn is transiting directly over your natal Moon sign (${ZODIAC_SIGNS[moonSignIndex].en}). Traditionally a maturing phase emphasizing patience, emotional steadiness, and authentic self-reliance.`;
  } else if (houseFromMoon === 2) {
    currentStatusLabel = 'Active — 3rd Phase (Setting / Asta)';
    currentPhaseSummary = `Saturn is transiting ${currentSaturn.sign}, the 2nd sign from your natal Moon (${ZODIAC_SIGNS[moonSignIndex].en}). Traditionally consolidates hard-won lessons around family responsibility and long-term resources.`;
  } else if (isCurrentlyInDhaiya) {
    currentStatusLabel = `Shani Dhaiya Active (${houseFromMoon}th from Moon)`;
    currentPhaseSummary = `Full 7.5-year Sade Sati is NOT active, but Saturn is transiting the ${houseFromMoon}th sign from your Moon (${currentSaturn.sign}), known as Kantaka/Ashtama Shani Dhaiya (~2.5 years).`;
  }

  return {
    moonSign: ZODIAC_SIGNS[moonSignIndex].en,
    moonSignIndex,
    hindiMoonSign: ZODIAC_SIGNS[moonSignIndex].hi,
    inputMode: params.mode,
    currentSaturn: {
      sign: currentSaturn.sign,
      degree: currentSaturn.degree,
      isRetrograde: currentSaturn.isRetrograde,
      houseFromMoon,
      asOfDate: nowIso,
    },
    isCurrentlyInSadeSati,
    isCurrentlyInDhaiya,
    currentStatusLabel,
    currentPhaseSummary,
    cycles,
    methodologyNote:
      'All Saturn transit dates are computed directly from VSOP87 sidereal Saturn longitudes using Lahiri Ayanamsa (accounting for retrograde cusps)—never approximated or hardcoded.',
  };
}

// ---------------------------------------------------------------------------
// 16. KAAL SARP DOSH CALCULATOR
// ---------------------------------------------------------------------------

const KAAL_SARP_TYPES: Record<number, { name: string; axis: string; focus: string }> = {
  1: { name: 'Anant Kaal Sarp', axis: 'House 1 (Rahu) – House 7 (Ketu)', focus: 'Self-identity and partnership balance' },
  2: { name: 'Kulik Kaal Sarp', axis: 'House 2 (Rahu) – House 8 (Ketu)', focus: 'Family speech, values, and shared finances' },
  3: { name: 'Vasuki Kaal Sarp', axis: 'House 3 (Rahu) – House 9 (Ketu)', focus: 'Courage, communication, and guiding philosophy' },
  4: { name: 'Shankhpal Kaal Sarp', axis: 'House 4 (Rahu) – House 10 (Ketu)', focus: 'Home harmony and public career goals' },
  5: { name: 'Padma Kaal Sarp', axis: 'House 5 (Rahu) – House 11 (Ketu)', focus: 'Creativity, education, and community aspirations' },
  6: { name: 'Mahapadma Kaal Sarp', axis: 'House 6 (Rahu) – House 12 (Ketu)', focus: 'Daily service, wellbeing, and contemplative rest' },
  7: { name: 'Takshak Kaal Sarp', axis: 'House 7 (Rahu) – House 1 (Ketu)', focus: 'Marriage, alliances, and personal independence' },
  8: { name: 'Karkotak Kaal Sarp', axis: 'House 8 (Rahu) – House 2 (Ketu)', focus: 'Research, resilience, and steady resource planning' },
  9: { name: 'Shankhchud Kaal Sarp', axis: 'House 9 (Rahu) – House 3 (Ketu)', focus: 'Higher learning, ethics, and personal initiative' },
  10: { name: 'Ghatak Kaal Sarp', axis: 'House 10 (Rahu) – House 4 (Ketu)', focus: 'Professional purpose and domestic grounding' },
  11: { name: 'Vishdhar Kaal Sarp', axis: 'House 11 (Rahu) – House 5 (Ketu)', focus: 'Ambition, networks, and creative discernment' },
  12: { name: 'Sheshnag Kaal Sarp', axis: 'House 12 (Rahu) – House 6 (Ketu)', focus: 'Spiritual reflection and practical daily discipline' },
};

export function computeKaalSarpDosh(details: BirthDetails) {
  const report = calculateKundli(details);
  const rahu = report.planetaryPositions.find(p => p.name === 'Rahu')!;
  const ketu = report.planetaryPositions.find(p => p.name === 'Ketu')!;
  const classical7 = report.planetaryPositions.filter(p => !['Rahu', 'Ketu'].includes(p.name));

  const rahuLon = rahu.siderealLongitude;
  const ketuLon = ketu.siderealLongitude;

  const arcRahuToKetu: PlanetPosition[] = [];
  const arcKetuToRahu: PlanetPosition[] = [];
  const planetBreakdown = classical7.map(p => {
    const offsetFromRahu = normalize360(p.siderealLongitude - rahuLon);
    const arc = offsetFromRahu > 0 && offsetFromRahu < 180 ? 'Rahu → Ketu' : 'Ketu → Rahu';
    if (arc === 'Rahu → Ketu') arcRahuToKetu.push(p);
    else arcKetuToRahu.push(p);

    const distRahu = Math.min(offsetFromRahu, 360 - offsetFromRahu);
    const offsetFromKetu = normalize360(p.siderealLongitude - ketuLon);
    const distKetu = Math.min(offsetFromKetu, 360 - offsetFromKetu);
    return {
      name: p.name,
      sign: p.sign,
      degree: p.degree,
      siderealLongitude: p.siderealLongitude,
      house: p.house,
      arc,
      nearAxis: distRahu <= 5 || distKetu <= 5,
    };
  });

  const allOnOneSide = arcRahuToKetu.length === 7 || arcKetuToRahu.length === 7;
  const anyNearAxis = planetBreakdown.some(p => p.nearAxis);

  const status: 'Not Present' | 'Borderline / Partial' | 'Present' = !allOnOneSide
    ? 'Not Present'
    : anyNearAxis
    ? 'Borderline / Partial'
    : 'Present';

  const typeInfo =
    allOnOneSide && rahu.house ? KAAL_SARP_TYPES[rahu.house] : null;

  return {
    status,
    present: allOnOneSide,
    typeName: typeInfo ? typeInfo.name : allOnOneSide ? 'Hemispheric Nodal Pattern (House requires exact birth time)' : 'None',
    typeFocus: typeInfo ? typeInfo.focus : null,
    axisDirection: allOnOneSide
      ? arcRahuToKetu.length === 7
        ? 'All 7 classical planets lie in the Rahu → Ketu arc (Udit / Ascending axis)'
        : 'All 7 classical planets lie in the Ketu → Rahu arc (Anudit / Descending axis)'
      : `Planets span both sides of the nodal axis (${arcRahuToKetu.length} in Rahu→Ketu, ${arcKetuToRahu.length} in Ketu→Rahu).`,
    rahu: { sign: rahu.sign, degree: rahu.degree, house: rahu.house, siderealLongitude: rahuLon },
    ketu: { sign: ketu.sign, degree: ketu.degree, house: ketu.house, siderealLongitude: ketuLon },
    planetBreakdown,
    d1Chart: report.divisionalChartDetails.D1,
    balancedGuidance:
      allOnOneSide
        ? 'All 7 classical planets fall on one hemisphere of the Rahu–Ketu axis. Remember that Kaal Sarp is a modern interpretive yoga (not a universal BPHS curse); many accomplished leaders and scholars carry unilateral nodal charts.'
        : 'Kaal Sarp Dosh is NOT present in your birth chart because classical planets occupy both sides of the Rahu–Ketu axis.',
  };
}

// ---------------------------------------------------------------------------
// 17. ISHTA DEVATA CALCULATOR (Jaimini D1 → D9 Karakamsa → 12th House)
// ---------------------------------------------------------------------------

const ISHTA_DEITY_MAP: Record<
  string,
  {
    deity: string;
    altForms: string;
    mantra: string;
    spiritualQuality: string;
    practiceNote: string;
  }
> = {
  Sun: {
    deity: 'Lord Shiva / Sri Rama',
    altForms: 'Surya Narayana, Agni',
    mantra: 'Om Namah Shivaya / Om Sri Ramaya Namah',
    spiritualQuality: 'Dharma, truthful radiance, steady integrity, and fearless service.',
    practiceNote: 'Morning Surya Namaskar, quiet truthfulness, and selfless leadership.',
  },
  Moon: {
    deity: 'Goddess Parvati (Gauri) / Sri Krishna',
    altForms: 'Devi Lalita, Maa Annapurna',
    mantra: 'Om Namo Bhagavate Vasudevaya / Om Aim Hreem Kleem',
    spiritualQuality: 'Compassion, emotional nourishment, devotion, and gentle serenity.',
    practiceNote: 'Evening prayer, kindness toward family, and mindful emotional stillness.',
  },
  Mars: {
    deity: 'Lord Hanuman / Lord Kartikeya (Skanda)',
    altForms: 'Sri Narasimha',
    mantra: 'Om Hanumate Namah / Om Saravanabhavaya Namah',
    spiritualQuality: 'Fearless protection, disciplined willpower, and energetic devotion.',
    practiceNote: 'Regular physical discipline, Hanuman Chalisa reflection, and standing up for fairness.',
  },
  Mercury: {
    deity: 'Lord Vishnu (Sri Narayana)',
    altForms: 'Sri Krishna, Maha Vishnu',
    mantra: 'Om Namo Narayanaya',
    spiritualQuality: 'Clear discernment, sacred study, eloquent peace, and harmonious balance.',
    practiceNote: 'Contemplative reading, Vishnu Sahasranama listening, and thoughtful speech.',
  },
  Jupiter: {
    deity: 'Lord Vishnu (Vamana / Dakshinamurthy)',
    altForms: 'Sri Dattatreya, Brihaspati',
    mantra: 'Om Gurave Namah / Om Namo Narayanaya',
    spiritualQuality: 'Wisdom, reverence for teachers, gratitude, and expansive generosity.',
    practiceNote: 'Mentoring others, gratitude journaling, and respectful study of timeless wisdom.',
  },
  Venus: {
    deity: 'Goddess Mahalakshmi',
    altForms: 'Maa Radha, Goddess Saraswati (artistic grace)',
    mantra: 'Om Shreem Mahalakshmiyei Namah',
    spiritualQuality: 'Grace, harmony, artistic beauty, gratitude, and loving devotion.',
    practiceNote: 'Keeping a clean peaceful space, artistic devotion, and generous hospitality.',
  },
  Saturn: {
    deity: 'Lord Narayana (Kurma Avatar) / Lord Shiva',
    altForms: 'Lord Hanuman (in traditional Shani grace), Sri Brahma',
    mantra: 'Om Namah Shivaya / Om Namo Narayanaya',
    spiritualQuality: 'Humility, patient service, detachment, and compassionate perseverance.',
    practiceNote: 'Quiet charitable service to elders or workers, patience, and ethical consistency.',
  },
  Rahu: {
    deity: 'Goddess Durga (Maa Chandi)',
    altForms: 'Varaha Avatar',
    mantra: 'Om Dum Durgayei Namah',
    spiritualQuality: 'Courage through uncertainty, dispelling illusion, and fearless protection.',
    practiceNote: 'Grounding meditation, honest self-inquiry, and Durga Stuti reflection.',
  },
  Ketu: {
    deity: 'Lord Ganesha (Sri Ganapati)',
    altForms: 'Matsya Avatar',
    mantra: 'Om Gam Ganapataye Namah',
    spiritualQuality: 'Quiet wisdom, removing inner obstacles, and effortless spiritual clarity.',
    practiceNote: 'Begin new undertakings with gratitude, meditation, and simplicity.',
  },
};

export function computeIshtaDevata(details: BirthDetails) {
  const report = calculateKundli(details);

  // Step 1: Identify 7-planet Jaimini Atmakaraka (highest degree in sign among Sun..Saturn)
  const classical7 = report.planetaryPositions.filter(p => !['Rahu', 'Ketu'].includes(p.name));
  const atmakaraka = [...classical7].sort((a, b) => b.rawDegree - a.rawDegree)[0];

  // Step 2: Locate Atmakaraka's Navamsa (D9) Sign = Karakamsa
  const karakamsaSignIdx = calculateDivisionalSignIndex(atmakaraka.siderealLongitude, 9);
  const karakamsaSign = ZODIAC_SIGNS[karakamsaSignIdx];

  // Step 3: 12th house sign from Karakamsa in D9
  const twelfthSignIdx = (karakamsaSignIdx + 11) % 12;
  const twelfthSign = ZODIAC_SIGNS[twelfthSignIdx];

  // Step 4: Check planets occupying the 12th from Karakamsa in D9 (all 9 planets)
  const d9Chart = report.divisionalChartDetails.D9;
  const occupantsIn12th = report.planetaryPositions.filter(
    p => calculateDivisionalSignIndex(p.siderealLongitude, 9) === twelfthSignIdx
  );

  let guidingPlanet: string;
  let selectionRule: string;

  if (occupantsIn12th.length === 1) {
    guidingPlanet = occupantsIn12th[0].name;
    selectionRule = `${guidingPlanet} occupies the 12th sign from Karakamsa (${twelfthSign.en}) in the D9 Navamsa chart.`;
  } else if (occupantsIn12th.length > 1) {
    // Classical Jaimini convention: among multiple occupants in 12th from Karakamsa, highest degree (strongest significator) leads
    const strongest = [...occupantsIn12th].sort((a, b) => b.rawDegree - a.rawDegree)[0];
    guidingPlanet = strongest.name;
    selectionRule = `Multiple planets (${occupantsIn12th.map(p => p.name).join(', ')}) occupy the 12th from Karakamsa (${twelfthSign.en}) in D9; ${guidingPlanet} leads by highest longitude degree (${strongest.degree}).`;
  } else {
    guidingPlanet = twelfthSign.lord;
    selectionRule = `The 12th sign from Karakamsa (${twelfthSign.en}) is unoccupied in D9, so its sign lord (${guidingPlanet}) signifies the Ishta Devata per Jaimini Sutras.`;
  }

  const deityProfile = ISHTA_DEITY_MAP[guidingPlanet] ?? ISHTA_DEITY_MAP.Jupiter;

  return {
    atmakaraka: {
      planet: atmakaraka.name,
      sign: atmakaraka.sign,
      degree: atmakaraka.degree,
    },
    karakamsa: {
      sign: karakamsaSign.en,
      hindiSign: karakamsaSign.hi,
      lord: karakamsaSign.lord,
    },
    twelfthFromKarakamsa: {
      sign: twelfthSign.en,
      hindiSign: twelfthSign.hi,
      lord: twelfthSign.lord,
      occupants: occupantsIn12th.map(p => p.name),
    },
    guidingPlanet,
    selectionRule,
    deityProfile,
    d9Chart,
    traditionNote:
      'Computed via classical Jaimini Sutras (Atmakaraka → D9 Karakamsa → 12th sign from Karakamsa). Different regional lineages also honor family deities (Kula Devata) and personal heartfelt devotion—use this as a serene contemplative guide.',
  };
}

// ---------------------------------------------------------------------------
// 19. TRANSIT CHART (GOCHAR) CALCULATOR
// ---------------------------------------------------------------------------

export interface GocharPlanetRow {
  planet: string;
  hindiName: string;
  natalSign: string;
  natalDegree: string;
  transitSign: string;
  transitDegree: string;
  transitRetrograde: boolean;
  transitDignity: string;
  houseFromNatalLagna: number | null;
  houseFromNatalMoon: number;
  gocharTone: 'Favorable' | 'Balanced / Active' | 'Reflective / Careful';
  gocharNote: string;
}

// Classical Vedic Gochar favorable houses from Natal Moon
const FAVORABLE_GOCHAR_FROM_MOON: Record<string, number[]> = {
  Sun: [3, 6, 10, 11],
  Moon: [1, 3, 6, 7, 10, 11],
  Mars: [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn: [3, 6, 11],
  Rahu: [3, 6, 11],
  Ketu: [3, 6, 11],
};

const CAREFUL_GOCHAR_FROM_MOON: Record<string, number[]> = {
  Saturn: [1, 2, 4, 8, 12],
  Mars: [1, 4, 8, 12],
  Rahu: [1, 8, 12],
  Ketu: [1, 8, 12],
  Jupiter: [3, 6, 8, 12],
  Sun: [1, 4, 8, 12],
};

export function computeTransitChart(
  details: BirthDetails,
  transitDateIso?: string
) {
  const effectiveTransitDate =
    transitDateIso && /^\d{4}-\d{2}-\d{2}$/.test(transitDateIso)
      ? transitDateIso
      : new Date().toISOString().slice(0, 10);

  const report = calculateKundli({ ...details, transitDate: effectiveTransitDate });
  const natalMoon = report.planetaryPositions.find(p => p.name === 'Moon')!;
  const ascIdx = report.ascendant.signIndex;

  // Recompute transit planets for effectiveTransitDate at 12:00 UTC
  const transitUtc = new Date(`${effectiveTransitDate}T12:00:00Z`);
  const transitAstro = Astronomy.MakeTime(transitUtc);
  const transitAyan = calculateLahiriAyanamsha(transitAstro);
  const rawTransit = computeAllPlanetsEphemeris(transitUtc);
  const transitPlanets = buildVedicPlanets(rawTransit, transitAyan, ascIdx);

  // Build Transit DivisionalChartEntry anchored to Natal Lagna (or Moon if timeUnknown)
  const anchorSignIdx = ascIdx !== null ? ascIdx : natalMoon.signIndex;
  const transitSignMap: Record<number, string[]> = {};
  const transitHouseMap: Record<number, string[]> = {};
  for (let i = 0; i < 12; i++) transitSignMap[i] = [];
  for (let h = 1; h <= 12; h++) transitHouseMap[h] = [];

  if (ascIdx !== null) {
    transitSignMap[ascIdx].push('Asc');
    transitHouseMap[1].push('Asc');
  }

  const transitPlanetSigns: Record<string, { sign: string; signIndex: number; house: number | null }> = {};
  for (const tp of transitPlanets) {
    const label = tp.isRetrograde && tp.name !== 'Rahu' && tp.name !== 'Ketu' ? `${tp.name.slice(0, 2)}(R)` : tp.name;
    transitSignMap[tp.signIndex].push(label);
    const h = ((tp.signIndex - anchorSignIdx + 12) % 12) + 1;
    transitHouseMap[h].push(label);
    transitPlanetSigns[tp.name] = { sign: tp.sign, signIndex: tp.signIndex, house: h };
  }

  const transitChart: DivisionalChartEntry & { centerLabel?: string } = {
    code: 'GOCHAR',
    name: `Transit Chart (${effectiveTransitDate})`,
    purpose: 'Sidereal Gochar planetary overlay on your natal Lagna/Moon frame',
    ascendantSignIndex: anchorSignIdx,
    ascendantSign: ZODIAC_SIGNS[anchorSignIdx].en,
    signMap: transitSignMap,
    houseMap: transitHouseMap,
    planetSigns: transitPlanetSigns,
    centerLabel: 'Gochar',
  };

  const rows: GocharPlanetRow[] = transitPlanets.map(tp => {
    const natalP = report.planetaryPositions.find(np => np.name === tp.name)!;
    const hFromLagna = ascIdx !== null ? houseDistance(ascIdx, tp.signIndex) : null;
    const hFromMoon = houseDistance(natalMoon.signIndex, tp.signIndex);
    const fav = FAVORABLE_GOCHAR_FROM_MOON[tp.name]?.includes(hFromMoon) ?? false;
    const careful = CAREFUL_GOCHAR_FROM_MOON[tp.name]?.includes(hFromMoon) ?? false;

    const gocharTone: GocharPlanetRow['gocharTone'] = fav
      ? 'Favorable'
      : careful
      ? 'Reflective / Careful'
      : 'Balanced / Active';

    const gocharNote = fav
      ? `${tp.name} transits the supportive ${hFromMoon}th house from your natal Moon (${natalMoon.sign}), encouraging constructive progress.`
      : careful
      ? `${tp.name} transits the ${hFromMoon}th house from your natal Moon (${natalMoon.sign})—favor patience, clear budgeting, and steady pacing.`
      : `${tp.name} activates the ${hFromMoon}th house from your natal Moon (${natalMoon.sign}) with balanced, effort-responsive themes.`;

    return {
      planet: tp.name,
      hindiName: tp.hindiName,
      natalSign: natalP.sign,
      natalDegree: natalP.degree,
      transitSign: tp.sign,
      transitDegree: tp.degree,
      transitRetrograde: tp.isRetrograde,
      transitDignity: tp.dignity,
      houseFromNatalLagna: hFromLagna,
      houseFromNatalMoon: hFromMoon,
      gocharTone,
      gocharNote,
    };
  });

  return {
    transitDate: effectiveTransitDate,
    natalAscendant: report.ascendant.available ? report.ascendant.sign : null,
    natalMoonSign: natalMoon.sign,
    natalChart: report.divisionalChartDetails.D1,
    transitChart,
    rows,
    metadata: {
      ayanamsha: `Lahiri (${transitAyan.toFixed(4)}°)`,
      timezone: report.timeInfo.ianaTimezone,
    },
  };
}
