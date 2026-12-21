/**
 * ASTRO MILAAN — Full-Site Server-Side SEO HTML Injector, Dynamic Sitemap & Robots.txt
 *
 * Ensures every public HTML page response includes accurate, route-specific SEO metadata
 * in the initial server-rendered HTML document (for search crawlers & social preview bots),
 * enforces strict `noindex, nofollow, noarchive` on private/admin/portal pages, and serves
 * dynamic `/sitemap.xml` and `/robots.txt` using the official HTTPS production domain.
 */

import {
  SITE_BRAND_NAME,
  buildCanonicalUrl,
  resolveActiveSiteOrigin,
  resolveProductionSeoOrigin,
} from '../../src/config/siteConfig';
import {
  ResolvedPageSeo,
  PRIVATE_ROUTE_PREFIXES,
  getPublicSitemapEntries,
  resolvePageSeo,
} from '../../src/config/seoRegistry';

export interface ServerSeoRequestLike {
  protocol?: string;
  get?: (header: string) => string | string[] | undefined;
}

export interface ServerSeoResolveOptions {
  req?: ServerSeoRequestLike;
  isProduction?: boolean;
  activePort?: number | string | null;
  configuredUrl?: string | null;
  productionSiteUrl?: string | null;
  appUrl?: string | null;
  jsonLdScriptId?: string;
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function extractRequestOrigin(req?: ServerSeoRequestLike): string | undefined {
  if (!req || typeof req.get !== 'function') return undefined;
  const rawHeader = req.get('host');
  const rawHost = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!rawHost) return undefined;
  const host = rawHost.replace(/[^A-Za-z0-9.:-]/g, '');
  if (!host) return undefined;
  const proto = req.protocol === 'https' ? 'https' : 'http';
  return `${proto}://${host}`;
}

/**
 * Resolves the active origin for HTML page metadata:
 *  - Local development: http://localhost:<actualPort> (or configured local URL)
 *  - Production: https://astromilaan.com (or configured HTTPS production domain; never localhost/preview)
 */
export function resolveServerSiteOrigin(opts: ServerSeoResolveOptions = {}): string {
  const isProduction =
    opts.isProduction !== undefined ? opts.isProduction : process.env.NODE_ENV === 'production';

  const fallbackPort =
    process.env.PORT && process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT
      ? process.env.DEFAULT_APP_PORT || '3000'
      : process.env.PORT;

  return resolveActiveSiteOrigin({
    isProduction,
    configuredUrl:
      opts.configuredUrl !== undefined
        ? opts.configuredUrl
        : process.env.CANONICAL_SITE_URL || process.env.PUBLIC_SITE_URL,
    appUrl: opts.appUrl !== undefined ? opts.appUrl : process.env.APP_URL,
    requestOrigin: extractRequestOrigin(opts.req),
    activePort: opts.activePort !== undefined ? opts.activePort : fallbackPort,
  });
}

/**
 * Resolves the official HTTPS production origin strictly for `sitemap.xml` and `robots.txt`.
 * Never returns localhost or temporary preview hostnames.
 */
export function resolveServerProductionSeoOrigin(opts: ServerSeoResolveOptions = {}): string {
  return resolveProductionSeoOrigin({
    productionSiteUrl:
      opts.productionSiteUrl !== undefined
        ? opts.productionSiteUrl
        : process.env.PRODUCTION_SITE_URL,
    configuredUrl:
      opts.configuredUrl !== undefined
        ? opts.configuredUrl
        : process.env.CANONICAL_SITE_URL || process.env.PUBLIC_SITE_URL,
    appUrl: opts.appUrl !== undefined ? opts.appUrl : process.env.APP_URL,
    requestOrigin: extractRequestOrigin(opts.req),
  });
}

/**
 * Injects clean, deduplicated SEO metadata, canonical link, OpenGraph, Twitter Cards,
 * robots directives, and Schema.org JSON-LD into the HTML document `<head>`.
 */
export function injectSiteSeoHtml(
  html: string,
  pathname: string,
  opts: ServerSeoResolveOptions = {}
): { html: string; seo: ResolvedPageSeo } {
  const origin = resolveServerSiteOrigin(opts);
  const seo = resolvePageSeo(pathname, origin);
  const scriptId = opts.jsonLdScriptId || 'astromilaan-seo-jsonld';

  const titleEsc = escapeHtmlAttr(seo.title);
  const descEsc = escapeHtmlAttr(seo.description);
  const robotsEsc = escapeHtmlAttr(seo.robots);
  const ogImageEsc = escapeHtmlAttr(seo.ogImageUrl);
  const siteNameEsc = escapeHtmlAttr(SITE_BRAND_NAME);

  let out = html;

  // Strip any existing managed SEO/canonical/OG/Twitter/JSON-LD tags to guarantee ZERO duplicates
  out = out.replace(/<title>[\s\S]*?<\/title>\s*/gi, '');
  out = out.replace(/<meta\s+[^>]*name=["']description["'][^>]*\/?>\s*/gi, '');
  out = out.replace(/<meta\s+[^>]*name=["']robots["'][^>]*\/?>\s*/gi, '');
  out = out.replace(/<link\s+[^>]*rel=["']canonical["'][^>]*\/?>\s*/gi, '');
  out = out.replace(/<meta\s+[^>]*property=["']og:[^"']+["'][^>]*\/?>\s*/gi, '');
  out = out.replace(/<meta\s+[^>]*name=["']twitter:[^"']+["'][^>]*\/?>\s*/gi, '');
  out = out.replace(
    /<script\s+[^>]*id=["']astromilaan-(?:seo|kundli-matching)-jsonld(?:-ssr)?["'][^>]*>[\s\S]*?<\/script>\s*/gi,
    ''
  );

  const headTags: string[] = [
    `<title>${titleEsc}</title>`,
    `<meta name="description" content="${descEsc}" />`,
    `<meta name="robots" content="${robotsEsc}" />`,
  ];

  if (seo.indexable && seo.canonicalUrl) {
    const canonicalEsc = escapeHtmlAttr(seo.canonicalUrl);
    headTags.push(
      `<link rel="canonical" href="${canonicalEsc}" />`,
      `<meta property="og:type" content="${escapeHtmlAttr(seo.ogType)}" />`,
      `<meta property="og:site_name" content="${siteNameEsc}" />`,
      `<meta property="og:title" content="${titleEsc}" />`,
      `<meta property="og:description" content="${descEsc}" />`,
      `<meta property="og:url" content="${canonicalEsc}" />`,
      `<meta property="og:image" content="${ogImageEsc}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${titleEsc}" />`,
      `<meta name="twitter:description" content="${descEsc}" />`,
      `<meta name="twitter:image" content="${ogImageEsc}" />`
    );

    if (seo.jsonLd) {
      const jsonSafe = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');
      headTags.push(`<script id="${escapeHtmlAttr(scriptId)}" type="application/ld+json">${jsonSafe}</script>`);
    }
  }

  const injected = out.replace(/<\/head>/i, `    ${headTags.join('\n    ')}\n  </head>`);
  return { html: injected, seo };
}

/**
 * Generates dynamic XML sitemap containing ONLY public, indexable, canonical production URLs.
 * Never includes localhost, preview hostnames, admin/private routes, API endpoints, or aliases.
 */
export function generateSitemapXml(opts: ServerSeoResolveOptions = {}): string {
  const productionOrigin = resolveServerProductionSeoOrigin(opts);
  const entries = getPublicSitemapEntries();
  const lastmod = new Date().toISOString().split('T')[0];

  const urlNodes = entries
    .map(entry => {
      const loc = escapeXml(buildCanonicalUrl(productionOrigin, entry.path));
      return [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlNodes,
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Generates `robots.txt` blocking all private/admin/portal/API routes and referencing the
 * official HTTPS production sitemap URL (`https://astromilaan.com/sitemap.xml` by default).
 */
export function generateRobotsTxt(opts: ServerSeoResolveOptions = {}): string {
  const productionOrigin = resolveServerProductionSeoOrigin(opts);
  const sitemapUrl = buildCanonicalUrl(productionOrigin, '/sitemap.xml');

  const disallowLines = [
    'Disallow: /api/',
    ...PRIVATE_ROUTE_PREFIXES.map(prefix => `Disallow: ${prefix}`),
  ];

  return [
    '# ASTRO MILAAN robots.txt',
    'User-agent: *',
    'Allow: /',
    ...disallowLines,
    '',
    `Sitemap: ${sitemapUrl}`,
    '',
  ].join('\n');
}
