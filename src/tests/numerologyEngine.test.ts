/**
 * ASTRO MILAAN — Comprehensive Numerology Module Test Suite (20 Required Checks)
 *
 * Covers:
 *  1. Mulank / Birth Number calculations (15-12-1998 -> 6, single digit, 29 -> 2, 11/22 flag)
 *  2. Bhagyank / Life Path Number calculations (15-12-1998 -> 9)
 *  3. Pythagorean 1–9 alphabet mapping (all 26 letters verified)
 *  4. Chaldean 1–8 alphabet mapping (all 26 letters verified, 9 unassigned)
 *  5. Destiny / Expression Number (Pythagorean & Chaldean hand-verified)
 *  6. Soul Urge Number (vowels only, including Y vowel vs consonant distinction)
 *  7. Personality Number (consonants only)
 *  8. Master Number 11 preservation (Pythagorean) vs compound+root (Chaldean)
 *  9. Master Number 22 preservation (Pythagorean)
 * 10. Master Number 33 preservation (Pythagorean)
 * 11. Chaldean compound total & traditional compound interpretation
 * 12. Empty / invalid name validation
 * 13. Invalid / rollover DOB validation
 * 14. Special characters, hyphens, apostrophes, accents, and spaces handling
 * 15. Exact vowel/consonant partitioning invariant (Destiny = Soul Urge + Personality)
 * 16. Switching between Pythagorean & Chaldean produces genuinely distinct name results
 * 17. Full NumerologyProfileReport (Sun Number, Karmic Debt 13/14/16/19, step traces)
 * 18. SEO registry metadata, canonical stability, JSON-LD (WebApplication, BreadcrumbList, FAQPage), sitemap & aliases
 * 19. Data completeness (9 core numbers, 3 master numbers, 10 exact FAQs)
 * 20. Navigation & route integrity (7 exact Panchang dropdown items + /astrology/services/numerology resolution)
 */

import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  buildNumerologyGuidePdfFilename,
  buildNumerologyProfilePdfFilename,
  generateNumerologyGuidePdfBuffer,
  generateNumerologyProfilePdfBuffer,
} from '../../server/utils/numerologyPdfGenerator';
import {
  PYTHAGOREAN_MAP,
  calculatePythagoreanNameNumbers,
  classifyLetterVowel,
  normalizeNameWords,
  reduceNumberWithSteps,
} from '../utils/numerology/pythagorean';
import {
  CHALDEAN_MAP,
  calculateChaldeanNameNumbers,
  getChaldeanCompoundInterpretation,
} from '../utils/numerology/chaldean';
import {
  calculateLifePathNumber,
  calculateMulank,
  calculateNumerologyProfile,
  calculateSunNumber,
  parseBirthDateStrict,
  validateNumerologyInputs,
} from '../utils/numerology/numerologyEngine';
import {
  MASTER_NUMBER_PROFILES,
  NUMEROLOGY_CORE_NUMBERS,
  NUMEROLOGY_FAQS,
} from '../data/numerology/numerologyData';
import {
  PANCHANG_NAV_ITEMS,
  getAstroSubPageBySlug,
} from '../data/astrologyNavData';
import {
  getPublicSitemapEntries,
  resolveCanonicalRedirectTarget,
  resolvePageSeo,
} from '../config/seoRegistry';

describe('ASTRO MILAAN — Numerology Module (20-Point Verification)', () => {
  it('1. calculates Mulank / Birth Number accurately from day of birth (15-12-1998 -> 6)', () => {
    const dob = parseBirthDateStrict('15-12-1998');
    expect(dob).not.toBeNull();
    const mulank = calculateMulank(dob!);
    expect(mulank.number).toBe(6);
    expect(mulank.birthDay).toBe(15);
    expect(mulank.isMasterBirthDay).toBe(false);

    // Single-digit birth day
    const dobSingle = parseBirthDateStrict('1995-04-07')!;
    expect(calculateMulank(dobSingle).number).toBe(7);

    // 29th -> 2 + 9 = 11 -> 1 + 1 = 2 (strictly 1-9 for Mulank)
    const dob29 = parseBirthDateStrict('1990-08-29')!;
    expect(calculateMulank(dob29).number).toBe(2);

    // 11th -> Mulank 2 with transparent Master birthday flag
    const dob11 = parseBirthDateStrict('1994-03-11')!;
    const mulank11 = calculateMulank(dob11);
    expect(mulank11.number).toBe(2);
    expect(mulank11.isMasterBirthDay).toBe(true);
  });

  it('2. calculates Bhagyank / Life Path Number accurately for worked example 15-12-1998 -> 9', () => {
    const dob = parseBirthDateStrict('1998-12-15')!;
    const lpPyth = calculateLifePathNumber(dob, 'pythagorean');
    expect(lpPyth.dayReduced).toBe(6);
    expect(lpPyth.monthReduced).toBe(3);
    expect(lpPyth.yearReduced).toBe(9);
    expect(lpPyth.compoundTotal).toBe(18);
    expect(lpPyth.number).toBe(9);
    expect(lpPyth.isMasterNumber).toBe(false);
  });

  it('3. verifies every single letter A–Z in the Pythagorean 1–9 table', () => {
    const expected: Record<string, number> = {
      A: 1, J: 1, S: 1,
      B: 2, K: 2, T: 2,
      C: 3, L: 3, U: 3,
      D: 4, M: 4, V: 4,
      E: 5, N: 5, W: 5,
      F: 6, O: 6, X: 6,
      G: 7, P: 7, Y: 7,
      H: 8, Q: 8, Z: 8,
      I: 9, R: 9,
    };
    expect(Object.keys(PYTHAGOREAN_MAP).sort()).toHaveLength(26);
    for (const [letter, val] of Object.entries(expected)) {
      expect(PYTHAGOREAN_MAP[letter]).toBe(val);
    }
  });

  it('4. verifies every single letter A–Z in the Chaldean 1–8 table (9 strictly unassigned)', () => {
    const expected: Record<string, number> = {
      A: 1, I: 1, J: 1, Q: 1, Y: 1,
      B: 2, K: 2, R: 2,
      C: 3, G: 3, L: 3, S: 3,
      D: 4, M: 4, T: 4,
      E: 5, H: 5, N: 5, X: 5,
      U: 6, V: 6, W: 6,
      O: 7, Z: 7,
      F: 8, P: 8,
    };
    expect(Object.keys(CHALDEAN_MAP).sort()).toHaveLength(26);
    expect(Object.values(CHALDEAN_MAP)).not.toContain(9);
    for (const [letter, val] of Object.entries(expected)) {
      expect(CHALDEAN_MAP[letter]).toBe(val);
    }
  });

  it('5. computes hand-verified Destiny / Expression Numbers in both Pythagorean and Chaldean', () => {
    // "AARAV SHARMA"
    // Pythagorean:
    //   A(1)+A(1)+R(9)+A(1)+V(4) = 16
    //   S(1)+H(8)+A(1)+R(9)+M(4)+A(1) = 24
    //   Total = 40 -> 4 + 0 = 4
    const pyth = calculatePythagoreanNameNumbers('Aarav Sharma');
    expect(pyth.destiny.compoundTotal).toBe(40);
    expect(pyth.destiny.number).toBe(4);

    // Chaldean:
    //   A(1)+A(1)+R(2)+A(1)+V(6) = 11
    //   S(3)+H(5)+A(1)+R(2)+M(4)+A(1) = 16
    //   Total = 27 -> 2 + 7 = 9
    const chald = calculateChaldeanNameNumbers('Aarav Sharma');
    expect(chald.destiny.compoundTotal).toBe(27);
    expect(chald.destiny.number).toBe(9);
  });

  it('6. computes Soul Urge Number from vowels only and distinguishes Y as vowel vs consonant', () => {
    // "Aarav Sharma" vowels: A, A, A, A, A -> 5 * 1 = 5 in both systems
    const pyth = calculatePythagoreanNameNumbers('Aarav Sharma');
    expect(pyth.soulUrge.compoundTotal).toBe(5);
    expect(pyth.soulUrge.number).toBe(5);

    // Y in MARY (no adjacent A/E/I/O/U -> vowel) vs Y in YASH (starts syllable before A -> consonant)
    expect(classifyLetterVowel('MARY', 3).isVowel).toBe(true);
    expect(classifyLetterVowel('YASH', 0).isVowel).toBe(false);

    // MARY Pythagorean vowels: A(1) + Y(7) = 8
    const maryPyth = calculatePythagoreanNameNumbers('Mary');
    expect(maryPyth.soulUrge.compoundTotal).toBe(8);
    expect(maryPyth.soulUrge.number).toBe(8);

    // YASH Pythagorean vowels: A(1) only; consonants: Y(7)+S(1)+H(8)=16 -> 7
    const yashPyth = calculatePythagoreanNameNumbers('Yash');
    expect(yashPyth.soulUrge.compoundTotal).toBe(1);
    expect(yashPyth.personality.compoundTotal).toBe(16);
    expect(yashPyth.personality.number).toBe(7);
  });

  it('7. computes Personality Number from consonants only in both systems', () => {
    // "Aarav Sharma" consonants: R, V, S, H, R, M
    // Pythagorean: R(9)+V(4)+S(1)+H(8)+R(9)+M(4) = 35 -> 3+5 = 8
    const pyth = calculatePythagoreanNameNumbers('Aarav Sharma');
    expect(pyth.personality.compoundTotal).toBe(35);
    expect(pyth.personality.number).toBe(8);

    // Chaldean: R(2)+V(6)+S(3)+H(5)+R(2)+M(4) = 22 -> 2+2 = 4 (compound 22 preserved!)
    const chald = calculateChaldeanNameNumbers('Aarav Sharma');
    expect(chald.personality.compoundTotal).toBe(22);
    expect(chald.personality.number).toBe(4);
  });

  it('8. preserves Master Number 11 in Pythagorean while showing compound 11 + root 2 in Chaldean', () => {
    // 1990-02-07 -> Day 7, Month 2, Year 1+9+9+0=19->10->1? Wait: 7+2+1=10.
    // 1990-02-08 -> Day 8, Month 2, Year 1+9+9+0=19->1 -> 8+2+1 = 11!
    const dob11 = parseBirthDateStrict('1990-02-08')!;
    const pyth11 = calculateLifePathNumber(dob11, 'pythagorean');
    expect(pyth11.number).toBe(11);
    expect(pyth11.baseRoot).toBe(2);
    expect(pyth11.isMasterNumber).toBe(true);

    const chald11 = calculateLifePathNumber(dob11, 'chaldean');
    expect(chald11.compoundTotal).toBe(11);
    expect(chald11.number).toBe(2);
    expect(chald11.isMasterNumber).toBe(false);
  });

  it('9. preserves Master Number 22 in Pythagorean calculations', () => {
    // Day 22 -> preserved as 22? Let's test component sum = 22:
    // 1994-05-06 -> Day 6, Month 5, Year 1+9+9+4=23->5 => 16.
    // 1989-11-02 -> Day 2, Month 11 (preserved!), Year 1+9+8+9=27->9 => 2+11+9 = 22!
    const dob22 = parseBirthDateStrict('1989-11-02')!;
    const pyth22 = calculateLifePathNumber(dob22, 'pythagorean');
    expect(pyth22.compoundTotal).toBe(22);
    expect(pyth22.number).toBe(22);
    expect(pyth22.baseRoot).toBe(4);
    expect(pyth22.isMasterNumber).toBe(true);
  });

  it('10. preserves Master Number 33 in Pythagorean calculations', () => {
    // Direct reduction check for 33
    const red33 = reduceNumberWithSteps(33, { preserveMasterNumbers: true });
    expect(red33.finalValue).toBe(33);
    expect(red33.baseRoot).toBe(6);
    expect(red33.isMasterNumber).toBe(true);

    // Real birth date yielding 33: 1991-11-22 -> Day 22 (preserved), Month 11 (preserved), Year 1+9+9+1=20->2 => 35->8
    // 1989-11-22 -> 22+11+9 = 42.
    // What about 1979-11-11? Year 1+9+7+9=26->8, Month 11, Day 11 => 11+11+8=30.
    // 2009-11-11 -> Year 2+0+0+9 = 11 (preserved!), Month 11, Day 11 => 11 + 11 + 11 = 33!
    const dob33 = parseBirthDateStrict('2009-11-11')!;
    const pyth33 = calculateLifePathNumber(dob33, 'pythagorean');
    expect(pyth33.compoundTotal).toBe(33);
    expect(pyth33.number).toBe(33);
    expect(pyth33.baseRoot).toBe(6);
    expect(pyth33.isMasterNumber).toBe(true);
  });

  it('11. preserves Chaldean compound totals and provides compound interpretations', () => {
    const chald = calculateChaldeanNameNumbers('Aarav Sharma');
    expect(chald.destiny.compoundTotal).toBe(27);
    expect(chald.destiny.compoundInterpretation).not.toBeNull();
    expect(chald.destiny.compoundInterpretation?.compound).toBe(27);
    expect(chald.destiny.compoundInterpretation?.reducedRoot).toBe(9);
    expect(chald.destiny.compoundInterpretation?.title.length).toBeGreaterThan(3);

    // Compounds > 52 still get a graceful deterministic interpretation
    const highCompound = getChaldeanCompoundInterpretation(64);
    expect(highCompound).not.toBeNull();
    expect(highCompound?.reducedRoot).toBe(1);
  });

  it('12. rejects empty, whitespace-only, or non-alphabetic names cleanly', () => {
    expect(validateNumerologyInputs('', '1998-12-15').valid).toBe(false);
    expect(validateNumerologyInputs('   ', '1998-12-15').errors.fullName).toBeTruthy();
    expect(validateNumerologyInputs('12345 !!!', '1998-12-15').errors.fullName).toBeTruthy();
  });

  it('13. rejects invalid or calendar-rollover dates of birth cleanly', () => {
    expect(parseBirthDateStrict('2026-02-30')).toBeNull();
    expect(parseBirthDateStrict('1998-13-01')).toBeNull();
    expect(parseBirthDateStrict('not-a-date')).toBeNull();
    expect(validateNumerologyInputs('Aarav Sharma', '2026-02-30').valid).toBe(false);
    expect(validateNumerologyInputs('Aarav Sharma', '').errors.dateOfBirth).toBeTruthy();
  });

  it('14. handles special characters, hyphens, apostrophes, accented letters, and extra spaces cleanly', () => {
    expect(normalizeNameWords("  José-María   O'Connor  ")).toEqual(['JOSE', 'MARIA', 'O', 'CONNOR']);
    const clean = calculatePythagoreanNameNumbers('Jose Maria O Connor');
    const punctuated = calculatePythagoreanNameNumbers("  José-María   O'Connor!  ");
    expect(punctuated.destiny.compoundTotal).toBe(clean.destiny.compoundTotal);
    expect(punctuated.destiny.number).toBe(clean.destiny.number);
  });

  it('15. maintains exact vowel + consonant partitioning invariant (Destiny = Soul Urge + Personality)', () => {
    const sampleNames = ['Aarav Sharma', 'Priya Nair', 'Mary Lynn', 'Yash Vardhan', 'Dr. R. K. Verma'];
    for (const name of sampleNames) {
      const pyth = calculatePythagoreanNameNumbers(name);
      expect(pyth.destiny.compoundTotal).toBe(
        pyth.soulUrge.compoundTotal + pyth.personality.compoundTotal
      );
      expect(pyth.destiny.lettersUsed.length).toBe(
        pyth.soulUrge.lettersUsed.length + pyth.personality.lettersUsed.length
      );

      const chald = calculateChaldeanNameNumbers(name);
      expect(chald.destiny.compoundTotal).toBe(
        chald.soulUrge.compoundTotal + chald.personality.compoundTotal
      );
    }
  });

  it('16. produces genuinely distinct name calculations when switching Pythagorean vs Chaldean', () => {
    const pythProfile = calculateNumerologyProfile({
      fullName: 'Aarav Sharma',
      dateOfBirth: '1998-12-15',
      system: 'pythagorean',
    });
    const chaldProfile = calculateNumerologyProfile({
      fullName: 'Aarav Sharma',
      dateOfBirth: '1998-12-15',
      system: 'chaldean',
    });

    // Mulank remains invariant across systems (birth day 15 -> 6)
    expect(pythProfile.birthDateNumbers.mulank.number).toBe(6);
    expect(chaldProfile.birthDateNumbers.mulank.number).toBe(6);

    // Name Destiny & Personality differ authentically because alphabets differ
    expect(pythProfile.nameNumbers.destiny.compoundTotal).not.toBe(
      chaldProfile.nameNumbers.destiny.compoundTotal
    );
    expect(pythProfile.nameNumbers.destiny.number).toBe(4);
    expect(chaldProfile.nameNumbers.destiny.number).toBe(9);
    expect(pythProfile.nameNumbers.destinyCompoundInterpretation).toBeNull();
    expect(chaldProfile.nameNumbers.destinyCompoundInterpretation).not.toBeNull();
  });

  it('17. computes Sun Number, Karmic Debt (13, 14, 16, 19) detection, and step traces in full profile', () => {
    const dob19 = parseBirthDateStrict('1992-07-19')!;
    const sun = calculateSunNumber(dob19);
    // Day 19 -> 1+9=10 -> 1; Month 7 -> 7; 1+7 = 8
    expect(sun.number).toBe(8);

    const profile = calculateNumerologyProfile({
      fullName: 'Aarav Sharma',
      dateOfBirth: '1992-07-19',
      system: 'pythagorean',
    });
    expect(profile.karmicDebtNumbers.some((k) => k.compound === 19)).toBe(true);
    expect(profile.birthDateNumbers.mulank.steps.length).toBeGreaterThanOrEqual(2);
    expect(profile.birthDateNumbers.lifePath.steps.length).toBeGreaterThanOrEqual(4);
    expect(profile.nameNumbers.destiny.steps.length).toBeGreaterThanOrEqual(2);
  });

  it('18. configures canonical SEO metadata, query-param canonical stability, JSON-LD, sitemap & redirect aliases', () => {
    const seo = resolvePageSeo('/astrology/services/numerology', 'https://astromilaan.com');
    expect(seo.canonicalPath).toBe('/astrology/services/numerology');
    expect(seo.canonicalUrl).toBe('https://astromilaan.com/astrology/services/numerology');
    expect(seo.title).toBe(
      'Numerology – Calculate Your Mulank, Life Path and Destiny Number | ASTRO MILAAN'
    );
    expect(seo.description).toBe(
      'Explore numerology with ASTRO MILAAN. Calculate your Mulank, Life Path Number, Destiny Number, Soul Urge and Personality Number using Pythagorean and Chaldean numerology.'
    );
    expect(seo.indexable).toBe(true);

    // Query params must never generate duplicate canonicals
    const seoWithQuery = resolvePageSeo(
      '/astrology/services/numerology?system=chaldean&utm_source=test',
      'https://astromilaan.com'
    );
    expect(seoWithQuery.canonicalUrl).toBe(seo.canonicalUrl);

    // Schema.org JSON-LD graph includes WebApplication, BreadcrumbList, and FAQPage (10 FAQs)
    const graph = (seo.jsonLd?.['@graph'] as Array<Record<string, unknown>>) || [];
    const types = graph.map((node) => node['@type']);
    expect(types).toContain('WebApplication');
    expect(types).toContain('BreadcrumbList');
    expect(types).toContain('FAQPage');

    const faqNode = graph.find((node) => node['@type'] === 'FAQPage');
    expect((faqNode?.mainEntity as unknown[])?.length).toBe(10);

    // Sitemap & redirect aliases
    const sitemapPaths = getPublicSitemapEntries().map((e) => e.path);
    expect(sitemapPaths).toContain('/astrology/services/numerology');
    expect(resolveCanonicalRedirectTarget('/numerology')).toBe('/astrology/services/numerology');
    expect(resolveCanonicalRedirectTarget('/astrology/services/panchang-numerology')).toBe(
      '/astrology/services/numerology'
    );
  });

  it('19. provides complete editorial datasets for Numbers 1–9, Master Numbers 11/22/33, and 10 exact FAQs', () => {
    expect(NUMEROLOGY_CORE_NUMBERS).toHaveLength(9);
    expect(NUMEROLOGY_CORE_NUMBERS.map((n) => n.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const item of NUMEROLOGY_CORE_NUMBERS) {
      expect(item.strengths.length).toBeGreaterThanOrEqual(3);
      expect(item.challenges.length).toBeGreaterThanOrEqual(2);
      expect(item.careerTendencies.length).toBeGreaterThan(20);
      expect(item.relationshipTendencies.length).toBeGreaterThan(20);
    }

    expect(MASTER_NUMBER_PROFILES.map((m) => m.number)).toEqual([11, 22, 33]);
    expect(NUMEROLOGY_FAQS).toHaveLength(10);
    expect(NUMEROLOGY_FAQS[0].question).toBe('What numbers are considered in numerology?');
    expect(NUMEROLOGY_FAQS[9].question).toBe('What are Master Numbers 11, 22 and 33?');
  });

  it('20. preserves the exact 7-item Panchang dropdown order and resolves /astrology/services/numerology cleanly', () => {
    expect(PANCHANG_NAV_ITEMS).toHaveLength(7);
    expect(PANCHANG_NAV_ITEMS.map((item) => item.label)).toEqual([
      'Today Panchang',
      'Rahu Kaal',
      'Choghadiya',
      'Tithi',
      'Vaar',
      'Shubh Muhurat',
      'Numerology',
    ]);
    expect(PANCHANG_NAV_ITEMS[6].slug).toBe('numerology');
    expect(getAstroSubPageBySlug('numerology')?.slug).toBe('numerology');
    expect(getAstroSubPageBySlug('panchang-numerology')?.slug).toBe('numerology');
  });

  it('21. generates valid binary PDF buffers and meaningful filenames for Pythagorean, Chaldean, and Number Guides', async () => {
    const pythProfile = calculateNumerologyProfile({
      fullName: 'Aarav Sharma',
      dateOfBirth: '1998-12-15',
      system: 'pythagorean',
    });
    const pythBuf = await generateNumerologyProfilePdfBuffer(pythProfile);
    expect(pythBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pythBuf.length).toBeGreaterThan(2000);
    expect(buildNumerologyProfilePdfFilename(pythProfile)).toBe(
      'AstroMilaan_Numerology_Aarav_Sharma_Pythagorean_1998-12-15.pdf'
    );

    const chaldProfile = calculateNumerologyProfile({
      fullName: 'Aarav Sharma',
      dateOfBirth: '1998-12-15',
      system: 'chaldean',
    });
    const chaldBuf = await generateNumerologyProfilePdfBuffer(chaldProfile);
    expect(chaldBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(chaldBuf.length).toBeGreaterThan(2000);
    expect(buildNumerologyProfilePdfFilename(chaldProfile)).toBe(
      'AstroMilaan_Numerology_Aarav_Sharma_Chaldean_1998-12-15.pdf'
    );

    const masterGuideBuf = await generateNumerologyGuidePdfBuffer({
      number: 22,
      baseRoot: 4,
      isMasterNumber: true,
    });
    expect(masterGuideBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(masterGuideBuf.length).toBeGreaterThan(2000);
    expect(buildNumerologyGuidePdfFilename({ number: 22, isMasterNumber: true })).toBe(
      'AstroMilaan_Numerology_Master_22_Guide.pdf'
    );
  });

  it('22. enforces zero window.print() calls or Print buttons anywhere across src/components', () => {
    const componentsDir = path.resolve(process.cwd(), 'src/components');
    const offenders: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          if (
            /window\.print\s*\(/.test(content) ||
            /\bPrinter\b/.test(content) ||
            />\s*(Print Report|Print Result|Print View|Print)\s*</.test(content)
          ) {
            offenders.push(path.relative(process.cwd(), full));
          }
        }
      }
    };

    walk(componentsDir);
    expect(offenders).toEqual([]);
  });
});
