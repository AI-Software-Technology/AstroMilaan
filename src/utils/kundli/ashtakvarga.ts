/**
 * ASTRO MILAAN - Genuine Parashari Ashtakvarga (BAV & SAV) Engine
 * Implements classical Brihat Parashara Hora Shastra (BPHS) Ch. 66-72 contribution tables
 * for Sun, Moon, Mars, Mercury, Jupiter, Venus, and Saturn.
 *
 * Classical mathematical invariants (when Lagna is included):
 *   Sun BAV = 48 | Moon BAV = 49 | Mars BAV = 39 | Mercury BAV = 54
 *   Jupiter BAV = 56 | Venus BAV = 52 | Saturn BAV = 39
 *   Sarvashtakavarga (SAV) Total = 337 bindus across the 12 signs/houses.
 */
import { PlanetPosition } from './types';

type Contributor = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Lagna';

/**
 * 1-indexed house offsets (1..12) from each contributor's sign that grant 1 benefic bindu (rekha).
 * Verified against BPHS classical tables (row sums = 48, 49, 39, 54, 56, 52, 39; total = 337).
 */
const BPHS_ASHTAKVARGA_TABLES: Record<Exclude<Contributor, 'Lagna'>, Record<Contributor, number[]>> = {
  Sun: {
    // 8 + 4 + 8 + 7 + 4 + 3 + 8 + 6 = 48
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  Moon: {
    // 6 + 6 + 7 + 8 + 7 + 7 + 4 + 4 = 49
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  Mars: {
    // 5 + 3 + 7 + 4 + 4 + 4 + 7 + 5 = 39
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  Mercury: {
    // 5 + 6 + 8 + 8 + 4 + 8 + 8 + 7 = 54
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  Jupiter: {
    // 9 + 5 + 7 + 8 + 8 + 6 + 4 + 9 = 56
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Venus: {
    // 3 + 9 + 6 + 5 + 5 + 9 + 7 + 8 = 52
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Saturn: {
    // 7 + 3 + 6 + 6 + 4 + 3 + 4 + 6 = 39
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

export const CLASSICAL_BAV_EXPECTED_TOTALS: Record<string, number> = {
  Sun: 48,
  Moon: 49,
  Mars: 39,
  Mercury: 54,
  Jupiter: 56,
  Venus: 52,
  Saturn: 39,
};

export const CLASSICAL_SAV_EXPECTED_TOTAL = 337;

export interface AshtakvargaOutput {
  /** Keyed by house (1..12) when Lagna is known, or by sign (1=Aries..12=Pisces) when timeUnknown */
  savBindus: Record<number, number>;
  savTotal: number;
  /** Always keyed by zodiac sign index 0=Aries..11=Pisces */
  savBySign: Record<number, number>;
  /** Keyed by planet -> house (1..12) when Lagna known, or sign (1..12) when timeUnknown */
  bavBindus: Record<string, Record<number, number>>;
  bavTotals: Record<string, number>;
  meta: {
    convention: string;
    includesLagna: boolean;
    note?: string;
  };
}

/**
 * Computes genuine Bhinnashtakavarga (BAV) for all 7 planets and Sarvashtakavarga (SAV).
 */
export function calculateAshtakvarga(
  planets: PlanetPosition[],
  ascSignIndex: number | null
): AshtakvargaOutput {
  const planetSignMap: Record<string, number> = {};
  for (const p of planets) {
    planetSignMap[p.name] = p.signIndex;
  }

  const includesLagna = ascSignIndex !== null;
  const bavBySign: Record<string, number[]> = {};
  const bavTotals: Record<string, number> = {};
  const savArr = new Array<number>(12).fill(0);

  const planetKeys: Exclude<Contributor, 'Lagna'>[] = [
    'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn',
  ];

  for (const targetPlanet of planetKeys) {
    const signCounts = new Array<number>(12).fill(0);
    const rules = BPHS_ASHTAKVARGA_TABLES[targetPlanet];

    const contributors: Contributor[] = includesLagna
      ? ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Lagna']
      : ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

    for (const contrib of contributors) {
      const baseSign = contrib === 'Lagna' ? ascSignIndex! : planetSignMap[contrib];
      if (baseSign === undefined || baseSign === null) continue;
      for (const houseOffset of rules[contrib]) {
        const targetSign = (baseSign + houseOffset - 1) % 12;
        signCounts[targetSign] += 1;
      }
    }

    bavBySign[targetPlanet] = signCounts;
    bavTotals[targetPlanet] = signCounts.reduce((a, b) => a + b, 0);
    for (let s = 0; s < 12; s++) {
      savArr[s] += signCounts[s];
    }
  }

  const savBySign: Record<number, number> = {};
  for (let s = 0; s < 12; s++) savBySign[s] = savArr[s];

  // Map to 1..12 houses (relative to Lagna) when Lagna is known; otherwise 1..12 signs (Aries=1..Pisces=12)
  const savBindus: Record<number, number> = {};
  const bavBindus: Record<string, Record<number, number>> = {};
  for (const p of planetKeys) bavBindus[p] = {};

  for (let h = 1; h <= 12; h++) {
    const signIdx = includesLagna ? (ascSignIndex! + h - 1) % 12 : h - 1;
    savBindus[h] = savArr[signIdx];
    for (const p of planetKeys) {
      bavBindus[p][h] = bavBySign[p][signIdx];
    }
  }

  const savTotal = savArr.reduce((a, b) => a + b, 0);

  return {
    savBindus,
    savTotal,
    savBySign,
    bavBindus,
    bavTotals,
    meta: {
      convention: includesLagna
        ? 'BPHS Parashari Ashtakvarga (Houses 1–12 from Lagna, including Lagna contributions; classical SAV total = 337)'
        : 'Sign-based Planetary BAV/SAV (Aries=1..Pisces=12) without Lagna contributions (birth time unknown)',
      includesLagna,
      note: includesLagna
        ? undefined
        : 'Because birth time is unknown, Lagna contributions (45 bindus total) are excluded and positions are indexed by Zodiac Sign (1=Aries to 12=Pisces) rather than Houses.',
    },
  };
}
