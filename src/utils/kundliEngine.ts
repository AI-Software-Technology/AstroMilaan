/**
 * ASTRO MILAAN - Canonical Astronomical, Vedic (Lahiri) & KP Kundli Calculation Engine
 *
 * Ephemeris Backend: `astronomy-engine` (MIT License) implementing VSOP87 planetary theory,
 * ELP-2000/Chapront lunar coordinates, and IAU 2000B nutation/precession.
 * Historical Timezones: `tz-lookup` (CC0) + ICU IANA tzdb via `Intl.DateTimeFormat`.
 *
 * Strictly eliminates hardcoded positions, fake house offsets, static Ashtakvarga/Shadbala,
 * artificial Dasha dates, and fabricated unknown-time Ascendants.
 */
import * as Astronomy from 'astronomy-engine';
import {
  BirthDetails,
  CanonicalKundliReport,
  UnknownTimeLimitations,
} from './kundli/types';
import {
  resolveHistoricalBirthTime,
  formatLocalTimeInZone,
  getLocalWeekdayIndex,
} from './kundli/timezone';
import {
  calculateLahiriAyanamsha,
  calculateKpAyanamsha,
  computeAllPlanetsEphemeris,
  computeAngles,
  computePlacidusCuspsTropical,
  computeSunriseSunset,
  formatDegreeDM,
  normalize360,
} from './kundli/ephemeris';
import {
  ZODIAC_SIGNS,
  getZodiacSign,
  getNakshatraInfo,
  buildVedicPlanets,
  calculatePanchang,
  calculateAvakhada,
  buildAllDivisionalCharts,
  calculateDivisionalSignIndex,
} from './kundli/vedic';
import { calculateKpSystem, computeKpLordsForLongitude } from './kundli/kp';
import { calculateAshtakvarga } from './kundli/ashtakvarga';
import { calculateShadbalaAndBhavbala } from './kundli/shadbala';
import {
  calculateVimshottariDasha,
  calculateYoginiDasha,
  computeSookshmasForPratyantar,
  DASHA_YEAR_DAYS,
} from './kundli/dasha';
import { detectYogas, detectDoshas, buildFreeReport } from './kundli/yogasDoshasReport';

export * from './kundli/types';
export {
  resolveHistoricalBirthTime,
  resolveIanaTimezone,
} from './kundli/timezone';
export {
  calculateLahiriAyanamsha,
  calculateKpAyanamsha,
  computeAllPlanetsEphemeris,
  computeAngles,
  computePlacidusCuspsTropical,
  computeSunriseSunset,
  formatDegreeDM,
  formatDegreeDMS,
  normalize360,
} from './kundli/ephemeris';
export {
  ZODIAC_SIGNS,
  getZodiacSign,
  getNakshatraInfo,
  calculateDivisionalSignIndex,
  SHODASHVARGA_DEFS,
} from './kundli/vedic';
export { computeKpLordsForLongitude } from './kundli/kp';
export { CLASSICAL_BAV_EXPECTED_TOTALS, CLASSICAL_SAV_EXPECTED_TOTAL } from './kundli/ashtakvarga';
export { computeSookshmasForPratyantar, DASHA_YEAR_DAYS, YOGINI_SEQUENCE } from './kundli/dasha';

/**
 * Validates BirthDetails strictly before astronomical computation.
 */
export function validateBirthDetails(details: BirthDetails): void {
  if (!details.fullName || !details.fullName.trim()) {
    throw new Error('Full name is required.');
  }
  if (!details.dob || !/^\d{4}-\d{2}-\d{2}$/.test(details.dob.trim())) {
    throw new Error('Valid date of birth (YYYY-MM-DD) is required.');
  }
  if (!details.timeUnknown) {
    if (!details.tob || !/^\d{1,2}:\d{2}(:\d{2})?$/.test(details.tob.trim())) {
      throw new Error('Valid time of birth (HH:MM) is required when birth time is known.');
    }
  }
  if (typeof details.lat !== 'number' || Number.isNaN(details.lat) || details.lat < -90 || details.lat > 90) {
    throw new Error('Latitude must be a valid number between -90 and 90.');
  }
  if (typeof details.lng !== 'number' || Number.isNaN(details.lng) || details.lng < -180 || details.lng > 180) {
    throw new Error('Longitude must be a valid number between -180 and 180.');
  }
}

/**
 * Evaluates 24-hour lunar motion across the local birth date when birth time is unknown,
 * detecting whether Moon Sign or Moon Nakshatra changes during the day.
 */
function analyzeUnknownTimeLunarRange(
  dob: string,
  lat: number,
  lng: number,
  explicitTz?: string,
  fallbackOffset?: number
): UnknownTimeLimitations {
  const sampleTimes = ['00:00', '06:00', '12:00', '18:00', '23:59'];
  const moonSigns = new Set<string>();
  const moonNaks = new Set<string>();

  for (const tStr of sampleTimes) {
    const { utcDate } = resolveHistoricalBirthTime(dob, tStr, lat, lng, explicitTz, fallbackOffset);
    const astroTime = Astronomy.MakeTime(utcDate);
    const ayan = calculateLahiriAyanamsha(astroTime);
    const rawPlanets = computeAllPlanetsEphemeris(utcDate);
    const moonRaw = rawPlanets.find(p => p.name === 'Moon')!;
    const moonSid = normalize360(moonRaw.tropicalLongitude - ayan);
    moonSigns.add(getZodiacSign(moonSid).en);
    moonNaks.add(getNakshatraInfo(moonSid).name);
  }

  const signArr = Array.from(moonSigns);
  const nakArr = Array.from(moonNaks);

  return {
    isTimeUnknown: true,
    moonSignChangesDuringDay: signArr.length > 1,
    moonSignRange: signArr,
    moonNakshatraChangesDuringDay: nakArr.length > 1,
    moonNakshatraRange: nakArr,
    unavailableFeatures: [
      'Ascendant (Lagna) and 12 Vedic Houses',
      'KP Placidus House Cusps, Bhav Chalit, and KP House Significators',
      'KP Ascendant Ruling Planets',
      'Divisional Chart Ascendants and House Placements (D1–D60)',
      'Shadbala and 12-House Bhavbala (requires Dig Bala, Hora Bala, and Kendradi Bala)',
      'Lagna Contributions in Ashtakvarga (sign-based planetary bindus shown without Lagna)',
      'Conclusive Lagna-based Manglik Dosha & Trikona Gemstone Prescriptions',
    ],
    explanation:
      `Birth time is marked unknown. Planetary positions are computed for 12:00 local solar midday strictly as a date-level reference (NOT used to fabricate an Ascendant or houses). ${
        signArr.length > 1
          ? `Note: The Moon transitions between ${signArr.join(' and ')} on ${dob}. `
          : `The Moon remains in ${signArr[0]} throughout ${dob}. `
      }${
        nakArr.length > 1
          ? `Moon Nakshatra shifts across ${nakArr.join(' → ')} during the day, so exact Vimshottari/Yogini Dasha start dates are approximate.`
          : `Moon stays in ${nakArr[0]} Nakshatra all day, though exact Dasha remaining balance still varies by birth hour.`
      }`,
  };
}

/**
 * Computes the complete Canonical Kundli Report from BirthDetails.
 * This single canonical report object is consumed identically by Screen Preview, all 6 tabs,
 * Print View, and binary PDF generation.
 */
export function calculateKundli(details: BirthDetails): CanonicalKundliReport {
  validateBirthDetails(details);

  const timeUnknown = Boolean(details.timeUnknown);
  // When timeUnknown is true, use 12:00 strictly for slow/date-level planetary ephemeris reference
  // and NEVER compute or display Ascendant, houses, Bhav Chalit, or time-dependent divisions.
  const effectiveTimeStr = timeUnknown ? '12:00' : details.tob;

  const { utcDate, timeInfo } = resolveHistoricalBirthTime(
    details.dob,
    effectiveTimeStr,
    details.lat,
    details.lng,
    details.timezoneId,
    details.timezone
  );

  const normalizedDetails: BirthDetails = {
    ...details,
    tob: timeUnknown ? 'Unknown' : details.tob,
    timezoneId: timeInfo.ianaTimezone,
    timezone: timeInfo.utcOffsetHours,
  };

  const astroTime = Astronomy.MakeTime(utcDate);
  const lahiriAyanamsha = calculateLahiriAyanamsha(astroTime);
  const kpAyanamsha = calculateKpAyanamsha(astroTime);

  // 1. Real Astronomical Planetary Positions (VSOP87 + ELP2000 + Mean Node)
  const rawPlanets = computeAllPlanetsEphemeris(utcDate);

  // 2. Real Sunrise & Sunset for Birth Date and Location
  const { sunriseUtc, sunsetUtc } = computeSunriseSunset(
    details.dob,
    details.lat,
    details.lng,
    timeInfo.utcOffsetHours
  );
  const sunriseStr = sunriseUtc ? formatLocalTimeInZone(sunriseUtc, timeInfo.ianaTimezone) : 'Unavailable (Polar Day/Night)';
  const sunsetStr = sunsetUtc ? formatLocalTimeInZone(sunsetUtc, timeInfo.ianaTimezone) : 'Unavailable (Polar Day/Night)';
  const civilWeekdayIdx = getLocalWeekdayIndex(utcDate, timeInfo.ianaTimezone);

  // 3. Ascendant, Midheaven & Placidus Cusps (ONLY when birth time is known!)
  let ascSidereal: number | null = null;
  let mcSidereal: number | null = null;
  let ascSignIndex: number | null = null;
  let placidusTropical: number[] | null = null;

  if (!timeUnknown) {
    const angles = computeAngles(utcDate, details.lat, details.lng);
    ascSidereal = normalize360(angles.ascTropical - lahiriAyanamsha);
    mcSidereal = normalize360(angles.mcTropical - lahiriAyanamsha);
    ascSignIndex = Math.floor(ascSidereal / 30) % 12;

    const placidus = computePlacidusCuspsTropical(utcDate, details.lat, details.lng);
    placidusTropical = placidus ? placidus.cusps : null;
  }

  // 4. Vedic Lahiri Planetary Positions (Whole Sign House System)
  const planets = buildVedicPlanets(rawPlanets, lahiriAyanamsha, ascSignIndex);
  const sunPlanet = planets.find(p => p.name === 'Sun')!;
  const moonPlanet = planets.find(p => p.name === 'Moon')!;

  // 5. Transit Positions (for Transit Chart & Sade Sati)
  const transitDateObj = details.transitDate
    ? new Date(`${details.transitDate}T12:00:00Z`)
    : new Date();
  const transitDateIso = transitDateObj.toISOString().slice(0, 10);
  const transitAstroTime = Astronomy.MakeTime(transitDateObj);
  const transitAyanamsha = calculateLahiriAyanamsha(transitAstroTime);
  const rawTransitPlanets = computeAllPlanetsEphemeris(transitDateObj);
  const transitPositions = buildVedicPlanets(rawTransitPlanets, transitAyanamsha, ascSignIndex);

  // 6. Ascendant Object
  const ascSignObj = ascSignIndex !== null ? ZODIAC_SIGNS[ascSignIndex] : null;
  const ascNakObj = ascSidereal !== null ? getNakshatraInfo(ascSidereal) : null;
  const ascendant = {
    available: !timeUnknown && ascSignObj !== null,
    sign: ascSignObj ? ascSignObj.en : 'Unavailable (Birth Time Unknown)',
    hindiSign: ascSignObj ? ascSignObj.hi : 'अनुपलब्ध',
    signIndex: ascSignIndex,
    degree: ascSidereal !== null ? formatDegreeDM(ascSidereal) : '—',
    siderealLongitude: ascSidereal !== null ? Number(ascSidereal.toFixed(6)) : null,
    lord: ascSignObj ? ascSignObj.lord : 'Unavailable',
    nakshatra: ascNakObj ? ascNakObj.name : 'Unavailable',
    pada: ascNakObj ? ascNakObj.pada : null,
  };

  // 7. Panchang & Avakhada
  const panchang = calculatePanchang(
    sunPlanet.siderealLongitude,
    moonPlanet.siderealLongitude,
    utcDate,
    sunriseUtc,
    sunsetUtc,
    sunriseStr,
    sunsetStr,
    civilWeekdayIdx,
    ascendant.available ? ascendant.sign : undefined,
    ascendant.available ? ascendant.lord : undefined,
    timeUnknown
  );

  const avakhada = calculateAvakhada(
    moonPlanet.siderealLongitude,
    moonPlanet.house,
    timeUnknown
  );

  // 8. All 16 Divisional Charts (D1–D60)
  const { divisionalCharts, divisionalChartDetails } = buildAllDivisionalCharts(planets, ascSidereal);

  // 9. KP Astrology System (Separate KP Ayanamsha + Placidus Cusps + Sub/Sub-Sub Lords)
  const kpOutput = calculateKpSystem(
    rawPlanets,
    kpAyanamsha,
    placidusTropical,
    panchang.vaaraLord,
    timeUnknown
  );

  // 10. Parashari Ashtakvarga (7 BAVs + SAV)
  const ashtakvarga = calculateAshtakvarga(planets, ascSignIndex);

  // 11. Shadbala & Bhavbala
  const strength = calculateShadbalaAndBhavbala(
    planets,
    rawPlanets,
    ascSidereal,
    mcSidereal,
    utcDate,
    sunriseUtc,
    sunsetUtc,
    panchang.vaaraLord,
    timeUnknown
  );

  // 12. Vimshottari & Yogini Dashas
  const vimshottari = calculateVimshottariDasha(
    moonPlanet.siderealLongitude,
    utcDate,
    transitDateObj,
    timeInfo.ianaTimezone
  );
  const yoginiDashas = calculateYoginiDasha(
    moonPlanet.siderealLongitude,
    utcDate,
    transitDateObj,
    timeInfo.ianaTimezone
  );

  // 13. Unknown Time Lunar Range Analysis
  const unknownTimeLimitations: UnknownTimeLimitations = timeUnknown
    ? analyzeUnknownTimeLunarRange(
        details.dob,
        details.lat,
        details.lng,
        details.timezoneId,
        details.timezone
      )
    : {
        isTimeUnknown: false,
        moonSignChangesDuringDay: false,
        moonSignRange: [moonPlanet.sign],
        moonNakshatraChangesDuringDay: false,
        moonNakshatraRange: [moonPlanet.nakshatra],
        unavailableFeatures: [],
        explanation: 'Exact birth time provided; all time-dependent Vedic and KP calculations are enabled.',
      };

  // 14. Yogas, Doshas & 3-Section Personalized Free Report
  const yogas = detectYogas(planets, ascSignIndex, timeUnknown);
  const doshas = detectDoshas(planets, transitPositions, ascSignIndex, timeUnknown, transitDateIso);
  const { freeReport, housePredictions } = buildFreeReport(
    planets,
    ascSignIndex,
    divisionalChartDetails.D9,
    yogas,
    doshas,
    vimshottari.currentMahadasha,
    vimshottari.currentAntardasha,
    timeUnknown
  );

  const primaryGem = freeReport.remedies.gemstones[0];

  return {
    id: `kundli_${details.dob.replace(/-/g, '')}_${Math.round(timeInfo.julianDayUT * 100)}`,
    generatedAt: new Date().toISOString(),
    birthDetails: normalizedDetails,
    details: normalizedDetails,
    timeInfo,
    unknownTimeLimitations,
    panchang,
    avakhada,
    planetaryPositions: planets,
    transitPositions,
    ascendant,
    moonSign: moonPlanet.sign,
    sunSign: sunPlanet.sign,
    d1Chart: divisionalCharts.D1,
    d9Chart: divisionalCharts.D9,
    divisionalCharts,
    divisionalChartDetails,
    savBindus: ashtakvarga.savBindus,
    savTotal: ashtakvarga.savTotal,
    savBySign: ashtakvarga.savBySign,
    bavBindus: ashtakvarga.bavBindus,
    bavTotals: ashtakvarga.bavTotals,
    ashtakvargaMeta: ashtakvarga.meta,
    kpRulingPlanets: kpOutput.kpRulingPlanets,
    kpPlanets: kpOutput.kpPlanets,
    kpCusps: kpOutput.kpCusps,
    kpSignificators: kpOutput.kpSignificators,
    bhavChalit: kpOutput.bhavChalit,
    kpUnavailableReason: kpOutput.unavailableReason,
    currentMahadasha: vimshottari.currentMahadasha,
    currentAntardasha: vimshottari.currentAntardasha,
    mahadashas: vimshottari.mahadashas,
    yoginiDashas,
    dasha: {
      currentMahadasha: vimshottari.currentMahadasha,
      currentAntardasha: vimshottari.currentAntardasha,
      dashaBalanceAtBirth: vimshottari.balanceDescription,
      mahadashas: vimshottari.mahadashas,
      yoginiDashas,
      approximateDueToUnknownTime: timeUnknown,
      note: timeUnknown
        ? unknownTimeLimitations.explanation
        : undefined,
    },
    shadbala: strength.shadbala,
    bavbala: strength.bavbala,
    strengthUnavailableReason: strength.unavailableReason,
    yogas,
    doshas,
    freeReport,
    predictions: {
      personality: freeReport.general.personality,
      career: freeReport.general.career,
      finance: freeReport.general.finance,
      relationships: freeReport.general.marriageAndRelationships,
      health: freeReport.general.generalWellBeing,
      spirituality: freeReport.general.dashaPredictions,
    },
    housePredictions,
    remedies: {
      gemstone: primaryGem.available ? `${primaryGem.gemstone} (${primaryGem.rulingPlanet})` : primaryGem.gemstone,
      rudraksha: `${freeReport.remedies.rudraksha.mukhi} (${freeReport.remedies.rudraksha.rulingPlanet})`,
      mantra: freeReport.remedies.rudraksha.mantra,
      charity: freeReport.remedies.rudraksha.traditionalBasis,
    },
    metadata: {
      engineName: 'ASTRO MILAAN Astronomical Vedic & KP Ephemeris Engine',
      engineVersion: '4.0.0',
      ephemerisLibrary: 'astronomy-engine (Don Cross)',
      ephemerisLicense: 'MIT License (commercial-use compatible; Swiss Ephemeris AGPLv3/commercial license not required)',
      ephemerisModel: 'VSOP87 (Planets) + ELP-2000/Chapront (Moon) + IAU 2000B Nutation/Precession',
      nodeConvention: 'Mean Node (IAU/Meeus Ch. 47)',
      ayanamsha: 'Lahiri / Chitrapaksha (IAU P03 + True Nutation)',
      lahiriAyanamshaDeg: Number(lahiriAyanamsha.toFixed(6)),
      kpAyanamsha: 'Krishnamurti (KP Standard, SE_SIDM_KRISHNAMURTI + True Nutation)',
      kpAyanamshaDeg: Number(kpAyanamsha.toFixed(6)),
      vedicHouseSystem: 'Whole Sign (Rashi Bhava)',
      kpHouseSystem: 'Placidus Semi-Arc Trisection (KP)',
      dashaYearLengthDays: DASHA_YEAR_DAYS,
      calculatedAt: new Date().toISOString(),
      ianaTimezone: timeInfo.ianaTimezone,
      timeZoneUsed: timeInfo.utcOffsetHours,
      utcIso: timeInfo.utcIso,
      julianDay: timeInfo.julianDayUT,
      julianDayTT: timeInfo.julianDayTT,
      transitDateUsed: transitDateIso,
      calculationAccuracyTolerance: '±1 arcminute vs JPL Horizons / USNO NOVAS C3.1 for geocentric planetary longitudes',
    },
  };
}
