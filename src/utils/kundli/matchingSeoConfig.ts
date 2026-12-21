/**
 * ASTRO MILAAN — Kundli Matching SEO Compatibility Wrapper
 *
 * Delegates all canonical URL resolution, alias detection, non-production host guards,
 * and Schema.org JSON-LD generation directly to the centralized application-wide
 * `src/config/siteConfig.ts` and `src/config/seoRegistry.ts` modules.
 */

import {
  OFFICIAL_PRODUCTION_ORIGIN,
  isNonProductionHost,
  resolveProductionSeoOrigin,
} from '../../config/siteConfig';
import { resolvePageSeo } from '../../config/seoRegistry';

export const KUNDLI_MATCHING_CANONICAL_PATH = '/astrology/services/kundli-matching' as const;

export const KUNDLI_MATCHING_ALIAS_PATHS = [
  '/astrology/services/kundli-matching',
  '/astrology/kundli-matching',
  '/kundli-matching',
] as const;

export const KUNDLI_MATCHING_SEO_PATHS = new Set<string>(KUNDLI_MATCHING_ALIAS_PATHS);

export const DEFAULT_PRODUCTION_SITE_ORIGIN = OFFICIAL_PRODUCTION_ORIGIN;

export const KUNDLI_MATCHING_OG_IMAGE_PATH = '/images/kundli_matching_hero_1796381198297.jpg';

export const KUNDLI_MATCHING_SEO_TITLE =
  'Free Kundli Matching Online – 36 Guna Milan & Ashtakoota | Astro Milaan';

export const KUNDLI_MATCHING_SEO_DESCRIPTION =
  'Check free online Kundli Matching (Kundli Milan) for marriage with 36-point Ashtakoota Guna Milan, Lagna & Moon Manglik, Nadi and Bhakoot checks, D1 & D9 charts, and Unicode PDF.';

export { isNonProductionHost };

export function normalizePathname(pathname: string): string {
  const withoutQuery = pathname.split('?')[0].split('#')[0];
  const trimmed = withoutQuery.trim().toLowerCase().replace(/\/+$/, '');
  return trimmed || '/';
}

export function isKundliMatchingSeoPath(pathname: string): boolean {
  return KUNDLI_MATCHING_SEO_PATHS.has(normalizePathname(pathname));
}

export interface CanonicalOriginOptions {
  explicitSiteUrl?: string | null;
  appUrl?: string | null;
  requestOrigin?: string | null;
}

/**
 * Resolves the production canonical site origin via the centralized `siteConfig` helper.
 */
export function resolveCanonicalSiteOrigin(opts: CanonicalOriginOptions = {}): string {
  return resolveProductionSeoOrigin({
    configuredUrl: opts.explicitSiteUrl,
    appUrl: opts.appUrl,
    requestOrigin: opts.requestOrigin,
  });
}

export interface KundliMatchingSeoData {
  origin: string;
  canonicalUrl: string;
  ogImageUrl: string;
  title: string;
  description: string;
  jsonLd: Record<string, unknown>;
}

export function buildKundliMatchingSeoData(origin: string): KundliMatchingSeoData {
  const page = resolvePageSeo(KUNDLI_MATCHING_CANONICAL_PATH, origin);
  return {
    origin: page.origin,
    canonicalUrl: page.canonicalUrl,
    ogImageUrl: page.ogImageUrl,
    title: page.title,
    description: page.description,
    jsonLd: (page.jsonLd ?? {}) as Record<string, unknown>,
  };
}
