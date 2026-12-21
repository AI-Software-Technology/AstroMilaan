/**
 * ASTRO MILAAN — Complete Zodiac Compatibility Module
 *
 * Renders all four route modes cleanly from one unified architecture:
 *  1. Landing Page: `/compatibility`
 *  2. 12 Individual Zodiac Pages: `/compatibility/:sign`
 *  3. 144 Detailed Pair Result Pages: `/compatibility/:sign1/:sign2`
 *  4. Invalid Route Recovery View (non-indexed)
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  AlertCircle,
  Compass,
  Heart,
  Sparkles,
  Scale,
  BookOpen,
} from 'lucide-react';
import { ZodiacSignSlug } from '../../../types';
import { useApp } from '../../../context/AppContext';
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';
import {
  COMPATIBILITY_HERO_IMAGE,
  COMPATIBILITY_LANDING_EDUCATIONAL_SECTIONS,
  COMPATIBILITY_LANDING_FAQS,
  ZODIAC_COMPATIBILITY_PROFILES,
  getZodiacCompatibilityProfile,
} from '../../../data/zodiacCompatibilityData';
import {
  COMPATIBILITY_SCORING_BANDS,
  calculateSunSignCompatibility,
} from '../../../utils/zodiacCompatibilityEngine';
import {
  AstrologerConsultationBanner,
  CompatibilityBreadcrumb,
  CompatibilityFaqAccordion,
  ExploreAstrologyServicesSection,
  ZodiacEmblemImage,
  ZodiacSignCardGrid,
} from './CompatibilitySharedComponents';
import { HybridCompatibilityCalculator } from './HybridCompatibilityCalculator';
import { VedicInsightsPanel } from './VedicInsightsPanel';

/**
 * Circular SVG Overall Score Gauge (strictly tabular numerals, crisp ASTRO MILAAN gold/brown).
 */
const ScoreRingGauge: React.FC<{ score: number; bandLabel: string }> = ({ score, bandLabel }) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center shrink-0">
      <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="#F2DFB2"
            strokeWidth="10"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="#6B2B12"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl sm:text-4xl font-serif font-bold text-[#6B2B12] tabular-nums leading-none">
            {score}%
          </span>
          <span className="mt-1 text-[11px] font-semibold text-[#8B5A19]">Overall</span>
        </div>
      </div>
      <p className="mt-2 text-xs sm:text-sm font-semibold text-[#6B2B12]">{bandLabel}</p>
    </div>
  );
};

export const ZodiacCompatibilityModule: React.FC = () => {
  const {
    compatibilityRoute,
    navigateCompatibility,
    compatibilityVedicInsights,
    compatibilityVedicInputs,
    setCompatibilityVedicSession,
    clearCompatibilityVedicSession,
    setCurrentTab,
    openAstroSubPage,
    navigateHoroscope,
    openGame,
  } = useApp();

  const [showVedicEditorOnResult, setShowVedicEditorOnResult] = useState(false);

  const openKundliMatching = () => {
    const item = getAstroSubPageBySlug('kundli-matching');
    if (item) openAstroSubPage(item);
  };

  const openLoveHoroscope = (sign: ZodiacSignSlug) => {
    navigateHoroscope({
      isActive: true,
      viewMode: 'reading',
      period: 'daily',
      dayVariant: 'today',
      sign,
      offset: 0,
    });
  };

  const handleSelectPair = (s1: ZodiacSignSlug, s2: ZodiacSignSlug) => {
    navigateCompatibility(`/compatibility/${s1}/${s2}`);
  };

  const handleVedicReady = (
    insights: Parameters<typeof setCompatibilityVedicSession>[0],
    inputs: Parameters<typeof setCompatibilityVedicSession>[1]
  ) => {
    setCompatibilityVedicSession(insights, inputs);
    setShowVedicEditorOnResult(false);
  };

  // Precompute active sign & pair result cleanly
  const activeSign1 = compatibilityRoute.sign1
    ? getZodiacCompatibilityProfile(compatibilityRoute.sign1)
    : null;
  const activeSign2 = compatibilityRoute.sign2
    ? getZodiacCompatibilityProfile(compatibilityRoute.sign2)
    : null;

  const pairResult = useMemo(() => {
    if (compatibilityRoute.mode === 'pair' && compatibilityRoute.sign1 && compatibilityRoute.sign2) {
      return calculateSunSignCompatibility(compatibilityRoute.sign1, compatibilityRoute.sign2);
    }
    return null;
  }, [compatibilityRoute.mode, compatibilityRoute.sign1, compatibilityRoute.sign2]);

  // Precompute ranked preview list for individual sign page ("Cancer Compatibility With Other Signs")
  const signOtherPairPreviews = useMemo(() => {
    if (compatibilityRoute.mode !== 'sign' || !compatibilityRoute.sign1) return [];
    const base = compatibilityRoute.sign1;
    return ZODIAC_COMPATIBILITY_PROFILES.filter(s => s.slug !== base).map(other => {
      const calc = calculateSunSignCompatibility(base, other.slug);
      return {
        other,
        overallScore: calc.overallScore,
        bandLabel: calc.scoreBandLabel,
        aspectShort: calc.aspectName.split(' ')[0],
        summary: calc.shortOverview,
      };
    });
  }, [compatibilityRoute.mode, compatibilityRoute.sign1]);

  // ===========================================================================
  // VIEW 4: INVALID ROUTE RECOVERY (non-indexed)
  // ===========================================================================
  if (compatibilityRoute.mode === 'invalid') {
    return (
      <div className="bg-[#FFF6DF] min-h-screen py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <CompatibilityBreadcrumb
            items={[
              { label: 'Home', href: '/', onClick: () => setCurrentTab('landing') },
              { label: 'Astrology', href: '/astrology', onClick: () => setCurrentTab('astro_home') },
              {
                label: 'Compatibility',
                href: '/compatibility',
                onClick: () => navigateCompatibility('/compatibility'),
              },
              { label: 'Sign Not Found', href: compatibilityRoute.rawPath },
            ]}
          />

          <div className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-8 text-center space-y-4">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]">
              Zodiac Compatibility Page Not Found
            </h1>
            <p className="text-sm sm:text-base text-[#6E4D3B] max-w-xl mx-auto">
              We could not recognize the zodiac sign in <code className="text-[#6B2B12]">{compatibilityRoute.rawPath}</code>. Choose any of the 12 zodiac signs below to explore love, friendship, and Vedic compatibility.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigateCompatibility('/compatibility')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] font-semibold text-sm transition-colors cursor-pointer"
              >
                Go to Zodiac Compatibility
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <ZodiacSignCardGrid
            mode="single"
            onSelectSign={slug => navigateCompatibility(`/compatibility/${slug}`)}
          />
        </div>
      </div>
    );
  }

  // ===========================================================================
  // VIEW 1: MAIN COMPATIBILITY LANDING PAGE (/compatibility)
  // ===========================================================================
  if (compatibilityRoute.mode === 'landing') {
    return (
      <div className="bg-[#FFF6DF] min-h-screen py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
          <div>
            <CompatibilityBreadcrumb
              items={[
                { label: 'Home', href: '/', onClick: () => setCurrentTab('landing') },
                { label: 'Astrology', href: '/astrology', onClick: () => setCurrentTab('astro_home') },
                { label: 'Compatibility', href: '/compatibility' },
              ]}
            />

            {/* 1. Premium Hero Section */}
            <section className="rounded-3xl bg-[#FFFDF7] border border-[#E9C97E] overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4">
                  <p className="text-xs sm:text-sm font-medium text-[#8B5A19]">
                    Hybrid Sun Sign Compatibility · Optional Vedic Insights
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif font-bold text-[#6B2B12] leading-tight [text-wrap:balance]">
                    Compatibility With Zodiac Sign
                  </h1>
                  <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed max-w-2xl">
                    Explore how all 12 zodiac signs connect across love, chemistry, friendship,
                    communication, and emotional depth. ASTRO MILAAN pairs instant, rule-based Sun
                    Sign matching across all 144 combinations with optional sidereal Vedic Moon and
                    planetary insights—kept transparently distinct so you always know what each
                    tradition reveals.
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs sm:text-sm text-[#7A543E]">
                    <span>144 Zodiac Combinations</span>
                    <span aria-hidden="true">·</span>
                    <span>Instant Results Without Login</span>
                    <span aria-hidden="true">·</span>
                    <span>Lahiri Sidereal Vedic Add-On</span>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#FFF6DF] border-t lg:border-t-0 lg:border-l border-[#F0D9A3] flex items-center justify-center">
                  <img
                    src={COMPATIBILITY_HERO_IMAGE}
                    alt="ASTRO MILAAN golden astrolabe and Sun-Moon zodiac compatibility illustration"
                    className="w-full h-56 sm:h-72 lg:h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* 2. Instant Hybrid Compatibility Calculator */}
          <section aria-label="Zodiac Compatibility Calculator">
            <HybridCompatibilityCalculator
              heading="Check Instant Zodiac Compatibility"
              subheading="Pick any two signs for immediate Sun Sign compatibility, or expand the optional Vedic panel to include sidereal Moon sign and planetary placements."
              onNavigatePair={handleSelectPair}
              onVedicInsightsReady={handleVedicReady}
              initialVedicInputs={compatibilityVedicInputs}
            />
          </section>

          {/* 3. Choose Your Sign — All 12 Zodiac Cards */}
          <section aria-labelledby="choose-your-sign-heading" className="space-y-5">
            <div>
              <h2
                id="choose-your-sign-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
              >
                Choose Your Sign
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B] max-w-2xl">
                Select your zodiac sign to explore personality traits, relationship style, and
                compatibility with every partner sign.
              </p>
            </div>

            <ZodiacSignCardGrid
              mode="single"
              onSelectSign={slug => navigateCompatibility(`/compatibility/${slug}`)}
            />
          </section>

          {/* 4. Talk to Astrologer / Chat with Astrologer CTA */}
          <AstrologerConsultationBanner />

          {/* 5. Related Astrology Services */}
          <ExploreAstrologyServicesSection />

          {/* 6. Educational SEO Content */}
          <section aria-labelledby="compat-guide-heading" className="space-y-6">
            <div>
              <h2
                id="compat-guide-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
              >
                Understanding Zodiac Love Compatibility
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B] max-w-2xl">
                Clear methodology, transparent scoring bands, and how Western Sun Signs complement
                traditional Vedic astrology.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {COMPATIBILITY_LANDING_EDUCATIONAL_SECTIONS.map(sec => (
                <article
                  key={sec.heading}
                  className="p-6 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-2.5"
                >
                  <h3 className="text-lg font-serif font-bold text-[#6B2B12]">{sec.heading}</h3>
                  <p className="text-sm text-[#5C4030] leading-relaxed">{sec.body}</p>
                </article>
              ))}
            </div>

            {/* Scoring Bands Reference */}
            <div className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-5 sm:p-6">
              <h3 className="text-base font-serif font-bold text-[#6B2B12] mb-3">
                ASTRO MILAAN Sun Sign Compatibility Scoring Bands
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {COMPATIBILITY_SCORING_BANDS.map(band => (
                  <div
                    key={band.key}
                    className="p-3.5 rounded-xl bg-[#FFF6DF]/70 border border-[#F0D9A3]"
                  >
                    <p className="text-xs font-bold text-[#6B2B12] tabular-nums">{band.range}</p>
                    <p className="text-sm font-semibold text-[#8B5A19] mt-0.5">{band.label}</p>
                    <p className="text-xs text-[#6E4D3B] mt-1 leading-relaxed">{band.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 7. FAQs */}
          <CompatibilityFaqAccordion
            title="Frequently Asked Questions About Zodiac Compatibility"
            subtitle="Straightforward answers on how Sun Sign matching and optional Vedic Insights work together."
            faqs={COMPATIBILITY_LANDING_FAQS}
          />
        </div>
      </div>
    );
  }

  // ===========================================================================
  // VIEW 2: INDIVIDUAL ZODIAC PAGE (/compatibility/:sign)
  // ===========================================================================
  if (compatibilityRoute.mode === 'sign' && activeSign1) {
    return (
      <div className="bg-[#FFF6DF] min-h-screen py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-14">
          <div>
            <CompatibilityBreadcrumb
              items={[
                { label: 'Home', href: '/', onClick: () => setCurrentTab('landing') },
                { label: 'Astrology', href: '/astrology', onClick: () => setCurrentTab('astro_home') },
                {
                  label: 'Compatibility',
                  href: '/compatibility',
                  onClick: () => navigateCompatibility('/compatibility'),
                },
                { label: `${activeSign1.name} Compatibility`, href: `/compatibility/${activeSign1.slug}` },
              ]}
            />

            {/* 1. Dynamic Zodiac Hero */}
            <section className="rounded-3xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-10">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8">
                <ZodiacEmblemImage
                  profile={activeSign1}
                  sizeClass="w-28 h-28 sm:w-36 sm:h-36"
                  priority
                  altOverride={`${activeSign1.name} (${activeSign1.sanskritName}) zodiac compatibility hero emblem`}
                />

                <div className="flex-1 text-center md:text-left space-y-3">
                  <div className="text-xs sm:text-sm font-medium text-[#8B5A19]">
                    <span>{activeSign1.dateRange}</span>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    <span>Vedic Rashi: {activeSign1.sanskritName}</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-serif font-bold text-[#6B2B12] leading-tight [text-wrap:balance]">
                    {activeSign1.name} Compatibility{' '}
                    <span className="text-[#C58A1E]" aria-hidden="true">
                      {activeSign1.symbol}
                    </span>
                  </h1>

                  <p className="text-base sm:text-lg font-medium text-[#7A3A1E]">
                    {activeSign1.heroTagline}
                  </p>

                  <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed max-w-3xl">
                    {activeSign1.introduction}
                  </p>

                  {/* Element, Ruling Planet, Modality Metadata Strip */}
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#F0D9A3] text-left">
                    <div>
                      <dt className="text-xs text-[#8E6A4E]">Element</dt>
                      <dd className="text-sm font-semibold text-[#6B2B12]">{activeSign1.element}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8E6A4E]">Ruling Planet</dt>
                      <dd className="text-sm font-semibold text-[#6B2B12]">
                        {activeSign1.rulingPlanet}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8E6A4E]">Modality</dt>
                      <dd className="text-sm font-semibold text-[#6B2B12]">
                        {activeSign1.modality}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8E6A4E]">Natural Affinity</dt>
                      <dd className="text-sm font-semibold text-[#6B2B12]">
                        {activeSign1.bestNaturalElements}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>
          </div>

          {/* 2. Are You Compatible? Calculator (defaulted to active sign) */}
          <section aria-label={`${activeSign1.name} compatibility calculator`}>
            <HybridCompatibilityCalculator
              heading={`Are You Compatible With ${activeSign1.name}?`}
              subheading={`Your Sign defaults to ${activeSign1.name}. Choose a Partner's Sign below—or change both signs—for an instant compatibility report.`}
              defaultSign1={activeSign1.slug}
              defaultSign2=""
              onNavigatePair={handleSelectPair}
              onVedicInsightsReady={handleVedicReady}
              initialVedicInputs={compatibilityVedicInputs}
            />
          </section>

          {/* 3. Personality & Love Characteristics */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article className="p-6 sm:p-7 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-3.5">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                {activeSign1.name} Personality &amp; Characteristics
              </h2>
              <p className="text-sm sm:text-[15px] text-[#5C4030] leading-relaxed">
                {activeSign1.personalityOverview}
              </p>
              <div className="pt-2 border-t border-[#F0D9A3]">
                <p className="text-xs font-semibold text-[#8B5A19] mb-1.5">Signature Traits</p>
                <p className="text-sm font-medium text-[#6B2B12]">
                  {activeSign1.coreTraits.join(' · ')}
                </p>
              </div>
            </article>

            <article className="p-6 sm:p-7 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-3.5">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                {activeSign1.name} in Love &amp; Relationships
              </h2>
              <p className="text-sm sm:text-[15px] text-[#5C4030] leading-relaxed">
                {activeSign1.loveCharacteristics}
              </p>
              <dl className="pt-2 border-t border-[#F0D9A3] space-y-2 text-xs sm:text-sm">
                <div>
                  <dt className="font-semibold text-[#6B2B12]">What {activeSign1.name} Needs:</dt>
                  <dd className="text-[#5C4030]">{activeSign1.partnerNeeds}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#6B2B12]">Love Language:</dt>
                  <dd className="text-[#5C4030]">{activeSign1.loveLanguage}</dd>
                </div>
              </dl>
            </article>
          </section>

          {/* 4. Quick Related Links (Love Calculator, Kundli Matching, Love Horoscope) */}
          <section
            aria-label="Related relationship tools"
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            <a
              href="/astrology/games/love-compatibility"
              onClick={e => {
                e.preventDefault();
                openGame('love-compatibility');
              }}
              className="group p-5 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] flex items-center justify-between gap-3 transition-colors"
            >
              <div>
                <p className="text-sm font-serif font-bold text-[#6B2B12]">Love Calculator</p>
                <p className="text-xs text-[#6E4D3B] mt-0.5">
                  Interactive zodiac love explorer for couples
                </p>
              </div>
              <Heart className="w-5 h-5 text-[#B87D14] shrink-0" aria-hidden="true" />
            </a>

            <a
              href="/astrology/services/kundli-matching"
              onClick={e => {
                e.preventDefault();
                openKundliMatching();
              }}
              className="group p-5 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] flex items-center justify-between gap-3 transition-colors"
            >
              <div>
                <p className="text-sm font-serif font-bold text-[#6B2B12]">Kundli Matching</p>
                <p className="text-xs text-[#6E4D3B] mt-0.5">
                  Full 36-Guna Ashtakoota &amp; Manglik check
                </p>
              </div>
              <Scale className="w-5 h-5 text-[#B87D14] shrink-0" aria-hidden="true" />
            </a>

            <a
              href={`/astrology/horoscope/daily/${activeSign1.slug}`}
              onClick={e => {
                e.preventDefault();
                openLoveHoroscope(activeSign1.slug);
              }}
              className="group p-5 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] flex items-center justify-between gap-3 transition-colors"
            >
              <div>
                <p className="text-sm font-serif font-bold text-[#6B2B12]">
                  {activeSign1.name} Love Horoscope
                </p>
                <p className="text-xs text-[#6E4D3B] mt-0.5">
                  Today&apos;s {activeSign1.name} planetary outlook for love
                </p>
              </div>
              <Sparkles className="w-5 h-5 text-[#B87D14] shrink-0" aria-hidden="true" />
            </a>
          </section>

          {/* 5. Choose Your Partner Sign — All 12 Zodiac Cards */}
          <section aria-labelledby="choose-partner-sign-heading" className="space-y-5">
            <div>
              <h2
                id="choose-partner-sign-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
              >
                Choose Your Partner Sign for {activeSign1.name}
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B] max-w-2xl">
                Select any of the 12 zodiac signs—including a same-sign {activeSign1.name} &amp;{' '}
                {activeSign1.name} match—to view full scores and relationship guidance.
              </p>
            </div>

            <ZodiacSignCardGrid
              mode="partner"
              baseSign={activeSign1}
              onSelectSign={partnerSlug => handleSelectPair(activeSign1.slug, partnerSlug)}
            />
          </section>

          {/* 6. [Sign] Compatibility With Other Signs — Quick Overview Table/List */}
          <section aria-labelledby="sign-with-other-signs-heading" className="space-y-5">
            <div>
              <h2
                id="sign-with-other-signs-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
              >
                {activeSign1.name} Compatibility With Other Signs
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#6E4D3B] max-w-2xl">
                Compare how {activeSign1.name} harmonizes with each of the remaining 11 signs at a
                glance.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {signOtherPairPreviews.map(item => (
                <a
                  key={item.other.slug}
                  href={`/compatibility/${activeSign1.slug}/${item.other.slug}`}
                  onClick={e => {
                    e.preventDefault();
                    handleSelectPair(activeSign1.slug, item.other.slug);
                  }}
                  className="group p-5 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] hover:border-[#D9A234] flex items-start gap-4 transition-colors"
                >
                  <ZodiacEmblemImage profile={item.other} sizeClass="w-14 h-14" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-serif font-bold text-[#6B2B12] group-hover:text-[#9A4218] transition-colors">
                        {activeSign1.name} &amp; {item.other.name}
                      </h3>
                      <span className="text-sm font-bold text-[#6B2B12] tabular-nums shrink-0">
                        {item.overallScore}%
                      </span>
                    </div>
                    <p className="text-xs text-[#8B5A19] mt-0.5">
                      {item.bandLabel} · {item.aspectShort} · {item.other.dateRange}
                    </p>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#5C4030] line-clamp-2 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* 7. Astrologer CTA & Related Services */}
          <AstrologerConsultationBanner
            title={`Want Personalized Guidance for Your ${activeSign1.name} Relationship?`}
          />
          <ExploreAstrologyServicesSection activeSign={activeSign1.slug} />

          {/* 8. Sign-Specific FAQs */}
          <CompatibilityFaqAccordion
            title={`${activeSign1.name} Compatibility FAQs`}
            faqs={activeSign1.faqs}
          />
        </div>
      </div>
    );
  }

  // ===========================================================================
  // VIEW 3: DETAILED PAIR RESULT PAGE (/compatibility/:sign1/:sign2)
  // ===========================================================================
  if (compatibilityRoute.mode === 'pair' && pairResult && activeSign1 && activeSign2) {
    const remaining11 = ZODIAC_COMPATIBILITY_PROFILES.filter(s => s.slug !== activeSign1.slug);

    return (
      <div className="bg-[#FFF6DF] min-h-screen py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-14">
          <div>
            <CompatibilityBreadcrumb
              items={[
                { label: 'Home', href: '/', onClick: () => setCurrentTab('landing') },
                { label: 'Astrology', href: '/astrology', onClick: () => setCurrentTab('astro_home') },
                {
                  label: 'Compatibility',
                  href: '/compatibility',
                  onClick: () => navigateCompatibility('/compatibility'),
                },
                {
                  label: activeSign1.name,
                  href: `/compatibility/${activeSign1.slug}`,
                  onClick: () => navigateCompatibility(`/compatibility/${activeSign1.slug}`),
                },
                {
                  label: `${activeSign1.name} & ${activeSign2.name}`,
                  href: `/compatibility/${activeSign1.slug}/${activeSign2.slug}`,
                },
              ]}
            />

            {/* 1. Couple Compatibility Hero */}
            <section className="rounded-3xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-10">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                <div className="space-y-4 max-w-3xl">
                  <div className="flex items-center gap-4">
                    <ZodiacEmblemImage
                      profile={activeSign1}
                      sizeClass="w-16 h-16 sm:w-20 sm:h-20"
                      priority
                    />
                    <span
                      className="text-xl sm:text-2xl font-serif font-bold text-[#C58A1E]"
                      aria-hidden="true"
                    >
                      +
                    </span>
                    <ZodiacEmblemImage
                      profile={activeSign2}
                      sizeClass="w-16 h-16 sm:w-20 sm:h-20"
                      priority
                    />
                  </div>

                  <div>
                    <p className="text-xs sm:text-sm font-medium text-[#8B5A19]">
                      {pairResult.elementPairLabel} · {pairResult.modalityPairLabel} ·{' '}
                      {pairResult.aspectName}
                    </p>
                    <h1 className="mt-1.5 text-3xl sm:text-4xl lg:text-[2.6rem] font-serif font-bold text-[#6B2B12] leading-tight [text-wrap:balance]">
                      {activeSign1.name} and {activeSign2.name} Compatibility
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm text-[#7A543E]">
                      {activeSign1.name} ({activeSign1.symbol} {activeSign1.dateRange}) &amp;{' '}
                      {activeSign2.name} ({activeSign2.symbol} {activeSign2.dateRange})
                    </p>
                  </div>

                  <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
                    {pairResult.shortOverview}
                  </p>

                  {!pairResult.isSameSign && (
                    <div className="pt-1 flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                      <a
                        href={`/compatibility/${activeSign2.slug}/${activeSign1.slug}`}
                        onClick={e => {
                          e.preventDefault();
                          handleSelectPair(activeSign2.slug, activeSign1.slug);
                        }}
                        className="font-semibold text-[#6B2B12] hover:text-[#9A4218] underline underline-offset-4"
                      >
                        View from {activeSign2.name} &amp; {activeSign1.name} perspective
                      </a>
                      <span className="text-[#D4B06A]" aria-hidden="true">
                        ·
                      </span>
                      <a
                        href={`/compatibility/${activeSign1.slug}`}
                        onClick={e => {
                          e.preventDefault();
                          navigateCompatibility(`/compatibility/${activeSign1.slug}`);
                        }}
                        className="font-semibold text-[#6B2B12] hover:text-[#9A4218] underline underline-offset-4"
                      >
                        All {activeSign1.name} Matches
                      </a>
                    </div>
                  )}
                </div>

                <ScoreRingGauge
                  score={pairResult.overallScore}
                  bandLabel={pairResult.scoreBandLabel}
                />
              </div>
            </section>
          </div>

          {/* 2. Five Compatibility Dimensions (Love, Sexual, Friendship, Communication, Emotional) */}
          <section aria-labelledby="dimensions-heading" className="space-y-5">
            <div>
              <h2
                id="dimensions-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
              >
                {activeSign1.name} &amp; {activeSign2.name} Score Breakdown
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#6E4D3B]">
                Deterministic Sun Sign compatibility across five core relationship dimensions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {pairResult.dimensions.map(dim => (
                <article
                  key={dim.key}
                  className="p-6 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-3"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-lg font-serif font-bold text-[#6B2B12]">{dim.label}</h3>
                    <div className="text-right shrink-0">
                      <span className="text-xl font-serif font-bold text-[#6B2B12] tabular-nums">
                        {dim.score}%
                      </span>
                      <span className="ml-2 text-xs font-medium text-[#8B5A19]">
                        {dim.bandLabel}
                      </span>
                    </div>
                  </div>

                  {/* Clean hairline progress bar */}
                  <div
                    className="w-full h-2 rounded-full bg-[#F5E6C3] overflow-hidden"
                    role="progressbar"
                    aria-valuenow={dim.score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${dim.label} ${dim.score}%`}
                  >
                    <div
                      className="h-full rounded-full bg-[#6B2B12]"
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>

                  <p className="text-xs font-medium text-[#7A543E]">{dim.summary}</p>
                  <p className="text-sm text-[#5C4030] leading-relaxed">{dim.narrative}</p>
                </article>
              ))}
            </div>
          </section>

          {/* 3. Strengths & Potential Challenges */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article className="p-6 sm:p-7 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-4">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                Relationship Strengths
              </h2>
              <ul className="space-y-3">
                {pairResult.strengths.map(item => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#5C4030] leading-relaxed">
                    <Check
                      className="w-4 h-4 text-emerald-700 mt-1 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="p-6 sm:p-7 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-4">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                Potential Challenges
              </h2>
              <ul className="space-y-3">
                {pairResult.challenges.map(item => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#5C4030] leading-relaxed">
                    <AlertCircle
                      className="w-4 h-4 text-[#B87D14] mt-1 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </section>

          {/* 4. Relationship Tips & How to Improve Your Bond */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article className="p-6 sm:p-7 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-4">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                Relationship Tips for {activeSign1.name} &amp; {activeSign2.name}
              </h2>
              <ol className="space-y-3 list-decimal pl-5 text-sm text-[#5C4030] leading-relaxed">
                {pairResult.tips.map(tip => (
                  <li key={tip}>{tip}</li>
                ))}
              </ol>
            </article>

            <article className="p-6 sm:p-7 rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-4">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                How to Improve Your Bond
              </h2>
              <ol className="space-y-3 list-decimal pl-5 text-sm text-[#5C4030] leading-relaxed">
                {pairResult.howToImprove.map(step => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </article>
          </section>

          {/* Transparent Methodology Note */}
          <section className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-5 sm:p-6 flex items-start gap-3.5">
            <BookOpen className="w-5 h-5 text-[#8B5A19] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-serif font-bold text-[#6B2B12]">
                How This Sun Sign Score Is Derived
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4030] leading-relaxed">
                {pairResult.methodologyBasis}
              </p>
            </div>
          </section>

          {/* 5. Personalized Vedic Insights (Phase 8 — shown when birth data supplied, or optional opt-in panel) */}
          {compatibilityVedicInsights && !showVedicEditorOnResult ? (
            <VedicInsightsPanel
              insights={compatibilityVedicInsights}
              onEditInputs={() => setShowVedicEditorOnResult(true)}
              onClearInsights={() => {
                clearCompatibilityVedicSession();
                setShowVedicEditorOnResult(false);
              }}
            />
          ) : (
            <section aria-label="Optional Personalized Vedic Compatibility Insights" className="space-y-4">
              <div className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#8B5A19]">
                    <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Optional Hybrid Vedic Layer</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">
                    Want Personalized Vedic Insights for {activeSign1.name} &amp; {activeSign2.name}?
                  </h2>
                  <p className="text-sm text-[#6E4D3B]">
                    Add birth dates, places, and optional birth times below to view sidereal Moon
                    Sign compatibility, Venus/Mars/Mercury/Jupiter alignments, and available chart
                    insights—calculated separately from Sun Sign scores.
                  </p>
                </div>
                {!showVedicEditorOnResult && (
                  <button
                    type="button"
                    onClick={() => setShowVedicEditorOnResult(true)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
                  >
                    Add Birth Details
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {showVedicEditorOnResult && (
                <HybridCompatibilityCalculator
                  vedicOnlyMode
                  defaultVedicExpanded
                  defaultSign1={activeSign1.slug}
                  defaultSign2={activeSign2.slug}
                  onNavigatePair={handleSelectPair}
                  onVedicInsightsReady={handleVedicReady}
                  initialVedicInputs={compatibilityVedicInputs}
                />
              )}
            </section>
          )}

          {/* 6. Phase 7: [Selected Zodiac] Compatibility With Other Signs (Remaining 11 Cards) */}
          <section aria-labelledby="selected-sign-other-matches" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
              <div>
                <h2
                  id="selected-sign-other-matches"
                  className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]"
                >
                  {activeSign1.name} Compatibility With Other Signs
                </h2>
                <p className="mt-1 text-sm sm:text-base text-[#6E4D3B]">
                  Currently viewing{' '}
                  <strong className="text-[#6B2B12]">
                    {activeSign1.name} + {activeSign2.name}
                  </strong>
                  . Switch directly to any of the remaining 11 {activeSign1.name} pairings below.
                </p>
              </div>

              {!pairResult.isSameSign && (
                <a
                  href={`/compatibility/${activeSign1.slug}/${activeSign1.slug}`}
                  onClick={e => {
                    e.preventDefault();
                    handleSelectPair(activeSign1.slug, activeSign1.slug);
                  }}
                  className="text-xs sm:text-sm font-semibold text-[#6B2B12] hover:text-[#9A4218] underline underline-offset-4 whitespace-nowrap"
                >
                  Check Same-Sign {activeSign1.name} + {activeSign1.name}
                </a>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {remaining11.map(other => {
                const isCurrent = other.slug === activeSign2.slug;
                return (
                  <a
                    key={other.slug}
                    href={`/compatibility/${activeSign1.slug}/${other.slug}`}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={e => {
                      e.preventDefault();
                      handleSelectPair(activeSign1.slug, other.slug);
                    }}
                    className={`group flex flex-col items-center text-center p-4 sm:p-5 rounded-2xl border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                      isCurrent
                        ? 'bg-[#FFF6DF] border-[#C98A1A] ring-1 ring-[#FFC43D]'
                        : 'bg-[#FFFDF7] border-[#F0D9A3] hover:border-[#D9A234] hover:-translate-y-0.5'
                    }`}
                  >
                    <ZodiacEmblemImage
                      profile={other}
                      sizeClass="w-16 h-16 mb-3"
                      altOverride={`${activeSign1.name} and ${other.name} zodiac compatibility`}
                    />
                    <h3 className="text-sm sm:text-base font-serif font-bold text-[#6B2B12]">
                      {activeSign1.name} + {other.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#7A543E]">{other.dateRange}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6B2B12] group-hover:text-[#9A4218]">
                      {isCurrent ? 'Current Match' : 'View Compatibility'}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </a>
                );
              })}
            </div>
          </section>

          {/* 7. Quick Pair Switcher Calculator */}
          <section aria-label="Try another zodiac combination">
            <HybridCompatibilityCalculator
              heading="Try Another Zodiac Combination"
              subheading="Switch signs anytime to compare another pair instantly."
              defaultSign1={activeSign1.slug}
              defaultSign2={activeSign2.slug}
              onNavigatePair={handleSelectPair}
              onVedicInsightsReady={handleVedicReady}
              initialVedicInputs={compatibilityVedicInputs}
            />
          </section>

          {/* 8. Astrologer CTA & Related Services */}
          <AstrologerConsultationBanner
            title={`Discuss ${activeSign1.name} & ${activeSign2.name} Synastry With a Vedic Astrologer`}
          />
          <ExploreAstrologyServicesSection activeSign={activeSign1.slug} />

          {/* 9. Pair-Specific FAQs */}
          <CompatibilityFaqAccordion
            title={`${activeSign1.name} and ${activeSign2.name} Compatibility FAQs`}
            faqs={pairResult.faqs}
          />
        </div>
      </div>
    );
  }

  return null;
};
