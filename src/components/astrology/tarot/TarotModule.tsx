/**
 * ASTRO MILAAN — Tarot Card Reading Module Router & Landing Page
 *
 * Routes handled cleanly inside the existing ASTRO MILAAN SPA architecture:
 *   - `/tarot`                     -> TarotLandingView (Phase 2 & Phase 8)
 *   - `/tarot/one-card-reading`    -> OneCardReadingView (Phase 3)
 *   - `/tarot/three-card-reading`  -> ThreeCardReadingView (Phase 4)
 *   - `/tarot/love-reading`        -> LoveReadingView (Phase 5)
 *   - `/tarot/yes-no-reading`      -> YesNoReadingView (Phase 6)
 *   - `/tarot/cards`               -> TarotCardLibraryView (Phase 7)
 *   - `/tarot/cards/:slug`         -> TarotCardDetailView (Phase 7 — all 78 cards)
 *   - Invalid `/tarot/*`           -> TarotInvalidRouteView (clean recovery, noindex)
 */

import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, Compass } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  TAROT_ARTWORK_PATHS,
  TAROT_READING_OPTIONS,
  TAROT_EDUCATIONAL_TOPICS,
  TAROT_LANDING_FAQS,
  TAROT_CARD_BY_SLUG,
  getTarotCardBySlug,
} from '../../../data/tarotCardData';
import { TarotCardFace } from './TarotCardArtwork';
import {
  TarotBreadcrumb,
  TarotAstrologerCtaBanner,
  TarotRelatedServicesSection,
  TarotFaqAccordion,
} from './TarotSharedComponents';
import {
  OneCardReadingView,
  ThreeCardReadingView,
  LoveReadingView,
  YesNoReadingView,
} from './TarotReadingViews';
import { TarotCardLibraryView, TarotCardDetailView } from './TarotLibraryViews';

const FEATURED_PREVIEW_SLUGS = [
  'the-fool',
  'the-empress',
  'the-star',
  'ace-of-wands',
  'two-of-cups',
  'ace-of-pentacles',
] as const;

const SUIT_QUICK_LINKS = [
  { label: 'Major Arcana (22)', filter: 'major', element: 'Archetypal Milestones' },
  { label: 'Wands (14)', filter: 'wands', element: 'Fire · Action & Vision' },
  { label: 'Cups (14)', filter: 'cups', element: 'Water · Love & Emotion' },
  { label: 'Swords (14)', filter: 'swords', element: 'Air · Truth & Clarity' },
  { label: 'Pentacles (14)', filter: 'pentacles', element: 'Earth · Work & Stability' },
];

/* ============================================================================
 * 1. MAIN TAROT LANDING PAGE (`/tarot`) — Phase 2 + Phase 8
 * ============================================================================ */
const TarotLandingView: React.FC<{
  onGoHome: () => void;
  onGoAstrology: () => void;
  onNavigateTarot: (path: string) => void;
}> = ({ onGoHome, onGoAstrology, onNavigateTarot }) => {
  const [expandedTopicIds, setExpandedTopicIds] = useState<Record<string, boolean>>({
    'how-to-read': true,
    'major-arcana': true,
    'minor-arcana': true,
  });

  const featuredCards = FEATURED_PREVIEW_SLUGS.map(slug => TAROT_CARD_BY_SLUG[slug]).filter(
    Boolean
  );

  const toggleTopic = (id: string) => {
    setExpandedTopicIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllTopics = () => {
    const next: Record<string, boolean> = {};
    TAROT_EDUCATIONAL_TOPICS.forEach(t => {
      next[t.id] = true;
    });
    setExpandedTopicIds(next);
  };

  return (
    <div className="space-y-14">
      <TarotBreadcrumb
        items={[
          { label: 'Home', href: '/', onClick: onGoHome },
          { label: 'Astrology', href: '/astrology', onClick: onGoAstrology },
          { label: 'Tarot Card Reading', href: '/tarot' },
        ]}
      />

      {/* Editorial Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium text-[#8B5A19] tracking-wide">
            Complete 78-Card Deck · 22 Major Arcana · 56 Minor Arcana
          </p>

          <h1 className="text-4xl sm:text-5xl font-serif font-bold text-[#6B2B12] leading-[1.1] [text-wrap:balance]">
            Tarot Card Reading
          </h1>

          <p className="text-base text-[#5C4030] leading-relaxed max-w-xl">
            Step into a calm space for reflection. Every ASTRO MILAAN reading draws from the full
            78-card traditional Tarot deck—balancing the 22 archetypal Major Arcana with the 56
            everyday Minor Arcana across Wands, Cups, Swords, and Pentacles.
          </p>

          <div className="rounded-xl bg-[#FFFDF7] border border-[#E9C97E] px-4 py-3 text-xs sm:text-sm text-[#6E4D3B] leading-relaxed max-w-xl">
            <strong className="text-[#6B2B12]">Reflective Guidance Note:</strong> Tarot readings on
            ASTRO MILAAN are designed for self-reflection, clarity, and mindful perspective—not
            fixed fate or guaranteed predictions.
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#tarot-reading-options"
              onClick={e => {
                e.preventDefault();
                document
                  .getElementById('tarot-reading-options')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
            >
              Choose a Reading
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => onNavigateTarot('/tarot/cards')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFEDBE] border border-[#D9B15F] text-[#6B2B12] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Explore All 78 Cards
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl overflow-hidden border border-[#E5C170] bg-[#FFFDF7] shadow-sm">
            <img
              src={TAROT_ARTWORK_PATHS.heroBanner}
              alt="ASTRO MILAAN illuminated golden Tarot deck laid out on warm cream parchment"
              className="w-full aspect-[16/10] object-cover block"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* 4 Interactive Reading Options */}
      <section
        id="tarot-reading-options"
        aria-labelledby="tarot-reading-options-heading"
        className="space-y-6 scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#8B5A19]">Four Guided Spreads · Free &amp; Instant</p>
            <h2
              id="tarot-reading-options-heading"
              className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 [text-wrap:balance]"
            >
              Select Your Tarot Reading
            </h2>
          </div>
          <p className="text-sm text-[#6E4D3B] max-w-md">
            Each reading shuffles all 78 cards fresh in your browser with upright and reversed
            interpretations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TAROT_READING_OPTIONS.map(option => (
            <article
              key={option.id}
              className="group rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] hover:border-[#D39B2B] overflow-hidden flex flex-col transition-colors"
            >
              <a
                href={option.route}
                onClick={e => {
                  e.preventDefault();
                  onNavigateTarot(option.route);
                }}
                className="block overflow-hidden bg-[#FFF6DF]"
                tabIndex={-1}
              >
                <img
                  src={option.imagePath}
                  alt={option.imageAlt}
                  className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  loading="lazy"
                />
              </a>

              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#8B5A19]">{option.cardCountLabel}</p>
                  <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                    {option.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-[#7A543E]">{option.subtitle}</p>
                  <p className="text-sm text-[#5C4030] leading-relaxed pt-1">{option.description}</p>
                </div>

                <div className="pt-2">
                  <a
                    href={option.route}
                    onClick={e => {
                      e.preventDefault();
                      onNavigateTarot(option.route);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
                  >
                    Start Reading
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Explore All 78 Tarot Cards Preview */}
      <section
        aria-labelledby="explore-78-cards-heading"
        className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#8B5A19]">Tarot Encyclopedia &amp; Reference</p>
            <h2
              id="explore-78-cards-heading"
              className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]"
            >
              Explore All 78 Tarot Cards
            </h2>
            <p className="text-sm sm:text-base text-[#6E4D3B]">
              Study every card’s upright and reversed meanings, symbolism, love and career guidance,
              and curated Yes/No outcomes across the entire deck.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTarot('/tarot/cards')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
          >
            Browse All 78 Cards
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Suit & Arcana Quick Filter Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {SUIT_QUICK_LINKS.map(item => (
            <button
              key={item.filter}
              type="button"
              onClick={() => onNavigateTarot(`/tarot/cards?filter=${item.filter}`)}
              className="p-3.5 rounded-xl bg-[#FFF6DF] hover:bg-[#FFEDBE] border border-[#F0D9A3] text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              <p className="text-sm font-serif font-bold text-[#6B2B12]">{item.label}</p>
              <p className="text-xs text-[#7A543E] mt-0.5">{item.element}</p>
            </button>
          ))}
        </div>

        {/* 6 Visual Card Previews */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {featuredCards.map(card => (
            <a
              key={card.slug}
              href={`/tarot/cards/${card.slug}`}
              onClick={e => {
                e.preventDefault();
                onNavigateTarot(`/tarot/cards/${card.slug}`);
              }}
              className="group space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded-xl"
            >
              <div className="transition-transform duration-200 group-hover:-translate-y-1">
                <TarotCardFace card={card} orientation="upright" compact />
              </div>
              <div className="px-0.5">
                <p className="text-xs font-serif font-bold text-[#6B2B12] group-hover:text-[#9A4218] truncate">
                  {card.name}
                </p>
                <p className="text-[11px] text-[#7A543E]">
                  {card.suit ?? `Major ${card.romanNumeral}`}
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Phase 8 — Original 13-Topic Tarot Educational Section */}
      <section aria-labelledby="tarot-guide-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#8B5A19]">ASTRO MILAAN Study Guide · 13 Foundations</p>
            <h2
              id="tarot-guide-heading"
              className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
            >
              Understanding Tarot: Arcana, Four Suits &amp; How to Read
            </h2>
            <p className="text-sm sm:text-base text-[#6E4D3B]">
              A practical, grounded guide to reading the 78-card deck with clarity, context, and
              personal agency.
            </p>
          </div>

          <button
            type="button"
            onClick={expandAllTopics}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Expand All 13 Topics
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TAROT_EDUCATIONAL_TOPICS.map(topic => {
            const isExpanded = !!expandedTopicIds[topic.id];
            return (
              <article
                key={topic.id}
                className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleTopic(topic.id)}
                  className="w-full p-5 text-left flex items-start justify-between gap-4 hover:bg-[#FFF9EB] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFC43D]"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="text-xs font-semibold text-[#8B5A19] tabular-nums pt-1 shrink-0">
                      {topic.number}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-base sm:text-lg font-serif font-bold text-[#6B2B12] leading-snug">
                        {topic.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#6E4D3B] leading-relaxed">
                        {topic.summary}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8B5A19] shrink-0 mt-1 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isExpanded && (
                  <div className="px-5 pb-5 pl-[3.25rem] text-sm text-[#5C4030] leading-relaxed border-t border-[#F4E5C0] pt-3.5">
                    {topic.body}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Talk / Chat to Astrologer CTA */}
      <TarotAstrologerCtaBanner />

      {/* Related ASTRO MILAAN Services */}
      <TarotRelatedServicesSection />

      {/* Landing FAQs */}
      <TarotFaqAccordion
        heading="Tarot Card Reading Frequently Asked Questions"
        subtitle="Clear, transparent answers on how ASTRO MILAAN’s 78-card Tarot spreads work."
        faqs={TAROT_LANDING_FAQS}
      />
    </div>
  );
};

/* ============================================================================
 * 2. INVALID / UNKNOWN `/tarot/*` RECOVERY VIEW
 * ============================================================================ */
const TarotInvalidRouteView: React.FC<{
  rawPath: string;
  onNavigateTarot: (path: string) => void;
}> = ({ rawPath, onNavigateTarot }) => (
  <div className="py-10">
    <div className="max-w-xl mx-auto rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-8 sm:p-10 text-center space-y-5">
      <div className="w-12 h-12 rounded-xl bg-[#FFF6DF] border border-[#E9C97E] text-[#6B2B12] flex items-center justify-center mx-auto">
        <Compass className="w-6 h-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#8B5A19]">Tarot Route Not Found</p>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]">
          We Couldn&apos;t Find That Tarot Page
        </h1>
        <p className="text-sm text-[#6E4D3B] leading-relaxed">
          The Tarot address <span className="font-mono text-[#6B2B12]">{rawPath}</span> does not
          match one of our spreads or 78 Tarot cards. Choose a reading or browse the complete deck
          below.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigateTarot('/tarot')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors cursor-pointer"
        >
          Tarot Home
        </button>
        <button
          type="button"
          onClick={() => onNavigateTarot('/tarot/cards')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFF6DF] hover:bg-[#FFEDBE] border border-[#D9B15F] text-[#6B2B12] font-semibold text-sm transition-colors cursor-pointer"
        >
          Browse All 78 Cards
        </button>
        <button
          type="button"
          onClick={() => onNavigateTarot('/tarot/one-card-reading')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFF6DF] hover:bg-[#FFEDBE] border border-[#D9B15F] text-[#6B2B12] font-semibold text-sm transition-colors cursor-pointer"
        >
          One Card Reading
        </button>
      </div>
    </div>
  </div>
);

/* ============================================================================
 * 3. MAIN TAROT MODULE DISPATCHER
 * ============================================================================ */
export const TarotModule: React.FC = () => {
  const { tarotRoute, navigateTarot, setCurrentTab } = useApp();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tarotRoute.rawPath]);

  const handleGoHome = () => setCurrentTab('astro_home');
  const handleGoAstrology = () => setCurrentTab('astro_home');

  const navProps = {
    onGoHome: handleGoHome,
    onGoAstrology: handleGoAstrology,
    onNavigateTarot: navigateTarot,
  };

  const resolvedCard =
    tarotRoute.view === 'card-detail' ? getTarotCardBySlug(tarotRoute.cardSlug) : null;

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3F1A0B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {tarotRoute.view === 'landing' && <TarotLandingView {...navProps} />}
        {tarotRoute.view === 'one-card' && <OneCardReadingView {...navProps} />}
        {tarotRoute.view === 'three-card' && <ThreeCardReadingView {...navProps} />}
        {tarotRoute.view === 'love' && <LoveReadingView {...navProps} />}
        {tarotRoute.view === 'yes-no' && <YesNoReadingView {...navProps} />}
        {tarotRoute.view === 'library' && <TarotCardLibraryView {...navProps} />}
        {tarotRoute.view === 'card-detail' && resolvedCard && (
          <TarotCardDetailView {...navProps} card={resolvedCard} />
        )}
        {(tarotRoute.view === 'invalid' ||
          (tarotRoute.view === 'card-detail' && !resolvedCard)) && (
          <TarotInvalidRouteView rawPath={tarotRoute.rawPath} onNavigateTarot={navigateTarot} />
        )}
      </div>
    </div>
  );
};

export default TarotModule;
