/**
 * ASTRO MILAAN — Centralized Full-Site SEO Registry, Canonical Map, Redirect Aliases,
 * Private Noindex Rules, Sitemap Source, and Schema.org JSON-LD Builder.
 *
 * Consumed identically by:
 *  - Express SSR HTML metadata injector (`server/utils/siteSeo.ts`)
 *  - Dynamic `/sitemap.xml` & `/robots.txt` endpoints (`server/routes/seoRoutes.ts`)
 *  - Client-side SPA route metadata synchronizer (`src/components/common/RouteSeoManager.tsx`)
 *  - Kundli Matching compatibility re-export (`src/utils/kundli/matchingSeoConfig.ts`)
 */

import { ALL_ASTRO_SUBPAGES, getAstroSubPageBySlug } from '../data/astrologyNavData';
import { ZODIAC_SIGNS, isValidZodiacSign } from '../data/horoscopeData';
import { KUNDLI_MATCHING_FAQS } from '../data/kundliMatchingContent';
import { CHOGHADIYA_FAQS } from '../data/choghadiyaContent';
import { RAHU_KAAL_FAQS } from '../data/rahuKaalContent';
import { TODAY_TITHI_FAQS } from '../data/todayTithiContent';
import { TODAY_VAAR_FAQS } from '../data/todayVaarContent';
import { SHUBH_MUHURAT_FAQS } from '../data/shubhMuhuratContent';
import { NUMEROLOGY_FAQS } from '../data/numerology/numerologyData';
import { getCalculatorMetaBySlug } from '../data/calculators';
import {
  ALL_COMPATIBILITY_SLUGS,
  COMPATIBILITY_HERO_IMAGE,
  COMPATIBILITY_LANDING_FAQS,
  getZodiacCompatibilityProfile,
  parseCompatibilityPath,
} from '../data/zodiacCompatibilityData';
import { calculateSunSignCompatibility } from '../utils/zodiacCompatibilityEngine';
import {
  ALL_TAROT_SLUGS,
  TAROT_ARTWORK_PATHS,
  TAROT_LANDING_FAQS,
  getTarotCardBySlug,
  parseTarotPath,
} from '../data/tarotCardData';
import {
  SITE_BRAND_NAME,
  SITE_DEFAULT_OG_IMAGE_PATH,
  SITE_LOGO_PATH,
  buildAbsoluteAssetUrl,
  buildCanonicalUrl,
  normalizeRoutePath,
} from './siteConfig';

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

export interface FaqSchemaEntry {
  question: string;
  answer: string;
}

export interface ResolvedPageSeo {
  /** Normalized canonical route path (e.g. '/', '/astrology/services/kundli-matching'). */
  canonicalPath: string;
  /** Full absolute canonical URL (empty string for non-indexable private routes). */
  canonicalUrl: string;
  /** Active site origin used to build absolute URLs. */
  origin: string;
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, nofollow, noarchive';
  indexable: boolean;
  ogType: 'website' | 'article';
  ogImageUrl: string;
  breadcrumbs: BreadcrumbEntry[];
  /** Schema.org JSON-LD graph (null on private/noindex routes). */
  jsonLd: Record<string, unknown> | null;
}

export interface SitemapEntry {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

/**
 * Known public URL aliases that permanently redirect (HTTP 301) to their single canonical route.
 * Keys are lowercase normalized paths without trailing slashes.
 */
export const CANONICAL_REDIRECT_ALIASES: Record<string, string> = {
  '/home': '/',
  '/kundli-matching': '/astrology/services/kundli-matching',
  '/astrology/kundli-matching': '/astrology/services/kundli-matching',
  '/free-kundli': '/astrology/services/free-kundli',
  '/astrology/free-kundli': '/astrology/services/free-kundli',
  '/horoscope': '/astrology/horoscope/daily/aries',
  '/astrology/horoscope': '/astrology/horoscope/daily/aries',
  '/astrology/services/daily-horoscope': '/astrology/horoscope/daily/aries',
  '/astrology/services/tomorrows-horoscope': '/astrology/horoscope/tomorrow/aries',
  '/astrology/services/yesterdays-horoscope': '/astrology/horoscope/yesterday/aries',
  '/astrology/services/weekly-horoscope': '/astrology/horoscope/weekly/aries',
  '/astrology/services/monthly-horoscope': '/astrology/horoscope/monthly/aries',
  '/astrology/services/yearly-horoscope': '/astrology/horoscope/yearly/aries',
  '/astrology/services/compatibility': '/compatibility',
  '/astrology/compatibility': '/compatibility',
  '/astrology/services/tarot': '/tarot',
  '/astrology/tarot': '/tarot',
  '/numerology': '/astrology/services/numerology',
  '/astrology/services/panchang-numerology': '/astrology/services/numerology',
};

/**
 * Route prefixes strictly protected from search-engine indexing (noindex + robots.txt Disallow).
 */
export const PRIVATE_ROUTE_PREFIXES: readonly string[] = [
  '/admin',
  '/astrologer',
  '/account',
  '/dashboard',
  '/login',
  '/register',
  '/signup',
  '/profile',
  '/checkout',
  '/cart',
  '/verification',
  '/astrology/account',
  '/astrology/chats',
  '/astrology/my-consultations',
  '/matrimonial/matches',
  '/matrimonial/requests',
  '/matrimonial/shortlist',
  '/matrimonial/chats',
  '/matrimonial/account',
  '/matrimonial/verification',
];

const GENERAL_ASTROLOGY_FAQS: FaqSchemaEntry[] = [
  {
    question: 'Are ASTRO MILAAN Free Kundli and Kundli Matching calculations based on Vedic Lahiri Ayanamsha?',
    answer:
      'Yes. ASTRO MILAAN computes sidereal planetary positions using Lahiri Chitrapaksha Ayanamsha with historical IANA timezone resolution for both Free Janam Kundli and 36-point Ashtakoota Kundli Matching.',
  },
  {
    question: 'Do ASTRO MILAAN astrologers follow a non-superstitious consultation policy?',
    answer:
      'Yes. Every verified astrologer on ASTRO MILAAN adheres to our non-superstitious ethical charter that prohibits fear-based predictions and mandatory remedies.',
  },
  {
    question: 'Is my birth chart data kept confidential on ASTRO MILAAN?',
    answer:
      'Yes. Guest Free Kundli and Kundli Matching calculations are processed statelessly, and consultation transcripts remain strictly confidential without third-party data resale.',
  },
];

export function isPrivateOrNonIndexablePath(pathname: string): boolean {
  const normalized = normalizeRoutePath(pathname).toLowerCase();
  if (normalized.startsWith('/api')) return true;
  if (normalized.startsWith('/compatibility/')) {
    const parsedCompat = parseCompatibilityPath(normalized);
    if (parsedCompat.mode === 'invalid') return true;
  }
  if (normalized.startsWith('/tarot/')) {
    const parsedTarot = parseTarotPath(normalized);
    if (parsedTarot.view === 'invalid') return true;
  }
  return PRIVATE_ROUTE_PREFIXES.some(
    prefix => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/**
 * Resolves a redirect target if the requested pathname is a known alias, has uppercase letters
 * in a public route, or carries an unnecessary trailing slash on a non-root route.
 * Returns null if the pathname is already in clean canonical form.
 */
export function resolveCanonicalRedirectTarget(pathname: string): string | null {
  if (!pathname || pathname === '/') return null;

  const withoutQuery = pathname.split('?')[0].split('#')[0];
  // Never redirect API, static files, Vite internal paths, or assets with file extensions
  if (
    withoutQuery.startsWith('/api') ||
    withoutQuery.startsWith('/images/') ||
    withoutQuery.startsWith('/assets/') ||
    withoutQuery.startsWith('/src/') ||
    withoutQuery.startsWith('/@') ||
    withoutQuery.startsWith('/node_modules/') ||
    /\.[a-z0-9]{2,6}$/i.test(withoutQuery)
  ) {
    return null;
  }

  const normalized = normalizeRoutePath(withoutQuery);
  const lowerNormalized = normalized.toLowerCase();

  // 1. Explicit alias redirect (e.g., /kundli-matching -> /astrology/services/kundli-matching)
  const aliasTarget = CANONICAL_REDIRECT_ALIASES[lowerNormalized];
  if (aliasTarget && aliasTarget !== withoutQuery) {
    return aliasTarget;
  }

  // 2. Trailing slash or mixed-case normalization on public routes
  if (!isPrivateOrNonIndexablePath(lowerNormalized)) {
    if (withoutQuery !== lowerNormalized) {
      return lowerNormalized;
    }
  }

  return null;
}

const HOROSCOPE_PERIOD_LABELS: Record<string, { label: string; descPrefix: string }> = {
  daily: {
    label: 'Daily Horoscope',
    descPrefix: 'Read today’s Vedic planetary transit forecast and practical guidance',
  },
  tomorrow: {
    label: 'Tomorrow’s Horoscope',
    descPrefix: 'Preview tomorrow’s lunar Nakshatra and planetary transit forecast',
  },
  yesterday: {
    label: 'Yesterday’s Horoscope',
    descPrefix: 'Review yesterday’s celestial transits and reflective astrological themes',
  },
  weekly: {
    label: 'Weekly Horoscope',
    descPrefix: 'Explore a seven-day Vedic Rashi forecast for career, relationships, and wellbeing',
  },
  monthly: {
    label: 'Monthly Horoscope',
    descPrefix: 'Read the full monthly planetary ingress, retrograde, and Rashi guidance',
  },
  yearly: {
    label: 'Yearly Horoscope',
    descPrefix: 'Explore annual Jupiter, Saturn, and Rahu-Ketu transit guidance',
  },
};

function buildOrganizationSchema(origin: string) {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return {
    '@type': 'Organization',
    '@id': `${cleanOrigin}/#organization`,
    name: SITE_BRAND_NAME,
    url: `${cleanOrigin}/`,
    logo: {
      '@type': 'ImageObject',
      url: buildAbsoluteAssetUrl(cleanOrigin, SITE_LOGO_PATH),
    },
    description:
      'ASTRO MILAAN unifies traditional Vedic astrology tools (Free Janam Kundli, 36-Guna Kundli Matching, Horoscopes, Panchang, and verified astrologer consultations) with thoughtful matrimonial matchmaking.',
  };
}

function buildWebSiteSchema(origin: string) {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return {
    '@type': 'WebSite',
    '@id': `${cleanOrigin}/#website`,
    url: `${cleanOrigin}/`,
    name: SITE_BRAND_NAME,
    publisher: { '@id': `${cleanOrigin}/#organization` },
    inLanguage: 'en',
  };
}

function buildBreadcrumbSchema(origin: string, canonicalUrl: string, items: BreadcrumbEntry[]) {
  if (items.length === 0) return null;
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: items.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: buildCanonicalUrl(origin, crumb.path),
    })),
  };
}

function buildFaqSchema(canonicalUrl: string, faqs: FaqSchemaEntry[]) {
  if (faqs.length === 0) return null;
  return {
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}#faq`,
    mainEntity: faqs.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

interface PageMetaSpec {
  canonicalPath: string;
  title: string;
  description: string;
  ogType?: 'website' | 'article';
  ogImagePath?: string;
  breadcrumbs: BreadcrumbEntry[];
  faqs?: FaqSchemaEntry[];
  includeWebSite?: boolean;
  webApplicationName?: string;
}

function resolvePublicPageSpec(pathname: string): PageMetaSpec {
  const rawNormalized = normalizeRoutePath(pathname).toLowerCase();
  const resolvedPath = CANONICAL_REDIRECT_ALIASES[rawNormalized] ?? rawNormalized;

  // 1. Home Page
  if (resolvedPath === '/') {
    return {
      canonicalPath: '/',
      title: 'ASTRO MILAAN – Vedic Astrology, Free Kundli & Matchmaking',
      description:
        'Explore Free Janam Kundli, 36-point Kundli Matching, daily Vedic horoscopes, Panchang, verified astrologer consultations, and trusted matrimonial matchmaking on ASTRO MILAAN.',
      ogImagePath: '/images/astrology_hero_1792255716207.jpg',
      breadcrumbs: [],
      includeWebSite: true,
    };
  }

  // 2. Core Public Section Hubs
  if (resolvedPath === '/astrology') {
    return {
      canonicalPath: '/astrology',
      title: 'Vedic Astrology Services, Horoscopes & Consultations | Astro Milaan',
      description:
        'Access Free Kundli, Ashtakoota Kundli Matching, daily & yearly horoscopes, Vedic calculators, Panchang timings, and consultations with verified astrologers.',
      ogImagePath: '/images/astrology_hero_1792255716207.jpg',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
      ],
      includeWebSite: true,
    };
  }

  if (resolvedPath === '/matrimonial') {
    return {
      canonicalPath: '/matrimonial',
      title: 'Trusted Matrimonial Matchmaking & Partner Discovery | Astro Milaan',
      description:
        'Discover verified life-partner profiles with thoughtful family values, private communication controls, and integrated Vedic Kundli compatibility on ASTRO MILAAN.',
      ogImagePath: '/images/matrimonial_hero_1792255714608.jpg',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Matrimonial', path: '/matrimonial' },
      ],
    };
  }

  if (resolvedPath === '/astrology/astrologers') {
    return {
      canonicalPath: '/astrology/astrologers',
      title: 'Consult Verified Vedic Astrologers Online – Chat & Call | Astro Milaan',
      description:
        'Connect with verified Parashari, KP, and Jaimini Vedic astrologers for grounded, non-superstitious guidance on marriage, career, and life transitions.',
      ogImagePath: '/images/astro_consult_study_1792327374963.jpg',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Astrologers', path: '/astrology/astrologers' },
      ],
    };
  }

  if (resolvedPath === '/astrology/live') {
    return {
      canonicalPath: '/astrology/live',
      title: 'Live Vedic Astrology Sessions & Interactive Q&A | Astro Milaan',
      description:
        'Join live interactive Vedic astrology sessions, transit briefings, and Q&A broadcasts hosted by verified ASTRO MILAAN scholars.',
      ogImagePath: '/images/astro_live_session_1792327391575.jpg',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Live Sessions', path: '/astrology/live' },
      ],
    };
  }

  if (resolvedPath === '/astrology/store') {
    return {
      canonicalPath: '/astrology/store',
      title: 'Authentic Gemstones, Rudraksha & Spiritual Store | Astro Milaan',
      description:
        'Browse lab-certified gemstones, authentic Rudraksha malas, yantras, and mindful spiritual essentials curated by ASTRO MILAAN.',
      ogImagePath: '/images/astro_gemstone_plate_1792255854529.jpg',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Astrology Store', path: '/astrology/store' },
      ],
    };
  }

  if (resolvedPath === '/gifts') {
    return {
      canonicalPath: '/gifts',
      title: 'Thoughtful Matrimonial Gifts & Celebration Hampers | Astro Milaan',
      description:
        'Send curated celebration hampers, floral arrangements, and meaningful milestone gifts for families and prospective matches through ASTRO MILAAN.',
      ogImagePath: '/images/gift_luxury_hamper_1792329767527.jpg',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Gifts Store', path: '/gifts' },
      ],
    };
  }

  if (resolvedPath === '/astrology/games') {
    return {
      canonicalPath: '/astrology/games',
      title: 'Interactive Astrology Games & Zodiac Experiences | Astro Milaan',
      description:
        'Explore playful zodiac experiences, love compatibility insights, and interactive celestial discovery tools on ASTRO MILAAN.',
      ogImagePath: '/images/horoscope_sun_moon_hero.png',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Astrology Games', path: '/astrology/games' },
      ],
    };
  }

  if (resolvedPath === '/astrology/games/love-compatibility') {
    return {
      canonicalPath: '/astrology/games/love-compatibility',
      title: 'Zodiac Love Compatibility Explorer | Astro Milaan',
      description:
        'Explore elemental and zodiac love compatibility dynamics across all twelve signs with ASTRO MILAAN’s interactive compatibility tool.',
      ogImagePath: '/images/horoscope_sun_moon_hero.png',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Astrology Games', path: '/astrology/games' },
        { name: 'Love Compatibility', path: '/astrology/games/love-compatibility' },
      ],
    };
  }

  // 3. Dedicated Flagship Tools: Free Kundli & Kundli Matching
  if (resolvedPath === '/astrology/services/free-kundli') {
    return {
      canonicalPath: '/astrology/services/free-kundli',
      title: 'Free Janam Kundli Online – D1–D60 Charts, Dasha & PDF | Astro Milaan',
      description:
        'Generate your free Vedic Janam Kundli online with Lahiri Ayanamsha, North & South Indian D1–D60 charts, Ashtakvarga, KP Bhav Chalit, Vimshottari Dasha, and Unicode PDF.',
      ogImagePath: '/images/astro_milaan_zodiac_wheel.png',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Free Kundli', path: '/astrology/services/free-kundli' },
      ],
      webApplicationName: 'ASTRO MILAAN Free Janam Kundli Generator',
    };
  }

  if (resolvedPath === '/astrology/services/kundli-matching') {
    return {
      canonicalPath: '/astrology/services/kundli-matching',
      title: 'Free Kundli Matching Online – 36 Guna Milan & Ashtakoota | Astro Milaan',
      description:
        'Check free online Kundli Matching (Kundli Milan) for marriage with 36-point Ashtakoota Guna Milan, Lagna & Moon Manglik, Nadi and Bhakoot checks, D1 & D9 charts, and Unicode PDF.',
      ogImagePath: '/images/kundli_matching_hero_1796381198297.jpg',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Kundli Matching', path: '/astrology/services/kundli-matching' },
      ],
      faqs: KUNDLI_MATCHING_FAQS.map(item => ({
        question: item.question,
        answer: item.answer,
      })),
      webApplicationName: 'ASTRO MILAAN Free Kundli Matching (Ashtakoota Guna Milan)',
    };
  }

  // 3B. Zodiac Compatibility Hub (/compatibility), 12 Sign Pages (/compatibility/:sign), & 144 Pair Pages (/compatibility/:s1/:s2)
  const compatParsed = parseCompatibilityPath(resolvedPath);
  if (compatParsed.isActive) {
    if (compatParsed.mode === 'landing') {
      return {
        canonicalPath: '/compatibility',
        title: 'Compatibility With Zodiac Signs – Love & Vedic Match | Astro Milaan',
        description:
          'Check instant zodiac love compatibility across all 144 sign combinations with optional personalized Vedic Moon sign and planetary insights on ASTRO MILAAN.',
        ogImagePath: COMPATIBILITY_HERO_IMAGE,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Compatibility', path: '/compatibility' },
        ],
        faqs: COMPATIBILITY_LANDING_FAQS.map(f => ({
          question: f.question,
          answer: f.answer,
        })),
        webApplicationName: 'ASTRO MILAAN Zodiac Compatibility & Hybrid Vedic Insights',
      };
    }

    if (compatParsed.mode === 'sign' && compatParsed.sign1) {
      const signMeta = getZodiacCompatibilityProfile(compatParsed.sign1);
      const canonicalPath = `/compatibility/${signMeta.slug}`;
      return {
        canonicalPath,
        title: signMeta.seoTitle,
        description: signMeta.seoDescription,
        ogImagePath: COMPATIBILITY_HERO_IMAGE,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Compatibility', path: '/compatibility' },
          { name: `${signMeta.name} Compatibility`, path: canonicalPath },
        ],
        faqs: signMeta.faqs.map(f => ({
          question: f.question,
          answer: f.answer,
        })),
      };
    }

    if (compatParsed.mode === 'pair' && compatParsed.sign1 && compatParsed.sign2) {
      const pair = calculateSunSignCompatibility(compatParsed.sign1, compatParsed.sign2);
      const canonicalPath = `/compatibility/${pair.sign1.slug}/${pair.sign2.slug}`;
      return {
        canonicalPath,
        title: pair.seoTitle,
        description: pair.seoDescription,
        ogType: 'article',
        ogImagePath: COMPATIBILITY_HERO_IMAGE,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Compatibility', path: '/compatibility' },
          { name: pair.sign1.name, path: `/compatibility/${pair.sign1.slug}` },
          { name: `${pair.sign1.name} & ${pair.sign2.name}`, path: canonicalPath },
        ],
        faqs: pair.faqs.map(f => ({
          question: f.question,
          answer: f.answer,
        })),
      };
    }
  }

  // 3C. Tarot Card Reading Module (`/tarot`, 4 reading spreads, `/tarot/cards`, & all 78 `/tarot/cards/:slug`)
  const tarotParsed = parseTarotPath(resolvedPath);
  if (tarotParsed.isActive) {
    if (tarotParsed.view === 'landing') {
      return {
        canonicalPath: '/tarot',
        title: 'Tarot Card Reading Online – Free 78-Card Spreads & Meanings | Astro Milaan',
        description:
          'Take a free online Tarot Card Reading with ASTRO MILAAN’s full 78-card deck. Explore One Card, Three Card Past-Present-Future, Love Reading, Yes/No Tarot, and all 78 card meanings.',
        ogImagePath: TAROT_ARTWORK_PATHS.heroBanner,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Tarot Card Reading', path: '/tarot' },
        ],
        faqs: TAROT_LANDING_FAQS.map(f => ({
          question: f.question,
          answer: f.answer,
        })),
        webApplicationName: 'ASTRO MILAAN Free 78-Card Tarot Reading',
      };
    }

    if (tarotParsed.view === 'one-card') {
      return {
        canonicalPath: '/tarot/one-card-reading',
        title: 'One Card Tarot Reading Free – Daily Clarity & Guidance | Astro Milaan',
        description:
          'Draw a single card from the shuffled 78-card Tarot deck for immediate upright or reversed reflection across love, career, finances, and personal growth on ASTRO MILAAN.',
        ogImagePath: TAROT_ARTWORK_PATHS.oneCard,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Tarot', path: '/tarot' },
          { name: 'One Card Reading', path: '/tarot/one-card-reading' },
        ],
        webApplicationName: 'ASTRO MILAAN One Card Tarot Reading',
      };
    }

    if (tarotParsed.view === 'three-card') {
      return {
        canonicalPath: '/tarot/three-card-reading',
        title: 'Three Card Tarot Reading – Past, Present & Future Spread | Astro Milaan',
        description:
          'Explore your Past, Present, and Future trajectory through a free three-card Tarot spread drawn without duplicates from the complete 78-card deck on ASTRO MILAAN.',
        ogImagePath: TAROT_ARTWORK_PATHS.threeCard,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Tarot', path: '/tarot' },
          { name: 'Three Card Reading', path: '/tarot/three-card-reading' },
        ],
        webApplicationName: 'ASTRO MILAAN Three Card Tarot Reading',
      };
    }

    if (tarotParsed.view === 'love') {
      return {
        canonicalPath: '/tarot/love-reading',
        title: 'Love Tarot Card Reading Free – Emotional & Relationship Clarity | Astro Milaan',
        description:
          'Draw a three-card Love Tarot spread for emotional energy, relationship dynamics, and grounded communication guidance across seven relationship themes on ASTRO MILAAN.',
        ogImagePath: TAROT_ARTWORK_PATHS.loveReading,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Tarot', path: '/tarot' },
          { name: 'Love Card Reading', path: '/tarot/love-reading' },
        ],
        webApplicationName: 'ASTRO MILAAN Love Tarot Reading',
      };
    }

    if (tarotParsed.view === 'yes-no') {
      return {
        canonicalPath: '/tarot/yes-no-reading',
        title: 'Yes or No Tarot Reading Free – 78-Card Curated Matrix | Astro Milaan',
        description:
          'Ask a direct question and draw one Tarot card backed by ASTRO MILAAN’s transparent 78-card Yes, No, Maybe/Wait, and Reflect Further framework.',
        ogImagePath: TAROT_ARTWORK_PATHS.yesNo,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Tarot', path: '/tarot' },
          { name: 'Yes/No Reading', path: '/tarot/yes-no-reading' },
        ],
        webApplicationName: 'ASTRO MILAAN Yes/No Tarot Reading',
      };
    }

    if (tarotParsed.view === 'library') {
      return {
        canonicalPath: '/tarot/cards',
        title: 'All 78 Tarot Cards List & Meanings – Major & Minor Arcana | Astro Milaan',
        description:
          'Browse all 78 Tarot cards across the 22 Major Arcana and 56 Minor Arcana (Wands, Cups, Swords, Pentacles) with symbolism, upright, reversed, love, career, and Yes/No meanings.',
        ogImagePath: TAROT_ARTWORK_PATHS.heroBanner,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: 'Tarot', path: '/tarot' },
          { name: 'All 78 Tarot Cards', path: '/tarot/cards' },
        ],
      };
    }

    if (tarotParsed.view === 'card-detail' && tarotParsed.cardSlug) {
      const card = getTarotCardBySlug(tarotParsed.cardSlug);
      if (card) {
        const canonicalPath = `/tarot/cards/${card.slug}`;
        return {
          canonicalPath,
          title: `${card.name} Tarot Card Meaning – Upright, Reversed, Love & Yes/No | Astro Milaan`,
          description: `Discover ${card.name} (${card.suit ? `Suit of ${card.suit}, ${card.element} Element` : `Major Arcana ${card.romanNumeral}`}) Tarot card meaning: symbolism, upright and reversed guidance, love, career, finances, and curated Yes/No outcome.`,
          ogType: 'article',
          ogImagePath: TAROT_ARTWORK_PATHS.heroBanner,
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Astrology', path: '/astrology' },
            { name: 'Tarot', path: '/tarot' },
            { name: 'All 78 Tarot Cards', path: '/tarot/cards' },
            { name: card.name, path: canonicalPath },
          ],
          faqs: card.faqs.map(f => ({
            question: f.question,
            answer: f.answer,
          })),
        };
      }
    }
  }

  // 4. Horoscope Pages (/astrology/horoscope/signs and /astrology/horoscope/:period/:sign)
  if (resolvedPath === '/astrology/horoscope/signs') {
    return {
      canonicalPath: '/astrology/horoscope/signs',
      title: 'All 12 Zodiac Signs (Rashi) Traits & Horoscopes | Astro Milaan',
      description:
        'Explore Vedic Rashi traits, ruling planets, elements, and daily, weekly, monthly, and yearly horoscopes for all 12 zodiac signs on ASTRO MILAAN.',
      ogImagePath: '/images/horoscope_sun_moon_hero.png',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Zodiac Signs', path: '/astrology/horoscope/signs' },
      ],
    };
  }

  if (resolvedPath.startsWith('/astrology/horoscope/')) {
    const segs = resolvedPath.replace(/^\/astrology\/horoscope\//, '').split('/').filter(Boolean);
    const periodKey = segs[0] || 'daily';
    const signSlug = segs[1] || (isValidZodiacSign(periodKey) ? periodKey : 'aries');
    const normalizedPeriod = HOROSCOPE_PERIOD_LABELS[periodKey] ? periodKey : 'daily';
    const validSign = isValidZodiacSign(signSlug) ? signSlug : 'aries';
    const signMeta = ZODIAC_SIGNS.find(s => s.slug === validSign) ?? ZODIAC_SIGNS[0];
    const periodInfo = HOROSCOPE_PERIOD_LABELS[normalizedPeriod];
    const canonicalPath = `/astrology/horoscope/${normalizedPeriod}/${validSign}`;

    return {
      canonicalPath,
      title: `${signMeta.name} (${signMeta.sanskritName}) ${periodInfo.label} | Astro Milaan`,
      description: `${periodInfo.descPrefix} for ${signMeta.name} (${signMeta.sanskritName}, ${signMeta.dateRange}) — ruled by ${signMeta.rulingPlanet}.`,
      ogImagePath: '/images/horoscope_sun_moon_hero.png',
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Astrology', path: '/astrology' },
        { name: 'Horoscopes', path: '/astrology/horoscope/signs' },
        { name: `${signMeta.name} ${periodInfo.label}`, path: canonicalPath },
      ],
    };
  }

  // 5. All Other Astrology Services, Calculators, Panchang, About, FAQs & Policies
  if (resolvedPath.startsWith('/astrology/services/')) {
    const slug = resolvedPath.replace(/^\/astrology\/services\//, '').split('/')[0] || '';
    const subPage = getAstroSubPageBySlug(slug);
    if (subPage) {
      const canonicalPath = `/astrology/services/${subPage.slug}`;
      if (subPage.slug === 'today-panchang') {
        return {
          canonicalPath,
          title: 'Today Panchang (Panchangam) – Live Tithi, Nakshatra, Rahu Kaal & Muhurat | Astro Milaan',
          description:
            'Automatic location-based Today Panchang (Panchangam) with exact Tithi, Vaar, Nakshatra, Yoga, Karana, Sunrise/Sunset, Vedic Clock, Shubh & Ashubha Muhurat, Rahu Kaal, Planetary Positions, Lagna Chart, and upcoming Hindu festivals.',
          ogImagePath: '/images/panchang_hero_banner.jpg',
          webApplicationName: 'ASTRO MILAAN Today Panchang (Panchangam)',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Astrology', path: '/astrology' },
            { name: 'Today Panchang', path: canonicalPath },
          ],
        };
      }
      if (subPage.slug === 'choghadiya') {
        return {
          canonicalPath,
          title: 'Today Choghadiya – Find Auspicious Time Today | ASTRO MILAAN',
          description:
            "Check today's Choghadiya for your city. Find accurate day and night auspicious timings including Amrit, Shubh, Labh, Chal, Kaal, Rog and Udveg.",
          ogImagePath: '/images/choghadiya_hero_banner.jpg',
          webApplicationName: 'ASTRO MILAAN Today Choghadiya Calculator',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Astrology', path: '/astrology' },
            { name: 'Choghadiya', path: canonicalPath },
          ],
          faqs: CHOGHADIYA_FAQS.map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
        };
      }
      if (subPage.slug === 'rahu-kaal') {
        return {
          canonicalPath,
          title: "Rahu Kaal Today – Check Today's Rahu Kaal Timing | ASTRO MILAAN",
          description:
            "Check today's accurate Rahu Kaal timing for your city. Get live status, sunrise, sunset, Ashubha Muhurat, Abhijeet Muhurat and daily Vedic Panchang guidance.",
          ogImagePath: '/images/rahu_kaal_hero_banner.jpg',
          webApplicationName: 'ASTRO MILAAN Rahu Kaal Today Calculator',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Astrology', path: '/astrology' },
            { name: 'Rahu Kaal', path: canonicalPath },
          ],
          faqs: RAHU_KAAL_FAQS.map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
        };
      }
      if (subPage.slug === 'today-tithi') {
        return {
          canonicalPath,
          title: 'Today Tithi – Hindu Tithi, Paksha and Timings | ASTRO MILAAN',
          description:
            "Check today's Hindu Tithi, Shukla or Krishna Paksha, exact Tithi timings, sunrise, sunset and Panchang details by city and date.",
          ogImagePath: '/images/today_tithi_hero_banner.jpg',
          webApplicationName: 'ASTRO MILAAN Today Tithi Calculator',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Astrology', path: '/astrology' },
            { name: 'Today Tithi', path: canonicalPath },
          ],
          faqs: TODAY_TITHI_FAQS.map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
        };
      }
      if (subPage.slug === 'today-vaar') {
        return {
          canonicalPath: '/astrology/services/today-vaar',
          title: 'Today Vaar – Hindu Weekday, Ruling Planet and Significance | ASTRO MILAAN',
          description:
            "Check today's Vaar according to the Hindu Panchang. Discover the ruling planet, sunrise-based weekday, traditional significance and daily guidance for all seven Vaars.",
          ogImagePath: '/images/today_vaar_hero_banner.jpg',
          webApplicationName: 'ASTRO MILAAN Today Vaar Calculator',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Astrology', path: '/astrology' },
            { name: 'Today Vaar', path: '/astrology/services/today-vaar' },
          ],
          faqs: TODAY_VAAR_FAQS.map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
        };
      }
      if (subPage.slug === 'shubh-muhurat') {
        return {
          canonicalPath: '/astrology/services/shubh-muhurat',
          title: 'Shubh Muhurat 2026–27 – Auspicious Dates and Timings | ASTRO MILAAN',
          description:
            'Explore Shubh Muhurat 2026–27 for marriage, Griha Pravesh, vehicle purchase, Bhumi Pujan, Namkaran, Mundan and Annaprashan. Find auspicious dates and timings.',
          ogImagePath: '/images/shubh_muhurat_hero.jpg',
          webApplicationName: 'ASTRO MILAAN Shubh Muhurat 2026–27 Finder',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Shubh Muhurat', path: '/astrology/services/shubh-muhurat' },
          ],
          faqs: SHUBH_MUHURAT_FAQS.map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
        };
      }
      if (subPage.slug === 'numerology') {
        return {
          canonicalPath: '/astrology/services/numerology',
          title: 'Numerology – Calculate Your Mulank, Life Path and Destiny Number | ASTRO MILAAN',
          description:
            'Explore numerology with ASTRO MILAAN. Calculate your Mulank, Life Path Number, Destiny Number, Soul Urge and Personality Number using Pythagorean and Chaldean numerology.',
          ogImagePath: '/images/numerology_hero.jpg',
          webApplicationName: 'ASTRO MILAAN Numerology Calculator',
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Numerology Introduction', path: '/astrology/services/numerology' },
          ],
          faqs: NUMEROLOGY_FAQS.map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
        };
      }
      const calcMeta = getCalculatorMetaBySlug(subPage.slug);
      if (calcMeta) {
        return {
          canonicalPath: `/astrology/services/${calcMeta.slug}`,
          title: calcMeta.seoTitle,
          description: calcMeta.seoDescription,
          ogImagePath: calcMeta.heroImage,
          webApplicationName: `ASTRO MILAAN ${calcMeta.name}`,
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Astrology', path: '/astrology' },
            { name: calcMeta.name, path: `/astrology/services/${calcMeta.slug}` },
          ],
          faqs: calcMeta.faqs.map((item) => ({
            question: item.question,
            answer: item.answer,
          })),
        };
      }
      return {
        canonicalPath,
        title: `${subPage.label} – ${subPage.category} | Astro Milaan`,
        description: subPage.description,
        ogImagePath: '/images/astrology_hero_1792255716207.jpg',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Astrology', path: '/astrology' },
          { name: subPage.label, path: canonicalPath },
        ],
        faqs: subPage.slug === 'astrology-faqs' ? GENERAL_ASTROLOGY_FAQS : undefined,
      };
    }
  }

  // 6. Safe Fallback for any unknown public path (canonicalizes cleanly to normalized path)
  return {
    canonicalPath: resolvedPath,
    title: 'ASTRO MILAAN – Vedic Astrology, Free Kundli & Matchmaking',
    description:
      'ASTRO MILAAN brings together authentic Vedic astrology tools, Free Janam Kundli, 36-point Kundli Matching, Horoscopes, and verified matchmaking.',
    ogImagePath: SITE_DEFAULT_OG_IMAGE_PATH,
    breadcrumbs: [{ name: 'Home', path: '/' }],
  };
}

/**
 * Resolves complete SEO metadata, canonical URL, OpenGraph/Twitter fields, robots policy,
 * and Schema.org JSON-LD for ANY pathname in ASTRO MILAAN.
 */
export function resolvePageSeo(pathname: string, origin: string): ResolvedPageSeo {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const normalized = normalizeRoutePath(pathname);

  // Private / Admin / Astrologer Portal / Authenticated Account pages -> strictly noindex
  if (isPrivateOrNonIndexablePath(normalized)) {
    const lower = normalized.toLowerCase();
    const isAdmin = lower === '/admin' || lower.startsWith('/admin/');
    const isPortal = lower === '/astrologer' || lower.startsWith('/astrologer/');
    const isInvalidCompat = lower.startsWith('/compatibility/');
    const isInvalidTarot = lower.startsWith('/tarot/');
    const title = isAdmin
      ? 'Admin Panel | ASTRO MILAAN'
      : isPortal
        ? 'Astrologer Portal | ASTRO MILAAN'
        : isInvalidCompat
          ? 'Zodiac Compatibility Not Found | ASTRO MILAAN'
          : isInvalidTarot
            ? 'Tarot Page Not Found | ASTRO MILAAN'
            : 'Member Account | ASTRO MILAAN';
    const description = isInvalidCompat
      ? 'The requested zodiac compatibility page was not found on ASTRO MILAAN. Browse all 12 zodiac signs and 144 compatibility pairs.'
      : isInvalidTarot
        ? 'The requested Tarot page was not found on ASTRO MILAAN. Explore our four free Tarot spreads and all 78 Tarot card meanings.'
        : 'Private authenticated area on ASTRO MILAAN.';

    return {
      canonicalPath: normalized,
      canonicalUrl: '',
      origin: cleanOrigin,
      title,
      description,
      robots: 'noindex, nofollow, noarchive',
      indexable: false,
      ogType: 'website',
      ogImageUrl: buildAbsoluteAssetUrl(cleanOrigin, SITE_DEFAULT_OG_IMAGE_PATH),
      breadcrumbs: [],
      jsonLd: null,
    };
  }

  const spec = resolvePublicPageSpec(normalized);
  const canonicalUrl = buildCanonicalUrl(cleanOrigin, spec.canonicalPath);
  const ogImageUrl = buildAbsoluteAssetUrl(cleanOrigin, spec.ogImagePath || SITE_DEFAULT_OG_IMAGE_PATH);

  const graph: Array<Record<string, unknown>> = [buildOrganizationSchema(cleanOrigin)];
  if (spec.includeWebSite) {
    graph.push(buildWebSiteSchema(cleanOrigin));
  }

  graph.push({
    '@type': 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: spec.title,
    description: spec.description,
    isPartOf: { '@id': `${cleanOrigin}/#organization` },
    inLanguage: 'en',
  });

  if (spec.webApplicationName) {
    graph.push({
      '@type': 'WebApplication',
      '@id': `${canonicalUrl}#webapp`,
      name: spec.webApplicationName,
      url: canonicalUrl,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'All',
      description: spec.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
    });
  }

  const breadcrumbSchema = buildBreadcrumbSchema(cleanOrigin, canonicalUrl, spec.breadcrumbs);
  if (breadcrumbSchema) graph.push(breadcrumbSchema);

  if (spec.faqs && spec.faqs.length > 0) {
    const faqSchema = buildFaqSchema(canonicalUrl, spec.faqs);
    if (faqSchema) graph.push(faqSchema);
  }

  return {
    canonicalPath: spec.canonicalPath,
    canonicalUrl,
    origin: cleanOrigin,
    title: spec.title,
    description: spec.description,
    robots: 'index, follow',
    indexable: true,
    ogType: spec.ogType ?? 'website',
    ogImageUrl,
    breadcrumbs: spec.breadcrumbs,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': graph,
    },
  };
}

/**
 * Generates the authoritative list of ALL public, indexable, canonical URLs for `sitemap.xml`.
 * Strictly excludes private routes, admin/portal pages, API endpoints, temporary routes,
 * and duplicate URL aliases.
 */
export function getPublicSitemapEntries(): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  const seen = new Set<string>();

  const add = (path: string, changefreq: SitemapEntry['changefreq'], priority: string) => {
    const normalized = normalizeRoutePath(path);
    if (seen.has(normalized)) return;
    if (isPrivateOrNonIndexablePath(normalized)) return;
    if (CANONICAL_REDIRECT_ALIASES[normalized.toLowerCase()]) return;
    seen.add(normalized);
    entries.push({ path: normalized, changefreq, priority });
  };

  // Core Public Hubs & Flagship Tools
  add('/', 'daily', '1.0');
  add('/astrology', 'daily', '0.95');
  add('/astrology/services/free-kundli', 'weekly', '0.95');
  add('/astrology/services/kundli-matching', 'weekly', '0.95');
  add('/compatibility', 'weekly', '0.95');
  add('/matrimonial', 'daily', '0.90');
  add('/astrology/astrologers', 'daily', '0.85');
  add('/astrology/horoscope/signs', 'daily', '0.85');
  add('/astrology/live', 'daily', '0.80');
  add('/astrology/store', 'weekly', '0.80');
  add('/gifts', 'weekly', '0.75');
  add('/astrology/games', 'weekly', '0.70');
  add('/astrology/games/love-compatibility', 'weekly', '0.70');

  // All Public Astrology Services, Calculators, Panchang, About, FAQs & Policies
  // (Horoscope nav items are intentionally skipped here because their canonical routes live under /astrology/horoscope/*)
  for (const item of ALL_ASTRO_SUBPAGES) {
    if (item.category === 'Horoscope') continue;
    const priority =
      item.category === 'Free Services'
        ? '0.90'
        : item.category === 'Panchang'
          ? '0.80'
          : item.category === 'Calculators'
            ? '0.75'
            : '0.60';
    const changefreq: SitemapEntry['changefreq'] =
      item.category === 'Panchang' ? 'daily' : 'weekly';
    add(`/astrology/services/${item.slug}`, changefreq, priority);
  }

  // Horoscope Pages for all 12 Zodiac Signs across primary indexable periods
  // (Yesterday is excluded from primary sitemap priority churn; daily/tomorrow/weekly/monthly/yearly are included)
  const sitemapPeriods: Array<{ period: string; changefreq: SitemapEntry['changefreq']; priority: string }> = [
    { period: 'daily', changefreq: 'daily', priority: '0.85' },
    { period: 'weekly', changefreq: 'weekly', priority: '0.80' },
    { period: 'monthly', changefreq: 'monthly', priority: '0.75' },
    { period: 'yearly', changefreq: 'monthly', priority: '0.75' },
  ];

  for (const { period, changefreq, priority } of sitemapPeriods) {
    for (const sign of ZODIAC_SIGNS) {
      add(`/astrology/horoscope/${period}/${sign.slug}`, changefreq, priority);
    }
  }

  // Zodiac Compatibility: 12 Individual Sign Pages + All 144 Pair Pages
  for (const sign1 of ALL_COMPATIBILITY_SLUGS) {
    add(`/compatibility/${sign1}`, 'weekly', '0.88');
  }
  for (const sign1 of ALL_COMPATIBILITY_SLUGS) {
    for (const sign2 of ALL_COMPATIBILITY_SLUGS) {
      add(`/compatibility/${sign1}/${sign2}`, 'monthly', '0.78');
    }
  }

  // Tarot Card Reading Module: Landing + 4 Readings + Library + All 78 Card Detail Pages (84 URLs)
  add('/tarot', 'weekly', '0.95');
  add('/tarot/one-card-reading', 'weekly', '0.92');
  add('/tarot/three-card-reading', 'weekly', '0.92');
  add('/tarot/love-reading', 'weekly', '0.92');
  add('/tarot/yes-no-reading', 'weekly', '0.92');
  add('/tarot/cards', 'weekly', '0.90');
  for (const slug of ALL_TAROT_SLUGS) {
    add(`/tarot/cards/${slug}`, 'monthly', '0.82');
  }

  return entries;
}
