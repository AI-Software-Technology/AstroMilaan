import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  OFFICIAL_PRODUCTION_ORIGIN,
  resolveActiveSiteOrigin,
  resolveProductionSeoOrigin,
  buildCanonicalUrl,
  isNonProductionHost,
} from '../config/siteConfig';
import {
  resolvePageSeo,
  resolveCanonicalRedirectTarget,
  isPrivateOrNonIndexablePath,
  getPublicSitemapEntries,
  CANONICAL_REDIRECT_ALIASES,
} from '../config/seoRegistry';
import {
  injectSiteSeoHtml,
  generateSitemapXml,
  generateRobotsTxt,
} from '../../server/utils/siteSeo';

const RAW_HTML_TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Default Title</title>
    <meta name="description" content="Default description" />
    <link rel="canonical" href="https://stale-duplicate.example/bad" />
    <meta property="og:title" content="Old OG" />
    <meta property="og:url" content="https://stale-duplicate.example/bad" />
  </head>
  <body><div id="root"></div></body>
</html>`;

describe('ASTRO MILAAN — Local Dev + Production Domain SEO Configuration Suite', () => {
  it('1. Keeps local development and production .env files cleanly separated with zero secrets in VITE_*', () => {
    const devEnv = fs.readFileSync(path.resolve(process.cwd(), '.env.development'), 'utf-8');
    const prodEnv = fs.readFileSync(path.resolve(process.cwd(), '.env.production'), 'utf-8');

    const activeLines = (raw: string) =>
      raw
        .split('\n')
        .map(l => l.trim())
        .filter(l => l && !l.startsWith('#'))
        .join('\n');

    const devActive = activeLines(devEnv);
    const prodActive = activeLines(prodEnv);

    expect(devActive).toContain('CANONICAL_SITE_URL=http://localhost:3000');
    expect(devActive).toContain('VITE_CANONICAL_SITE_URL=http://localhost:3000');
    expect(devActive).not.toMatch(/PASSWORD|SECRET|MONGODB_URI|GEMINI_API_KEY/i);

    expect(prodActive).toContain('CANONICAL_SITE_URL=https://astromilaan.com');
    expect(prodActive).toContain('VITE_CANONICAL_SITE_URL=https://astromilaan.com');
    expect(prodActive).not.toContain('localhost');
    expect(prodActive).not.toMatch(/PASSWORD|SECRET|MONGODB_URI|GEMINI_API_KEY/i);
  });

  it('2. Local development resolves localhost and automatically adapts when running on a custom local port', () => {
    // Default local port 3000
    expect(
      resolveActiveSiteOrigin({
        isProduction: false,
        configuredUrl: 'http://localhost:3000',
        activePort: 3000,
      })
    ).toBe('http://localhost:3000');

    // Custom local port (e.g., PORT=4500) auto-detected even when .env.development specifies 3000
    expect(
      resolveActiveSiteOrigin({
        isProduction: false,
        configuredUrl: 'http://localhost:3000',
        activePort: 4500,
      })
    ).toBe('http://localhost:4500');

    // Never leaks ephemeral AI Studio preview hostname in local dev
    expect(
      resolveActiveSiteOrigin({
        isProduction: false,
        configuredUrl: undefined,
        appUrl: 'https://ais-dev-35ht7ai7zkcjqn6drrtldm-936636067752.asia-southeast1.run.app',
        activePort: 3000,
      })
    ).toBe('http://localhost:3000');
  });

  it('3 & 4. Production configuration ALWAYS generates https://astromilaan.com (or configured HTTPS domain) and NEVER localhost or preview URLs', () => {
    expect(
      resolveActiveSiteOrigin({
        isProduction: true,
        configuredUrl: 'https://astromilaan.com',
      })
    ).toBe('https://astromilaan.com');

    // Even if localhost or ais-dev-* accidentally enters env in production, it is strictly blocked
    expect(
      resolveActiveSiteOrigin({
        isProduction: true,
        configuredUrl: 'http://localhost:3000',
        appUrl: 'https://ais-dev-35ht7ai7zkcjqn6drrtldm-936636067752.asia-southeast1.run.app',
        requestOrigin: 'http://127.0.0.1:3000',
      })
    ).toBe(OFFICIAL_PRODUCTION_ORIGIN);

    // Enforces HTTPS even if a production domain was entered with http://
    expect(
      resolveActiveSiteOrigin({
        isProduction: true,
        configuredUrl: 'http://astromilaan.com',
      })
    ).toBe('https://astromilaan.com');

    // Zero-code domain switch: updating CANONICAL_SITE_URL in production updates everything automatically
    expect(
      resolveActiveSiteOrigin({
        isProduction: true,
        configuredUrl: 'https://www.astromilaan.com',
      })
    ).toBe('https://www.astromilaan.com');

    expect(isNonProductionHost('localhost')).toBe(true);
    expect(isNonProductionHost('ais-pre-abc123.asia-southeast1.run.app')).toBe(true);
    expect(isNonProductionHost('astromilaan.com')).toBe(false);
  });

  it('5 & 8. Sitemap.xml and robots.txt ALWAYS use the production HTTPS domain and exclude localhost, admin, private, API & alias routes', () => {
    // Even when running locally with CANONICAL_SITE_URL=http://localhost:3000
    const sitemapXml = generateSitemapXml({
      isProduction: false,
      configuredUrl: 'http://localhost:3000',
      productionSiteUrl: '',
      appUrl: 'https://ais-dev-xyz.asia-southeast1.run.app',
    });

    expect(sitemapXml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/</loc>');
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/astrology</loc>');
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/astrology/services/free-kundli</loc>');
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/astrology/services/kundli-matching</loc>');
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/astrology/horoscope/daily/aries</loc>');
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/astrology/horoscope/yearly/pisces</loc>');
    expect(sitemapXml).toContain('<loc>https://astromilaan.com/astrology/services/today-panchang</loc>');

    // Zero localhost, zero preview hosts, zero HTTP non-HTTPS URLs in <loc> tags
    expect(sitemapXml).not.toContain('localhost');
    expect(sitemapXml).not.toContain('127.0.0.1');
    expect(sitemapXml).not.toContain('ais-dev-');
    expect(sitemapXml).not.toContain('<loc>http://');

    // Zero private, admin, portal, API, or alias URLs in sitemap
    expect(sitemapXml).not.toContain('/admin');
    expect(sitemapXml).not.toContain('/astrologer/');
    expect(sitemapXml).not.toContain('/login');
    expect(sitemapXml).not.toContain('/register');
    expect(sitemapXml).not.toContain('/account');
    expect(sitemapXml).not.toContain('/api/');
    for (const aliasPath of Object.keys(CANONICAL_REDIRECT_ALIASES)) {
      const aliasUrl = buildCanonicalUrl(OFFICIAL_PRODUCTION_ORIGIN, aliasPath);
      expect(sitemapXml, `alias ${aliasPath} excluded from sitemap`).not.toContain(`<loc>${aliasUrl}</loc>`);
    }

    // Ensure zero duplicate <loc> entries in sitemap
    const locs = Array.from(sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1]);
    expect(locs.length).toBeGreaterThan(80);
    expect(new Set(locs).size).toBe(locs.length);

    // Robots.txt must point strictly to https://astromilaan.com/sitemap.xml and disallow private paths
    const robotsTxt = generateRobotsTxt({
      isProduction: false,
      configuredUrl: 'http://localhost:3000',
      productionSiteUrl: '',
    });
    expect(robotsTxt).toContain('Sitemap: https://astromilaan.com/sitemap.xml');
    expect(robotsTxt).toContain('Disallow: /admin');
    expect(robotsTxt).toContain('Disallow: /astrologer');
    expect(robotsTxt).toContain('Disallow: /account');
    expect(robotsTxt).toContain('Disallow: /api/');
    expect(robotsTxt).not.toContain('localhost');

    // Domain switch automatically propagates to sitemap.xml and robots.txt
    const switchedSitemap = generateSitemapXml({
      isProduction: true,
      configuredUrl: 'https://www.astromilaan.com',
      productionSiteUrl: '',
    });
    const switchedRobots = generateRobotsTxt({
      isProduction: true,
      configuredUrl: 'https://www.astromilaan.com',
      productionSiteUrl: '',
    });
    expect(switchedSitemap).toContain('<loc>https://www.astromilaan.com/</loc>');
    expect(switchedRobots).toContain('Sitemap: https://www.astromilaan.com/sitemap.xml');
    expect(resolveProductionSeoOrigin({ configuredUrl: 'https://www.astromilaan.com' })).toBe(
      'https://www.astromilaan.com'
    );
  });

  it('6 & 7. Public pages receive unique titles, descriptions, EXACTLY ONE canonical tag, and aligned OG + JSON-LD URLs', () => {
    const publicRoutes = [
      '/',
      '/astrology',
      '/matrimonial',
      '/astrology/services/free-kundli',
      '/astrology/services/kundli-matching',
      '/astrology/horoscope/daily/aries',
      '/astrology/horoscope/weekly/leo',
      '/astrology/services/today-panchang',
      '/astrology/services/astrology-faqs',
      '/astrology/astrologers',
    ];

    const seenTitles = new Set<string>();
    const seenCanonicals = new Set<string>();

    for (const route of publicRoutes) {
      const { html, seo } = injectSiteSeoHtml(RAW_HTML_TEMPLATE, route, {
        isProduction: true,
        configuredUrl: 'https://astromilaan.com',
      });

      expect(seo.indexable, `${route} indexable`).toBe(true);
      expect(html).toContain('<meta name="robots" content="index, follow" />');
      expect(html).not.toContain('noindex');
      expect(html).not.toContain('localhost');
      expect(html).not.toContain('stale-duplicate.example');

      // Exactly ONE <link rel="canonical">
      const canonicalMatches = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?>/g) ?? [];
      expect(canonicalMatches, `${route} single canonical`).toHaveLength(1);
      const expectedCanonical = buildCanonicalUrl('https://astromilaan.com', route);
      expect(canonicalMatches[0]).toContain(`href="${expectedCanonical}"`);

      // Unique title & canonical across every distinct route
      expect(seenTitles.has(seo.title), `${route} unique title`).toBe(false);
      seenTitles.add(seo.title);
      expect(seenCanonicals.has(seo.canonicalUrl), `${route} unique canonical`).toBe(false);
      seenCanonicals.add(seo.canonicalUrl);

      // OG URL & Twitter/OG images match canonical origin
      expect(html).toContain(`<meta property="og:url" content="${expectedCanonical}" />`);
      expect(html).toContain('<meta property="og:image" content="https://astromilaan.com/images/');
      expect(html).toContain('<meta name="twitter:image" content="https://astromilaan.com/images/');

      // JSON-LD script present, valid JSON, and matches canonical URL
      const ldMatches = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g) ?? [];
      expect(ldMatches, `${route} single JSON-LD`).toHaveLength(1);
      const ldJsonMatch = ldMatches[0]?.match(/>([\s\S]*?)<\/script>/);
      expect(ldJsonMatch?.[1]).toBeTruthy();
      const parsed = JSON.parse(ldJsonMatch![1]) as { '@graph': Array<Record<string, unknown>> };
      const graphTypes = parsed['@graph'].map(n => n['@type']);
      expect(graphTypes).toContain('Organization');
      expect(graphTypes).toContain('WebPage');
      const webPage = parsed['@graph'].find(n => n['@type'] === 'WebPage');
      expect(webPage?.url).toBe(expectedCanonical);

      if (route === '/') {
        expect(graphTypes).toContain('WebSite');
      }
      if (route === '/astrology/services/kundli-matching' || route === '/astrology/services/astrology-faqs') {
        expect(graphTypes).toContain('FAQPage');
      }
    }
  });

  it('9. Admin, Astrologer Portal, and private routes are strictly noindex with zero canonical or public JSON-LD', () => {
    const privateRoutes = [
      '/admin',
      '/admin/login',
      '/admin/users',
      '/astrologer/dashboard',
      '/astrologer/login',
      '/account',
      '/astrology/account',
      '/astrology/chats',
      '/matrimonial/chats',
      '/login',
      '/register',
    ];

    for (const route of privateRoutes) {
      expect(isPrivateOrNonIndexablePath(route), `${route} private`).toBe(true);
      const { html, seo } = injectSiteSeoHtml(RAW_HTML_TEMPLATE, route, {
        isProduction: true,
        configuredUrl: 'https://astromilaan.com',
      });

      expect(seo.indexable).toBe(false);
      expect(seo.robots).toBe('noindex, nofollow, noarchive');
      expect(html).toContain('<meta name="robots" content="noindex, nofollow, noarchive" />');
      expect(html).not.toContain('rel="canonical"');
      expect(html).not.toContain('application/ld+json');
    }
  });

  it('Resolves canonical 301 redirect targets for aliases, uppercase paths, and trailing slashes cleanly', () => {
    expect(resolveCanonicalRedirectTarget('/kundli-matching')).toBe('/astrology/services/kundli-matching');
    expect(resolveCanonicalRedirectTarget('/astrology/kundli-matching')).toBe('/astrology/services/kundli-matching');
    expect(resolveCanonicalRedirectTarget('/Kundli-Matching/')).toBe('/astrology/services/kundli-matching');
    expect(resolveCanonicalRedirectTarget('/free-kundli')).toBe('/astrology/services/free-kundli');
    expect(resolveCanonicalRedirectTarget('/astrology/services/kundli-matching/')).toBe(
      '/astrology/services/kundli-matching'
    );
    expect(resolveCanonicalRedirectTarget('/astrology/')).toBe('/astrology');
    // Already canonical -> null (no redirect loop!)
    expect(resolveCanonicalRedirectTarget('/')).toBeNull();
    expect(resolveCanonicalRedirectTarget('/astrology')).toBeNull();
    expect(resolveCanonicalRedirectTarget('/astrology/services/kundli-matching')).toBeNull();
    // API & assets -> never redirected
    expect(resolveCanonicalRedirectTarget('/api/health')).toBeNull();
    expect(resolveCanonicalRedirectTarget('/images/astrology_hero_1792255716207.jpg')).toBeNull();

    // Ensure sitemap entries contain zero private routes
    const sitemapEntries = getPublicSitemapEntries();
    expect(sitemapEntries.every(e => !isPrivateOrNonIndexablePath(e.path))).toBe(true);
    // Ensure resolvePageSeo in local dev generates http://localhost:3000 URLs
    const localHome = resolvePageSeo('/', 'http://localhost:3000');
    expect(localHome.canonicalUrl).toBe('http://localhost:3000/');
  });
});
