/**
 * ASTRO MILAAN - Genuine Vimshottari & Yogini Dasha Engine
 * Implements:
 * - Vimshottari 120-year cycle: exact birth Nakshatra starting balance + Mahadasha -> Antardasha -> Pratyantar -> Sookshma
 * - Yogini 36-year cycle (8 Yoginis): exact BPHS starting Yogini ((nak1Based + 3) % 8), exact birth balance, 3 cycles (108 yrs) + Antardashas
 *
 * Calendar Convention: Mean Gregorian tropical year = 365.2425 days (86400000 ms/day).
 */
import { getNakshatraInfo, PLANET_HINDI } from './vedic';
import { VIMSHOTTARI_ORDER } from './kp';
import {
  AntardashaPeriod,
  MahadashaPeriod,
  PratyantarPeriod,
  SookshmaPeriod,
  YoginiAntardashaPeriod,
  YoginiPeriod,
} from './types';

export const DASHA_YEAR_DAYS = 365.2425;
const MS_PER_DAY = 86400000;
const TOTAL_VIMSHOTTARI_YEARS = 120;

export const YOGINI_SEQUENCE = [
  { name: 'Mangala', hindi: 'मंगला', lord: 'Moon', years: 1 },
  { name: 'Pingala', hindi: 'पिंगला', lord: 'Sun', years: 2 },
  { name: 'Dhanya', hindi: 'धान्या', lord: 'Jupiter', years: 3 },
  { name: 'Bhramari', hindi: 'भ्रामरी', lord: 'Mars', years: 4 },
  { name: 'Bhadrika', hindi: 'भद्रिका', lord: 'Mercury', years: 5 },
  { name: 'Ulka', hindi: 'उल्का', lord: 'Saturn', years: 6 },
  { name: 'Siddha', hindi: 'सिद्धा', lord: 'Venus', years: 7 },
  { name: 'Sankata', hindi: 'संकटा', lord: 'Rahu', years: 8 },
] as const;

const TOTAL_YOGINI_YEARS = 36;

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDashaDate(ms: number, timeZone = 'UTC'): string {
  const d = new Date(ms);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: '2-digit',
    }).formatToParts(d);
    const map: Record<string, string> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = p.value;
    }
    const mon = MONTHS_SHORT[parseInt(map.month, 10) - 1] || MONTHS_SHORT[d.getUTCMonth()];
    return `${map.day} ${mon} ${map.year}`;
  } catch {
    const day = d.getUTCDate().toString().padStart(2, '0');
    const mon = MONTHS_SHORT[d.getUTCMonth()];
    const yr = d.getUTCFullYear();
    return `${day} ${mon} ${yr}`;
  }
}

function toIsoDate(ms: number, timeZone = 'UTC'): string {
  const d = new Date(ms);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(d);
    const map: Record<string, string> = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = p.value;
    }
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/**
 * Computes all 9 Sookshma periods inside any Pratyantar period.
 */
export function computeSookshmasForPratyantar(
  pdPlanet: string,
  pdStartMs: number,
  pdEndMs: number,
  referenceMs: number,
  timeZone = 'UTC'
): SookshmaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.findIndex(v => v.planet === pdPlanet);
  const totalPdMs = pdEndMs - pdStartMs;
  const sookshmas: SookshmaPeriod[] = [];
  let cursor = pdStartMs;

  for (let i = 0; i < 9; i++) {
    const entry = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const spanMs = (totalPdMs * entry.years) / TOTAL_VIMSHOTTARI_YEARS;
    const endMs = i === 8 ? pdEndMs : cursor + spanMs;
    sookshmas.push({
      planet: entry.planet,
      startDate: formatDashaDate(cursor, timeZone),
      endDate: formatDashaDate(endMs, timeZone),
      startIso: toIsoDate(cursor, timeZone),
      endIso: toIsoDate(endMs, timeZone),
      durationDays: Number(((endMs - cursor) / MS_PER_DAY).toFixed(2)),
      isCurrent: referenceMs >= cursor && referenceMs < endMs,
    });
    cursor = endMs;
  }

  return sookshmas;
}

/**
 * Computes exact Vimshottari Mahadasha, Antardasha, Pratyantar, and Sookshma periods
 * strictly from the Moon's sidereal longitude at birth and exact birth UTC instant.
 */
export function calculateVimshottariDasha(
  moonSiderealDeg: number,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  timeZone = 'UTC'
): {
  mahadashas: MahadashaPeriod[];
  currentMahadasha: string;
  currentAntardasha: string;
  balanceDescription: string;
} {
  const nak = getNakshatraInfo(moonSiderealDeg);
  const startLordIdx = nak.index % 9;
  const startLord = VIMSHOTTARI_ORDER[startLordIdx];

  // Exact elapsed & remaining portion of the starting Mahadasha at birth
  const elapsedFraction = nak.fractionTraversed; // 0..1
  const remainingFraction = 1 - elapsedFraction;
  const remainingYears = remainingFraction * startLord.years;

  const birthMs = birthUtcDate.getTime();
  const refMs = referenceDate.getTime();

  // Virtual start of the first Mahadasha (before birth) so sub-periods align identically with standard Panchangs
  const elapsedMs = elapsedFraction * startLord.years * DASHA_YEAR_DAYS * MS_PER_DAY;
  const firstMdVirtualStartMs = birthMs - elapsedMs;

  const remYearsFloor = Math.floor(remainingYears);
  const remMonthsFloat = (remainingYears - remYearsFloor) * 12;
  const remMonthsFloor = Math.floor(remMonthsFloat);
  const remDaysFloor = Math.round((remMonthsFloat - remMonthsFloor) * 30.4375);
  const balanceDescription = `${startLord.planet}: ${remYearsFloor}y ${remMonthsFloor}m ${remDaysFloor}d remaining at birth (Moon in ${nak.name}, ${(remainingFraction * 100).toFixed(2)}% remaining)`;

  const mahadashas: MahadashaPeriod[] = [];
  let mdVirtualCursor = firstMdVirtualStartMs;

  for (let m = 0; m < 9; m++) {
    const mdIdx = (startLordIdx + m) % 9;
    const mdEntry = VIMSHOTTARI_ORDER[mdIdx];
    const mdFullDurationMs = mdEntry.years * DASHA_YEAR_DAYS * MS_PER_DAY;
    const mdVirtualEndMs = mdVirtualCursor + mdFullDurationMs;

    // Clamped display start is birthMs for the first Mahadasha
    const mdActualStartMs = m === 0 ? birthMs : mdVirtualCursor;
    const mdIsCurrent = refMs >= mdActualStartMs && refMs < mdVirtualEndMs;

    // Build Antardashas within this Mahadasha
    const antardashas: AntardashaPeriod[] = [];
    let adCursor = mdVirtualCursor;

    for (let a = 0; a < 9; a++) {
      const adIdx = (mdIdx + a) % 9;
      const adEntry = VIMSHOTTARI_ORDER[adIdx];
      const adFullMs = (mdFullDurationMs * adEntry.years) / TOTAL_VIMSHOTTARI_YEARS;
      const adEndMs = a === 8 ? mdVirtualEndMs : adCursor + adFullMs;

      // Only keep Antardashas that end after birth
      if (adEndMs > birthMs) {
        const clampedAdStart = Math.max(birthMs, adCursor);
        const adIsCurrent = refMs >= clampedAdStart && refMs < adEndMs;

        // Build Pratyantars within this Antardasha
        const pratyantars: PratyantarPeriod[] = [];
        let pdCursor = adCursor;

        for (let p = 0; p < 9; p++) {
          const pdIdx = (adIdx + p) % 9;
          const pdEntry = VIMSHOTTARI_ORDER[pdIdx];
          const pdFullMs = (adFullMs * pdEntry.years) / TOTAL_VIMSHOTTARI_YEARS;
          const pdEndMs = p === 8 ? adEndMs : pdCursor + pdFullMs;

          if (pdEndMs > birthMs) {
            const clampedPdStart = Math.max(birthMs, pdCursor);
            const pdIsCurrent = refMs >= clampedPdStart && refMs < pdEndMs;
            // Populate Sookshmas inline for current Antardasha (and via helper for any Pratyantar)
            const sookshmas = adIsCurrent
              ? computeSookshmasForPratyantar(pdEntry.planet, pdCursor, pdEndMs, refMs, timeZone).filter(
                  s => new Date(s.endIso).getTime() + MS_PER_DAY >= birthMs
                )
              : [];

            pratyantars.push({
              planet: pdEntry.planet,
              startDate: formatDashaDate(clampedPdStart, timeZone),
              endDate: formatDashaDate(pdEndMs, timeZone),
              startIso: toIsoDate(clampedPdStart, timeZone),
              endIso: toIsoDate(pdEndMs, timeZone),
              durationDays: Number(((pdEndMs - clampedPdStart) / MS_PER_DAY).toFixed(2)),
              isCurrent: pdIsCurrent,
              sookshmas,
            });
          }
          pdCursor = pdEndMs;
        }

        antardashas.push({
          planet: adEntry.planet,
          startDate: formatDashaDate(clampedAdStart, timeZone),
          endDate: formatDashaDate(adEndMs, timeZone),
          startIso: toIsoDate(clampedAdStart, timeZone),
          endIso: toIsoDate(adEndMs, timeZone),
          durationDays: Number(((adEndMs - clampedAdStart) / MS_PER_DAY).toFixed(2)),
          isCurrent: adIsCurrent,
          pratyantars,
        });
      }
      adCursor = adEndMs;
    }

    mahadashas.push({
      planet: mdEntry.planet,
      hindiPlanet: PLANET_HINDI[mdEntry.planet] || mdEntry.planet,
      startDate: formatDashaDate(mdActualStartMs, timeZone),
      endDate: formatDashaDate(mdVirtualEndMs, timeZone),
      startIso: toIsoDate(mdActualStartMs, timeZone),
      endIso: toIsoDate(mdVirtualEndMs, timeZone),
      isCurrent: mdIsCurrent,
      durationYears: m === 0 ? Number(remainingYears.toFixed(2)) : mdEntry.years,
      antardashas,
    });

    mdVirtualCursor = mdVirtualEndMs;
  }

  const activeMd = mahadashas.find(m => m.isCurrent);
  const activeAd = activeMd?.antardashas.find(a => a.isCurrent);

  return {
    mahadashas,
    currentMahadasha: activeMd ? activeMd.planet : mahadashas[0].planet,
    currentAntardasha: activeAd ? activeAd.planet : (activeMd?.antardashas[0]?.planet || mahadashas[0].planet),
    balanceDescription,
  };
}

/**
 * Computes genuine Yogini Dasha (36-year cycle across 8 Yoginis, 3 cycles = 108 years)
 * using classical BPHS rule: starting Yogini = (Nakshatra_1_to_27 + 3) % 8
 * where 1=Mangala, 2=Pingala, 3=Dhanya, 4=Bhramari, 5=Bhadrika, 6=Ulka, 7=Siddha, 0(8)=Sankata.
 */
export function calculateYoginiDasha(
  moonSiderealDeg: number,
  birthUtcDate: Date,
  referenceDate: Date = new Date(),
  timeZone = 'UTC'
): YoginiPeriod[] {
  const nak = getNakshatraInfo(moonSiderealDeg);
  const nak1Based = nak.index + 1; // 1 = Ashwini .. 27 = Revati
  const rem = (nak1Based + 3) % 8;
  // Map remainder 1..7 -> index 0..6, remainder 0 -> index 7 (Sankata)
  const startYoginiIdx = rem === 0 ? 7 : rem - 1;
  const startYogini = YOGINI_SEQUENCE[startYoginiIdx];

  const elapsedFraction = nak.fractionTraversed;
  const birthMs = birthUtcDate.getTime();
  const refMs = referenceDate.getTime();

  const elapsedMs = elapsedFraction * startYogini.years * DASHA_YEAR_DAYS * MS_PER_DAY;
  let cursorMs = birthMs - elapsedMs;

  const periods: YoginiPeriod[] = [];
  // Generate 3 full cycles (24 periods = 108 years from virtual start) to cover full lifespan
  for (let step = 0; step < 24; step++) {
    const yIdx = (startYoginiIdx + step) % 8;
    const yEntry = YOGINI_SEQUENCE[yIdx];
    const fullDurationMs = yEntry.years * DASHA_YEAR_DAYS * MS_PER_DAY;
    const endMs = cursorMs + fullDurationMs;
    const actualStartMs = step === 0 ? birthMs : cursorMs;

    const antardashas: YoginiAntardashaPeriod[] = [];
    let adCursor = cursorMs;
    for (let a = 0; a < 8; a++) {
      const aIdx = (yIdx + a) % 8;
      const aEntry = YOGINI_SEQUENCE[aIdx];
      const adSpanMs = (fullDurationMs * aEntry.years) / TOTAL_YOGINI_YEARS;
      const adEndMs = a === 7 ? endMs : adCursor + adSpanMs;
      if (adEndMs > birthMs) {
        const clampedStart = Math.max(birthMs, adCursor);
        antardashas.push({
          yogini: aEntry.name,
          rulingPlanet: aEntry.lord,
          startDate: formatDashaDate(clampedStart, timeZone),
          endDate: formatDashaDate(adEndMs, timeZone),
          startIso: toIsoDate(clampedStart, timeZone),
          endIso: toIsoDate(adEndMs, timeZone),
          isCurrent: refMs >= clampedStart && refMs < adEndMs,
        });
      }
      adCursor = adEndMs;
    }

    periods.push({
      yogini: yEntry.name,
      hindiName: yEntry.hindi,
      rulingPlanet: yEntry.lord,
      durationYears: step === 0 ? Number(((1 - elapsedFraction) * yEntry.years).toFixed(2)) : yEntry.years,
      startDate: formatDashaDate(actualStartMs, timeZone),
      endDate: formatDashaDate(endMs, timeZone),
      startIso: toIsoDate(actualStartMs, timeZone),
      endIso: toIsoDate(endMs, timeZone),
      isCurrent: refMs >= actualStartMs && refMs < endMs,
      antardashas,
    });

    cursorMs = endMs;
  }

  return periods;
}
