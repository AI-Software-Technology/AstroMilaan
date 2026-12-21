/**
 * Pure canonical chart derivation helpers for ASTRO MILAAN Free Kundli.
 *
 * Every function derives graphical chart structures directly from the
 * single canonical `CanonicalKundliReport` without inventing or modifying
 * any astronomical or Vedic calculation.
 */

import {
  CanonicalKundliReport,
  DivisionalChartEntry,
} from './types';
import {
  ZODIAC_SIGNS,
  PLANET_HINDI,
} from './vedic';

export const SIGN_NAMES: string[] = ZODIAC_SIGNS.map(z => z.en);

export const PLANET_ABBR: Record<string, string> = {
  Asc: 'Asc',
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

export interface SpecialKundliChart extends DivisionalChartEntry {
  subtitle: string;
  /** Optional explicit sign number (1..12) per house for unequal cusp charts like KP Bhav Chalit. */
  houseSignNumbers?: Record<number, number>;
  /** Short badge shown inside the center of South Indian charts. */
  centerLabel?: string;
}

export interface AshtakvargaChartDataset {
  id: string;
  title: string;
  hindiTitle?: string;
  subtitle: string;
  /** Bindus indexed 1..12 (House 1..12 when Lagna known, else Sign 1..12). */
  houseBindus: Record<number, number>;
  /** Bindus indexed 0..11 (Aries=0 .. Pisces=11) for South Indian fixed-sign charts. */
  signBindus: Record<number, number>;
  total: number;
  ascendantSignIndex: number | null;
  includesLagna: boolean;
  /** Threshold at or above which a house/sign is highlighted as strong. */
  strongThreshold: number;
  /** Threshold at or above which a house/sign is considered average. */
  averageThreshold: number;
}

export const BAV_PLANET_ORDER = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

function initEmptySignMap(): Record<number, string[]> {
  const map: Record<number, string[]> = {};
  for (let s = 0; s < 12; s++) map[s] = [];
  return map;
}

function initEmptyHouseMap(): Record<number, string[]> {
  const map: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) map[h] = [];
  return map;
}

function planetToken(name: string, isRetrograde?: boolean): string {
  const abbr = PLANET_ABBR[name] || name.slice(0, 2);
  return isRetrograde && name !== 'Rahu' && name !== 'Ketu' ? `${abbr}(R)` : abbr;
}

/**
 * Moon Chart (Chandra Lagna): House 1 is the natal Moon's sidereal sign,
 * and all 9 natal planets are placed in their exact natal signs/relative houses.
 */
export function buildMoonChart(report: CanonicalKundliReport): SpecialKundliChart {
  const moonPos = report.planetaryPositions.find(p => p.name === 'Moon');
  const moonSignIndex = moonPos ? moonPos.signIndex : 0;

  const signMap = initEmptySignMap();
  const houseMap = initEmptyHouseMap();
  const planetSigns: Record<string, { sign: string; signIndex: number; house: number | null }> = {};

  for (const p of report.planetaryPositions) {
    const token = planetToken(p.name, p.isRetrograde);
    signMap[p.signIndex].push(token);
    const house = ((p.signIndex - moonSignIndex + 12) % 12) + 1;
    houseMap[house].push(token);
    planetSigns[p.name] = {
      sign: SIGN_NAMES[p.signIndex],
      signIndex: p.signIndex,
      house,
    };
  }

  return {
    code: 'MOON',
    name: 'Moon Chart (Chandra Lagna)',
    purpose: 'Emotional mind, mental tendencies, and lunar house perspective',
    subtitle: `Chandra Lagna: ${SIGN_NAMES[moonSignIndex]} (House 1 = Moon Sign)`,
    centerLabel: 'Chandra',
    ascendantSignIndex: moonSignIndex,
    ascendantSign: SIGN_NAMES[moonSignIndex],
    signMap,
    houseMap,
    planetSigns,
  };
}

/**
 * Transit Chart (Gochar): Plots the exact sidereal planetary positions on
 * `report.metadata.transitDateUsed`. When natal Lagna is known, House 1 is
 * anchored to the natal Ascendant so transit houses align with natal houses;
 * otherwise sign-only placements are preserved without fabricating an Ascendant.
 */
export function buildTransitChart(report: CanonicalKundliReport): SpecialKundliChart {
  const ascSignIndex = report.ascendant.signIndex;
  const signMap = initEmptySignMap();
  const houseMap = initEmptyHouseMap();
  const planetSigns: Record<string, { sign: string; signIndex: number; house: number | null }> = {};

  for (const tp of report.transitPositions) {
    const token = planetToken(tp.name, tp.isRetrograde);
    signMap[tp.signIndex].push(token);
    let house: number | null = null;
    if (ascSignIndex !== null) {
      house = ((tp.signIndex - ascSignIndex + 12) % 12) + 1;
      houseMap[house].push(token);
    }
    planetSigns[tp.name] = {
      sign: SIGN_NAMES[tp.signIndex],
      signIndex: tp.signIndex,
      house,
    };
  }

  return {
    code: 'GOCHAR',
    name: 'Transit Chart (Gochar)',
    purpose: `Sidereal planetary transits on ${report.metadata.transitDateUsed}`,
    subtitle: ascSignIndex !== null
      ? `Gochar on ${report.metadata.transitDateUsed} relative to Natal ${SIGN_NAMES[ascSignIndex]} Lagna`
      : `Gochar on ${report.metadata.transitDateUsed} (Sign-only; birth time unknown)`,
    centerLabel: 'Gochar',
    ascendantSignIndex: ascSignIndex,
    ascendantSign: ascSignIndex !== null ? SIGN_NAMES[ascSignIndex] : null,
    signMap,
    houseMap,
    planetSigns,
  };
}

/**
 * KP Bhav Chalit Chart: Built directly from `report.bhavChalit` and `report.kpCusps`
 * (Placidus unequal houses under KP Ayanamsha). Returns `null` when birth time is
 * unknown and Placidus cusps are unavailable.
 */
export function buildKpBhavChalitChart(report: CanonicalKundliReport): SpecialKundliChart | null {
  if (report.bhavChalit.length !== 12 || report.kpCusps.length !== 12) {
    return null;
  }

  const kpPlanetByName = new Map(report.kpPlanets.map(p => [p.planet, p]));
  const cusp1SignIdx = SIGN_NAMES.indexOf(report.kpCusps[0].sign);
  const ascSignIndex = cusp1SignIdx >= 0 ? cusp1SignIdx : report.ascendant.signIndex;

  const signMap = initEmptySignMap();
  const houseMap = initEmptyHouseMap();
  const houseSignNumbers: Record<number, number> = {};
  const planetSigns: Record<string, { sign: string; signIndex: number; house: number | null }> = {};

  for (const row of report.bhavChalit) {
    const cuspSignIdx = Math.max(0, SIGN_NAMES.indexOf(row.cuspSign));
    houseSignNumbers[row.house] = cuspSignIdx + 1;

    for (const pName of row.planets) {
      const kpMeta = kpPlanetByName.get(pName);
      const token = planetToken(pName, kpMeta?.isRetrograde);
      houseMap[row.house].push(token);

      const pSignIdx = kpMeta ? Math.max(0, SIGN_NAMES.indexOf(kpMeta.sign)) : cuspSignIdx;
      const wholeSignHouse = ascSignIndex !== null
        ? ((pSignIdx - ascSignIndex + 12) % 12) + 1
        : row.house;
      const southToken = wholeSignHouse !== row.house ? `${token}[B${row.house}]` : token;
      signMap[pSignIdx].push(southToken);
      planetSigns[pName] = {
        sign: SIGN_NAMES[pSignIdx],
        signIndex: pSignIdx,
        house: row.house,
      };
    }
  }

  return {
    code: 'KP-BHAV',
    name: 'KP Bhav Chalit Chart',
    purpose: 'Placidus unequal cusp placements under KP Ayanamsha',
    subtitle: `Cusp 1: ${report.kpCusps[0].sign} ${report.kpCusps[0].degree} • KP Ayanamsha ${report.metadata.kpAyanamshaDeg.toFixed(4)}°`,
    centerLabel: 'KP Bhav',
    ascendantSignIndex: ascSignIndex,
    ascendantSign: report.kpCusps[0].sign,
    signMap,
    houseMap,
    houseSignNumbers,
    planetSigns,
  };
}

/**
 * Derives graphical datasets for Sarvashtakavarga (SAV) and all 7 classical
 * Bhinna Ashtakavarga (BAV) charts directly from canonical report values.
 */
export function buildAshtakvargaCharts(report: CanonicalKundliReport): {
  sav: AshtakvargaChartDataset;
  bavList: AshtakvargaChartDataset[];
} {
  const includesLagna = report.ashtakvargaMeta.includesLagna;
  const ascSignIndex = includesLagna ? report.ascendant.signIndex : null;

  const savSignBindus: Record<number, number> = {};
  for (let s = 0; s < 12; s++) {
    savSignBindus[s] = report.savBySign[s] ?? 0;
  }

  const sav: AshtakvargaChartDataset = {
    id: 'SAV',
    title: 'Sarvashtakavarga (SAV)',
    hindiTitle: 'सर्वाष्टकवर्ग (SAV)',
    subtitle: includesLagna
      ? `12-House Combined Bindus • Total = ${report.savTotal} (Classical BPHS 337)`
      : `12-Sign Planetary Bindus (Lagna excluded) • Total = ${report.savTotal}`,
    houseBindus: { ...report.savBindus },
    signBindus: savSignBindus,
    total: report.savTotal,
    ascendantSignIndex: ascSignIndex,
    includesLagna,
    strongThreshold: 28,
    averageThreshold: 25,
  };

  const bavList: AshtakvargaChartDataset[] = BAV_PLANET_ORDER.map(planet => {
    const rawHouses = report.bavBindus[planet] || {};
    const signBindus: Record<number, number> = {};
    for (let h = 1; h <= 12; h++) {
      const signIdx =
        includesLagna && ascSignIndex !== null
          ? (ascSignIndex + h - 1) % 12
          : h - 1;
      signBindus[signIdx] = rawHouses[h] ?? 0;
    }

    const total = report.bavTotals[planet] ?? Object.values(rawHouses).reduce((a, b) => a + b, 0);

    return {
      id: `BAV-${planet}`,
      title: `${planet} — Bhinna Ashtakavarga (BAV)`,
      hindiTitle: `${PLANET_HINDI[planet] || planet} (${planet}) भिन्नाष्टकवर्ग`,
      subtitle: `Total = ${total} Bindus`,
      houseBindus: { ...rawHouses },
      signBindus,
      total,
      ascendantSignIndex: ascSignIndex,
      includesLagna,
      strongThreshold: 5,
      averageThreshold: 4,
    };
  });

  return { sav, bavList };
}
