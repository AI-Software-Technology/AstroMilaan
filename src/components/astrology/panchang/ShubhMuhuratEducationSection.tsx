import React, { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Calendar, Compass, Sparkles } from 'lucide-react';
import {
  ADDITIONAL_MUHURAT_CONSIDERATIONS,
  HOW_TO_CHOOSE_STEPS,
  PANCHANG_FIVE_ELEMENTS_GUIDE,
  RELATED_MUHURAT_SERVICES,
  SHUBH_MUHURAT_DISCLAIMER,
  SHUBH_MUHURAT_FAQS,
  SHUBH_MUHURAT_OCCASION_PROFILES,
  WHY_CHOOSE_ASTRO_MILAAN_ITEMS,
} from '../../../data/shubhMuhuratContent';
import {
  ShubhMuhuratOccasionId,
  SupportedMuhuratYear,
  calculateShubhMuhurats,
} from '../../../utils/panchang/shubhMuhuratEngine';

interface ActivitySummaryLocation {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
}

interface ShubhMuhuratEducationSectionProps {
  selectedCity: ActivitySummaryLocation;
  onExploreOccasionInFinder: (occasion: ShubhMuhuratOccasionId, year: SupportedMuhuratYear) => void;
  onNavigateServiceSlug: (slug: string) => void;
  onTalkToAstrologer: () => void;
}

export const ShubhMuhuratEducationSection: React.FC<ShubhMuhuratEducationSectionProps> = ({
  selectedCity,
  onExploreOccasionInFinder,
  onNavigateServiceSlug,
  onTalkToAstrologer,
}) => {
  const [activityYears, setActivityYears] = useState<Record<string, SupportedMuhuratYear>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activityProfiles = useMemo(
    () => SHUBH_MUHURAT_OCCASION_PROFILES.filter((p) => p.showInActivitySection),
    []
  );

  // Dynamically compute real city-specific date counts & earliest date for each activity's chosen year (2026 or 2027)
  const activityMetrics = useMemo(() => {
    const map: Record<
      string,
      { year: SupportedMuhuratYear; count: number; sampleDates: string[]; firstTiming: string | null }
    > = {};

    for (const profile of activityProfiles) {
      const yr: SupportedMuhuratYear = activityYears[profile.id] || 2026;
      const report = calculateShubhMuhurats({
        occasion: profile.id,
        year: yr,
        month: 'all',
        onlyUpcoming: false,
        city: selectedCity.name,
        state: selectedCity.state,
        country: selectedCity.country,
        lat: selectedCity.lat,
        lng: selectedCity.lng,
        timezoneId: selectedCity.timezoneId,
      });

      const first = report.muhurats[0] || null;
      map[profile.id] = {
        year: yr,
        count: report.muhurats.length,
        sampleDates: report.muhurats.slice(0, 3).map((m) => m.date),
        firstTiming: first ? `${first.muhuratStartFormatted} – ${first.muhuratEndFormatted}` : null,
      };
    }

    return map;
  }, [activityProfiles, activityYears, selectedCity]);

  const setCardYear = (id: string, year: SupportedMuhuratYear) => {
    setActivityYears((prev) => ({ ...prev, [id]: year }));
  };

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* SECTION 6: AUSPICIOUS MUHURAT FOR DIFFERENT ACTIVITIES (8 Individual Occasion Cards) */}
      <section id="activities-muhurat" aria-labelledby="activities-heading" className="scroll-mt-24">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-[#85420E]">
            CEREMONY-SPECIFIC VEDIC GUIDANCE
          </p>
          <h2
            id="activities-heading"
            className="mt-2 text-2xl sm:text-3xl font-bold text-[#6B2B12] tracking-tight"
          >
            Auspicious Muhurat for Different Activities
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#4A3728] leading-relaxed">
            Each Hindu ceremony carries distinct classical Nakshatra, Tithi, Vaar, and seasonal
            requirements. Switch between 2026 and 2027 below to inspect real calculated availability
            for {selectedCity.name} and jump directly into the Muhurat Finder.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {activityProfiles.map((profile) => {
            const selectedYear: SupportedMuhuratYear = activityYears[profile.id] || 2026;
            const metrics = activityMetrics[profile.id];

            return (
              <article
                key={profile.id}
                className="group rounded-2xl bg-[#FFFDF7] border border-[#E5BE67]/80 shadow-xs overflow-hidden flex flex-col transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#D99A26] hover:shadow-[0_14px_34px_-10px_rgba(217,154,38,0.45),0_0_0_1px_rgba(245,197,99,0.55)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {/* Visual */}
                <div className="relative bg-[#FFF6DF] overflow-hidden aspect-[4/3]">
                  {!failedImages[profile.id] ? (
                    <>
                      <img
                        src={profile.imagePath}
                        alt={profile.imageAlt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [profile.id]: true }))}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100 will-change-transform"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#4A1C0A]/20 via-transparent to-[#F5C563]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      />
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FFF6DF] to-[#F7E0A3]">
                      <Sparkles className="w-8 h-8 text-[#85420E] mb-2" aria-hidden="true" />
                      <span className="text-sm font-bold text-[#6B2B12]">{profile.title}</span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-5 sm:p-6 flex flex-col justify-between gap-4 flex-1">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#85420E]">{profile.sanskritName}</p>
                      <div
                        className="inline-flex items-center p-0.5 rounded-lg bg-[#FFF6DF] border border-[#E5BE67]/70"
                        role="group"
                        aria-label={`Select year for ${profile.title}`}
                      >
                        {([2026, 2027] as const).map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => setCardYear(profile.id, yr)}
                            className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                              selectedYear === yr
                                ? 'bg-[#6B2B12] text-[#FFFDF7]'
                                : 'text-[#6B2B12] hover:bg-[#FFC43D]/25'
                            }`}
                          >
                            {yr}
                          </button>
                        ))}
                      </div>
                    </div>

                    <h3 className="mt-2 text-xl font-bold text-[#6B2B12]">{profile.title}</h3>
                    <p className="mt-2 text-sm text-[#4A3728] leading-relaxed">
                      {profile.description}
                    </p>

                    {/* Live Calculated Summary for Selected Year & City */}
                    <div className="mt-4 rounded-xl bg-[#FFF6DF]/65 border border-[#E5BE67]/60 p-3.5 text-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#6B2B12]">
                          {profile.title} {selectedYear} · {selectedCity.name}
                        </span>
                        <span className="font-semibold text-[#85420E] tabular-nums">
                          {metrics.count} eligible {metrics.count === 1 ? 'date' : 'dates'}
                        </span>
                      </div>
                      {metrics.count > 0 ? (
                        <p className="text-[#4A3728] tabular-nums">
                          Early calculated dates: {metrics.sampleDates.join(' · ')}
                          {metrics.firstTiming ? ` (e.g., ${metrics.firstTiming})` : ''}
                        </p>
                      ) : (
                        <p className="text-[#6B5748]">
                          No suitable general Muhurat found under strict classical rules for this
                          year and location.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card CTAs */}
                  <div className="pt-2 border-t border-[#E5BE67]/40 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onExploreOccasionInFinder(profile.id, selectedYear)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#FFC43D] hover:bg-[#f2b429] text-[#3D1A0D] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{profile.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    {profile.relatedServiceSlug && profile.relatedServiceLabel && (
                      <button
                        type="button"
                        onClick={() => onNavigateServiceSlug(profile.relatedServiceSlug!)}
                        className="text-xs font-semibold text-[#85420E] hover:text-[#6B2B12] underline underline-offset-4 cursor-pointer"
                      >
                        {profile.relatedServiceLabel}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION 7: HOW IS SHUBH MUHURAT CALCULATED? */}
      <section aria-labelledby="how-calculated-heading" className="scroll-mt-24">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-[#85420E]">
            CLASSICAL PANCHANG METHODOLOGY
          </p>
          <h2
            id="how-calculated-heading"
            className="mt-2 text-2xl sm:text-3xl font-bold text-[#6B2B12] tracking-tight"
          >
            How is Shubh Muhurat Calculated?
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#4A3728] leading-relaxed">
            Shubh Muhurat evaluation combines all five astronomical limbs of the Vedic Panchang
            (Panchanga) with local sunrise/sunset timings and planetary visibility rules.
          </p>
        </div>

        {/* 5 Panchang Elements */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PANCHANG_FIVE_ELEMENTS_GUIDE.map((el) => (
            <div
              key={el.title}
              className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/75 p-4 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-[#85420E] tabular-nums">
                  {el.number} · {el.sanskrit}
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-[#6B2B12]">{el.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#4A3728] leading-relaxed">{el.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Additional Traditional Considerations */}
        <div className="mt-8 rounded-2xl bg-[#FFFDF7] border border-[#E5BE67]/80 p-5 sm:p-7">
          <h3 className="text-lg font-bold text-[#6B2B12]">
            Other Key Astrological Considerations
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#6B5748]">
            Beyond the five Panchang limbs, ASTRO MILAAN’s astronomical engine and Vedic Muhurta
            Shastra consider these eight timing and planetary factors:
          </p>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ADDITIONAL_MUHURAT_CONSIDERATIONS.map((factor) => (
              <div
                key={factor.title}
                className="rounded-xl bg-[#FFF6DF]/55 border border-[#E5BE67]/60 p-4"
              >
                <h4 className="text-sm font-bold text-[#6B2B12]">{factor.title}</h4>
                <p className="mt-1.5 text-xs text-[#4A3728] leading-relaxed">
                  {factor.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: HOW TO CHOOSE THE RIGHT SHUBH MUHURAT? (6-Step Guide) */}
      <section aria-labelledby="how-to-choose-heading" className="scroll-mt-24">
        <div className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67]/80 p-6 sm:p-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-wider text-[#85420E]">
              STEP-BY-STEP FAMILY CHECKLIST
            </p>
            <h2
              id="how-to-choose-heading"
              className="mt-2 text-2xl sm:text-3xl font-bold text-[#6B2B12] tracking-tight"
            >
              How to Choose the Right Shubh Muhurat?
            </h2>
          </div>

          <ol className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {HOW_TO_CHOOSE_STEPS.map((item) => (
              <li
                key={item.step}
                className="rounded-xl bg-[#FFF6DF]/50 border border-[#E5BE67]/60 p-4 sm:p-5"
              >
                <p className="text-xs font-bold text-[#85420E] tabular-nums">Step {item.step}</p>
                <h3 className="mt-1 text-base font-bold text-[#6B2B12]">{item.title}</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4A3728] leading-relaxed">
                  {item.description}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-7 pt-6 border-t border-[#E5BE67]/60 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <p className="text-xs sm:text-sm text-[#4A3728] max-w-2xl leading-relaxed">
              <strong className="text-[#6B2B12]">Personalised Ceremony Note:</strong> Marriage,
              Griha Pravesh, Namkaran, and Mundan ceremonies often benefit from individual Janma
              Kundali analysis (Tara Bala, Chandra Bala, and Lagna Shuddhi) in addition to general
              Panchang dates.
            </p>
            <button
              type="button"
              onClick={onTalkToAstrologer}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold bg-[#6B2B12] hover:bg-[#54200C] text-[#FFFDF7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Talk to an Astrologer</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 9: WHY CHOOSE ASTRO MILAAN? (6 Original Trust Cards) */}
      <section aria-labelledby="why-astro-milaan-heading" className="scroll-mt-24">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-[#85420E]">
            THE ASTRO MILAAN STANDARD
          </p>
          <h2
            id="why-astro-milaan-heading"
            className="mt-2 text-2xl sm:text-3xl font-bold text-[#6B2B12] tracking-tight"
          >
            Why Choose ASTRO MILAAN?
          </h2>
        </div>

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {WHY_CHOOSE_ASTRO_MILAAN_ITEMS.map((item, idx) => (
            <div
              key={item.title}
              className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/75 p-5"
            >
              <p className="text-xs font-semibold text-[#85420E] tabular-nums">
                0{idx + 1}
              </p>
              <h3 className="mt-1.5 text-base font-bold text-[#6B2B12]">{item.title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#4A3728] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 11: RELATED ASTROLOGY SERVICES */}
      <section aria-labelledby="related-services-heading" className="scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#85420E]">
              EXPLORE CONNECTED TOOLS
            </p>
            <h2
              id="related-services-heading"
              className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#6B2B12] tracking-tight"
            >
              Related Astrology Services
            </h2>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {RELATED_MUHURAT_SERVICES.map((svc) => (
            <button
              key={svc.slug}
              type="button"
              onClick={() => onNavigateServiceSlug(svc.slug)}
              className="group text-left rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/75 hover:border-[#D98A12] hover:bg-[#FFF6DF]/55 p-4 transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#6B2B12] group-hover:text-[#85420E]">
                    {svc.label}
                  </span>
                  <ArrowRight
                    className="w-4 h-4 text-[#85420E] transition-transform group-hover:translate-x-0.5 shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 text-xs text-[#4A3728] leading-relaxed">{svc.description}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#85420E]">
                <Compass className="w-3 h-3" aria-hidden="true" />
                Open Service
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 12: FAQ ACCORDION */}
      <section aria-labelledby="muhurat-faq-heading" className="scroll-mt-24">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-wider text-[#85420E]">
            COMMON QUESTIONS
          </p>
          <h2
            id="muhurat-faq-heading"
            className="mt-2 text-2xl sm:text-3xl font-bold text-[#6B2B12] tracking-tight"
          >
            Shubh Muhurat Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-6 divide-y divide-[#E5BE67]/60 rounded-2xl bg-[#FFFDF7] border border-[#E5BE67]/80 overflow-hidden">
          {SHUBH_MUHURAT_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={`muhurat-faq-panel-${idx}`}
                  className="w-full text-left px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#FFF6DF]/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFC43D]"
                >
                  <span className="text-sm sm:text-base font-semibold text-[#6B2B12]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#85420E] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={`muhurat-faq-panel-${idx}`}
                    className="px-5 sm:px-6 pb-5 text-xs sm:text-sm text-[#4A3728] leading-relaxed"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Traditional Disclaimer */}
        <div className="mt-6 rounded-xl bg-[#FFF6DF]/60 border border-[#E5BE67]/60 px-5 py-4 flex items-start gap-3 text-xs text-[#5C4433] leading-relaxed">
          <Calendar className="w-4 h-4 text-[#85420E] mt-0.5 shrink-0" aria-hidden="true" />
          <p>{SHUBH_MUHURAT_DISCLAIMER}</p>
        </div>
      </section>
    </div>
  );
};
