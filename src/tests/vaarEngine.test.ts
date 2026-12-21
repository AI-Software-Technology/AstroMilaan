import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import express from 'express';
import http from 'http';
import {
  VAAR_ENGINE_VERSION,
  calculateTodayVaar,
  evaluateLiveVaarState,
} from '../utils/panchang/vaarEngine';
import { calculateTodayPanchang } from '../utils/panchang/panchangEngine';
import {
  RELATED_VAAR_PANCHANG_LINKS,
  SEVEN_VAARS_MONDAY_FIRST,
  TODAY_VAAR_FAQS,
} from '../data/todayVaarContent';
import { getAstroSubPageBySlug } from '../data/astrologyNavData';
import { resolvePageSeo } from '../config/seoRegistry';
import { injectSiteSeoHtml, generateSitemapXml } from '../../server/utils/siteSeo';
import { vaarRouter } from '../../server/routes/vaarRoutes';
import { createRateLimiter } from '../../server/routes/kundliRoutes';
import {
  buildVaarCacheKey,
  clearPanchangMemoryCache,
  isTodayVaarStillCurrent,
} from '../../server/utils/panchangCache';

const RAW_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Placeholder</title>
    <meta name="description" content="Placeholder" />
  </head>
  <body><div id="root"></div></body>
</html>`;

describe('ASTRO MILAAN — Today Vaar Sunrise-to-Sunrise Engine, API, Cache & SEO Suite', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = express();
    app.use('/api/vaar', vaarRouter);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    clearPanchangMemoryCache();
  });

  it('1 & 2. Covers all 7 weekdays (Monday–Sunday) with ruling planets, sunrise-to-sunrise transitions, and responsible guidance', () => {
    expect(SEVEN_VAARS_MONDAY_FIRST).toHaveLength(7);
    expect(SEVEN_VAARS_MONDAY_FIRST.map((v) => v.englishName)).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
    expect(SEVEN_VAARS_MONDAY_FIRST.map((v) => v.hindiName)).toEqual([
      'Somwar',
      'Mangalwar',
      'Budhwar',
      'Guruwar',
      'Shukrawar',
      'Shanivaar',
      'Ravivar',
    ]);
    expect(SEVEN_VAARS_MONDAY_FIRST.map((v) => v.rulingPlanet)).toEqual([
      'Moon',
      'Mars',
      'Mercury',
      'Jupiter',
      'Venus',
      'Saturn',
      'Sun',
    ]);

    // Verify all 7 consecutive days (2026-12-07 Monday .. 2026-12-13 Sunday) at noon IST in Delhi
    const expectedOrder = [
      { date: '2026-12-07', en: 'Monday', hi: 'Somwar', planet: 'Moon', nextHi: 'Mangalwar' },
      { date: '2026-12-08', en: 'Tuesday', hi: 'Mangalwar', planet: 'Mars', nextHi: 'Budhwar' },
      { date: '2026-12-09', en: 'Wednesday', hi: 'Budhwar', planet: 'Mercury', nextHi: 'Guruwar' },
      { date: '2026-12-10', en: 'Thursday', hi: 'Guruwar', planet: 'Jupiter', nextHi: 'Shukrawar' },
      { date: '2026-12-11', en: 'Friday', hi: 'Shukrawar', planet: 'Venus', nextHi: 'Shanivaar' },
      { date: '2026-12-12', en: 'Saturday', hi: 'Shanivaar', planet: 'Saturn', nextHi: 'Ravivar' },
      { date: '2026-12-13', en: 'Sunday', hi: 'Ravivar', planet: 'Sun', nextHi: 'Somwar' },
    ];

    for (const day of expectedOrder) {
      const noonUtc = Date.parse(`${day.date}T06:30:00Z`); // 12:00 PM IST
      const rep = calculateTodayVaar({
        date: day.date,
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        lat: 28.6139,
        lng: 77.209,
        timezoneId: 'Asia/Kolkata',
        referenceUtcMs: noonUtc,
      });
      expect(rep.vaarTimingAvailable).toBe(true);
      expect(rep.isBeforeSunrise).toBe(false);
      expect(rep.differsFromSelectedCalendarDate).toBe(false);
      expect(rep.activeVaar.englishName).toBe(day.en);
      expect(rep.activeVaar.hindiName).toBe(day.hi);
      expect(rep.activeVaar.rulingPlanet).toBe(day.planet);
      expect(rep.nextVaar.hindiName).toBe(day.nextHi);
      expect(rep.liveStatus.status).toBe('Currently Running');
      expect(rep.liveStatus.isCurrentlyRunning).toBe(true);
      // Sunrise-to-next-sunrise span is ~24 hours (between 23.5h and 24.5h)
      expect(rep.activeInterval.durationMs!).toBeGreaterThan(23.5 * 3600_000);
      expect(rep.activeInterval.durationMs!).toBeLessThan(24.5 * 3600_000);
    }
  });

  it('3, 4, 5 & 6. Enforces sunrise-to-next-sunrise: before-sunrise previous Vaar, exact sunrise flip, and midnight crossing', () => {
    // Thursday 2026-12-10 in Delhi (sunrise ~07:02 AM IST = 01:32:47 UTC)
    const thuNoon = calculateTodayVaar({
      date: '2026-12-10',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-12-10T06:30:00Z'),
    });
    const thuSunriseMs = Date.parse(thuNoon.selectedDateSunriseUtc!);
    const friSunriseMs = thuNoon.activeInterval.endMs!;

    // A) Pre-sunrise on Thursday (1 second before Thursday sunrise) -> still Wednesday / Budhwar!
    const justBeforeSunrise = calculateTodayVaar({
      date: '2026-12-10',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: thuSunriseMs - 1_000,
    });
    expect(justBeforeSunrise.isBeforeSunrise).toBe(true);
    expect(justBeforeSunrise.differsFromSelectedCalendarDate).toBe(true);
    expect(justBeforeSunrise.dateInfo.civilWeekday).toBe('Thursday');
    expect(justBeforeSunrise.selectedDateVaar.hindiName).toBe('Guruwar');
    expect(justBeforeSunrise.activeVaar.englishName).toBe('Wednesday');
    expect(justBeforeSunrise.activeVaar.hindiName).toBe('Budhwar');
    expect(justBeforeSunrise.nextVaar.hindiName).toBe('Guruwar');
    expect(justBeforeSunrise.activeInterval.endMs).toBe(thuSunriseMs);
    expect(justBeforeSunrise.liveStatus.status).toBe('Currently Running');
    expect(justBeforeSunrise.liveStatus.countdownLabel).toBe('Changes at sunrise in');
    expect(justBeforeSunrise.liveStatus.remainingMs).toBe(1_000);

    // B) Crossing exact sunrise boundary triggers automatic needsRecalculation on live evaluator
    const crossedBoundary = evaluateLiveVaarState(justBeforeSunrise, thuSunriseMs + 500);
    expect(crossedBoundary.liveStatus.needsRecalculation).toBe(true);
    expect(isTodayVaarStillCurrent(justBeforeSunrise, thuSunriseMs + 500)).toBe(false);

    // C) Exact sunrise instant -> transitions immediately to Thursday / Guruwar!
    const atSunrise = calculateTodayVaar({
      date: '2026-12-10',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: thuSunriseMs,
    });
    expect(atSunrise.isBeforeSunrise).toBe(false);
    expect(atSunrise.differsFromSelectedCalendarDate).toBe(false);
    expect(atSunrise.activeVaar.englishName).toBe('Thursday');
    expect(atSunrise.activeVaar.hindiName).toBe('Guruwar');
    expect(atSunrise.nextVaar.hindiName).toBe('Shukrawar');
    expect(atSunrise.liveStatus.status).toBe('Currently Running');
    expect(atSunrise.liveStatus.countdownLabel).toBe('Next Vaar in');

    // D) Midnight crossing: Thursday 11:55 PM IST (18:25 UTC) AND Friday 00:05 AM IST (18:35 UTC)
    // BOTH remain Guruwar until Friday sunrise!
    const thuLateNight = calculateTodayVaar({
      date: '2026-12-10',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-12-10T18:25:00Z'), // 23:55 IST Thu
    });
    expect(thuLateNight.activeVaar.hindiName).toBe('Guruwar');
    expect(thuLateNight.activeInterval.endMs).toBe(friSunriseMs);

    const friJustAfterMidnight = calculateTodayVaar({
      date: '2026-12-11',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-12-10T18:35:00Z'), // 00:05 IST Fri
    });
    expect(friJustAfterMidnight.dateInfo.civilWeekday).toBe('Friday');
    expect(friJustAfterMidnight.isBeforeSunrise).toBe(true);
    expect(friJustAfterMidnight.differsFromSelectedCalendarDate).toBe(true);
    expect(friJustAfterMidnight.activeVaar.hindiName).toBe('Guruwar');
    expect(friJustAfterMidnight.selectedDateVaar.hindiName).toBe('Shukrawar');
    expect(friJustAfterMidnight.activeInterval.endMs).toBe(friSunriseMs);

    // Live countdown ticks accurately every second
    const tick1 = evaluateLiveVaarState(atSunrise, thuSunriseMs + 10_000);
    const tick2 = evaluateLiveVaarState(atSunrise, thuSunriseMs + 15_000);
    expect(tick1.liveStatus.remainingMs! - tick2.liveStatus.remainingMs!).toBe(5_000);
    expect(tick1.liveStatus.remainingFormatted).not.toBe(tick2.liveStatus.remainingFormatted);
  });

  it('7. Never shows Currently Running on unrelated historical or future dates and detects midnight rollover', () => {
    const refNow = Date.parse('2026-12-10T06:30:00Z'); // Thu Dec 10, 2026 12:00 IST

    const historical = calculateTodayVaar({
      date: '2025-08-15',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: refNow,
    });
    expect(historical.dateInfo.isPastDate).toBe(true);
    expect(historical.dateInfo.isTodayInLocation).toBe(false);
    expect(historical.liveStatus.status).toBe('Completed');
    expect(historical.liveStatus.isCurrentlyRunning).toBe(false);
    expect(historical.activeVaar.englishName).toBe('Friday');
    expect(historical.activeVaar.hindiName).toBe('Shukrawar');

    const future = calculateTodayVaar({
      date: '2027-08-15',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: refNow,
    });
    expect(future.dateInfo.isFutureDate).toBe(true);
    expect(future.dateInfo.isTodayInLocation).toBe(false);
    expect(future.liveStatus.status).toBe('Upcoming');
    expect(future.liveStatus.isCurrentlyRunning).toBe(false);
    expect(future.activeVaar.englishName).toBe('Sunday');
    expect(future.activeVaar.hindiName).toBe('Ravivar');

    // Midnight rollover invalidates Today's cached report
    const todayReport = calculateTodayVaar({
      date: '2026-12-10',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: refNow,
    });
    expect(isTodayVaarStillCurrent(todayReport, Date.parse('2026-12-10T18:35:00Z'))).toBe(false);
  });

  it('8. Handles DST and international timezones accurately (America/New_York EST/EDT & Europe/London GMT/BST)', async () => {
    const nyWinter = await (
      await fetch(
        `${baseUrl}/api/vaar?date=2026-01-15&latitude=40.7128&longitude=-74.006&timezone=America/New_York&city=New%20York`
      )
    ).json();
    const nySummer = await (
      await fetch(
        `${baseUrl}/api/vaar?date=2026-07-15&latitude=40.7128&longitude=-74.006&timezone=America/New_York&city=New%20York`
      )
    ).json();
    expect(nyWinter.vaar.location.utcOffsetFormatted).toBe('UTC-05:00');
    expect(nySummer.vaar.location.utcOffsetFormatted).toBe('UTC-04:00');

    // DST spring-forward day in New York (2026-03-08): sunrise-to-next-sunrise span is still ~24 real hours
    const nyDstDay = calculateTodayVaar({
      date: '2026-03-08',
      city: 'New York',
      state: 'NY',
      country: 'USA',
      lat: 40.7128,
      lng: -74.006,
      timezoneId: 'America/New_York',
      referenceUtcMs: Date.parse('2026-03-08T16:00:00Z'),
    });
    expect(nyDstDay.activeVaar.englishName).toBe('Sunday');
    expect(nyDstDay.activeInterval.durationMs!).toBeGreaterThan(23.5 * 3600_000);
    expect(nyDstDay.activeInterval.durationMs!).toBeLessThan(24.5 * 3600_000);

    const lonWinter = await (
      await fetch(
        `${baseUrl}/api/vaar?date=2026-01-15&latitude=51.5072&longitude=-0.1276&timezone=Europe/London&city=London`
      )
    ).json();
    const lonSummer = await (
      await fetch(
        `${baseUrl}/api/vaar?date=2026-07-15&latitude=51.5072&longitude=-0.1276&timezone=Europe/London&city=London`
      )
    ).json();
    expect(lonWinter.vaar.location.utcOffsetFormatted).toBe('UTC+00:00');
    expect(lonSummer.vaar.location.utcOffsetFormatted).toBe('UTC+01:00');
  });

  it('9. Computes city-specific sunrise boundaries (at 06:30 AM IST, Guwahati is post-sunrise Guruwar while Mumbai is pre-sunrise Budhwar)', () => {
    // 2026-12-10 06:30 AM IST = 01:00:00 UTC
    // Guwahati sunrise ~05:59 AM IST (already post-sunrise -> Thursday Guruwar!)
    // Mumbai sunrise ~07:00 AM IST (still pre-sunrise -> Wednesday Budhwar!)
    const instantUtc = Date.parse('2026-12-10T01:00:00Z');

    const guwahati = calculateTodayVaar({
      date: '2026-12-10',
      city: 'Guwahati',
      state: 'Assam',
      country: 'India',
      lat: 26.1445,
      lng: 91.7362,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: instantUtc,
    });
    const mumbai = calculateTodayVaar({
      date: '2026-12-10',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      lat: 19.076,
      lng: 72.8777,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: instantUtc,
    });

    expect(guwahati.isBeforeSunrise).toBe(false);
    expect(guwahati.activeVaar.hindiName).toBe('Guruwar');
    expect(mumbai.isBeforeSunrise).toBe(true);
    expect(mumbai.activeVaar.hindiName).toBe('Budhwar');
    expect(guwahati.sunMoonTimings.sunriseFormatted).not.toBe(mumbai.sunMoonTimings.sunriseFormatted);
  });

  it('10, 11, 12, 13 & 14. Validates API inputs, disambiguates same-name cities, isolates state-estimate cache metadata, and handles concurrent requests cleanly', async () => {
    const testDate = '2026-06-15';

    // Same-name city disambiguation: Aurangabad (Maharashtra) vs Aurangabad (Bihar)
    const aurMH = await (
      await fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Aurangabad&state=Maharashtra`)
    ).json();
    const aurBR = await (
      await fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Aurangabad&state=Bihar`)
    ).json();
    expect(aurMH.vaar.location.state).toBe('Maharashtra');
    expect(aurBR.vaar.location.state).toBe('Bihar');
    expect(aurMH.vaar.location.lat).not.toBe(aurBR.vaar.location.lat);

    // Ambiguous Aurangabad without state -> HTTP 400
    expect((await fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Aurangabad`)).status).toBe(400);

    // Mismatched city + state -> HTTP 400
    expect((await fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Mumbai&state=Rajasthan`)).status).toBe(400);

    // Unknown city -> HTTP 400 (never silently falls back to Delhi!)
    const unknownRes = await fetch(`${baseUrl}/api/vaar?date=${testDate}&city=AtlantisNowhere`);
    expect(unknownRes.status).toBe(400);

    // Invalid dates, partial/out-of-range coords, bad timezone, arrays, NoSQL injection -> HTTP 400
    expect((await fetch(`${baseUrl}/api/vaar?date=2026-02-30`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/vaar?date=`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/vaar?latitude=28.6`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/vaar?latitude=999&longitude=77.2`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/vaar?latitude=28.6&longitude=77.2&timezone=Mars/Olympus`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/vaar?city=Delhi&city=Mumbai`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/vaar?city=$ne`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/vaar?city=%7B%22$gt%22:%22%22%7D`)).status).toBe(400);

    // State-only estimate disclosure + cache metadata isolation vs exact Jaipur city
    const stateOnly = await (await fetch(`${baseUrl}/api/vaar?date=${testDate}&state=Rajasthan`)).json();
    expect(stateOnly.vaar.location.isStateEstimate).toBe(true);
    expect(stateOnly.vaar.location.locationPrecisionNote).toContain('Rajasthan');

    const exactJaipur = await (await fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Jaipur`)).json();
    expect(exactJaipur.vaar.location.city).toBe('Jaipur');
    expect(exactJaipur.vaar.location.isStateEstimate).toBeUndefined();
    expect(exactJaipur.cached).toBe(true);

    // Cache key format includes engine version, date, coords, and timezone
    const keyDelhi = buildVaarCacheKey({ date: testDate, lat: 28.6139, lng: 77.209, timezoneId: 'Asia/Kolkata' });
    const keyMumbai = buildVaarCacheKey({ date: testDate, lat: 19.076, lng: 72.8777, timezoneId: 'Asia/Kolkata' });
    expect(keyDelhi).toContain(`vaar:${VAAR_ENGINE_VERSION}:${testDate}:`);
    expect(keyDelhi).not.toBe(keyMumbai);

    // Concurrent multi-city requests return strictly isolated responses
    const [rDelhi, rMumbai, rGuwahati] = await Promise.all([
      fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Delhi`).then((r) => r.json()),
      fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Mumbai`).then((r) => r.json()),
      fetch(`${baseUrl}/api/vaar?date=${testDate}&city=Guwahati`).then((r) => r.json()),
    ]);
    expect(rDelhi.vaar.location.city).toBe('Delhi');
    expect(rMumbai.vaar.location.city).toBe('Mumbai');
    expect(rGuwahati.vaar.location.city).toBe('Guwahati');
    expect(new Set([rDelhi.vaar.sunMoonTimings.sunriseFormatted, rMumbai.vaar.sunMoonTimings.sunriseFormatted, rGuwahati.vaar.sunMoonTimings.sunriseFormatted]).size).toBe(3);
  });

  it('15. Guarantees verbatim Panchang Summary consistency with calculateTodayPanchang()', () => {
    const refUtc = Date.parse('2026-12-10T06:30:00Z');
    const query = {
      date: '2026-12-10',
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      country: 'India',
      lat: 25.3176,
      lng: 82.9739,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: refUtc,
    };
    const panchang = calculateTodayPanchang(query);
    const vaar = calculateTodayVaar(query);

    expect(vaar.panchangSummary.tithi.name).toBe(panchang.panchangElements.tithi.name);
    expect(vaar.panchangSummary.tithi.paksha).toBe(panchang.panchangElements.tithi.paksha);
    expect(vaar.panchangSummary.nakshatra.name).toBe(panchang.panchangElements.nakshatra.name);
    expect(vaar.panchangSummary.nakshatra.pada).toBe(panchang.panchangElements.nakshatra.pada);
    expect(vaar.panchangSummary.yoga.name).toBe(panchang.panchangElements.yoga.name);
    expect(vaar.panchangSummary.karana.name).toBe(panchang.panchangElements.karana.name);
    expect(vaar.calendarDetails).toEqual(panchang.calendarDetails);
    expect(vaar.sunMoonTimings).toEqual(panchang.sunMoonTimings);
  });

  it('16. Handles polar / no-sunrise conditions honestly without fabricating Vaar boundaries', () => {
    const polar = calculateTodayVaar({
      date: '2026-12-21',
      city: 'Longyearbyen',
      state: 'Svalbard',
      country: 'Norway',
      lat: 78.2232,
      lng: 15.6267,
      timezoneId: 'Arctic/Longyearbyen',
      referenceUtcMs: Date.parse('2026-12-21T12:00:00Z'),
    });

    expect(polar.vaarTimingAvailable).toBe(false);
    expect(polar.activeInterval.available).toBe(false);
    expect(polar.activeInterval.startUtc).toBeNull();
    expect(polar.activeInterval.endUtc).toBeNull();
    expect(polar.liveStatus.status).toBe('Unavailable');
    expect(polar.liveStatus.isCurrentlyRunning).toBe(false);
    expect(polar.unavailableReason).toBeTruthy();
  });

  it('17. Registers /astrology/services/today-vaar in SEO Registry, SSR injector, sitemap.xml, verifies zero broken related links & rate limiting', async () => {
    const origin = 'https://astromilaan.com';
    const seo = resolvePageSeo('/astrology/services/today-vaar', origin);
    expect(seo.title).toBe('Today Vaar – Hindu Weekday, Ruling Planet and Significance | ASTRO MILAAN');
    expect(seo.canonicalUrl).toBe(`${origin}/astrology/services/today-vaar`);
    expect(seo.ogImageUrl).toBe(`${origin}/images/today_vaar_hero_banner.jpg`);

    // Query params & legacy /vaar path must resolve to the exact same locked canonical URL
    const seoWithQuery = resolvePageSeo('/astrology/services/today-vaar?city=Mumbai&date=2026-12-10', origin);
    expect(seoWithQuery.canonicalUrl).toBe(`${origin}/astrology/services/today-vaar`);
    const seoLegacy = resolvePageSeo('/astrology/services/vaar', origin);
    expect(seoLegacy.canonicalUrl).toBe(`${origin}/astrology/services/today-vaar`);

    const graph = (seo.jsonLd as { '@graph'?: Array<{ '@type': string }> })?.['@graph'] || [];
    const schemaTypes = graph.map((entry) => entry['@type']);
    expect(schemaTypes).toContain('WebApplication');
    expect(schemaTypes).toContain('BreadcrumbList');
    expect(schemaTypes).toContain('FAQPage');
    expect(TODAY_VAAR_FAQS.length).toBeGreaterThanOrEqual(10);

    // SSR injection & sitemap.xml
    const { html } = injectSiteSeoHtml(RAW_HTML, '/astrology/services/today-vaar', {
      isProduction: true,
    });
    expect(html).toContain(`<link rel="canonical" href="${origin}/astrology/services/today-vaar" />`);
    expect(html).toContain('Today Vaar – Hindu Weekday, Ruling Planet and Significance | ASTRO MILAAN');

    const sitemap = generateSitemapXml({ isProduction: true });
    expect(sitemap).toContain(`<loc>${origin}/astrology/services/today-vaar</loc>`);

    // Every related Panchang link resolves to a real registered route (zero broken links)
    expect(RELATED_VAAR_PANCHANG_LINKS).toHaveLength(7);
    for (const link of RELATED_VAAR_PANCHANG_LINKS) {
      expect(getAstroSubPageBySlug(link.slug)).toBeDefined();
    }

    // Rate limiter burst check
    const rlApp = express();
    rlApp.get('/api/vaar-rl-test', createRateLimiter('vaar_unit_burst_test', 3, 60_000), (_req, res) => {
      res.json({ ok: true });
    });
    const rlServer = await new Promise<http.Server>((resolve) => {
      const s = rlApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    try {
      const addr = rlServer.address();
      const url = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}/api/vaar-rl-test`;
      expect((await fetch(url)).status).toBe(200);
      expect((await fetch(url)).status).toBe(200);
      expect((await fetch(url)).status).toBe(200);
      expect((await fetch(url)).status).toBe(429);
    } finally {
      await new Promise<void>((resolve) => rlServer.close(() => resolve()));
    }
  });
});
