/**
 * ASTRO MILAAN — Comprehensive Tarot Card Reading Module Test Suite (Phase 13)
 *
 * Validates:
 *   1. Complete 78-card database integrity (22 Major + 56 Minor: 14 per suit)
 *   2. Unique slugs, IDs, titles, descriptions, meanings (zero generic clones)
 *   3. Curated card-specific 78-card Yes/No matrix (upright & reversed, non-naive)
 *   4. Fisher-Yates shuffle integrity & zero duplicates in multi-card draws
 *   5. One Card, Three Card, Love (all 7 categories), and Yes/No reading engines
 *   6. Route parser across all 84 canonical routes + invalid `/tarot/*` recovery
 *   7. Centralized SEO registry (unique titles/descriptions/canonicals/JSON-LD,
 *      `/astrology/services/tarot` 301 redirect alias, noindex on invalid `/tarot/*`,
 *      exact 84 Tarot URLs in sitemap)
 */

import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import {
  TAROT_CARD_IMAGE_MAP,
  GENERATED_TAROT_CARD_SLUGS,
  getTarotCardImageUrl,
} from '../data/tarot/tarotCardImages';
import {
  TAROT_CARDS,
  MAJOR_ARCANA_CARDS,
  MINOR_ARCANA_CARDS,
  WANDS_CARDS,
  CUPS_CARDS,
  SWORDS_CARDS,
  PENTACLES_CARDS,
  ALL_TAROT_SLUGS,
  TAROT_READING_OPTIONS,
  TAROT_EDUCATIONAL_TOPICS,
  TAROT_LANDING_FAQS,
  LOVE_QUESTION_CATEGORIES,
  YesNoAnswer,
  getTarotCardBySlug,
  isValidTarotCardSlug,
  getRelatedTarotCards,
  parseTarotPath,
} from '../data/tarotCardData';
import {
  createShuffledDeck,
  drawUniqueCards,
  buildOneCardReading,
  buildThreeCardReading,
  buildLoveReading,
  buildYesNoReading,
  getCardCoreMeaning,
} from '../utils/tarotReadingEngine';
import {
  resolvePageSeo,
  resolveCanonicalRedirectTarget,
  isPrivateOrNonIndexablePath,
  getPublicSitemapEntries,
} from '../config/seoRegistry';

const VALID_YES_NO_ANSWERS: YesNoAnswer[] = [
  'Yes',
  'No',
  'Maybe / Wait',
  'Unclear – Reflect Further',
];

describe('ASTRO MILAAN Tarot Card Database (78 Cards)', () => {
  it('contains exactly 78 cards: 22 Major Arcana and 56 Minor Arcana (14 per suit)', () => {
    expect(TAROT_CARDS).toHaveLength(78);
    expect(MAJOR_ARCANA_CARDS).toHaveLength(22);
    expect(MINOR_ARCANA_CARDS).toHaveLength(56);
    expect(WANDS_CARDS).toHaveLength(14);
    expect(CUPS_CARDS).toHaveLength(14);
    expect(SWORDS_CARDS).toHaveLength(14);
    expect(PENTACLES_CARDS).toHaveLength(14);
  });

  it('has 78 unique IDs, slugs, names, and distinct non-empty interpretations', () => {
    const ids = new Set(TAROT_CARDS.map(c => c.id));
    const slugs = new Set(TAROT_CARDS.map(c => c.slug));
    const names = new Set(TAROT_CARDS.map(c => c.name));
    const uprightMeanings = new Set(TAROT_CARDS.map(c => c.uprightMeaning));
    const reversedMeanings = new Set(TAROT_CARDS.map(c => c.reversedMeaning));

    expect(ids.size).toBe(78);
    expect(slugs.size).toBe(78);
    expect(names.size).toBe(78);
    expect(uprightMeanings.size).toBe(78);
    expect(reversedMeanings.size).toBe(78);

    for (const card of TAROT_CARDS) {
      expect(card.shortDescription.length).toBeGreaterThan(20);
      expect(card.symbolism.length).toBeGreaterThan(25);
      expect(card.loveMeaning.upright.length).toBeGreaterThan(20);
      expect(card.loveMeaning.reversed.length).toBeGreaterThan(20);
      expect(card.careerMeaning.upright.length).toBeGreaterThan(20);
      expect(card.careerMeaning.reversed.length).toBeGreaterThan(20);
      expect(card.financeMeaning.upright.length).toBeGreaterThan(20);
      expect(card.financeMeaning.reversed.length).toBeGreaterThan(20);
      expect(card.personalGrowth.upright.length).toBeGreaterThan(20);
      expect(card.personalGrowth.reversed.length).toBeGreaterThan(20);
      expect(card.reflectionQuestion.endsWith('?')).toBe(true);
      expect(card.keywords.upright.length).toBeGreaterThanOrEqual(3);
      expect(card.keywords.reversed.length).toBeGreaterThanOrEqual(3);
      expect(card.faqs.length).toBeGreaterThanOrEqual(2);

      // Related cards resolve to valid distinct cards
      const related = getRelatedTarotCards(card);
      expect(related.length).toBeGreaterThanOrEqual(2);
      expect(related.every(r => r.slug !== card.slug)).toBe(true);
    }
  });

  it('implements a curated, non-naive Yes/No mapping for all 78 cards upright & reversed', () => {
    const uprightCounts: Record<string, number> = {};
    const reversedCounts: Record<string, number> = {};

    for (const card of TAROT_CARDS) {
      expect(VALID_YES_NO_ANSWERS).toContain(card.yesNo.upright.answer);
      expect(VALID_YES_NO_ANSWERS).toContain(card.yesNo.reversed.answer);
      expect(card.yesNo.upright.reason.length).toBeGreaterThan(15);
      expect(card.yesNo.reversed.reason.length).toBeGreaterThan(15);

      uprightCounts[card.yesNo.upright.answer] =
        (uprightCounts[card.yesNo.upright.answer] ?? 0) + 1;
      reversedCounts[card.yesNo.reversed.answer] =
        (reversedCounts[card.yesNo.reversed.answer] ?? 0) + 1;
    }

    // Must NOT naively map every upright card to Yes or every reversed card to No
    expect(uprightCounts['Yes']).toBeGreaterThan(10);
    expect(uprightCounts['Yes']).toBeLessThan(70);
    expect(uprightCounts['No']).toBeGreaterThan(5);
    expect(uprightCounts['Maybe / Wait']).toBeGreaterThan(5);

    expect(reversedCounts['No']).toBeGreaterThan(10);
    expect(reversedCounts['No']).toBeLessThan(70);
    expect(reversedCounts['Maybe / Wait']).toBeGreaterThan(5);
    expect(
      (uprightCounts['Unclear – Reflect Further'] ?? 0) +
        (reversedCounts['Unclear – Reflect Further'] ?? 0)
    ).toBeGreaterThan(3);

    // Classic nuanced checks (The Tower upright is NOT Yes; Ten of Swords upright is No; The Sun is Yes)
    expect(getTarotCardBySlug('the-tower')?.yesNo.upright.answer).not.toBe('Yes');
    expect(getTarotCardBySlug('ten-of-swords')?.yesNo.upright.answer).toBe('No');
    expect(getTarotCardBySlug('the-sun')?.yesNo.upright.answer).toBe('Yes');
  });

  it('provides all 4 reading options, 13 educational topics, 7 love categories, and landing FAQs', () => {
    expect(TAROT_READING_OPTIONS).toHaveLength(4);
    expect(TAROT_EDUCATIONAL_TOPICS).toHaveLength(13);
    expect(LOVE_QUESTION_CATEGORIES).toHaveLength(7);
    expect(TAROT_LANDING_FAQS.length).toBeGreaterThanOrEqual(5);
  });

  it('maps every AI-generated Tarot card artwork uniquely to an existing local asset file', () => {
    const urls = Object.values(TAROT_CARD_IMAGE_MAP);
    expect(GENERATED_TAROT_CARD_SLUGS).toHaveLength(78);
    expect(new Set(urls).size).toBe(urls.length);

    for (const slug of GENERATED_TAROT_CARD_SLUGS) {
      expect(isValidTarotCardSlug(slug)).toBe(true);
      const url = getTarotCardImageUrl(slug);
      expect(url).toBe(`/images/tarot-cards/${slug}.webp`);
      const diskPath = path.join(process.cwd(), 'public', url!.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(fs.statSync(diskPath).size).toBeGreaterThan(20_000);
    }
  });
});

describe('ASTRO MILAAN Tarot Reading Engine', () => {
  it('shuffles the complete 78-card deck without losing or duplicating any card', () => {
    const shuffled = createShuffledDeck();
    expect(shuffled).toHaveLength(78);
    expect(new Set(shuffled.map(c => c.slug)).size).toBe(78);
    expect(shuffled.map(c => c.slug).sort()).toEqual([...ALL_TAROT_SLUGS].sort());
  });

  it('draws unique cards with zero duplicates across repeated 3-card spreads', () => {
    for (let trial = 0; trial < 50; trial += 1) {
      const drawn = drawUniqueCards(3);
      expect(drawn).toHaveLength(3);
      expect(new Set(drawn.map(d => d.card.slug)).size).toBe(3);
      for (const item of drawn) {
        expect(['upright', 'reversed']).toContain(item.orientation);
      }
    }
  });

  it('returns distinct upright vs reversed interpretations deterministically', () => {
    const fool = getTarotCardBySlug('the-fool')!;
    const up = buildOneCardReading(fool, 'upright');
    const rev = buildOneCardReading(fool, 'reversed');

    expect(getCardCoreMeaning(fool, 'upright')).toBe(fool.uprightMeaning);
    expect(getCardCoreMeaning(fool, 'reversed')).toBe(fool.reversedMeaning);
    expect(up.generalGuidance).toBe(fool.uprightMeaning);
    expect(rev.generalGuidance).toBe(fool.reversedMeaning);
    expect(up.loveInterpretation).not.toBe(rev.loveInterpretation);
    expect(up.careerInterpretation).not.toBe(rev.careerInterpretation);
    expect(up.financeInterpretation).not.toBe(rev.financeInterpretation);
    expect(up.personalGrowth).not.toBe(rev.personalGrowth);
  });

  it('builds complete One Card, Three Card, Love (all 7 categories), and Yes/No readings', () => {
    const c1 = getTarotCardBySlug('the-star')!;
    const c2 = getTarotCardBySlug('two-of-cups')!;
    const c3 = getTarotCardBySlug('ace-of-pentacles')!;

    const oneCard = buildOneCardReading(c1, 'upright', 'What should I focus on today?');
    expect(oneCard.drawn.card.slug).toBe('the-star');
    expect(oneCard.question).toBe('What should I focus on today?');
    expect(oneCard.shareText).toContain('The Star');

    const threeCard = buildThreeCardReading(
      [
        { card: c1, orientation: 'upright' },
        { card: c2, orientation: 'reversed' },
        { card: c3, orientation: 'upright' },
      ],
      'How is my creative project evolving?'
    );
    expect(threeCard.cards).toHaveLength(3);
    expect(threeCard.cards.map(c => c.positionTitle)).toEqual(['Past', 'Present', 'Future']);
    expect(threeCard.overallGuidance.length).toBeGreaterThan(40);
    expect(threeCard.futureDisclaimer.toLowerCase()).toContain('not');

    // Reject duplicate cards in a three-card spread
    expect(() =>
      buildThreeCardReading([
        { card: c1, orientation: 'upright' },
        { card: c1, orientation: 'reversed' },
        { card: c3, orientation: 'upright' },
      ])
    ).toThrow();

    for (const category of LOVE_QUESTION_CATEGORIES) {
      const love = buildLoveReading(
        [
          { card: c2, orientation: 'upright' },
          { card: c1, orientation: 'upright' },
          { card: c3, orientation: 'reversed' },
        ],
        category,
        'How can we deepen trust?'
      );
      expect(love.category).toBe(category);
      expect(love.cards).toHaveLength(3);
      expect(love.cards[0].positionTitle).toBe('Your Emotional Energy');
      expect(love.cards[1].positionTitle).toBe('Relationship or Love Situation');
      expect(love.cards[2].positionTitle).toBe('Guidance for Your Next Step');
      expect(love.communicationGuidance.length).toBe(3);
      expect(love.ethicalReminder.length).toBeGreaterThan(30);
    }

    const yesNo = buildYesNoReading(c1, 'upright', 'Should I pursue this new study path?');
    expect(yesNo.drawn.card.slug).toBe('the-star');
    expect(yesNo.answer).toBe(c1.yesNo.upright.answer);
    expect(yesNo.reason).toBe(c1.yesNo.upright.reason);
    expect(yesNo.additionalGuidance.length).toBeGreaterThan(20);
    expect(yesNo.reflectiveReminder.length).toBeGreaterThan(20);
  });
});

describe('ASTRO MILAAN Tarot Routing, SEO Registry & Sitemap', () => {
  const ORIGIN = 'http://localhost:3000';

  it('parses all 84 valid Tarot routes and flags unknown /tarot/* routes as invalid', () => {
    expect(parseTarotPath('/tarot').view).toBe('landing');
    expect(parseTarotPath('/tarot/one-card-reading').view).toBe('one-card');
    expect(parseTarotPath('/tarot/three-card-reading').view).toBe('three-card');
    expect(parseTarotPath('/tarot/love-reading').view).toBe('love');
    expect(parseTarotPath('/tarot/yes-no-reading').view).toBe('yes-no');
    expect(parseTarotPath('/tarot/cards').view).toBe('library');

    for (const slug of ALL_TAROT_SLUGS) {
      expect(isValidTarotCardSlug(slug)).toBe(true);
      const parsed = parseTarotPath(`/tarot/cards/${slug}`);
      expect(parsed.isActive).toBe(true);
      expect(parsed.view).toBe('card-detail');
      expect(parsed.cardSlug).toBe(slug);
    }

    expect(parseTarotPath('/tarot/cards/non-existent-card').view).toBe('invalid');
    expect(parseTarotPath('/tarot/unknown-spread').view).toBe('invalid');
    expect(parseTarotPath('/compatibility').isActive).toBe(false);
  });

  it('generates unique SEO titles, descriptions, canonical URLs, and JSON-LD for all 84 URLs', () => {
    const allPaths = [
      '/tarot',
      '/tarot/one-card-reading',
      '/tarot/three-card-reading',
      '/tarot/love-reading',
      '/tarot/yes-no-reading',
      '/tarot/cards',
      ...ALL_TAROT_SLUGS.map(slug => `/tarot/cards/${slug}`),
    ];

    expect(allPaths).toHaveLength(84);

    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const canonicals = new Set<string>();

    for (const path of allPaths) {
      const seo = resolvePageSeo(path, ORIGIN);
      expect(seo.indexable).toBe(true);
      expect(seo.robots).toBe('index, follow');
      expect(seo.canonicalUrl).toBe(`${ORIGIN}${path}`);
      expect(seo.jsonLd).not.toBeNull();
      titles.add(seo.title);
      descriptions.add(seo.description);
      canonicals.add(seo.canonicalUrl);
    }

    expect(titles.size).toBe(84);
    expect(descriptions.size).toBe(84);
    expect(canonicals.size).toBe(84);
  });

  it('redirects legacy /astrology/services/tarot to /tarot and marks invalid /tarot/* as noindex', () => {
    expect(resolveCanonicalRedirectTarget('/astrology/services/tarot')).toBe('/tarot');
    expect(resolveCanonicalRedirectTarget('/astrology/tarot')).toBe('/tarot');

    expect(isPrivateOrNonIndexablePath('/tarot/cards/does-not-exist')).toBe(true);
    const invalidSeo = resolvePageSeo('/tarot/cards/does-not-exist', ORIGIN);
    expect(invalidSeo.indexable).toBe(false);
    expect(invalidSeo.robots).toBe('noindex, nofollow, noarchive');
    expect(invalidSeo.canonicalUrl).toBe('');
    expect(invalidSeo.jsonLd).toBeNull();
    expect(invalidSeo.title).toContain('Not Found');
  });

  it('includes all 84 canonical Tarot URLs in the public sitemap without duplicates or aliases', () => {
    const entries = getPublicSitemapEntries();
    const tarotEntries = entries.filter(
      e => e.path === '/tarot' || e.path.startsWith('/tarot/')
    );

    expect(tarotEntries).toHaveLength(84);
    expect(entries.some(e => e.path === '/astrology/services/tarot')).toBe(false);
  });
});
