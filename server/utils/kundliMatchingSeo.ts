/**
 * ASTRO MILAAN — Kundli Matching SSR SEO Compatibility Wrapper
 *
 * Delegates directly to the centralized `server/utils/siteSeo.ts` and
 * `src/utils/kundli/matchingSeoConfig.ts` modules so there is zero duplicated
 * HTML injection or canonical URL logic.
 */

import {
  KUNDLI_MATCHING_SEO_PATHS,
  KUNDLI_MATCHING_SEO_TITLE,
  KUNDLI_MATCHING_SEO_DESCRIPTION,
  KUNDLI_MATCHING_CANONICAL_PATH,
  isKundliMatchingSeoPath,
} from '../../src/utils/kundli/matchingSeoConfig';
import {
  ServerSeoRequestLike,
  injectSiteSeoHtml,
  resolveServerProductionSeoOrigin,
} from './siteSeo';

export {
  KUNDLI_MATCHING_SEO_PATHS,
  KUNDLI_MATCHING_SEO_TITLE,
  KUNDLI_MATCHING_SEO_DESCRIPTION,
  KUNDLI_MATCHING_CANONICAL_PATH,
  isKundliMatchingSeoPath,
};

export type RequestHostLike = ServerSeoRequestLike;

export function resolveKundliMatchingOrigin(req?: RequestHostLike): string {
  return resolveServerProductionSeoOrigin({ req });
}

export function injectKundliMatchingSeoHtml(html: string, req?: RequestHostLike): string {
  const { html: out } = injectSiteSeoHtml(html, KUNDLI_MATCHING_CANONICAL_PATH, {
    req,
    isProduction: true,
    jsonLdScriptId: 'astromilaan-kundli-matching-jsonld-ssr',
  });
  return out;
}
