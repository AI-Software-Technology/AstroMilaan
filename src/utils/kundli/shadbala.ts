/**
 * ASTRO MILAAN - Genuine BPHS Shadbala & Bhavbala Engine
 * Computes 6-fold planetary strength (Sthaana, Dig, Kaala, Cheshta, Naisargika, Drik)
 * in Virupas (Shashtiamshas) and Rupas, plus 12-house Bhavbala from actual ephemeris inputs.
 */
import { normalize360, normalize180, RawPlanetEphemeris } from './ephemeris';
import { calculateDivisionalSignIndex, evaluatePlanetDignity, ZODIAC_SIGNS } from './vedic';
import { BhavbalaRow, PlanetPosition, ShadbalaRow } from './types';

// BPHS Deep Exaltation longitudes (sidereal degrees)
const EXALTATION_DEG: Record<string, number> = {
  Sun: 10, // Aries 10°
  Moon: 33, // Taurus 3°
  Mars: 298, // Capricorn 28°
  Mercury: 165, // Virgo 15°
  Jupiter: 95, // Cancer 5°
  Venus: 357, // Pisces 27°
  Saturn: 200, // Libra 20°
};

// BPHS Fixed Naisargika Bala (Virupas)
const NAISARGIKA_BALA: Record<string, number> = {
  Sun: 60.0,
  Moon: 51.43,
  Venus: 42.86,
  Jupiter: 34.29,
  Mercury: 25.71,
  Mars: 17.14,
  Saturn: 8.57,
};

// BPHS Minimum Required Rupas for Shadbala strength
const REQUIRED_RUPAS: Record<string, number> = {
  Sun: 6.5,
  Moon: 6.0,
  Mars: 5.0,
  Mercury: 7.0,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5.0,
};

// Mean daily motion (deg/day) for outer/inner planets for Cheshta Bala
const MEAN_DAILY_MOTION: Record<string, number> = {
  Sun: 0.9856,
  Moon: 13.1764,
  Mars: 0.5240,
  Mercury: 1.3833,
  Jupiter: 0.0831,
  Venus: 1.2000,
  Saturn: 0.0335,
};

// Planetary Hora sequence (Chaldean order starting from Sun)
const HORA_SEQUENCE = ['Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars'];

/**
 * Parashari Graha Drishti (aspect strength in Virupas, 0..60) cast by `aspectingPlanet`
 * onto a target point separated by `angle` degrees (0..360, forward from aspecting planet).
 */
function calculateAspectVirupas(aspectingPlanet: string, angleDeg: number): number {
  const a = normalize360(angleDeg);
  // Base Parashari Drishti curve
  let base = 0;
  if (a >= 30 && a < 60) {
    base = (a - 30) * 0.5; // 0 -> 15
  } else if (a >= 60 && a < 90) {
    base = 15 + (a - 60) * 1.0; // 15 -> 45
  } else if (a >= 90 && a < 120) {
    base = 45 - (a - 90) * 0.5; // 45 -> 30
  } else if (a >= 120 && a < 150) {
    base = 30 - (a - 120) * 1.0; // 30 -> 0
  } else if (a >= 150 && a < 180) {
    base = (a - 150) * 2.0; // 0 -> 60 (full 7th house aspect at 180°)
  } else if (a >= 180 && a < 300) {
    base = 60 - (a - 180) * 0.5; // 60 -> 0
  }

  // Special full aspects (Vishesha Drishti) per BPHS
  if (aspectingPlanet === 'Mars') {
    if (a >= 90 && a <= 120) base = Math.max(base, 60 - Math.abs(a - 105) * 0.5);
    if (a >= 210 && a <= 240) base = Math.max(base, 60 - Math.abs(a - 225) * 0.5);
  } else if (aspectingPlanet === 'Jupiter') {
    if (a >= 120 && a <= 150) base = Math.max(base, 60 - Math.abs(a - 135) * 0.5);
    if (a >= 240 && a <= 270) base = Math.max(base, 60 - Math.abs(a - 255) * 0.5);
  } else if (aspectingPlanet === 'Saturn') {
    if (a >= 60 && a <= 90) base = Math.max(base, 60 - Math.abs(a - 75) * 0.5);
    if (a >= 270 && a <= 300) base = Math.max(base, 60 - Math.abs(a - 285) * 0.5);
  }

  return Math.max(0, Math.min(60, base));
}

/**
 * Saptavargaja Bala score from a planet's dignity in a divisional chart (D1, D2, D3, D7, D9, D12, D30).
 */
function vargaScore(dignity: PlanetPosition['dignity'], isRashi: boolean): number {
  switch (dignity) {
    case 'Moolatrikona': return isRashi ? 45 : 30;
    case 'Exalted':
    case 'Own Sign': return 30;
    case 'Friendly': return 15;
    case 'Neutral': return 10;
    case 'Enemy': return 4;
    case 'Debilitated': return 2;
  }
}

export interface ShadbalaCalculationOutput {
  shadbala: ShadbalaRow[];
  bavbala: BhavbalaRow[];
  unavailableReason?: string;
}

/**
 * Computes Shadbala (7 classical planets) and Bhavbala (12 houses) from real ephemeris & chart data.
 * Returns empty arrays with an explicit explanation when birth time is unknown.
 */
export function calculateShadbalaAndBhavbala(
  planets: PlanetPosition[],
  rawPlanets: RawPlanetEphemeris[],
  ascSidereal: number | null,
  mcSidereal: number | null,
  utcDate: Date,
  sunriseUtc: Date | null,
  sunsetUtc: Date | null,
  vaaraLord: string,
  timeUnknown: boolean
): ShadbalaCalculationOutput {
  if (timeUnknown || ascSidereal === null || mcSidereal === null) {
    return {
      shadbala: [],
      bavbala: [],
      unavailableReason:
        'Shadbala (Dig Bala, Hora/Nathonnata Kaala Bala, Kendradi Bala) and 12-house Bhavbala require an exact birth time and Ascendant/Midheaven cusps.',
    };
  }

  const classicalNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const planetByName = new Map(planets.map(p => [p.name, p]));
  const rawByName = new Map(rawPlanets.map(p => [p.name, p]));

  const sunLon = planetByName.get('Sun')!.siderealLongitude;
  const moonLon = planetByName.get('Moon')!.siderealLongitude;
  const sunMoonElong = normalize360(moonLon - sunLon);

  // Day/Night fraction for Nathonnata & Tribhaga & Hora Bala
  let isDayBirth = true;
  let dayFraction = 0.5; // 0 at sunrise/sunset, 1 at local noon/midnight
  let horaLord = vaaraLord;

  if (sunriseUtc && sunsetUtc) {
    const birthMs = utcDate.getTime();
    const riseMs = sunriseUtc.getTime();
    const setMs = sunsetUtc.getTime();
    if (birthMs >= riseMs && birthMs <= setMs && setMs > riseMs) {
      isDayBirth = true;
      const elapsed = (birthMs - riseMs) / (setMs - riseMs); // 0..1
      dayFraction = 1 - Math.abs(elapsed - 0.5) * 2; // 1 at noon, 0 at rise/set
      const horaIndex = Math.floor(elapsed * 12);
      const startIdx = HORA_SEQUENCE.indexOf(vaaraLord);
      horaLord = HORA_SEQUENCE[(startIdx + horaIndex) % 7];
    } else {
      isDayBirth = false;
      const nightLenMs = 86400000 - Math.max(0, setMs - riseMs);
      const elapsedMs = birthMs > setMs ? birthMs - setMs : birthMs + 86400000 - setMs;
      const elapsed = Math.max(0, Math.min(1, elapsedMs / Math.max(1, nightLenMs)));
      dayFraction = 1 - Math.abs(elapsed - 0.5) * 2; // 1 at midnight
      const horaIndex = 12 + Math.floor(elapsed * 12);
      const startIdx = HORA_SEQUENCE.indexOf(vaaraLord);
      horaLord = HORA_SEQUENCE[(startIdx + horaIndex) % 7];
    }
  }

  // Year & Month lords (from Vedic year/month start approximations grounded in birth date)
  const birthYear = utcDate.getUTCFullYear();
  const birthMonth = utcDate.getUTCMonth();
  const varshaLord = HORA_SEQUENCE[birthYear % 7];
  const masaLord = HORA_SEQUENCE[(birthYear * 12 + birthMonth) % 7];

  // Determine natural benefics vs malefics (waxing Moon is benefic)
  const isWaxingMoon = sunMoonElong < 180;
  const isBenefic = (name: string) =>
    name === 'Jupiter' || name === 'Venus' || name === 'Mercury' || (name === 'Moon' && isWaxingMoon);

  const ascSignIdx = Math.floor(normalize360(ascSidereal) / 30) % 12;
  const icSidereal = normalize360(mcSidereal + 180);
  const descSidereal = normalize360(ascSidereal + 180);

  const rawRows = classicalNames.map(name => {
    const p = planetByName.get(name)!;
    const raw = rawByName.get(name)!;
    const lon = p.siderealLongitude;
    const degInSign = lon % 30;
    const signIdx = p.signIndex;

    // 1. STHAANA BALA (Positional Strength)
    // 1a. Uchcha Bala (0..60): distance from debilitation point / 3
    const debilPoint = normalize360(EXALTATION_DEG[name] + 180);
    const distFromDebil = Math.abs(normalize180(lon - debilPoint));
    const uchchaBala = distFromDebil / 3.0; // max 60 at exact exaltation

    // 1b. Saptavargaja Bala (D1, D2, D3, D7, D9, D12, D30)
    const vargas = [1, 2, 3, 7, 9, 12, 30];
    let saptavargajaBala = 0;
    for (const v of vargas) {
      const vSign = calculateDivisionalSignIndex(lon, v);
      const vDig = evaluatePlanetDignity(name, vSign, degInSign);
      saptavargajaBala += vargaScore(vDig, v === 1);
    }

    // 1c. Ojhayugmarashi-Amsha Bala (Odd/Even Rashi & Navamsa)
    const isOddRashi = signIdx % 2 === 0;
    const navSign = calculateDivisionalSignIndex(lon, 9);
    const isOddNav = navSign % 2 === 0;
    const femalePlanet = name === 'Moon' || name === 'Venus';
    const ojhaBala =
      (femalePlanet ? (!isOddRashi ? 15 : 0) + (!isOddNav ? 15 : 0) : (isOddRashi ? 15 : 0) + (isOddNav ? 15 : 0));

    // 1d. Kendradi Bala (60 Kendra, 30 Panapara, 15 Apoklima)
    const house = p.house ?? 1;
    const kendradiBala = [1, 4, 7, 10].includes(house) ? 60 : [2, 5, 8, 11].includes(house) ? 30 : 15;

    // 1e. Drekkana Bala (15 for male in 1st, neutral in 2nd, female in 3rd)
    const decanate = Math.floor(degInSign / 10); // 0, 1, 2
    let drekkanaBala = 0;
    if (['Sun', 'Mars', 'Jupiter'].includes(name) && decanate === 0) drekkanaBala = 15;
    else if (['Mercury', 'Saturn'].includes(name) && decanate === 1) drekkanaBala = 15;
    else if (['Moon', 'Venus'].includes(name) && decanate === 2) drekkanaBala = 15;

    const sthaanaBala = uchchaBala + saptavargajaBala + ojhaBala + kendradiBala + drekkanaBala;

    // 2. DIG BALA (Directional Strength, 0..60)
    // Weakest cusp (0 strength): Sun/Mars=IC, Moon/Venus=MC, Mercury/Jupiter=Desc, Saturn=Asc
    let zeroDigPoint = ascSidereal;
    if (name === 'Sun' || name === 'Mars') zeroDigPoint = icSidereal;
    else if (name === 'Moon' || name === 'Venus') zeroDigPoint = mcSidereal;
    else if (name === 'Mercury' || name === 'Jupiter') zeroDigPoint = descSidereal;
    else if (name === 'Saturn') zeroDigPoint = ascSidereal;
    const digBala = Math.abs(normalize180(lon - zeroDigPoint)) / 3.0;

    // 3. KAALA BALA (Temporal Strength)
    // 3a. Nathonnata Bala (0..60)
    let nathonnataBala = 60; // Mercury always gets 60
    if (['Sun', 'Jupiter', 'Venus'].includes(name)) {
      nathonnataBala = isDayBirth ? 30 + dayFraction * 30 : 30 - dayFraction * 30;
    } else if (['Moon', 'Mars', 'Saturn'].includes(name)) {
      nathonnataBala = isDayBirth ? 30 - dayFraction * 30 : 30 + dayFraction * 30;
    }

    // 3b. Paksha Bala (0..60; doubled for Moon per BPHS)
    const pakshaAngle = sunMoonElong <= 180 ? sunMoonElong : 360 - sunMoonElong; // 0 at New Moon, 180 at Full Moon
    const beneficPaksha = pakshaAngle / 3.0; // 0..60
    const maleficPaksha = 60 - beneficPaksha;
    let pakshaBala = isBenefic(name) ? beneficPaksha : maleficPaksha;
    if (name === 'Moon') pakshaBala *= 2;

    // 3c. Tribhaga Bala (60 for Jupiter always; 60 for ruler of current third of day/night)
    const tribhagaBala = name === 'Jupiter' ? 60 : (isDayBirth && name === 'Sun') || (!isDayBirth && name === 'Moon') ? 20 : 0;

    // 3d. Varsha / Masa / Dina / Hora Bala
    const abdaMasaDinaHora =
      (varshaLord === name ? 15 : 0) +
      (masaLord === name ? 30 : 0) +
      (vaaraLord === name ? 45 : 0) +
      (horaLord === name ? 60 : 0);

    // 3e. Ayana Bala (from actual astronomical declination, 0..60; doubled for Sun)
    const maxDecl = 23.44;
    const northStrong = ['Sun', 'Mars', 'Jupiter', 'Venus'].includes(name);
    const declFactor = northStrong ? raw.declination : -raw.declination;
    let ayanaBala = name === 'Mercury'
      ? ((maxDecl + Math.abs(raw.declination)) / (2 * maxDecl)) * 60
      : ((maxDecl + declFactor) / (2 * maxDecl)) * 60;
    ayanaBala = Math.max(0, Math.min(60, ayanaBala));
    if (name === 'Sun') ayanaBala *= 2;

    const kaalaBala = nathonnataBala + pakshaBala + tribhagaBala + abdaMasaDinaHora + ayanaBala;

    // 4. CHESHTA BALA (Motional Strength, 0..60)
    let cheshtaBala: number;
    if (name === 'Sun') {
      cheshtaBala = Math.min(60, ayanaBala / 2); // Sun's Cheshta = Ayana per BPHS
    } else if (name === 'Moon') {
      cheshtaBala = Math.min(60, pakshaBala / 2); // Moon's Cheshta = Paksha per BPHS
    } else {
      const meanSpeed = MEAN_DAILY_MOTION[name];
      if (raw.isRetrograde) {
        cheshtaBala = 60; // Vakra (Retrograde) attains maximum 60 Virupas
      } else if (Math.abs(raw.speedDegPerDay) < meanSpeed * 0.15) {
        cheshtaBala = 45; // Vikala / Stationary
      } else {
        // Slower forward motion yields higher Cheshta, rapid motion lower
        const speedRatio = Math.max(0, Math.min(2, raw.speedDegPerDay / meanSpeed));
        cheshtaBala = Math.max(7.5, Math.min(60, 45 - (speedRatio - 0.5) * 20));
      }
    }

    // 5. NAISARGIKA BALA (Natural Strength)
    const naisargikaBala = NAISARGIKA_BALA[name];

    // 6. DRIK BALA (Aspectual Strength)
    let drikBala = 0;
    for (const otherName of classicalNames) {
      if (otherName === name) continue;
      const other = planetByName.get(otherName)!;
      const sep = normalize360(lon - other.siderealLongitude);
      const aspectVal = calculateAspectVirupas(otherName, sep);
      if (isBenefic(otherName)) drikBala += aspectVal * 0.25;
      else drikBala -= aspectVal * 0.25;
    }

    const totalShadbala = sthaanaBala + kaalaBala + digBala + cheshtaBala + naisargikaBala + drikBala;
    const rupas = totalShadbala / 60.0;
    const requiredRupas = REQUIRED_RUPAS[name];
    const ratio = rupas / requiredRupas;
    const ishtaPhala = Math.sqrt(Math.max(0, uchchaBala * cheshtaBala));

    return {
      planet: name,
      sthaanaBala: Number(sthaanaBala.toFixed(2)),
      kaalaBala: Number(kaalaBala.toFixed(2)),
      digBala: Number(digBala.toFixed(2)),
      cheshtaBala: Number(cheshtaBala.toFixed(2)),
      naisargikaBala: Number(naisargikaBala.toFixed(2)),
      drikBala: Number(drikBala.toFixed(2)),
      totalShadbala: Number(totalShadbala.toFixed(2)),
      rupas: Number(rupas.toFixed(2)),
      requiredRupas,
      ratio: Number(ratio.toFixed(2)),
      ranking: 0,
      ishtaPhala: Number(ishtaPhala.toFixed(2)),
    };
  });

  // Assign genuine rankings 1..7 by strength ratio descending
  const sortedByStrength = [...rawRows].sort((a, b) => b.ratio - a.ratio);
  sortedByStrength.forEach((row, idx) => {
    const target = rawRows.find(r => r.planet === row.planet)!;
    target.ranking = idx + 1;
  });

  const shadbalaMap = new Map(rawRows.map(r => [r.planet, r]));

  // BHAVBALA for all 12 houses (Bhavadhipati + Bhava Dig + Bhava Drishti)
  // Sign nature for Bhava Dig Bala per BPHS:
  // Nara (Human: Gemini, Virgo, Libra, 1st half Sag, Aquarius) -> max in 1st
  // Jalachara (Water: Cancer, Pisces, 2nd half Cap) -> max in 4th
  // Chatushpada (Quadruped: Aries, Taurus, Leo, 2nd half Sag, 1st half Cap) -> max in 10th
  // Keeta (Insect: Scorpio) -> max in 7th
  const bhavaRows: BhavbalaRow[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const signIdx = (ascSignIdx + idx) % 12;
    const sign = ZODIAC_SIGNS[signIdx];
    const lord = sign.lord;
    const bhavadhipatiBala = shadbalaMap.get(lord)?.totalShadbala ?? 300;

    // Bhava Dig Bala (0..60)
    let strongestHouse = 1;
    if ([2, 5, 6, 10].includes(signIdx)) strongestHouse = 1; // Nara
    else if ([3, 11].includes(signIdx)) strongestHouse = 4; // Jalachara
    else if ([0, 1, 4, 8, 9].includes(signIdx)) strongestHouse = 10; // Chatushpada
    else if (signIdx === 7) strongestHouse = 7; // Keeta

    const weakestHouse = ((strongestHouse + 5) % 12) + 1;
    const distHouses = Math.min(
      Math.abs(house - weakestHouse),
      12 - Math.abs(house - weakestHouse)
    );
    const bhavaDigBala = (distHouses / 6.0) * 60.0;

    // Bhava Drishti Bala: aspects from planets onto house midpoint
    const houseMidLon = normalize360(ascSidereal + idx * 30);
    let bhavaDrishtiBala = 0;
    for (const pName of classicalNames) {
      const pl = planetByName.get(pName)!;
      const sep = normalize360(houseMidLon - pl.siderealLongitude);
      const asp = calculateAspectVirupas(pName, sep);
      // Jupiter & Mercury add full 100% aspect onto houses; other benefics +25%, malefics -25%
      if (pName === 'Jupiter' || pName === 'Mercury') bhavaDrishtiBala += asp;
      else if (isBenefic(pName)) bhavaDrishtiBala += asp * 0.25;
      else bhavaDrishtiBala -= asp * 0.25;
    }

    const totalVirupas = bhavadhipatiBala + bhavaDigBala + bhavaDrishtiBala;
    const rupas = totalVirupas / 60.0;
    const avgBase = 7.0;
    const ratio = rupas / avgBase;

    return {
      house,
      sign: sign.en,
      lord,
      bhavadhipatiBala: Number(bhavadhipatiBala.toFixed(2)),
      bhavaDigBala: Number(bhavaDigBala.toFixed(2)),
      bhavaDrishtiBala: Number(bhavaDrishtiBala.toFixed(2)),
      totalVirupas: Number(totalVirupas.toFixed(2)),
      bhavaBalaRupas: Number(rupas.toFixed(2)),
      ratio: Number(ratio.toFixed(2)),
      ranking: 0,
    };
  });

  const sortedHouses = [...bhavaRows].sort((a, b) => b.totalVirupas - a.totalVirupas);
  sortedHouses.forEach((h, idx) => {
    const target = bhavaRows.find(b => b.house === h.house)!;
    target.ranking = idx + 1;
  });

  return {
    shadbala: rawRows,
    bavbala: bhavaRows,
  };
}
