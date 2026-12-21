import { describe, it, expect, beforeEach } from 'vitest';
import express from 'express';
import http from 'node:http';
import {
  CHOGHADIYA_METADATA,
  ChoghadiyaName,
  calculateChoghadiya,
  evaluateLiveChoghadiyaState,
  getDayChoghadiyaSequence,
  getNightChoghadiyaSequence,
} from '../utils/panchang/choghadiyaEngine';
import { calculateTodayPanchang } from '../utils/panchang/panchangEngine';
import { choghadiyaRouter } from '../../server/routes/choghadiyaRoutes';
import { clearPanchangMemoryCache } from '../../server/utils/panchangCache';
import { resolvePageSeo } from '../config/seoRegistry';
import { generateSitemapXml, injectSiteSeoHtml } from '../../server/utils/siteSeo';

const RAW_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Default</title>
    <meta name="description" content="Default" />
  </head>
  <body><div id="root"></div></body>
</html>`;

async function withChoghadiyaApiServer(fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const app = express();
  app.use('/api/choghadiya', choghadiyaRouter);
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

describe('ASTRO MILAAN — Choghadiya Astronomical Calculation & API Suite', () => {
  beforeEach(() => {
    clearPanchangMemoryCache();
  });

  it('1. Produces exact canonical Daytime Choghadiya sequences for all 7 weekdays (Sunday–Saturday)', () => {
    const expectedDayByWeekday: Record<number, ChoghadiyaName[]> = {
      0: ['Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg'], // Sunday
      1: ['Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Chal', 'Labh', 'Amrit'], // Monday
      2: ['Rog', 'Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'], // Tuesday
      3: ['Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Chal', 'Labh'], // Wednesday
      4: ['Shubh', 'Rog', 'Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh'], // Thursday
      5: ['Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Chal'], // Friday
      6: ['Kaal', 'Shubh', 'Rog', 'Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal'], // Saturday
    };

    for (let wd = 0; wd < 7; wd++) {
      expect(getDayChoghadiyaSequence(wd)).toEqual(expectedDayByWeekday[wd]);
    }
  });

  it('2. Produces exact canonical Nighttime Choghadiya sequences for all 7 weekdays (distinct from daytime)', () => {
    const expectedNightByWeekday: Record<number, ChoghadiyaName[]> = {
      0: ['Shubh', 'Amrit', 'Chal', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh'], // Sunday Night
      1: ['Chal', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit', 'Chal'], // Monday Night
      2: ['Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit', 'Chal', 'Rog', 'Kaal'], // Tuesday Night
      3: ['Udveg', 'Shubh', 'Amrit', 'Chal', 'Rog', 'Kaal', 'Labh', 'Udveg'], // Wednesday Night
      4: ['Amrit', 'Chal', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit'], // Thursday Night
      5: ['Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit', 'Chal', 'Rog'], // Friday Night
      6: ['Labh', 'Udveg', 'Shubh', 'Amrit', 'Chal', 'Rog', 'Kaal', 'Labh'], // Saturday Night
    };

    for (let wd = 0; wd < 7; wd++) {
      const nightSeq = getNightChoghadiyaSequence(wd);
      const daySeq = getDayChoghadiyaSequence(wd);
      expect(nightSeq).toEqual(expectedNightByWeekday[wd]);
      expect(nightSeq).not.toEqual(daySeq);
    }
  });

  it('3. Enforces canonical classification mapping across all 7 Choghadiya names', () => {
    expect(CHOGHADIYA_METADATA.Amrit.classification).toBe('Good');
    expect(CHOGHADIYA_METADATA.Shubh.classification).toBe('Good');
    expect(CHOGHADIYA_METADATA.Labh.classification).toBe('Good');
    expect(CHOGHADIYA_METADATA.Chal.classification).toBe('Neutral');
    expect(CHOGHADIYA_METADATA.Udveg.classification).toBe('Bad');
    expect(CHOGHADIYA_METADATA.Kaal.classification).toBe('Evil');
    expect(CHOGHADIYA_METADATA.Rog.classification).toBe('Evil');
  });

  it('4. Computes exact contiguous, equal-duration 8 Day and 8 Night slots matching Panchang sunrise/sunset with zero drift', () => {
    // 2026-06-21 is a Sunday (Summer Solstice) in Delhi — unequal day (>13.5h) and night (<10.5h)
    const date = '2026-06-21';
    const report = calculateChoghadiya({
      date,
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    const panchang = calculateTodayPanchang({
      date,
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });

    // Exact sunrise/sunset agreement with Today Panchang engine
    expect(report.sunMoonTimings.sunriseUtc).toBe(panchang.sunMoonTimings.sunriseUtc);
    expect(report.sunMoonTimings.sunsetUtc).toBe(panchang.sunMoonTimings.sunsetUtc);

    expect(report.dateInfo.civilWeekday).toBe('Sunday');
    expect(report.dayChoghadiya).toHaveLength(8);
    expect(report.nightChoghadiya).toHaveLength(8);

    // Day slot 1 starts at exact sunrise, slot 8 ends at exact sunset
    expect(report.dayChoghadiya[0].startUtc).toBe(report.sunMoonTimings.sunriseUtc);
    expect(report.dayChoghadiya[7].endUtc).toBe(report.sunMoonTimings.sunsetUtc);

    // Night slot 1 starts at exact sunset, slot 8 ends at exact next sunrise
    expect(report.nightChoghadiya[0].startUtc).toBe(report.sunMoonTimings.sunsetUtc);
    expect(report.nightChoghadiya[7].endUtc).toBe(report.sunMoonTimings.nextSunriseUtc);

    // Contiguity, positivity, and equal duration (within 1ms rounding) inside each span
    for (let i = 0; i < 8; i++) {
      const d = report.dayChoghadiya[i];
      const n = report.nightChoghadiya[i];
      expect(d.endMs).toBeGreaterThan(d.startMs);
      expect(n.endMs).toBeGreaterThan(n.startMs);
      expect(Math.abs(d.durationMs - report.dayChoghadiya[0].durationMs)).toBeLessThanOrEqual(1);
      expect(Math.abs(n.durationMs - report.nightChoghadiya[0].durationMs)).toBeLessThanOrEqual(1);
      if (i > 0) {
        expect(d.startMs).toBe(report.dayChoghadiya[i - 1].endMs);
        expect(n.startMs).toBe(report.nightChoghadiya[i - 1].endMs);
      }
    }

    // Unequal day & night durations on summer solstice (definitely NOT 90 minutes each!)
    const daySlotMin = report.dayChoghadiya[0].durationMs / 60_000;
    const nightSlotMin = report.nightChoghadiya[0].durationMs / 60_000;
    expect(daySlotMin).toBeGreaterThan(100); // ~105 min on Delhi summer solstice
    expect(nightSlotMin).toBeLessThan(80); // ~75 min on Delhi summer solstice
    expect(daySlotMin).toBeGreaterThan(nightSlotMin + 20);
  });

  it('5. Handles midnight-crossing Night Choghadiya accurately without truncating post-midnight times', () => {
    const report = calculateChoghadiya({
      date: '2026-12-21',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      lat: 19.076,
      lng: 72.8777,
      timezoneId: 'Asia/Kolkata',
    });

    expect(report.nightChoghadiya).toHaveLength(8);
    const crossingSlot = report.nightChoghadiya.find((p) => p.crossesMidnight);
    expect(crossingSlot).toBeDefined();
    expect(crossingSlot!.endMs).toBeGreaterThan(crossingSlot!.startMs);
    expect(crossingSlot!.endsNextDay).toBe(true);
    expect(crossingSlot!.endTimeFormatted).toContain('Dec 22');

    // Final night slot ends after midnight on Dec 22
    const lastNight = report.nightChoghadiya[7];
    expect(lastNight.startsNextDay).toBe(true);
    expect(lastNight.endsNextDay).toBe(true);
    expect(lastNight.startTimeFormatted).toContain('Dec 22');
    expect(lastNight.endTimeFormatted).toContain('Dec 22');
  });

  it('6. Resolves live active period, boundary transitions, pre-sunrise hours, and historical/future date guardrails', () => {
    const date = '2026-04-15'; // Wednesday
    const base = calculateChoghadiya({
      date,
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      referenceUtcMs: Date.parse('2026-04-15T06:00:00Z'), // 11:30 AM IST (midday on 2026-04-15)
    });

    // Mid-day on Today -> exactly one Day slot active
    const slot3 = base.dayChoghadiya[2];
    const duringSlot3 = evaluateLiveChoghadiyaState(base, slot3.startMs + 60_000);
    expect(duringSlot3.currentChoghadiya.isLive).toBe(true);
    expect(duringSlot3.currentChoghadiya.status).toBe('Currently Running');
    expect(duringSlot3.currentChoghadiya.period?.index).toBe(3);
    expect(duringSlot3.dayChoghadiya.filter((p) => p.isActive)).toHaveLength(1);
    expect(duringSlot3.dayChoghadiya[0].status).toBe('Completed');
    expect(duringSlot3.dayChoghadiya[1].status).toBe('Completed');
    expect(duringSlot3.dayChoghadiya[2].status).toBe('Currently Running');
    expect(duringSlot3.dayChoghadiya[3].status).toBe('Upcoming');
    expect(duringSlot3.nightChoghadiya.every((p) => p.status === 'Upcoming')).toBe(true);

    // 1 second AFTER slot 3 ends -> automatically advances to slot 4 without recalculating astronomical spans
    const afterTransition = evaluateLiveChoghadiyaState(base, slot3.endMs + 1000);
    expect(afterTransition.currentChoghadiya.period?.index).toBe(4);
    expect(afterTransition.dayChoghadiya[2].status).toBe('Completed');
    expect(afterTransition.dayChoghadiya[3].status).toBe('Currently Running');

    // Pre-sunrise early morning (02:00 AM IST on 2026-04-15 = 2026-04-14T20:30:00Z)
    const preSunrise = evaluateLiveChoghadiyaState(base, Date.parse('2026-04-14T20:30:00Z'));
    expect(preSunrise.dateInfo.isTodayInLocation).toBe(true);
    expect(preSunrise.currentChoghadiya.isLive).toBe(true);
    expect(preSunrise.currentChoghadiya.span).toBe('pre-sunrise-night');
    expect(preSunrise.dayChoghadiya.every((p) => p.status === 'Upcoming')).toBe(true);
    expect(preSunrise.nightChoghadiya.every((p) => p.status === 'Upcoming')).toBe(true);

    // Historical date: evaluate 2026-04-15 report when clock is on 2026-04-20 -> NEVER marked Currently Running
    const historical = evaluateLiveChoghadiyaState(base, Date.parse('2026-04-20T06:00:00Z'));
    expect(historical.dateInfo.isTodayInLocation).toBe(false);
    expect(historical.dateInfo.isPastDate).toBe(true);
    expect(historical.currentChoghadiya.isLive).toBe(false);
    expect(historical.currentChoghadiya.period).toBeNull();
    expect(historical.dayChoghadiya.every((p) => p.status === 'Completed' && !p.isActive)).toBe(true);
    expect(historical.nightChoghadiya.every((p) => p.status === 'Completed' && !p.isActive)).toBe(true);

    // Future date: evaluate 2026-04-15 report when clock is on 2026-04-10 -> NEVER marked Currently Running
    const future = evaluateLiveChoghadiyaState(base, Date.parse('2026-04-10T06:00:00Z'));
    expect(future.dateInfo.isTodayInLocation).toBe(false);
    expect(future.dateInfo.isFutureDate).toBe(true);
    expect(future.currentChoghadiya.isLive).toBe(false);
    expect(future.currentChoghadiya.period).toBeNull();
    expect(future.dayChoghadiya.every((p) => p.status === 'Upcoming' && !p.isActive)).toBe(true);
    expect(future.nightChoghadiya.every((p) => p.status === 'Upcoming' && !p.isActive)).toBe(true);
  });

  it('7. Handles Daylight Saving Time transitions and global IANA timezones accurately', () => {
    // New York DST Spring-Forward day (2026-03-08)
    const nySpring = calculateChoghadiya({
      date: '2026-03-08',
      city: 'New York',
      state: 'New York',
      country: 'United States',
      lat: 40.7128,
      lng: -74.006,
      timezoneId: 'America/New_York',
    });

    expect(nySpring.location.timezoneId).toBe('America/New_York');
    expect(nySpring.location.utcOffsetMinutes).toBe(-240); // EDT after 2 AM spring-forward
    expect(nySpring.dayChoghadiya).toHaveLength(8);
    expect(nySpring.nightChoghadiya).toHaveLength(8);
    expect(nySpring.dayChoghadiya[7].endMs).toBeGreaterThan(nySpring.dayChoghadiya[0].startMs);
    expect(nySpring.nightChoghadiya[7].endMs).toBeGreaterThan(nySpring.nightChoghadiya[0].startMs);

    // Tokyo vs Delhi on the exact same civil date produce completely different UTC sunrise timestamps
    const tokyo = calculateChoghadiya({
      date: '2026-05-10',
      city: 'Tokyo',
      lat: 35.6762,
      lng: 139.6503,
      timezoneId: 'Asia/Tokyo',
    });
    const delhi = calculateChoghadiya({
      date: '2026-05-10',
      city: 'Delhi',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
    });
    expect(tokyo.sunMoonTimings.sunriseUtc).not.toBe(delhi.sunMoonTimings.sunriseUtc);
    expect(tokyo.location.utcOffsetFormatted).toBe('UTC+09:00');
    expect(delhi.location.utcOffsetFormatted).toBe('UTC+05:30');
  });

  it('8. Handles polar day/night missing sunrise & sunset honestly and unavailable moonrise/moonset without fabrication', () => {
    // Longyearbyen, Svalbard (78.22°N) in mid-June (midnight sun — no sunrise/sunset)
    const polarDay = calculateChoghadiya({
      date: '2026-06-21',
      city: 'Longyearbyen',
      country: 'Norway',
      lat: 78.2232,
      lng: 15.6267,
      timezoneId: 'Arctic/Longyearbyen',
    });

    expect(polarDay.durations.dayAvailable).toBe(false);
    expect(polarDay.durations.nightAvailable).toBe(false);
    expect(polarDay.dayChoghadiya).toHaveLength(0);
    expect(polarDay.nightChoghadiya).toHaveLength(0);
    expect(polarDay.sunMoonTimings.sunriseFormatted).toBe('No Sunrise');
    expect(polarDay.sunMoonTimings.sunsetFormatted).toBe('No Sunset');
    expect(polarDay.sunMoonTimings.sunUnavailableReason).toBeTruthy();

    // Scan 30 days in Delhi to confirm at least one real lunar-skip date reports "No Moonrise" or "No Moonset" honestly
    let foundMoonSkip = false;
    for (let day = 1; day <= 30; day++) {
      const dateStr = `2026-06-${String(day).padStart(2, '0')}`;
      const r = calculateChoghadiya({
        date: dateStr,
        city: 'Delhi',
        lat: 28.6139,
        lng: 77.209,
        timezoneId: 'Asia/Kolkata',
      });
      if (r.sunMoonTimings.moonriseUtc === null || r.sunMoonTimings.moonsetUtc === null) {
        foundMoonSkip = true;
        if (r.sunMoonTimings.moonriseUtc === null) {
          expect(r.sunMoonTimings.moonriseFormatted).toBe('No Moonrise');
        }
        if (r.sunMoonTimings.moonsetUtc === null) {
          expect(r.sunMoonTimings.moonsetFormatted).toBe('No Moonset');
        }
        expect(r.sunMoonTimings.moonUnavailableNote).toBeTruthy();
        break;
      }
    }
    expect(foundMoonSkip).toBe(true);
  });

  it('9. API endpoint GET /api/choghadiya validates inputs strictly, caches cleanly, and rejects invalid/unknown/injection inputs', async () => {
    await withChoghadiyaApiServer(async (baseUrl) => {
      // Valid default request (no query params -> Delhi, India)
      const defRes = await fetch(`${baseUrl}/api/choghadiya`);
      expect(defRes.status).toBe(200);
      const defJson = (await defRes.json()) as { choghadiya: ReturnType<typeof calculateChoghadiya>; cached: boolean };
      expect(defJson.choghadiya.location.city).toBe('Delhi');
      expect(defJson.choghadiya.dayChoghadiya).toHaveLength(8);
      expect(defJson.choghadiya.nightChoghadiya).toHaveLength(8);

      // Cache miss then cache hit for Mumbai on fixed date
      const m1 = await fetch(`${baseUrl}/api/choghadiya?city=Mumbai&date=2026-08-15`);
      expect(m1.status).toBe(200);
      const m1Json = (await m1.json()) as { choghadiya: ReturnType<typeof calculateChoghadiya>; cached: boolean };
      expect(m1Json.cached).toBe(false);
      expect(m1Json.choghadiya.location.city).toBe('Mumbai');
      expect(m1Json.choghadiya.location.lat).toBeCloseTo(19.076, 2);

      const m2 = await fetch(`${baseUrl}/api/choghadiya?city=Mumbai&date=2026-08-15`);
      expect(m2.status).toBe(200);
      const m2Json = (await m2.json()) as { choghadiya: ReturnType<typeof calculateChoghadiya>; cached: boolean };
      expect(m2Json.cached).toBe(true);
      expect(m2Json.choghadiya.sunMoonTimings.sunriseUtc).toBe(m1Json.choghadiya.sunMoonTimings.sunriseUtc);

      // Invalid requests must ALL return HTTP 400
      const invalidQueries = [
        '?date=2026-02-30', // Non-existent calendar date
        '?date=1700-01-01', // Out of supported range
        '?date=', // Explicit empty date
        '?lat=95&lng=77.2', // Out of range latitude
        '?lat=28.6&lng=210', // Out of range longitude
        '?lat=28.6', // Half-provided coordinates
        '?lat=28.6abc&lng=77.2', // Malformed numeric string
        '?lat=%20&lng=77.2', // Whitespace numeric string
        '?city=AtlantisNowhereCity', // Unknown city (must NOT silently default to Delhi)
        '?tz=Mars/Olympus', // Invalid IANA timezone
        '?city[$ne]=Delhi', // NoSQL operator object injection
        '?date[]=2026-08-15&date[]=2026-08-16', // Array parameter injection
        '?city=$gt', // Dollar operator string
      ];

      for (const qs of invalidQueries) {
        const res = await fetch(`${baseUrl}/api/choghadiya${qs}`);
        expect(res.status, `Expected HTTP 400 for query "${qs}"`).toBe(400);
        const body = (await res.json()) as { error?: string };
        expect(body.error, `Expected error message for query "${qs}"`).toBeTruthy();
      }
    });
  });

  it('10. SEO registry & sitemap emit dedicated Choghadiya metadata, BreadcrumbList, WebApplication, and FAQPage JSON-LD', () => {
    const seo = resolvePageSeo('/astrology/services/choghadiya', 'https://astromilaan.com');
    expect(seo.indexable).toBe(true);
    expect(seo.title).toBe('Today Choghadiya – Find Auspicious Time Today | ASTRO MILAAN');
    expect(seo.canonicalUrl).toBe('https://astromilaan.com/astrology/services/choghadiya');
    expect(seo.ogImageUrl).toBe('https://astromilaan.com/images/choghadiya_hero_banner.jpg');

    const graph = (seo.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const types = graph.map((node) => node['@type']);
    expect(types).toContain('Organization');
    expect(types).toContain('WebPage');
    expect(types).toContain('WebApplication');
    expect(types).toContain('BreadcrumbList');
    expect(types).toContain('FAQPage');

    const faqNode = graph.find((n) => n['@type'] === 'FAQPage') as { mainEntity?: unknown[] } | undefined;
    expect(faqNode?.mainEntity).toHaveLength(10);

    const { html } = injectSiteSeoHtml(RAW_HTML, '/astrology/services/choghadiya', {
      isProduction: true,
      configuredUrl: 'https://astromilaan.com',
    });
    expect(html).toContain('<link rel="canonical" href="https://astromilaan.com/astrology/services/choghadiya" />');

    const sitemapXml = generateSitemapXml({
      isProduction: true,
      configuredUrl: 'https://astromilaan.com',
    });
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/astrology/services/choghadiya</loc>');
  });
});
