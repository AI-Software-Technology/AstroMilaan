/**
 * ASTRO MILAAN — Shared Tarot UI Components
 *
 * Reusable breadcrumbs, interactive 78-card shuffled deck selector, share button,
 * astrologer consultation banner, related ASTRO MILAAN astrology services, and
 * accessible FAQ disclosures.
 */

import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Phone,
  MessageCircle,
  Shuffle,
  Share2,
  Check,
  Sun,
  Heart,
  ScrollText,
  Scale,
  Compass,
} from 'lucide-react';
import { TarotCard, TarotFaqItem } from '../../../data/tarotCardData';
import { useApp } from '../../../context/AppContext';
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';
import { TarotCardBack } from './TarotCardArtwork';

export interface TarotBreadcrumbItem {
  label: string;
  href: string;
  onClick?: () => void;
}

export const TarotBreadcrumb: React.FC<{ items: TarotBreadcrumbItem[] }> = ({ items }) => (
  <nav aria-label="Breadcrumb" className="mb-5">
    <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#7A543E]">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <li key={`${item.href}-${idx}`} className="flex items-center gap-1.5">
            {idx > 0 && (
              <ChevronRight className="w-3.5 h-3.5 text-[#C59B4E] shrink-0" aria-hidden="true" />
            )}
            {isLast ? (
              <span className="font-semibold text-[#6B2B12]" aria-current="page">
                {item.label}
              </span>
            ) : (
              <a
                href={item.href}
                onClick={e => {
                  if (item.onClick) {
                    e.preventDefault();
                    item.onClick();
                  }
                }}
                className="hover:text-[#6B2B12] hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded"
              >
                {item.label}
              </a>
            )}
          </li>
        );
      })}
    </ol>
  </nav>
);

/**
 * Interactive 78-card Shuffled Deck Picker.
 * Renders all 78 face-down cards in an approachable fanned/grid deck where users
 * can click any card to draw it without duplicates, or reshuffle the full 78-card deck.
 */
export const TarotDeckPicker: React.FC<{
  deck: TarotCard[];
  selectedIndices: number[];
  maxSelections: number;
  onPickIndex: (deckIndex: number) => void;
  onReshuffle: () => void;
  shuffling: boolean;
  promptLabel: string;
}> = ({
  deck,
  selectedIndices,
  maxSelections,
  onPickIndex,
  onReshuffle,
  shuffling,
  promptLabel,
}) => {
  const remaining = Math.max(0, maxSelections - selectedIndices.length);

  return (
    <div className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#8B5A19] tabular-nums">
            Full 78-Card Shuffled Deck · {selectedIndices.length} of {maxSelections} selected
          </p>
          <p className="text-sm font-semibold text-[#6B2B12] mt-0.5">{promptLabel}</p>
        </div>

        <button
          type="button"
          onClick={onReshuffle}
          disabled={shuffling}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
        >
          <Shuffle className={`w-4 h-4 ${shuffling ? 'animate-spin' : ''}`} aria-hidden="true" />
          {shuffling ? 'Shuffling 78 Cards...' : 'Shuffle Deck'}
        </button>
      </div>

      {/* All 78 cards arranged cleanly as a dense, responsive tactile fan/spread */}
      <div
        role="group"
        aria-label="Shuffled 78-card Tarot deck"
        className={`relative rounded-xl bg-[#FFF6DF]/70 border border-[#F0D9A3] p-3 sm:p-4 transition-opacity duration-200 ${
          shuffling ? 'opacity-50' : 'opacity-100'
        }`}
      >
        <div className="grid grid-cols-10 sm:grid-cols-[repeat(13,minmax(0,1fr))] lg:grid-cols-[repeat(26,minmax(0,1fr))] gap-1 sm:gap-1.5">
          {deck.map((card, idx) => {
            const isSelected = selectedIndices.includes(idx);
            const isDisabled = isSelected || remaining === 0 || shuffling;

            return (
              <button
                key={`${card.id}-${idx}`}
                type="button"
                disabled={isDisabled}
                onClick={() => onPickIndex(idx)}
                aria-label={`Select card ${idx + 1} of 78 from shuffled deck`}
                title={`Card ${idx + 1} of 78`}
                className={`group relative rounded-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isSelected
                    ? 'opacity-25 scale-90 cursor-default'
                    : remaining > 0
                    ? 'hover:-translate-y-1.5 hover:z-10 cursor-pointer'
                    : 'opacity-65 cursor-default'
                }`}
              >
                <TarotCardBack className="w-full rounded-md" />
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-[#7A543E]">
        All 78 Major and Minor Arcana cards are freshly shuffled client-side with zero duplicates.
        {remaining > 0 ? ` Choose ${remaining} more ${remaining === 1 ? 'card' : 'cards'} above.` : ''}
      </p>
    </div>
  );
};

/**
 * Copy-to-clipboard reading share button (no browser alert popups).
 */
export const TarotShareButton: React.FC<{ shareText: string }> = ({ shareText }) => {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'ASTRO MILAAN Tarot Reading',
          text: shareText,
          url: window.location.href,
        });
        return;
      }
    } catch {
      // User dismissed native share sheet or unsupported; fall back to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n\n${window.location.href}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFF6DF] text-sm font-semibold text-[#6B2B12] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          Reading Copied
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4" aria-hidden="true" />
          Share Reading
        </>
      )}
    </button>
  );
};

/**
 * Deep maroon Talk / Chat to Astrologer CTA banner matching ASTRO MILAAN design system.
 */
export const TarotAstrologerCtaBanner: React.FC<{
  heading?: string;
  description?: string;
}> = ({
  heading = 'Want Deeper Personal Guidance Beyond Cards?',
  description = 'Speak with verified ASTRO MILAAN Vedic astrologers and intuitive counselors for grounded, non-superstitious insight tailored to your birth chart and life questions.',
}) => {
  const { openConsultationDirectory } = useApp();

  return (
    <section
      aria-label="Consult ASTRO MILAAN Astrologers"
      className="rounded-2xl bg-[#6B2B12] text-[#FFFDF7] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
    >
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-medium text-[#FFC43D] tracking-wide">
          Verified Scholars · Compassionate, Non-Superstitious Counsel
        </p>
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#FFFDF7] [text-wrap:balance]">
          {heading}
        </h2>
        <p className="text-sm sm:text-base text-[#F8E7C9] leading-relaxed">{description}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => openConsultationDirectory('call')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFFDF7]"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          Talk to Astrologer
        </button>
        <button
          type="button"
          onClick={() => openConsultationDirectory('chat')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7F381B] hover:bg-[#8E4122] border border-[#D4A05A]/45 text-[#FFFDF7] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          Chat with Astrologer
        </button>
      </div>
    </section>
  );
};

/**
 * Phase 11 — Related ASTRO MILAAN Services using actual verified project routes.
 */
export const TarotRelatedServicesSection: React.FC = () => {
  const {
    openAstroSubPage,
    navigateHoroscope,
    navigateCompatibility,
    openConsultationDirectory,
  } = useApp();

  const services = [
    {
      title: 'Free Kundli',
      description: 'Generate your Vedic Janam Kundli with D1–D60 charts, Vimshottari Dasha, and PDF.',
      href: '/astrology/services/free-kundli',
      icon: ScrollText,
      action: () => {
        const item = getAstroSubPageBySlug('free-kundli');
        if (item) openAstroSubPage(item);
      },
    },
    {
      title: 'Kundli Matching',
      description: 'Classical 36-Guna Ashtakoota marriage matching with Manglik, Nadi, and D1/D9 charts.',
      href: '/astrology/services/kundli-matching',
      icon: Scale,
      action: () => {
        const item = getAstroSubPageBySlug('kundli-matching');
        if (item) openAstroSubPage(item);
      },
    },
    {
      title: 'Zodiac Compatibility',
      description: 'Explore all 144 Sun Sign compatibility matches with optional Vedic chart insights.',
      href: '/compatibility',
      icon: Compass,
      action: () => navigateCompatibility('/compatibility'),
    },
    {
      title: 'Daily Horoscope',
      description: 'Read today’s sidereal planetary transit guidance across all 12 zodiac signs.',
      href: '/astrology/horoscope/daily/aries',
      icon: Sun,
      action: () =>
        navigateHoroscope({
          isActive: true,
          viewMode: 'reading',
          period: 'daily',
          dayVariant: 'today',
          sign: 'aries',
          offset: 0,
        }),
    },
    {
      title: 'Love Horoscope',
      description: 'Check today’s emotional and relationship planetary outlook for your zodiac sign.',
      href: '/astrology/horoscope/daily/libra',
      icon: Heart,
      action: () =>
        navigateHoroscope({
          isActive: true,
          viewMode: 'reading',
          period: 'daily',
          dayVariant: 'today',
          sign: 'libra',
          offset: 0,
        }),
    },
    {
      title: 'Talk to Astrologer',
      description: 'Book a private voice consultation with verified ASTRO MILAAN Vedic scholars.',
      href: '/astrology/astrologers',
      icon: Phone,
      action: () => openConsultationDirectory('call'),
    },
    {
      title: 'Chat with Astrologer',
      description: 'Start a live confidential text consultation with trusted astrologers anytime.',
      href: '/astrology/astrologers',
      icon: MessageCircle,
      action: () => openConsultationDirectory('chat'),
    },
  ];

  return (
    <section aria-labelledby="tarot-related-services-heading" className="space-y-5">
      <div>
        <h2
          id="tarot-related-services-heading"
          className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
        >
          Related Astrology Services
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B] max-w-2xl">
          Pair your Tarot reflection with ASTRO MILAAN&apos;s authentic Vedic astrology tools and
          live consultations.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {services.map(service => {
          const Icon = service.icon;
          return (
            <a
              key={service.title}
              href={service.href}
              onClick={e => {
                e.preventDefault();
                service.action();
              }}
              className="group p-5 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] transition-colors flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              <div className="space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#FFF6DF] border border-[#F0D9A3] text-[#6B2B12] flex items-center justify-center">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3 className="text-base font-serif font-bold text-[#6B2B12] group-hover:text-[#9A4218] transition-colors">
                  {service.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#6E4D3B] leading-relaxed">
                  {service.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B2B12] group-hover:text-[#9A4218]">
                Explore {service.title}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
};

export const TarotFaqAccordion: React.FC<{
  heading: string;
  subtitle?: string;
  faqs: TarotFaqItem[];
}> = ({ heading, subtitle, faqs }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section aria-labelledby="tarot-faq-heading" className="space-y-5">
      <div>
        <h2
          id="tarot-faq-heading"
          className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
        >
          {heading}
        </h2>
        {subtitle && <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B]">{subtitle}</p>}
      </div>

      <div className="divide-y divide-[#F0D9A3] rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] overflow-hidden">
        {faqs.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={faq.question}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FFF9EB] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFC43D]"
              >
                <span className="text-sm sm:text-base font-semibold text-[#6B2B12]">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#8B5A19] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 text-sm text-[#5C4030] leading-relaxed max-w-3xl">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
