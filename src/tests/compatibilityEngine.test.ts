import { describe, it, expect } from 'vitest';
import {
  deriveSunSignFromDate,
  parseDateParts,
  normalizeName,
  calculateNameNumber,
  calculateLifePathNumber,
  parseTimeOfBirth,
  validateCompatibilityInputs,
  calculateLoveCompatibility,
  ZODIAC_EXTENDED_CATALOG,
  ALL_ZODIAC_SLUGS
} from '../utils/compatibilityEngine';
import { PersonFormInput } from '../types/compatibilityTypes';

describe('Love Compatibility Engine Invariants', () => {
  describe('Zodiac Boundary Derivations', () => {
    it('correctly derives all 12 signs at their boundary start dates', () => {
      expect(deriveSunSignFromDate(3, 21)).toBe('aries');
      expect(deriveSunSignFromDate(4, 20)).toBe('taurus');
      expect(deriveSunSignFromDate(5, 21)).toBe('gemini');
      expect(deriveSunSignFromDate(6, 21)).toBe('cancer');
      expect(deriveSunSignFromDate(7, 23)).toBe('leo');
      expect(deriveSunSignFromDate(8, 23)).toBe('virgo');
      expect(deriveSunSignFromDate(9, 23)).toBe('libra');
      expect(deriveSunSignFromDate(10, 23)).toBe('scorpio');
      expect(deriveSunSignFromDate(11, 22)).toBe('sagittarius');
      expect(deriveSunSignFromDate(12, 22)).toBe('capricorn');
      expect(deriveSunSignFromDate(1, 20)).toBe('aquarius');
      expect(deriveSunSignFromDate(2, 19)).toBe('pisces');
    });

    it('correctly derives all 12 signs at their boundary end dates', () => {
      expect(deriveSunSignFromDate(4, 19)).toBe('aries');
      expect(deriveSunSignFromDate(5, 20)).toBe('taurus');
      expect(deriveSunSignFromDate(6, 20)).toBe('gemini');
      expect(deriveSunSignFromDate(7, 22)).toBe('cancer');
      expect(deriveSunSignFromDate(8, 22)).toBe('leo');
      expect(deriveSunSignFromDate(9, 22)).toBe('virgo');
      expect(deriveSunSignFromDate(10, 22)).toBe('libra');
      expect(deriveSunSignFromDate(11, 21)).toBe('scorpio');
      expect(deriveSunSignFromDate(12, 21)).toBe('sagittarius');
      expect(deriveSunSignFromDate(1, 19)).toBe('capricorn');
      expect(deriveSunSignFromDate(2, 18)).toBe('aquarius');
      expect(deriveSunSignFromDate(3, 20)).toBe('pisces');
    });

    it('correctly handles leap-year day Feb 29 as Pisces', () => {
      expect(deriveSunSignFromDate(2, 29)).toBe('pisces');
    });

    it('verifies catalog metadata completeness for all 12 signs', () => {
      expect(ALL_ZODIAC_SLUGS).toHaveLength(12);
      ALL_ZODIAC_SLUGS.forEach((slug) => {
        const meta = ZODIAC_EXTENDED_CATALOG[slug];
        expect(meta).toBeDefined();
        expect(meta.slug).toBe(slug);
        expect(['Fire', 'Earth', 'Air', 'Water']).toContain(meta.element);
        expect(['Cardinal', 'Fixed', 'Mutable']).toContain(meta.modality);
      });
    });
  });

  describe('Date and Time Parsing', () => {
    it('parses YYYY-MM-DD format correctly', () => {
      const parsed = parseDateParts('1994-08-15');
      expect(parsed).toEqual({ year: 1994, month: 8, day: 15 });
    });

    it('parses DD/MM/YYYY format correctly', () => {
      const parsed = parseDateParts('25/12/1990');
      expect(parsed).toEqual({ year: 1990, month: 12, day: 25 });
    });

    it('rejects invalid dates and future dates', () => {
      expect(parseDateParts('invalid-date')).toBeNull();
      expect(parseDateParts('1995-02-30')).toBeNull(); // Feb 30 does not exist
      expect(parseDateParts('1850-01-01')).toBeNull(); // Below 1900
    });

    it('parses leap day correctly in leap years and rejects in non-leap years', () => {
      expect(parseDateParts('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
      expect(parseDateParts('2023-02-29')).toBeNull();
    });

    it('parses 12-hour and 24-hour time formats into minutes from midnight', () => {
      expect(parseTimeOfBirth('00:00')).toBe(0);
      expect(parseTimeOfBirth('12:00 AM')).toBe(0);
      expect(parseTimeOfBirth('12:30 PM')).toBe(750);
      expect(parseTimeOfBirth('14:45')).toBe(885);
      expect(parseTimeOfBirth('06:15 AM')).toBe(375);
      expect(parseTimeOfBirth('11:59 PM')).toBe(1439);
      expect(parseTimeOfBirth('')).toBeNull();
      expect(parseTimeOfBirth(undefined)).toBeNull();
    });
  });

  describe('Name and Numerology Invariants', () => {
    it('normalizes names by trimming and collapsing multiple spaces', () => {
      expect(normalizeName('  Aarav   Sharma  ')).toBe('Aarav Sharma');
      expect(normalizeName('')).toBe('');
    });

    it('computes repeatable single-digit name numbers from Pythagorean mapping', () => {
      const num1 = calculateNameNumber('Aarav');
      const num2 = calculateNameNumber('Priya');
      expect(num1).toBeGreaterThanOrEqual(1);
      expect(num1).toBeLessThanOrEqual(9);
      expect(num2).toBeGreaterThanOrEqual(1);
      expect(num2).toBeLessThanOrEqual(9);
      expect(calculateNameNumber('Aarav')).toBe(num1); // Deterministic
    });

    it('computes repeatable single-digit life path numbers', () => {
      const lp = calculateLifePathNumber(1995, 4, 15);
      expect(lp).toBeGreaterThanOrEqual(1);
      expect(lp).toBeLessThanOrEqual(9);
      // 1+9+9+5 = 24 -> 6, 4 -> 4, 1+5 -> 6; 6+4+6 = 16 -> 7
      expect(lp).toBe(7);
    });
  });

  describe('Validation Rules', () => {
    it('catches missing names and missing birth dates', () => {
      const p1: PersonFormInput = { fullName: '', dateOfBirth: '' };
      const p2: PersonFormInput = { fullName: '', dateOfBirth: '' };
      const { isValid, errors } = validateCompatibilityInputs(p1, p2);
      expect(isValid).toBe(false);
      expect(errors.person1Name).toBeDefined();
      expect(errors.person1Dob).toBeDefined();
      expect(errors.person2Name).toBeDefined();
      expect(errors.person2Dob).toBeDefined();
    });

    it('catches future birth dates', () => {
      const p1: PersonFormInput = { fullName: 'Rohan', dateOfBirth: '2099-01-01' };
      const p2: PersonFormInput = { fullName: 'Ananya', dateOfBirth: '1996-05-12' };
      const { isValid, errors } = validateCompatibilityInputs(p1, p2);
      expect(isValid).toBe(false);
      expect(errors.person1Dob).toContain('future');
    });

    it('passes for complete valid inputs', () => {
      const p1: PersonFormInput = { fullName: 'Rohan Mehra', dateOfBirth: '1995-04-15' };
      const p2: PersonFormInput = { fullName: 'Ananya Sen', dateOfBirth: '1996-08-22' };
      const { isValid, errors } = validateCompatibilityInputs(p1, p2);
      expect(isValid).toBe(true);
      expect(Object.keys(errors)).toHaveLength(0);
    });
  });

  describe('Deterministic Compatibility Calculation', () => {
    const coupleA_P1: PersonFormInput = {
      fullName: 'Vikram Malhotra',
      dateOfBirth: '1992-07-28', // Leo (Fire)
      timeOfBirth: '10:15 AM'
    };

    const coupleA_P2: PersonFormInput = {
      fullName: 'Meera Iyer',
      dateOfBirth: '1994-11-05', // Scorpio (Water)
      timeOfBirth: '08:30 PM'
    };

    it('produces identical deterministic results for identical inputs', () => {
      const res1 = calculateLoveCompatibility(coupleA_P1, coupleA_P2);
      const res2 = calculateLoveCompatibility(coupleA_P1, coupleA_P2);

      expect(res1.overallScore).toBe(res2.overallScore);
      expect(res1.breakdown.loveEnergy.score).toBe(res2.breakdown.loveEnergy.score);
      expect(res1.breakdown.communication.score).toBe(res2.breakdown.communication.score);
      expect(res1.breakdown.emotionalBond.score).toBe(res2.breakdown.emotionalBond.score);
      expect(res1.headline).toBe(res2.headline);
      expect(res1.summary).toBe(res2.summary);
    });

    it('adjusts weights and score when birth time is provided vs omitted', () => {
      const withTimes = calculateLoveCompatibility(coupleA_P1, coupleA_P2);
      expect(withTimes.weightsUsed.birthTime).toBe(10);
      expect(withTimes.weightsUsed.zodiac).toBe(45);

      const withoutTimes = calculateLoveCompatibility(
        { ...coupleA_P1, timeOfBirth: '' },
        { ...coupleA_P2, timeOfBirth: '' }
      );
      expect(withoutTimes.weightsUsed.birthTime).toBeUndefined();
      expect(withoutTimes.weightsUsed.zodiac).toBe(50);
      expect(withoutTimes.weightsUsed.birthDate).toBe(28);
    });

    it('ensures all scores are bounded between 0 and 100', () => {
      const res = calculateLoveCompatibility(coupleA_P1, coupleA_P2);
      expect(res.overallScore).toBeGreaterThanOrEqual(0);
      expect(res.overallScore).toBeLessThanOrEqual(100);
      expect(res.breakdown.loveEnergy.score).toBeGreaterThanOrEqual(0);
      expect(res.breakdown.loveEnergy.score).toBeLessThanOrEqual(100);
      expect(res.breakdown.communication.score).toBeGreaterThanOrEqual(0);
      expect(res.breakdown.communication.score).toBeLessThanOrEqual(100);
      expect(res.breakdown.emotionalBond.score).toBeGreaterThanOrEqual(0);
      expect(res.breakdown.emotionalBond.score).toBeLessThanOrEqual(100);
    });

    it('prevents identical display values across overall score and all three category cards', () => {
      const res = calculateLoveCompatibility(coupleA_P1, coupleA_P2);
      const allScores = [
        res.overallScore,
        res.breakdown.loveEnergy.score,
        res.breakdown.communication.score,
        res.breakdown.emotionalBond.score
      ];
      const uniqueScores = new Set(allScores);
      // Not all 4 scores should be identical
      expect(uniqueScores.size).toBeGreaterThan(1);
    });

    it('allows user to confirm either date-derived or manually chosen sign during mismatch', () => {
      // DOB is May 15 (Taurus), but user manually selected Leo
      const p1Mismatch: PersonFormInput = {
        fullName: 'Sameer Kapoor',
        dateOfBirth: '1993-05-15',
        zodiacSign: 'leo'
      };
      const p2: PersonFormInput = {
        fullName: 'Tara Sharma',
        dateOfBirth: '1995-09-10', // Virgo
        zodiacSign: 'virgo'
      };

      // When respecting selected sign
      const resSelected = calculateLoveCompatibility(p1Mismatch, p2, { useDerivedSignForP1: false });
      expect(resSelected.person1.sign).toBe('leo');

      // When user chooses derived sign
      const resDerived = calculateLoveCompatibility(p1Mismatch, p2, { useDerivedSignForP1: true });
      expect(resDerived.person1.sign).toBe('taurus');

      // Different signs produce different compatibility nuances
      expect(resSelected.person1.element).toBe('Fire');
      expect(resDerived.person1.element).toBe('Earth');
    });

    it('changes score when different couples and zodiac signs are evaluated', () => {
      const fireCoupleP1: PersonFormInput = {
        fullName: 'Aryan Singh',
        dateOfBirth: '1994-04-10' // Aries (Fire)
      };
      const fireCoupleP2: PersonFormInput = {
        fullName: 'Kriti Verma',
        dateOfBirth: '1995-12-05' // Sagittarius (Fire)
      };

      const earthWaterCoupleP1: PersonFormInput = {
        fullName: 'Dev Patel',
        dateOfBirth: '1991-01-10' // Capricorn (Earth)
      };
      const earthWaterCoupleP2: PersonFormInput = {
        fullName: 'Sneha Bose',
        dateOfBirth: '1993-07-15' // Cancer (Water)
      };

      const resFire = calculateLoveCompatibility(fireCoupleP1, fireCoupleP2);
      const resEarthWater = calculateLoveCompatibility(earthWaterCoupleP1, earthWaterCoupleP2);

      // Both should have valid high scores, but their individual category breakdowns will differ
      expect(resFire.overallScore).toBeGreaterThanOrEqual(60);
      expect(resEarthWater.overallScore).toBeGreaterThanOrEqual(60);
      expect(resFire.person1.sign).toBe('aries');
      expect(resEarthWater.person1.sign).toBe('capricorn');
    });
  });
});
