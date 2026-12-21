import { describe, expect, it, beforeEach } from 'vitest';
import express from 'express';
import http from 'http';
import {
  PanchangReport,
  calculateTodayPanchang,
  computeHinduCalendarDetails,
  formatFullLongitudeDMS,
  formatSignDegreeDMS,
  getLocalMidnightUtcMs,
  getSunMoonLongitudes,
  isValidIsoDate,
  shiftDateString,
  solveMonotonicAngleCrossing,
} from '../utils/panchang/panchangEngine';
import { computeAllPlanetsEphemeris, normalize360 } from '../utils/kundli/ephemeris';
import { computeUpcomingFestivals } from '../utils/panchang/festivalEngine';
import { MAJOR_PANCHANG_CITIES, DEFAULT_PANCHANG_CITY } from '../data/panchangCities';
import {
  buildPanchangCacheKey,
  clearPanchangMemoryCache,
  getCachedPanchang,
  isTodayReportStillCurrent,
  storeCachedPanchang,
} from '../../server/utils/panchangCache';
import { panchangRouter } from '../../server/routes/panchangRoutes';

describe('ASTRO MILAAN Automatic Today Panchang Engine', () => {
  beforeEach(() => {
    clearPanchangMemoryCache();
  });

  it('includes all 24 required major Indian cities with valid coordinates and Asia/Kolkata timezone', () => {
    const required = [
      'Delhi', 'Mumbai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur',
      'Surat', 'Patna', 'Varanasi', 'Lucknow', 'Hyderabad', 'Ujjain',
      'Bhubaneswar', 'Guwahati', 'Jammu', 'Vadodara', 'Chandigarh', 'Indore',
      'Ranchi', 'Rajkot', 'Nagpur', 'Bhopal', 'Ludhiana', 'Kanpur',
    ];
    expect(MAJOR_PANCHANG_CITIES.length).toBe(24);
    const names = MAJOR_PANCHANG_CITIES.map((c) => c.name);
    for (const cityName of required) {
      expect(names).toContain(cityName);
    }
    expect(DEFAULT_PANCHANG_CITY.name).toBe('Delhi');
  });

  it('computes accurate historical Panchang for Independence Day (1947-08-15, Delhi)', () => {
    const report = calculateTodayPanchang({
      date: '1947-08-15',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    expect(report.dateInfo.date).toBe('1947-08-15');
    expect(report.dateInfo.civilWeekday).toBe('Friday');
    expect(report.panchangElements.vaar.hinduVaar).toContain('Shukravara');
    expect(report.panchangElements.tithi.paksha).toBe('Krishna Paksha');
    expect(['Chaturdashi', 'Amavasya']).toContain(report.panchangElements.tithi.name);
    expect(report.calendarDetails.shakaSamvat).toBe(1869);
    expect(report.calendarDetails.vikramSamvat).toBe(2004);
    expect(report.calendarDetails.ayan).toBe('Dakshinayan');
    expect(report.sunMoonTimings.sunriseUtc).not.toBeNull();
    expect(report.sunMoonTimings.sunsetUtc).not.toBeNull();
    expect(report.planetaryPositions.length).toBe(10);
    expect(report.planetaryPositions[0].planet).toBe('Ascendant');
    expect(report.lagnaChart.code).toBe('D1');
  });

  it('accurately transitions Hindu New Year Samvat & 60-year Samvatsara in March 2026', () => {
    // 2026-03-18: before Chaitra Shukla Pratipada (Vikram 2082, Shaka 1947, Vishwavasu)
    const beforeNewYear = calculateTodayPanchang({
      date: '2026-03-18',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    expect(beforeNewYear.calendarDetails.shakaSamvat).toBe(1947);
    expect(beforeNewYear.calendarDetails.vikramSamvat).toBe(2082);
    expect(beforeNewYear.calendarDetails.samvatsaraName).toBe('Vishwavasu');

    // 2026-03-20: after Chaitra Shukla Pratipada (Vikram 2083, Shaka 1948, Parabhava)
    const afterNewYear = calculateTodayPanchang({
      date: '2026-03-20',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    expect(afterNewYear.calendarDetails.shakaSamvat).toBe(1948);
    expect(afterNewYear.calendarDetails.vikramSamvat).toBe(2083);
    expect(afterNewYear.calendarDetails.samvatsaraName).toBe('Parabhava');
    expect(afterNewYear.calendarDetails.amantaMaas).toBe('Chaitra');
    expect(afterNewYear.calendarDetails.purnimantaMaas).toBe('Chaitra');
  });

  it('produces location-specific sunrise, Rahu Kaal, and Lagna differences across Indian cities (Guwahati vs Delhi vs Mumbai)', () => {
    const date = '2026-05-12';
    const guwahati = calculateTodayPanchang({ date, city: 'Guwahati', lat: 26.1445, lng: 91.7362, timezoneId: 'Asia/Kolkata' });
    const delhi = calculateTodayPanchang({ date, city: 'Delhi', lat: 28.6139, lng: 77.209, timezoneId: 'Asia/Kolkata' });
    const mumbai = calculateTodayPanchang({ date, city: 'Mumbai', lat: 19.076, lng: 72.8777, timezoneId: 'Asia/Kolkata' });

    const srGuw = Date.parse(guwahati.sunMoonTimings.sunriseUtc!);
    const srDel = Date.parse(delhi.sunMoonTimings.sunriseUtc!);
    const srMum = Date.parse(mumbai.sunMoonTimings.sunriseUtc!);

    // East-to-west solar progression in IST
    expect(srGuw).toBeLessThan(srDel);
    expect(srDel).toBeLessThan(srMum);

    // Rahu Kaal is dynamically computed from sunrise/sunset so it differs by city
    expect(guwahati.inauspiciousTimings.rahuKaal.startUtc).not.toBe(delhi.inauspiciousTimings.rahuKaal.startUtc);
    expect(delhi.inauspiciousTimings.rahuKaal.startUtc).not.toBe(mumbai.inauspiciousTimings.rahuKaal.startUtc);
  });

  it('maintains exact Tithi and Nakshatra continuity across transition boundaries', () => {
    const base = calculateTodayPanchang({
      date: '2026-07-10',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    const tithiEndMs = Date.parse(base.panchangElements.tithi.endUtc);
    const tithiStartMs = Date.parse(base.panchangElements.tithi.startUtc);
    expect(tithiEndMs).toBeGreaterThan(tithiStartMs);

    // Evaluate 60 seconds after Tithi end -> should match nextName
    const justAfterTithiEnd = calculateTodayPanchang({
      date: new Date(tithiEndMs + 60_000 + 5.5 * 3600_000).toISOString().slice(0, 10),
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: tithiEndMs + 60_000,
    });
    expect(justAfterTithiEnd.panchangElements.tithi.name).toBe(base.panchangElements.tithi.nextName);

    const nakEndMs = Date.parse(base.panchangElements.nakshatra.endUtc);
    const justAfterNakEnd = calculateTodayPanchang({
      date: new Date(nakEndMs + 60_000 + 5.5 * 3600_000).toISOString().slice(0, 10),
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: nakEndMs + 60_000,
    });
    expect(justAfterNakEnd.panchangElements.nakshatra.name).toBe(base.panchangElements.nakshatra.nextName);
  });

  it('enforces sunrise-to-sunrise Hindu Vaar convention before local sunrise', () => {
    // 2026-06-09 is Tuesday; at 03:00 AM IST (before sunrise ~05:23 AM), Hindu Vaar is still Monday (Somavara)
    const midnightUtc = getLocalMidnightUtcMs('2026-06-09', 'Asia/Kolkata');
    const preSunrise = calculateTodayPanchang({
      date: '2026-06-09',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: midnightUtc + 3 * 3600_000,
    });
    expect(preSunrise.dateInfo.civilWeekday).toBe('Tuesday');
    expect(preSunrise.panchangElements.vaar.hinduVaar).toContain('Somavara');

    // At 10:00 AM IST (after sunrise), Hindu Vaar is Tuesday (Mangalavara)
    const postSunrise = calculateTodayPanchang({
      date: '2026-06-09',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: midnightUtc + 10 * 3600_000,
    });
    expect(postSunrise.panchangElements.vaar.hinduVaar).toContain('Mangalavara');
  });

  it('distinguishes Yamaganda (8-part) from Yamaghanta (15-Muhurta) and avoids Abhijit Muhurat on Wednesdays', () => {
    // 2026-06-10 is Wednesday
    const wed = calculateTodayPanchang({
      date: '2026-06-10',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    expect(wed.dateInfo.civilWeekday).toBe('Wednesday');
    expect(wed.auspiciousTimings.abhijitMuhurat.available).toBe(false);
    expect(wed.auspiciousTimings.abhijitMuhurat.statusNote).toContain('Wednesday');

    // Yamaganda is ~1/8 of daytime (~100 min in summer), Yamaghanta is ~1/15 of daytime (~55 min)
    const ygandaDur = wed.inauspiciousTimings.yamaganda.durationMinutes!;
    const yghantaDur = wed.inauspiciousTimings.yamaghanta.durationMinutes!;
    expect(ygandaDur).toBeGreaterThan(yghantaDur + 25);
    expect(wed.inauspiciousTimings.yamaganda.startUtc).not.toBe(wed.inauspiciousTimings.yamaghanta.startUtc);

    // 2026-06-11 is Thursday -> Abhijit Muhurat IS available
    const thu = calculateTodayPanchang({
      date: '2026-06-11',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    expect(thu.auspiciousTimings.abhijitMuhurat.available).toBe(true);
    expect(thu.auspiciousTimings.abhijitMuhurat.durationMinutes).toBeGreaterThan(40);
  });

  it('handles leap year (2024-02-29), historical (1905), and future (2038) dates cleanly', () => {
    const leap = calculateTodayPanchang({ date: '2024-02-29', lat: 28.6139, lng: 77.209, timezoneId: 'Asia/Kolkata' });
    expect(leap.dateInfo.date).toBe('2024-02-29');
    expect(leap.dateInfo.civilWeekday).toBe('Thursday');
    expect(shiftDateString('2024-02-28', 1)).toBe('2024-02-29');
    expect(shiftDateString('2024-02-29', 1)).toBe('2024-03-01');
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2025-02-29')).toBe(false);

    const historic = calculateTodayPanchang({ date: '1905-05-10', lat: 22.5726, lng: 88.3639, timezoneId: 'Asia/Kolkata' });
    expect(historic.calendarDetails.vikramSamvat).toBe(1962);

    const future = calculateTodayPanchang({ date: '2038-11-05', lat: 19.076, lng: 72.8777, timezoneId: 'Asia/Kolkata' });
    expect(future.calendarDetails.shakaSamvat).toBe(1960);
    expect(future.planetaryPositions.length).toBe(10);
  });

  it('honestly marks sunrise, sunset, Vedic Clock, and daytime Muhurats unavailable during polar midnight sun & polar night', () => {
    // Svalbard (78.2232° N, 15.6267° E) — Midnight sun on June 21
    const summerPolar = calculateTodayPanchang({
      date: '2026-06-21',
      city: 'Longyearbyen',
      country: 'Norway',
      lat: 78.2232,
      lng: 15.6267,
      timezoneId: 'Arctic/Longyearbyen',
    });
    expect(summerPolar.sunMoonTimings.sunriseUtc).toBeNull();
    expect(summerPolar.sunMoonTimings.sunsetUtc).toBeNull();
    expect(summerPolar.sunMoonTimings.sunriseFormatted).toBe('Unavailable');
    expect(summerPolar.vedicClock.available).toBe(false);
    expect(summerPolar.inauspiciousTimings.rahuKaal.available).toBe(false);
    // Lunar Tithi & Planetary Positions still compute accurately!
    expect(summerPolar.panchangElements.tithi.name.length).toBeGreaterThan(2);
    expect(summerPolar.planetaryPositions.length).toBe(10);

    // Polar night on Dec 21
    const winterPolar = calculateTodayPanchang({
      date: '2026-12-21',
      city: 'Longyearbyen',
      country: 'Norway',
      lat: 78.2232,
      lng: 15.6267,
      timezoneId: 'Arctic/Longyearbyen',
    });
    expect(winterPolar.sunMoonTimings.sunriseUtc).toBeNull();
    expect(winterPolar.sunMoonTimings.sunsetUtc).toBeNull();
    expect(winterPolar.vedicClock.available).toBe(false);
  });

  it('handles DST spring-forward and fall-back transition dates accurately (America/New_York)', () => {
    // 2026-03-08 (23-hour spring-forward day in New York)
    const springDst = calculateTodayPanchang({
      date: '2026-03-08',
      city: 'New York',
      country: 'United States',
      lat: 40.7128,
      lng: -74.006,
      timezoneId: 'America/New_York',
    });
    expect(springDst.location.timezoneId).toBe('America/New_York');
    expect(springDst.sunMoonTimings.sunriseUtc).not.toBeNull();
    expect(springDst.sunMoonTimings.sunsetUtc).not.toBeNull();
    expect(Date.parse(springDst.sunMoonTimings.sunsetUtc!)).toBeGreaterThan(
      Date.parse(springDst.sunMoonTimings.sunriseUtc!)
    );

    // 2026-11-01 (25-hour fall-back day in New York)
    const fallDst = calculateTodayPanchang({
      date: '2026-11-01',
      city: 'New York',
      country: 'United States',
      lat: 40.7128,
      lng: -74.006,
      timezoneId: 'America/New_York',
    });
    expect(fallDst.sunMoonTimings.sunriseUtc).not.toBeNull();
    expect(fallDst.sunMoonTimings.sunsetUtc).not.toBeNull();
  });

  it('computes exact Chandrabalam (6 signs) and Tarabalam (15 Nakshatras) from active Moon Sign & Nakshatra', () => {
    const report = calculateTodayPanchang({
      date: '2026-04-14',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    expect(report.chandrabalam.favourableSigns.length).toBe(6);
    const allowedHouses = new Set([1, 3, 6, 7, 10, 11]);
    for (const s of report.chandrabalam.favourableSigns) {
      expect(allowedHouses.has(s.houseFromMoon)).toBe(true);
    }

    expect(report.tarabalam.favourableNakshatras.length).toBe(15);
    const allowedTaras = new Set([2, 4, 6, 8, 9]);
    for (const n of report.tarabalam.favourableNakshatras) {
      expect(allowedTaras.has(n.taraNumber)).toBe(true);
    }
  });

  it('dynamically calculates major Hindu festivals & vrats from astronomical rules (Makar Sankranti, Diwali)', () => {
    const janFestivals = computeUpcomingFestivals({
      fromDate: '2026-01-01',
      days: 30,
      limit: 20,
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    const makar = janFestivals.festivals.find((f) => f.name === 'Makar Sankranti');
    expect(makar).toBeDefined();
    expect(makar?.date).toBe('2026-01-14');

    const octNovFestivals = computeUpcomingFestivals({
      fromDate: '2026-10-15',
      days: 35,
      limit: 25,
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    const diwali = octNovFestivals.festivals.find((f) => f.name.includes('Diwali'));
    expect(diwali).toBeDefined();
    expect(diwali?.tithi).toBe('Amavasya');
    expect(diwali?.lunarMonthPurnimanta).toBe('Kartika');
    expect(diwali?.lunarMonthAmanta).toBe('Ashwin');
  });

  it('caches Panchang reports by (date, lat, lng, tz, version) and invalidates when a Today boundary is crossed', async () => {
    const report = calculateTodayPanchang({
      date: '2026-08-20',
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    const keyDelhi = buildPanchangCacheKey({
      date: '2026-08-20',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    const keyMumbai = buildPanchangCacheKey({
      date: '2026-08-20',
      lat: 19.076,
      lng: 72.8777,
      timezoneId: 'Asia/Kolkata',
    });
    expect(keyDelhi).not.toBe(keyMumbai);

    await storeCachedPanchang(keyDelhi, report);
    const hit = await getCachedPanchang(keyDelhi, { city: 'Delhi', state: 'Delhi', country: 'India' });
    expect(hit).not.toBeNull();
    expect(hit?.panchangElements.tithi.name).toBe(report.panchangElements.tithi.name);

    // Simulate a Today report crossing its Tithi end time -> must invalidate
    const simulatedToday = {
      ...report,
      dateInfo: { ...report.dateInfo, isTodayInLocation: true },
    };
    const afterTithiEnd = Date.parse(report.panchangElements.tithi.endUtc) + 1000;
    expect(isTodayReportStillCurrent(simulatedToday, afterTithiEnd)).toBe(false);
  });

  it('rejects invalid dates and out-of-range geographic coordinates', () => {
    expect(() => calculateTodayPanchang({ date: '2026-02-30' })).toThrow();
    expect(() => calculateTodayPanchang({ date: 'not-a-date' })).toThrow();
    expect(() => calculateTodayPanchang({ lat: 95, lng: 77 })).toThrow();
    expect(() => calculateTodayPanchang({ lat: 28, lng: 190 })).toThrow();
  });

  // --- INDEPENDENT AUDIT REGRESSION TESTS ---

  it('[C1] computes accurate Shaka & Vikram Samvat on Jan 1 across 2020–2035 (including Margashirsha-in-January years)', () => {
    for (let year = 2020; year <= 2035; year++) {
      const jan1 = calculateTodayPanchang({
        date: `${year}-01-01`,
        lat: 28.6139,
        lng: 77.209,
        timezoneId: 'Asia/Kolkata',
      });
      // Jan 1 is always before Chaitra Shukla Pratipada
      expect(jan1.calendarDetails.shakaSamvat).toBe(year - 79);
      expect(jan1.calendarDetails.vikramSamvat).toBe(year + 56);
    }
  });

  it('[C2] formats distinct full 0–360° vs sign-relative 0–30° DMS and never wraps 29°59\'59.9" to 00°00\'00"', () => {
    expect(formatFullLongitudeDMS(233.1598)).toBe(`233° 09' 35"`);
    expect(formatSignDegreeDMS(233.1598)).toBe(`23° 09' 35"`);
    expect(formatSignDegreeDMS(29.99995)).toBe(`29° 59' 59"`);
    expect(formatFullLongitudeDMS(359.99995)).toBe(`359° 59' 59"`);

    const report = calculateTodayPanchang({
      date: '2026-12-09',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    const nonAriesPlanets = report.planetaryPositions.filter((p) => p.rashiIndex > 0);
    expect(nonAriesPlanets.length).toBeGreaterThan(0);
    for (const p of nonAriesPlanets) {
      expect(p.longitude).not.toBe(p.longitudeInSign);
    }
  });

  it('[C3] detects Kshaya Tithi major festivals (Ugadi 2026-03-19) and scans full windows without early truncation', () => {
    const marchScan = computeUpcomingFestivals({
      fromDate: '2026-03-10',
      days: 20,
      limit: 20,
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    const ugadi = marchScan.festivals.find((f) => f.name.includes('Ugadi'));
    expect(ugadi).toBeDefined();
    expect(ugadi?.date).toBe('2026-03-19');
    expect(ugadi?.conventionNote).toContain('Kshaya Tithi');

    // Full 180-day scan from May 20 should include late-window festivals (Ganesh Chaturthi, Vijayadashami, Diwali)
    const halfYear = computeUpcomingFestivals({
      fromDate: '2026-05-20',
      days: 180,
      limit: 100,
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    expect(halfYear.festivals.some((f) => f.name.includes('Ganesh Chaturthi'))).toBe(true);
    expect(halfYear.festivals.some((f) => f.name.includes('Vijayadashami'))).toBe(true);
    expect(halfYear.festivals.some((f) => f.name.includes('Diwali'))).toBe(true);
  });

  it('[H3] handles exact Amavasya 0°/360° seam safely without skipping a lunar month in computeHinduCalendarDetails', () => {
    // Find exact Amavasya in March 2026
    const tithiAngleFn = (ms: number) => {
      const { siderealSun, siderealMoon } = getSunMoonLongitudes(ms);
      return normalize360(siderealMoon - siderealSun);
    };
    const probeMs = Date.UTC(2026, 2, 18, 12, 0, 0);
    const exactAmavasyaMs = solveMonotonicAngleCrossing(tithiAngleFn, 0, probeMs, 'forward', 4 * 3600_000);

    // 10 seconds BEFORE Amavasya (tithiIndex = 29, elongation ~359.998°) -> Phalguna (Amanta) / Chaitra (Purnimanta)
    const beforeCal = computeHinduCalendarDetails(exactAmavasyaMs - 10_000, '2026-03-19', 29);
    expect(beforeCal.isAdhikaMaas).toBe(false);
    expect(beforeCal.amantaMaas).toBe('Phalguna');

    // 10 seconds AFTER Amavasya (tithiIndex = 0, elongation ~0.002°) -> Chaitra (Amanta & Purnimanta)
    const afterCal = computeHinduCalendarDetails(exactAmavasyaMs + 10_000, '2026-03-19', 0);
    expect(afterCal.isAdhikaMaas).toBe(false);
    expect(afterCal.amantaMaas).toBe('Chaitra');
    expect(afterCal.purnimantaMaas).toBe('Chaitra');
  });

  it('[L1 + M2] matches ephemeris.ts Sun/Moon longitudes identically, computes Sun Sign transition, and verifies 11 global/Indian cities + Lagna Chart consistency', () => {
    const testDate = new Date('2026-06-21T06:00:00Z');
    const sm = getSunMoonLongitudes(testDate.getTime());
    const ephem = computeAllPlanetsEphemeris(testDate);
    const ephemSun = ephem.find((p) => p.name === 'Sun')!;
    const ephemMoon = ephem.find((p) => p.name === 'Moon')!;
    expect(Math.abs(sm.tropicalSun - ephemSun.tropicalLongitude)).toBeLessThan(1e-9);
    expect(Math.abs(normalize360(sm.siderealMoon + sm.ayanamsha) - ephemMoon.tropicalLongitude)).toBeLessThan(1e-9);

    const requiredCities = [
      { city: 'Delhi', lat: 28.6139, lng: 77.209, timezoneId: 'Asia/Kolkata' },
      { city: 'Mumbai', lat: 19.076, lng: 72.8777, timezoneId: 'Asia/Kolkata' },
      { city: 'Kolkata', lat: 22.5726, lng: 88.3639, timezoneId: 'Asia/Kolkata' },
      { city: 'Chennai', lat: 13.0827, lng: 80.2707, timezoneId: 'Asia/Kolkata' },
      { city: 'Bengaluru', lat: 12.9716, lng: 77.5946, timezoneId: 'Asia/Kolkata' },
      { city: 'Varanasi', lat: 25.3176, lng: 82.9739, timezoneId: 'Asia/Kolkata' },
      { city: 'Jaipur', lat: 26.9124, lng: 75.7873, timezoneId: 'Asia/Kolkata' },
      { city: 'Hyderabad', lat: 17.385, lng: 78.4867, timezoneId: 'Asia/Kolkata' },
      { city: 'New York', lat: 40.7128, lng: -74.006, timezoneId: 'America/New_York' },
      { city: 'London', lat: 51.5074, lng: -0.1278, timezoneId: 'Europe/London' },
      { city: 'Kathmandu', lat: 27.7172, lng: 85.324, timezoneId: 'Asia/Kathmandu' },
    ];

    for (const c of requiredCities) {
      const rep = calculateTodayPanchang({ date: '2026-06-21', ...c });
      expect(rep.location.timezoneId).toBe(c.timezoneId);
      expect(rep.signs.sunSignEndUtc).toBeTruthy();
      expect(Date.parse(rep.signs.sunSignEndUtc)).toBeGreaterThan(Date.parse(rep.dateInfo.referenceUtc));
      expect(rep.panchangElements.nakshatra.padaEndUtc).toBeTruthy();

      // Verify Lagna Chart D1 matches Planetary Positions table identically
      const ascSign = rep.planetaryPositions[0].rashiIndex;
      expect(rep.lagnaChart.ascendantSignIndex).toBe(ascSign);
      for (const row of rep.planetaryPositions.slice(1)) {
        const expectedHouse = ((row.rashiIndex - ascSign + 12) % 12) + 1;
        const placed = rep.lagnaChart.planetSigns[row.planet];
        expect(placed?.signIndex).toBe(row.rashiIndex);
        expect(placed?.house).toBe(expectedHouse);
        expect(rep.lagnaChart.houseMap[expectedHouse]).toContain(row.planet);
      }
    }

    // Polar Lagna note check
    const polar = calculateTodayPanchang({
      date: '2026-06-21',
      city: 'Longyearbyen',
      lat: 78.2232,
      lng: 15.6267,
      timezoneId: 'Arctic/Longyearbyen',
    });
    expect(polar.lagnaNote).toContain('±66.5°');
  });

  it('[H2] keeps referenceUtc anchored to planetary/Lagna snapshot on cache hit and invalidates on Pada & Sun Sign boundaries', async () => {
    const nowMs = Date.UTC(2026, 5, 15, 6, 0, 0);
    const base = calculateTodayPanchang({
      date: '2026-06-15',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: nowMs,
    });
    const simulatedToday = {
      ...base,
      dateInfo: { ...base.dateInfo, isTodayInLocation: true },
    };

    // Pada boundary invalidation
    expect(
      isTodayReportStillCurrent(simulatedToday, Date.parse(simulatedToday.panchangElements.nakshatra.padaEndUtc) + 1000)
    ).toBe(false);

    // Sun Sign boundary invalidation
    expect(
      isTodayReportStillCurrent(simulatedToday, Date.parse(simulatedToday.signs.sunSignEndUtc) + 1000)
    ).toBe(false);

    // Cache hit refreshes Vedic Clock without drifting referenceUtc away from planetaryPositions
    const key = buildPanchangCacheKey({ date: '2026-06-15', lat: 28.6139, lng: 77.209, timezoneId: 'Asia/Kolkata' });
    await storeCachedPanchang(key, simulatedToday);
    const laterMs = nowMs + 45_000;
    const hit = await getCachedPanchang(key, { city: 'Delhi', state: 'Delhi', country: 'India' }, laterMs);
    expect(hit).not.toBeNull();
    expect(hit?.dateInfo.referenceUtc).toBe(simulatedToday.dateInfo.referenceUtc);
    expect(hit?.vedicClock.referenceUtc).toBe(new Date(laterMs).toISOString());
  });

  it('[H1 + M1] API resolves curated global/Indian cities accurately and rejects unknown cities, NoSQL operators, array params, and whitespace numbers with HTTP 400', async () => {
    const app = express();
    app.use('/api/panchang', panchangRouter);
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // Known non-24 curated cities resolve to true coordinates & timezones (NOT Delhi!)
      const londonRes = await fetch(`${baseUrl}/api/panchang?city=London&date=2026-06-21`);
      expect(londonRes.status).toBe(200);
      const londonJson = (await londonRes.json()) as { panchang: { location: { lat: number; timezoneId: string } } };
      expect(londonJson.panchang.location.timezoneId).toBe('Europe/London');
      expect(londonJson.panchang.location.lat).toBeCloseTo(51.5074, 2);

      const chennaiRes = await fetch(`${baseUrl}/api/panchang?city=Chennai&date=2026-06-21`);
      expect(chennaiRes.status).toBe(200);
      const chennaiJson = (await chennaiRes.json()) as { panchang: { location: { lat: number } } };
      expect(chennaiJson.panchang.location.lat).toBeCloseTo(13.0827, 2);

      const ktmRes = await fetch(`${baseUrl}/api/panchang?city=Kathmandu&date=2026-06-21`);
      expect(ktmRes.status).toBe(200);
      const ktmJson = (await ktmRes.json()) as { panchang: { location: { timezoneId: string } } };
      expect(ktmJson.panchang.location.timezoneId).toBe('Asia/Kathmandu');

      // Unknown city without coordinates -> HTTP 400
      const unknownRes = await fetch(`${baseUrl}/api/panchang?city=FakeUnknownCityXYZ`);
      expect(unknownRes.status).toBe(400);

      // Malformed / NoSQL operator / duplicate array / whitespace numeric inputs -> HTTP 400
      const badUrls = [
        '/api/panchang?date[$ne]=2026-01-01',
        '/api/panchang?city[$gt]=',
        '/api/panchang?tz[$ne]=UTC',
        '/api/panchang?date=2026-01-01&date=2026-01-02',
        '/api/panchang?lat=%20&lng=%20',
        '/api/panchang?lat=28.6',
        '/api/panchang/cities?q[$ne]=Delhi',
        '/api/panchang/festivals?days[$gt]=10',
      ];
      for (const path of badUrls) {
        const resp = await fetch(`${baseUrl}${path}`);
        expect(resp.status).toBe(400);
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('updates coordinates, timezone offsets, local horizon timings, Ascendant, and locally formatted transition times consistently across global locations at the same UTC instant', () => {
    const fixedInstantMs = Date.UTC(2026, 11, 9, 12, 16, 0); // 2026-12-09 12:16 UTC
    const locations = [
      { city: 'Delhi', lat: 28.6139, lng: 77.209, timezoneId: 'Asia/Kolkata', date: '2026-12-09', offsetMin: 330 },
      { city: 'Kathmandu', lat: 27.7172, lng: 85.324, timezoneId: 'Asia/Kathmandu', date: '2026-12-09', offsetMin: 345 },
      { city: 'New York', lat: 40.7128, lng: -74.006, timezoneId: 'America/New_York', date: '2026-12-09', offsetMin: -300 },
      { city: 'Sydney', lat: -33.8688, lng: 151.2093, timezoneId: 'Australia/Sydney', date: '2026-12-09', offsetMin: 660 },
      { city: 'Auckland', lat: -36.8485, lng: 174.7633, timezoneId: 'Pacific/Auckland', date: '2026-12-10', offsetMin: 780 },
    ];

    const reports = locations.map((loc) =>
      calculateTodayPanchang({
        date: loc.date,
        city: loc.city,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
        referenceUtcMs: fixedInstantMs,
      })
    );

    const base = reports[0];
    for (let i = 0; i < reports.length; i++) {
      const r = reports[i];
      const expected = locations[i];
      expect(r.location.lat).toBeCloseTo(expected.lat, 4);
      expect(r.location.lng).toBeCloseTo(expected.lng, 4);
      expect(r.location.timezoneId).toBe(expected.timezoneId);
      expect(r.location.utcOffsetMinutes).toBe(expected.offsetMin);

      // Exact universal astronomical transition UTC instants must match identically across all locations
      expect(r.panchangElements.tithi.endUtc).toBe(base.panchangElements.tithi.endUtc);
      expect(r.panchangElements.nakshatra.endUtc).toBe(base.panchangElements.nakshatra.endUtc);
      expect(r.panchangElements.yoga.endUtc).toBe(base.panchangElements.yoga.endUtc);
      expect(r.panchangElements.karana.endUtc).toBe(base.panchangElements.karana.endUtc);
      expect(r.signs.moonSignEndUtc).toBe(base.signs.moonSignEndUtc);
      expect(r.signs.sunSignEndUtc).toBe(base.signs.sunSignEndUtc);

      if (i > 0) {
        // Formatted local transition times, sunrise, Rahu Kaal, and Ascendant must update per location/timezone
        expect(r.panchangElements.tithi.endTimeFormatted).not.toBe(base.panchangElements.tithi.endTimeFormatted);
        expect(r.panchangElements.nakshatra.endTimeFormatted).not.toBe(base.panchangElements.nakshatra.endTimeFormatted);
        expect(r.signs.moonSignTransitionFormatted).not.toBe(base.signs.moonSignTransitionFormatted);
        expect(r.signs.sunSignTransitionFormatted).not.toBe(base.signs.sunSignTransitionFormatted);
        expect(r.sunMoonTimings.sunriseUtc).not.toBe(base.sunMoonTimings.sunriseUtc);
        expect(r.inauspiciousTimings.rahuKaal.startUtc).not.toBe(base.inauspiciousTimings.rahuKaal.startUtc);
        expect(r.planetaryPositions[0].siderealLongitude).not.toBe(base.planetaryPositions[0].siderealLongitude);
      }
    }
  });

  it('independently calculates all 20 mandatory Indian cities on the same date with exact coordinates, unique cache keys, and pairwise location-sensitive differences', async () => {
    clearPanchangMemoryCache();
    const app = express();
    app.use('/api/panchang', panchangRouter);
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://127.0.0.1:${port}`;

    const requiredCities = [
      { city: 'Delhi', lat: 28.6139, lng: 77.2090 },
      { city: 'Mumbai', lat: 19.0760, lng: 72.8777 },
      { city: 'Kolkata', lat: 22.5726, lng: 88.3639 },
      { city: 'Chennai', lat: 13.0827, lng: 80.2707 },
      { city: 'Jaipur', lat: 26.9124, lng: 75.7873 },
      { city: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
      { city: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
      { city: 'Guwahati', lat: 26.1445, lng: 91.7362 },
      { city: 'Amritsar', lat: 31.6340, lng: 74.8723 },
      { city: 'Ludhiana', lat: 30.9010, lng: 75.8573 },
      { city: 'Jalandhar', lat: 31.3260, lng: 75.5762 },
      { city: 'Patiala', lat: 30.3398, lng: 76.3869 },
      { city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
      { city: 'Pune', lat: 18.5204, lng: 73.8567 },
      { city: 'Lucknow', lat: 26.8467, lng: 80.9462 },
      { city: 'Bhopal', lat: 23.2599, lng: 77.4126 },
      { city: 'Ujjain', lat: 23.1765, lng: 75.7885 },
      { city: 'Varanasi', lat: 25.3176, lng: 82.9739 },
      { city: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
      { city: 'Jammu', lat: 32.7266, lng: 74.8570 },
    ];

    try {
      const results = new Map<string, PanchangReport>();
      const cacheKeys = new Set<string>();

      for (const spec of requiredCities) {
        const resp = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=${encodeURIComponent(spec.city)}`);
        expect(resp.status).toBe(200);
        const body = (await resp.json()) as { panchang: PanchangReport; cached: boolean };
        const r = body.panchang;
        expect(r.location.city).toBe(spec.city);
        expect(r.location.lat).toBeCloseTo(spec.lat, 3);
        expect(r.location.lng).toBeCloseTo(spec.lng, 3);
        expect(r.location.timezoneId).toBe('Asia/Kolkata');

        // Verify all 20 required Panchang elements are present & populated
        expect(r.sunMoonTimings.sunriseUtc).not.toBeNull();
        expect(r.sunMoonTimings.sunsetUtc).not.toBeNull();
        expect(r.panchangElements.tithi.name.length).toBeGreaterThan(0);
        expect(r.panchangElements.tithi.paksha).toMatch(/Shukla|Krishna/);
        expect(r.panchangElements.nakshatra.name.length).toBeGreaterThan(0);
        expect(r.panchangElements.nakshatra.pada).toBeGreaterThanOrEqual(1);
        expect(r.panchangElements.yoga.name.length).toBeGreaterThan(0);
        expect(r.panchangElements.karana.name.length).toBeGreaterThan(0);
        expect(r.panchangElements.vaar.hinduVaar).toContain('Somavara');
        expect(r.calendarDetails.shakaSamvat).toBeGreaterThan(1900);
        expect(r.inauspiciousTimings.rahuKaal.available).toBe(true);
        expect(r.inauspiciousTimings.yamaganda.available).toBe(true);
        expect(r.inauspiciousTimings.gulikaKaal.available).toBe(true);
        expect(r.inauspiciousTimings.kantakaMrityu.available).toBe(true);
        expect(r.inauspiciousTimings.kaalvelaArdhayaam.available).toBe(true);
        expect(r.inauspiciousTimings.yamaghanta.available).toBe(true);
        expect(r.auspiciousTimings.abhijitMuhurat.available).toBe(true);
        expect(r.chandrabalam.favourableSigns.length).toBe(6);
        expect(r.tarabalam.favourableNakshatras.length).toBe(15);
        expect(r.planetaryPositions.length).toBeGreaterThanOrEqual(10);
        expect(Object.keys(r.lagnaChart.houseMap).length).toBe(12);
        expect(r.lagnaChart.ascendantSignIndex).toBe(r.planetaryPositions[0].rashiIndex);

        cacheKeys.add(
          buildPanchangCacheKey({
            date: '2026-06-15',
            lat: r.location.lat,
            lng: r.location.lng,
            timezoneId: r.location.timezoneId,
          })
        );
        results.set(spec.city, r);
      }

      expect(cacheKeys.size).toBe(20);

      // Verify mandatory pairwise comparisons produce genuinely distinct local sunrise/sunset & Rahu Kaal timings
      const pairs: Array<[string, string]> = [
        ['Delhi', 'Mumbai'],
        ['Mumbai', 'Kolkata'],
        ['Chennai', 'Bengaluru'],
        ['Jaipur', 'Ujjain'],
        ['Amritsar', 'Ludhiana'],
        ['Jalandhar', 'Patiala'],
      ];
      for (const [cityA, cityB] of pairs) {
        const a = results.get(cityA)!;
        const b = results.get(cityB)!;
        expect(a.sunMoonTimings.sunriseUtc).not.toBe(b.sunMoonTimings.sunriseUtc);
        expect(a.sunMoonTimings.sunsetUtc).not.toBe(b.sunMoonTimings.sunsetUtc);
        expect(a.inauspiciousTimings.rahuKaal.startUtc).not.toBe(b.inauspiciousTimings.rahuKaal.startUtc);
        expect(a.auspiciousTimings.abhijitMuhurat.startUtc).not.toBe(b.auspiciousTimings.abhijitMuhurat.startUtc);
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('verifies Sunday (2026-06-14) vs Monday (2026-06-15) weekday-based Vaar, Rahu Kaal, Yamaganda, and Gulika Kaal slots', () => {
    const sunday = calculateTodayPanchang({
      date: '2026-06-14',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.2090,
      timezoneId: 'Asia/Kolkata',
    });
    const monday = calculateTodayPanchang({
      date: '2026-06-15',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.2090,
      timezoneId: 'Asia/Kolkata',
    });

    expect(sunday.dateInfo.civilWeekday).toBe('Sunday');
    expect(sunday.panchangElements.vaar.hinduVaar).toContain('Ravivara');
    expect(monday.dateInfo.civilWeekday).toBe('Monday');
    expect(monday.panchangElements.vaar.hinduVaar).toContain('Somavara');

    // Sunday Rahu Kaal is 8th/8th (late afternoon); Monday Rahu Kaal is 2nd/8th (morning)
    expect(sunday.inauspiciousTimings.rahuKaal.startTimeFormatted).toMatch(/PM$/);
    expect(monday.inauspiciousTimings.rahuKaal.startTimeFormatted).toMatch(/AM$/);
    expect(sunday.inauspiciousTimings.yamaganda.startTimeFormatted).not.toBe(
      monday.inauspiciousTimings.yamaganda.startTimeFormatted
    );
    expect(sunday.inauspiciousTimings.gulikaKaal.startTimeFormatted).not.toBe(
      monday.inauspiciousTimings.gulikaKaal.startTimeFormatted
    );
  });

  it('enforces state-aware same-name city disambiguation, rejects mismatched/ambiguous/unknown locations, and discloses state-only estimates', async () => {
    clearPanchangMemoryCache();
    const app = express();
    app.use('/api/panchang', panchangRouter);
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // Same-name Indian cities: Aurangabad (Maharashtra) vs Aurangabad (Bihar)
      const aurMHRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Aurangabad&state=Maharashtra`);
      const aurBRRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Aurangabad&state=Bihar`);
      expect(aurMHRes.status).toBe(200);
      expect(aurBRRes.status).toBe(200);
      const aurMH = ((await aurMHRes.json()) as { panchang: PanchangReport }).panchang;
      const aurBR = ((await aurBRRes.json()) as { panchang: PanchangReport }).panchang;
      expect(aurMH.location.state).toBe('Maharashtra');
      expect(aurBR.location.state).toBe('Bihar');
      expect(aurMH.location.lat).toBeCloseTo(19.8762, 3);
      expect(aurBR.location.lat).toBeCloseTo(24.7520, 3);
      expect(aurMH.sunMoonTimings.sunriseFormatted).not.toBe(aurBR.sunMoonTimings.sunriseFormatted);

      // Same-name international city: Hyderabad (Telangana, India) vs Hyderabad (Sindh, Pakistan)
      const hydINRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Hyderabad&state=Telangana`);
      const hydPKRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Hyderabad&state=Sindh`);
      expect(hydINRes.status).toBe(200);
      expect(hydPKRes.status).toBe(200);
      const hydIN = ((await hydINRes.json()) as { panchang: PanchangReport }).panchang;
      const hydPK = ((await hydPKRes.json()) as { panchang: PanchangReport }).panchang;
      expect(hydIN.location.timezoneId).toBe('Asia/Kolkata');
      expect(hydPK.location.timezoneId).toBe('Asia/Karachi');
      expect(hydPK.location.country).toBe('Pakistan');

      // Ambiguous Aurangabad without state -> HTTP 400
      const ambigRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Aurangabad`);
      expect(ambigRes.status).toBe(400);

      // Mismatched city + state -> HTTP 400 (never silently returns Maharashtra coords labeled Rajasthan)
      const mismatchRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Mumbai&state=Rajasthan`);
      expect(mismatchRes.status).toBe(400);

      // State-only selection -> explicit representative estimate (NOT silent Delhi fallback)
      const stateRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&state=Rajasthan`);
      expect(stateRes.status).toBe(200);
      const stateJson = (await stateRes.json()) as { panchang: PanchangReport };
      expect(stateJson.panchang.location.city).toBe('Jaipur');
      expect(stateJson.panchang.location.state).toBe('Rajasthan');
      expect(stateJson.panchang.location.isStateEstimate).toBe(true);
      expect(stateJson.panchang.location.locationPrecisionNote).toContain('State-level estimate');

      // Unknown state -> HTTP 400
      const badStateRes = await fetch(`${baseUrl}/api/panchang?date=2026-06-15&state=AtlantisState`);
      expect(badStateRes.status).toBe(400);

      // State-filtered /api/panchang/cities?state=Punjab lists all 4 required Punjab cities
      const punjabCitiesRes = await fetch(`${baseUrl}/api/panchang/cities?state=Punjab`);
      expect(punjabCitiesRes.status).toBe(200);
      const punjabCitiesJson = (await punjabCitiesRes.json()) as { cities: Array<{ name: string; state: string }> };
      const punjabNames = punjabCitiesJson.cities.map((c) => c.name);
      expect(punjabNames).toContain('Amritsar');
      expect(punjabNames).toContain('Ludhiana');
      expect(punjabNames).toContain('Jalandhar');
      expect(punjabNames).toContain('Patiala');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('maintains strict A -> B -> A cache isolation and isolates state-estimate metadata from exact city cache hits', async () => {
    clearPanchangMemoryCache();
    const app = express();
    app.use('/api/panchang', panchangRouter);
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const d1 = (await (await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Delhi`)).json()) as {
        panchang: PanchangReport;
        cached: boolean;
      };
      const m1 = (await (await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Mumbai`)).json()) as {
        panchang: PanchangReport;
        cached: boolean;
      };
      const d2 = (await (await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Delhi`)).json()) as {
        panchang: PanchangReport;
        cached: boolean;
      };
      const m2 = (await (await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Mumbai`)).json()) as {
        panchang: PanchangReport;
        cached: boolean;
      };

      expect(d1.cached).toBe(false);
      expect(m1.cached).toBe(false);
      expect(d2.cached).toBe(true);
      expect(m2.cached).toBe(true);
      expect(d1.panchang.sunMoonTimings.sunriseFormatted).toBe(d2.panchang.sunMoonTimings.sunriseFormatted);
      expect(m1.panchang.sunMoonTimings.sunriseFormatted).toBe(m2.panchang.sunMoonTimings.sunriseFormatted);
      expect(d1.panchang.sunMoonTimings.sunriseFormatted).not.toBe(m1.panchang.sunMoonTimings.sunriseFormatted);

      // State estimate for Rajasthan (Jaipur coords) followed by exact Jaipur lookup must NOT leak isStateEstimate
      const rjEst = (await (await fetch(`${baseUrl}/api/panchang?date=2026-06-15&state=Rajasthan`)).json()) as {
        panchang: PanchangReport;
      };
      const jaipurExact = (await (await fetch(`${baseUrl}/api/panchang?date=2026-06-15&city=Jaipur`)).json()) as {
        panchang: PanchangReport;
        cached: boolean;
      };
      expect(rjEst.panchang.location.isStateEstimate).toBe(true);
      expect(jaipurExact.cached).toBe(true);
      expect(jaipurExact.panchang.location.isStateEstimate).toBeUndefined();
      expect(jaipurExact.panchang.location.locationPrecisionNote).toBeUndefined();
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('handles DST timezone transitions accurately (London GMT UTC+00:00 in January vs BST UTC+01:00 in June)', () => {
    const winter = calculateTodayPanchang({
      date: '2026-01-15',
      city: 'London',
      state: 'England',
      country: 'United Kingdom',
      lat: 51.5074,
      lng: -0.1278,
      timezoneId: 'Europe/London',
    });
    const summer = calculateTodayPanchang({
      date: '2026-06-15',
      city: 'London',
      state: 'England',
      country: 'United Kingdom',
      lat: 51.5074,
      lng: -0.1278,
      timezoneId: 'Europe/London',
    });

    expect(winter.location.utcOffsetFormatted).toBe('UTC+00:00');
    expect(summer.location.utcOffsetFormatted).toBe('UTC+01:00');
    expect(winter.sunMoonTimings.sunriseFormatted).not.toBe(summer.sunMoonTimings.sunriseFormatted);
  });
});

