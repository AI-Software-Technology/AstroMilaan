import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import express from 'express';
import http from 'http';
import {
  calculateTodayTithi,
  computeTithiSnapshotAtInstant,
  evaluateLiveTithiState,
  formatFullTithiName,
  getLunarElongationAtMs,
} from '../utils/panchang/tithiEngine';
import { tithiRouter } from '../../server/routes/tithiRoutes';
import { createRateLimiter } from '../../server/routes/kundliRoutes';
import {
  buildTithiCacheKey,
  clearPanchangMemoryCache,
} from '../../server/utils/panchangCache';
import { resolvePageSeo } from '../config/seoRegistry';
import { generateSitemapXml, injectSiteSeoHtml } from '../../server/utils/siteSeo';
import { EXISTING_RELATED_TITHI_LINKS, THIRTY_TITHIS_TABLE, TODAY_TITHI_FAQS } from '../data/todayTithiContent';
import { getAstroSubPageBySlug } from '../data/astrologyNavData';

const RAW_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Placeholder</title>
    <meta name="description" content="Placeholder" />
  </head>
  <body><div id="root"></div></body>
</html>`;

describe('ASTRO MILAAN — Today Tithi Astronomical Engine, Location/TZ, API & SEO Suite', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    const app = express();
    app.use('/api/tithi', tithiRouter);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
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

  it('1. Covers all 30 Tithis (15 Shukla + 15 Krishna) across a full synodic lunar month with exact 12° elongation mapping', () => {
    // Walk 31 days in 6-hour steps starting just after Jan 2026 New Moon
    const startMs = Date.parse('2026-01-18T12:00:00Z');
    const seenIndices = new Set<number>();
    const seenShukla = new Set<string>();
    const seenKrishna = new Set<string>();

    for (let h = 0; h <= 31 * 24; h += 6) {
      const ms = startMs + h * 3600_000;
      const { elongationDeg, tithiIndex } = getLunarElongationAtMs(ms);
      expect(elongationDeg).toBeGreaterThanOrEqual(0);
      expect(elongationDeg).toBeLessThan(360);
      expect(tithiIndex).toBe(Math.floor(elongationDeg / 12) % 30);

      const meta = formatFullTithiName(tithiIndex);
      seenIndices.add(tithiIndex);
      if (tithiIndex < 15) {
        expect(meta.paksha).toBe('Shukla Paksha');
        expect(elongationDeg).toBeLessThan(180);
        seenShukla.add(meta.fullName);
      } else {
        expect(meta.paksha).toBe('Krishna Paksha');
        expect(elongationDeg).toBeGreaterThanOrEqual(180);
        seenKrishna.add(meta.fullName);
      }
    }

    expect(seenIndices.size).toBe(30);
    expect(seenShukla.size).toBe(15);
    expect(seenKrishna.size).toBe(15);
    expect(seenShukla.has('Shukla Pratipada')).toBe(true);
    expect(seenShukla.has('Shukla Purnima')).toBe(true);
    expect(seenKrishna.has('Krishna Pratipada')).toBe(true);
    expect(seenKrishna.has('Krishna Amavasya')).toBe(true);
    expect(THIRTY_TITHIS_TABLE).toHaveLength(15);
  });

  it('2. Maintains sub-second boundary continuity across Purnima (180°) and Amavasya (0°/360° angular seam)', () => {
    // Start inside Shukla Purnima (Feb 1, 2026) and walk forward across Purnima -> Krishna Pratipada
    const purnimaProbe = Date.parse('2026-02-01T18:00:00Z');
    const purnimaSnap = computeTithiSnapshotAtInstant(purnimaProbe, 'Asia/Kolkata', '2026-02-01');
    expect(purnimaSnap.index).toBe(14);
    expect(purnimaSnap.fullName).toBe('Shukla Purnima');
    expect(purnimaSnap.nextFullName).toBe('Krishna Pratipada');

    // Verify elongation right before & right after Purnima end (180° boundary)
    const beforePurnimaEnd = getLunarElongationAtMs(purnimaSnap.endMs - 5_000);
    const afterPurnimaEnd = getLunarElongationAtMs(purnimaSnap.endMs + 5_000);
    expect(beforePurnimaEnd.tithiIndex).toBe(14);
    expect(beforePurnimaEnd.elongationDeg).toBeLessThan(180);
    expect(afterPurnimaEnd.tithiIndex).toBe(15);
    expect(afterPurnimaEnd.elongationDeg).toBeGreaterThanOrEqual(180);

    const nextAfterPurnima = computeTithiSnapshotAtInstant(purnimaSnap.endMs + 5_000, 'Asia/Kolkata', '2026-02-02');
    expect(Math.abs(nextAfterPurnima.startMs - purnimaSnap.endMs)).toBeLessThanOrEqual(2_000);

    // Now verify the 0° / 360° seam across Amavasya (index 29) -> Shukla Pratipada (index 0)
    const amavasyaProbe = Date.parse('2026-02-17T06:00:00Z');
    const amavasyaSnap = computeTithiSnapshotAtInstant(amavasyaProbe, 'Asia/Kolkata', '2026-02-17');
    expect(amavasyaSnap.index).toBe(29);
    expect(amavasyaSnap.fullName).toBe('Krishna Amavasya');
    expect(amavasyaSnap.nextFullName).toBe('Shukla Pratipada');

    const beforeSeam = getLunarElongationAtMs(amavasyaSnap.endMs - 5_000);
    const afterSeam = getLunarElongationAtMs(amavasyaSnap.endMs + 5_000);
    expect(beforeSeam.tithiIndex).toBe(29);
    expect(beforeSeam.elongationDeg).toBeGreaterThan(359.5);
    expect(afterSeam.tithiIndex).toBe(0);
    expect(afterSeam.elongationDeg).toBeLessThan(0.5);

    const pratipadaSnap = computeTithiSnapshotAtInstant(amavasyaSnap.endMs + 5_000, 'Asia/Kolkata', '2026-02-17');
    expect(pratipadaSnap.index).toBe(0);
    expect(pratipadaSnap.fullName).toBe('Shukla Pratipada');
    expect(Math.abs(pratipadaSnap.startMs - amavasyaSnap.endMs)).toBeLessThanOrEqual(2_000);
    // Physical Tithi duration must be between 18h and 28h
    expect(pratipadaSnap.durationMs).toBeGreaterThan(18 * 3600_000);
    expect(pratipadaSnap.durationMs).toBeLessThan(28 * 3600_000);
  });

  it('3. Distinguishes Current Moment Tithi, Sunrise (Udaya) Tithi, and Selected Calendar Date cleanly across pre/post-sunrise and midnight transitions', () => {
    // Find a date in Feb 2026 where Delhi's Udaya (Sunrise) Tithi ends during daytime on the SAME civil day
    let daytimeTransitionDate = '';
    let baseDay: ReturnType<typeof calculateTodayTithi> | null = null;
    for (let day = 1; day <= 15; day++) {
      const candidate = `2026-02-${String(day).padStart(2, '0')}`;
      const probe = calculateTodayTithi({
        date: candidate,
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        lat: 28.6139,
        lng: 77.209,
        timezoneId: 'Asia/Kolkata',
        referenceUtcMs: Date.parse(`${candidate}T04:00:00Z`), // 09:30 AM IST
      });
      const srMs = Date.parse(probe.sunMoonTimings.sunriseUtc!);
      const udaya = probe.sunriseTithi!;
      // Look for Udaya Tithi ending between 2 hours after sunrise and 22:00 IST on the same day
      const localEndDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(
        new Date(udaya.endMs)
      );
      if (localEndDay === candidate && udaya.endMs > srMs + 2 * 3600_000) {
        daytimeTransitionDate = candidate;
        baseDay = probe;
        break;
      }
    }

    expect(daytimeTransitionDate).toBeTruthy();
    expect(baseDay).not.toBeNull();
    const udaya = baseDay!.sunriseTithi!;

    // 10 minutes BEFORE the daytime transition: Current Moment == Sunrise Tithi
    const justBeforeEnd = calculateTodayTithi({
      date: daytimeTransitionDate,
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: udaya.endMs - 600_000,
    });
    expect(justBeforeEnd.primaryTithi.index).toBe(udaya.index);
    expect(justBeforeEnd.differsFromSunriseTithi).toBe(false);
    expect(justBeforeEnd.liveStatus.status).toBe('Currently Running');
    expect(justBeforeEnd.dayTithiTimeline.length).toBeGreaterThanOrEqual(2);
    expect(justBeforeEnd.dayTithiTimeline.some((e) => e.isUdayaTithi)).toBe(true);

    // 5 minutes AFTER the daytime transition (same civil day): Current Moment != Sunrise (Udaya) Tithi!
    const postTransition = calculateTodayTithi({
      date: daytimeTransitionDate,
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: udaya.endMs + 300_000,
    });
    expect(postTransition.dateInfo.isTodayInLocation).toBe(true);
    expect(postTransition.liveStatus.status).toBe('Currently Running');
    expect(postTransition.currentMomentTithi?.index).toBe((udaya.index + 1) % 30);
    expect(postTransition.sunriseTithi?.index).toBe(udaya.index);
    expect(postTransition.differsFromSunriseTithi).toBe(true);

    // Verify midnight-crossing span flagging on a day whose Tithi starts before midnight or continues past midnight
    expect(
      baseDay!.dayTithiTimeline.some((e) => e.spansAcrossMidnightStart || e.spansAcrossMidnightEnd)
    ).toBe(true);

    // Historical date (selected date != today) must NEVER report Currently Running
    const historical = calculateTodayTithi({
      date: '2025-08-15',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-12-10T06:00:00Z'),
    });
    expect(historical.dateInfo.isPastDate).toBe(true);
    expect(historical.dateInfo.isTodayInLocation).toBe(false);
    expect(historical.liveStatus.status).toBe('Completed');
    expect(historical.liveStatus.isCurrentlyRunning).toBe(false);
    expect(historical.currentMomentTithi).toBeNull();
    expect(historical.primaryTithiBasis).toBe('selected_date_sunrise');
    expect(historical.primaryTithi.index).toBe(historical.sunriseTithi?.index);

    // Future date must report Upcoming and NEVER Currently Running
    const future = calculateTodayTithi({
      date: '2027-08-15',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-12-10T06:00:00Z'),
    });
    expect(future.dateInfo.isFutureDate).toBe(true);
    expect(future.liveStatus.status).toBe('Upcoming');
    expect(future.liveStatus.isCurrentlyRunning).toBe(false);
    expect(future.currentMomentTithi).toBeNull();

    // Live state evaluator ticks countdown accurately without re-running ephemeris
    const exactEndMs = justBeforeEnd.primaryTithi.endMs;
    expect(Math.abs(exactEndMs - udaya.endMs)).toBeLessThanOrEqual(1000);
    const t0 = evaluateLiveTithiState(justBeforeEnd, exactEndMs - 600_000);
    const t5 = evaluateLiveTithiState(justBeforeEnd, exactEndMs - 595_000);
    expect(t0.liveStatus.remainingMs).toBe(600_000);
    expect(t5.liveStatus.remainingMs).toBe(595_000);
    expect(t0.liveStatus.remainingFormatted).not.toBe(t5.liveStatus.remainingFormatted);
  });

  it('4. Handles polar no-sunrise / no-sunset conditions honestly without fabricating timings', () => {
    const polar = calculateTodayTithi({
      date: '2026-12-21',
      city: 'Longyearbyen',
      state: 'Svalbard',
      country: 'Norway',
      lat: 78.2232,
      lng: 15.6267,
      timezoneId: 'Arctic/Longyearbyen',
      referenceUtcMs: Date.parse('2026-12-10T12:00:00Z'),
    });
    expect(polar.sunMoonTimings.sunriseUtc).toBeNull();
    expect(polar.sunMoonTimings.sunriseFormatted).toBe('No Sunrise');
    expect(polar.sunriseTithi).toBeNull();
    expect(polar.primaryTithiBasis).toBe('selected_date_polar_fallback');
    expect(polar.sunriseTithiUnavailableReason).toBeTruthy();
  });

  it('5. Resolves all 10 required Indian cities with distinct coordinates, sunrises, and isolated cache keys', async () => {
    const cities = [
      'Delhi',
      'Mumbai',
      'Kolkata',
      'Chennai',
      'Jaipur',
      'Bengaluru',
      'Guwahati',
      'Ludhiana',
      'Jalandhar',
      'Patiala',
    ];
    const testDate = '2026-06-15';
    const seenKeys = new Set<string>();
    const seenSunrises = new Map<string, string>();

    for (const name of cities) {
      const res = await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=${encodeURIComponent(name)}`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { tithi: ReturnType<typeof calculateTodayTithi>; cached: boolean };
      expect(body.tithi.location.city.toLowerCase()).toBe(name.toLowerCase());
      expect(body.tithi.location.timezoneId).toBe('Asia/Kolkata');

      const key = buildTithiCacheKey({
        date: testDate,
        lat: body.tithi.location.lat,
        lng: body.tithi.location.lng,
        timezoneId: body.tithi.location.timezoneId,
      });
      expect(seenKeys.has(key)).toBe(false);
      seenKeys.add(key);
      seenSunrises.set(name, body.tithi.sunMoonTimings.sunriseFormatted);
    }

    // Guwahati (far east) sunrise must differ markedly from Mumbai (west)
    expect(seenSunrises.get('Guwahati')).not.toBe(seenSunrises.get('Mumbai'));
    expect(seenSunrises.get('Kolkata')).not.toBe(seenSunrises.get('Delhi'));
  });

  it('6. Supports same-name city disambiguation, state-only estimate disclosure, metadata isolation, and A->B->A switching', async () => {
    const testDate = '2026-05-10';

    // Same-name disambiguation: Aurangabad (Maharashtra vs Bihar)
    const aurMh = await (
      await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Aurangabad&state=Maharashtra`)
    ).json();
    const aurBr = await (
      await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Aurangabad&state=Bihar`)
    ).json();
    expect(aurMh.tithi.location.state).toBe('Maharashtra');
    expect(aurBr.tithi.location.state).toBe('Bihar');
    expect(aurMh.tithi.location.lat).not.toBe(aurBr.tithi.location.lat);

    // Ambiguous Aurangabad without state -> 400
    const aurAmb = await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Aurangabad`);
    expect(aurAmb.status).toBe(400);

    // Mismatched city + state -> 400 (never silently returns Delhi)
    const mismatch = await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Mumbai&state=Rajasthan`);
    expect(mismatch.status).toBe(400);

    // State-only estimate -> explicit flag, and subsequent exact-city Jaipur cache hit MUST NOT leak isStateEstimate
    const stateOnly = await (await fetch(`${baseUrl}/api/tithi?date=${testDate}&state=Rajasthan`)).json();
    expect(stateOnly.tithi.location.isStateEstimate).toBe(true);
    expect(stateOnly.tithi.location.locationPrecisionNote).toContain('Rajasthan');

    const exactJaipur = await (await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Jaipur`)).json();
    expect(exactJaipur.cached).toBe(true);
    expect(exactJaipur.tithi.location.city).toBe('Jaipur');
    expect(exactJaipur.tithi.location.isStateEstimate).toBeUndefined();
    expect(exactJaipur.tithi.location.locationPrecisionNote).toBeUndefined();

    // A -> B -> A switching never cross-contaminates cached city results
    const a1 = await (await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Delhi`)).json();
    const b1 = await (await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Mumbai`)).json();
    const a2 = await (await fetch(`${baseUrl}/api/tithi?date=${testDate}&city=Delhi`)).json();
    expect(a1.tithi.location.city).toBe('Delhi');
    expect(b1.tithi.location.city).toBe('Mumbai');
    expect(a2.tithi.location.city).toBe('Delhi');
    expect(a2.cached).toBe(true);
    expect(a2.tithi.location.lat).toBe(a1.tithi.location.lat);
    expect(a2.tithi.sunMoonTimings.sunriseFormatted).toBe(a1.tithi.sunMoonTimings.sunriseFormatted);
  });

  it('7. Handles international timezones & DST transitions accurately (New York EST vs EDT, London GMT vs BST)', async () => {
    const nyWinter = await (
      await fetch(`${baseUrl}/api/tithi?date=2026-01-15&latitude=40.7128&longitude=-74.006&timezone=America/New_York&city=New%20York`)
    ).json();
    const nySummer = await (
      await fetch(`${baseUrl}/api/tithi?date=2026-07-15&latitude=40.7128&longitude=-74.006&timezone=America/New_York&city=New%20York`)
    ).json();
    expect(nyWinter.tithi.location.utcOffsetFormatted).toBe('UTC-05:00');
    expect(nySummer.tithi.location.utcOffsetFormatted).toBe('UTC-04:00');

    const lonWinter = await (
      await fetch(`${baseUrl}/api/tithi?date=2026-01-15&latitude=51.5072&longitude=-0.1276&timezone=Europe/London&city=London`)
    ).json();
    const lonSummer = await (
      await fetch(`${baseUrl}/api/tithi?date=2026-07-15&latitude=51.5072&longitude=-0.1276&timezone=Europe/London&city=London`)
    ).json();
    expect(lonWinter.tithi.location.utcOffsetFormatted).toBe('UTC+00:00');
    expect(lonSummer.tithi.location.utcOffsetFormatted).toBe('UTC+01:00');
  });

  it('8. Strictly validates GET /api/tithi inputs, rejects unknown cities & malformed/NoSQL params, and verifies cache hit/miss', async () => {
    // Valid default request
    const defRes = await fetch(`${baseUrl}/api/tithi`);
    expect(defRes.status).toBe(200);
    const defBody = await defRes.json();
    expect(defBody.tithi.location.city).toBe('Delhi');

    // Cache miss then cache hit
    const r1 = await (await fetch(`${baseUrl}/api/tithi?city=Kolkata&date=2026-03-14`)).json();
    expect(r1.cached).toBe(false);
    const r2 = await (await fetch(`${baseUrl}/api/tithi?city=Kolkata&date=2026-03-14`)).json();
    expect(r2.cached).toBe(true);

    // Unknown city -> 400 (no silent Delhi fallback)
    expect((await fetch(`${baseUrl}/api/tithi?city=AtlantisNowhere&date=2026-06-15`)).status).toBe(400);
    // Invalid dates
    expect((await fetch(`${baseUrl}/api/tithi?date=2026-02-30`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/tithi?date=`)).status).toBe(400);
    // Partial / out-of-range / non-numeric coordinates
    expect((await fetch(`${baseUrl}/api/tithi?latitude=28.6`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/tithi?latitude=999&longitude=77.2`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/tithi?latitude=28.6abc&longitude=77.2`)).status).toBe(400);
    // Invalid timezone
    expect((await fetch(`${baseUrl}/api/tithi?latitude=28.6&longitude=77.2&timezone=Mars/Olympus`)).status).toBe(400);
    // Array injection & NoSQL operators
    expect((await fetch(`${baseUrl}/api/tithi?city=Delhi&city=Mumbai`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/tithi?city=$ne`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/tithi?city=%7B%22$gt%22:%22%22%7D`)).status).toBe(400);
  });

  it('9. Registers /astrology/services/today-tithi in SEO Registry, SSR injector, sitemap.xml, and verifies zero broken related links', () => {
    const origin = 'https://astromilaan.com';
    const seo = resolvePageSeo('/astrology/services/today-tithi', origin);
    expect(seo.indexable).toBe(true);
    expect(seo.canonicalUrl).toBe(`${origin}/astrology/services/today-tithi`);
    expect(seo.title).toBe('Today Tithi – Hindu Tithi, Paksha and Timings | ASTRO MILAAN');
    expect(seo.description).toContain('Hindu Tithi');
    expect(seo.ogImageUrl).toBe(`${origin}/images/today_tithi_hero_banner.jpg`);

    const graph = (seo.jsonLd as { '@graph'?: Array<{ '@type': string }> })?.['@graph'] || [];
    const types = graph.map((node) => node['@type']);
    expect(types).toContain('BreadcrumbList');
    expect(types).toContain('WebApplication');
    expect(types).toContain('FAQPage');
    expect(TODAY_TITHI_FAQS.length).toBeGreaterThanOrEqual(10);

    const { html } = injectSiteSeoHtml(RAW_HTML, '/astrology/services/today-tithi', {
      isProduction: true,
    });
    expect(html).toContain(`<link rel="canonical" href="${origin}/astrology/services/today-tithi" />`);
    expect(html).toContain('Today Tithi – Hindu Tithi, Paksha and Timings | ASTRO MILAAN');

    const sitemap = generateSitemapXml({ isProduction: true });
    expect(sitemap).toContain(`<loc>${origin}/astrology/services/today-tithi</loc>`);

    // Verify EVERY related Tithi link resolves to an actual existing subpage (zero broken links)
    for (const link of EXISTING_RELATED_TITHI_LINKS) {
      expect(link.slug).toBeTruthy();
      expect(getAstroSubPageBySlug(link.slug!)).toBeDefined();
    }
  });

  it('10. Enforces rate limiting cleanly with HTTP 429 when request burst exceeds threshold', async () => {
    const rlApp = express();
    rlApp.get('/api/tithi-rl-test', createRateLimiter('tithi_unit_burst_test', 3, 60_000), (_req, res) => {
      res.json({ ok: true });
    });
    const rlServer = await new Promise<http.Server>((resolve) => {
      const s = rlApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    try {
      const addr = rlServer.address();
      const url = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}/api/tithi-rl-test`;
      expect((await fetch(url)).status).toBe(200);
      expect((await fetch(url)).status).toBe(200);
      expect((await fetch(url)).status).toBe(200);
      expect((await fetch(url)).status).toBe(429);
    } finally {
      await new Promise<void>((resolve) => rlServer.close(() => resolve()));
    }
  });
});
