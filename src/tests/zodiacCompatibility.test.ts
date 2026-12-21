import { describe, it, expect } from 'vitest';
import {
  ALL_COMPATIBILITY_SLUGS,
  ZODIAC_COMPATIBILITY_PROFILES,
  parseCompatibilityPath,
} from '../data/zodiacCompatibilityData';
import {
  calculateSunSignCompatibility,
  computeAspectDegrees,
} from '../utils/zodiacCompatibilityEngine';
import {
  buildVedicCompatibilityInsights,
  validateOptionalVedicBirthInput,
  PartnerBirthInput,
} from '../utils/vedicCompatibilityInsights';
import { calculateKundli } from '../utils/kundliEngine';
import { toBirthDetailsPayload } from '../services/kundliMatchingService';
import {
  resolvePageSeo,
  getPublicSitemapEntries,
  resolveCanonicalRedirectTarget,
} from '../config/seoRegistry';

describe('ASTRO MILAAN Zodiac Compatibility Module — Comprehensive Verification', () => {
  describe('1. Centralized 12-Sign Zodiac Data & Original Sign Content', () => {
    it('contains all 12 signs with exact requested date ranges and unique editorial content', () => {
      expect(ZODIAC_COMPATIBILITY_PROFILES).toHaveLength(12);

      const expectedRanges: Record<string, string> = {
        aries: 'March 21 – April 19',
        taurus: 'April 20 – May 20',
        gemini: 'May 21 – June 21',
        cancer: 'June 22 – July 22',
        leo: 'July 23 – August 22',
        virgo: 'August 23 – September 22',
        libra: 'September 23 – October 23',
        scorpio: 'October 24 – November 21',
        sagittarius: 'November 22 – December 21',
        capricorn: 'December 22 – January 19',
        aquarius: 'January 20 – February 18',
        pisces: 'February 19 – March 20',
      };

      const intros = new Set<string>();
      const titles = new Set<string>();
      const descriptions = new Set<string>();

      for (const sign of ZODIAC_COMPATIBILITY_PROFILES) {
        expect(sign.dateRange).toBe(expectedRanges[sign.slug]);
        expect(sign.introduction.length).toBeGreaterThan(80);
        expect(sign.personalityOverview.length).toBeGreaterThan(80);
        expect(sign.loveCharacteristics.length).toBeGreaterThan(80);
        expect(sign.faqs.length).toBeGreaterThanOrEqual(4);
        intros.add(sign.introduction);
        titles.add(sign.seoTitle);
        descriptions.add(sign.seoDescription);

        // Ensure Cancer-specific copy never leaks onto non-Cancer pages
        if (sign.slug !== 'cancer') {
          expect(sign.introduction).not.toContain('Cancer leads the heart');
          expect(sign.seoTitle).not.toContain('Cancer');
        }
      }

      expect(intros.size).toBe(12);
      expect(titles.size).toBe(12);
      expect(descriptions.size).toBe(12);
    });
  });

  describe('2. Deterministic 144-Pair Sun Sign Compatibility Engine', () => {
    it('evaluates all 144 pairs deterministically with valid bounded scores and unique metadata', () => {
      const pairTitles = new Set<string>();
      const pairDescriptions = new Set<string>();
      let count = 0;

      for (const s1 of ALL_COMPATIBILITY_SLUGS) {
        for (const s2 of ALL_COMPATIBILITY_SLUGS) {
          count += 1;
          const res1 = calculateSunSignCompatibility(s1, s2);
          const res2 = calculateSunSignCompatibility(s1, s2);

          // Strict determinism (zero randomness)
          expect(res1.overallScore).toBe(res2.overallScore);
          expect(res1.loveScore).toBe(res2.loveScore);
          expect(res1.sexualScore).toBe(res2.sexualScore);
          expect(res1.friendshipScore).toBe(res2.friendshipScore);
          expect(res1.communicationScore).toBe(res2.communicationScore);
          expect(res1.emotionalScore).toBe(res2.emotionalScore);

          // Bounded scores & complete sections
          for (const score of [
            res1.overallScore,
            res1.loveScore,
            res1.sexualScore,
            res1.friendshipScore,
            res1.communicationScore,
            res1.emotionalScore,
          ]) {
            expect(score).toBeGreaterThanOrEqual(36);
            expect(score).toBeLessThanOrEqual(96);
          }

          expect(res1.dimensions).toHaveLength(5);
          expect(res1.strengths.length).toBeGreaterThanOrEqual(4);
          expect(res1.challenges.length).toBeGreaterThanOrEqual(4);
          expect(res1.tips.length).toBeGreaterThanOrEqual(4);
          expect(res1.howToImprove.length).toBeGreaterThanOrEqual(4);
          expect(res1.faqs.length).toBeGreaterThanOrEqual(4);
          expect(res1.methodologyBasis.length).toBeGreaterThan(80);

          if (s1 === s2) {
            expect(res1.isSameSign).toBe(true);
            expect(res1.aspectDegrees).toBe(0);
          } else {
            expect(res1.isSameSign).toBe(false);
          }

          pairTitles.add(res1.seoTitle);
          pairDescriptions.add(res1.seoDescription);
        }
      }

      expect(count).toBe(144);
      expect(pairTitles.size).toBe(144);
      expect(pairDescriptions.size).toBe(144);
    });

    it('keeps scores strictly symmetric across all reverse combinations (A+B === B+A)', () => {
      for (let i = 0; i < ALL_COMPATIBILITY_SLUGS.length; i++) {
        for (let j = i + 1; j < ALL_COMPATIBILITY_SLUGS.length; j++) {
          const a = ALL_COMPATIBILITY_SLUGS[i];
          const b = ALL_COMPATIBILITY_SLUGS[j];
          const ab = calculateSunSignCompatibility(a, b);
          const ba = calculateSunSignCompatibility(b, a);

          expect(ab.aspectDegrees).toBe(ba.aspectDegrees);
          expect(ab.overallScore).toBe(ba.overallScore);
          expect(ab.loveScore).toBe(ba.loveScore);
          expect(ab.sexualScore).toBe(ba.sexualScore);
          expect(ab.friendshipScore).toBe(ba.friendshipScore);
          expect(ab.communicationScore).toBe(ba.communicationScore);
          expect(ab.emotionalScore).toBe(ba.emotionalScore);

          // Directional identity preserved
          expect(ab.sign1.slug).toBe(a);
          expect(ab.sign2.slug).toBe(b);
          expect(ba.sign1.slug).toBe(b);
          expect(ba.sign2.slug).toBe(a);
        }
      }
    });

    it('computes classical zodiac aspects accurately (Trine > Square for natural ease)', () => {
      expect(computeAspectDegrees(0, 4)).toBe(120); // Aries - Leo Trine
      expect(computeAspectDegrees(3, 0)).toBe(90); // Cancer - Aries Square
      expect(computeAspectDegrees(3, 9)).toBe(180); // Cancer - Capricorn Opposition
      expect(computeAspectDegrees(3, 3)).toBe(0); // Cancer - Cancer Conjunction

      const cancerScorpio = calculateSunSignCompatibility('cancer', 'scorpio'); // Water Trine
      const cancerAries = calculateSunSignCompatibility('cancer', 'aries'); // Water-Fire Square
      expect(cancerScorpio.overallScore).toBeGreaterThan(cancerAries.overallScore);
    });
  });

  describe('3. Route Parsing & Invalid Route Protection', () => {
    it('parses landing, 12 sign routes, 144 pair routes, and flags invalid paths', () => {
      expect(parseCompatibilityPath('/compatibility')).toMatchObject({
        isActive: true,
        mode: 'landing',
      });
      expect(parseCompatibilityPath('/compatibility/cancer')).toMatchObject({
        isActive: true,
        mode: 'sign',
        sign1: 'cancer',
        sign2: null,
      });
      expect(parseCompatibilityPath('/compatibility/cancer/aries')).toMatchObject({
        isActive: true,
        mode: 'pair',
        sign1: 'cancer',
        sign2: 'aries',
      });
      expect(parseCompatibilityPath('/compatibility/unknown-sign')).toMatchObject({
        isActive: true,
        mode: 'invalid',
      });
      expect(parseCompatibilityPath('/compatibility/cancer/notasign')).toMatchObject({
        isActive: true,
        mode: 'invalid',
      });
      expect(parseCompatibilityPath('/compatibility/cancer/aries/extra')).toMatchObject({
        isActive: true,
        mode: 'invalid',
      });
      expect(parseCompatibilityPath('/astrology')).toMatchObject({
        isActive: false,
      });
    });
  });

  describe('4. Hybrid Level 2 Vedic Insights (Free Kundli Reuse & Unknown Time Safeguards)', () => {
    const p1Known: PartnerBirthInput = {
      fullName: 'Rohan Sharma',
      gender: 'male',
      dob: '1992-05-14',
      tob: '07:45',
      timeUnknown: false,
      country: 'India',
      state: 'Delhi',
      place: 'New Delhi',
      lat: '28.6139',
      lng: '77.209',
      timezoneId: 'Asia/Kolkata',
    };
    const p2Known: PartnerBirthInput = {
      fullName: 'Priya Mehta',
      gender: 'female',
      dob: '1994-09-21',
      tob: '18:20',
      timeUnknown: false,
      country: 'India',
      state: 'Maharashtra',
      place: 'Mumbai',
      lat: '19.076',
      lng: '72.8777',
      timezoneId: 'Asia/Kolkata',
    };

    it('validates optional Vedic form inputs accurately (name optional, time optional when unknown)', () => {
      const validNoName = validateOptionalVedicBirthInput({ ...p1Known, fullName: '' });
      expect(Object.keys(validNoName)).toHaveLength(0);

      const validUnknownTime = validateOptionalVedicBirthInput({
        ...p1Known,
        tob: '',
        timeUnknown: true,
      });
      expect(Object.keys(validUnknownTime)).toHaveLength(0);

      const invalidMissingFields = validateOptionalVedicBirthInput({
        ...p1Known,
        dob: '',
        tob: '',
        place: '',
        lat: '',
        lng: '',
      });
      expect(invalidMissingFields.dob).toBeTruthy();
      expect(invalidMissingFields.tob).toBeTruthy();
      expect(invalidMissingFields.place).toBeTruthy();
    });

    it('returns full sidereal Moon, Planetary, Lagna, 7th House, and D9 insights when both birth times are known', () => {
      const r1 = calculateKundli(toBirthDetailsPayload(p1Known, 'en'));
      const r2 = calculateKundli(toBirthDetailsPayload(p2Known, 'en'));
      const insights = buildVedicCompatibilityInsights(r1, p1Known, r2, p2Known);

      expect(insights.person1.moonSign).toBe(r1.moonSign);
      expect(insights.person2.moonSign).toBe(r2.moonSign);
      expect(insights.person1.ascendantSign).toBeTruthy();
      expect(insights.person2.ascendantSign).toBeTruthy();
      expect(insights.person1.d9AscendantSign).toBeTruthy();
      expect(insights.person2.d9AscendantSign).toBeTruthy();
      expect(insights.planetaryHighlights).toHaveLength(4);
      expect(insights.chartBasedInsights.available).toBe(true);
      expect(insights.timeLimitations).toHaveLength(0);
    });

    it('strictly withholds Lagna, 7th house, D9, and Antardasha for unknown birth time without affecting known partner', () => {
      const p2Unk: PartnerBirthInput = { ...p2Known, tob: '', timeUnknown: true };
      const r1 = calculateKundli(toBirthDetailsPayload(p1Known, 'en'));
      const r2 = calculateKundli(toBirthDetailsPayload(p2Unk, 'en'));
      const insights = buildVedicCompatibilityInsights(r1, p1Known, r2, p2Unk);

      // Known partner keeps full chart details
      expect(insights.person1.timeUnknown).toBe(false);
      expect(insights.person1.ascendantSign).toBeTruthy();
      expect(insights.person1.d9AscendantSign).toBeTruthy();

      // Unknown partner strictly withholds time-sensitive fields
      expect(insights.person2.timeUnknown).toBe(true);
      expect(insights.person2.ascendantSign).toBeNull();
      expect(insights.person2.seventhHouseSign).toBeNull();
      expect(insights.person2.d9AscendantSign).toBeNull();
      expect(insights.person2.d9MoonSign).toBeNull();
      expect(insights.person2.activeAntardasha).toBeNull();
      expect(insights.person2.moonSign).toBeTruthy(); // Valid Moon sign still shown
      expect(insights.timeLimitations).toHaveLength(1);
    });
  });

  describe('5. SEO Metadata, JSON-LD, Non-Indexing of Invalid Routes & Sitemap Integration', () => {
    const ORIGIN = 'http://localhost:3000';

    it('resolves canonical SEO, BreadcrumbList, and FAQPage JSON-LD for landing, sign, and pair pages', () => {
      const landing = resolvePageSeo('/compatibility', ORIGIN);
      expect(landing.indexable).toBe(true);
      expect(landing.canonicalUrl).toBe(`${ORIGIN}/compatibility`);
      expect(landing.title).toContain('Compatibility With Zodiac Signs');
      expect(JSON.stringify(landing.jsonLd)).toContain('BreadcrumbList');
      expect(JSON.stringify(landing.jsonLd)).toContain('FAQPage');

      const cancer = resolvePageSeo('/compatibility/cancer', ORIGIN);
      expect(cancer.indexable).toBe(true);
      expect(cancer.canonicalUrl).toBe(`${ORIGIN}/compatibility/cancer`);
      expect(cancer.title).toContain('Cancer');
      expect(cancer.breadcrumbs.map(b => b.path)).toEqual([
        '/',
        '/astrology',
        '/compatibility',
        '/compatibility/cancer',
      ]);

      const cancerAries = resolvePageSeo('/compatibility/cancer/aries', ORIGIN);
      expect(cancerAries.indexable).toBe(true);
      expect(cancerAries.canonicalUrl).toBe(`${ORIGIN}/compatibility/cancer/aries`);
      expect(cancerAries.title).toContain('Cancer and Aries');
      expect(cancerAries.breadcrumbs).toHaveLength(5);

      // Invalid compatibility route must be noindex
      const invalid = resolvePageSeo('/compatibility/cancer/invalid-sign', ORIGIN);
      expect(invalid.indexable).toBe(false);
      expect(invalid.robots).toBe('noindex, nofollow, noarchive');
      expect(invalid.canonicalUrl).toBe('');
      expect(invalid.jsonLd).toBeNull();
    });

    it('redirects /astrology/services/compatibility to /compatibility and includes all 157 routes in sitemap', () => {
      expect(resolveCanonicalRedirectTarget('/astrology/services/compatibility')).toBe(
        '/compatibility'
      );

      const entries = getPublicSitemapEntries();
      const compatPaths = entries
        .map(e => e.path)
        .filter(p => p === '/compatibility' || p.startsWith('/compatibility/'));
      // 1 landing + 12 sign pages + 144 pair pages = 157 canonical URLs
      expect(compatPaths).toHaveLength(157);
    });
  });
});
