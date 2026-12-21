/**
 * ASTRO MILAAN — Centralized Site URL & Environment Configuration
 *
 * Single source of truth for resolving site origins across:
 *  - Local Development (default: http://localhost:3000, auto-adapting to active local port)
 *  - Production (official domain: https://astromilaan.com, overridable via env vars)
 *  - Search-Engine Sitemap & Robots (always HTTPS production domain, never localhost/preview)
 *
 * Switching domains in production requires ONLY updating environment variables
 * (`CANONICAL_SITE_URL` and `VITE_CANONICAL_SITE_URL`) — zero source-code edits required.
 */

export const OFFICIAL_PRODUCTION_ORIGIN = 'https://astromilaan.com';
export const DEFAULT_LOCAL_PORT = 3000;

export const SITE_BRAND_NAME = 'ASTRO MILAAN';
export const SITE_DEFAULT_OG_IMAGE_PATH = '/images/astrology_hero_1792255716207.jpg';
export const SITE_LOGO_PATH = '/images/astro_milaan_emblem.png';

export function isLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost')
  );
}

export function isTemporaryPreviewHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  return (
    /^ais-(dev|pre)-[a-z0-9-]+\./i.test(host) ||
    host.endsWith('.ngrok.io') ||
    host.endsWith('.ngrok-free.app') ||
    host.endsWith('.trycloudflare.com') ||
    host.endsWith('.loca.lt')
  );
}

export function isNonProductionHost(hostname: string): boolean {
  return isLocalHostname(hostname) || isTemporaryPreviewHost(hostname);
}

interface ParsedUrlInfo {
  origin: string;
  protocol: string;
  hostname: string;
  port: string;
}

function parseHttpUrl(raw?: string | null): ParsedUrlInfo | null {
  const candidate = raw?.trim();
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return {
        origin: parsed.origin,
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: parsed.port,
      };
    }
  } catch {
    // Ignore malformed URLs
  }
  return null;
}

function parseValidPort(port?: number | string | null): number | null {
  if (port === null || port === undefined || port === '') return null;
  const num = typeof port === 'number' ? port : Number.parseInt(String(port), 10);
  if (!Number.isFinite(num) || num <= 0 || num >= 65536) return null;
  return num;
}

function toHttpsOrigin(info: ParsedUrlInfo): string {
  const portSegment = info.port && info.port !== '443' && info.port !== '80' ? `:${info.port}` : '';
  return `https://${info.hostname}${portSegment}`;
}

export interface ActiveSiteOriginOptions {
  /** Whether the application is running in production mode (`NODE_ENV === 'production'` or `import.meta.env.PROD`). */
  isProduction: boolean;
  /** Configured canonical URL (`CANONICAL_SITE_URL` / `VITE_CANONICAL_SITE_URL` / `PUBLIC_SITE_URL`). */
  configuredUrl?: string | null;
  /** Optional platform-injected hosting URL (`APP_URL`). Ignored if temporary preview/localhost in prod. */
  appUrl?: string | null;
  /** Optional current request or browser origin. */
  requestOrigin?: string | null;
  /** Optional active local server/browser port (used in local dev to adapt if port != 3000). */
  activePort?: number | string | null;
}

/**
 * Resolves the active site origin for canonical tags, OpenGraph, Twitter Cards, and JSON-LD.
 *
 * - In Production: strictly requires a non-local, non-preview HTTPS domain (defaults to
 *   `https://astromilaan.com`). Never leaks localhost or temporary preview hostnames.
 * - In Local Development: uses the configured local development URL (e.g., `http://localhost:3000`)
 *   and automatically detects/adapts to the actual running local port if different from 3000.
 */
export function resolveActiveSiteOrigin(opts: ActiveSiteOriginOptions): string {
  if (opts.isProduction) {
    return resolveProductionSeoOrigin({
      configuredUrl: opts.configuredUrl,
      appUrl: opts.appUrl,
      requestOrigin: opts.requestOrigin,
    });
  }

  // Local Development Mode
  const activePort = parseValidPort(opts.activePort);
  const configured = parseHttpUrl(opts.configuredUrl);

  if (configured && !isTemporaryPreviewHost(configured.hostname)) {
    if (isLocalHostname(configured.hostname)) {
      const configuredPort = parseValidPort(configured.port);
      // If configured with the default local port (3000) or no port, adapt to the actual active port
      if (activePort && (!configuredPort || configuredPort === DEFAULT_LOCAL_PORT) && activePort !== configuredPort) {
        return `http://${configured.hostname}:${activePort}`;
      }
      return configured.origin;
    }
    return configured.origin;
  }

  const req = parseHttpUrl(opts.requestOrigin);
  if (req && isLocalHostname(req.hostname)) {
    const reqPort = parseValidPort(req.port);
    if (activePort && reqPort !== activePort) {
      return `http://${req.hostname}:${activePort}`;
    }
    return req.origin;
  }

  return `http://localhost:${activePort ?? DEFAULT_LOCAL_PORT}`;
}

export interface ProductionSeoOriginOptions {
  /** Optional explicit production site URL (`PRODUCTION_SITE_URL`). */
  productionSiteUrl?: string | null;
  /** Configured canonical URL (`CANONICAL_SITE_URL` / `VITE_CANONICAL_SITE_URL` / `PUBLIC_SITE_URL`). */
  configuredUrl?: string | null;
  /** Optional hosting URL (`APP_URL`). */
  appUrl?: string | null;
  /** Optional request origin. */
  requestOrigin?: string | null;
}

/**
 * Resolves the official HTTPS production origin for production canonicals, `sitemap.xml`,
 * and `robots.txt`. Never returns localhost, HTTP (non-HTTPS), or temporary preview URLs.
 */
export function resolveProductionSeoOrigin(opts: ProductionSeoOriginOptions = {}): string {
  const candidates = [
    opts.productionSiteUrl,
    opts.configuredUrl,
    opts.appUrl,
    opts.requestOrigin,
  ];

  for (const raw of candidates) {
    const parsed = parseHttpUrl(raw);
    if (parsed && !isNonProductionHost(parsed.hostname)) {
      return toHttpsOrigin(parsed);
    }
  }

  return OFFICIAL_PRODUCTION_ORIGIN;
}

/**
 * Normalizes any URL pathname for routing & canonical comparison:
 *  - strips query string and hash
 *  - collapses repeated slashes
 *  - strips trailing slashes for non-root paths
 *  - preserves `/` for the root homepage
 */
export function normalizeRoutePath(pathname: string): string {
  const withoutQuery = pathname.split('?')[0].split('#')[0].trim();
  if (!withoutQuery || withoutQuery === '/') return '/';
  const collapsed = withoutQuery.replace(/\/{2,}/g, '/');
  const ensuredLeading = collapsed.startsWith('/') ? collapsed : `/${collapsed}`;
  const trimmed = ensuredLeading.replace(/\/+$/, '');
  return trimmed || '/';
}

/**
 * Builds an absolute canonical URL from an origin and route path with consistent trailing-slash rules:
 *  - Root homepage: `${origin}/`
 *  - All other routes: `${origin}/normalized/path` (no trailing slash)
 */
export function buildCanonicalUrl(origin: string, routePath: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const normalizedPath = normalizeRoutePath(routePath);
  return normalizedPath === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${normalizedPath}`;
}

/**
 * Builds an absolute asset/image URL (e.g., OpenGraph / Twitter social images).
 */
export function buildAbsoluteAssetUrl(origin: string, assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${cleanOrigin}${cleanPath}`;
}
