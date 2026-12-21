import { describe, it, expect, beforeEach } from 'vitest';
import express from 'express';
import http from 'node:http';
import {
  KULIKA_SEG16,
  RAHU_KAAL_WEEKDAY_SLOTS,
  calculateRahuKaal,
  evaluateLiveRahuKaalState,
} from '../utils/panchang/rahuKaalEngine';
import { calculateTodayPanchang } from '../utils/panchang/panchangEngine';
import { rahuKaalRouter } from '../../server/routes/rahuKaalRoutes';
import { buildRahuKaalCacheKey, clearPanchangMemoryCache } from '../../server/utils/panchangCache';
import { resolvePageSeo } from '../config/seoRegistry';
import { generateSitemapXml, injectSiteSeoHtml } from '../../server/utils/siteSeo';
import { RAHU_KAAL_AVOID_ITEMS, RAHU_KAAL_CALCULATION_STEPS, RAHU_KAAL_FAQS } from '../data/rahuKaalContent';

const RAW_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Default</title>
    <meta name="description" content="Default" />
  </head>
  <body><div id="root"></div></body>
</html>`;

async function withRahuKaalApiServer(fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const app = express();
  app.use('/api/rahu-kaal', rahuKaalRouter);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('ASTRO MILAAN — Rahu Kaal Astronomical Engine, API & SEO Suite', () => {
  beforeEach(() => {
    clearPanchangMemoryCache();
  });

  it('1. Maps all 7 weekdays (Sunday–Saturday) to their exact classical 1/8th Rahu Kaal slot', () => {
    const expectedSlots = [8, 2, 7, 5, 6, 4, 3];
    expect(RAHU_KAAL_WEEKDAY_SLOTS.map((s) => s.slotNumber)).toEqual(expectedSlots);

    // Verify 7 consecutive days starting Sunday 2026-06-21 through Saturday 2026-06-27 in Delhi
    const dates = [
      '2026-06-21', // Sun -> 8
      '2026-06-22', // Mon -> 2
      '2026-06-23', // Tue -> 7
      '2026-06-24', // Wed -> 5
      '2026-06-25', // Thu -> 6
      '2026-06-26', // Fri -> 4
      '2026-06-27', // Sat -> 3
    ];

    dates.forEach((date, weekdayIdx) => {
      const report = calculateRahuKaal({
        date,
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        lat: 28.6139,
        lng: 77.209,
        timezoneId: 'Asia/Kolkata',
      });

      expect(report.dateInfo.civilWeekdayIndex).toBe(weekdayIdx);
      expect(report.rahuKaal.available).toBe(true);
      expect(report.rahuKaal.slotNumber).toBe(expectedSlots[weekdayIdx]);

      const sr = Date.parse(report.sunMoonTimings.sunriseUtc!);
      const ss = Date.parse(report.sunMoonTimings.sunsetUtc!);
      const seg = (ss - sr) / 8;
      const expectedStart = Math.round(sr + (expectedSlots[weekdayIdx] - 1) * seg);
      const expectedEnd = Math.round(sr + expectedSlots[weekdayIdx] * seg);

      expect(Math.abs(report.rahuKaal.startMs! - expectedStart)).toBeLessThanOrEqual(1000);
      expect(Math.abs(report.rahuKaal.endMs! - expectedEnd)).toBeLessThanOrEqual(1000);
    });
  });

  it('2. Reflects true seasonal day length (summer solstice > 100m vs winter solstice < 80m in Delhi, never fixed 90m)', () => {
    const summer = calculateRahuKaal({
      date: '2026-06-21',
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    const winter = calculateRahuKaal({
      date: '2026-12-21',
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    expect(summer.rahuKaal.durationMinutes!).toBeGreaterThan(100);
    expect(winter.rahuKaal.durationMinutes!).toBeLessThan(80);
    expect(summer.rahuKaal.durationMinutes!).toBeGreaterThan(winter.rahuKaal.durationMinutes! + 20);
  });

  it('3. Maintains 100% parity with calculateTodayPanchang for Sun/Moon, Panchang summary, 6 Ashubha Muhurats & Abhijeet Muhurat', () => {
    const query = {
      date: '2026-08-14',
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      country: 'India',
      lat: 25.3176,
      lng: 82.9739,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-08-14T06:30:00Z'),
    };

    const rk = calculateRahuKaal(query);
    const p = calculateTodayPanchang(query);

    expect(rk.sunMoonTimings.sunriseUtc).toBe(p.sunMoonTimings.sunriseUtc);
    expect(rk.sunMoonTimings.sunsetUtc).toBe(p.sunMoonTimings.sunsetUtc);
    expect(rk.sunMoonTimings.moonriseUtc).toBe(p.sunMoonTimings.moonriseUtc);
    expect(rk.sunMoonTimings.moonsetUtc).toBe(p.sunMoonTimings.moonsetUtc);

    expect(rk.panchangSummary.tithi.name).toBe(p.panchangElements.tithi.name);
    expect(rk.panchangSummary.nakshatra.name).toBe(p.panchangElements.nakshatra.name);
    expect(rk.panchangSummary.yoga.name).toBe(p.panchangElements.yoga.name);
    expect(rk.panchangSummary.karana.name).toBe(p.panchangElements.karana.name);
    expect(rk.panchangSummary.paksha).toBe(p.panchangElements.tithi.paksha);

    expect(rk.ashubhaMuhurat.rahuKaal).toEqual(p.inauspiciousTimings.rahuKaal);
    expect(rk.ashubhaMuhurat.yamaganda).toEqual(p.inauspiciousTimings.yamaganda);
    expect(rk.ashubhaMuhurat.gulikaKaal).toEqual(p.inauspiciousTimings.gulikaKaal);
    expect(rk.ashubhaMuhurat.kantakaMrityu).toEqual(p.inauspiciousTimings.kantakaMrityu);
    expect(rk.ashubhaMuhurat.kaalvelaArdhayaam).toEqual(p.inauspiciousTimings.kaalvelaArdhayaam);
    expect(rk.ashubhaMuhurat.yamaghanta).toEqual(p.inauspiciousTimings.yamaghanta);
    expect(rk.abhijeetMuhurat).toEqual(p.auspiciousTimings.abhijitMuhurat);
  });

  it('4. Computes all 7 distinct Ashubha Muhurat categories including 16-part Kulika Kaal distinct from Gulika Kaal & Yamaghanta', () => {
    const report = calculateRahuKaal({
      date: '2026-06-22', // Monday
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      lat: 19.076,
      lng: 72.8777,
      timezoneId: 'Asia/Kolkata',
    });

    const keys = Object.keys(report.ashubhaMuhurat);
    expect(keys).toEqual([
      'rahuKaal',
      'yamaganda',
      'gulikaKaal',
      'kantakaMrityu',
      'kaalvelaArdhayaam',
      'yamaghanta',
      'kulikaKaal',
    ]);

    for (const key of keys as Array<keyof typeof report.ashubhaMuhurat>) {
      const win = report.ashubhaMuhurat[key];
      expect(win.available).toBe(true);
      expect(win.startUtc).toBeTruthy();
      expect(win.endUtc).toBeTruthy();
      expect(win.durationMinutes).toBeGreaterThan(0);
    }

    // Monday: Gulika = 6/8 (~99m), Yamaghanta = 12/15 (~53m), Kulika = 12/16 (~49m)
    expect(KULIKA_SEG16[1]).toBe(12);
    expect(report.ashubhaMuhurat.kulikaKaal.startUtc).not.toBe(report.ashubhaMuhurat.gulikaKaal.startUtc);
    expect(report.ashubhaMuhurat.kulikaKaal.endUtc).not.toBe(report.ashubhaMuhurat.yamaghanta.endUtc);
    expect(report.ashubhaMuhurat.kulikaKaal.durationMinutes!).toBeLessThan(
      report.ashubhaMuhurat.gulikaKaal.durationMinutes!
    );
  });

  it('5. Respects Wednesday Abhijeet Muhurat avoidance honestly while computing available Abhijeet on non-Wednesdays', () => {
    const wednesday = calculateRahuKaal({
      date: '2026-06-24', // Wednesday
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    const thursday = calculateRahuKaal({
      date: '2026-06-25', // Thursday
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    expect(wednesday.dateInfo.civilWeekday).toBe('Wednesday');
    expect(wednesday.abhijeetMuhurat.available).toBe(false);
    expect(thursday.dateInfo.civilWeekday).toBe('Thursday');
    expect(thursday.abhijeetMuhurat.available).toBe(true);
    expect(thursday.abhijeetMuhurat.durationMinutes).toBeGreaterThan(40);
  });

  it('6. Evaluates live status transitions (Upcoming -> Currently Running -> Completed) and NEVER shows Currently Running on historical/future dates', () => {
    const base = calculateRahuKaal({
      date: '2026-05-10',
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-05-10T06:00:00Z'),
    });

    const startMs = base.rahuKaal.startMs!;
    const endMs = base.rahuKaal.endMs!;

    // 10 minutes before start on same local date -> Upcoming + Starts in
    const upcoming = evaluateLiveRahuKaalState(base, startMs - 10 * 60_000);
    expect(upcoming.dateInfo.isTodayInLocation).toBe(true);
    expect(upcoming.liveStatus.status).toBe('Upcoming');
    expect(upcoming.liveStatus.isCurrentlyRunning).toBe(false);
    expect(upcoming.liveStatus.countdownLabel).toBe('Starts in');
    expect(upcoming.liveStatus.remainingMs).toBe(10 * 60_000);

    // Exact start boundary -> Currently Running + Ends in
    const running = evaluateLiveRahuKaalState(base, startMs);
    expect(running.liveStatus.status).toBe('Currently Running');
    expect(running.liveStatus.isCurrentlyRunning).toBe(true);
    expect(running.liveStatus.countdownLabel).toBe('Ends in');
    expect(running.liveStatus.remainingMs).toBe(endMs - startMs);

    // Exact end boundary -> Completed
    const completed = evaluateLiveRahuKaalState(base, endMs);
    expect(completed.liveStatus.status).toBe('Completed');
    expect(completed.liveStatus.isCurrentlyRunning).toBe(false);
    expect(completed.liveStatus.countdownLabel).toBeNull();

    // Historical date (evaluated 5 days later) -> NEVER Currently Running
    const historical = evaluateLiveRahuKaalState(base, Date.parse('2026-05-15T12:00:00Z'));
    expect(historical.dateInfo.isTodayInLocation).toBe(false);
    expect(historical.dateInfo.isPastDate).toBe(true);
    expect(historical.liveStatus.status).toBe('Completed');
    expect(historical.liveStatus.isCurrentlyRunning).toBe(false);

    // Future date (evaluated 5 days earlier) -> NEVER Currently Running
    const future = evaluateLiveRahuKaalState(base, Date.parse('2026-05-05T12:00:00Z'));
    expect(future.dateInfo.isTodayInLocation).toBe(false);
    expect(future.dateInfo.isFutureDate).toBe(true);
    expect(future.liveStatus.status).toBe('Upcoming');
    expect(future.liveStatus.isCurrentlyRunning).toBe(false);
  });

  it('7. Produces genuinely distinct Rahu Kaal timings for geographically separated cities (Guwahati vs Mumbai, Delhi vs New York DST)', () => {
    const guwahati = calculateRahuKaal({
      date: '2026-04-15',
      city: 'Guwahati',
      lat: 26.1445,
      lng: 91.7362,
      timezoneId: 'Asia/Kolkata',
    });
    const mumbai = calculateRahuKaal({
      date: '2026-04-15',
      city: 'Mumbai',
      lat: 19.076,
      lng: 72.8777,
      timezoneId: 'Asia/Kolkata',
    });
    const newYork = calculateRahuKaal({
      date: '2026-07-04',
      city: 'New York',
      lat: 40.7128,
      lng: -74.006,
      timezoneId: 'America/New_York',
    });

    // Guwahati sunrise is ~70 minutes earlier than Mumbai despite sharing IST
    expect(guwahati.rahuKaal.startMs!).toBeLessThan(mumbai.rahuKaal.startMs! - 45 * 60_000);
    expect(guwahati.rahuKaal.startTimeFormatted).not.toBe(mumbai.rahuKaal.startTimeFormatted);
    // New York summer DST UTC-04:00
    expect(newYork.location.utcOffsetFormatted).toBe('UTC-04:00');
    expect(newYork.rahuKaal.available).toBe(true);
  });

  it('8. Handles polar day / polar night honestly without fabricating Sunrise, Sunset, or Rahu Kaal', () => {
    const tromso = calculateRahuKaal({
      date: '2026-06-21',
      city: 'Tromso',
      country: 'Norway',
      lat: 69.6492,
      lng: 18.9553,
      timezoneId: 'Europe/Oslo',
    });

    expect(tromso.rahuKaal.available).toBe(false);
    expect(tromso.rahuKaal.startUtc).toBeNull();
    expect(tromso.liveStatus.status).toBe('Unavailable');
    expect(tromso.liveStatus.isCurrentlyRunning).toBe(false);
    expect(tromso.ashubhaMuhurat.kulikaKaal.available).toBe(false);
    expect(tromso.abhijeetMuhurat.available).toBe(false);
  });

  it('9. Validates GET /api/rahu-kaal responses, caching, and strict input sanitization (rejects unknown cities, malformed inputs, NoSQL operators)', async () => {
    await withRahuKaalApiServer(async (baseUrl) => {
      // 1. Default Delhi request
      const defResp = await fetch(`${baseUrl}/api/rahu-kaal`);
      expect(defResp.status).toBe(200);
      const defJson = (await defResp.json()) as { rahuKaal: any; cached: boolean };
      expect(defJson.rahuKaal.location.city).toBe('Delhi');
      expect(defJson.rahuKaal.rahuKaal.available).toBe(true);
      expect(Object.keys(defJson.rahuKaal.ashubhaMuhurat)).toHaveLength(7);

      // 2. Named city + historical date (miss then cache hit)
      const r1 = await fetch(`${baseUrl}/api/rahu-kaal?city=Mumbai&date=2025-01-15`);
      expect(r1.status).toBe(200);
      const j1 = (await r1.json()) as { rahuKaal: any; cached: boolean };
      expect(j1.cached).toBe(false);
      expect(j1.rahuKaal.location.city).toBe('Mumbai');
      expect(j1.rahuKaal.liveStatus.isCurrentlyRunning).toBe(false);

      const r2 = await fetch(`${baseUrl}/api/rahu-kaal?city=Mumbai&date=2025-01-15`);
      expect(r2.status).toBe(200);
      const j2 = (await r2.json()) as { rahuKaal: any; cached: boolean };
      expect(j2.cached).toBe(true);
      expect(j2.rahuKaal.rahuKaal.startUtc).toBe(j1.rahuKaal.rahuKaal.startUtc);

      // 3. Unknown city MUST return HTTP 400 (never silently substitute Delhi)
      const unknownCity = await fetch(`${baseUrl}/api/rahu-kaal?city=AtlantisNowhere&date=2026-06-15`);
      expect(unknownCity.status).toBe(400);

      // 4. Invalid date & empty date
      expect((await fetch(`${baseUrl}/api/rahu-kaal?date=2026-02-30`)).status).toBe(400);
      expect((await fetch(`${baseUrl}/api/rahu-kaal?date=`)).status).toBe(400);

      // 5. Half-provided coords, out-of-range coords, malformed numbers
      expect((await fetch(`${baseUrl}/api/rahu-kaal?lat=28.6`)).status).toBe(400);
      expect((await fetch(`${baseUrl}/api/rahu-kaal?lat=999&lng=77`)).status).toBe(400);
      expect((await fetch(`${baseUrl}/api/rahu-kaal?lat=28.6abc&lng=77.2`)).status).toBe(400);

      // 6. Invalid timezone
      expect((await fetch(`${baseUrl}/api/rahu-kaal?lat=28.6&lng=77.2&tz=Mars/Olympus`)).status).toBe(400);

      // 7. Array injection & NoSQL operator injection
      expect((await fetch(`${baseUrl}/api/rahu-kaal?city=Delhi&city=Mumbai`)).status).toBe(400);
      expect((await fetch(`${baseUrl}/api/rahu-kaal?city=$ne`)).status).toBe(400);
    });
  });

  it('10. Exposes complete SEO metadata, WebApplication, BreadcrumbList, 12-question FAQPage JSON-LD, and sitemap inclusion', () => {
    const origin = 'https://astromilaan.example';
    const seo = resolvePageSeo('/astrology/services/rahu-kaal', origin);

    expect(seo.indexable).toBe(true);
    expect(seo.title).toBe("Rahu Kaal Today – Check Today's Rahu Kaal Timing | ASTRO MILAAN");
    expect(seo.canonicalUrl).toBe(`${origin}/astrology/services/rahu-kaal`);
    expect(seo.ogImageUrl).toBe(`${origin}/images/rahu_kaal_hero_banner.jpg`);
    expect(seo.breadcrumbs.map((b) => b.name)).toEqual(['Home', 'Astrology', 'Rahu Kaal']);

    const graph = (seo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const webApp = graph.find((node) => node['@type'] === 'WebApplication');
    const faq = graph.find((node) => node['@type'] === 'FAQPage') as { mainEntity?: unknown[] } | undefined;
    const breadcrumb = graph.find((node) => node['@type'] === 'BreadcrumbList');

    expect(webApp).toBeTruthy();
    expect(breadcrumb).toBeTruthy();
    expect(faq?.mainEntity).toHaveLength(12);

    // Content completeness checks
    expect(RAHU_KAAL_CALCULATION_STEPS).toHaveLength(7);
    expect(RAHU_KAAL_AVOID_ITEMS).toHaveLength(9);
    expect(RAHU_KAAL_FAQS).toHaveLength(12);

    // SSR HTML injection & Sitemap check
    const { html } = injectSiteSeoHtml(RAW_HTML, '/astrology/services/rahu-kaal', {
      isProduction: true,
      configuredUrl: origin,
    });
    expect(html).toContain('Rahu Kaal Today');
    expect(html).toContain('/images/rahu_kaal_hero_banner.jpg');
    expect(html).toContain('FAQPage');
    expect(html).toContain(`<link rel="canonical" href="${origin}/astrology/services/rahu-kaal" />`);

    const sitemap = generateSitemapXml({
      isProduction: true,
      configuredUrl: origin,
    });
    expect(sitemap).toContain(`<loc>${origin}/astrology/services/rahu-kaal</loc>`);
  });

  it('11. Mandatory 8-city comparison on the same date proves each city uses its actual coordinates, sunrise/sunset, Rahu Kaal interval & isolated cache key', async () => {
    const testDate = '2026-06-15'; // Monday -> Segment 2 of 8
    const expectedCities = [
      { name: 'Delhi', lat: 28.6139, lng: 77.209 },
      { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
      { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
      { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
      { name: 'Jaipur', lat: 26.9124, lng: 75.7873 },
      { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
      { name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
      { name: 'Guwahati', lat: 26.1445, lng: 91.7362 },
    ];

    await withRahuKaalApiServer(async (baseUrl) => {
      const results = new Map<string, any>();
      const cacheKeys = new Set<string>();

      for (const spec of expectedCities) {
        const res = await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=${encodeURIComponent(spec.name)}`);
        expect(res.status, `Expected HTTP 200 for ${spec.name}`).toBe(200);
        const body = (await res.json()) as { rahuKaal: any; cached: boolean };
        expect(body.cached).toBe(false);

        const rk = body.rahuKaal;
        expect(rk.location.city).toBe(spec.name);
        expect(rk.location.lat).toBeCloseTo(spec.lat, 3);
        expect(rk.location.lng).toBeCloseTo(spec.lng, 3);
        expect(rk.location.timezoneId).toBe('Asia/Kolkata');
        expect(rk.dateInfo.civilWeekday).toBe('Monday');
        expect(rk.rahuKaal.slotNumber).toBe(2);

        // Independent mathematical verification of 2nd of 8 daytime segments from Sunrise to Sunset
        const srMs = Date.parse(rk.sunMoonTimings.sunriseUtc);
        const ssMs = Date.parse(rk.sunMoonTimings.sunsetUtc);
        expect(ssMs).toBeGreaterThan(srMs);
        const segMs = (ssMs - srMs) / 8;
        expect(Math.abs(rk.rahuKaal.startMs - Math.round(srMs + segMs))).toBeLessThanOrEqual(1000);
        expect(Math.abs(rk.rahuKaal.endMs - Math.round(srMs + 2 * segMs))).toBeLessThanOrEqual(1000);

        const key = buildRahuKaalCacheKey({
          date: testDate,
          lat: rk.location.lat,
          lng: rk.location.lng,
          timezoneId: rk.location.timezoneId,
        });
        cacheKeys.add(key);
        results.set(spec.name, rk);
      }

      // All 8 cities must produce 8 unique cache keys and distinct astronomical sunrises/timings
      expect(cacheKeys.size).toBe(8);
      const uniqueStarts = new Set(Array.from(results.values()).map((r) => r.rahuKaal.startUtc));
      expect(uniqueStarts.size).toBe(8);

      // Easternmost Guwahati must have significantly earlier sunrise & Rahu Kaal than westernmost Mumbai
      expect(results.get('Guwahati').rahuKaal.startMs).toBeLessThan(
        results.get('Mumbai').rahuKaal.startMs - 75 * 60_000
      );
      expect(results.get('Kolkata').rahuKaal.startMs).toBeLessThan(
        results.get('Jaipur').rahuKaal.startMs - 30 * 60_000
      );
    });
  });

  it('12. Switching A -> B -> A via GET /api/rahu-kaal never cross-contaminates cached city results', async () => {
    const testDate = '2026-06-15';
    await withRahuKaalApiServer(async (baseUrl) => {
      const a1 = await (await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Delhi`)).json();
      const b1 = await (await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Mumbai`)).json();
      const a2 = await (await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Delhi`)).json();
      const b2 = await (await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Mumbai`)).json();

      expect(a1.cached).toBe(false);
      expect(b1.cached).toBe(false);
      expect(a2.cached).toBe(true);
      expect(b2.cached).toBe(true);

      // Delhi and Mumbai must remain completely distinct
      expect(a1.rahuKaal.rahuKaal.startUtc).not.toBe(b1.rahuKaal.rahuKaal.startUtc);
      expect(a1.rahuKaal.location.lat).not.toBe(b1.rahuKaal.location.lat);

      // Returning to A must match original A identically (no contamination from B)
      expect(a2.rahuKaal.location.city).toBe('Delhi');
      expect(a2.rahuKaal.location.lat).toBe(a1.rahuKaal.location.lat);
      expect(a2.rahuKaal.location.lng).toBe(a1.rahuKaal.location.lng);
      expect(a2.rahuKaal.rahuKaal.startUtc).toBe(a1.rahuKaal.rahuKaal.startUtc);
      expect(a2.rahuKaal.rahuKaal.endUtc).toBe(a1.rahuKaal.rahuKaal.endUtc);

      // Returning to B must match original B identically
      expect(b2.rahuKaal.location.city).toBe('Mumbai');
      expect(b2.rahuKaal.rahuKaal.startUtc).toBe(b1.rahuKaal.rahuKaal.startUtc);
    });
  });

  it('13. Distinguishes same-name cities across states, rejects mismatched city+state, and discloses state-only estimates honestly', async () => {
    const testDate = '2026-06-15';
    await withRahuKaalApiServer(async (baseUrl) => {
      // Same-name cities in different Indian states: Aurangabad (Maharashtra vs Bihar)
      const aurMH = await (
        await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Aurangabad&state=Maharashtra`)
      ).json();
      const aurBR = await (
        await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Aurangabad&state=Bihar`)
      ).json();
      expect(aurMH.rahuKaal.location.state).toBe('Maharashtra');
      expect(aurBR.rahuKaal.location.state).toBe('Bihar');
      expect(aurMH.rahuKaal.location.lat).not.toBe(aurBR.rahuKaal.location.lat);
      expect(aurMH.rahuKaal.rahuKaal.startUtc).not.toBe(aurBR.rahuKaal.rahuKaal.startUtc);

      // Ambiguous Aurangabad without state -> rejected with clear disambiguation prompt (HTTP 400)
      const aurAmbiguous = await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Aurangabad`);
      expect(aurAmbiguous.status).toBe(400);

      // Same-name city across countries & timezones: Hyderabad (Telangana, India vs Sindh, Pakistan)
      const hydIN = await (
        await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Hyderabad&state=Telangana`)
      ).json();
      const hydPK = await (
        await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Hyderabad&state=Sindh`)
      ).json();
      expect(hydIN.rahuKaal.location.timezoneId).toBe('Asia/Kolkata');
      expect(hydPK.rahuKaal.location.timezoneId).toBe('Asia/Karachi');
      expect(hydIN.rahuKaal.location.lat).not.toBe(hydPK.rahuKaal.location.lat);
      expect(hydIN.rahuKaal.rahuKaal.startUtc).not.toBe(hydPK.rahuKaal.rahuKaal.startUtc);

      // Mismatched city + state (Mumbai in Rajasthan) -> rejected with HTTP 400 (never silently uses Maharashtra)
      const mismatch = await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&city=Mumbai&state=Rajasthan`);
      expect(mismatch.status).toBe(400);

      // State-only query -> explicit representative city with isStateEstimate=true & disclosure note
      const stateOnlyRes = await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&state=Rajasthan`);
      expect(stateOnlyRes.status).toBe(200);
      const stateOnly = (await stateOnlyRes.json()) as { rahuKaal: any };
      expect(stateOnly.rahuKaal.location.city).toBe('Jaipur');
      expect(stateOnly.rahuKaal.location.state).toBe('Rajasthan');
      expect(stateOnly.rahuKaal.location.isStateEstimate).toBe(true);
      expect(stateOnly.rahuKaal.location.locationPrecisionNote).toContain('State-level estimate');

      // Unknown state -> HTTP 400
      const badState = await fetch(`${baseUrl}/api/rahu-kaal?date=${testDate}&state=AtlantisState`);
      expect(badState.status).toBe(400);
    });
  });

  it('14. Handles date changes and DST timezone shifts accurately across London winter vs summer', () => {
    const londonWinter = calculateRahuKaal({
      date: '2026-01-15', // Thursday, GMT (UTC+00:00)
      city: 'London',
      state: 'England',
      country: 'United Kingdom',
      lat: 51.5074,
      lng: -0.1278,
      timezoneId: 'Europe/London',
    });
    const londonSummer = calculateRahuKaal({
      date: '2026-07-16', // Thursday, BST (UTC+01:00)
      city: 'London',
      state: 'England',
      country: 'United Kingdom',
      lat: 51.5074,
      lng: -0.1278,
      timezoneId: 'Europe/London',
    });

    expect(londonWinter.location.utcOffsetFormatted).toBe('UTC+00:00');
    expect(londonSummer.location.utcOffsetFormatted).toBe('UTC+01:00');
    // Same weekday (Thursday = 6th slot), vastly longer summer daylight (~16h vs ~8h)
    expect(londonWinter.rahuKaal.slotNumber).toBe(6);
    expect(londonSummer.rahuKaal.slotNumber).toBe(6);
    expect(londonSummer.rahuKaal.durationMinutes!).toBeGreaterThan(londonWinter.rahuKaal.durationMinutes! + 50);
  });
});
