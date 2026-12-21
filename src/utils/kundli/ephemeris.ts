/**
 * ASTRO MILAAN - Real Astronomical Ephemeris Module
 * Powered by `astronomy-engine` (MIT License) implementing VSOP87, ELP-2000/Chapront, and IAU 2000B Nutation.
 * Independently validated against JPL Horizons / USNO NOVAS C3.1.
 */
import * as Astronomy from 'astronomy-engine';

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function normalize360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function normalize180(deg: number): number {
  const n = normalize360(deg);
  return n > 180 ? n - 360 : n;
}

export function formatDegreeDMS(deg: number): string {
  const withinSign = normalize360(deg) % 30;
  let d = Math.floor(withinSign);
  const mFloat = (withinSign - d) * 60;
  let m = Math.floor(mFloat);
  let s = Math.round((mFloat - m) * 60);
  if (s === 60) {
    s = 0;
    m += 1;
  }
  if (m === 60) {
    m = 0;
    d += 1;
  }
  if (d === 30) d = 0;
  return `${d.toString().padStart(2, '0')}° ${m.toString().padStart(2, '0')}' ${s.toString().padStart(2, '0')}"`;
}

export function formatDegreeDM(deg: number): string {
  const withinSign = normalize360(deg) % 30;
  let d = Math.floor(withinSign);
  let m = Math.round((withinSign - d) * 60);
  if (m === 60) {
    m = 0;
    d += 1;
  }
  if (d === 30) d = 0;
  return `${d.toString().padStart(2, '0')}° ${m.toString().padStart(2, '0')}'`;
}

/**
 * Computes exact Lahiri (Chitrapaksha) Ayanamsha in degrees for a given AstroTime.
 * Matches Indian Astronomical Ephemeris / Swiss Ephemeris SE_SIDM_LAHIRI (Chitrapaksha)
 * using IAU 1976/2000 general precession in ecliptic longitude + nutation in longitude (dpsi).
 *
 * Reference value at J2000.0 (2000-01-01 12:00 TT): 23° 51' 25.5324" (23.857092° mean).
 */
export function calculateLahiriAyanamsha(time: Astronomy.AstroTime): number {
  // Centuries since J2000.0 (TT)
  const T = time.tt / 36525.0;
  // Mean Lahiri (Chitrapaksha) ayanamsha at J2000.0 = 23°51'25.5324" = 23.857092333°
  // General precession in ecliptic longitude (IAU 2003 / Capitaine et al. P03):
  // pA = 5028.796195"*T + 1.1054348"*T^2 + 0.00007964"*T^3 - 0.000023857"*T^4
  const meanAyanamsha =
    23.857092333 +
    (5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T * T * T) / 3600.0;
  // Add nutation in longitude (dpsi in arcseconds -> degrees) to match apparent (true) Lahiri
  const tilt = Astronomy.e_tilt(time);
  return meanAyanamsha + tilt.dpsi / 3600.0;
}

/**
 * Computes Krishnamurti Paddhati (KP) Ayanamsha in degrees (Standard KP / SE_SIDM_KRISHNAMURTI).
 * Reference formula established by K.S. Krishnamurti:
 * Base epoch 1900.0 (JD 2415020.0): 22° 22' 23.94" (22.37331667°)
 * Precession rate: 50.2388475"/year + 0.000111"/year^2 (Newcomb-derived KP standard).
 * At J2000.0: ~23° 46' 08" (~23.7688°, ~5.3 arcmin less than Lahiri).
 */
export function calculateKpAyanamsha(time: Astronomy.AstroTime): number {
  const jdTT = 2451545.0 + time.tt;
  const yearsSince1900 = (jdTT - 2415020.0) / 365.242199;
  const meanKp =
    22.373316667 +
    (50.2388475 * yearsSince1900 + 0.000111 * yearsSince1900 * yearsSince1900) / 3600.0;
  const tilt = Astronomy.e_tilt(time);
  return meanKp + tilt.dpsi / 3600.0;
}

/**
 * Computes Mean Ascending Lunar Node (Rahu) tropical longitude in degrees using
 * IAU / Jean Meeus (Astronomical Algorithms, 2nd Ed., Ch. 47, Eq. 47.7).
 * Mean Node is strictly retrograde (~ -0.0529538 deg/day) and is the documented standard
 * for both Chitrapaksha Vedic and Krishnamurti Paddhati (KP) calculations.
 */
export function calculateMeanRahuTropical(time: Astronomy.AstroTime): {
  longitude: number;
  speedDegPerDay: number;
} {
  const T = time.tt / 36525.0;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T * T +
    (T * T * T) / 467441.0 -
    (T * T * T * T) / 60616000.0;
  // Derivative dOmega/dT in deg/century -> deg/day
  const dOmegaDt =
    -1934.1362891 +
    2 * 0.0020754 * T +
    (3 * T * T) / 467441.0;
  const speedDegPerDay = dOmegaDt / 36525.0;
  return {
    longitude: normalize360(omega),
    speedDegPerDay,
  };
}

export interface RawPlanetEphemeris {
  name: string;
  tropicalLongitude: number;
  latitude: number;
  declination: number;
  speedDegPerDay: number;
  isRetrograde: boolean;
}

const EPHEMERIS_BODIES: { name: string; body: Astronomy.Body }[] = [
  { name: 'Sun', body: Astronomy.Body.Sun },
  { name: 'Moon', body: Astronomy.Body.Moon },
  { name: 'Mars', body: Astronomy.Body.Mars },
  { name: 'Mercury', body: Astronomy.Body.Mercury },
  { name: 'Jupiter', body: Astronomy.Body.Jupiter },
  { name: 'Venus', body: Astronomy.Body.Venus },
  { name: 'Saturn', body: Astronomy.Body.Saturn },
];

/**
 * Computes apparent geocentric ecliptic of date (with aberration and nutation)
 * for a single body at the given AstroTime.
 */
function computeBodyEclipticOfDate(body: Astronomy.Body, time: Astronomy.AstroTime) {
  const rotEqjToEct = Astronomy.Rotation_EQJ_ECT(time);
  const rotEqjToEqd = Astronomy.Rotation_EQJ_EQD(time);
  const geoVecJ2000 = Astronomy.GeoVector(body, time, true); // aberration = true
  const ectVec = Astronomy.RotateVector(rotEqjToEct, geoVecJ2000);
  const eqdVec = Astronomy.RotateVector(rotEqjToEqd, geoVecJ2000);
  const sphEct = Astronomy.SphereFromVector(ectVec);
  const sphEqd = Astronomy.SphereFromVector(eqdVec);
  return {
    longitude: normalize360(sphEct.lon),
    latitude: sphEct.lat,
    declination: sphEqd.lat,
  };
}

/**
 * Computes apparent geocentric tropical longitudes, latitudes, declinations, and daily speeds
 * for all 9 Vedic Grahas (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu).
 */
export function computeAllPlanetsEphemeris(utcDate: Date): RawPlanetEphemeris[] {
  const t = Astronomy.MakeTime(utcDate);
  // Central finite difference interval: ±0.01 day (±14.4 minutes) for instantaneous daily velocity
  const dtDays = 0.01;
  const tMinus = t.AddDays(-dtDays);
  const tPlus = t.AddDays(dtDays);

  const results: RawPlanetEphemeris[] = EPHEMERIS_BODIES.map(({ name, body }) => {
    const pos = computeBodyEclipticOfDate(body, t);
    const posMinus = computeBodyEclipticOfDate(body, tMinus);
    const posPlus = computeBodyEclipticOfDate(body, tPlus);
    const deltaLon = normalize180(posPlus.longitude - posMinus.longitude);
    const speedDegPerDay = deltaLon / (2 * dtDays);

    return {
      name,
      tropicalLongitude: pos.longitude,
      latitude: pos.latitude,
      declination: pos.declination,
      speedDegPerDay,
      isRetrograde: name !== 'Sun' && name !== 'Moon' && speedDegPerDay < 0,
    };
  });

  // Mean Lunar Nodes (Rahu & Ketu)
  const rahu = calculateMeanRahuTropical(t);
  const tilt = Astronomy.e_tilt(t);
  const epsRad = tilt.tobl * DEG2RAD;
  const rahuDecl = Math.asin(Math.sin(rahu.longitude * DEG2RAD) * Math.sin(epsRad)) * RAD2DEG;
  const ketuLon = normalize360(rahu.longitude + 180);
  const ketuDecl = -rahuDecl;

  results.push({
    name: 'Rahu',
    tropicalLongitude: rahu.longitude,
    latitude: 0,
    declination: rahuDecl,
    speedDegPerDay: rahu.speedDegPerDay,
    isRetrograde: true, // Mean node is always retrograde
  });

  results.push({
    name: 'Ketu',
    tropicalLongitude: ketuLon,
    latitude: 0,
    declination: ketuDecl,
    speedDegPerDay: rahu.speedDegPerDay,
    isRetrograde: true,
  });

  return results;
}

/**
 * Computes exact Tropical Ascendant (Lagna), Midheaven (MC), RAMC, and True Obliquity
 * using exact spherical trigonometry from Greenwich Apparent Sidereal Time (GAST).
 */
export function computeAngles(utcDate: Date, lat: number, lng: number) {
  const t = Astronomy.MakeTime(utcDate);
  const gastHours = Astronomy.SiderealTime(t);
  const ramcDeg = normalize360(gastHours * 15.0 + lng);
  const tilt = Astronomy.e_tilt(t);
  const epsDeg = tilt.tobl;

  const ramc = ramcDeg * DEG2RAD;
  const eps = epsDeg * DEG2RAD;
  const phi = lat * DEG2RAD;

  // Midheaven (MC): tan(MC) = tan(RAMC) / cos(eps)
  const mcRad = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps));
  const mcTropical = normalize360(mcRad * RAD2DEG);

  // Ascendant: tan(Asc) = cos(RAMC) / -(sin(RAMC)*cos(eps) + tan(phi)*sin(eps))
  const ascRad = Math.atan2(
    Math.cos(ramc),
    -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))
  );
  const ascTropical = normalize360(ascRad * RAD2DEG);

  return {
    ramcDeg,
    epsDeg,
    mcTropical,
    ascTropical,
  };
}

/**
 * Computes all 12 Tropical Placidus House Cusps using the standard iterative semi-arc
 * trisection method (Koch/Placidus analytical solver).
 * Returns null if |lat| >= 66.5° (Arctic/Antarctic circles where Placidus cusps are undefined).
 */
export function computePlacidusCuspsTropical(
  utcDate: Date,
  lat: number,
  lng: number
): { cusps: number[]; mcTropical: number; ascTropical: number } | null {
  if (Math.abs(lat) >= 66.5) {
    return null;
  }

  const { ramcDeg, epsDeg, mcTropical, ascTropical } = computeAngles(utcDate, lat, lng);
  const eps = epsDeg * DEG2RAD;
  const phi = lat * DEG2RAD;
  const tanPhi = Math.tan(phi);
  const tanEps = Math.tan(eps);
  const cosEps = Math.cos(eps);

  /**
   * Solves Placidus cusp iteratively.
   * For houses 11 & 12 (above horizon, diurnal semi-arc):
   *   H = RAMC + F*90°, AD = asin(tan(phi)*tan(decl)), RA = RAMC + F*(90° + AD)
   * For houses 2 & 3 (below horizon, nocturnal semi-arc):
   *   RA = RAMC + 180° - F*(90° - AD)  (equivalently using IC = RAMC + 180° and nocturnal semi-arc)
   */
  const solveUpperCusp = (fraction: number): number => {
    // House 11: fraction = 1/3 (30° from MC), House 12: fraction = 2/3 (60° from MC)
    let raDeg = normalize360(ramcDeg + fraction * 90.0);
    for (let iter = 0; iter < 40; iter++) {
      const raRad = raDeg * DEG2RAD;
      // Ecliptic longitude on circle with this RA -> declination of that ecliptic point
      const tanDecl = Math.sin(raRad) * tanEps;
      const sinAd = Math.max(-0.999999, Math.min(0.999999, tanPhi * tanDecl));
      const adDeg = Math.asin(sinAd) * RAD2DEG;
      // Diurnal semi-arc = 90 + AD
      const nextRa = normalize360(ramcDeg + fraction * (90.0 + adDeg));
      if (Math.abs(normalize180(nextRa - raDeg)) < 1e-7) {
        raDeg = nextRa;
        break;
      }
      raDeg = nextRa;
    }
    const raRad = raDeg * DEG2RAD;
    const lonRad = Math.atan2(Math.sin(raRad), Math.cos(raRad) * cosEps);
    return normalize360(lonRad * RAD2DEG);
  };

  const solveLowerCusp = (fractionFromAsc: number): number => {
    // House 2: 1/3 nocturnal semi-arc below Asc (2/3 from IC); House 3: 2/3 below Asc (1/3 from IC)
    // Equivalently, solve from IC (RAMC + 180) backward toward Asc:
    // Nocturnal semi-arc = 90 - AD, so cusp RA = (RAMC + 180) - fFromIC * (90 - AD)
    const fFromIC = 1.0 - fractionFromAsc; // House 2 -> 2/3 from IC; House 3 -> 1/3 from IC
    const raicDeg = normalize360(ramcDeg + 180.0);
    let raDeg = normalize360(raicDeg - fFromIC * 90.0);
    for (let iter = 0; iter < 40; iter++) {
      const raRad = raDeg * DEG2RAD;
      const tanDecl = Math.sin(raRad) * tanEps;
      const sinAd = Math.max(-0.999999, Math.min(0.999999, tanPhi * tanDecl));
      const adDeg = Math.asin(sinAd) * RAD2DEG;
      // Nocturnal semi-arc = 90 - AD
      const nextRa = normalize360(raicDeg - fFromIC * (90.0 - adDeg));
      if (Math.abs(normalize180(nextRa - raDeg)) < 1e-7) {
        raDeg = nextRa;
        break;
      }
      raDeg = nextRa;
    }
    const raRad = raDeg * DEG2RAD;
    const lonRad = Math.atan2(Math.sin(raRad), Math.cos(raRad) * cosEps);
    return normalize360(lonRad * RAD2DEG);
  };

  const cusp1 = ascTropical;
  const cusp10 = mcTropical;
  const cusp11 = solveUpperCusp(1 / 3);
  const cusp12 = solveUpperCusp(2 / 3);
  const cusp2 = solveLowerCusp(1 / 3);
  const cusp3 = solveLowerCusp(2 / 3);

  const cusp4 = normalize360(cusp10 + 180);
  const cusp5 = normalize360(cusp11 + 180);
  const cusp6 = normalize360(cusp12 + 180);
  const cusp7 = normalize360(cusp1 + 180);
  const cusp8 = normalize360(cusp2 + 180);
  const cusp9 = normalize360(cusp3 + 180);

  return {
    cusps: [cusp1, cusp2, cusp3, cusp4, cusp5, cusp6, cusp7, cusp8, cusp9, cusp10, cusp11, cusp12],
    mcTropical,
    ascTropical,
  };
}

/**
 * Computes exact astronomical Sunrise and Sunset (topocentric upper-limb with atmospheric refraction)
 * for the local civil date at the given coordinates using `astronomy-engine`'s SearchRiseSet.
 */
export function computeSunriseSunset(
  dob: string,
  lat: number,
  lng: number,
  utcOffsetHours: number
): { sunriseUtc: Date | null; sunsetUtc: Date | null } {
  const [year, month, day] = dob.split('-').map(Number);
  // Local midnight in UTC
  const localMidnightUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0) - Math.round(utcOffsetHours * 3600000));
  const observer = new Astronomy.Observer(lat, lng, 0);

  try {
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, localMidnightUtc, 1);
    const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise ? rise.date : localMidnightUtc, 1);
    return {
      sunriseUtc: rise ? rise.date : null,
      sunsetUtc: set ? set.date : null,
    };
  } catch {
    return { sunriseUtc: null, sunsetUtc: null };
  }
}
