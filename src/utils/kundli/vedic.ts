/**
 * ASTRO MILAAN - Genuine Vedic Astrology Module (Lahiri / Chitrapaksha)
 * Implements: Signs, Nakshatras, Panchang, Avakhada Chakra, Planetary Dignities,
 * Combustion, Whole Sign Houses, and all 16 Parashari Shodashvarga Divisional Charts (D1–D60).
 */
import { normalize360, normalize180, formatDegreeDM, RawPlanetEphemeris } from './ephemeris';
import {
  AvakhadaDetails,
  DivisionalChartEntry,
  PanchangDetails,
  PlanetPosition,
} from './types';

export const ZODIAC_SIGNS = [
  { index: 0, en: 'Aries', hi: 'मेष', lord: 'Mars', element: 'Agni (Fire)', modality: 'Movable' },
  { index: 1, en: 'Taurus', hi: 'वृषभ', lord: 'Venus', element: 'Prithvi (Earth)', modality: 'Fixed' },
  { index: 2, en: 'Gemini', hi: 'मिथुन', lord: 'Mercury', element: 'Vayu (Air)', modality: 'Dual' },
  { index: 3, en: 'Cancer', hi: 'कर्क', lord: 'Moon', element: 'Jala (Water)', modality: 'Movable' },
  { index: 4, en: 'Leo', hi: 'सिंह', lord: 'Sun', element: 'Agni (Fire)', modality: 'Fixed' },
  { index: 5, en: 'Virgo', hi: 'कन्या', lord: 'Mercury', element: 'Prithvi (Earth)', modality: 'Dual' },
  { index: 6, en: 'Libra', hi: 'तुला', lord: 'Venus', element: 'Vayu (Air)', modality: 'Movable' },
  { index: 7, en: 'Scorpio', hi: 'वृश्चिक', lord: 'Mars', element: 'Jala (Water)', modality: 'Fixed' },
  { index: 8, en: 'Sagittarius', hi: 'धनु', lord: 'Jupiter', element: 'Agni (Fire)', modality: 'Dual' },
  { index: 9, en: 'Capricorn', hi: 'मकर', lord: 'Saturn', element: 'Prithvi (Earth)', modality: 'Movable' },
  { index: 10, en: 'Aquarius', hi: 'कुंभ', lord: 'Saturn', element: 'Vayu (Air)', modality: 'Fixed' },
  { index: 11, en: 'Pisces', hi: 'मीन', lord: 'Jupiter', element: 'Jala (Water)', modality: 'Dual' },
] as const;

export const PLANET_HINDI: Record<string, string> = {
  Sun: 'सूर्य',
  Moon: 'चंद्र',
  Mars: 'मंगल',
  Mercury: 'बुध',
  Jupiter: 'गुरु',
  Venus: 'शुक्र',
  Saturn: 'शनि',
  Rahu: 'राहु',
  Ketu: 'केतु',
};

export interface NakshatraMeta {
  index: number;
  name: string;
  lord: string;
  yoni: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  nadi: 'Adi (Vata)' | 'Madhya (Pitta)' | 'Antya (Kapha)';
  yunja: 'Purva' | 'Madhya' | 'Antya';
  syllables: [string, string, string, string];
}

export const NAKSHATRA_DATA: NakshatraMeta[] = [
  { index: 0, name: 'Ashwini', lord: 'Ketu', yoni: 'Ashwa (Horse)', gana: 'Deva', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Chu', 'Che', 'Cho', 'La'] },
  { index: 1, name: 'Bharani', lord: 'Venus', yoni: 'Gaja (Elephant)', gana: 'Manushya', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Li', 'Lu', 'Le', 'Lo'] },
  { index: 2, name: 'Krittika', lord: 'Sun', yoni: 'Mesha (Sheep)', gana: 'Rakshasa', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['A', 'I', 'U', 'E'] },
  { index: 3, name: 'Rohini', lord: 'Moon', yoni: 'Sarpa (Serpent)', gana: 'Manushya', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['O', 'Va', 'Vi', 'Vu'] },
  { index: 4, name: 'Mrigashira', lord: 'Mars', yoni: 'Sarpa (Serpent)', gana: 'Deva', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Ve', 'Vo', 'Ka', 'Ki'] },
  { index: 5, name: 'Ardra', lord: 'Rahu', yoni: 'Shwan (Dog)', gana: 'Manushya', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Ku', 'Gha', 'Ng', 'Chha'] },
  { index: 6, name: 'Punarvasu', lord: 'Jupiter', yoni: 'Marjara (Cat)', gana: 'Deva', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Ke', 'Ko', 'Ha', 'Hi'] },
  { index: 7, name: 'Pushya', lord: 'Saturn', yoni: 'Mesha (Sheep)', gana: 'Deva', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Hu', 'He', 'Ho', 'Da'] },
  { index: 8, name: 'Ashlesha', lord: 'Mercury', yoni: 'Marjara (Cat)', gana: 'Rakshasa', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['Di', 'Du', 'De', 'Do'] },
  { index: 9, name: 'Magha', lord: 'Ketu', yoni: 'Mushaka (Rat)', gana: 'Rakshasa', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['Ma', 'Mi', 'Mu', 'Me'] },
  { index: 10, name: 'Purva Phalguni', lord: 'Venus', yoni: 'Mushaka (Rat)', gana: 'Manushya', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Mo', 'Ta', 'Ti', 'Tu'] },
  { index: 11, name: 'Uttara Phalguni', lord: 'Sun', yoni: 'Gau (Cow)', gana: 'Manushya', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Te', 'To', 'Pa', 'Pi'] },
  { index: 12, name: 'Hasta', lord: 'Moon', yoni: 'Mahisha (Buffalo)', gana: 'Deva', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Pu', 'Sha', 'Na', 'Tha'] },
  { index: 13, name: 'Chitra', lord: 'Mars', yoni: 'Vyaghra (Tiger)', gana: 'Rakshasa', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Pe', 'Po', 'Ra', 'Ri'] },
  { index: 14, name: 'Swati', lord: 'Rahu', yoni: 'Mahisha (Buffalo)', gana: 'Deva', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['Ru', 'Re', 'Ro', 'Ta'] },
  { index: 15, name: 'Vishakha', lord: 'Jupiter', yoni: 'Vyaghra (Tiger)', gana: 'Rakshasa', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['Ti', 'Tu', 'Te', 'To'] },
  { index: 16, name: 'Anuradha', lord: 'Saturn', yoni: 'Mriga (Deer)', gana: 'Deva', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Na', 'Ni', 'Nu', 'Ne'] },
  { index: 17, name: 'Jyeshtha', lord: 'Mercury', yoni: 'Mriga (Deer)', gana: 'Rakshasa', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['No', 'Ya', 'Yi', 'Yu'] },
  { index: 18, name: 'Moola', lord: 'Ketu', yoni: 'Shwan (Dog)', gana: 'Rakshasa', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Ye', 'Yo', 'Bha', 'Bhi'] },
  { index: 19, name: 'Purva Ashadha', lord: 'Venus', yoni: 'Vanara (Monkey)', gana: 'Manushya', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Bhu', 'Dha', 'Pha', 'Dha'] },
  { index: 20, name: 'Uttara Ashadha', lord: 'Sun', yoni: 'Nakula (Mongoose)', gana: 'Manushya', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['Bhe', 'Bho', 'Ja', 'Ji'] },
  { index: 21, name: 'Shravana', lord: 'Moon', yoni: 'Vanara (Monkey)', gana: 'Deva', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['Khi', 'Khu', 'Khe', 'Kho'] },
  { index: 22, name: 'Dhanishta', lord: 'Mars', yoni: 'Simha (Lion)', gana: 'Rakshasa', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Ga', 'Gi', 'Gu', 'Ge'] },
  { index: 23, name: 'Shatabhisha', lord: 'Rahu', yoni: 'Ashwa (Horse)', gana: 'Rakshasa', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Go', 'Sa', 'Si', 'Su'] },
  { index: 24, name: 'Purva Bhadrapada', lord: 'Jupiter', yoni: 'Simha (Lion)', gana: 'Manushya', nadi: 'Adi (Vata)', yunja: 'Purva', syllables: ['Se', 'So', 'Da', 'Di'] },
  { index: 25, name: 'Uttara Bhadrapada', lord: 'Saturn', yoni: 'Gau (Cow)', gana: 'Manushya', nadi: 'Madhya (Pitta)', yunja: 'Madhya', syllables: ['Du', 'Tha', 'Jha', 'Da'] },
  { index: 26, name: 'Revati', lord: 'Mercury', yoni: 'Gaja (Elephant)', gana: 'Deva', nadi: 'Antya (Kapha)', yunja: 'Antya', syllables: ['De', 'Do', 'Cha', 'Chi'] },
];

export const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
];

export const NITYA_YOGA_NAMES = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma',
  'Dhriti', 'Shoola', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana',
  'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha',
  'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti',
];

const MOVABLE_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti (Bhadra)'];

export const VAARA_INFO = [
  { name: 'Ravivara (Sunday)', lord: 'Sun', civil: 'Sunday' },
  { name: 'Somavara (Monday)', lord: 'Moon', civil: 'Monday' },
  { name: 'Mangalavara (Tuesday)', lord: 'Mars', civil: 'Tuesday' },
  { name: 'Budhavara (Wednesday)', lord: 'Mercury', civil: 'Wednesday' },
  { name: 'Guruvara (Thursday)', lord: 'Jupiter', civil: 'Thursday' },
  { name: 'Shukravara (Friday)', lord: 'Venus', civil: 'Friday' },
  { name: 'Shanivara (Saturday)', lord: 'Saturn', civil: 'Saturday' },
];

export function getZodiacSign(siderealDeg: number) {
  const normalized = normalize360(siderealDeg);
  const signIndex = Math.floor(normalized / 30) % 12;
  return ZODIAC_SIGNS[signIndex];
}

export function getNakshatraInfo(siderealDeg: number) {
  const normalized = normalize360(siderealDeg);
  const nakSpan = 360 / 27; // 13.3333333333 deg
  const nakIndex = Math.floor(normalized / nakSpan) % 27;
  const rem = normalized - nakIndex * nakSpan;
  const pada = Math.min(4, Math.max(1, Math.floor(rem / (nakSpan / 4)) + 1));
  const meta = NAKSHATRA_DATA[nakIndex];
  return {
    ...meta,
    nakshatra: meta.name,
    pada,
    fractionTraversed: rem / nakSpan,
  };
}

/**
 * Natural planetary friendship table (Parashari Naisargika Maitri).
 */
const NATURAL_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
  Rahu: ['Venus', 'Saturn', 'Mercury'],
  Ketu: ['Mars', 'Venus', 'Saturn'],
};

const NATURAL_ENEMIES: Record<string, string[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
  Rahu: ['Sun', 'Moon', 'Mars'],
  Ketu: ['Sun', 'Moon'],
};

const EXALTATION_SIGN: Record<string, number> = {
  Sun: 0, // Aries
  Moon: 1, // Taurus
  Mars: 9, // Capricorn
  Mercury: 5, // Virgo
  Jupiter: 3, // Cancer
  Venus: 11, // Pisces
  Saturn: 6, // Libra
  Rahu: 1, // Taurus (Parashari/traditional)
  Ketu: 7, // Scorpio
};

const DEBILITATION_SIGN: Record<string, number> = {
  Sun: 6,
  Moon: 7,
  Mars: 3,
  Mercury: 11,
  Jupiter: 9,
  Venus: 5,
  Saturn: 0,
  Rahu: 7,
  Ketu: 1,
};

const OWN_SIGNS: Record<string, number[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
  Rahu: [10],
  Ketu: [7],
};

/**
 * Moolatrikona sign & degree range per BPHS.
 */
function isMoolatrikona(planet: string, signIndex: number, degInSign: number): boolean {
  switch (planet) {
    case 'Sun': return signIndex === 4 && degInSign >= 0 && degInSign < 20;
    case 'Moon': return signIndex === 1 && degInSign >= 3 && degInSign <= 30;
    case 'Mars': return signIndex === 0 && degInSign >= 0 && degInSign < 12;
    case 'Mercury': return signIndex === 5 && degInSign >= 15 && degInSign < 20;
    case 'Jupiter': return signIndex === 8 && degInSign >= 0 && degInSign < 10;
    case 'Venus': return signIndex === 6 && degInSign >= 0 && degInSign < 15;
    case 'Saturn': return signIndex === 10 && degInSign >= 0 && degInSign < 20;
    default: return false;
  }
}

export function evaluatePlanetDignity(
  planet: string,
  signIndex: number,
  degInSign: number
): PlanetPosition['dignity'] {
  if (EXALTATION_SIGN[planet] === signIndex) {
    if (planet === 'Moon' && degInSign >= 3) return 'Moolatrikona';
    if (planet === 'Mercury' && degInSign >= 15 && degInSign < 20) return 'Moolatrikona';
    if (planet === 'Mercury' && degInSign >= 20) return 'Own Sign';
    return 'Exalted';
  }
  if (DEBILITATION_SIGN[planet] === signIndex) return 'Debilitated';
  if (isMoolatrikona(planet, signIndex, degInSign)) return 'Moolatrikona';
  if (OWN_SIGNS[planet]?.includes(signIndex)) return 'Own Sign';

  const signLord = ZODIAC_SIGNS[signIndex].lord;
  if (NATURAL_FRIENDS[planet]?.includes(signLord)) return 'Friendly';
  if (NATURAL_ENEMIES[planet]?.includes(signLord)) return 'Enemy';
  return 'Neutral';
}

/**
 * Traditional Surya Siddhanta / BPHS combustion orbs relative to Sun.
 */
export function isPlanetCombust(
  planet: string,
  planetLon: number,
  sunLon: number,
  isRetrograde: boolean
): boolean {
  if (planet === 'Sun' || planet === 'Rahu' || planet === 'Ketu') return false;
  const dist = Math.abs(normalize180(planetLon - sunLon));
  switch (planet) {
    case 'Moon': return dist <= 12;
    case 'Mars': return dist <= 17;
    case 'Mercury': return dist <= (isRetrograde ? 12 : 14);
    case 'Jupiter': return dist <= 11;
    case 'Venus': return dist <= (isRetrograde ? 8 : 10);
    case 'Saturn': return dist <= 15;
    default: return false;
  }
}

/**
 * Converts raw ephemeris planets into Lahiri sidereal Vedic PlanetPosition objects.
 * Uses Whole Sign (Rashi) house system when ascSignIndex is known.
 */
export function buildVedicPlanets(
  rawPlanets: RawPlanetEphemeris[],
  lahiriAyanamsha: number,
  ascSignIndex: number | null
): PlanetPosition[] {
  const sunRaw = rawPlanets.find(p => p.name === 'Sun')!;
  const sunSid = normalize360(sunRaw.tropicalLongitude - lahiriAyanamsha);

  return rawPlanets.map(raw => {
    const sid = normalize360(raw.tropicalLongitude - lahiriAyanamsha);
    const sign = getZodiacSign(sid);
    const nak = getNakshatraInfo(sid);
    const rawDegree = sid % 30;
    const house = ascSignIndex !== null ? ((sign.index - ascSignIndex + 12) % 12) + 1 : null;
    const dignity = evaluatePlanetDignity(raw.name, sign.index, rawDegree);
    const combust = isPlanetCombust(raw.name, sid, sunSid, raw.isRetrograde);

    const stateParts: string[] = [];
    if (raw.name === 'Rahu' || raw.name === 'Ketu') {
      stateParts.push('Retrograde (Mean Node)');
    } else if (raw.isRetrograde) {
      stateParts.push('Vakra (Retrograde)');
    } else {
      stateParts.push('Direct');
    }
    if (combust) stateParts.push('Combust');

    return {
      name: raw.name,
      hindiName: PLANET_HINDI[raw.name] || raw.name,
      sign: sign.en,
      hindiSign: sign.hi,
      signIndex: sign.index,
      signLord: sign.lord,
      nakshatra: nak.name,
      nakshatraIndex: nak.index,
      nakshatraLord: nak.lord,
      pada: nak.pada,
      degree: formatDegreeDM(sid),
      rawDegree: Number(rawDegree.toFixed(4)),
      siderealLongitude: Number(sid.toFixed(6)),
      tropicalLongitude: Number(raw.tropicalLongitude.toFixed(6)),
      latitude: Number(raw.latitude.toFixed(5)),
      speedDegPerDay: Number(raw.speedDegPerDay.toFixed(6)),
      house,
      isRetrograde: raw.isRetrograde,
      isCombust: combust,
      dignity,
      state: stateParts.join(' • '),
      status: dignity,
    };
  });
}

/**
 * Calculates genuine Vedic Panchang (Tithi, Karana, Yoga, Nakshatra, Vaara, Sunrise/Sunset).
 */
export function calculatePanchang(
  sunSid: number,
  moonSid: number,
  utcDate: Date,
  sunriseUtc: Date | null,
  sunsetUtc: Date | null,
  sunriseFormatted: string,
  sunsetFormatted: string,
  civilWeekdayIndex: number,
  ascendantSign?: string,
  ascendantLord?: string,
  timeUnknown = false
): PanchangDetails {
  const elongation = normalize360(moonSid - sunSid);
  const tithiIndex0 = Math.floor(elongation / 12); // 0..29
  const paksha: 'Shukla' | 'Krishna' = tithiIndex0 < 15 ? 'Shukla' : 'Krishna';
  const tithiInPaksha = tithiIndex0 % 15; // 0..14
  let tithiName: string;
  if (tithiIndex0 === 14) {
    tithiName = 'Shukla Purnima';
  } else if (tithiIndex0 === 29) {
    tithiName = 'Krishna Amavasya';
  } else {
    tithiName = `${paksha} ${TITHI_NAMES[tithiInPaksha]}`;
  }

  // Karana (60 half-tithis of 6 degrees each)
  const karanaIdx = Math.floor(elongation / 6); // 0..59
  let karanaName: string;
  if (karanaIdx === 0) karanaName = 'Kimstughna';
  else if (karanaIdx === 57) karanaName = 'Shakuni';
  else if (karanaIdx === 58) karanaName = 'Chatushpada';
  else if (karanaIdx === 59) karanaName = 'Naga';
  else karanaName = MOVABLE_KARANAS[(karanaIdx - 1) % 7];

  // Nitya Yoga = floor((sunSid + moonSid) / (360/27))
  const yogaIdx = Math.floor(normalize360(sunSid + moonSid) / (360 / 27)) % 27;
  const yogaName = NITYA_YOGA_NAMES[yogaIdx];

  // Nakshatra
  const nak = getNakshatraInfo(moonSid);

  // Vedic Vaara changes at local Sunrise (not midnight!)
  let vedicWeekdayIdx = civilWeekdayIndex;
  if (!timeUnknown && sunriseUtc && utcDate.getTime() < sunriseUtc.getTime()) {
    vedicWeekdayIdx = (civilWeekdayIndex + 6) % 7;
  }
  const vaaraInfo = VAARA_INFO[vedicWeekdayIdx];
  const civilInfo = VAARA_INFO[civilWeekdayIndex];

  return {
    tithi: tithiName,
    tithiNumber: tithiIndex0 + 1,
    paksha,
    karana: karanaName,
    yoga: yogaName,
    nakshatra: nak.name,
    nakshatraLord: nak.lord,
    pada: nak.pada,
    sunrise: sunriseFormatted,
    sunset: sunsetFormatted,
    vaara: vaaraInfo.name,
    vaaraLord: vaaraInfo.lord,
    civilWeekday: civilInfo.civil,
    ascendantSign,
    ascendantLord,
    approximateDueToUnknownTime: timeUnknown,
  };
}

/**
 * Calculates genuine Avakhada Chakra from Moon's sidereal longitude and house.
 */
export function calculateAvakhada(
  moonSid: number,
  moonHouse: number | null,
  timeUnknown = false
): AvakhadaDetails {
  const moonSign = getZodiacSign(moonSid);
  const degInSign = normalize360(moonSid) % 30;
  const nak = getNakshatraInfo(moonSid);

  // Varna by Moon Sign element
  const varnaBySign = [
    'Kshatriya', 'Vaishya', 'Shudra', 'Brahmin',
    'Kshatriya', 'Vaishya', 'Shudra', 'Brahmin',
    'Kshatriya', 'Vaishya', 'Shudra', 'Brahmin',
  ];

  // Vashya by Moon Sign (and half-sign for Sagittarius & Capricorn)
  let vashya: string;
  switch (moonSign.index) {
    case 0: case 1: vashya = 'Chatushpada (Quadruped)'; break;
    case 2: case 5: case 6: case 10: vashya = 'Manava (Human)'; break;
    case 3: case 11: vashya = 'Jalachara (Water)'; break;
    case 4: vashya = 'Vanachara (Wild)'; break;
    case 7: vashya = 'Keeta (Insect)'; break;
    case 8: vashya = degInSign < 15 ? 'Manava (Human)' : 'Chatushpada (Quadruped)'; break;
    case 9: vashya = degInSign < 15 ? 'Chatushpada (Quadruped)' : 'Jalachara (Water)'; break;
    default: vashya = 'Manava (Human)';
  }

  // Paya (from Moon house from Lagna when birth time known; otherwise Nakshatra Paya)
  let paya: string;
  if (!timeUnknown && moonHouse !== null) {
    if ([1, 6, 11].includes(moonHouse)) paya = 'Swarna (Gold)';
    else if ([2, 5, 9].includes(moonHouse)) paya = 'Rajata (Silver)';
    else if ([3, 7, 10].includes(moonHouse)) paya = 'Tamra (Copper)';
    else paya = 'Loha (Iron)';
  } else {
    // Traditional Nakshatra-based Paya fallback when birth time is unknown
    const goldNaks = [0, 1, 2]; // Revati/Ashwini/Bharani variants
    const copperNaks = [6, 7, 8, 9, 10, 11, 12];
    const ironNaks = [13, 14, 15, 16, 17, 18];
    if (goldNaks.includes(nak.index)) paya = 'Swarna (Gold — Nakshatra-based)';
    else if (copperNaks.includes(nak.index)) paya = 'Tamra (Copper — Nakshatra-based)';
    else if (ironNaks.includes(nak.index)) paya = 'Loha (Iron — Nakshatra-based)';
    else paya = 'Rajata (Silver — Nakshatra-based)';
  }

  return {
    varna: varnaBySign[moonSign.index],
    vashya,
    yoni: nak.yoni,
    gana: nak.gana,
    nadi: nak.nadi,
    rashi: moonSign.en,
    rashiLord: moonSign.lord,
    charan: nak.pada,
    tatva: moonSign.element,
    nameAlphabet: nak.syllables[nak.pada - 1],
    paya,
    yunja: nak.yunja,
    approximateDueToUnknownTime: timeUnknown,
  };
}

/**
 * Exact Parashari (BPHS) Divisional Sign index (0 = Aries .. 11 = Pisces)
 * for all 16 Shodashvarga divisions (D1..D60).
 */
export function calculateDivisionalSignIndex(siderealLon: number, division: number): number {
  const lon = normalize360(siderealLon);
  const signIdx = Math.floor(lon / 30) % 12;
  const deg = lon % 30;
  const isOddSign = signIdx % 2 === 0; // Aries=0 (1st, odd), Taurus=1 (2nd, even)

  switch (division) {
    case 1: // D1 Rashi
      return signIdx;

    case 2: { // D2 Hora (Parashari)
      const firstHalf = deg < 15;
      if (isOddSign) return firstHalf ? 4 : 3; // Leo : Cancer
      return firstHalf ? 3 : 4; // Cancer : Leo
    }

    case 3: { // D3 Drekkana (Parashari)
      const part = Math.floor(deg / 10); // 0, 1, 2
      return (signIdx + part * 4) % 12;
    }

    case 4: { // D4 Chaturthamsa (Parashari)
      const part = Math.floor(deg / 7.5); // 0..3
      return (signIdx + part * 3) % 12;
    }

    case 7: { // D7 Saptamsa (Parashari)
      const part = Math.floor(deg / (30 / 7)); // 0..6
      const start = isOddSign ? signIdx : (signIdx + 6) % 12;
      return (start + part) % 12;
    }

    case 9: { // D9 Navamsa (Parashari)
      const part = Math.floor(deg / (30 / 9)); // 0..8
      const fireStart = [0, 9, 6, 3]; // Fire->Aries(0), Earth->Cap(9), Air->Lib(6), Water->Can(3)
      const start = fireStart[signIdx % 4];
      return (start + part) % 12;
    }

    case 10: { // D10 Dasamsa (Parashari)
      const part = Math.floor(deg / 3); // 0..9
      const start = isOddSign ? signIdx : (signIdx + 8) % 12;
      return (start + part) % 12;
    }

    case 12: { // D12 Dwadasamsa (Parashari)
      const part = Math.floor(deg / 2.5); // 0..11
      return (signIdx + part) % 12;
    }

    case 16: { // D16 Shodasamsa (Parashari)
      const part = Math.floor(deg / (30 / 16)); // 0..15
      const modStarts = [0, 4, 8]; // Movable->Aries, Fixed->Leo, Dual->Sag
      const start = modStarts[signIdx % 3];
      return (start + part) % 12;
    }

    case 20: { // D20 Vimsamsa (Parashari)
      const part = Math.floor(deg / 1.5); // 0..19
      const modStarts = [0, 8, 4]; // Movable->Aries, Fixed->Sag, Dual->Leo
      const start = modStarts[signIdx % 3];
      return (start + part) % 12;
    }

    case 24: { // D24 Chaturvimsamsa / Siddhamsa (Parashari)
      const part = Math.floor(deg / 1.25); // 0..23
      const start = isOddSign ? 4 : 3; // Odd->Leo, Even->Cancer
      return (start + part) % 12;
    }

    case 27: { // D27 Saptavimsamsa / Bhamsa (Parashari)
      const part = Math.floor(deg / (30 / 27)); // 0..26
      const elemStarts = [0, 3, 6, 9]; // Fire->Aries, Earth->Cancer, Air->Libra, Water->Capricorn
      const start = elemStarts[signIdx % 4];
      return (start + part) % 12;
    }

    case 30: { // D30 Trimsamsa (Parashari)
      if (isOddSign) {
        if (deg < 5) return 0; // Aries (Mars)
        if (deg < 10) return 10; // Aquarius (Saturn)
        if (deg < 18) return 8; // Sagittarius (Jupiter)
        if (deg < 25) return 2; // Gemini (Mercury)
        return 6; // Libra (Venus)
      } else {
        if (deg < 5) return 1; // Taurus (Venus)
        if (deg < 12) return 5; // Virgo (Mercury)
        if (deg < 20) return 11; // Pisces (Jupiter)
        if (deg < 25) return 9; // Capricorn (Saturn)
        return 7; // Scorpio (Mars)
      }
    }

    case 40: { // D40 Khavedamsa (Parashari)
      const part = Math.floor(deg / 0.75); // 0..39
      const start = isOddSign ? 0 : 6; // Odd->Aries, Even->Libra
      return (start + part) % 12;
    }

    case 45: { // D45 Akshavedamsa (Parashari)
      const part = Math.floor(deg / (30 / 45)); // 0..44
      const modStarts = [0, 4, 8]; // Movable->Aries, Fixed->Leo, Dual->Sag
      const start = modStarts[signIdx % 3];
      return (start + part) % 12;
    }

    case 60: { // D60 Shastiamsa (Parashari)
      const part = Math.floor(deg * 2); // 0..59 (0.5 deg each)
      return (signIdx + part) % 12;
    }

    default:
      return signIdx;
  }
}

export const SHODASHVARGA_DEFS = [
  { code: 'D1', div: 1, name: 'Lagna / Rashi Chart', purpose: 'Overall life blueprint, physical vitality, and primary planetary placements' },
  { code: 'D2', div: 2, name: 'Hora Chart', purpose: 'Wealth accumulation, financial prosperity, and material resources' },
  { code: 'D3', div: 3, name: 'Drekkana Chart', purpose: 'Siblings, courage, enterprise, and short initiatives' },
  { code: 'D4', div: 4, name: 'Chaturthamsa Chart', purpose: 'Fixed assets, home, property, and domestic fortune' },
  { code: 'D7', div: 7, name: 'Saptamsa Chart', purpose: 'Progeny, children, creative legacy, and lineage' },
  { code: 'D9', div: 9, name: 'Navamsa Chart', purpose: 'Marriage, dharma, planetary dignity, and inner strength' },
  { code: 'D10', div: 10, name: 'Dasamsa Chart', purpose: 'Career, profession, public standing, and achievement' },
  { code: 'D12', div: 12, name: 'Dwadasamsa Chart', purpose: 'Parents, ancestry, and inherited karmic patterns' },
  { code: 'D16', div: 16, name: 'Shodasamsa Chart', purpose: 'Vehicles, comforts, conveyances, and inner happiness' },
  { code: 'D20', div: 20, name: 'Vimsamsa Chart', purpose: 'Spiritual inclination, devotion, and contemplative practice' },
  { code: 'D24', div: 24, name: 'Chaturvimsamsa Chart', purpose: 'Formal education, scholarship, and intellectual mastery' },
  { code: 'D27', div: 27, name: 'Saptavimsamsa Chart', purpose: 'Physical constitution, stamina, and innate strengths' },
  { code: 'D30', div: 30, name: 'Trimsamsa Chart', purpose: 'Challenges, resilience, and hidden karmic vulnerabilities' },
  { code: 'D40', div: 40, name: 'Khavedamsa Chart', purpose: 'Auspicious and inauspicious maternal lineage effects' },
  { code: 'D45', div: 45, name: 'Akshavedamsa Chart', purpose: 'Character, ethics, and paternal lineage influences' },
  { code: 'D60', div: 60, name: 'Shastiamsa Chart', purpose: 'Subtle past-life karmic roots and fine planetary strength' },
] as const;

/**
 * Generates all 16 divisional charts (D1..D60) from actual sidereal planetary longitudes.
 * When ascSidereal is null (timeUnknown), omits divisional Ascendant & house assignments
 * and documents why time-dependent Ascendant divisions are unavailable.
 */
export function buildAllDivisionalCharts(
  planets: PlanetPosition[],
  ascSidereal: number | null
): {
  divisionalCharts: Record<string, Record<number, string[]>>;
  divisionalChartDetails: Record<string, DivisionalChartEntry>;
} {
  const divisionalCharts: Record<string, Record<number, string[]>> = {};
  const divisionalChartDetails: Record<string, DivisionalChartEntry> = {};

  for (const def of SHODASHVARGA_DEFS) {
    const signMap: Record<number, string[]> = {};
    const houseMap: Record<number, string[]> = {};
    for (let i = 0; i < 12; i++) signMap[i] = [];
    for (let h = 1; h <= 12; h++) houseMap[h] = [];

    const ascDivSignIdx =
      ascSidereal !== null ? calculateDivisionalSignIndex(ascSidereal, def.div) : null;

    if (ascDivSignIdx !== null) {
      signMap[ascDivSignIdx].push('Asc');
      houseMap[1].push('Asc');
    }

    const planetSigns: Record<string, { sign: string; signIndex: number; house: number | null }> = {};
    for (const p of planets) {
      const pDivSignIdx = calculateDivisionalSignIndex(p.siderealLongitude, def.div);
      signMap[pDivSignIdx].push(p.name);
      const house =
        ascDivSignIdx !== null ? ((pDivSignIdx - ascDivSignIdx + 12) % 12) + 1 : null;
      if (house !== null) {
        houseMap[house].push(p.name);
      }
      planetSigns[p.name] = {
        sign: ZODIAC_SIGNS[pDivSignIdx].en,
        signIndex: pDivSignIdx,
        house,
      };
    }

    divisionalCharts[def.code] = houseMap;
    divisionalChartDetails[def.code] = {
      code: def.code,
      name: def.name,
      purpose: def.purpose,
      ascendantSignIndex: ascDivSignIdx,
      ascendantSign: ascDivSignIdx !== null ? ZODIAC_SIGNS[ascDivSignIdx].en : null,
      signMap,
      houseMap,
      planetSigns,
      ascendantUnavailableReason:
        ascDivSignIdx === null
          ? 'Divisional Ascendant and houses require an accurate birth time; sign-based planetary placements are shown (note that fast-moving Moon and higher divisions D9–D60 are time-sensitive).'
          : undefined,
    };
  }

  return { divisionalCharts, divisionalChartDetails };
}
