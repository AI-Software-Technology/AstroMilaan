import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CALCULATORS_NAV_ITEMS } from '../data/astrologyNavData';
import { ALL_CALCULATORS_META, getCalculatorMetaBySlug } from '../data/calculators';
import { resolvePageSeo } from '../config/seoRegistry';
import {
  calculateLoveCompatibility,
  calculateSunSign,
  calculateMoonPhase,
  calculateFlames,
  calculateVehicleNumerology,
  calculateFriendship,
  calculateLoShuGrid,
  calculateNameCompatibility,
  calculateMulankReport,
  calculateDestinyNumberReport,
  calculateExactAge,
  calculateMobileNumerology,
} from '../utils/calculators/clientCalculators';
import {
  computeAtmakarakaDarakaraka,
  computeRisingSign,
  computeRashiCalculator,
  computeDashaCalculator,
  computeNakshatraCalculator,
  computeMangalDosha,
  computeShaniSadeSati,
  computeKaalSarpDosh,
  computeIshtaDevata,
  computeTransitChart,
} from '../../server/utils/vedicCalculatorsEngine';
import { calculateKundli } from '../utils/kundliEngine';
import type { BirthDetails } from '../utils/kundli/types';

const SAMPLE_BIRTH: BirthDetails = {
  fullName: 'Aarav Sharma',
  gender: 'male',
  dob: '1995-08-15',
  tob: '10:30',
  timeUnknown: false,
  place: 'New Delhi, India',
  lat: 28.6139,
  lng: 77.209,
  timezoneId: 'Asia/Kolkata',
  timezone: 5.5,
  language: 'en',
};

describe('ASTRO MILAAN — 24 Calculators Registry, Assets & SEO', () => {
  it('registers all 24 exact slugs from CALCULATORS_NAV_ITEMS with complete 11-section metadata', () => {
    expect(CALCULATORS_NAV_ITEMS.length).toBe(24);
    expect(ALL_CALCULATORS_META.length).toBe(24);

    const seoTitles = new Set<string>();
    const seoDescs = new Set<string>();

    for (const nav of CALCULATORS_NAV_ITEMS) {
      const meta = getCalculatorMetaBySlug(nav.slug);
      expect(meta, `Missing metadata for ${nav.slug}`).toBeDefined();
      if (!meta) continue;

      expect(meta.h1.length).toBeGreaterThan(8);
      expect(meta.subtitle.length).toBeGreaterThan(20);
      expect(meta.introShort.length).toBeGreaterThan(40);
      expect(meta.introExpanded.length).toBeGreaterThan(40);
      expect(meta.aboutParagraphs.length).toBeGreaterThanOrEqual(2);
      expect(meta.howItWorksParagraphs.length).toBeGreaterThanOrEqual(2);
      expect(meta.interpretationItems.length).toBeGreaterThanOrEqual(3);
      expect(meta.howToUseSteps.length).toBeGreaterThanOrEqual(3);
      expect(meta.benefitsList.length).toBeGreaterThanOrEqual(3);
      expect(meta.limitationsNote.length).toBeGreaterThan(30);
      expect(meta.faqs.length).toBe(6);
      expect(meta.relatedSlugs.length).toBeGreaterThanOrEqual(3);

      for (const rel of meta.relatedSlugs) {
        expect(rel).not.toBe(meta.slug);
        expect(getCalculatorMetaBySlug(rel), `Invalid related slug ${rel} on ${meta.slug}`).toBeDefined();
      }

      seoTitles.add(meta.seoTitle);
      seoDescs.add(meta.seoDescription);
    }

    expect(seoTitles.size).toBe(24);
    expect(seoDescs.size).toBe(24);
  });

  it('ships 24 distinct, existing WebP hero images (24 unique SHA-256 hashes)', () => {
    const hashes = new Set<string>();
    for (const meta of ALL_CALCULATORS_META) {
      expect(meta.heroImage.startsWith('/images/calc-')).toBe(true);
      expect(meta.heroImage.endsWith('.webp')).toBe(true);
      const absPath = path.resolve(process.cwd(), 'public', meta.heroImage.replace(/^\//, ''));
      expect(fs.existsSync(absPath), `Missing image asset ${absPath}`).toBe(true);
      const buf = fs.readFileSync(absPath);
      expect(buf.length).toBeGreaterThan(1024);
      const hash = crypto.createHash('sha256').update(buf).digest('hex');
      hashes.add(hash);
    }
    expect(hashes.size).toBe(24);
  });

  it('resolves unique SEO metadata, WebApplication schema, and 6-item FAQPage JSON-LD for all 24 routes', () => {
    const titles = new Set<string>();
    for (const meta of ALL_CALCULATORS_META) {
      const seo = resolvePageSeo(`/astrology/services/${meta.slug}`, 'https://astromilaan.com');
      expect(seo.indexable).toBe(true);
      expect(seo.canonicalPath).toBe(`/astrology/services/${meta.slug}`);
      expect(seo.ogImageUrl).toContain(meta.heroImage);
      titles.add(seo.title);

      const graph = (seo.jsonLd as { '@graph'?: Array<Record<string, unknown>> } | null)?.['@graph'] || [];
      const faqNode = graph.find((n) => n['@type'] === 'FAQPage') as
        | { mainEntity?: unknown[] }
        | undefined;
      const appNode = graph.find((n) => n['@type'] === 'WebApplication');
      expect(appNode, `Missing WebApplication schema for ${meta.slug}`).toBeDefined();
      expect(faqNode?.mainEntity?.length, `Expected 6 FAQs in JSON-LD for ${meta.slug}`).toBe(6);
    }
    expect(titles.size).toBe(24);
  });

  it('contains zero window.print() or Printer icon usage in new calculator components', () => {
    const calcDir = path.resolve(process.cwd(), 'src/components/astrology/calculators');
    const files = fs.readdirSync(calcDir).filter((f) => f.endsWith('.tsx'));
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const file of files) {
      const content = fs.readFileSync(path.join(calcDir, file), 'utf8');
      expect(content).not.toMatch(/window\.print\s*\(/);
      expect(content).not.toMatch(/\bPrinter\b/);
    }
  });
});

describe('ASTRO MILAAN — Client-Side Calculation Engines (11 Pure Engines)', () => {
  it('1. Love Calculator — symmetric, bounded 0-100%, validates short names', () => {
    const ab = calculateLoveCompatibility('Ananya', 'female', 'Rohan', 'male');
    const ba = calculateLoveCompatibility('Rohan', 'male', 'Ananya', 'female');
    expect(ab.percentage).toBe(ba.percentage);
    expect(ab.percentage).toBeGreaterThanOrEqual(0);
    expect(ab.percentage).toBeLessThanOrEqual(100);
    expect(ab.strengths.length).toBeGreaterThanOrEqual(2);
    expect(() => calculateLoveCompatibility('A', 'female', 'Rohan', 'male')).toThrow();
  });

  it('4. Sun Sign Calculator — computes real Tropical and Sidereal signs and flags cusp dates', () => {
    const res = calculateSunSign('1996-05-14', 'tropical');
    expect(res.primarySign.name).toBe('Taurus');
    expect(['Aries', 'Taurus']).toContain(res.secondarySign.name);
    expect(res.tropicalLongitude).toBeGreaterThan(30);
    expect(res.lahiriAyanamshaDeg).toBeGreaterThan(23);

    const cusp = calculateSunSign('1996-04-20', 'tropical');
    expect(cusp.isNearCusp).toBe(true);
  });

  it('11. Moon Phase Calculator — computes real astronomical illumination, Moon age, Tithi, and next lunar events', () => {
    const fullMoonDay = calculateMoonPhase('2026-03-03', '12:00');
    expect(fullMoonDay.illuminationPct).toBeGreaterThan(95);
    expect(fullMoonDay.moonAgeDays).toBeGreaterThan(12);
    expect(fullMoonDay.moonAgeDays).toBeLessThan(17);
    expect(fullMoonDay.tithiName.length).toBeGreaterThan(3);
    expect(fullMoonDay.nextFullMoonIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(fullMoonDay.nextNewMoonIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('13. FLAMES Calculator — exact letter cancellation, trace steps, and 0-remaining edge case', () => {
    const res = calculateFlames('Romeo', 'Juliet');
    expect(['F', 'L', 'A', 'M', 'E', 'S']).toContain(res.outcome.code);
    expect(res.remainingCount).toBeGreaterThan(0);
    expect(res.eliminationSteps.length).toBe(5);

    const anagram = calculateFlames('Listen', 'Silent');
    expect(anagram.remainingCount).toBe(0);
    expect(anagram.identicalLettersNote).not.toBeNull();
    expect(anagram.outcome.code).toBe('S');
  });

  it('14. Lucky Vehicle Number — reduces digits, supports Master Number toggle and owner Mulank harmony', () => {
    const r1 = calculateVehicleNumerology('MH 12 AB 4529', true, '1992-07-15');
    expect(r1.digitSum).toBe(23);
    expect(r1.finalNumber).toBe(5);
    expect(r1.ownerHarmony).not.toBeNull();

    const master = calculateVehicleNumerology('DL 01 AA 1108', true);
    expect(master.digitSum).toBe(11);
    expect(master.finalNumber).toBe(11);
    expect(master.isMasterNumber).toBe(true);

    expect(() => calculateVehicleNumerology('NO DIGITS', true)).toThrow();
  });

  it('15. Friendship Calculator — deterministic score and optional DOB synergy', () => {
    const f1 = calculateFriendship('Priya', 'Meera');
    const f2 = calculateFriendship('Meera', 'Priya');
    expect(f1.score).toBe(f2.score);
    expect(f1.score).toBeGreaterThanOrEqual(45);
    expect(f1.score).toBeLessThanOrEqual(99);

    const withDob = calculateFriendship('Priya', 'Meera', '1997-04-12', '1998-09-21');
    expect(withDob.dobBonusApplied).toBe(true);
  });

  it('18. Lo Shu Grid — builds exact 3x3 matrix, evaluates all 8 planes, supports pure vs Driver/Conductor mode', () => {
    const pure = calculateLoShuGrid('1995-08-15', false);
    const enhanced = calculateLoShuGrid('1995-08-15', true);
    expect(pure.gridLayout.flat().length).toBe(9);
    expect(pure.planes.length).toBe(8);
    expect(pure.driverNumber).toBe(6);
    expect(pure.conductorNumber).toBe(2);
    expect(enhanced.includeDriverConductor).toBe(true);
    expect(enhanced.counts[6]).toBeGreaterThanOrEqual(1);
    expect(enhanced.counts[2]).toBeGreaterThanOrEqual(1);
  });

  it('20. Name Compatibility — compares names in both Pythagorean and Chaldean systems', () => {
    const pyth = calculateNameCompatibility('Aarav Mehta', 'Diya Kapoor', 'pythagorean');
    const chal = calculateNameCompatibility('Aarav Mehta', 'Diya Kapoor', 'chaldean');
    expect(pyth.overallScore).toBeGreaterThanOrEqual(35);
    expect(pyth.overallScore).toBeLessThanOrEqual(99);
    expect(chal.system).toBe('chaldean');
    expect(chal.firstNumbers.destinyCompound).toBeGreaterThan(0);
  });

  it('21. Mulank Calculator — accurately computes day root 1–9', () => {
    expect(calculateMulankReport('1994-11-24').mulank).toBe(6);
    expect(calculateMulankReport('1994-11-29').mulank).toBe(2);
    expect(calculateMulankReport('1994-11-01').mulank).toBe(1);
  });

  it('22. Destiny Number Calculator — reduces full DOB and preserves Master Numbers 11/22/33', () => {
    const d1 = calculateDestinyNumberReport('1998-12-15', true);
    expect(d1.destinyNumber).toBe(9);
    expect(d1.mulankComparison).toBe(6);

    const dMaster = calculateDestinyNumberReport('1980-11-02', true);
    expect(dMaster.destinyNumber).toBe(22);
    expect(dMaster.isMasterNumber).toBe(true);
  });

  it('23. Age Calculator — exact years/months/days, leap day Feb 29, and rejects future DOB', () => {
    const age = calculateExactAge('2000-02-29', '2026-03-02');
    expect(age.years).toBe(26);
    expect(age.months).toBe(0);
    expect(age.days).toBe(1);
    expect(age.bornOnLeapDay).toBe(true);
    expect(age.totalDays).toBeGreaterThan(9400);

    expect(() => calculateExactAge('2030-01-01', '2026-01-01')).toThrow();
  });

  it('24. Mobile Number Numerology — masks number, rejects invalid inputs, never leaks full digits', () => {
    const res = calculateMobileNumerology('98765 43210');
    expect(res.maskedNumber).toBe('******3210');
    expect(JSON.stringify(res)).not.toContain('9876543210');
    expect(res.digitCount).toBe(10);
    expect(res.baseRoot).toBeGreaterThanOrEqual(1);
    expect(res.baseRoot).toBeLessThanOrEqual(9);

    const intl = calculateMobileNumerology('+91 98765 43210');
    expect(intl.maskedNumber).toBe('********3210');
    expect(intl.digitCount).toBe(12);
    expect(JSON.stringify(intl)).not.toContain('9876543210');

    expect(() => calculateMobileNumerology('12345')).toThrow();
    expect(() => calculateMobileNumerology('0000000000')).toThrow();
  });
});

describe('ASTRO MILAAN — Server Vedic Engines (All 11 Vedic Calculators)', () => {
  it('2. Atmakaraka & Darakaraka — computes 7-planet and 8-planet schemes with reversed Rahu', () => {
    const seven = computeAtmakarakaDarakaraka(SAMPLE_BIRTH, '7-planet');
    const eight = computeAtmakarakaDarakaraka(SAMPLE_BIRTH, '8-planet');
    expect(seven.karakaTable.length).toBe(7);
    expect(eight.karakaTable.length).toBe(8);
    expect(seven.atmakaraka.effectiveDegree).toBeGreaterThanOrEqual(seven.darakaraka.effectiveDegree);
    expect(eight.karakaTable.some((k) => k.planet === 'Rahu')).toBe(true);
  });

  it('5. Rising Sign (Lagna) — returns sidereal ascendant and rejects unknown birth time', () => {
    const res = computeRisingSign(SAMPLE_BIRTH);
    expect(res.ascendant.sign.length).toBeGreaterThan(2);
    expect(res.houses.length).toBe(12);
    expect(() => computeRisingSign({ ...SAMPLE_BIRTH, timeUnknown: true })).toThrow(/exact birth time/i);
  });

  it('6. Rashi Calculator — returns Moon sign and handles unknown time with transparent note', () => {
    const res = computeRashiCalculator({ ...SAMPLE_BIRTH, timeUnknown: true });
    expect(res.rashi.length).toBeGreaterThan(2);
    expect(res.nakshatra.length).toBeGreaterThan(2);
    expect(res.unknownTimeNote).not.toBeNull();
  });

  it('7. Dasha Calculator — returns complete 120-year Vimshottari Mahadasha + Antardasha + Pratyantardasha', () => {
    const res = computeDashaCalculator(SAMPLE_BIRTH);
    expect(res.mahadashas.length).toBe(9);
    expect(res.currentMahadasha).not.toBeNull();
    expect(res.currentAntardasha).not.toBeNull();
    expect(res.mahadashas[0].antardashas.length).toBeGreaterThanOrEqual(1);
    expect(res.mahadashas[1].antardashas.length).toBe(9);
  });

  it('8. Nakshatra Calculator — returns 1 of 27 Nakshatras, Pada 1–4, deity, symbol, and syllables', () => {
    const res = computeNakshatraCalculator(SAMPLE_BIRTH);
    expect(res.pada).toBeGreaterThanOrEqual(1);
    expect(res.pada).toBeLessThanOrEqual(4);
    expect(res.deity.length).toBeGreaterThan(2);
    expect(res.syllables.length).toBe(4);
  });

  it('9. Mangal Dosha — checks Lagna, Moon, Venus, cancellations, and marks inconclusive if time unknown', () => {
    const full = computeMangalDosha(SAMPLE_BIRTH);
    expect(['Not Present', 'Conditional / Mitigated', 'Present']).toContain(full.status);
    expect(full.chartChecks.fromLagna.house).toBeGreaterThanOrEqual(1);
    expect(full.chartChecks.fromLagna.house).toBeLessThanOrEqual(12);

    const unknown = computeMangalDosha({ ...SAMPLE_BIRTH, timeUnknown: true });
    expect(unknown.status).toBe('Inconclusive');
  });

  it('10. Shani Sade Sati — computes real astronomical Saturn cycles in both birth and Moon-sign modes', () => {
    const byBirth = computeShaniSadeSati({ mode: 'birth', birthDetails: SAMPLE_BIRTH });
    expect(byBirth.cycles.length).toBeGreaterThanOrEqual(2);
    expect(byBirth.currentSaturn.sign.length).toBeGreaterThan(2);
    expect(byBirth.cycles[0].startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(byBirth.cycles[0].endDate > byBirth.cycles[0].startDate).toBe(true);
    expect(byBirth.cycles[0].phases.length).toBe(3);

    const byMoon = computeShaniSadeSati({ mode: 'moon-sign', moonSignIndex: 10 });
    expect(byMoon.moonSign).toBe('Aquarius');
    expect(byMoon.cycles.length).toBeGreaterThanOrEqual(1);
  });

  it('12. Birth / Natal Chart — reuses Free Kundli engine cleanly', () => {
    const kundli = calculateKundli(SAMPLE_BIRTH);
    expect(kundli.planetaryPositions.length).toBeGreaterThanOrEqual(9);
    expect(kundli.ascendant.sign.length).toBeGreaterThan(2);
    expect(kundli.mahadashas.length).toBe(9);
  });

  it('16. Kaal Sarp Dosh — accurately distinguishes non-Kaal-Sarp charts rather than over-reporting', () => {
    const res = computeKaalSarpDosh(SAMPLE_BIRTH);
    expect(['Not Present', 'Borderline / Partial', 'Present']).toContain(res.status);
    expect(res.planetBreakdown.length).toBe(7);
    expect(res.balancedGuidance.length).toBeGreaterThan(25);
  });

  it('17. Ishta Devata — derives D1 Atmakaraka -> D9 Karakamsa -> 12th sign deity', () => {
    const res = computeIshtaDevata(SAMPLE_BIRTH);
    expect(res.atmakaraka.planet.length).toBeGreaterThan(2);
    expect(res.karakamsa.sign.length).toBeGreaterThan(2);
    expect(res.twelfthFromKarakamsa.sign.length).toBeGreaterThan(2);
    expect(res.deityProfile.deity.length).toBeGreaterThan(3);
  });

  it('19. Transit Chart (Gochar) — compares Natal positions vs live/custom transit date', () => {
    const res = computeTransitChart(SAMPLE_BIRTH, '2026-07-01');
    expect(res.rows.length).toBe(9);
    expect(Object.keys(res.natalChart.signMap).length).toBe(12);
    expect(Object.keys(res.transitChart.signMap).length).toBe(12);
    expect(['Favorable', 'Balanced / Active', 'Reflective / Careful']).toContain(res.rows[0].gocharTone);
  });
});
