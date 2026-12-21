import React, { useState } from 'react';
import { ChevronDown, CheckCircle2, AlertCircle, BookOpen, ShieldCheck } from 'lucide-react';
import {
  SEVEN_VAARS_MONDAY_FIRST,
  TODAY_VAAR_FAQS,
  VAAR_TRADITIONAL_DISCLAIMER,
} from '../../../data/todayVaarContent';

interface TodayVaarGuideSectionProps {
  activeWeekdayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

export const TodayVaarGuideSection: React.FC<TodayVaarGuideSectionProps> = ({
  activeWeekdayIndex,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [focusedVaarIndex, setFocusedVaarIndex] = useState<number | null>(null);

  const handleJumpToVaar = (weekdayIndex: number) => {
    setFocusedVaarIndex(weekdayIndex);
    const target = document.getElementById(`vaar-guide-card-${weekdayIndex}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="space-y-8">
      {/* 7. COMPLETE GUIDE TO ALL SEVEN VAARS */}
      <section
        id="vaar-seven-guide-section"
        aria-labelledby="vaar-seven-guide-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-5 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            VEDIC WEEKDAY WISDOM &amp; PLANETARY RULERS
          </p>
          <h2
            id="vaar-seven-guide-heading"
            className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-1 text-balance"
          >
            A Complete Guide to All 7 Vaars of the Week
          </h2>
          <p className="mt-2 text-sm text-[#5C3A22] leading-relaxed max-w-3xl">
            Vaar is one of the five important elements of the Hindu Panchang. Each weekday is
            traditionally associated with a ruling planet and its symbolic qualities. These
            associations are used in traditional astrology to understand the nature of different
            activities.
          </p>

          {/* Interactive quick-jump selector across the 7 Vaars */}
          <div
            className="mt-4 flex flex-wrap items-center gap-1.5"
            role="navigation"
            aria-label="Jump to weekday guide"
          >
            {SEVEN_VAARS_MONDAY_FIRST.map((vaar) => {
              const isCurrent = vaar.weekdayIndex === activeWeekdayIndex;
              const isSelected = focusedVaarIndex === vaar.weekdayIndex;
              return (
                <button
                  key={vaar.weekdayIndex}
                  type="button"
                  onClick={() => handleJumpToVaar(vaar.weekdayIndex)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    isCurrent
                      ? 'bg-[#FFC43D] text-[#3F1A0B] border-[#C98A14]'
                      : isSelected
                        ? 'bg-[#6B2B12] text-[#FFFDF7] border-[#6B2B12]'
                        : 'bg-[#FFF6DF] text-[#6B2B12] border-[#E8D4A2] hover:bg-[#FFEDBE]'
                  }`}
                >
                  <span aria-hidden="true" className="mr-1">
                    {vaar.planetSymbol}
                  </span>
                  {vaar.englishName} · {vaar.hindiName}
                </button>
              );
            })}
          </div>
        </div>

        {/* All 7 Vaars rendered in full (Monday -> Sunday) */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {SEVEN_VAARS_MONDAY_FIRST.map((vaar) => {
            const isActive = vaar.weekdayIndex === activeWeekdayIndex;
            const isFocused = focusedVaarIndex === vaar.weekdayIndex;
            return (
              <article
                key={vaar.weekdayIndex}
                id={`vaar-guide-card-${vaar.weekdayIndex}`}
                data-vaar-guide-day={vaar.englishName.toLowerCase()}
                className={`rounded-xl border p-5 transition-colors flex flex-col justify-between ${
                  isActive
                    ? 'border-[#C98A14] bg-[#FFF8E4] ring-1 ring-[#FFC43D]'
                    : isFocused
                      ? 'border-[#9C5C1D] bg-[#FFFDF7]'
                      : 'border-[#E8D4A2] bg-[#FFFDF7]'
                }`}
              >
                <div>
                  {/* Header row */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EFE0BC]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center text-xl font-serif shrink-0 ${vaar.accentTone}`}
                        aria-hidden="true"
                      >
                        {vaar.planetSymbol}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-serif font-bold text-[#6B2B12] leading-snug">
                          {vaar.englishName} — {vaar.hindiName}
                        </h3>
                        <p className="text-xs text-[#7A5433] mt-0.5">
                          Ruling Planet: <strong className="text-[#4F2510]">{vaar.rulingPlanet}</strong> ({vaar.rulingPlanetSanskrit})
                          <span aria-hidden="true"> · </span>
                          {vaar.deityAssociation}
                        </p>
                      </div>
                    </div>
                    {isActive && (
                      <span className="text-[11px] font-bold text-[#6B2B12] bg-[#FFC43D] px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
                        Active Vaar
                      </span>
                    )}
                  </div>

                  {/* Themes, Significance & Characteristics */}
                  <div className="mt-3.5 space-y-2.5 text-sm text-[#4D301C] leading-relaxed">
                    <p>
                      <strong className="text-[#6B2B12]">Traditional Themes:</strong>{' '}
                      {vaar.traditionalThemes}
                    </p>
                    <p>
                      <strong className="text-[#6B2B12]">Planetary Significance:</strong>{' '}
                      {vaar.planetarySignificance}
                    </p>
                    <p>
                      <strong className="text-[#6B2B12]">Traditional Characteristics:</strong>{' '}
                      {vaar.traditionalCharacteristics}
                    </p>
                  </div>

                  {/* What to Do / What Not to Do */}
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="rounded-lg bg-[#FFF6DF]/70 border border-[#EFE0BC] p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#3B5E2B] uppercase tracking-[0.06em] mb-2">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        What to Do
                      </div>
                      <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#432917] leading-relaxed list-disc pl-4">
                        {vaar.whatToDo.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-lg bg-[#FCF2EC]/80 border border-[#EED3C5] p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#8A3217] uppercase tracking-[0.06em] mb-2">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        What Not to Do
                      </div>
                      <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#432917] leading-relaxed list-disc pl-4">
                        {vaar.whatNotToDo.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Educational Explanation */}
                <div className="mt-4 pt-3 border-t border-[#EFE0BC] flex items-start gap-2 text-xs text-[#6E4D3B] leading-relaxed">
                  <BookOpen className="w-3.5 h-3.5 text-[#8C5A2B] shrink-0 mt-0.5" aria-hidden="true" />
                  <p>
                    <strong className="text-[#6B2B12]">Panchang Note:</strong> {vaar.educationalExplanation}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Responsible Guidance Disclaimer */}
        <div className="mt-6 rounded-xl border border-[#E4C98C] bg-[#FFF6DF] p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#7A4B12] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-[#5C3A22] leading-relaxed">
            {VAAR_TRADITIONAL_DISCLAIMER}
          </p>
        </div>
      </section>

      {/* 13. FAQ SECTION (10 Educational FAQs) */}
      <section
        id="vaar-faqs-section"
        aria-labelledby="vaar-faqs-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            FREQUENTLY ASKED QUESTIONS
          </p>
          <h2
            id="vaar-faqs-heading"
            className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
          >
            Today Vaar &amp; Hindu Weekday FAQs
          </h2>
        </div>

        <div className="mt-4 divide-y divide-[#EFE0BC]">
          {TODAY_VAAR_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.question} className="py-3.5 first:pt-1 last:pb-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`vaar-faq-panel-${idx}`}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full text-left flex items-center justify-between gap-4 py-1 cursor-pointer group"
                >
                  <span className="text-sm sm:text-base font-semibold text-[#6B2B12] group-hover:text-[#9A4B10] transition-colors">
                    {idx + 1}. {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8C5A2B] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={`vaar-faq-panel-${idx}`}
                    className="mt-2 pr-6 text-sm text-[#5C3A22] leading-relaxed"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
