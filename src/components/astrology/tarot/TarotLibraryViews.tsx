/**
 * ASTRO MILAAN — Tarot Card Library (`/tarot/cards`) & 78 Individual Card Detail Views (`/tarot/cards/:slug`)
 *
 * Implements Phase 7 (Complete 78-Card Library with filter tabs & live search)
 * and individual card pages with bespoke card artwork, Upright/Reversed preview toggle,
 * symbolism, love/career/finance/personal growth meanings, curated Yes/No reference,
 * related cards, and FAQs.
 */

import React, { useState, useMemo } from 'react';
import {
  Search,
  X,
  ArrowRight,
  RotateCw,
  Heart,
  Briefcase,
  Coins,
  Compass,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import {
  TAROT_CARDS,
  MAJOR_ARCANA_CARDS,
  MINOR_ARCANA_CARDS,
  WANDS_CARDS,
  CUPS_CARDS,
  SWORDS_CARDS,
  PENTACLES_CARDS,
  TAROT_READING_OPTIONS,
  TarotCard,
  TarotOrientation,
  YesNoAnswer,
  getRelatedTarotCards,
} from '../../../data/tarotCardData';
import { TarotCardFace } from './TarotCardArtwork';
import {
  TarotBreadcrumb,
  TarotAstrologerCtaBanner,
  TarotRelatedServicesSection,
  TarotFaqAccordion,
} from './TarotSharedComponents';

interface LibraryNavProps {
  onGoHome: () => void;
  onGoAstrology: () => void;
  onNavigateTarot: (path: string) => void;
}

export type TarotLibraryFilter =
  | 'all'
  | 'major'
  | 'minor'
  | 'Wands'
  | 'Cups'
  | 'Swords'
  | 'Pentacles';

const FILTER_TABS: { id: TarotLibraryFilter; label: string; count: number }[] = [
  { id: 'all', label: 'All Cards', count: TAROT_CARDS.length },
  { id: 'major', label: 'Major Arcana', count: MAJOR_ARCANA_CARDS.length },
  { id: 'minor', label: 'Minor Arcana', count: MINOR_ARCANA_CARDS.length },
  { id: 'Wands', label: 'Wands', count: WANDS_CARDS.length },
  { id: 'Cups', label: 'Cups', count: CUPS_CARDS.length },
  { id: 'Swords', label: 'Swords', count: SWORDS_CARDS.length },
  { id: 'Pentacles', label: 'Pentacles', count: PENTACLES_CARDS.length },
];

function getInitialLibraryFilter(): TarotLibraryFilter {
  if (typeof window === 'undefined') return 'all';
  const param = new URLSearchParams(window.location.search).get('filter')?.toLowerCase();
  if (param === 'major') return 'major';
  if (param === 'minor') return 'minor';
  if (param === 'wands') return 'Wands';
  if (param === 'cups') return 'Cups';
  if (param === 'swords') return 'Swords';
  if (param === 'pentacles') return 'Pentacles';
  return 'all';
}

/* ============================================================================
 * 1. TAROT CARD LIBRARY (`/tarot/cards`)
 * ============================================================================ */
export const TarotCardLibraryView: React.FC<LibraryNavProps> = ({
  onGoHome,
  onGoAstrology,
  onNavigateTarot,
}) => {
  const [activeFilter, setActiveFilter] = useState<TarotLibraryFilter>(() =>
    getInitialLibraryFilter()
  );
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCards = useMemo(() => {
    let base: TarotCard[] = TAROT_CARDS;
    if (activeFilter === 'major') {
      base = MAJOR_ARCANA_CARDS;
    } else if (activeFilter === 'minor') {
      base = MINOR_ARCANA_CARDS;
    } else if (activeFilter !== 'all') {
      base = MINOR_ARCANA_CARDS.filter(card => card.suit === activeFilter);
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;

    return base.filter(card => {
      const haystack = [
        card.name,
        card.arcana,
        card.suit ?? '',
        card.element,
        card.astrologyAssociation,
        card.shortDescription,
        ...card.keywords.upright,
        ...card.keywords.reversed,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeFilter, searchQuery]);

  return (
    <div className="space-y-10">
      <TarotBreadcrumb
        items={[
          { label: 'Home', href: '/', onClick: onGoHome },
          { label: 'Astrology', href: '/astrology', onClick: onGoAstrology },
          { label: 'Tarot', href: '/tarot', onClick: () => onNavigateTarot('/tarot') },
          { label: 'All 78 Tarot Cards', href: '/tarot/cards' },
        ]}
      />

      {/* Editorial Header */}
      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-[#8B5A19] tabular-nums">
          Complete Traditional Deck · 22 Major Arcana · 56 Minor Arcana
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]">
          All 78 Tarot Cards &amp; Meanings
        </h1>
        <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
          Explore every card in the traditional 78-card Tarot deck. Filter by Arcana or suit, search
          by theme or keyword, and open any card to read its symbolism, upright and reversed
          interpretations, love and career guidance, and curated Yes/No mapping.
        </p>
      </header>

      {/* Filter Tabs + Search Controls */}
      <section
        aria-label="Filter and search Tarot cards"
        className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-4 sm:p-6 space-y-4"
      >
        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter Tarot cards by Arcana or Suit"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTER_TABS.map(tab => {
            const isSelected = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isSelected
                    ? 'bg-[#6B2B12] text-[#FFFDF7]'
                    : 'bg-[#FFF6DF] text-[#6B2B12] border border-[#E9C97E] hover:bg-[#FFEDBE]'
                }`}
              >
                {tab.label}{' '}
                <span className={`ml-1 tabular-nums ${isSelected ? 'text-[#FFC43D]' : 'text-[#8B5A19]'}`}>
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input & Result Count */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#8B5A19] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search card name, suit, element, or keyword (e.g. Star, Cups, Fire)..."
              aria-label="Search all 78 Tarot cards"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FFF6DF]/70 border border-[#E6C77E] text-sm text-[#3F1A0B] placeholder:text-[#96735B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] focus:border-[#D9A234]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear card search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A543E] hover:text-[#6B2B12] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm font-medium text-[#7A543E] tabular-nums">
            Showing <strong className="text-[#6B2B12]">{filteredCards.length}</strong> of{' '}
            {TAROT_CARDS.length} Tarot cards
          </p>
        </div>
      </section>

      {/* Cards Grid */}
      {filteredCards.length > 0 ? (
        <section aria-label="Tarot card directory">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredCards.map(card => (
              <a
                key={card.slug}
                href={`/tarot/cards/${card.slug}`}
                onClick={e => {
                  e.preventDefault();
                  onNavigateTarot(`/tarot/cards/${card.slug}`);
                }}
                className="group rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] p-4 flex flex-col gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <div className="flex items-start gap-4">
                  <div className="w-24 shrink-0">
                    <TarotCardFace card={card} orientation="upright" compact />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-[11px] font-medium text-[#8B5A19]">
                      {card.suit ? `${card.suit} · ${card.element}` : `Major Arcana · ${card.romanNumeral}`}
                    </p>
                    <h2 className="text-base sm:text-lg font-serif font-bold text-[#6B2B12] group-hover:text-[#9A4218] transition-colors leading-snug">
                      {card.name}
                    </h2>
                    <p className="text-xs text-[#6E4D3B] leading-relaxed line-clamp-3">
                      {card.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F3E2B8] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#7A543E] truncate">
                    {card.keywords.upright.slice(0, 2).join(' · ')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#6B2B12] group-hover:text-[#9A4218] shrink-0">
                    Meaning
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-10 text-center space-y-3">
          <p className="text-lg font-serif font-bold text-[#6B2B12]">
            No Tarot cards matched &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-sm text-[#6E4D3B]">
            Try searching for a card name like The Star, Ace of Cups, or Knight of Wands, or reset
            your filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveFilter('all');
              setSearchQuery('');
            }}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] text-sm font-semibold transition-colors cursor-pointer"
          >
            Show All 78 Cards
          </button>
        </div>
      )}

      <TarotAstrologerCtaBanner />
      <TarotRelatedServicesSection />
    </div>
  );
};

/* ============================================================================
 * 2. INDIVIDUAL TAROT CARD DETAIL PAGE (`/tarot/cards/:slug`)
 * ============================================================================ */
function YesNoAnswerIcon({ answer }: { answer: YesNoAnswer }) {
  if (answer === 'Yes') {
    return <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />;
  }
  if (answer === 'No') {
    return <XCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />;
  }
  if (answer === 'Maybe / Wait') {
    return <Clock className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />;
  }
  return <HelpCircle className="w-4 h-4 text-[#6B2B12] shrink-0" aria-hidden="true" />;
}

export const TarotCardDetailView: React.FC<LibraryNavProps & { card: TarotCard }> = ({
  card,
  onGoHome,
  onGoAstrology,
  onNavigateTarot,
}) => {
  const [previewOrientation, setPreviewOrientation] = useState<TarotOrientation>('upright');
  const relatedCards = useMemo(() => getRelatedTarotCards(card), [card]);

  const lifeAreas = [
    {
      title: 'Love & Relationships',
      icon: Heart,
      upright: card.loveMeaning.upright,
      reversed: card.loveMeaning.reversed,
    },
    {
      title: 'Career & Calling',
      icon: Briefcase,
      upright: card.careerMeaning.upright,
      reversed: card.careerMeaning.reversed,
    },
    {
      title: 'Finances & Stewardship',
      icon: Coins,
      upright: card.financeMeaning.upright,
      reversed: card.financeMeaning.reversed,
    },
    {
      title: 'Personal Growth & Reflection',
      icon: Compass,
      upright: card.personalGrowth.upright,
      reversed: card.personalGrowth.reversed,
    },
  ];

  return (
    <div className="space-y-12">
      <TarotBreadcrumb
        items={[
          { label: 'Home', href: '/', onClick: onGoHome },
          { label: 'Astrology', href: '/astrology', onClick: onGoAstrology },
          { label: 'Tarot', href: '/tarot', onClick: () => onNavigateTarot('/tarot') },
          { label: 'All 78 Cards', href: '/tarot/cards', onClick: () => onNavigateTarot('/tarot/cards') },
          { label: card.name, href: `/tarot/cards/${card.slug}` },
        ]}
      />

      {/* Editorial Card Hero */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
          {/* Card Artwork + Upright/Reversed Preview Toggle */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-52 sm:w-56">
              <TarotCardFace card={card} orientation={previewOrientation} />
            </div>

            <button
              type="button"
              onClick={() =>
                setPreviewOrientation(prev => (prev === 'upright' ? 'reversed' : 'upright'))
              }
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              {previewOrientation === 'upright' ? 'Preview Reversed' : 'Preview Upright'}
            </button>
          </div>

          {/* Card Overview & Structured Attributes */}
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#8B5A19]">
                {card.arcana}
                {card.suit ? ` · Suit of ${card.suit}` : ` · Card ${card.romanNumeral}`} ·{' '}
                {card.element} Element
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]">
                {card.name} Tarot Card Meaning
              </h1>
              <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed max-w-2xl">
                {card.shortDescription}
              </p>
            </div>

            {/* Clean Specification Strip (Zero Pills) */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#F0D9A3]">
              <div>
                <dt className="text-[11px] font-medium text-[#8B5A19]">Arcana</dt>
                <dd className="text-sm font-semibold text-[#6B2B12] mt-0.5">{card.arcana}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[#8B5A19]">Suit / Number</dt>
                <dd className="text-sm font-semibold text-[#6B2B12] mt-0.5">
                  {card.suit ? `${card.suit} (${card.number})` : `Major ${card.romanNumeral}`}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[#8B5A19]">Element</dt>
                <dd className="text-sm font-semibold text-[#6B2B12] mt-0.5">{card.element}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-[#8B5A19]">Astrology</dt>
                <dd className="text-sm font-semibold text-[#6B2B12] mt-0.5">
                  {card.astrologyAssociation}
                </dd>
              </div>
            </dl>

            {/* Upright & Reversed Keywords */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-semibold text-[#6B2B12]">Upright Keywords</p>
                <p className="text-[#5C4030] mt-1">{card.keywords.upright.join(' · ')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#6B2B12]">Reversed Keywords</p>
                <p className="text-[#5C4030] mt-1">{card.keywords.reversed.join(' · ')}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTarot('/tarot/one-card-reading')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                Start a Tarot Reading
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTarot('/tarot/cards')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-[#6B2B12] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Back to All 78 Cards
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Symbolism & Archetype */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-6 sm:p-8 space-y-3">
        <h2 className="text-2xl font-serif font-bold text-[#6B2B12]">
          Symbolism &amp; Visual Language of {card.name}
        </h2>
        <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed max-w-4xl">
          {card.symbolism}
        </p>
      </section>

      {/* Core Upright & Reversed Meanings */}
      <section aria-label="Upright and reversed core meanings" className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 space-y-2.5">
          <p className="text-xs font-semibold text-[#8B5A19]">Upright Orientation</p>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
            {card.name} Upright Meaning
          </h2>
          <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
            {card.uprightMeaning}
          </p>
        </article>

        <article className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 space-y-2.5">
          <p className="text-xs font-semibold text-[#8B5A19]">Reversed Orientation</p>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
            {card.name} Reversed Meaning
          </h2>
          <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
            {card.reversedMeaning}
          </p>
        </article>
      </section>

      {/* Life-Area Interpretations */}
      <section aria-labelledby="card-life-areas-heading" className="space-y-5">
        <div>
          <h2
            id="card-life-areas-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]"
          >
            Love, Career, Finance &amp; Personal Growth
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B]">
            How {card.name} speaks across key areas of everyday life in both upright and reversed
            orientations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {lifeAreas.map(area => {
            const Icon = area.icon;
            return (
              <article
                key={area.title}
                className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-6 space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#FFF6DF] border border-[#F0D9A3] text-[#6B2B12] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-serif font-bold text-[#6B2B12]">{area.title}</h3>
                </div>

                <div className="space-y-3 text-sm leading-relaxed">
                  <div>
                    <p className="text-xs font-semibold text-[#8B5A19]">Upright</p>
                    <p className="text-[#5C4030] mt-0.5">{area.upright}</p>
                  </div>
                  <div className="pt-3 border-t border-[#F4E5C0]">
                    <p className="text-xs font-semibold text-[#8B5A19]">Reversed</p>
                    <p className="text-[#5C4030] mt-0.5">{area.reversed}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Curated Yes / No Reading Mapping */}
      <section
        aria-labelledby="card-yesno-heading"
        className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2 id="card-yesno-heading" className="text-2xl font-serif font-bold text-[#6B2B12]">
            {card.name} in a Yes / No Tarot Reading
          </h2>
          <p className="mt-1 text-sm text-[#6E4D3B]">
            ASTRO MILAAN uses a documented, card-specific 78-card matrix rather than assuming every
            upright card means Yes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#FFF6DF]/75 border border-[#F0D9A3] p-5 space-y-2">
            <div className="flex items-center gap-2">
              <YesNoAnswerIcon answer={card.yesNo.upright.answer} />
              <span className="text-xs font-semibold text-[#8B5A19]">Upright Outcome:</span>
              <span className="text-sm font-bold text-[#6B2B12]">{card.yesNo.upright.answer}</span>
            </div>
            <p className="text-sm text-[#5C4030] leading-relaxed">{card.yesNo.upright.reason}</p>
          </div>

          <div className="rounded-xl bg-[#FFF6DF]/75 border border-[#F0D9A3] p-5 space-y-2">
            <div className="flex items-center gap-2">
              <YesNoAnswerIcon answer={card.yesNo.reversed.answer} />
              <span className="text-xs font-semibold text-[#8B5A19]">Reversed Outcome:</span>
              <span className="text-sm font-bold text-[#6B2B12]">
                {card.yesNo.reversed.answer}
              </span>
            </div>
            <p className="text-sm text-[#5C4030] leading-relaxed">{card.yesNo.reversed.reason}</p>
          </div>
        </div>
      </section>

      {/* Journaling / Reflection Prompt */}
      <section className="rounded-2xl bg-[#FFF9EB] border border-[#E9C97E] p-6 sm:p-7 space-y-2">
        <p className="text-xs font-semibold text-[#8B5A19]">Contemplative Reflection Prompt</p>
        <p className="text-lg sm:text-xl font-serif font-semibold text-[#6B2B12] leading-relaxed">
          &ldquo;{card.reflectionQuestion}&rdquo;
        </p>
      </section>

      {/* Related Tarot Cards */}
      {relatedCards.length > 0 && (
        <section aria-labelledby="related-tarot-cards-heading" className="space-y-5">
          <div>
            <h2
              id="related-tarot-cards-heading"
              className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]"
            >
              Related Tarot Cards
            </h2>
            <p className="mt-1 text-sm text-[#6E4D3B]">
              Compare {card.name} with neighboring archetypes and complementary Tarot symbols.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {relatedCards.map(rel => (
              <a
                key={rel.slug}
                href={`/tarot/cards/${rel.slug}`}
                onClick={e => {
                  e.preventDefault();
                  onNavigateTarot(`/tarot/cards/${rel.slug}`);
                }}
                className="group rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] p-4 flex items-start gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <div className="w-20 shrink-0">
                  <TarotCardFace card={rel} orientation="upright" compact />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] font-medium text-[#8B5A19]">
                    {rel.suit ? `${rel.suit} · ${rel.element}` : `Major Arcana · ${rel.romanNumeral}`}
                  </p>
                  <h3 className="text-base font-serif font-bold text-[#6B2B12] group-hover:text-[#9A4218]">
                    {rel.name}
                  </h3>
                  <p className="text-xs text-[#6E4D3B] line-clamp-2">{rel.shortDescription}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Start a Tarot Reading CTA Grid */}
      <section
        aria-labelledby="start-reading-from-card-heading"
        className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2
            id="start-reading-from-card-heading"
            className="text-2xl font-serif font-bold text-[#6B2B12]"
          >
            Start a Free Tarot Reading
          </h2>
          <p className="mt-1 text-sm text-[#6E4D3B]">
            Ready to shuffle all 78 cards? Choose one of our four interactive Tarot spreads.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {TAROT_READING_OPTIONS.map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onNavigateTarot(opt.route)}
              className="p-4 rounded-xl bg-[#FFF6DF] hover:bg-[#FFEDBE] border border-[#E9C97E] text-left transition-colors flex flex-col justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              <div>
                <p className="text-[11px] font-medium text-[#8B5A19]">{opt.cardCountLabel}</p>
                <p className="text-sm font-serif font-bold text-[#6B2B12] mt-0.5">{opt.title}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B2B12]">
                Start Reading
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Card FAQs */}
      <TarotFaqAccordion
        heading={`Frequently Asked Questions About ${card.name}`}
        faqs={card.faqs}
      />

      <TarotAstrologerCtaBanner />
      <TarotRelatedServicesSection />
    </div>
  );
};
