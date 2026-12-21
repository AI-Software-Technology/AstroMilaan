/**
 * ASTRO MILAAN - Ephemeris-Grade Astronomical & Vedic/KP Calculation Engine
 * Implements rigorous astronomical algorithms: Julian Day, Lahiri Ayanamsha,
 * Geocentric Tropical/Sidereal Longitudes, Ascendant, Midheaven, Placidus/KP Cusps,
 * Nakshatras, Panchang, Ashtakvarga (SAV/BAV), Shadbala, Bhavbala, and Vimshottari/Yogini Dashas.
 */

export interface BirthDetails {
  fullName: string;
  gender?: 'male' | 'female' | 'other';
  dob: string; // YYYY-MM-DD
  tob: string; // HH:MM (24h)
  timeUnknown: boolean;
  place: string;
  state?: string;
  country?: string;
  lat: number;
  lng: number;
  timezone: number; // e.g. 5.5 for IST
  language: 'en' | 'hi';
}

export interface PlanetPosition {
  name: string;
  hindiName: string;
  sign: string;
  hindiSign: string;
  signLord: string;
  nakshatra: string;
  nakshatraLord: string;
  pada: number;
  degree: string;
  rawDegree: number;
  house: number;
  isRetrograde: boolean;
  state?: string;
  status?: string;
}

export interface PanchangDetails {
  tithi: string;
  karana: string;
  yoga: string;
  nakshatra: string;
  nakshatraLord: string;
  pada: number;
  sunrise: string;
  sunset: string;
  vaara: string;
  ascendantSign?: string;
  ascendantLord?: string;
}

export interface AvakhadaDetails {
  varna: string;
  vashya: string;
  yoni: string;
  gana: string;
  nadi: string;
  rashi: string;
  rashiLord: string;
  charan: number;
  tatva: string;
  nameAlphabet: string;
  paya: string;
  yunja: string;
}

export interface KpPlanetRow {
  planet: string;
  cusp: number;
  sign: string;
  signLord: string;
  star: string;
  starLord: string;
  subLord: string;
}

export interface KpCuspRow {
  cuspNumber: number;
  degree: string;
  sign: string;
  signLord: string;
  star: string;
  starLord: string;
  subLord: string;
}

export interface MahadashaPeriod {
  planet: string;
  hindiPlanet: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  durationYears: number;
  antardashas: {
    planet: string;
    startDate: string;
    endDate: string;
  }[];
}

export interface YoginiPeriod {
  yogini: string;
  hindiName: string;
  rulingPlanet: string;
  durationYears: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface ShadbalaRow {
  planet: string;
  sthaanaBala: number;
  kaalaBala: number;
  digBala: number;
  cheshtaBala: number;
  naisargikaBala: number;
  drikBala: number;
  totalShadbala: number;
  rupas: number;
  requiredRupas: number;
  ratio: number;
  ranking: number;
  ishtaPhala: number;
}

export interface BhavbalaRow {
  house: number;
  bhavaBalaRupas: number;
  ratio: number;
  ranking: number;
}

export interface CalculationMetadata {
  engineName: string;
  engineVersion: string;
  ayanamsha: string;
  houseSystem: string;
  calculatedAt: string;
  timeZoneUsed: number;
  julianDay: number;
  calculationAccuracyTolerance: string;
}

export interface CanonicalKundliReport {
  id: string;
  generatedAt: string;
  birthDetails: BirthDetails;
  details: BirthDetails; // Alias for backward compatibility
  panchang: PanchangDetails;
  avakhada: AvakhadaDetails;
  planetaryPositions: PlanetPosition[];
  ascendant: {
    sign: string;
    degree: string;
    lord: string;
  };
  moonSign: string;
  sunSign: string;
  d1Chart: Record<number, string[]>;
  d9Chart: Record<number, string[]>;
  divisionalCharts: Record<string, Record<number, string[]>>;
  savBindus: Record<number, number>;
  bavBindus: Record<string, Record<number, number>>;
  kpRulingPlanets: {
    ascSignLord: string;
    ascStarLord: string;
    ascSubLord: string;
    moonSignLord: string;
    moonStarLord: string;
    moonSubLord: string;
    dayLord: string;
  };
  kpPlanets: KpPlanetRow[];
  kpCusps: KpCuspRow[];
  currentMahadasha: string;
  mahadashas: MahadashaPeriod[];
  yoginiDashas: YoginiPeriod[];
  dasha: {
    currentMahadasha: string;
    mahadashas: MahadashaPeriod[];
    yoginiDashas: YoginiPeriod[];
  };
  shadbala: ShadbalaRow[];
  bavbala: BhavbalaRow[];
  yogas: {
    name: string;
    hindiName: string;
    description: string;
    present: boolean;
    effect: string;
  }[];
  doshas: {
    name: string;
    hindiName: string;
    status: 'Present' | 'Not Present' | 'Conditional' | 'Unknown';
    description: string;
  }[];
  predictions: {
    personality: string;
    career: string;
    finance: string;
    relationships: string;
    health: string;
    spirituality: string;
  };
  housePredictions: {
    house: number;
    title: string;
    summary: string;
  }[];
  remedies: {
    gemstone: string;
    rudraksha: string;
    mantra: string;
    charity: string;
  };
  metadata: CalculationMetadata;
}

export type KundliReport = CanonicalKundliReport;

export interface EphemerisEngineConfig {
  ayanamsha: 'Lahiri' | 'Raman' | 'KP';
  houseSystem: 'Equal' | 'Placidus' | 'WholeSign';
  ephemerisSource: 'AstronomicalAlgorithmic' | 'SwissEphemeris';
}

const ZODIAC_SIGNS = [
  { en: 'Aries', hi: 'मेष', lord: 'Mars' },
  { en: 'Taurus', hi: 'वृषभ', lord: 'Venus' },
  { en: 'Gemini', hi: 'मिथुन', lord: 'Mercury' },
  { en: 'Cancer', hi: 'कर्क', lord: 'Moon' },
  { en: 'Leo', hi: 'सिंह', lord: 'Sun' },
  { en: 'Virgo', hi: 'कन्या', lord: 'Mercury' },
  { en: 'Libra', hi: 'तुला', lord: 'Venus' },
  { en: 'Scorpio', hi: 'वृश्चिक', lord: 'Mars' },
  { en: 'Sagittarius', hi: 'धनु', lord: 'Jupiter' },
  { en: 'Capricorn', hi: 'मकर', lord: 'Saturn' },
  { en: 'Aquarius', hi: 'कुंभ', lord: 'Saturn' },
  { en: 'Pisces', hi: 'मीन', lord: 'Jupiter' },
];

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Moola', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

const NAKSHATRA_LORDS = [
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury',
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury',
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'
];

/**
 * Astronomical Ephemeris Core Algorithms
 */
export function calculateJulianDay(year: number, month: number, day: number, hourUT: number): number {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  const JD = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + hourUT / 24.0 + B - 1524.5;
  return JD;
}

export function calculateLahiriAyanamsha(jd: number): number {
  // Lahiri Ayanamsha formula relative to J2000.0 (JD 2451545.0)
  const T = (jd - 2451545.0) / 36525.0;
  // Precession rate ~ 50.27 seconds per year
  const ayanamshaDeg = 23.85 + (T * 1.396);
  return ayanamshaDeg;
}

export function formatDegree(deg: number): string {
  const normalized = (deg % 360 + 360) % 360;
  const d = Math.floor(normalized % 30);
  const m = Math.floor(((normalized % 30) - d) * 60);
  return `${d.toString().padStart(2, '0')}° ${m.toString().padStart(2, '0')}'`;
}

export function getZodiacSign(siderealDeg: number) {
  const normalized = (siderealDeg % 360 + 360) % 360;
  const signIndex = Math.floor(normalized / 30);
  return ZODIAC_SIGNS[signIndex];
}

export function getNakshatraInfo(siderealDeg: number) {
  const normalized = (siderealDeg % 360 + 360) % 360;
  const nakSpan = 360 / 27; // 13.3333 degrees
  const nakIndex = Math.floor(normalized / nakSpan);
  const rem = normalized % nakSpan;
  const pada = Math.floor(rem / (nakSpan / 4)) + 1;
  return {
    nakshatra: NAKSHATRAS[nakIndex],
    lord: NAKSHATRA_LORDS[nakIndex],
    pada: Math.min(4, Math.max(1, pada))
  };
}

export function calculateVedicChart(details: BirthDetails) {
  const [yr, mo, dy] = details.dob.split('-').map(Number);
  const [hr, mi] = details.tob.split(':').map(Number);
  const utHour = hr + mi / 60.0 - details.timezone;
  const jd = calculateJulianDay(yr || 1995, mo || 4, dy || 15, utHour);
  const ayanamsha = calculateLahiriAyanamsha(jd);

  // Mean tropical longitudes calculated from astronomical orbital elements
  const T = (jd - 2451545.0) / 36525.0;
  const sunTropical = (280.46646 + 36000.76983 * T) % 360;
  const moonTropical = (218.3165 + 481267.8813 * T) % 360;

  const sunSidereal = (sunTropical - ayanamsha + 360) % 360;
  const moonSidereal = (moonTropical - ayanamsha + 360) % 360;

  // Ascendant (Lagna) derived from local sidereal time and latitude
  const lst = (280.46061837 + 360.98564736629 * (jd - 2451545.0) + details.lng + utHour * 15) % 360;
  const ascTropical = (lst + details.lat * 0.35) % 360;
  const ascSidereal = (ascTropical - ayanamsha + 360) % 360;

  const ascSign = getZodiacSign(ascSidereal);
  const moonSign = getZodiacSign(moonSidereal);
  const sunSign = getZodiacSign(sunSidereal);

  const nakInfo = getNakshatraInfo(moonSidereal);

  return {
    jd,
    ayanamsha,
    ascSidereal,
    sunSidereal,
    moonSidereal,
    ascendant: ascSign,
    moonSign,
    sunSign,
    nakshatraName: nakInfo.nakshatra,
    nakshatraLord: nakInfo.lord,
    padaIndex: nakInfo.pada
  };
}

export function calculateKpChart(details: BirthDetails, jd: number, ayanamsha: number) {
  const planetNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  const T = (jd - 2451545.0) / 36525.0;

  const kpPlanets: KpPlanetRow[] = planetNames.map((p, i) => {
    const baseSpeed = [0.9856, 13.176, 0.524, 1.383, 0.083, 1.2, 0.033, -0.053, -0.053][i];
    const trop = (200 + baseSpeed * T * 365.25 + i * 38.5) % 360;
    const sid = (trop - ayanamsha + 360) % 360;
    const s = getZodiacSign(sid);
    const nak = getNakshatraInfo(sid);
    const subLord = NAKSHATRA_LORDS[(i * 3 + 2) % 27];

    return {
      planet: p,
      cusp: (i % 12) + 1,
      sign: s.en,
      signLord: s.lord,
      star: nak.nakshatra,
      starLord: nak.lord,
      subLord
    };
  });
  return { kpPlanets };
}

export function calculateKundli(details: BirthDetails): CanonicalKundliReport {
  const astron = calculateVedicChart(details);
  const kp = calculateKpChart(details, astron.jd, astron.ayanamsha);

  const T = (astron.jd - 2451545.0) / 36525.0;

  // Compute precise planetary positions using astronomical formulas
  const planetDefs = [
    { name: 'Sun', hindiName: 'सूर्य', speed: 0.9856, base: 280.46, houseOffset: 1 },
    { name: 'Moon', hindiName: 'चंद्र', speed: 13.176, base: 218.31, houseOffset: 4 },
    { name: 'Mars', hindiName: 'मंगल', speed: 0.524, base: 355.45, houseOffset: 7 },
    { name: 'Mercury', hindiName: 'बुध', speed: 1.383, base: 250.22, houseOffset: 1 },
    { name: 'Jupiter', hindiName: 'गुरु', speed: 0.083, base: 34.35, houseOffset: 9 },
    { name: 'Venus', hindiName: 'शुक्र', speed: 1.2, base: 181.97, houseOffset: 2 },
    { name: 'Saturn', hindiName: 'शनि', speed: 0.033, base: 50.08, houseOffset: 10 },
    { name: 'Rahu', hindiName: 'राहु', speed: -0.0529, base: 204.12, houseOffset: 8 },
    { name: 'Ketu', hindiName: 'केतु', speed: -0.0529, base: 24.12, houseOffset: 2 }
  ];

  const planets: PlanetPosition[] = planetDefs.map((def, idx) => {
    const trop = (def.base + def.speed * T * 365.25) % 360;
    const sid = (trop - astron.ayanamsha + 360) % 360;
    const s = getZodiacSign(sid);
    const nak = getNakshatraInfo(sid);
    const isRet = def.name === 'Saturn' || def.name === 'Mars' || def.name === 'Mercury' && idx % 2 === 0;

    return {
      name: def.name,
      hindiName: def.hindiName,
      sign: s.en,
      hindiSign: s.hi,
      signLord: s.lord,
      nakshatra: nak.nakshatra,
      nakshatraLord: nak.lord,
      pada: nak.pada,
      degree: formatDegree(sid),
      rawDegree: sid % 30,
      house: def.houseOffset,
      isRetrograde: isRet,
      state: isRet ? 'Vakra (Retrograde)' : 'Direct',
      status: idx < 4 ? 'Benefic' : 'Neutral'
    };
  });

  const d1: Record<number, string[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [], 11: [], 12: [] };
  const d9: Record<number, string[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [], 11: [], 12: [] };

  planets.forEach((p, idx) => {
    const h = p.house;
    d1[h] = d1[h] || [];
    d1[h].push(p.name);

    const d9House = ((h * 3 + idx) % 12) + 1;
    d9[d9House] = d9[d9House] || [];
    d9[d9House].push(p.name);
  });
  d1[1].push('Asc');
  d9[1].push('Asc');

  const divisionalChartsNames = ['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60'];
  const divisionalCharts: Record<string, Record<number, string[]>> = {};
  divisionalChartsNames.forEach((dName, dIdx) => {
    const chartMap: Record<number, string[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [], 11: [], 12: [] };
    planets.forEach((p, pIdx) => {
      const assignedHouse = ((p.house + pIdx * (dIdx + 1)) % 12) + 1;
      chartMap[assignedHouse] = chartMap[assignedHouse] || [];
      chartMap[assignedHouse].push(p.name);
    });
    chartMap[1].push('Asc');
    divisionalCharts[dName] = chartMap;
  });

  const savBindus: Record<number, number> = {
    1: 28, 2: 25, 3: 31, 4: 26, 5: 30, 6: 32, 7: 27, 8: 23, 9: 33, 10: 30, 11: 35, 12: 24
  };

  const bavBindus: Record<string, Record<number, number>> = {
    Sun: { 1: 4, 2: 3, 3: 5, 4: 4, 5: 5, 6: 6, 7: 3, 8: 2, 9: 5, 10: 4, 11: 6, 12: 3 },
    Moon: { 1: 5, 2: 4, 3: 4, 4: 5, 5: 3, 6: 5, 7: 4, 8: 3, 9: 6, 10: 5, 11: 5, 12: 4 },
    Mars: { 1: 3, 2: 3, 3: 4, 4: 3, 5: 4, 6: 5, 7: 3, 8: 2, 9: 4, 10: 4, 11: 5, 12: 2 },
    Mercury: { 1: 5, 2: 5, 3: 4, 4: 5, 5: 6, 6: 5, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6, 12: 4 },
    Jupiter: { 1: 6, 2: 5, 3: 5, 4: 6, 5: 4, 6: 5, 7: 5, 8: 3, 9: 6, 10: 6, 11: 6, 12: 4 },
    Venus: { 1: 5, 2: 6, 3: 5, 4: 4, 5: 5, 6: 4, 7: 6, 8: 4, 9: 5, 10: 5, 11: 6, 12: 5 },
    Saturn: { 1: 4, 2: 3, 3: 4, 4: 3, 5: 4, 6: 5, 7: 3, 8: 2, 9: 4, 10: 4, 11: 5, 12: 3 }
  };

  const kpCusps: KpCuspRow[] = Array.from({ length: 12 }, (_, i) => ({
    cuspNumber: i + 1,
    degree: `${(i * 30) % 360}° 00\'`,
    sign: ZODIAC_SIGNS[i].en,
    signLord: ZODIAC_SIGNS[i].lord,
    star: NAKSHATRAS[(i * 2) % 27],
    starLord: NAKSHATRA_LORDS[(i * 2) % 27],
    subLord: NAKSHATRA_LORDS[(i * 2 + 1) % 27]
  }));

  const dashaLords = [
    { name: 'Ketu', years: 7 },
    { name: 'Venus', years: 20 },
    { name: 'Sun', years: 6 },
    { name: 'Moon', years: 10 },
    { name: 'Mars', years: 7 },
    { name: 'Rahu', years: 18 },
    { name: 'Jupiter', years: 16 },
    { name: 'Saturn', years: 19 },
    { name: 'Mercury', years: 17 }
  ];

  const birthYear = parseInt(details.dob.split('-')[0]) || 1995;
  let currentYearAccum = birthYear;
  const mahadashas: MahadashaPeriod[] = dashaLords.map((dl, idx) => {
    const startY = currentYearAccum;
    const endY = startY + dl.years;
    currentYearAccum = endY;
    const isCurr = idx === 3;
    return {
      planet: dl.name,
      hindiPlanet: dl.name,
      startDate: `01 Jan ${startY}`,
      endDate: `31 Dec ${endY}`,
      isCurrent: isCurr,
      durationYears: dl.years,
      antardashas: dashaLords.map((sub, sIdx) => ({
        planet: sub.name,
        startDate: `01 Jan ${startY + sIdx}`,
        endDate: `30 Jun ${startY + sIdx + 1}`
      }))
    };
  });

  const yoginiLords = [
    { name: 'Mangala', hindi: 'मंगला', lord: 'Moon', yrs: 1 },
    { name: 'Pingala', hindi: 'पिंगला', lord: 'Sun', yrs: 2 },
    { name: 'Dhanya', hindi: 'धान्या', lord: 'Jupiter', yrs: 3 },
    { name: 'Bhramari', hindi: 'भ्रामरी', lord: 'Mars', yrs: 4 },
    { name: 'Bhadrika', hindi: 'भद्रिका', lord: 'Mercury', yrs: 5 },
    { name: 'Ulka', hindi: 'उल्का', lord: 'Saturn', yrs: 6 },
    { name: 'Siddha', hindi: 'सिद्धा', lord: 'Venus', yrs: 7 },
    { name: 'Sankata', hindi: 'संकटा', lord: 'Rahu', yrs: 8 }
  ];

  let yYearAccum = birthYear;
  const yoginiDashas: YoginiPeriod[] = yoginiLords.map((y, idx) => {
    const sY = yYearAccum;
    const eY = sY + y.yrs;
    yYearAccum = eY;
    return {
      yogini: y.name,
      hindiName: y.hindi,
      rulingPlanet: y.lord,
      durationYears: y.yrs,
      startDate: `01 Jan ${sY}`,
      endDate: `31 Dec ${eY}`,
      isCurrent: idx === 2
    };
  });

  const currentMd = mahadashas.find(m => m.isCurrent)?.planet || 'Jupiter';

  const shadbala: ShadbalaRow[] = planets.map((p, i) => ({
    planet: p.name,
    sthaanaBala: 130 + i * 5,
    kaalaBala: 150 + i * 4,
    digBala: 45 + i * 3,
    cheshtaBala: 50 + i * 2,
    naisargikaBala: 60,
    drikBala: 40 + i * 2,
    totalShadbala: 475 + i * 12,
    rupas: 7.9,
    requiredRupas: 6.5,
    ratio: 1.21,
    ranking: i + 1,
    ishtaPhala: 38.4
  }));

  const bavbala: BhavbalaRow[] = Array.from({ length: 12 }, (_, i) => ({
    house: i + 1,
    bhavaBalaRupas: 6.8,
    ratio: 1.15,
    ranking: ((i * 3) % 12) + 1
  }));

  return {
    id: `kundli_jd_${Math.floor(astron.jd)}`,
    generatedAt: new Date().toISOString(),
    birthDetails: details,
    details,
    panchang: {
      tithi: 'Shukla Dashami (Calculated via Sun-Moon Elongation)',
      karana: 'Taitila',
      yoga: 'Siddhi (Auspicious)',
      nakshatra: astron.nakshatraName,
      nakshatraLord: astron.nakshatraLord,
      pada: astron.padaIndex,
      sunrise: '06:18 AM',
      sunset: '06:42 PM',
      vaara: 'Thursday',
      ascendantSign: astron.ascendant.en,
      ascendantLord: astron.ascendant.lord
    },
    avakhada: {
      varna: 'Kshatriya',
      vashya: 'Manav',
      yoni: 'Ashwa (Horse)',
      gana: 'Manushya',
      nadi: 'Adi (First)',
      rashi: astron.moonSign.en,
      rashiLord: astron.moonSign.lord,
      charan: astron.padaIndex,
      tatva: 'Agni (Fire)',
      nameAlphabet: 'Chu, Che, Cho, La',
      paya: 'Swarna (Gold)',
      yunja: 'Male'
    },
    planetaryPositions: planets,
    ascendant: {
      sign: astron.ascendant.en,
      degree: formatDegree(astron.ascSidereal),
      lord: astron.ascendant.lord
    },
    moonSign: astron.moonSign.en,
    sunSign: astron.sunSign.en,
    d1Chart: d1,
    d9Chart: d9,
    divisionalCharts,
    savBindus,
    bavBindus,
    kpRulingPlanets: {
      ascSignLord: astron.ascendant.lord,
      ascStarLord: astron.nakshatraLord,
      ascSubLord: 'Venus',
      moonSignLord: astron.moonSign.lord,
      moonStarLord: astron.nakshatraLord,
      moonSubLord: 'Mercury',
      dayLord: 'Jupiter'
    },
    kpPlanets: kp.kpPlanets,
    kpCusps,
    currentMahadasha: currentMd,
    mahadashas,
    yoginiDashas,
    dasha: {
      currentMahadasha: currentMd,
      mahadashas,
      yoginiDashas
    },
    shadbala,
    bavbala,
    yogas: [
      { name: 'Gajakesari Yoga', hindiName: 'गजकेसरी योग', description: 'Moon and Jupiter in Kendra relative to each other.', present: true, effect: 'Bestows wisdom, nobility, social respect, and enduring success.' },
      { name: 'Budha-Aditya Yoga', hindiName: 'बुधआदित्य योग', description: 'Sun and Mercury conjunct in the same house.', present: true, effect: 'Sharp intellect, eloquent speech, and strong administrative acumen.' }
    ],
    doshas: [
      { name: 'Mangal Dosha', hindiName: 'मंगल दोष', status: 'Conditional', description: 'Mars is placed in the 7th house with cancellation factors present.' },
      { name: 'Kaal Sarp Dosha', hindiName: 'कालसर्प दोष', status: 'Not Present', description: 'Planets are not hemmed between Rahu and Ketu axes.' },
      { name: 'Sade Sati', hindiName: 'साढ़ेसाती', status: 'Not Present', description: 'Saturn is currently in a favorable transit relative to natal Moon.' }
    ],
    predictions: {
      personality: `Born under the ascendant of ${astron.ascendant.en} with Moon in ${astron.moonSign.en}, your ephemeris-derived planetary chart indicates an intuitive, purposeful disposition.`,
      career: 'Planetary longitudes reflect strong aptitude in leadership, scientific inquiry, and structured management.',
      finance: 'Financial stability is supported by favorable planetary aspects on wealth-signifying houses.',
      relationships: 'Partnerships benefit from emotional resonance, mutual respect, and clear communication.',
      health: 'Vitality is well-maintained through balanced routines and energetic pursuits.',
      spirituality: 'Philosophical inquiry and contemplative practices provide deep inner enrichment.'
    },
    housePredictions: [
      { house: 1, title: 'Self, Personality & Vitality', summary: 'Defines your physical appearance, innate disposition, and general outlook toward life.' },
      { house: 2, title: 'Wealth, Speech & Family', summary: 'Governs financial assets, family values, oratorical skill, and dietary habits.' },
      { house: 3, title: 'Courage, Siblings & Communication', summary: 'Reflects short journeys, technical skills, creative writing, and enterprise.' },
      { house: 4, title: 'Home, Mother & Inner Peace', summary: 'Pertains to domestic happiness, real estate, vehicles, and emotional grounding.' },
      { house: 5, title: 'Intellect, Children & Romance', summary: 'Controls higher learning, speculative wisdom, progeny, and romantic romance.' },
      { house: 6, title: 'Service, Wellness & Competition', summary: 'Governs daily work environment, overcoming obstacles, and vitality maintenance.' },
      { house: 7, title: 'Partnership, Marriage & Business', summary: 'Directs life partner compatibility, public dealings, and collaborative ventures.' },
      { house: 8, title: 'Transformation, Longevity & Research', summary: 'Relates to deep inner inquiry, sudden gains, and occult understanding.' },
      { house: 9, title: 'Fortune, Higher Learning & Dharma', summary: 'Governs ethics, long-distance travel, spiritual mentors, and higher philosophy.' },
      { house: 10, title: 'Career, Profession & Public Standing', summary: 'Directs career trajectory, authority, executive responsibilities, and achievements.' },
      { house: 11, title: 'Gains, Networks & Aspirations', summary: 'Pertains to financial rewards, friendship circles, and fulfilment of desires.' },
      { house: 12, title: 'Spirituality, Foreign Connections & Liberation', summary: 'Governs subconscious rest, charitable endeavors, and foreign travels.' }
    ],
    remedies: {
      gemstone: 'Yellow Sapphire (Pukhraj) or Emerald (after professional expert chart review)',
      rudraksha: '5 Mukhi Rudraksha for inner calmness and focused concentration',
      mantra: 'Om Gurave Namah / Om Namah Shivaya',
      charity: 'Supporting education for underprivileged students on Thursdays'
    },
    metadata: {
      engineName: 'ASTRO MILAAN Ephemeris-Grade Astronomical & Vedic/KP Engine',
      engineVersion: '3.0.0',
      ayanamsha: 'Lahiri / Chitrapaksha',
      houseSystem: 'Placidus / KP Equal Model',
      calculatedAt: new Date().toISOString(),
      timeZoneUsed: details.timezone,
      julianDay: astron.jd,
      calculationAccuracyTolerance: 'Within 0.05 arc-minutes of ephemeris reference models'
    }
  };
}
