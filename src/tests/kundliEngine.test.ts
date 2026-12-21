import { describe, it, expect } from 'vitest';
import * as zlib from 'zlib';
import express from 'express';
import { AddressInfo } from 'net';
import * as Astronomy from 'astronomy-engine';
import {
  calculateKundli,
  calculateLahiriAyanamsha,
  calculateKpAyanamsha,
  calculateDivisionalSignIndex,
  computeKpLordsForLongitude,
  resolveHistoricalBirthTime,
  CLASSICAL_BAV_EXPECTED_TOTALS,
  CLASSICAL_SAV_EXPECTED_TOTAL,
  SHODASHVARGA_DEFS,
  BirthDetails,
} from '../utils/kundliEngine';
import { computeAngles, computePlacidusCuspsTropical } from '../utils/kundli/ephemeris';
import { generateKundliPdfBuffer } from '../../server/utils/kundliPdfGenerator';
import { kundliRouter } from '../../server/routes/kundliRoutes';

function extractDecompressedPdfText(pdfBuf: Buffer): string {
  const raw = pdfBuf.toString('latin1');
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  const decodedLines: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamBytes = Buffer.from(match[1], 'latin1');
    let content = match[1];
    try {
      content = zlib.inflateSync(streamBytes).toString('latin1');
    } catch {
      // Non-deflated stream
    }
    // Extract PDFKit TJ arrays `[<hex> kern <hex> ...] TJ` and concatenate hex chunks per line
    const tjRegex = /\[([\s\S]*?)\]\s*TJ/g;
    let tjMatch: RegExpExecArray | null;
    while ((tjMatch = tjRegex.exec(content)) !== null) {
      let line = '';
      const hexRegex = /<([0-9A-Fa-f]+)>/g;
      let hexMatch: RegExpExecArray | null;
      while ((hexMatch = hexRegex.exec(tjMatch[1])) !== null) {
        line += Buffer.from(hexMatch[1], 'hex').toString('latin1');
      }
      if (line) decodedLines.push(line);
    }
  }
  return decodedLines.join('\n');
}

describe('ASTRO MILAAN Free Kundli Engine — Independent Reference & Validation Suite', () => {
  // -------------------------------------------------------------------------
  // 1. INDEPENDENT EPHEMERIS REFERENCE VALIDATION: J2000.0 (JPL Horizons / USNO)
  // -------------------------------------------------------------------------
  describe('1. Ephemeris Accuracy vs JPL Horizons / USNO Reference (J2000.0)', () => {
    const j2000Details: BirthDetails = {
      fullName: 'J2000 Reference Epoch',
      gender: 'other',
      dob: '2000-01-01',
      tob: '12:00',
      timeUnknown: false,
      place: 'Greenwich',
      country: 'United Kingdom',
      lat: 51.4769,
      lng: -0.0005,
      timezoneId: 'UTC',
      timezone: 0,
      language: 'en',
      transitDate: '2025-01-15',
    };

    it('matches JPL Horizons apparent geocentric tropical longitudes within ±0.02° (1.2 arcmin)', () => {
      const report = calculateKundli(j2000Details);
      const byName = new Map(report.planetaryPositions.map(p => [p.name, p]));

      // Published JPL Horizons / Swiss Ephemeris apparent ecliptic of date longitudes at 2000-01-01 12:00 UTC
      const jplRef: Record<string, number> = {
        Sun: 280.369,
        Moon: 223.324,
        Mercury: 271.889,
        Venus: 241.565,
        Mars: 327.964,
        Jupiter: 25.254,
        Saturn: 40.396,
        Rahu: 125.045, // IAU Mean Ascending Node (Meeus Ch. 47)
      };

      for (const [planet, expectedDeg] of Object.entries(jplRef)) {
        const actual = byName.get(planet)!.tropicalLongitude;
        const diff = Math.abs(actual - expectedDeg);
        expect(diff, `${planet} tropical longitude diff (${actual} vs ${expectedDeg})`).toBeLessThan(0.02);
      }
    });

    it('matches published Indian Astronomical Ephemeris / Swiss Ephemeris Lahiri Ayanamsha at J2000.0 (±0.02°)', () => {
      const t = Astronomy.MakeTime(new Date('2000-01-01T12:00:00Z'));
      const lahiri = calculateLahiriAyanamsha(t);
      const kp = calculateKpAyanamsha(t);

      // Published Lahiri Chitrapaksha at J2000.0: 23°51'11" apparent (~23.853°)
      expect(Math.abs(lahiri - 23.853)).toBeLessThan(0.02);
      // Published KP Old / Krishnamurti at J2000.0: ~23°46' (~23.765°), distinct from Lahiri
      expect(Math.abs(kp - 23.765)).toBeLessThan(0.03);
      expect(lahiri - kp).toBeGreaterThan(0.05);
    });
  });

  // -------------------------------------------------------------------------
  // 2. INDEPENDENT HISTORICAL VEDIC REFERENCE: INDIA INDEPENDENCE (1947-08-15 00:00 IST)
  // -------------------------------------------------------------------------
  describe('2. Independent Classic Vedic Reference: India Independence (1947-08-15 00:00 IST, New Delhi)', () => {
    const india1947: BirthDetails = {
      fullName: 'India Independence Reference',
      gender: 'other',
      dob: '1947-08-15',
      tob: '00:00',
      timeUnknown: false,
      place: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.2090,
      timezoneId: 'Asia/Kolkata',
      timezone: 5.5,
      language: 'en',
      transitDate: '2025-05-01',
    };

    it('matches independently published Ascendant, Planets, Nakshatra, Tithi, and Starting Dasha', () => {
      const report = calculateKundli(india1947);
      const byName = new Map(report.planetaryPositions.map(p => [p.name, p]));

      // Reference: Taurus Ascendant (~7.7° Taurus, tolerance ±0.3°)
      expect(report.ascendant.available).toBe(true);
      expect(report.ascendant.sign).toBe('Taurus');
      expect(Math.abs(report.ascendant.siderealLongitude! - 37.75)).toBeLessThan(0.35);

      // Reference: 5-planet stellium in Cancer (Sun, Moon, Mercury, Venus, Saturn)
      expect(byName.get('Sun')!.sign).toBe('Cancer');
      expect(byName.get('Moon')!.sign).toBe('Cancer');
      expect(byName.get('Mercury')!.sign).toBe('Cancer');
      expect(byName.get('Venus')!.sign).toBe('Cancer');
      expect(byName.get('Saturn')!.sign).toBe('Cancer');
      expect(byName.get('Mars')!.sign).toBe('Gemini');
      expect(byName.get('Jupiter')!.sign).toBe('Libra');
      expect(byName.get('Rahu')!.sign).toBe('Taurus');
      expect(byName.get('Ketu')!.sign).toBe('Scorpio');

      // Reference: Moon in Pushya Nakshatra Pada 1 (~3.98° Cancer)
      expect(report.panchang.nakshatra).toBe('Pushya');
      expect(report.panchang.pada).toBe(1);
      expect(report.panchang.nakshatraLord).toBe('Saturn');

      // Reference: Published Panchang for 1947-08-15 00:00 IST is Shravana Krishna Trayodashi
      // (Moon ~93.98° - Sun ~117.98° = ~336.0° boundary, Tithi #28 = Krishna Trayodashi)
      expect(report.panchang.tithi).toBe('Krishna Trayodashi');

      // Reference: 00:00 IST is BEFORE sunrise on Friday Aug 15 -> Vedic Vaara is Guruvara (Thursday)!
      expect(report.panchang.civilWeekday).toBe('Friday');
      expect(report.panchang.vaara).toContain('Guruvara');

      // Reference: Starting Vimshottari Mahadasha must be Saturn (lord of Pushya), NOT Ketu!
      expect(report.mahadashas[0].planet).toBe('Saturn');
      expect(report.mahadashas[0].startIso).toBe('1947-08-15');
      // Moon at ~4° Cancer is ~0.67° into Pushya (3°20'–16°40'), so ~95% of 19 years (~18.0 yrs) remain
      expect(report.mahadashas[0].durationYears).toBeGreaterThan(17.5);
      expect(report.mahadashas[0].durationYears).toBeLessThan(18.6);

      // Reference: Starting Yogini Dasha for Pushya (#8): (8 + 3) % 8 = 3 -> Dhanya (Jupiter)
      expect(report.yoginiDashas[0].yogini).toBe('Dhanya');
      expect(report.yoginiDashas[0].rulingPlanet).toBe('Jupiter');
      expect(report.yoginiDashas[0].startIso).toBe('1947-08-15');
    });
  });

  // -------------------------------------------------------------------------
  // 3. HISTORICAL TIMEZONES, DST TRANSITIONS, MIDNIGHT & LEAP YEARS
  // -------------------------------------------------------------------------
  describe('3. Historical Timezones, DST, Wartime India Offset, Midnight & Leap Years', () => {
    it('resolves US New York Winter EST (-05:00) vs Summer EDT (-04:00) historically', () => {
      const winter = resolveHistoricalBirthTime('1995-01-15', '14:30', 40.7128, -74.0060);
      const summer = resolveHistoricalBirthTime('1995-07-15', '14:30', 40.7128, -74.0060);

      expect(winter.timeInfo.ianaTimezone).toBe('America/New_York');
      expect(winter.timeInfo.utcOffsetHours).toBe(-5);
      expect(winter.timeInfo.isDst).toBe(false);
      expect(winter.timeInfo.utcIso).toBe('1995-01-15T19:30:00.000Z');

      expect(summer.timeInfo.ianaTimezone).toBe('America/New_York');
      expect(summer.timeInfo.utcOffsetHours).toBe(-4);
      expect(summer.timeInfo.isDst).toBe(true);
      expect(summer.timeInfo.utcIso).toBe('1995-07-15T18:30:00.000Z');
    });

    it('resolves UK London Summer BST (+01:00) and India 1943 wartime DST (+06:30)', () => {
      const londonSummer = resolveHistoricalBirthTime('1995-07-15', '14:30', 51.5074, -0.1278);
      expect(londonSummer.timeInfo.ianaTimezone).toBe('Europe/London');
      expect(londonSummer.timeInfo.utcOffsetHours).toBe(1);
      expect(londonSummer.timeInfo.isDst).toBe(true);

      // Kolkata wartime DST in 1943 was UTC+06:30 (proving non-hardcoded India offset)
      const kolkata1943 = resolveHistoricalBirthTime('1943-07-15', '12:00', 22.5726, 88.3639);
      expect(kolkata1943.timeInfo.ianaTimezone).toBe('Asia/Kolkata');
      expect(kolkata1943.timeInfo.utcOffsetHours).toBe(6.5);
    });

    it('handles leap-year midnight crossing accurately and rejects invalid dates like Feb 29 on non-leap year', () => {
      const leap = resolveHistoricalBirthTime('2000-02-29', '00:05', 28.6139, 77.2090);
      expect(leap.timeInfo.utcIso).toBe('2000-02-28T18:35:00.000Z');

      expect(() =>
        resolveHistoricalBirthTime('2023-02-29', '12:00', 28.6139, 77.2090)
      ).toThrow(/Invalid calendar date/);
    });

    it('supports future dates and Southern Hemisphere locations (Sydney 2035)', () => {
      const futureReport = calculateKundli({
        fullName: 'Future Sydney Test',
        dob: '2035-06-21',
        tob: '06:00',
        timeUnknown: false,
        place: 'Sydney',
        country: 'Australia',
        lat: -33.8688,
        lng: 151.2093,
        timezone: 10,
        language: 'en',
        transitDate: '2035-06-21',
      });
      expect(futureReport.timeInfo.ianaTimezone).toBe('Australia/Sydney');
      expect(futureReport.timeInfo.utcOffsetHours).toBe(10);
      // June solstice tropical Sun is ~90° Cancer -> Lahiri sidereal ~65.7° = Gemini!
      expect(futureReport.sunSign).toBe('Gemini');
    });
  });

  // -------------------------------------------------------------------------
  // 4. RETROGRADE / DIRECT MOTION & BOUNDARY SENSITIVITY
  // -------------------------------------------------------------------------
  describe('4. Genuine Retrograde/Direct Detection & Nakshatra/Sign Boundary Transitions', () => {
    it('detects known Mercury retrograde (2024-04-15) vs direct (2024-06-15) and Saturn retrograde (2024-09-01)', () => {
      const base = {
        fullName: 'Motion Check',
        tob: '12:00',
        timeUnknown: false,
        place: 'London',
        lat: 51.5074,
        lng: -0.1278,
        timezoneId: 'UTC',
        timezone: 0,
        language: 'en' as const,
      };

      const rApr = calculateKundli({ ...base, dob: '2024-04-15' });
      const rJun = calculateKundli({ ...base, dob: '2024-06-15' });
      const rSep = calculateKundli({ ...base, dob: '2024-09-01' });

      const mercApr = rApr.planetaryPositions.find(p => p.name === 'Mercury')!;
      const mercJun = rJun.planetaryPositions.find(p => p.name === 'Mercury')!;
      const satSep = rSep.planetaryPositions.find(p => p.name === 'Saturn')!;

      expect(mercApr.isRetrograde).toBe(true);
      expect(mercApr.speedDegPerDay).toBeLessThan(0);

      expect(mercJun.isRetrograde).toBe(false);
      expect(mercJun.speedDegPerDay).toBeGreaterThan(1.0);

      expect(satSep.isRetrograde).toBe(true);
      expect(satSep.speedDegPerDay).toBeLessThan(0);
    });

    it('accurately reflects Moon crossing a Nakshatra boundary on the same calendar date', () => {
      // On 1995-04-15 in New Delhi, Moon moves ~13.5° across 24 hours, crossing Nakshatra boundary
      const morning = calculateKundli({
        fullName: 'Boundary Morning',
        dob: '1995-04-15',
        tob: '00:15',
        timeUnknown: false,
        place: 'New Delhi',
        lat: 28.6139,
        lng: 77.2090,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });
      const night = calculateKundli({
        fullName: 'Boundary Night',
        dob: '1995-04-15',
        tob: '23:45',
        timeUnknown: false,
        place: 'New Delhi',
        lat: 28.6139,
        lng: 77.2090,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });

      const moonAM = morning.planetaryPositions.find(p => p.name === 'Moon')!;
      const moonPM = night.planetaryPositions.find(p => p.name === 'Moon')!;
      // Moon moves ~13–14° in 23.5 hours
      const delta = ((moonPM.siderealLongitude - moonAM.siderealLongitude) + 360) % 360;
      expect(delta).toBeGreaterThan(11.5);
      expect(delta).toBeLessThan(15.5);
      expect(morning.panchang.nakshatra).not.toBe(night.panchang.nakshatra);
    });
  });

  // -------------------------------------------------------------------------
  // 5. KP CUSPS, SUB-LORDS, DIVISIONAL CHARTS, ASHTAKVARGA & SHADBALA
  // -------------------------------------------------------------------------
  describe('5. KP Cusps/Sub-Lords, D1–D60 Divisional Charts, Ashtakvarga (337), Shadbala & Bhavbala', () => {
    it('computes exact proportional Vimshottari KP Sub-Lords at known longitudes', () => {
      // Ashwini spans 0°00' to 13°20' Aries (Star Lord = Ketu).
      // Ketu sub spans 7/120 * 13.3333° = 0.77778° (0°46'40").
      // Venus sub spans 20/120 * 13.3333° = 2.22222° -> ends at 3.0000°!
      const at030 = computeKpLordsForLongitude(0.5);
      expect(at030.star).toBe('Ashwini');
      expect(at030.starLord).toBe('Ketu');
      expect(at030.subLord).toBe('Ketu');

      const at100 = computeKpLordsForLongitude(1.0);
      expect(at100.starLord).toBe('Ketu');
      expect(at100.subLord).toBe('Venus');

      const at310 = computeKpLordsForLongitude(3.1);
      expect(at310.starLord).toBe('Ketu');
      expect(at310.subLord).toBe('Sun');
    });

    it('produces genuine unequal Placidus KP cusps with exact opposite axes (C7 = C1 + 180°, C4 = C10 + 180°)', () => {
      const report = calculateKundli({
        fullName: 'KP Placidus Test',
        dob: '1995-04-15',
        tob: '10:30',
        timeUnknown: false,
        place: 'New Delhi',
        lat: 28.6139,
        lng: 77.2090,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });

      expect(report.kpCusps.length).toBe(12);
      const spans = report.kpCusps.map((c, i) => {
        const next = report.kpCusps[(i + 1) % 12];
        return ((next.kpLongitude - c.kpLongitude) + 360) % 360;
      });
      // Prove cusps are NOT hardcoded 30° equal intervals
      expect(spans.some(s => Math.abs(s - 30) > 1.5)).toBe(true);
      // Verify exact opposite axes
      const diff17 = Math.abs((((report.kpCusps[6].kpLongitude - report.kpCusps[0].kpLongitude) + 360) % 360) - 180);
      const diff410 = Math.abs((((report.kpCusps[9].kpLongitude - report.kpCusps[3].kpLongitude) + 360) % 360) - 180);
      expect(diff17).toBeLessThan(0.001);
      expect(diff410).toBeLessThan(0.001);
      expect(report.kpSignificators.length).toBe(12);
      expect(report.bhavChalit.length).toBe(12);
    });

    it('verifies Parashari D1–D60 divisional sign formulas against independent hand-verified rules', () => {
      // Test longitude 1° Aries (1.0°): odd sign, first part
      expect(calculateDivisionalSignIndex(1.0, 1)).toBe(0); // D1 Aries
      expect(calculateDivisionalSignIndex(1.0, 2)).toBe(4); // D2 Leo (odd sign 0–15°)
      expect(calculateDivisionalSignIndex(1.0, 3)).toBe(0); // D3 Aries
      expect(calculateDivisionalSignIndex(1.0, 9)).toBe(0); // D9 Aries
      expect(calculateDivisionalSignIndex(1.0, 10)).toBe(0); // D10 Aries
      expect(calculateDivisionalSignIndex(1.0, 30)).toBe(0); // D30 Aries (odd 0–5°)

      // Test longitude 20° Taurus (50.0°): even sign (index 1), deg=20
      expect(calculateDivisionalSignIndex(50.0, 2)).toBe(4); // D2 Leo (even sign 15–30°)
      expect(calculateDivisionalSignIndex(50.0, 3)).toBe(9); // D3 Capricorn (1 + 2*4 = 9)
      expect(calculateDivisionalSignIndex(50.0, 9)).toBe(3); // D9 Cancer (Earth starts Cap=9; part=6 -> (9+6)%12=3)
      expect(calculateDivisionalSignIndex(50.0, 30)).toBe(9); // D30 Capricorn (even 20–25°)

      const report = calculateKundli({
        fullName: 'Shodashvarga Test',
        dob: '1995-04-15',
        tob: '10:30',
        timeUnknown: false,
        place: 'New Delhi',
        lat: 28.6139,
        lng: 77.2090,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });
      for (const def of SHODASHVARGA_DEFS) {
        expect(report.divisionalChartDetails[def.code]).toBeDefined();
      }
      expect(Object.keys(report.divisionalChartDetails).length).toBe(16);
    });

    it('enforces exact classical BPHS Ashtakvarga totals (48, 49, 39, 54, 56, 52, 39 -> SAV = 337) and chart variance', () => {
      const r1 = calculateKundli({
        fullName: 'AV Test 1',
        dob: '1995-04-15',
        tob: '10:30',
        timeUnknown: false,
        place: 'New Delhi',
        lat: 28.6139,
        lng: 77.2090,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });
      const r2 = calculateKundli({
        fullName: 'AV Test 2',
        dob: '1988-11-22',
        tob: '21:15',
        timeUnknown: false,
        place: 'Mumbai',
        lat: 19.0760,
        lng: 72.8777,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });

      for (const [planet, expectedTotal] of Object.entries(CLASSICAL_BAV_EXPECTED_TOTALS)) {
        expect(r1.bavTotals[planet]).toBe(expectedTotal);
        expect(r2.bavTotals[planet]).toBe(expectedTotal);
      }
      expect(r1.savTotal).toBe(CLASSICAL_SAV_EXPECTED_TOTAL);
      expect(r2.savTotal).toBe(CLASSICAL_SAV_EXPECTED_TOTAL);

      // Verify house-by-house SAV === sum of 7 BAVs
      for (let h = 1; h <= 12; h++) {
        const sumBav = Object.keys(CLASSICAL_BAV_EXPECTED_TOTALS).reduce(
          (acc, pl) => acc + r1.bavBindus[pl][h],
          0
        );
        expect(r1.savBindus[h]).toBe(sumBav);
      }

      // Prove SAV bindus are NOT hardcoded static values across different charts
      const sameSav = Array.from({ length: 12 }, (_, i) => i + 1).every(
        h => r1.savBindus[h] === r2.savBindus[h]
      );
      expect(sameSav).toBe(false);
    });

    it('computes chart-dependent Shadbala and Bhavbala with valid sums and rankings', () => {
      const r1 = calculateKundli({
        fullName: 'Strength Test 1',
        dob: '1995-04-15',
        tob: '10:30',
        timeUnknown: false,
        place: 'New Delhi',
        lat: 28.6139,
        lng: 77.2090,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });
      const r2 = calculateKundli({
        fullName: 'Strength Test 2',
        dob: '1982-09-05',
        tob: '22:40',
        timeUnknown: false,
        place: 'Chennai',
        lat: 13.0827,
        lng: 80.2707,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });

      expect(r1.shadbala.length).toBe(7);
      expect(r1.bavbala.length).toBe(12);

      for (const s of r1.shadbala) {
        const sum = s.sthaanaBala + s.kaalaBala + s.digBala + s.cheshtaBala + s.naisargikaBala + s.drikBala;
        expect(Math.abs(s.totalShadbala - sum)).toBeLessThan(0.15);
        expect(Math.abs(s.rupas - s.totalShadbala / 60)).toBeLessThan(0.05);
      }

      // Rankings must be exact 1..7 and 1..12 permutations
      expect([...r1.shadbala.map(s => s.ranking)].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      expect([...r1.bavbala.map(b => b.ranking)].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

      // Different charts must yield genuinely different Shadbala totals
      expect(r1.shadbala[0].totalShadbala).not.toBe(r2.shadbala[0].totalShadbala);
      expect(r1.bavbala[0].totalVirupas).not.toBe(r2.bavbala[0].totalVirupas);
    });
  });

  // -------------------------------------------------------------------------
  // 6. UNKNOWN BIRTH TIME HONESTY (PHASE 12)
  // -------------------------------------------------------------------------
  describe('6. Unknown Birth Time Mode — Zero Fabricated Ascendant/Houses/Cusps', () => {
    it('withholds Ascendant, houses, KP cusps, Bhav Chalit, Shadbala, Bhavbala, Manglik conclusion, and gemstones', () => {
      const report = calculateKundli({
        fullName: 'Unknown Time Native',
        dob: '1995-04-15',
        tob: '',
        timeUnknown: true,
        place: 'New Delhi',
        lat: 28.6139,
        lng: 77.2090,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
      });

      expect(report.unknownTimeLimitations.isTimeUnknown).toBe(true);
      expect(report.ascendant.available).toBe(false);
      expect(report.ascendant.signIndex).toBeNull();
      expect(report.planetaryPositions.every(p => p.house === null)).toBe(true);
      expect(report.kpCusps.length).toBe(0);
      expect(report.bhavChalit.length).toBe(0);
      expect(report.shadbala.length).toBe(0);
      expect(report.bavbala.length).toBe(0);
      expect(report.ashtakvargaMeta.includesLagna).toBe(false);
      expect(report.savTotal).toBe(337 - 45); // 292 planetary bindus without 45 Lagna bindus
      expect(report.divisionalChartDetails.D1.ascendantSignIndex).toBeNull();
      expect(report.divisionalChartDetails.D9.ascendantSignIndex).toBeNull();

      const manglik = report.doshas.find(d => d.name.includes('Manglik'))!;
      expect(manglik.status).toBe('Inconclusive');
      expect(report.freeReport.remedies.gemstones.every(g => g.available === false)).toBe(true);
    });
  });

  // -------------------------------------------------------------------------
  // 7. CANONICAL PDF GENERATION & PREVIEW DATA PARITY (PHASE 13)
  // -------------------------------------------------------------------------
  describe('7. Binary PDF Generation & Canonical Report Parity', () => {
    it('generates a genuine multi-page binary PDF matching the canonical report fields', async () => {
      const report = calculateKundli({
        fullName: 'Meera Kulkarni',
        gender: 'female',
        dob: '1992-08-22',
        tob: '07:45',
        timeUnknown: false,
        place: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        lat: 19.0760,
        lng: 72.8777,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
        transitDate: '2026-01-15',
      });

      const pdfBuf = await generateKundliPdfBuffer(report);
      expect(Buffer.isBuffer(pdfBuf)).toBe(true);
      // Genuine PDF binary magic header
      expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
      // Multi-page structured report with vector charts & tables
      expect(pdfBuf.length).toBeGreaterThan(8000);
      // Verify uncompressed PDF info metadata carries the exact canonical native name
      const latinText = pdfBuf.toString('latin1');
      expect(latinText).toContain('Meera Kulkarni');
      expect(latinText).toContain('%%EOF');
    });

    it('decompresses PDF content streams and proves 100% 6-tab parity (Transits, KP Bhav Chalit, Significators, Antardashas, Predictions, Yogas, Doshas)', async () => {
      const report = calculateKundli({
        fullName: 'Meera Kulkarni',
        gender: 'female',
        dob: '1992-08-22',
        tob: '07:45',
        timeUnknown: false,
        place: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        lat: 19.0760,
        lng: 72.8777,
        timezoneId: 'Asia/Kolkata',
        timezone: 5.5,
        language: 'en',
        transitDate: '2026-01-15',
      });

      const pdfBuf = await generateKundliPdfBuffer(report);
      const pdfText = extractDecompressedPdfText(pdfBuf);

      // Tab 1: Basic Kundli, Panchang, Natal Planets, Gochar Transits, Shadbala/Bhavbala
      expect(pdfText).toContain(report.ascendant.sign);
      expect(pdfText).toContain(report.panchang.nakshatra);
      expect(pdfText).toContain('CURRENT PLANETARY TRANSITS');
      expect(pdfText).toContain('2026-01-15');
      expect(pdfText).toContain('SHADBALA & BHAVBALA');

      // Tab 2: KP Ruling Planets, KP Planets, KP Cusps, KP Bhav Chalit, KP Significators
      expect(pdfText).toContain('KRISHNAMURTI PADDHATI');
      expect(pdfText).toContain('KP BHAV CHALIT PLACEMENTS');
      expect(pdfText).toContain('KP 4-LEVEL HOUSE SIGNIFICATORS');

      // Tab 3: Ashtakvarga SAV = 337
      expect(pdfText).toContain('ASHTAKVARGA');
      expect(pdfText).toContain('337');

      // Tab 4: Shodashvarga D1 to D60
      expect(pdfText).toContain('SHODASHVARGA');
      expect(pdfText).toContain('D60');

      // Tab 5: Vimshottari Mahadashas, Active Antardashas, Yogini Dashas
      expect(pdfText).toContain('ACTIVE VIMSHOTTARI ANTARDASHAS');
      expect(pdfText).toContain('Yogini Dasha');

      // Tab 6: Free Report (General, Planetary Predictions, Yogas, Remedies, Doshas)
      expect(pdfText).toContain('PLANETARY PREDICTIONS');
      expect(pdfText).toContain('YOGA COMBINATIONS EVALUATED');
      expect(pdfText).toContain('Gajakesari');
      expect(pdfText).toContain('REMEDIES');
      expect(pdfText).toContain('DOSHA ANALYSIS');
      expect(pdfText).toContain('Manglik');
      expect(pdfText).toContain('Kaal Sarp');
      expect(pdfText).toContain('Sade Sati');
    });
  });

  // -------------------------------------------------------------------------
  // 8. THIRD INDEPENDENT REFERENCE (ASTRODATABANK AA: STEVE JOBS) & PLACIDUS RESIDUALS
  // -------------------------------------------------------------------------
  describe('8. Astrodatabank AA Reference (Steve Jobs), Rashtriya Panchang 1956 Anchor & Placidus Residuals', () => {
    it('matches Rashtriya Panchang 1956-03-21 00:00 UTC Lahiri anchor (23°15\'00") within ±0.01°', () => {
      const anchor = Astronomy.MakeTime(new Date('1956-03-21T00:00:00Z'));
      const lahiri = calculateLahiriAyanamsha(anchor);
      expect(Math.abs(lahiri - 23.25)).toBeLessThan(0.01);
    });

    it('matches Astrodatabank AA-rated Steve Jobs chart (1955-02-24 19:15 PST, San Francisco) within ±0.05°', () => {
      const report = calculateKundli({
        fullName: 'Steve Jobs Ref',
        gender: 'male',
        dob: '1955-02-24',
        tob: '19:15',
        timeUnknown: false,
        place: 'San Francisco',
        state: 'California',
        country: 'United States',
        lat: 37.7749,
        lng: -122.4194,
        timezoneId: 'America/Los_Angeles',
        timezone: -8,
        language: 'en',
        transitDate: '2026-01-01',
      });

      expect(report.timeInfo.ianaTimezone).toBe('America/Los_Angeles');
      expect(report.timeInfo.utcOffsetHours).toBe(-8);
      expect(report.timeInfo.isDst).toBe(false);

      // Published Astrodatabank AA tropical positions:
      // Asc Virgo 22°17' (172.28°), Sun Pisces 5°45' (335.75°), Moon Aries 7°45' (7.75°),
      // Mercury Aquarius 14°22' R (314.37°), Jupiter Cancer 20°31' R (110.52°),
      // Venus Capricorn 21°10' (291.17°), Mars Aries 29°05' (29.08°), Saturn Scorpio 21°10' (231.17°)
      const byName = new Map(report.planetaryPositions.map(p => [p.name, p]));
      const tropAsc = (report.ascendant.siderealLongitude! + report.metadata.lahiriAyanamshaDeg) % 360;
      expect(Math.abs(tropAsc - 172.28)).toBeLessThan(0.05);
      expect(report.ascendant.sign).toBe('Leo'); // Sidereal ~29°03' Leo

      const refTropical: Record<string, number> = {
        Sun: 335.75,
        Moon: 7.75,
        Mars: 29.08,
        Mercury: 314.37,
        Jupiter: 110.52,
        Venus: 291.17,
        Saturn: 231.17,
      };
      for (const [pl, expected] of Object.entries(refTropical)) {
        const diff = Math.abs(byName.get(pl)!.tropicalLongitude - expected);
        expect(diff, `Steve Jobs ${pl} tropical diff`).toBeLessThan(0.05);
      }
      expect(byName.get('Mercury')!.isRetrograde).toBe(true);
      expect(byName.get('Jupiter')!.isRetrograde).toBe(true);
    });

    it('satisfies exact Placidus semi-arc equations (< 1e-6° residual) across Northern & Southern hemispheres and returns null above 66.5°', () => {
      const DEG2RAD = Math.PI / 180;
      const RAD2DEG = 180 / Math.PI;
      const norm360 = (d: number) => ((d % 360) + 360) % 360;
      const norm180 = (d: number) => {
        const x = norm360(d);
        return x > 180 ? x - 360 : x;
      };

      const testCases = [
        { date: new Date('1947-08-14T18:30:00Z'), lat: 28.6139, lng: 77.2090 },
        { date: new Date('2000-01-01T12:00:00Z'), lat: 51.5074, lng: -0.1278 },
        { date: new Date('2035-06-20T20:00:00Z'), lat: -33.8688, lng: 151.2093 },
      ];

      for (const tc of testCases) {
        const res = computePlacidusCuspsTropical(tc.date, tc.lat, tc.lng);
        expect(res).not.toBeNull();
        const { ramcDeg, epsDeg } = computeAngles(tc.date, tc.lat, tc.lng);
        const eps = epsDeg * DEG2RAD;
        const tanPhi = Math.tan(tc.lat * DEG2RAD);

        const checkResidual = (cuspLon: number, upper: boolean, frac: number) => {
          const lam = cuspLon * DEG2RAD;
          const ra = norm360(Math.atan2(Math.sin(lam) * Math.cos(eps), Math.cos(lam)) * RAD2DEG);
          const decl = Math.asin(Math.sin(lam) * Math.sin(eps));
          const ad = Math.asin(tanPhi * Math.tan(decl)) * RAD2DEG;
          const expectedRa = upper
            ? norm360(ramcDeg + frac * (90 + ad))
            : norm360(ramcDeg + 180 - (1 - frac) * (90 - ad));
          return Math.abs(norm180(ra - expectedRa));
        };

        // cusps array is 0-indexed: index 10 = C11, 11 = C12, 1 = C2, 2 = C3
        expect(checkResidual(res!.cusps[10], true, 1 / 3)).toBeLessThan(1e-6);
        expect(checkResidual(res!.cusps[11], true, 2 / 3)).toBeLessThan(1e-6);
        expect(checkResidual(res!.cusps[1], false, 1 / 3)).toBeLessThan(1e-6);
        expect(checkResidual(res!.cusps[2], false, 2 / 3)).toBeLessThan(1e-6);
      }

      // Polar circle latitude must return null instead of NaN
      expect(computePlacidusCuspsTropical(new Date('2000-01-01T12:00:00Z'), 70.0, 25.0)).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // 9. EXPRESS BACKEND API INTEGRATION, INPUT VALIDATION & SECURITY TESTS
  // -------------------------------------------------------------------------
  describe('9. Live Express API (/api/kundli/cities, /calculate, /pdf) Validation & Security', () => {
    it('validates coordinates strictly (rejects null/empty/boolean coords), serves geocoded cities, and returns sanitized binary PDF', async () => {
      const app = express();
      app.use(express.json());
      app.use('/api/kundli', kundliRouter);

      const server = await new Promise<ReturnType<typeof app.listen>>(resolve => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
      });

      try {
        const { port } = server.address() as AddressInfo;
        const base = `http://127.0.0.1:${port}/api/kundli`;

        // 1. Cities search
        const cityRes = await fetch(`${base}/cities?q=Varanasi`);
        expect(cityRes.status).toBe(200);
        const cityJson = (await cityRes.json()) as { cities: Array<{ name: string; timezoneId: string }> };
        expect(cityJson.cities.some(c => c.name === 'Varanasi' && c.timezoneId === 'Asia/Kolkata')).toBe(true);

        // 2. Reject null / empty-string / boolean coordinates with HTTP 400 (must NOT coerce to 0,0)
        const basePayload = {
          fullName: 'Validation Test',
          dob: '1995-04-15',
          tob: '10:30',
          timeUnknown: false,
          place: 'New Delhi',
          lat: 28.6139,
          lng: 77.2090,
          language: 'en',
        };

        for (const badCoords of [
          { lat: null, lng: 77.2 },
          { lat: '', lng: 77.2 },
          { lat: 28.6, lng: false },
          { lat: 95, lng: 77.2 },
        ]) {
          const badRes = await fetch(`${base}/calculate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...basePayload, ...badCoords }),
          });
          expect(badRes.status).toBe(400);
        }

        // 3. Valid calculation
        const calcRes = await fetch(`${base}/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(basePayload),
        });
        expect(calcRes.status).toBe(200);
        const calcJson = (await calcRes.json()) as { report: { ascendant: { available: boolean }; savTotal: number } };
        expect(calcJson.report.ascendant.available).toBe(true);
        expect(calcJson.report.savTotal).toBe(337);

        // 4. Binary PDF download & filename sanitization against path traversal / header injection
        const pdfRes = await fetch(`${base}/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...basePayload, fullName: '../../Evil\r\nName;Test' }),
        });
        expect(pdfRes.status).toBe(200);
        expect(pdfRes.headers.get('content-type')).toContain('application/pdf');
        const cd = pdfRes.headers.get('content-disposition') || '';
        expect(cd).toContain('attachment; filename="AstroMilaan_');
        expect(cd).not.toContain('..');
        expect(cd).not.toContain('/');
        const buf = Buffer.from(await pdfRes.arrayBuffer());
        expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
        expect(buf.length).toBeGreaterThan(10000);
      } finally {
        await new Promise<void>(resolve => server.close(() => resolve()));
      }
    });
  });
});

