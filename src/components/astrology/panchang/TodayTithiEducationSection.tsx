import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronDown,
  HelpCircle,
  Moon,
  Table2,
} from 'lucide-react';
import {
  EXISTING_RELATED_TITHI_LINKS,
  THIRTY_TITHIS_TABLE,
  TITHI_IMPORTANCE_SECTIONS,
  TITHI_MANUAL_CALCULATION_STEPS,
  TODAY_TITHI_FAQS,
} from '../../../data/todayTithiContent';

interface TodayTithiEducationSectionProps {
  activeTithiNumberInPaksha: number;
  activePaksha: 'Shukla Paksha' | 'Krishna Paksha';
  onNavigateServiceSlug: (slug: string) => void;
}

export const TodayTithiEducationSection: React.FC<TodayTithiEducationSectionProps> = ({
  activeTithiNumberInPaksha,
  activePaksha,
  onNavigateServiceSlug,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <div className="space-y-8">
      {/* 10. WHAT IS HINDU TITHI TODAY AND WHY IS IT IMPORTANT? */}
      <section
        id="tithi-importance-section"
        aria-labelledby="tithi-importance-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            VEDIC LUNAR CALENDAR GUIDE
          </p>
          <h2
            id="tithi-importance-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <BookOpen className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
            <span>What Is Hindu Tithi Today and Why Is It Important?</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#4A2C16] leading-relaxed max-w-4xl">
            A Tithi is a lunar day based on the angular separation between the Sun and the Moon. Every
            12 degrees of separation marks the beginning of a new Tithi. A lunar month contains 30 Tithis
            divided into two fortnights of 15 lunar days each: <strong>Shukla Paksha</strong> (waxing
            Moon from Pratipada to Purnima) and <strong>Krishna Paksha</strong> (waning Moon from
            Pratipada to Amavasya).
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {TITHI_IMPORTANCE_SECTIONS.map((sec, idx) => (
            <article
              key={sec.title}
              className={`rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/45 p-4 sm:p-5 ${
                idx === TITHI_IMPORTANCE_SECTIONS.length - 1 ? 'md:col-span-2' : ''
              }`}
            >
              <h3 className="text-lg font-serif font-bold text-[#6B2B12]">{sec.title}</h3>
              <p className="mt-2 text-sm text-[#5C3A1E] leading-relaxed">{sec.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 11. HOW TO CALCULATE TITHI MANUALLY? */}
      <section
        id="tithi-manual-calc-section"
        aria-labelledby="tithi-manual-calc-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            ASTRONOMICAL FORMULA &amp; STEP-BY-STEP METHOD
          </p>
          <h2
            id="tithi-manual-calc-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <Calculator className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
            <span>How to Calculate Tithi Manually?</span>
          </h2>
          <p className="mt-2 text-sm text-[#5C3A1E] leading-relaxed max-w-3xl">
            Every Vedic Panchang derives Tithi directly from the relative ecliptic longitudes of the Sun
            and Moon. Follow these six steps to compute any Tithi by hand:
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TITHI_MANUAL_CALCULATION_STEPS.map((step) => (
            <li
              key={step.stepNumber}
              className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/45 p-4 flex flex-col"
            >
              <div className="text-xs font-bold tracking-[0.12em] text-[#8C5A2B] uppercase tabular-nums">
                Step {step.stepNumber}
              </div>
              <h3 className="text-base font-serif font-bold text-[#6B2B12] mt-1">{step.title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#5C3A1E] leading-relaxed">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        {/* Core Formula & Explicitly Labeled Illustrative Example */}
        <div className="mt-5 rounded-xl border border-[#D9B15F] bg-gradient-to-br from-[#FFF8E6] to-[#FFFDF7] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFE0BC]">
            <h3 className="text-base sm:text-lg font-serif font-bold text-[#6B2B12]">
              Worked Illustrative Example (Educational Sample Only — Not Today&apos;s Live Calculation)
            </h3>
            <span className="text-xs font-semibold text-[#8C5A2B]">
              Formula: Elongation = (Moon° − Sun° + 360) % 360
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[#4A2C16]">
            <div className="space-y-2">
              <p>
                Suppose at a chosen sample instant, the ephemeris gives:
              </p>
              <ul className="space-y-1 text-xs sm:text-sm font-mono tabular-nums text-[#3B1E0D] bg-[#FFFDF7] border border-[#EFE0BC] rounded-lg p-3">
                <li>Sun ecliptic longitude  = 295.40°</li>
                <li>Moon ecliptic longitude =  52.60°</li>
                <li>Elongation = (52.60 − 295.40 + 360) % 360 = 117.20°</li>
                <li>Tithi Index = floor(117.20 / 12) = 9</li>
              </ul>
            </div>
            <div className="space-y-2 text-xs sm:text-sm text-[#5C3A1E] leading-relaxed">
              <p>
                Because <strong>117.20°</strong> lies between <strong>0° and 180°</strong>, the lunar
                fortnight is <strong>Shukla Paksha</strong> (waxing Moon).
              </p>
              <p>
                A 0-based Tithi Index of <strong>9</strong> corresponds to the{' '}
                <strong>10th Tithi</strong> of Shukla Paksha: <strong>Shukla Dashami</strong> (spanning
                108° to 120°). Only <strong>2.80°</strong> of angular separation remains before{' '}
                <strong>Shukla Ekadashi</strong> begins at 120°.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 12. COMPLETE 30 TITHI REFERENCE TABLE */}
      <section
        id="tithi-reference-table-section"
        aria-labelledby="tithi-reference-table-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm scroll-mt-24"
      >
        <div className="pb-4 border-b border-[#EFE0BC] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              COMPLETE LUNAR MONTH DIRECTORY
            </p>
            <h2
              id="tithi-reference-table-heading"
              className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
            >
              <Table2 className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
              <span>Complete 30 Tithi Reference Table</span>
            </h2>
          </div>
          <p className="text-xs text-[#7A5433]">
            15 Shukla Paksha (0°–180°) · 15 Krishna Paksha (180°–360°)
          </p>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-[#EFE0BC]">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="bg-[#FFF6DF] border-b border-[#E8D4A2] text-xs font-bold tracking-[0.08em] text-[#6B2B12] uppercase">
                <th scope="col" className="py-3 px-3.5 w-16">
                  No.
                </th>
                <th scope="col" className="py-3 px-3.5">
                  Shukla Paksha (Waxing)
                </th>
                <th scope="col" className="py-3 px-3.5">
                  Krishna Paksha (Waning)
                </th>
                <th scope="col" className="py-3 px-3.5 hidden md:table-cell">
                  Traditional Note
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E6C5] text-sm">
              {THIRTY_TITHIS_TABLE.map((row) => {
                const isShuklaActive =
                  activePaksha === 'Shukla Paksha' && activeTithiNumberInPaksha === row.number;
                const isKrishnaActive =
                  activePaksha === 'Krishna Paksha' && activeTithiNumberInPaksha === row.number;

                return (
                  <tr
                    key={row.number}
                    className={
                      isShuklaActive || isKrishnaActive
                        ? 'bg-[#FFF4DC]/80'
                        : 'hover:bg-[#FFF6DF]/40 transition-colors'
                    }
                  >
                    <td className="py-3 px-3.5 font-bold text-[#6B2B12] tabular-nums">
                      {row.number}
                    </td>
                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-[#3B1E0D] flex flex-wrap items-center gap-x-2">
                        <span>{row.shuklaName}</span>
                        {isShuklaActive && (
                          <span className="text-xs font-bold text-[#9A3412]">(Selected)</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8C5A2B] tabular-nums">{row.shuklaArc}</div>
                    </td>
                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-[#3B1E0D] flex flex-wrap items-center gap-x-2">
                        <span>{row.krishnaName}</span>
                        {isKrishnaActive && (
                          <span className="text-xs font-bold text-[#9A3412]">(Selected)</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8C5A2B] tabular-nums">{row.krishnaArc}</div>
                    </td>
                    <td className="py-3 px-3.5 text-xs text-[#6E4D3B] hidden md:table-cell">
                      {row.note}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 15. RELATED TITHI PAGES (STRICTLY EXISTING VERIFIED ROUTES ONLY) */}
      <section
        id="tithi-related-pages-section"
        aria-labelledby="tithi-related-pages-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            EXPLORE LUNAR CALENDAR &amp; MUHURAT TOOLS
          </p>
          <h2
            id="tithi-related-pages-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <Moon className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
            <span>Related Tithi &amp; Lunar Calendar Pages</span>
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#7A5433]">
            Continue exploring ASTRO MILAAN’s active Panchang, lunar phase, and daily Muhurat guides.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {EXISTING_RELATED_TITHI_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                if (item.slug) {
                  e.preventDefault();
                  onNavigateServiceSlug(item.slug);
                }
              }}
              className="rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/55 hover:bg-[#FFEDBE] p-4 transition-colors flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#6B2B12] group-hover:underline">
                    {item.label}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#B47A1E] shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 text-xs text-[#6E4D3B] leading-relaxed">{item.description}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 16. FAQs */}
      <section
        id="tithi-faqs-section"
        aria-labelledby="tithi-faqs-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            FREQUENTLY ASKED QUESTIONS
          </p>
          <h2
            id="tithi-faqs-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <HelpCircle className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
            <span>Today Tithi FAQs</span>
          </h2>
        </div>

        <div className="mt-4 divide-y divide-[#EFE0BC]">
          {TODAY_TITHI_FAQS.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={faq.question} className="py-3.5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded"
                >
                  <span className="text-sm sm:text-base font-bold text-[#6B2B12] group-hover:text-[#85420E]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#B47A1E] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-sm text-[#5C3A1E] leading-relaxed pr-6">{faq.answer}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
