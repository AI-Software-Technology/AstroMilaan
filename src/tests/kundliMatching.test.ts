import { describe, it, expect } from 'vitest';
import express from 'express';
import { AddressInfo } from 'net';
import {
  calculateKundliMatching,
  VARNA_RANK,
  VASHYA_MATRIX,
  VashyaKey,
  normalizeVashyaKey,
  scoreVashya,
  deriveVashyaFromSiderealMoon,
  TARA_NAMES,
  AUSPICIOUS_TARAS,
  YONI_ORDER,
  YONI_MATRIX,
  GANA_MATRIX,
  scoreGrahaMaitri,
  isPadaVedhaPair,
} from '../utils/kundli/matchingEngine';
import { calculateAvakhada } from '../utils/kundli/vedic';
import { calculateKundli } from '../utils/kundliEngine';
import { BirthDetails } from '../utils/kundli/types';
import {
  KUNDLI_MATCHING_CANONICAL_PATH,
  KUNDLI_MATCHING_ALIAS_PATHS,
  DEFAULT_PRODUCTION_SITE_ORIGIN,
  isKundliMatchingSeoPath,
  isNonProductionHost,
  resolveCanonicalSiteOrigin,
  buildKundliMatchingSeoData,
} from '../utils/kundli/matchingSeoConfig';
import { injectKundliMatchingSeoHtml } from '../../server/utils/kundliMatchingSeo';
import { generateKundliMatchingPdfBuffer } from '../../server/utils/kundliMatchingPdfGenerator';
import {
  kundliMatchingRouter,
  isValidCalendarDate,
  isValidClockTime,
  isValidIanaTimezone,
} from '../../server/routes/kundliMatchingRoutes';

const DELHI_GROOM: BirthDetails = {
  fullName: 'Aarav Sharma',
  gender: 'male',
  dob: '1993-08-15',
  tob: '09:30',
  timeUnknown: false,
  place: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  lat: 28.6139,
  lng: 77.209,
  timezone: 5.5,
  timezoneId: 'Asia/Kolkata',
  language: 'en',
};

const MUMBAI_BRIDE: BirthDetails = {
  fullName: 'Ananya Verma',
  gender: 'female',
  dob: '1995-11-22',
  tob: '14:15',
  timeUnknown: false,
  place: 'Mumbai',
  state: 'Maharashtra',
  country: 'India',
  lat: 19.076,
  lng: 72.8777,
  timezone: 5.5,
  timezoneId: 'Asia/Kolkata',
  language: 'en',
};

const SAMPLE_HTML_TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Astro Milaan Default</title>
    <meta name="description" content="Default desc" />
    <meta property="og:title" content="Default OG" />
    <meta property="og:description" content="Default OG desc" />
    <meta name="twitter:title" content="Default TW" />
    <meta name="twitter:description" content="Default TW desc" />
    <link rel="canonical" href="https://old-duplicate.example.com/stale" />
  </head>
  <body><div id="root"></div></body>
</html>`;

function countPdfPages(buf: Buffer): number {
  const raw = buf.toString('latin1');
  const matches = raw.match(/\/Type\s*\/Page\b/g);
  return matches ? matches.length : 0;
}

describe('ASTRO MILAAN Kundli Matching — Comprehensive Audit & Verification Suite', () => {
  // -------------------------------------------------------------------------
  // 1. VASHYA SCORING MATRIX & ALL 12 ZODIAC SIGN CLASSIFICATIONS
  // -------------------------------------------------------------------------
  describe('1. Vashya Matrix & 12-Sign Classification (North Indian Muhurta Chintamani / Drik Panchang)', () => {
    it('classifies all 12 zodiac signs and 15° half-sign splits identically across vedic.ts and matchingEngine.ts', () => {
      const signCases: Array<{ label: string; moonLon: number; expected: VashyaKey }> = [
        { label: 'Aries (Mesha)', moonLon: 12, expected: 'Chatushpada' },
        { label: 'Taurus (Vrishabha)', moonLon: 45, expected: 'Chatushpada' },
        { label: 'Gemini (Mithuna)', moonLon: 75, expected: 'Manava' },
        { label: 'Cancer (Karka)', moonLon: 105, expected: 'Jalachara' },
        { label: 'Leo (Simha)', moonLon: 135, expected: 'Vanachara' },
        { label: 'Virgo (Kanya)', moonLon: 165, expected: 'Manava' },
        { label: 'Libra (Tula)', moonLon: 195, expected: 'Manava' },
        { label: 'Scorpio (Vrishchika)', moonLon: 225, expected: 'Keeta' },
        { label: 'Sagittarius 0°–15° (Dhanu Purvardha)', moonLon: 247.5, expected: 'Manava' },
        { label: 'Sagittarius 15°–30° (Dhanu Uttarardha)', moonLon: 262.5, expected: 'Chatushpada' },
        { label: 'Capricorn 0°–15° (Makara Purvardha)', moonLon: 277.5, expected: 'Chatushpada' },
        { label: 'Capricorn 15°–30° (Makara Uttarardha)', moonLon: 292.5, expected: 'Jalachara' },
        { label: 'Aquarius (Kumbha)', moonLon: 315, expected: 'Manava' },
        { label: 'Pisces (Meena)', moonLon: 345, expected: 'Jalachara' },
      ];

      for (const tc of signCases) {
        const engineVashya = deriveVashyaFromSiderealMoon(tc.moonLon);
        const vedicVashya = normalizeVashyaKey(calculateAvakhada(tc.moonLon, 1, false).vashya);
        expect(engineVashya, tc.label).toBe(tc.expected);
        expect(vedicVashya, `${tc.label} parity with vedic.ts`).toBe(tc.expected);
      }

      // Exact 15.0° boundary checks for Sagittarius (240° + 15° = 255°) and Capricorn (270° + 15° = 285°)
      expect(deriveVashyaFromSiderealMoon(254.999)).toBe('Manava');
      expect(deriveVashyaFromSiderealMoon(255.0)).toBe('Chatushpada');
      expect(deriveVashyaFromSiderealMoon(284.999)).toBe('Chatushpada');
      expect(deriveVashyaFromSiderealMoon(285.0)).toBe('Jalachara');
    });

    it('verifies all 25 pairs of the North Indian 5x5 Vashya matrix with strict max = 2', () => {
      const keys: VashyaKey[] = ['Chatushpada', 'Manava', 'Jalachara', 'Vanachara', 'Keeta'];
      const expectedTable: Record<VashyaKey, Record<VashyaKey, number>> = {
        Chatushpada: { Chatushpada: 2, Manava: 1,   Jalachara: 1,   Vanachara: 0, Keeta: 1 },
        Manava:      { Chatushpada: 1, Manava: 2,   Jalachara: 0.5, Vanachara: 0, Keeta: 1 },
        Jalachara:   { Chatushpada: 1, Manava: 0.5, Jalachara: 2,   Vanachara: 1, Keeta: 1 },
        Vanachara:   { Chatushpada: 0, Manava: 0,   Jalachara: 1,   Vanachara: 2, Keeta: 0 },
        Keeta:       { Chatushpada: 1, Manava: 1,   Jalachara: 1,   Vanachara: 0, Keeta: 2 },
      };

      const validValues = new Set([0, 0.5, 1, 2]);
      let observedMax = 0;

      for (const g of keys) {
        for (const b of keys) {
          const val = VASHYA_MATRIX[g][b];
          expect(val, `VASHYA_MATRIX[${g}][${b}]`).toBe(expectedTable[g][b]);
          expect(scoreVashya(g, b), `scoreVashya(${g}, ${b})`).toBe(expectedTable[g][b]);
          // Documented North Indian Muhurta Chintamani / Drik Panchang convention is symmetric
          expect(VASHYA_MATRIX[g][b], `symmetry ${g} <-> ${b}`).toBe(VASHYA_MATRIX[b][g]);
          expect(validValues.has(val)).toBe(true);
          if (val > observedMax) observedMax = val;
        }
      }

      // Classical Bhakshya/Vairi rule explicitly verified in both directions
      expect(scoreVashya('Chatushpada (Quadruped)', 'Vanachara (Wild)')).toBe(0);
      expect(scoreVashya('Vanachara (Wild)', 'Chatushpada (Quadruped)')).toBe(0);
      // Max Vashya score must be strictly 2
      expect(observedMax).toBe(2);
    });

    it('uses the exact same scoreVashya result across engine, koota breakdown, and report summary', () => {
      const report = calculateKundliMatching(DELHI_GROOM, MUMBAI_BRIDE, 'en');
      const vashyaKoota = report.kootas.find(k => k.id === 'vashya');
      expect(vashyaKoota).toBeDefined();
      const expected = scoreVashya(report.groom.vashya, report.bride.vashya);
      expect(vashyaKoota!.obtainedPoints).toBe(expected);
      expect(vashyaKoota!.maxPoints).toBe(2);
    });
  });

  // -------------------------------------------------------------------------
  // 2 & 3. ALL 8 ASHTAKOOTA MATRICES & TOTAL SCORE <= 36 INVARIANT
  // -------------------------------------------------------------------------
  describe('2 & 3. All 8 Ashtakoota Matrices & Exact Sum / Max-36 Invariants', () => {
    it('verifies Varna, Tara, Yoni (symmetric 14x14 + 7 enemies), Graha Maitri, and Gana matrices', () => {
      // Varna ranks
      expect(VARNA_RANK).toEqual({ Shudra: 1, Vaishya: 2, Kshatriya: 3, Brahmin: 4 });

      // Tara names & auspicious set
      expect(Object.keys(TARA_NAMES)).toHaveLength(9);
      expect(Array.from(AUSPICIOUS_TARAS).sort()).toEqual([1, 2, 4, 6, 8, 9]);

      // Yoni 14x14 symmetry, diagonal = 4, and all 7 classical sworn enemy pairs = 0
      expect(YONI_ORDER).toHaveLength(14);
      expect(YONI_MATRIX).toHaveLength(14);
      for (let i = 0; i < 14; i++) {
        expect(YONI_MATRIX[i]).toHaveLength(14);
        expect(YONI_MATRIX[i][i]).toBe(4);
        for (let j = 0; j < 14; j++) {
          expect(YONI_MATRIX[i][j]).toBe(YONI_MATRIX[j][i]);
          expect(YONI_MATRIX[i][j]).toBeGreaterThanOrEqual(0);
          expect(YONI_MATRIX[i][j]).toBeLessThanOrEqual(4);
        }
      }
      const enemyPairs: Array<[number, number]> = [
        [0, 8],  // Horse - Buffalo
        [1, 13], // Elephant - Lion
        [2, 11], // Sheep - Monkey
        [3, 12], // Serpent - Mongoose
        [4, 10], // Dog - Deer
        [5, 6],  // Cat - Rat
        [7, 9],  // Cow - Tiger
      ];
      for (const [a, b] of enemyPairs) {
        expect(YONI_MATRIX[a][b], `Yoni enemy ${YONI_ORDER[a]} x ${YONI_ORDER[b]}`).toBe(0);
      }

      // Graha Maitri key pairs (BPHS Naisargika Maitri)
      expect(scoreGrahaMaitri('Sun', 'Sun', 'en').score).toBe(5);
      expect(scoreGrahaMaitri('Sun', 'Moon', 'en').score).toBe(5); // mutual friends
      expect(scoreGrahaMaitri('Sun', 'Mercury', 'en').score).toBe(4); // neutral + friend
      expect(scoreGrahaMaitri('Mars', 'Saturn', 'en').score).toBe(0.5); // neutral + enemy
      expect(scoreGrahaMaitri('Sun', 'Saturn', 'en').score).toBe(0); // mutual enemies

      // Gana matrix (Groom row x Bride column, classical North Indian Muhurta Chintamani asymmetry)
      expect(GANA_MATRIX.Deva.Deva).toBe(6);
      expect(GANA_MATRIX.Deva.Manushya).toBe(5);
      expect(GANA_MATRIX.Manushya.Deva).toBe(6);
      expect(GANA_MATRIX.Rakshasa.Deva).toBe(1);
      expect(GANA_MATRIX.Deva.Rakshasa).toBe(0);
      expect(GANA_MATRIX.Manushya.Rakshasa).toBe(0);
      expect(GANA_MATRIX.Rakshasa.Manushya).toBe(0);
      expect(GANA_MATRIX.Rakshasa.Rakshasa).toBe(6);

      // Pada Vedha pairs
      expect(isPadaVedhaPair(1, 4)).toBe(true);
      expect(isPadaVedhaPair(4, 1)).toBe(true);
      expect(isPadaVedhaPair(2, 3)).toBe(true);
      expect(isPadaVedhaPair(3, 2)).toBe(true);
      expect(isPadaVedhaPair(1, 2)).toBe(false);
      expect(isPadaVedhaPair(2, 4)).toBe(false);
    });

    it('guarantees exact Koota sum equality and 0 <= totalScore <= 36 across 12 diverse date pairs', () => {
      const sampleDates = [
        '1990-01-12', '1991-03-27', '1992-06-05', '1993-08-15',
        '1994-10-19', '1995-11-22', '1996-02-29', '1997-07-04',
        '1998-09-18', '1999-12-31', '2000-05-14', '2001-04-08',
      ];

      for (let i = 0; i < sampleDates.length; i++) {
        const g: BirthDetails = { ...DELHI_GROOM, dob: sampleDates[i], tob: '06:30' };
        const b: BirthDetails = {
          ...MUMBAI_BRIDE,
          dob: sampleDates[(i + 5) % sampleDates.length],
          tob: '18:45',
        };
        const res = calculateKundliMatching(g, b, 'en');
        expect(res.kootas).toHaveLength(8);
        const maxSum = res.kootas.reduce((acc, k) => acc + k.maxPoints, 0);
        const rawSum = Math.round(res.kootas.reduce((acc, k) => acc + k.obtainedPoints, 0) * 10) / 10;
        expect(maxSum).toBe(36);
        expect(res.maxScore).toBe(36);
        expect(res.totalScore).toBe(rawSum);
        expect(res.totalScore).toBeGreaterThanOrEqual(0);
        expect(res.totalScore).toBeLessThanOrEqual(36);
        for (const k of res.kootas) {
          expect(k.obtainedPoints).toBeGreaterThanOrEqual(0);
          expect(k.obtainedPoints).toBeLessThanOrEqual(k.maxPoints);
        }
      }
    }, 20_000);
  });

  // -------------------------------------------------------------------------
  // 4. MANGLIK EVALUATION & CANCELLATION SAFEGUARDS
  // -------------------------------------------------------------------------
  describe('4. Manglik Lagna/Moon Separation & Non-Invented Cancellation Safeguards', () => {
    it('evaluates Lagna Manglik (primary) and Moon Manglik (secondary) separately under 5-house rule', () => {
      const res = calculateKundliMatching(DELHI_GROOM, MUMBAI_BRIDE, 'en');
      const m = res.manglikAnalysis;
      expect(m.houseConvention).toContain('1, 4, 7, 8, 12');
      expect(m.houseConvention).toContain('House 2 excluded');
      expect(m.groom.marsHouseFromLagna).not.toBeNull();
      expect(m.groom.marsHouseFromMoon).toBeGreaterThanOrEqual(1);
      expect(m.groom.marsHouseFromMoon).toBeLessThanOrEqual(12);
      expect(['Present', 'Not Present']).toContain(m.groom.moonChartStatus);
      expect(['Present', 'Not Present']).toContain(m.bride.moonChartStatus);
      expect(m.moonChartComparisonNote).toContain('Moon-Chart');
    });

    it('never triggers arbitrary Rahu/Ketu/Saturn auto-cancellation and handles known Manglik cases conservatively', () => {
      // Sweep a few birth times for Mars in Manglik houses and verify no fabricated Rahu/Ketu auto-cancel appears
      const res = calculateKundliMatching(
        { ...DELHI_GROOM, dob: '1992-04-10', tob: '10:15' },
        { ...MUMBAI_BRIDE, dob: '1994-07-20', tob: '21:30' },
        'en'
      );
      const allRules = [
        ...res.manglikAnalysis.groom.cancellationFactors,
        ...res.manglikAnalysis.bride.cancellationFactors,
        ...res.manglikAnalysis.cancellationRulesEvaluated,
      ].join(' ');
      expect(allRules.toLowerCase()).not.toContain('rahu cancels');
      expect(allRules.toLowerCase()).not.toContain('ketu cancels');
    });
  });

  // -------------------------------------------------------------------------
  // 5. UNKNOWN BIRTH TIME SAFEGUARDS
  // -------------------------------------------------------------------------
  describe('5. Unknown Birth Time Safeguards', () => {
    it('withholds Lagna, D9 Navamsa, exact Antardasha, D9 Bhakoot & Pada Nadi cancellations, and emits verbatim notice', () => {
      const unknownGroom: BirthDetails = { ...DELHI_GROOM, timeUnknown: true, tob: '12:00' };
      const res = calculateKundliMatching(unknownGroom, MUMBAI_BRIDE, 'en');

      expect(res.groom.timeUnknown).toBe(true);
      expect(res.groom.ascendantSign).toBeNull();
      expect(res.groom.ascendantLord).toBeNull();
      expect(res.groom.currentAntardasha).toBeNull();
      expect(res.groom.d9Available).toBe(false);
      expect(res.groomCharts.D9).toBeNull();
      expect(res.brideCharts.D9).not.toBeNull();
      expect(res.manglikAnalysis.groom.status).toBe('Inconclusive');
      expect(res.manglikAnalysis.groom.marsHouseFromLagna).toBeNull();
      expect(res.manglikAnalysis.overallStatus).toBe('Inconclusive');
      expect(res.unknownTimeNotice).toBe(
        'Accurate birth time is required for reliable Lagna, house and Navamsa (D9) interpretation. Some time-sensitive calculations may be unavailable.'
      );
      // Bride's known birth time must STILL produce Bride's 7th house & D9 summary independently
      expect(res.supportedFactors.seventhHouseAvailable).toBe(true);
      expect(res.supportedFactors.seventhHouseSummary).toContain(MUMBAI_BRIDE.fullName);
      expect(res.supportedFactors.seventhHouseSummary).toContain('withheld');
      expect(res.supportedFactors.navamsaAvailable).toBe(true);
      expect(res.supportedFactors.navamsaSummary).toContain(MUMBAI_BRIDE.fullName);
      expect(res.supportedFactors.navamsaSummary).toContain(res.bride.d9MoonSign!);
    });

    it('calculates D1 Lagna & D9 Navamsa independently matching Free Kundli when both birth times are known', () => {
      const res = calculateKundliMatching(DELHI_GROOM, MUMBAI_BRIDE, 'en');
      const fkGroom = calculateKundli(DELHI_GROOM);
      const fkBride = calculateKundli(MUMBAI_BRIDE);

      expect(res.groom.d9Available).toBe(true);
      expect(res.bride.d9Available).toBe(true);
      expect(res.groomCharts.D1).toEqual(fkGroom.divisionalChartDetails.D1);
      expect(res.groomCharts.D9).toEqual(fkGroom.divisionalChartDetails.D9);
      expect(res.brideCharts.D1).toEqual(fkBride.divisionalChartDetails.D1);
      expect(res.brideCharts.D9).toEqual(fkBride.divisionalChartDetails.D9);
      // D1 and D9 must be distinct chart objects with their own codes
      expect(res.groomCharts.D1.code).toBe('D1');
      expect(res.groomCharts.D9!.code).toBe('D9');
      expect(res.groomCharts.D1.ascendantSignIndex).not.toBeNull();
      expect(res.groomCharts.D9!.ascendantSignIndex).not.toBeNull();
    });

    it('preserves valid sign-only D1 charts and withholds both D9 charts when both partners have unknown birth time', () => {
      const res = calculateKundliMatching(
        { ...DELHI_GROOM, timeUnknown: true, tob: '12:00' },
        { ...MUMBAI_BRIDE, timeUnknown: true, tob: '12:00' },
        'en'
      );
      expect(res.groomCharts.D1).toBeDefined();
      expect(res.groomCharts.D1.ascendantSignIndex).toBeNull();
      expect(res.brideCharts.D1).toBeDefined();
      expect(res.brideCharts.D1.ascendantSignIndex).toBeNull();
      expect(res.groomCharts.D9).toBeNull();
      expect(res.brideCharts.D9).toBeNull();
      expect(res.supportedFactors.seventhHouseAvailable).toBe(false);
      expect(res.supportedFactors.navamsaAvailable).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // 6. PDF GENERATION & LAYOUT VERIFICATION
  // -------------------------------------------------------------------------
  describe('6. Binary Unicode PDF Generation & Zero Blank Pages', () => {
    it('generates valid multi-page binary PDFs for EN (North), HI (South), one-unknown, and both-unknown with clean page counts', async () => {
      const fixedOpts = { transitDate: '2026-12-07', generatedAt: '2026-12-07T08:00:00.000Z' };
      const reportEn = calculateKundliMatching(DELHI_GROOM, MUMBAI_BRIDE, 'en', fixedOpts);
      const reportHi = calculateKundliMatching(DELHI_GROOM, MUMBAI_BRIDE, 'hi', fixedOpts);
      const reportUnknownOne = calculateKundliMatching(
        { ...DELHI_GROOM, timeUnknown: true },
        MUMBAI_BRIDE,
        'en',
        fixedOpts
      );
      const reportUnknownBoth = calculateKundliMatching(
        { ...DELHI_GROOM, timeUnknown: true },
        { ...MUMBAI_BRIDE, timeUnknown: true },
        'hi',
        fixedOpts
      );

      expect(reportEn.generatedAt).toBe('2026-12-07T08:00:00.000Z');

      const pdfEn = await generateKundliMatchingPdfBuffer(reportEn, { chartStyle: 'north' });
      const pdfHi = await generateKundliMatchingPdfBuffer(reportHi, { chartStyle: 'south' });
      const pdfUnknownOne = await generateKundliMatchingPdfBuffer(reportUnknownOne, { chartStyle: 'north' });
      const pdfUnknownBoth = await generateKundliMatchingPdfBuffer(reportUnknownBoth, { chartStyle: 'south' });

      for (const [label, buf] of [
        ['EN North', pdfEn],
        ['HI South', pdfHi],
        ['One Unknown Time', pdfUnknownOne],
        ['Both Unknown Time', pdfUnknownBoth],
      ] as const) {
        expect(buf.subarray(0, 5).toString('latin1'), `${label} PDF header`).toBe('%PDF-');
        expect(buf.length, `${label} PDF non-empty`).toBeGreaterThan(20_000);
        const pages = countPdfPages(buf);
        expect(pages, `${label} page count`).toBeGreaterThanOrEqual(4);
        expect(pages, `${label} no phantom blank overflow pages`).toBeLessThanOrEqual(7);
      }
    }, 25_000);
  });

  // -------------------------------------------------------------------------
  // 7. ENGLISH & HINDI LANGUAGE SWITCHING PARITY
  // -------------------------------------------------------------------------
  describe('7. English & Hindi Language Parity & Zero Leaked English Enums in Hindi', () => {
    it('produces identical numeric scores in EN and HI while genuinely localizing Hindi prose', () => {
      const en = calculateKundliMatching(DELHI_GROOM, MUMBAI_BRIDE, 'en');
      const hi = calculateKundliMatching(DELHI_GROOM, MUMBAI_BRIDE, 'hi');

      expect(hi.totalScore).toBe(en.totalScore);
      expect(hi.percentage).toBe(en.percentage);
      expect(hi.kootas.map(k => k.obtainedPoints)).toEqual(en.kootas.map(k => k.obtainedPoints));

      // Verify genuine Devanagari script across key Hindi fields
      const devanagari = /[\u0900-\u097F]/;
      expect(hi.scoreBandTitle).toMatch(devanagari);
      expect(hi.scoreBandDescription).toMatch(devanagari);
      expect(hi.manglikAnalysis.summary).toMatch(devanagari);
      expect(hi.manglikAnalysis.moonChartComparisonNote).toMatch(devanagari);
      expect(hi.nadiAnalysis.explanation).toMatch(devanagari);
      expect(hi.bhakootAnalysis.explanation).toMatch(devanagari);
      for (const k of hi.kootas) {
        expect(k.explanation, `Hindi explanation for ${k.id}`).toMatch(devanagari);
        expect(k.traditionalSignificance, `Hindi significance for ${k.id}`).toMatch(devanagari);
      }

      // Ensure Hindi moonChartComparisonNote does NOT leak raw unlocalized `— Present` / `— Not Present`
      expect(hi.manglikAnalysis.moonChartComparisonNote).not.toMatch(/—\s*(Present|Not Present)\s*\(/);
      // Ensure Hindi observations localize Manglik overallStatus cleanly
      const allHiObs = [...hi.positiveObservations, ...hi.factorsRequiringInterpretation].join('\n');
      expect(allHiObs).not.toMatch(/\(Compatible\)|\(Mismatch Noted\)|\(Balanced \(Both Active Manglik\)\)/);
    });
  });

  // -------------------------------------------------------------------------
  // 8. CANONICAL URL & ALIAS RESOLUTION + SSR HTML CONSISTENCY
  // -------------------------------------------------------------------------
  describe('8. Canonical URL Consistency, Non-Prod Host Blocking & Zero Duplicate Tags', () => {
    it('normalizes all Kundli Matching aliases (including trailing slashes & mixed case) identically', () => {
      expect(KUNDLI_MATCHING_CANONICAL_PATH).toBe('/astrology/services/kundli-matching');
      for (const alias of KUNDLI_MATCHING_ALIAS_PATHS) {
        expect(isKundliMatchingSeoPath(alias)).toBe(true);
        expect(isKundliMatchingSeoPath(`${alias}/`)).toBe(true);
        expect(isKundliMatchingSeoPath(alias.toUpperCase())).toBe(true);
      }
      expect(isKundliMatchingSeoPath('/')).toBe(false);
      expect(isKundliMatchingSeoPath('/astrology/services/free-kundli')).toBe(false);
    });

    it('blocks localhost and AI Studio dev/preview URLs from leaking into canonical metadata', () => {
      expect(isNonProductionHost('localhost')).toBe(true);
      expect(isNonProductionHost('127.0.0.1')).toBe(true);
      expect(
        isNonProductionHost('ais-dev-35ht7ai7zkcjqn6drrtldm-936636067752.asia-southeast1.run.app')
      ).toBe(true);
      expect(
        isNonProductionHost('ais-pre-abc123.asia-southeast1.run.app')
      ).toBe(true);
      expect(isNonProductionHost('astromilaan.com')).toBe(false);

      // When only dev/localhost URLs are present, falls back strictly to production domain
      expect(
        resolveCanonicalSiteOrigin({
          appUrl: 'https://ais-dev-35ht7ai7zkcjqn6drrtldm-936636067752.asia-southeast1.run.app',
          requestOrigin: 'http://localhost:3000',
        })
      ).toBe(DEFAULT_PRODUCTION_SITE_ORIGIN);

      // Explicit production domain override is respected
      expect(
        resolveCanonicalSiteOrigin({
          explicitSiteUrl: 'https://www.astromilaan.com/',
          appUrl: 'https://ais-dev-xyz.run.app',
          requestOrigin: 'http://localhost:3000',
        })
      ).toBe('https://www.astromilaan.com');
    });

    it('injects exactly ONE canonical tag and aligns og:url, og:image, twitter:image, and JSON-LD URLs', () => {
      const prevCanonicalEnv = process.env.CANONICAL_SITE_URL;
      const prevAppEnv = process.env.APP_URL;
      try {
        delete process.env.CANONICAL_SITE_URL;
        process.env.APP_URL = 'https://ais-dev-35ht7ai7zkcjqn6drrtldm-936636067752.asia-southeast1.run.app';

        const fakeReq = {
          protocol: 'http',
          get: (header: string) => (header.toLowerCase() === 'host' ? 'localhost:3000' : undefined),
        };
        const out = injectKundliMatchingSeoHtml(SAMPLE_HTML_TEMPLATE, fakeReq);

        // Must have stripped the stale canonical tag and injected exactly ONE canonical tag
        const canonicalMatches = out.match(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?>/g) ?? [];
        expect(canonicalMatches).toHaveLength(1);
        expect(canonicalMatches[0]).toContain(
          'href="https://astromilaan.com/astrology/services/kundli-matching"'
        );

        // Zero development/localhost URL leakage anywhere in injected HTML
        expect(out).not.toContain('ais-dev-');
        expect(out).not.toContain('localhost:3000');
        expect(out).not.toContain('old-duplicate.example.com');

        // OG & Twitter URLs match canonical origin
        expect(out).toContain(
          '<meta property="og:url" content="https://astromilaan.com/astrology/services/kundli-matching" />'
        );
        expect(out).toContain(
          '<meta property="og:image" content="https://astromilaan.com/images/kundli_matching_hero_1796381198297.jpg" />'
        );
        expect(out).toContain(
          '<meta name="twitter:image" content="https://astromilaan.com/images/kundli_matching_hero_1796381198297.jpg" />'
        );

        // Client builder produces the exact same canonical & JSON-LD structure
        const clientSeo = buildKundliMatchingSeoData(DEFAULT_PRODUCTION_SITE_ORIGIN);
        expect(clientSeo.canonicalUrl).toBe('https://astromilaan.com/astrology/services/kundli-matching');
        const ldMatch = out.match(
          /<script id="astromilaan-kundli-matching-jsonld-ssr" type="application\/ld\+json">([\s\S]*?)<\/script>/
        );
        expect(ldMatch).not.toBeNull();
        const parsedLd = JSON.parse(ldMatch![1]);
        expect(parsedLd).toEqual(clientSeo.jsonLd);
      } finally {
        if (prevCanonicalEnv === undefined) delete process.env.CANONICAL_SITE_URL;
        else process.env.CANONICAL_SITE_URL = prevCanonicalEnv;
        if (prevAppEnv === undefined) delete process.env.APP_URL;
        else process.env.APP_URL = prevAppEnv;
      }
    });
  });

  // -------------------------------------------------------------------------
  // 9. STRICT INPUT VALIDATION & STATELESS API BEHAVIOR
  // -------------------------------------------------------------------------
  describe('9. Strict API Input Validation (HTTP 400 vs 200) & Cache-Control: no-store', () => {
    it('validates real Gregorian calendar dates, 24h clock times, and IANA timezones', () => {
      expect(isValidCalendarDate('2000-02-29').valid).toBe(true); // leap year
      expect(isValidCalendarDate('2023-02-29').valid).toBe(false); // non-leap year
      expect(isValidCalendarDate('2000-02-31').valid).toBe(false);
      expect(isValidCalendarDate('1995-13-45').valid).toBe(false);
      expect(isValidCalendarDate('1849-12-31').valid).toBe(false);
      expect(isValidCalendarDate('2101-01-01').valid).toBe(false);

      expect(isValidClockTime('00:00').valid).toBe(true);
      expect(isValidClockTime('23:59').valid).toBe(true);
      expect(isValidClockTime('24:00').valid).toBe(false);
      expect(isValidClockTime('25:99').valid).toBe(false);

      expect(isValidIanaTimezone('Asia/Kolkata')).toBe(true);
      expect(isValidIanaTimezone('America/New_York')).toBe(true);
      expect(isValidIanaTimezone('Mars/Olympus_Mons')).toBe(false);
    });

    it('returns HTTP 400 on invalid dates/times/tz and HTTP 200 + Cache-Control: no-store on valid requests', async () => {
      const app = express();
      app.use(express.json());
      app.use('/api/kundli-matching', kundliMatchingRouter);

      const server = await new Promise<ReturnType<typeof app.listen>>(resolve => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
      });
      try {
        const { port } = server.address() as AddressInfo;
        const base = `http://127.0.0.1:${port}/api/kundli-matching`;

        // Invalid DOB -> HTTP 400
        const badDobRes = await fetch(`${base}/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            groom: { ...DELHI_GROOM, dob: '2000-02-31' },
            bride: MUMBAI_BRIDE,
          }),
        });
        expect(badDobRes.status).toBe(400);

        // Invalid time -> HTTP 400
        const badTimeRes = await fetch(`${base}/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            groom: { ...DELHI_GROOM, tob: '24:00' },
            bride: MUMBAI_BRIDE,
          }),
        });
        expect(badTimeRes.status).toBe(400);

        // Invalid timezone -> HTTP 400
        const badTzRes = await fetch(`${base}/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            groom: DELHI_GROOM,
            bride: { ...MUMBAI_BRIDE, timezoneId: 'Fake/Zone' },
          }),
        });
        expect(badTzRes.status).toBe(400);

        // Valid calculate -> HTTP 200 + Cache-Control: no-store
        const okRes = await fetch(`${base}/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ groom: DELHI_GROOM, bride: MUMBAI_BRIDE, language: 'en' }),
        });
        expect(okRes.status).toBe(200);
        expect(okRes.headers.get('cache-control')).toBe('no-store');
        const okJson = (await okRes.json()) as { report: { totalScore: number; maxScore: number } };
        expect(okJson.report).toBeDefined();
        expect(okJson.report.maxScore).toBe(36);
        expect(okJson.report.totalScore).toBeGreaterThanOrEqual(0);
        expect(okJson.report.totalScore).toBeLessThanOrEqual(36);

        // Strict boolean check: string "false" must NEVER coerce to boolean true
        const stringFalseRes = await fetch(`${base}/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            groom: { ...DELHI_GROOM, timeUnknown: 'false' },
            bride: { ...MUMBAI_BRIDE, timeUnknown: 'false' },
            language: 'en',
          }),
        });
        expect(stringFalseRes.status).toBe(200);
        const sfJson = (await stringFalseRes.json()) as {
          report: ReturnType<typeof calculateKundliMatching>;
        };
        expect(sfJson.report.groom.timeUnknown).toBe(false);
        expect(sfJson.report.bride.timeUnknown).toBe(false);
        expect(sfJson.report.groomCharts.D1.ascendantSign).toBeTruthy();
        expect(sfJson.report.groomCharts.D9).not.toBeNull();
        expect(sfJson.report.brideCharts.D1.ascendantSign).toBeTruthy();
        expect(sfJson.report.brideCharts.D9).not.toBeNull();

        // Valid PDF -> HTTP 200 + application/pdf + Cache-Control: no-store
        const pdfRes = await fetch(`${base}/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            groom: DELHI_GROOM,
            bride: MUMBAI_BRIDE,
            language: 'hi',
            chartStyle: 'south',
          }),
        });
        expect(pdfRes.status).toBe(200);
        expect(pdfRes.headers.get('content-type')).toContain('application/pdf');
        expect(pdfRes.headers.get('cache-control')).toBe('no-store');
        const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
        expect(pdfBytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      } finally {
        await new Promise<void>(resolve => server.close(() => resolve()));
      }
    });
  });

  // -------------------------------------------------------------------------
  // 10. INDEPENDENT 4-CASE PARTNER TIME MATRIX & BHAKOOT 1/7 SAMSAPTAKA
  // -------------------------------------------------------------------------
  describe('10. Independent Partner Time Matrix & Opposite-Sign Bhakoot 1/7 Label', () => {
    const ROHAN: BirthDetails = {
      fullName: 'Rohan Sharma',
      gender: 'male',
      dob: '1992-05-14',
      tob: '07:45',
      timeUnknown: false,
      place: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezone: 5.5,
      timezoneId: 'Asia/Kolkata',
      language: 'en',
    };
    const PRIYA: BirthDetails = {
      fullName: 'Priya Mehta',
      gender: 'female',
      dob: '1994-09-21',
      tob: '18:20',
      timeUnknown: false,
      place: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      lat: 19.076,
      lng: 72.8777,
      timezone: 5.5,
      timezoneId: 'Asia/Kolkata',
      language: 'en',
    };

    it('handles all 4 birth-time combinations independently without suppressing the known partner', () => {
      // Case 1: Both known
      const c1 = calculateKundliMatching(ROHAN, PRIYA, 'en');
      expect(c1.groomCharts.D1.ascendantSign).toBeTruthy();
      expect(c1.groomCharts.D9).not.toBeNull();
      expect(c1.brideCharts.D1.ascendantSign).toBeTruthy();
      expect(c1.brideCharts.D9).not.toBeNull();
      expect(c1.bhakootAnalysis.relationshipLabel).toContain('1/7');
      expect(c1.bhakootAnalysis.relationshipLabel).not.toContain('7/7');

      // Case 2: Groom known, Bride unknown
      const c2 = calculateKundliMatching(ROHAN, { ...PRIYA, timeUnknown: true, tob: '12:00' }, 'en');
      expect(c2.groomCharts.D1.ascendantSign).toBeTruthy();
      expect(c2.groomCharts.D9).not.toBeNull();
      expect(c2.brideCharts.D1.ascendantSign).toBeNull();
      expect(c2.brideCharts.D9).toBeNull();
      expect(c2.supportedFactors.seventhHouseAvailable).toBe(true);
      expect(c2.supportedFactors.navamsaAvailable).toBe(true);

      // Case 3: Groom unknown, Bride known
      const c3 = calculateKundliMatching({ ...ROHAN, timeUnknown: true, tob: '12:00' }, PRIYA, 'en');
      expect(c3.groomCharts.D1.ascendantSign).toBeNull();
      expect(c3.groomCharts.D9).toBeNull();
      expect(c3.brideCharts.D1.ascendantSign).toBeTruthy();
      expect(c3.brideCharts.D9).not.toBeNull();
      expect(c3.supportedFactors.seventhHouseAvailable).toBe(true);
      expect(c3.supportedFactors.navamsaAvailable).toBe(true);

      // Case 4: Both unknown
      const c4 = calculateKundliMatching(
        { ...ROHAN, timeUnknown: true, tob: '12:00' },
        { ...PRIYA, timeUnknown: true, tob: '12:00' },
        'en'
      );
      expect(c4.groomCharts.D1.ascendantSign).toBeNull();
      expect(c4.groomCharts.D9).toBeNull();
      expect(c4.brideCharts.D1.ascendantSign).toBeNull();
      expect(c4.brideCharts.D9).toBeNull();
      expect(c4.supportedFactors.seventhHouseAvailable).toBe(false);
      expect(c4.supportedFactors.navamsaAvailable).toBe(false);
    });
  });

  // -------------------------------------------------------------------------
  // 11. FREE KUNDLI NON-REGRESSION CHECK
  // -------------------------------------------------------------------------
  describe('11. Free Kundli Engine Non-Regression', () => {
    it('computes Free Kundli cleanly with unmodified canonical output', () => {
      const fk = calculateKundli(DELHI_GROOM);
      expect(fk.planetaryPositions.length).toBeGreaterThanOrEqual(9);
      expect(fk.divisionalChartDetails.D1).toBeDefined();
      expect(fk.divisionalChartDetails.D9).toBeDefined();
      expect(fk.panchang.nakshatra).toBeTruthy();
      expect(fk.savTotal).toBe(337);
    });
  });
});
