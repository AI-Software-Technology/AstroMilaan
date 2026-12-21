/**
 * ASTRO MILAAN - Krishnamurti Paddhati (KP) Astrology Engine
 * Uses separate KP Ayanamsha (SE_SIDM_KRISHNAMURTI), Placidus House Cusps,
 * exact Vimshottari-proportional Star Lord, Sub-Lord, and Sub-Sub-Lord divisions,
 * Bhav Chalit placement, 4-level KP Significators, and KP Ruling Planets.
 */
import { normalize360, formatDegreeDMS, RawPlanetEphemeris } from './ephemeris';
import { getZodiacSign, getNakshatraInfo } from './vedic';
import { BhavChalitRow, KpCuspRow, KpPlanetRow, KpSignificatorRow } from './types';

export const VIMSHOTTARI_ORDER = [
  { planet: 'Ketu', years: 7 },
  { planet: 'Venus', years: 20 },
  { planet: 'Sun', years: 6 },
  { planet: 'Moon', years: 10 },
  { planet: 'Mars', years: 7 },
  { planet: 'Rahu', years: 18 },
  { planet: 'Jupiter', years: 16 },
  { planet: 'Saturn', years: 19 },
  { planet: 'Mercury', years: 17 },
] as const;

const TOTAL_VIMSHOTTARI_YEARS = 120;
const NAKSHATRA_SPAN_DEG = 360 / 27; // 13° 20' = 13.3333333333°

/**
 * Computes exact KP Sign Lord, Star (Nakshatra) Lord, Sub-Lord, and Sub-Sub-Lord
 * for any KP sidereal longitude (0..360°) using exact Vimshottari proportional arc division.
 */
export function computeKpLordsForLongitude(kpLongitude: number) {
  const lon = normalize360(kpLongitude);
  const sign = getZodiacSign(lon);
  const nak = getNakshatraInfo(lon);
  const offsetInNak = lon - nak.index * NAKSHATRA_SPAN_DEG;

  // Star lord starting index in Vimshottari order (Ashwini=0 -> Ketu=0, Bharani=1 -> Venus=1, etc.)
  const starLordIdx = nak.index % 9;

  // Find Sub-Lord proportionally within the 13°20' Nakshatra span
  let accumSub = 0;
  let subLordIdx = starLordIdx;
  let subStart = 0;
  let subSpan = 0;

  for (let i = 0; i < 9; i++) {
    const idx = (starLordIdx + i) % 9;
    const span = (VIMSHOTTARI_ORDER[idx].years / TOTAL_VIMSHOTTARI_YEARS) * NAKSHATRA_SPAN_DEG;
    if (offsetInNak < accumSub + span || i === 8) {
      subLordIdx = idx;
      subStart = accumSub;
      subSpan = span;
      break;
    }
    accumSub += span;
  }

  // Find Sub-Sub-Lord proportionally within the Sub span
  const offsetInSub = Math.max(0, offsetInNak - subStart);
  let accumSubSub = 0;
  let subSubLordIdx = subLordIdx;

  for (let i = 0; i < 9; i++) {
    const idx = (subLordIdx + i) % 9;
    const span = (VIMSHOTTARI_ORDER[idx].years / TOTAL_VIMSHOTTARI_YEARS) * subSpan;
    if (offsetInSub < accumSubSub + span || i === 8) {
      subSubLordIdx = idx;
      break;
    }
    accumSubSub += span;
  }

  return {
    sign: sign.en,
    signLord: sign.lord,
    star: nak.name,
    starLord: nak.lord,
    subLord: VIMSHOTTARI_ORDER[subLordIdx].planet,
    subSubLord: VIMSHOTTARI_ORDER[subSubLordIdx].planet,
  };
}

/**
 * Determines which Placidus house (1..12) a KP longitude occupies.
 * A planet occupies house H (1-based) if its longitude falls in the forward arc [cusp[H-1], cusp[H%12]).
 */
export function findPlacidusHouseForLongitude(kpLongitude: number, kpCuspLongitudes: number[]): number {
  const lon = normalize360(kpLongitude);
  for (let i = 0; i < 12; i++) {
    const start = normalize360(kpCuspLongitudes[i]);
    const end = normalize360(kpCuspLongitudes[(i + 1) % 12]);
    if (start < end) {
      if (lon >= start && lon < end) return i + 1;
    } else {
      // Wraps across 360° -> 0°
      if (lon >= start || lon < end) return i + 1;
    }
  }
  return 1;
}

export interface KpCalculationOutput {
  kpPlanets: KpPlanetRow[];
  kpCusps: KpCuspRow[];
  kpSignificators: KpSignificatorRow[];
  bhavChalit: BhavChalitRow[];
  kpRulingPlanets: {
    available: boolean;
    ascSignLord: string;
    ascStarLord: string;
    ascSubLord: string;
    moonSignLord: string;
    moonStarLord: string;
    moonSubLord: string;
    dayLord: string;
    note?: string;
  };
  unavailableReason?: string;
}

/**
 * Full KP Engine computation using separate KP Ayanamsha and Tropical Placidus Cusps.
 */
export function calculateKpSystem(
  rawPlanets: RawPlanetEphemeris[],
  kpAyanamsha: number,
  placidusCuspsTropical: number[] | null,
  vaaraLord: string,
  timeUnknown: boolean
): KpCalculationOutput {
  const cuspsAvailable = !timeUnknown && placidusCuspsTropical !== null && placidusCuspsTropical.length === 12;

  const kpCuspLongitudes = cuspsAvailable
    ? placidusCuspsTropical!.map(c => normalize360(c - kpAyanamsha))
    : [];

  const kpCusps: KpCuspRow[] = cuspsAvailable
    ? kpCuspLongitudes.map((lon, idx) => {
        const lords = computeKpLordsForLongitude(lon);
        return {
          cuspNumber: idx + 1,
          kpLongitude: Number(lon.toFixed(6)),
          degree: formatDegreeDMS(lon),
          sign: lords.sign,
          signLord: lords.signLord,
          star: lords.star,
          starLord: lords.starLord,
          subLord: lords.subLord,
          subSubLord: lords.subSubLord,
        };
      })
    : [];

  const kpPlanets: KpPlanetRow[] = rawPlanets.map(raw => {
    const kpLon = normalize360(raw.tropicalLongitude - kpAyanamsha);
    const lords = computeKpLordsForLongitude(kpLon);
    const cusp = cuspsAvailable ? findPlacidusHouseForLongitude(kpLon, kpCuspLongitudes) : null;
    return {
      planet: raw.name,
      kpLongitude: Number(kpLon.toFixed(6)),
      degree: formatDegreeDMS(kpLon),
      cusp,
      sign: lords.sign,
      signLord: lords.signLord,
      star: lords.star,
      starLord: lords.starLord,
      subLord: lords.subLord,
      subSubLord: lords.subSubLord,
      isRetrograde: raw.isRetrograde,
    };
  });

  // Bhav Chalit (Placidus cusp occupancy)
  const bhavChalit: BhavChalitRow[] = cuspsAvailable
    ? kpCusps.map(c => ({
        house: c.cuspNumber,
        cuspDegree: c.degree,
        cuspSign: c.sign,
        planets: kpPlanets.filter(p => p.cusp === c.cuspNumber).map(p => p.planet),
      }))
    : [];

  // 4-Level KP House Significators
  const kpSignificators: KpSignificatorRow[] = cuspsAvailable
    ? kpCusps.map(c => {
        const occupants = kpPlanets.filter(p => p.cusp === c.cuspNumber).map(p => p.planet);
        const levelA = kpPlanets
          .filter(p => occupants.includes(p.starLord))
          .map(p => p.planet);
        const levelB = occupants;
        const cuspLord = c.signLord;
        const levelC = kpPlanets
          .filter(p => p.starLord === cuspLord)
          .map(p => p.planet);
        const levelD = [cuspLord];

        const uniqueAll = Array.from(new Set([...levelA, ...levelB, ...levelC, ...levelD]));
        return {
          house: c.cuspNumber,
          levelA,
          levelB,
          levelC,
          levelD,
          allSignificators: uniqueAll,
        };
      })
    : [];

  const moonKp = kpPlanets.find(p => p.planet === 'Moon')!;
  const ascCusp = cuspsAvailable ? kpCusps[0] : null;

  let unavailableReason: string | undefined;
  if (timeUnknown) {
    unavailableReason =
      'KP Placidus house cusps, Ascendant ruling planets, Bhav Chalit, and house significators require an exact birth time and are withheld when birth time is unknown.';
  } else if (!placidusCuspsTropical) {
    unavailableReason =
      'Placidus house cusps are mathematically undefined for polar latitudes (|latitude| >= 66.5°).';
  }

  return {
    kpPlanets,
    kpCusps,
    kpSignificators,
    bhavChalit,
    kpRulingPlanets: {
      available: cuspsAvailable,
      ascSignLord: ascCusp ? ascCusp.signLord : 'Unavailable',
      ascStarLord: ascCusp ? ascCusp.starLord : 'Unavailable',
      ascSubLord: ascCusp ? ascCusp.subLord : 'Unavailable',
      moonSignLord: moonKp.signLord,
      moonStarLord: moonKp.starLord,
      moonSubLord: moonKp.subLord,
      dayLord: vaaraLord,
      note: unavailableReason,
    },
    unavailableReason,
  };
}
