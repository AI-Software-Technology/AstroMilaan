/**
 * ASTRO MILAAN — Shared UI Components for Zodiac Compatibility Module
 *
 * Maintains ASTRO MILAAN's warm cream (#FFF6DF), gold (#FFC43D), brown (#6B2B12),
 * and ivory card (#FFFDF7) visual system with crisp single-elevation hairline
 * borders, unboxed typographic metadata, accessible controls, and resilient
 * zodiac artwork fallbacks.
 */

import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Phone,
  MessageCircle,
  Sun,
  Heart,
  ScrollText,
  Scale,
} from 'lucide-react';
import { ZodiacSignSlug } from '../../../types';
import {
  CompatibilityFaqItem,
  ZodiacCompatibilityProfile,
  ZODIAC_COMPATIBILITY_PROFILES,
} from '../../../data/zodiacCompatibilityData';
import { useApp } from '../../../context/AppContext';
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';

export interface BreadcrumbLink {
  label: string;
  href: string;
  onClick?: () => void;
}

const ZODIAC_TEXT_GLYPH: Record<ZodiacSignSlug, string> = {
  aries: '\u2648\uFE0E',
  taurus: '\u2649\uFE0E',
  gemini: '\u264A\uFE0E',
  cancer: '\u264B\uFE0E',
  leo: '\u264C\uFE0E',
  virgo: '\u264D\uFE0E',
  libra: '\u264E\uFE0E',
  scorpio: '\u264F\uFE0E',
  sagittarius: '\u2650\uFE0E',
  capricorn: '\u2651\uFE0E',
  aquarius: '\u2652\uFE0E',
  pisces: '\u2653\uFE0E',
};

const ELEMENT_MEDALLION_RING: Record<ZodiacCompatibilityProfile['element'], { accent: string; innerBg: string }> = {
  Fire: { accent: '#C45B18', innerBg: '#FFF4DC' },
  Earth: { accent: '#7E6520', innerBg: '#F9F3DF' },
  Air: { accent: '#5D6E82', innerBg: '#F6F4EA' },
  Water: { accent: '#2D6B73', innerBg: '#F2F6F3' },
};

/**
 * Resilient Zodiac Illustration: renders an ornate Vedic golden SVG medallion
 * immediately (so cards never look blank) and smoothly reveals the external
 * emblem artwork once loaded.
 */
export const ZodiacEmblemImage: React.FC<{
  profile: ZodiacCompatibilityProfile;
  sizeClass?: string;
  priority?: boolean;
  altOverride?: string;
}> = ({ profile, sizeClass = 'w-20 h-20', priority = false, altOverride }) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [profile.slug, profile.imageUrl]);

  const altText =
    altOverride ||
    `${profile.name} (${profile.sanskritName}) zodiac sign illustration — ${profile.element} sign ruled by ${profile.rulingPlanet}`;

  const palette = ELEMENT_MEDALLION_RING[profile.element];
  const glyph = ZODIAC_TEXT_GLYPH[profile.slug] || profile.symbol;

  return (
    <div
      className={`relative ${sizeClass} rounded-full overflow-hidden border border-[#D9A74A] shrink-0 flex items-center justify-center select-none`}
      style={{ backgroundColor: palette.innerBg }}
    >
      {/* Ornate Vedic Celestial Medallion Base (always rendered, zero blank state) */}
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full"
        role={failed || !loaded ? 'img' : undefined}
        aria-label={failed || !loaded ? altText : undefined}
        aria-hidden={loaded && !failed ? true : undefined}
      >
        <defs>
          <radialGradient id={`medallion-${profile.slug}`} cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="72%" stopColor="#FCE9BE" />
            <stop offset="100%" stopColor="#EBC674" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="49" fill={`url(#medallion-${profile.slug})`} />
        <circle cx="50" cy="50" r="44" fill="none" stroke="#C58E2B" strokeWidth="1.2" strokeDasharray="2.5 2.5" />
        <circle cx="50" cy="50" r="36" fill="#FFFDF7" fillOpacity="0.88" stroke={palette.accent} strokeWidth="1.4" />
        {/* 8-point cardinal sacred rays */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
          <line
            key={deg}
            x1="50"
            y1="8"
            x2="50"
            y2="13"
            stroke="#9A6218"
            strokeWidth="1.3"
            strokeLinecap="round"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        <text
          x="50"
          y="53"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#6B2B12"
          fontSize="34"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="600"
        >
          {glyph}
        </text>
        <text
          x="50"
          y="78"
          textAnchor="middle"
          fill={palette.accent}
          fontSize="7.5"
          fontFamily="system-ui, sans-serif"
          fontWeight="700"
          letterSpacing="1.1"
        >
          {profile.sanskritName.toUpperCase()}
        </text>
      </svg>

      {/* Progressive external artwork overlay (only shown once verified loaded) */}
      {!failed && profile.imageUrl && (
        <img
          src={profile.imageUrl}
          alt={altText}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={e => {
            if (e.currentTarget.naturalWidth > 0) setLoaded(true);
          }}
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};

/**
 * Accessible Breadcrumb Navigation matching BreadcrumbList JSON-LD.
 */
export const CompatibilityBreadcrumb: React.FC<{ items: BreadcrumbLink[] }> = ({ items }) => {
  return (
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
};

/**
 * Responsive 12-sign grid for Landing ("Choose Your Sign") or Sign page ("Choose Your Partner Sign").
 */
export const ZodiacSignCardGrid: React.FC<{
  mode: 'single' | 'partner';
  baseSign?: ZodiacCompatibilityProfile;
  excludeSlug?: ZodiacSignSlug;
  activePartnerSlug?: ZodiacSignSlug;
  onSelectSign: (slug: ZodiacSignSlug) => void;
}> = ({ mode, baseSign, excludeSlug, activePartnerSlug, onSelectSign }) => {
  const signs = excludeSlug
    ? ZODIAC_COMPATIBILITY_PROFILES.filter(s => s.slug !== excludeSlug)
    : ZODIAC_COMPATIBILITY_PROFILES;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {signs.map(sign => {
        const href =
          mode === 'partner' && baseSign
            ? `/compatibility/${baseSign.slug}/${sign.slug}`
            : `/compatibility/${sign.slug}`;
        const isCurrent = activePartnerSlug === sign.slug;
        const cardTitle =
          mode === 'partner' && baseSign ? `${baseSign.name} & ${sign.name}` : sign.name;
        const actionText =
          mode === 'partner' && baseSign
            ? isCurrent
              ? 'Viewing Match'
              : 'Check Match'
            : 'View Compatibility';

        return (
          <a
            key={sign.slug}
            href={href}
            onClick={e => {
              e.preventDefault();
              onSelectSign(sign.slug);
            }}
            aria-current={isCurrent ? 'page' : undefined}
            className={`group flex flex-col items-center text-center p-4 sm:p-5 rounded-2xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
              isCurrent
                ? 'bg-[#FFF6DF] border-[#C98A1A] ring-1 ring-[#FFC43D]'
                : 'bg-[#FFFDF7] border-[#F0D9A3] hover:border-[#D9A234] hover:-translate-y-0.5'
            }`}
          >
            <ZodiacEmblemImage
              profile={sign}
              sizeClass="w-16 h-16 sm:w-20 sm:h-20 mb-3"
              altOverride={`${sign.name} (${sign.symbol}) zodiac sign compatibility emblem`}
            />

            <div className="flex items-center justify-center gap-1.5">
              <span className="text-base sm:text-lg font-serif font-bold text-[#6B2B12]">
                {cardTitle}
              </span>
              <span className="text-sm text-[#B87D14]" aria-hidden="true">
                {sign.symbol}
              </span>
            </div>

            <p className="mt-1 text-xs text-[#7A543E]">
              {sign.dateRange}
            </p>

            <p className="mt-1 text-[11px] text-[#8E6A4E]">
              {sign.element} · {sign.modality}
            </p>

            <span className="mt-3 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#6B2B12] group-hover:text-[#9A4218] transition-colors whitespace-nowrap">
              {actionText}
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </a>
        );
      })}
    </div>
  );
};

/**
 * Talk to Astrologer / Chat with Astrologer Conversion Strip.
 */
export const AstrologerConsultationBanner: React.FC<{
  title?: string;
  description?: string;
}> = ({
  title = 'Looking for Deeper Relationship Clarity Beyond Sun Signs?',
  description = 'Speak with verified ASTRO MILAAN Vedic astrologers for grounded, non-superstitious guidance on birth-chart synastry, Dasha timing, and marriage compatibility.',
}) => {
  const { openConsultationDirectory } = useApp();

  return (
    <section
      aria-label="Astrologer consultation options"
      className="rounded-2xl bg-[#6B2B12] text-[#FFFDF7] p-6 sm:p-8 lg:p-10 border border-[#8E3F1D]"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#FFD97D] mb-2">
            Verified Vedic Scholars · Non-Superstitious Guidance
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight [text-wrap:balance]">
            {title}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#F7E6C4] leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => openConsultationDirectory('call')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F5B427] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
            Talk to Astrologer
          </button>
          <button
            type="button"
            onClick={() => openConsultationDirectory('chat')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFFDF7]/10 hover:bg-[#FFFDF7]/20 border border-[#FFD97D]/45 text-[#FFFDF7] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            Chat with Astrologer
          </button>
        </div>
      </div>
    </section>
  );
};

/**
 * Phase 9: Explore More Astrology Services (6 real working ASTRO MILAAN routes).
 */
export const ExploreAstrologyServicesSection: React.FC<{
  activeSign?: ZodiacSignSlug;
}> = ({ activeSign = 'aries' }) => {
  const { navigateHoroscope, openAstroSubPage, openConsultationDirectory } = useApp();

  const openServiceSlug = (slug: string) => {
    const item = getAstroSubPageBySlug(slug);
    if (item) openAstroSubPage(item);
  };

  const services = [
    {
      id: 'daily-horoscope',
      title: 'Daily Horoscope',
      description: 'Today’s sidereal planetary transit forecast and practical guidance across all 12 signs.',
      href: `/astrology/horoscope/daily/${activeSign}`,
      icon: Sun,
      onClick: () =>
        navigateHoroscope({
          isActive: true,
          viewMode: 'reading',
          period: 'daily',
          dayVariant: 'today',
          sign: activeSign,
          offset: 0,
        }),
    },
    {
      id: 'love-horoscope',
      title: 'Love Horoscope',
      description: 'Read today’s Love & Relationship planetary outlook tailored to your zodiac sign.',
      href: `/astrology/horoscope/daily/${activeSign}`,
      icon: Heart,
      onClick: () =>
        navigateHoroscope({
          isActive: true,
          viewMode: 'reading',
          period: 'daily',
          dayVariant: 'today',
          sign: activeSign,
          offset: 0,
        }),
    },
    {
      id: 'free-kundli',
      title: 'Free Kundli',
      description: 'Generate your full Vedic Janam Kundli with D1–D60 charts, Vimshottari Dasha, and PDF.',
      href: '/astrology/services/free-kundli',
      icon: ScrollText,
      onClick: () => openServiceSlug('free-kundli'),
    },
    {
      id: 'kundli-matching',
      title: 'Kundli Matching',
      description: 'Traditional 36-Guna Ashtakoota marriage matching with Manglik, Nadi, Bhakoot & D1/D9 charts.',
      href: '/astrology/services/kundli-matching',
      icon: Scale,
      onClick: () => openServiceSlug('kundli-matching'),
    },
    {
      id: 'talk-astrologer',
      title: 'Talk to Astrologer',
      description: 'Book a private voice consultation with verified Parashari, KP, and Jaimini astrologers.',
      href: '/astrology/astrologers',
      icon: Phone,
      onClick: () => openConsultationDirectory('call'),
    },
    {
      id: 'chat-astrologer',
      title: 'Chat with Astrologer',
      description: 'Start a live text consultation with trusted ASTRO MILAAN scholars anytime.',
      href: '/astrology/astrologers',
      icon: MessageCircle,
      onClick: () => openConsultationDirectory('chat'),
    },
  ];

  return (
    <section aria-labelledby="explore-more-astrology-services" className="space-y-5">
      <div>
        <h2
          id="explore-more-astrology-services"
          className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
        >
          Explore More Astrology Services
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B] max-w-2xl">
          Continue your astrological exploration with ASTRO MILAAN’s verified tools and consultations.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map(svc => {
          const Icon = svc.icon;
          return (
            <a
              key={svc.id}
              href={svc.href}
              onClick={e => {
                e.preventDefault();
                svc.onClick();
              }}
              className="group flex flex-col justify-between p-5 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#FFF6DF] border border-[#F0D9A3] flex items-center justify-center text-[#6B2B12] mb-3.5">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-serif font-bold text-[#6B2B12]">{svc.title}</h3>
                <p className="mt-1.5 text-sm text-[#6E4D3B] leading-relaxed">{svc.description}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B2B12] group-hover:text-[#9A4218] transition-colors">
                Explore {svc.title}
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
};

/**
 * Accessible FAQ Accordion Component.
 */
export const CompatibilityFaqAccordion: React.FC<{
  title: string;
  subtitle?: string;
  faqs: CompatibilityFaqItem[];
}> = ({ title, subtitle, faqs }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section aria-labelledby="compatibility-faq-heading" className="space-y-5">
      <div>
        <h2
          id="compatibility-faq-heading"
          className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
        >
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B] max-w-2xl">{subtitle}</p>
        )}
      </div>

      <div className="divide-y divide-[#F0D9A3] rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] overflow-hidden">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={faq.question}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left hover:bg-[#FFF6DF]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFC43D]"
              >
                <span className="text-sm sm:text-base font-semibold text-[#6B2B12]">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#9A6B2F] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 pt-1 text-sm sm:text-[15px] text-[#5C4030] leading-relaxed">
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
