/**
 * ASTRO MILAAN — Centralized Client-Side Route SEO Manager
 *
 * Keeps `<title>`, `<meta name="description">`, `<meta name="robots">`, `<link rel="canonical">`,
 * OpenGraph, Twitter Card, and Schema.org JSON-LD 100% synchronized across ALL SPA navigations
 * (Home, Free Kundli, Kundli Matching, Horoscopes, Services, Calculators, Panchang, Astrologers,
 * Live, Store, Matrimonial, Gifts, Games, Admin Panel, Astrologer Portal, and Private Accounts).
 *
 * Uses the exact same centralized `siteConfig` and `seoRegistry` modules as the Express SSR
 * injector so initial SSR HTML and hydrated client state never diverge or create duplicate tags.
 */

import React, { useEffect } from 'react';
import { useApp, buildHoroscopeUrl } from '../../context/AppContext';
import { SITE_BRAND_NAME, resolveActiveSiteOrigin } from '../../config/siteConfig';
import { resolvePageSeo } from '../../config/seoRegistry';
import { NavigationTab } from '../../types';

interface RouteSeoManagerProps {
  isAdminPath: boolean;
}

const TAB_TO_SEO_PATH: Record<NavigationTab, string> = {
  landing: '/',
  matrimonial: '/matrimonial',
  astrology: '/astrology',
  astro_home: '/astrology',
  astrologers: '/astrology/astrologers',
  live_sessions: '/astrology/live',
  astro_store: '/astrology/store',
  gifts: '/gifts',
  games: '/astrology/games',
  // Protected / Private tabs (resolved as noindex in seoRegistry)
  matches: '/matrimonial/matches',
  requests: '/matrimonial/requests',
  shortlist: '/matrimonial/shortlist',
  matrimonial_chats: '/matrimonial/chats',
  account: '/account',
  verification: '/matrimonial/verification',
  astrology_chats: '/astrology/chats',
  my_consultations: '/astrology/my-consultations',
  astro_account: '/astrology/account',
  astrologer_workspace: '/astrologer/dashboard',
};

function upsertSingleMeta(attr: 'name' | 'property', key: string, content: string): void {
  const existing = Array.from(
    document.querySelectorAll(`meta[${attr}="${key}"]`)
  ) as HTMLMetaElement[];
  existing.slice(1).forEach(dup => dup.remove());
  let el = existing[0] ?? null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  document.querySelectorAll(`meta[${attr}="${key}"]`).forEach(el => el.remove());
}

export const RouteSeoManager: React.FC<RouteSeoManagerProps> = ({ isAdminPath }) => {
  const {
    currentTab,
    activeAstroSubPage,
    horoscopeRoute,
    compatibilityRoute,
    tarotRoute,
    activeGameSlug,
    astrologerRoute,
  } = useApp();

  // Derive the authoritative logical pathname for the active screen
  let activePath = '/';
  if (isAdminPath) {
    activePath = typeof window !== 'undefined' ? window.location.pathname : '/admin';
  } else if (astrologerRoute !== null) {
    activePath = astrologerRoute;
  } else if (currentTab === 'games') {
    activePath = activeGameSlug ? `/astrology/games/${activeGameSlug}` : '/astrology/games';
  } else if (
    (currentTab === 'astrology' || currentTab === 'astro_home') &&
    tarotRoute.isActive
  ) {
    activePath = tarotRoute.rawPath;
  } else if (
    (currentTab === 'astrology' || currentTab === 'astro_home') &&
    compatibilityRoute.isActive
  ) {
    activePath = compatibilityRoute.rawPath;
  } else if (
    (currentTab === 'astrology' || currentTab === 'astro_home') &&
    horoscopeRoute.isActive
  ) {
    activePath = buildHoroscopeUrl(horoscopeRoute).split('?')[0];
  } else if (
    (currentTab === 'astrology' || currentTab === 'astro_home') &&
    activeAstroSubPage
  ) {
    activePath = `/astrology/services/${activeAstroSubPage.slug}`;
  } else {
    activePath = TAB_TO_SEO_PATH[currentTab] ?? '/';
  }

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const origin = resolveActiveSiteOrigin({
      isProduction: import.meta.env.PROD,
      configuredUrl: import.meta.env.VITE_CANONICAL_SITE_URL,
      requestOrigin: window.location.origin,
      activePort: window.location.port || undefined,
    });

    const seo = resolvePageSeo(activePath, origin);

    document.title = seo.title;
    upsertSingleMeta('name', 'description', seo.description);
    upsertSingleMeta('name', 'robots', seo.robots);

    // Deduplicate any pre-existing <link rel="canonical"> elements
    const canonicals = Array.from(
      document.querySelectorAll('link[rel="canonical"]')
    ) as HTMLLinkElement[];

    if (seo.indexable && seo.canonicalUrl) {
      canonicals.slice(1).forEach(dup => dup.remove());
      let canonicalEl = canonicals[0] ?? null;
      if (!canonicalEl) {
        canonicalEl = document.createElement('link');
        canonicalEl.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalEl);
      }
      canonicalEl.setAttribute('href', seo.canonicalUrl);

      upsertSingleMeta('property', 'og:type', seo.ogType);
      upsertSingleMeta('property', 'og:site_name', SITE_BRAND_NAME);
      upsertSingleMeta('property', 'og:title', seo.title);
      upsertSingleMeta('property', 'og:description', seo.description);
      upsertSingleMeta('property', 'og:url', seo.canonicalUrl);
      upsertSingleMeta('property', 'og:image', seo.ogImageUrl);
      upsertSingleMeta('name', 'twitter:card', 'summary_large_image');
      upsertSingleMeta('name', 'twitter:title', seo.title);
      upsertSingleMeta('name', 'twitter:description', seo.description);
      upsertSingleMeta('name', 'twitter:image', seo.ogImageUrl);

      // Remove any legacy matching-specific JSON-LD tags so only ONE unified JSON-LD exists
      document.getElementById('astromilaan-kundli-matching-jsonld')?.remove();
      document.getElementById('astromilaan-kundli-matching-jsonld-ssr')?.remove();

      if (seo.jsonLd) {
        let ldScript = document.getElementById('astromilaan-seo-jsonld') as HTMLScriptElement | null;
        if (!ldScript) {
          ldScript = document.createElement('script');
          ldScript.type = 'application/ld+json';
          ldScript.id = 'astromilaan-seo-jsonld';
          document.head.appendChild(ldScript);
        }
        ldScript.text = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');
      } else {
        document.getElementById('astromilaan-seo-jsonld')?.remove();
      }
    } else {
      // Private / Admin / Portal routes: remove canonical, social URL, and public JSON-LD
      canonicals.forEach(el => el.remove());
      removeMeta('property', 'og:url');
      removeMeta('property', 'og:image');
      removeMeta('name', 'twitter:image');
      document.getElementById('astromilaan-seo-jsonld')?.remove();
      document.getElementById('astromilaan-kundli-matching-jsonld')?.remove();
      document.getElementById('astromilaan-kundli-matching-jsonld-ssr')?.remove();
    }
  }, [activePath]);

  return null;
};
