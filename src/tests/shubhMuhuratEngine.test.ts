import { describe, it, expect, beforeEach, afterAll, beforeAll } from 'vitest';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express from 'express';
import {
  OCCASION_RULE_CONFIGS,
  VALID_MUHURAT_OCCASIONS,
  calculateShubhMuhurats,
  calculateUpcomingMuhuratsSummary,
  type ShubhMuhuratOccasionId,
} from '../utils/panchang/shubhMuhuratEngine';
import { NAKSHATRA_DATA } from '../utils/kundli/vedic';
import { HINDU_MAAS_NAMES } from '../utils/panchang/panchangEngine';
import { shubhMuhuratRouter } from '../../server/routes/shubhMuhuratRoutes';
import { clearPanchangMemoryCache } from '../../server/utils/panchangCache';
import { getPublicSitemapEntries, resolvePageSeo } from '../config/seoRegistry';
import {
  SHUBH_MUHURAT_FAQS,
  SHUBH_MUHURAT_OCCASION_PROFILES,
} from '../data/shubhMuhuratContent';
import {
  calculateMuhuratDateInterval,
  formatCalendarBreakdown,
} from '../utils/panchang/muhuratDateInterval';

const ORIGIN = 'https://astromilaan.com';

let server: http.Server;
let baseUrl = '';

async function getJson(path: string, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${baseUrl}${path}?${qs}`);
  const body = await res.json();
  return { status: res.status, body };
}

describe('ASTRO MILAAN — Shubh Muhurat 2026–27 Engine & API', () => {
  beforeAll(async () => {
    const app = express();
    app.use('/api/shubh-muhurat', shubhMuhuratRouter);
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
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

  // 1. Occasion selection & separate occasion-specific rules
  it('defines distinct classical Muhurta rules for all 8 occasions with exact Nakshatra & Maas names', () => {
    expect(VALID_MUHURAT_OCCASIONS).toHaveLength(8);
    const validNakshatraNames = new Set(NAKSHATRA_DATA.map((n) => n.name));
    const validMaasNames = new Set<string>(HINDU_MAAS_NAMES);

    const ruleSignatures = new Set<string>();
    for (const occ of VALID_MUHURAT_OCCASIONS) {
      const cfg = OCCASION_RULE_CONFIGS[occ];
      expect(cfg.allowedNakshatras.length).toBeGreaterThanOrEqual(8);
      for (const nak of cfg.allowedNakshatras) {
        expect(validNakshatraNames.has(nak), `Unknown Nakshatra "${nak}" in ${occ}`).toBe(true);
      }
      if (cfg.preferredLunarMonths) {
        for (const maas of cfg.preferredLunarMonths) {
          expect(validMaasNames.has(maas), `Unknown Maas "${maas}" in ${occ}`).toBe(true);
        }
      }
      ruleSignatures.add(
        JSON.stringify({
          w: cfg.allowedWeekdayIndices,
          t: cfg.allowedTithisInPaksha,
          p: cfg.allowedPakshas,
          n: cfg.allowedNakshatras,
          u: cfg.requireUttarayan,
          c: cfg.excludeChaturmas,
          k: cfg.excludeKharmas,
          g: cfg.excludeGuruShukraAsta,
          m: cfg.preferredLunarMonths,
        })
      );
    }
    expect(ruleSignatures.size).toBe(8);

    const marriageFeb2026 = calculateShubhMuhurats({
      occasion: 'marriage',
      year: 2026,
      month: 2,
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      onlyUpcoming: false,
    });
    const vehicleFeb2026 = calculateShubhMuhurats({
      occasion: 'vehicle-purchase',
      year: 2026,
      month: 2,
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      onlyUpcoming: false,
    });
    const grihaFeb2026 = calculateShubhMuhurats({
      occasion: 'griha-pravesh',
      year: 2026,
      month: 2,
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      onlyUpcoming: false,
    });

    expect(marriageFeb2026.muhurats.length).toBeGreaterThan(0);
    expect(vehicleFeb2026.muhurats.length).toBeGreaterThan(0);
    expect(grihaFeb2026.muhurats.length).toBeGreaterThan(0);

    const marriageDates = marriageFeb2026.muhurats.map((m) => m.date).join(',');
    const vehicleDates = vehicleFeb2026.muhurats.map((m) => m.date).join(',');
    const grihaDates = grihaFeb2026.muhurats.map((m) => m.date).join(',');
    expect(marriageDates).not.toBe(vehicleDates);
    expect(grihaDates).not.toBe(vehicleDates);
  });

  // 2. City selection produces distinct coordinates, sunrise/sunset, and local Muhurat timings
  it('recalculates sunrise, sunset, and Muhurat start/end timings accurately for different cities', () => {
    const delhi = calculateShubhMuhurats({
      occasion: 'vehicle-purchase',
      year: 2026,
      month: 2,
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      onlyUpcoming: false,
    });
    const kolkata = calculateShubhMuhurats({
      occasion: 'vehicle-purchase',
      year: 2026,
      month: 2,
      lat: 22.5726,
      lng: 88.3639,
      timezoneId: 'Asia/Kolkata',
      city: 'Kolkata',
      state: 'West Bengal',
      country: 'India',
      onlyUpcoming: false,
    });
    const mumbai = calculateShubhMuhurats({
      occasion: 'vehicle-purchase',
      year: 2026,
      month: 2,
      lat: 19.076,
      lng: 72.8777,
      timezoneId: 'Asia/Kolkata',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      onlyUpcoming: false,
    });

    expect(delhi.muhurats.length).toBeGreaterThan(0);
    expect(kolkata.muhurats.length).toBeGreaterThan(0);
    expect(mumbai.muhurats.length).toBeGreaterThan(0);

    const sharedDate = delhi.muhurats.find(
      (d) =>
        kolkata.muhurats.some((k) => k.date === d.date) &&
        mumbai.muhurats.some((m) => m.date === d.date)
    );
    expect(sharedDate).toBeDefined();
    if (sharedDate) {
      const kItem = kolkata.muhurats.find((k) => k.date === sharedDate.date)!;
      const mItem = mumbai.muhurats.find((m) => m.date === sharedDate.date)!;
      expect(kItem.sunriseFormatted).not.toBe(mItem.sunriseFormatted);
      expect(kItem.sunsetFormatted).not.toBe(mItem.sunsetFormatted);
      expect(kItem.muhuratStartFormatted).not.toBe(mItem.muhuratStartFormatted);
      // Kolkata (88.36°E) sunrise/start occurs earlier in UTC than Mumbai (72.88°E)
      expect(kItem.muhuratStartUtc).not.toBe(mItem.muhuratStartUtc);
    }
  });

  // 3. State disambiguation & API cache isolation
  it('disambiguates same-name cities by state via /api/shubh-muhurat and isolates cache keys', async () => {
    const resBihar = await getJson('/api/shubh-muhurat', {
      occasion: 'vehicle-purchase',
      year: '2026',
      month: '2',
      city: 'Aurangabad',
      state: 'Bihar',
      onlyUpcoming: 'false',
    });
    const resMaharashtra = await getJson('/api/shubh-muhurat', {
      occasion: 'vehicle-purchase',
      year: '2026',
      month: '2',
      city: 'Aurangabad',
      state: 'Maharashtra',
      onlyUpcoming: 'false',
    });

    expect(resBihar.status).toBe(200);
    expect(resMaharashtra.status).toBe(200);
    expect(resBihar.body.report.location.state).toBe('Bihar');
    expect(resMaharashtra.body.report.location.state).toBe('Maharashtra');
    expect(resBihar.body.report.location.lng).not.toBeCloseTo(resMaharashtra.body.report.location.lng, 1);

    // Ambiguous city without state must return HTTP 400
    const resAmbiguous = await getJson('/api/shubh-muhurat', {
      occasion: 'vehicle-purchase',
      year: '2026',
      month: '2',
      city: 'Aurangabad',
    });
    expect(resAmbiguous.status).toBe(400);
  });

  // 4 & 5. Date, Year (2026–2027), and Month filtering
  it('supports 2026 and 2027 full-year and single-month queries and rejects out-of-range years/months', async () => {
    const res2026All = await getJson('/api/shubh-muhurat', {
      occasion: 'marriage',
      year: '2026',
      month: 'all',
      city: 'New Delhi',
      state: 'Delhi',
      onlyUpcoming: 'false',
    });
    expect(res2026All.status).toBe(200);
    expect(res2026All.body.report.filters.year).toBe(2026);
    expect(res2026All.body.report.filters.month).toBe('all');
    expect(res2026All.body.report.muhurats.length).toBeGreaterThan(5);
    expect(res2026All.body.report.muhurats.every((m: any) => m.year === 2026)).toBe(true);

    const res2027All = await getJson('/api/shubh-muhurat', {
      occasion: 'marriage',
      year: '2027',
      month: 'all',
      city: 'New Delhi',
      state: 'Delhi',
      onlyUpcoming: 'false',
    });
    expect(res2027All.status).toBe(200);
    expect(res2027All.body.report.filters.year).toBe(2027);
    expect(res2027All.body.report.muhurats.length).toBeGreaterThan(5);
    expect(res2027All.body.report.muhurats.every((m: any) => m.year === 2027)).toBe(true);

    const resMonth5 = await getJson('/api/shubh-muhurat', {
      occasion: 'namkaran',
      year: '2026',
      month: '5',
      city: 'Bengaluru',
      state: 'Karnataka',
      onlyUpcoming: 'false',
    });
    expect(resMonth5.status).toBe(200);
    expect(resMonth5.body.report.filters.month).toBe(5);
    expect(resMonth5.body.report.muhurats.every((m: any) => m.month === 5)).toBe(true);

    const badYear = await getJson('/api/shubh-muhurat', { occasion: 'marriage', year: '2025', city: 'New Delhi' });
    const badMonth = await getJson('/api/shubh-muhurat', { occasion: 'marriage', year: '2026', month: '13', city: 'New Delhi' });
    const badOccasion = await getJson('/api/shubh-muhurat', { occasion: 'random-event', year: '2026', city: 'New Delhi' });
    expect(badYear.status).toBe(400);
    expect(badMonth.status).toBe(400);
    expect(badOccasion.status).toBe(400);
  });

  // 6, 7, 8, 9. Sunrise/sunset, Tithi/Nakshatra/Vaar boundaries, and strict Rahu Kaal/Yamaganda/Gulika/Bhadra exclusion
  it('enforces valid sunrise/sunset, Tithi, Nakshatra, Vaar rules, and ZERO overlap with Rahu Kaal/Yamaganda/Gulika/Bhadra', () => {
    const occasionsToCheck: ShubhMuhuratOccasionId[] = [
      'marriage',
      'griha-pravesh',
      'vehicle-purchase',
      'bhumi-pujan',
      'namkaran',
      'mundan',
      'annaprashan',
      'business-opening',
    ];

    for (const occ of occasionsToCheck) {
      const cfg = OCCASION_RULE_CONFIGS[occ];
      const result = calculateShubhMuhurats({
        occasion: occ,
        year: 2026,
        month: 2,
        lat: 28.6139,
        lng: 77.209,
        timezoneId: 'Asia/Kolkata',
        city: 'New Delhi',
        state: 'Delhi',
        country: 'India',
        onlyUpcoming: false,
      });

      for (const item of result.muhurats) {
        const startMs = new Date(item.muhuratStartUtc).getTime();
        const endMs = new Date(item.muhuratEndUtc).getTime();

        expect(Number.isFinite(startMs)).toBe(true);
        expect(Number.isFinite(endMs)).toBe(true);
        expect(startMs).toBeLessThan(endMs);
        expect(item.sunriseFormatted).toMatch(/AM/);
        expect(item.sunsetFormatted).toMatch(/PM/);
        expect(item.durationMinutes).toBeGreaterThanOrEqual(cfg.minWindowMinutes);

        expect(cfg.allowedPakshas).toContain(item.paksha);
        expect(cfg.allowedNakshatras).toContain(item.nakshatra);
        expect(item.karana).not.toBe('Vishti (Bhadra)');

        expect(item.inauspiciousExclusions.some((p) => p.name === 'Rahu Kaal')).toBe(true);
        for (const ex of item.inauspiciousExclusions) {
          const exStart = new Date(ex.startUtc).getTime();
          const exEnd = new Date(ex.endUtc).getTime();
          const overlaps = startMs < exEnd && endMs > exStart;
          expect(
            overlaps,
            `Muhurat [${item.muhuratStartFormatted}-${item.muhuratEndFormatted}] overlaps ${ex.name} [${ex.startFormatted}-${ex.endFormatted}] on ${item.date} (${occ})`
          ).toBe(false);
        }
      }
    }
  });

  // 10. Timezone handling (IST vs America/New_York & Europe/London)
  it('computes accurate IANA timezone offsets and local timings for international cities', () => {
    const nyc = calculateShubhMuhurats({
      occasion: 'business-opening',
      year: 2026,
      month: 5,
      lat: 40.7128,
      lng: -74.006,
      timezoneId: 'America/New_York',
      city: 'New York',
      state: 'New York',
      country: 'United States',
      onlyUpcoming: false,
      referenceUtcMs: Date.parse('2026-05-15T12:00:00Z'),
    });
    const london = calculateShubhMuhurats({
      occasion: 'business-opening',
      year: 2026,
      month: 5,
      lat: 51.5072,
      lng: -0.1276,
      timezoneId: 'Europe/London',
      city: 'London',
      state: 'England',
      country: 'United Kingdom',
      onlyUpcoming: false,
      referenceUtcMs: Date.parse('2026-05-15T12:00:00Z'),
    });

    expect(nyc.location.timezoneId).toBe('America/New_York');
    expect(nyc.location.utcOffsetFormatted).toBe('UTC-04:00');
    expect(london.location.timezoneId).toBe('Europe/London');
    expect(london.location.utcOffsetFormatted).toBe('UTC+01:00');
    expect(nyc.muhurats.length).toBeGreaterThan(0);
    expect(london.muhurats.length).toBeGreaterThan(0);
  });

  // 11. Invalid location handling (NEVER silently fall back to Delhi!)
  it('rejects unknown cities, mismatched city/state, and out-of-range coordinates with HTTP 400', async () => {
    const unknownCity = await getJson('/api/shubh-muhurat', {
      occasion: 'marriage',
      year: '2026',
      city: 'AtlantisFakeCityXYZ',
    });
    expect(unknownCity.status).toBe(400);
    expect(unknownCity.body.error).toMatch(/could not be found|city|location/i);

    const mismatchedState = await getJson('/api/shubh-muhurat', {
      occasion: 'marriage',
      year: '2026',
      city: 'Mumbai',
      state: 'Karnataka',
    });
    expect(mismatchedState.status).toBe(400);

    const invalidCoords = await getJson('/api/shubh-muhurat', {
      occasion: 'marriage',
      year: '2026',
      lat: '120',
      lng: '77.2',
    });
    expect(invalidCoords.status).toBe(400);
  });

  // 12. Honest empty result handling (Chaturmas / Dakshinayan)
  it('returns empty results honestly without fabricating dates during Chaturmas (Marriage) and Dakshinayan (Mundan)', () => {
    const marriageChaturmas = calculateShubhMuhurats({
      occasion: 'marriage',
      year: 2026,
      month: 8,
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      onlyUpcoming: false,
    });
    expect(marriageChaturmas.muhurats).toHaveLength(0);
    expect(marriageChaturmas.emptyStateExplanation).toBeTruthy();
    expect(marriageChaturmas.emptyStateExplanation).toMatch(/Chaturmas/i);

    const mundanDakshinayan = calculateShubhMuhurats({
      occasion: 'mundan',
      year: 2026,
      month: 9,
      lat: 19.076,
      lng: 72.8777,
      timezoneId: 'Asia/Kolkata',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      onlyUpcoming: false,
    });
    expect(mundanDakshinayan.muhurats).toHaveLength(0);
    expect(mundanDakshinayan.emptyStateExplanation).toBeTruthy();
    expect(mundanDakshinayan.emptyStateExplanation).toMatch(/Dakshinayan|Uttarayan/i);
  });

  // 13. General versus personalised Muhurat distinction
  it('clearly discloses General Panchang-based vs Personalised Kundali-based Muhurat guidance', () => {
    const res = calculateShubhMuhurats({
      occasion: 'marriage',
      year: 2026,
      month: 2,
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      onlyUpcoming: false,
    });
    expect(res.generalVsPersonalisedNote.generalBasis).toMatch(/General Panchang-Based Muhurat/i);
    expect(res.generalVsPersonalisedNote.personalisedBasis).toMatch(/Personalised Kundali-Based Muhurat/i);
    expect(res.occasion.limitationDisclosure).toMatch(/Kundali|Tara Bala|Chandra Bala/i);
    expect(res.muhurats.length).toBeGreaterThan(0);
  });

  // 14. SEO metadata, canonical stability, JSON-LD, and sitemap inclusion
  it('resolves complete SEO metadata, WebApplication, BreadcrumbList, FAQPage (10 FAQs), and sitemap entry for /astrology/services/shubh-muhurat', () => {
    const seo = resolvePageSeo('/astrology/services/shubh-muhurat', ORIGIN);
    expect(seo.title).toBe('Shubh Muhurat 2026–27 – Auspicious Dates and Timings | ASTRO MILAAN');
    expect(seo.description).toBe(
      'Explore Shubh Muhurat 2026–27 for marriage, Griha Pravesh, vehicle purchase, Bhumi Pujan, Namkaran, Mundan and Annaprashan. Find auspicious dates and timings.'
    );
    expect(seo.canonicalUrl).toBe(`${ORIGIN}/astrology/services/shubh-muhurat`);
    expect(seo.ogImageUrl).toBe(`${ORIGIN}/images/shubh_muhurat_hero.jpg`);
    expect(seo.indexable).toBe(true);

    const seoWithQuery = resolvePageSeo(
      '/astrology/services/shubh-muhurat?occasion=marriage&year=2026&city=Mumbai',
      ORIGIN
    );
    expect(seoWithQuery.canonicalUrl).toBe(`${ORIGIN}/astrology/services/shubh-muhurat`);

    const graph = (seo.jsonLd as any)['@graph'] as any[];
    expect(graph.some((n) => n['@type'] === 'WebApplication')).toBe(true);
    expect(graph.some((n) => n['@type'] === 'BreadcrumbList')).toBe(true);
    const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
    expect(faqNode).toBeDefined();
    expect(faqNode.mainEntity).toHaveLength(SHUBH_MUHURAT_FAQS.length);
    expect(SHUBH_MUHURAT_FAQS).toHaveLength(10);

    const sitemapPaths = getPublicSitemapEntries().map((e) => e.path);
    expect(sitemapPaths).toContain('/astrology/services/shubh-muhurat');
  });

  // 15. Upcoming Muhurats summary engine & endpoint
  it('returns date-ordered upcoming Muhurats across occasions via /api/shubh-muhurat/upcoming', async () => {
    const summary = calculateUpcomingMuhuratsSummary({
      lat: 12.9716,
      lng: 77.5946,
      timezoneId: 'Asia/Kolkata',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      referenceUtcMs: Date.parse('2026-01-15T06:00:00Z'),
      perOccasionLimit: 3,
    });
    expect(summary.items.length).toBeGreaterThan(8);
    for (let i = 1; i < summary.items.length; i++) {
      expect(summary.items[i].date >= summary.items[i - 1].date).toBe(true);
    }
    for (const occ of VALID_MUHURAT_OCCASIONS) {
      expect(summary.countsByOccasion[occ]).toBeGreaterThan(0);
    }

    const res = await getJson('/api/shubh-muhurat/upcoming', {
      city: 'Bengaluru',
      state: 'Karnataka',
      limit: '3',
    });
    expect(res.status).toBe(200);
    expect(res.body.upcoming.location.city).toBe('Bengaluru');
    expect(res.body.upcoming.items.length).toBeGreaterThan(0);
  });

  // 16. Date Interval Calculator (exact days, DST-safe, reversed, same-day, cross-year, invalid date)
  it('computes exact calendar days, inclusive span, weeks/days, and calendar breakdown between Muhurat dates', () => {
    const sameDay = calculateMuhuratDateInterval('2026-02-06', '2026-02-06');
    expect(sameDay).not.toBeNull();
    expect(sameDay!.exactDays).toBe(0);
    expect(sameDay!.inclusiveDays).toBe(1);
    expect(sameDay!.isSameDay).toBe(true);
    expect(sameDay!.isReversed).toBe(false);
    expect(formatCalendarBreakdown(sameDay!.calendarBreakdown)).toBe('0 days');

    // Across spring DST boundary (Feb 6 -> Apr 20 = 22 + 31 + 20 = 73 days)
    const springSpan = calculateMuhuratDateInterval('2026-02-06', '2026-04-20');
    expect(springSpan).not.toBeNull();
    expect(springSpan!.exactDays).toBe(73);
    expect(springSpan!.inclusiveDays).toBe(74);
    expect(springSpan!.weeks).toBe(10);
    expect(springSpan!.remainingDaysAfterWeeks).toBe(3);
    expect(springSpan!.calendarBreakdown).toEqual({ years: 0, months: 2, days: 14 });
    expect(formatCalendarBreakdown(springSpan!.calendarBreakdown)).toBe('2 months, 14 days');

    // Reversed dates
    const reversed = calculateMuhuratDateInterval('2027-02-06', '2026-02-06');
    expect(reversed).not.toBeNull();
    expect(reversed!.isReversed).toBe(true);
    expect(reversed!.signedDays).toBe(-365);
    expect(reversed!.exactDays).toBe(365);
    expect(reversed!.calendarBreakdown).toEqual({ years: 1, months: 0, days: 0 });
    expect(formatCalendarBreakdown(reversed!.calendarBreakdown)).toBe('1 year');

    // Invalid calendar dates rejected cleanly
    expect(calculateMuhuratDateInterval('2026-02-30', '2026-03-05')).toBeNull();
    expect(calculateMuhuratDateInterval('invalid', '2026-03-05')).toBeNull();
  });

  // 17. PDF Export endpoint (/api/shubh-muhurat/pdf)
  it('exports a valid binary PDF for a selected Shubh Muhurat and rejects non-Muhurat or invalid requests', async () => {
    const sampleReport = calculateShubhMuhurats({
      occasion: 'marriage',
      year: 2026,
      month: 'all',
      lat: 28.6139,
      lng: 77.209,
      timezoneId: 'Asia/Kolkata',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      onlyUpcoming: false,
    });
    expect(sampleReport.muhurats.length).toBeGreaterThan(0);
    const chosen = sampleReport.muhurats[0];

    const pdfQs = new URLSearchParams({
      occasion: chosen.occasion,
      date: chosen.date,
      city: 'New Delhi',
      state: 'Delhi',
    }).toString();
    const pdfRes = await fetch(`${baseUrl}/api/shubh-muhurat/pdf?${pdfQs}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('content-type')).toContain('application/pdf');
    expect(pdfRes.headers.get('content-disposition')).toContain(`astro-milaan-shubh-muhurat-marriage-${chosen.date}`);
    expect(pdfRes.headers.get('cache-control')).toContain('no-store');

    const buf = Buffer.from(await pdfRes.arrayBuffer());
    expect(buf.byteLength).toBeGreaterThan(3000);
    expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

    // Non-Muhurat date (Chaturmas August 2026) returns 404 (never fabricates PDF)
    const missingRes = await fetch(
      `${baseUrl}/api/shubh-muhurat/pdf?occasion=marriage&date=2026-08-15&city=New+Delhi&state=Delhi`
    );
    expect(missingRes.status).toBe(404);

    // Invalid date / unknown city returns 400
    const badDateRes = await fetch(
      `${baseUrl}/api/shubh-muhurat/pdf?occasion=marriage&date=2026-02-30&city=New+Delhi&state=Delhi`
    );
    expect(badDateRes.status).toBe(400);

    const badCityRes = await fetch(
      `${baseUrl}/api/shubh-muhurat/pdf?occasion=marriage&date=${chosen.date}&city=AtlantisFakeCityXYZ`
    );
    expect(badCityRes.status).toBe(400);
  });

  // 18. All 8 Shubh Muhurat occasions have 8 unique WebP image files (zero duplicate images)
  it('assigns 8 unique, distinct-content WebP images across all 8 Shubh Muhurat occasion cards', () => {
    expect(SHUBH_MUHURAT_OCCASION_PROFILES).toHaveLength(8);
    expect(SHUBH_MUHURAT_OCCASION_PROFILES.every((p) => p.showInActivitySection)).toBe(true);

    const paths = SHUBH_MUHURAT_OCCASION_PROFILES.map((p) => p.imagePath);
    expect(new Set(paths).size).toBe(8);

    const hashes = new Set<string>();
    for (const imgPath of paths) {
      expect(imgPath.startsWith('/images/muhurat-')).toBe(true);
      expect(imgPath.endsWith('.webp')).toBe(true);
      const diskPath = path.resolve(process.cwd(), 'public', imgPath.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
      const buf = fs.readFileSync(diskPath);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
      hashes.add(crypto.createHash('sha256').update(buf).digest('hex'));
    }
    expect(hashes.size).toBe(8);
  });
});
