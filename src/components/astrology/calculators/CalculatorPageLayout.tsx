import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  HelpCircle,
  Home,
  Info,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';
import {
  ASTRO_MILAAN_CORE_SERVICES,
  CalculatorPageMeta,
  getCalculatorMetaBySlug,
} from '../../../data/calculators';

interface CalculatorPageLayoutProps {
  meta: CalculatorPageMeta;
  formSlot: React.ReactNode;
  resultSlot?: React.ReactNode;
}

export const CalculatorPageLayout: React.FC<CalculatorPageLayoutProps> = ({
  meta,
  formSlot,
  resultSlot,
}) => {
  const { setCurrentTab, openAstroSubPage, navigateCompatibility, navigateTarot } = useApp();
  const [introExpanded, setIntroExpanded] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Reset local expansion when navigating between calculators
  React.useEffect(() => {
    setIntroExpanded(false);
    setHeroImgError(false);
    setOpenFaqIndex(0);
  }, [meta.slug]);

  const relatedCalculators = meta.relatedSlugs
    .map(slug => getCalculatorMetaBySlug(slug))
    .filter((item): item is CalculatorPageMeta => Boolean(item));

  const handleOpenCalculatorSlug = (slug: string) => {
    const subPage = getAstroSubPageBySlug(slug);
    if (subPage) {
      openAstroSubPage(subPage);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleOpenCoreService = (
    targetType: 'subpage' | 'compatibility' | 'tarot' | 'horoscope',
    targetSlug: string
  ) => {
    if (targetType === 'compatibility') {
      navigateCompatibility(targetSlug);
      return;
    }
    if (targetType === 'tarot') {
      navigateTarot(targetSlug);
      return;
    }
    const subPage = getAstroSubPageBySlug(targetSlug);
    if (subPage) {
      openAstroSubPage(subPage);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const scrollToForm = () => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('calculator-form-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToHowItWorks = () => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('how-it-works-heading');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3A281E]">
      {/* SECTION 1 — HERO SECTION (Original ASTRO MILAAN Light Cream & Soft Gold Theme) */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#FFF1CC] via-[#FFF6DF] to-[#FFF6DF] border-b border-[#EED69C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B5748] mb-5"
          >
            <button
              type="button"
              onClick={() => setCurrentTab('astro_home')}
              className="inline-flex items-center gap-1 hover:text-[#6B2B12] transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#9A5B13]" />
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#9A5B13]/60" />
            <button
              type="button"
              onClick={() => setCurrentTab('astro_home')}
              className="hover:text-[#6B2B12] transition-colors cursor-pointer"
            >
              Astrology
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#9A5B13]/60" />
            <span className="text-[#6B5748]">Calculators</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#9A5B13]/60" />
            <span className="text-[#6B2B12] font-semibold">{meta.name}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Hero Text Column */}
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A5B13]">
                {meta.categoryLabel} · {meta.methodologyLabel}
              </p>

              <div className="space-y-2">
                <h1
                  className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#6B2B12] leading-[1.12]"
                  style={{ textWrap: 'balance' }}
                >
                  {meta.h1}
                </h1>

                <p className="text-base sm:text-lg font-semibold text-[#85420E] leading-snug max-w-2xl">
                  {meta.subtitle}
                </p>
              </div>

              <div className="space-y-2.5 max-w-2xl text-sm sm:text-base text-[#523A2B] leading-relaxed">
                <p>{meta.introShort}</p>
                {introExpanded && <p className="text-[#523A2B]">{meta.introExpanded}</p>}
                <button
                  type="button"
                  onClick={() => setIntroExpanded(prev => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#6B2B12] hover:text-[#9A5B13] transition-colors cursor-pointer pt-0.5"
                  aria-expanded={introExpanded}
                >
                  {introExpanded ? (
                    <>
                      Read Less <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Read More <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FFC43D]" />
                  Calculate Now
                </button>
                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFF0C2] text-[#6B2B12] border border-[#DFB658] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#9A5B13]" />
                  How It Works
                </button>
              </div>
            </div>

            {/* Hero Image Column */}
            <div className="lg:col-span-5">
              <div className="relative w-full rounded-2xl overflow-hidden border border-[#E5BE67] bg-[#FFFDF7] shadow-md aspect-[16/9]">
                {!heroImgError ? (
                  <img
                    src={meta.heroImage}
                    alt={meta.heroAlt}
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FFF6DF] via-[#FCECC4] to-[#F7DC9E]">
                    <Sparkles className="w-10 h-10 text-[#9A5B13] mb-2" />
                    <p className="text-sm font-bold text-[#6B2B12]">{meta.name}</p>
                    <p className="text-xs text-[#85420E] mt-1">{meta.categoryLabel}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT SECTIONS (SECTIONS 2 – 11) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
        {/* SECTION 2 — CALCULATOR FORM */}
        <section
          id="calculator-form-section"
          aria-labelledby="calculator-form-heading"
          className="scroll-mt-24"
        >
          <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-5 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-2 pb-4 mb-6 border-b border-[#EFE0BC]">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                  Online {meta.categoryLabel}
                </p>
                <h2
                  id="calculator-form-heading"
                  className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-0.5"
                >
                  {meta.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#6B5748] mt-1">
                  Enter your details below for an instant, private ASTRO MILAAN calculation.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#85420E]">
                Free · No Sign-In Required
              </span>
            </div>
            {formSlot}
          </div>
        </section>

        {/* SECTION 3 — CALCULATION RESULT */}
        {resultSlot && (
          <section
            id="calculator-result-section"
            aria-labelledby="calculator-result-heading"
            className="scroll-mt-24"
          >
            {resultSlot}
          </section>
        )}

        {/* SECTIONS 4 & 5 — ABOUT & HOW DOES IT WORK */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          <section
            aria-labelledby="about-calculator-heading"
            className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-7 space-y-4"
          >
            <div className="flex items-center gap-2.5 text-[#9A5B13]">
              <BookOpen className="w-5 h-5 shrink-0" />
              <h2 id="about-calculator-heading" className="text-xl font-bold text-[#6B2B12]">
                {meta.aboutTitle}
              </h2>
            </div>
            <div className="space-y-3 text-sm sm:text-[15px] text-[#523A2B] leading-relaxed">
              {meta.aboutParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="how-it-works-heading"
            className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-7 space-y-4"
          >
            <div className="flex items-center gap-2.5 text-[#9A5B13]">
              <Compass className="w-5 h-5 shrink-0" />
              <h2 id="how-it-works-heading" className="text-xl font-bold text-[#6B2B12]">
                {meta.howItWorksTitle}
              </h2>
            </div>
            <div className="space-y-3 text-sm sm:text-[15px] text-[#523A2B] leading-relaxed">
              {meta.howItWorksParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </section>
        </div>

        {/* SECTION 6 — RESULT INTERPRETATION */}
        <section
          aria-labelledby="result-interpretation-heading"
          className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
              Understanding Your Results
            </p>
            <h2
              id="result-interpretation-heading"
              className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-1"
            >
              {meta.interpretationTitle}
            </h2>
            <p className="text-sm text-[#6B5748] mt-1">
              How to read each output dimension clearly and thoughtfully.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {meta.interpretationItems.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] p-5 space-y-1.5"
              >
                <h3 className="text-base font-bold text-[#6B2B12]">{item.title}</h3>
                <p className="text-sm text-[#523A2B] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTIONS 7 & 8 — HOW TO USE + BENEFITS & IMPORTANCE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
          <section
            aria-labelledby="how-to-use-heading"
            className="lg:col-span-5 bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-7 space-y-4"
          >
            <h2 id="how-to-use-heading" className="text-xl font-bold text-[#6B2B12]">
              How to Use the {meta.name}
            </h2>
            <ol className="space-y-3.5">
              {meta.howToUseSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[#523A2B] leading-relaxed">
                  <span className="w-6 h-6 rounded-full bg-[#6B2B12] text-[#FFC43D] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section
            aria-labelledby="benefits-heading"
            className="lg:col-span-7 bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-7 space-y-4"
          >
            <h2 id="benefits-heading" className="text-xl font-bold text-[#6B2B12]">
              {meta.benefitsTitle}
            </h2>
            <ul className="space-y-2.5">
              {meta.benefitsList.map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#523A2B] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-4 border-t border-[#EFE0BC] flex items-start gap-2.5 text-xs sm:text-sm text-[#6B5748]">
              <Info className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{meta.limitationsNote}</p>
            </div>
          </section>
        </div>

        {/* SECTION 9 — RELATED CALCULATORS */}
        {relatedCalculators.length > 0 && (
          <section aria-labelledby="related-calculators-heading" className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                  Continue Exploring
                </p>
                <h2
                  id="related-calculators-heading"
                  className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-0.5"
                >
                  Related Vedic &amp; Numerology Calculators
                </h2>
                <p className="text-sm text-[#6B5748] mt-1">
                  Continue exploring with these companion ASTRO MILAAN calculators.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedCalculators.map(rel => (
                <button
                  key={rel.slug}
                  type="button"
                  onClick={() => handleOpenCalculatorSlug(rel.slug)}
                  className="group text-left bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D9A234] hover:shadow-[0_10px_24px_-6px_rgba(217,154,38,0.28)] cursor-pointer flex flex-col shadow-xs"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#FFF6DF] border-b border-[#EFE0BC]">
                    <img
                      src={rel.heroImage}
                      alt={rel.heroAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9A5B13]">
                        {rel.categoryLabel}
                      </p>
                      <h3 className="text-base font-bold text-[#6B2B12] group-hover:text-[#85420E] transition-colors">
                        {rel.name}
                      </h3>
                      <p className="text-xs text-[#6B5748] line-clamp-2 leading-relaxed">
                        {rel.subtitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6B2B12] pt-1">
                      Open Calculator <ArrowRight className="w-3.5 h-3.5 text-[#9A5B13]" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 10 — ASTROLOGY SERVICES (Existing Real ASTRO MILAAN Tools Only) */}
        <section
          aria-labelledby="astrology-services-heading"
          className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-5"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
              Continue Your Vedic Journey
            </p>
            <h2
              id="astrology-services-heading"
              className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-0.5"
            >
              Explore ASTRO MILAAN Astrology Services
            </h2>
            <p className="text-sm text-[#6B5748] mt-1">
              Go deeper with our full Vedic astrology, Panchang, matchmaking, and Tarot modules.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ASTRO_MILAAN_CORE_SERVICES.map(svc => (
              <button
                key={svc.id}
                type="button"
                onClick={() => handleOpenCoreService(svc.targetType, svc.targetSlug)}
                className="text-left bg-[#FFF6DF]/70 hover:bg-[#FFF0C2] rounded-2xl border border-[#E5BE67] p-5 transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#6B2B12]">{svc.title}</h3>
                  <p className="text-xs sm:text-sm text-[#523A2B] leading-relaxed">
                    {svc.subtitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12]">
                  Explore Service <ArrowRight className="w-3.5 h-3.5 text-[#9A5B13]" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* SECTION 11 — FAQS ACCORDION (Matching Free Kundli Matching FAQ Cards) */}
        <section
          aria-labelledby="calculator-faqs-heading"
          className="max-w-5xl mx-auto space-y-6"
        >
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
              Frequently Asked Questions
            </p>
            <h2
              id="calculator-faqs-heading"
              className="text-2xl sm:text-3xl font-bold text-[#6B2B12] inline-flex items-center justify-center gap-2"
            >
              <HelpCircle className="w-6 h-6 text-[#9A5B13] shrink-0 hidden sm:inline" />
              <span>{meta.name} Questions Answered</span>
            </h2>
          </div>

          <div className="space-y-3">
            {meta.faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 hover:bg-[#FFF6DF]/60 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold text-[#6B2B12]">
                      {faq.question}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-[#9A5B13] shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[#9A5B13] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-2 text-sm text-[#4A3528] leading-relaxed border-t border-[#F3E5C2]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
