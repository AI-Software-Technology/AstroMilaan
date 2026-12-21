/**
 * ASTRO MILAAN — Centralized 78-Card Tarot Database, Lookup Helpers & Route Parser
 *
 * Pure TypeScript module (safe for both React client and Express SSR `seoRegistry.ts`).
 * Combines:
 *   - 22 Major Arcana cards
 *   - 56 Minor Arcana cards (14 Wands, 14 Cups, 14 Swords, 14 Pentacles)
 *   = 78 unique, handcrafted Tarot cards.
 */

import { MAJOR_ARCANA_CARDS } from './tarot/majorArcanaData';
import { WANDS_CARDS, CUPS_CARDS } from './tarot/minorWandsCupsData';
import { SWORDS_CARDS, PENTACLES_CARDS } from './tarot/minorSwordsPentaclesData';
import {
  TarotCard,
  TarotRouteState,
  DEFAULT_TAROT_ROUTE,
  TarotSuit,
} from './tarot/tarotTypes';

export * from './tarot/tarotTypes';
export { MAJOR_ARCANA_CARDS, WANDS_CARDS, CUPS_CARDS, SWORDS_CARDS, PENTACLES_CARDS };

export const MINOR_ARCANA_CARDS: TarotCard[] = [
  ...WANDS_CARDS,
  ...CUPS_CARDS,
  ...SWORDS_CARDS,
  ...PENTACLES_CARDS,
];

export const TAROT_CARDS: TarotCard[] = [
  ...MAJOR_ARCANA_CARDS,
  ...MINOR_ARCANA_CARDS,
];

export const TAROT_CARD_BY_SLUG: Record<string, TarotCard> = Object.fromEntries(
  TAROT_CARDS.map(card => [card.slug, card])
);

export const TAROT_CARD_BY_ID: Record<string, TarotCard> = Object.fromEntries(
  TAROT_CARDS.map(card => [card.id, card])
);

export const ALL_TAROT_SLUGS: string[] = TAROT_CARDS.map(card => card.slug);

export function getTarotCardBySlug(slug: string | null | undefined): TarotCard | null {
  if (!slug) return null;
  return TAROT_CARD_BY_SLUG[slug.trim().toLowerCase()] ?? null;
}

export function isValidTarotCardSlug(slug: string | null | undefined): boolean {
  return getTarotCardBySlug(slug) !== null;
}

export function getTarotCardsBySuit(suit: TarotSuit): TarotCard[] {
  return MINOR_ARCANA_CARDS.filter(card => card.suit === suit);
}

export function getRelatedTarotCards(card: TarotCard): TarotCard[] {
  const resolved: TarotCard[] = [];
  for (const slug of card.relatedCardSlugs) {
    const match = TAROT_CARD_BY_SLUG[slug];
    if (match && match.slug !== card.slug) {
      resolved.push(match);
    }
  }
  return resolved;
}

/**
 * Parses any `/tarot` pathname into a structured `TarotRouteState`.
 * Handles:
 *   - `/tarot` -> landing
 *   - `/tarot/one-card-reading` -> one-card
 *   - `/tarot/three-card-reading` -> three-card
 *   - `/tarot/love-reading` -> love
 *   - `/tarot/yes-no-reading` -> yes-no
 *   - `/tarot/cards` -> library
 *   - `/tarot/cards/:slug` -> card-detail (validates against all 78 slugs)
 *   - Any other `/tarot/*` -> invalid (triggers clean recovery view + noindex SEO)
 */
export function parseTarotPath(pathname: string): TarotRouteState {
  const cleaned = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const lower = cleaned.toLowerCase();

  if (lower !== '/tarot' && !lower.startsWith('/tarot/')) {
    return DEFAULT_TAROT_ROUTE;
  }

  if (lower === '/tarot') {
    return {
      isActive: true,
      view: 'landing',
      cardSlug: null,
      rawPath: '/tarot',
    };
  }

  const segments = lower.slice('/tarot/'.length).split('/').filter(Boolean);

  if (segments.length === 1) {
    const [seg] = segments;
    if (seg === 'one-card-reading') {
      return { isActive: true, view: 'one-card', cardSlug: null, rawPath: '/tarot/one-card-reading' };
    }
    if (seg === 'three-card-reading') {
      return { isActive: true, view: 'three-card', cardSlug: null, rawPath: '/tarot/three-card-reading' };
    }
    if (seg === 'love-reading') {
      return { isActive: true, view: 'love', cardSlug: null, rawPath: '/tarot/love-reading' };
    }
    if (seg === 'yes-no-reading') {
      return { isActive: true, view: 'yes-no', cardSlug: null, rawPath: '/tarot/yes-no-reading' };
    }
    if (seg === 'cards') {
      return { isActive: true, view: 'library', cardSlug: null, rawPath: '/tarot/cards' };
    }
  }

  if (segments.length === 2 && segments[0] === 'cards') {
    const slug = segments[1];
    if (isValidTarotCardSlug(slug)) {
      return {
        isActive: true,
        view: 'card-detail',
        cardSlug: slug,
        rawPath: `/tarot/cards/${slug}`,
      };
    }
  }

  return {
    isActive: true,
    view: 'invalid',
    cardSlug: null,
    rawPath: cleaned,
  };
}
