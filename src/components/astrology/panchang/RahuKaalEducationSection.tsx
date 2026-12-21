import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CalendarDays,
  ChevronDown,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  RAHU_KAAL_AVOID_ITEMS,
  RAHU_KAAL_CALCULATION_STEPS,
  RAHU_KAAL_FAQS,
} from '../../../data/rahuKaalContent';
import { RAHU_KAAL_WEEKDAY_SLOTS } from '../../../utils/panchang/rahuKaalEngine';

interface RahuKaalEducationSectionProps {
  activeWeekdayIndex: number;
  activeWeekdayName: string;
  isTodayInLocation: boolean;
}

const EQUINOX_REFERENCE_BY_SLOT: Record<number, string> = {
  1: '06:00 AM – 07:30 AM',
  2: '07:30 AM – 09:00 AM',
  3: '09:00 AM – 10:30 AM',
  4: '10:30 AM – 12:00 PM',
  5: '12:00 PM – 01:30 PM',
  6: '01:30 PM – 03:00 PM',
  7: '03:00 PM – 04:30 PM',
  8: '04:30 PM – 06:00 PM',
};

export const RahuKaalEducationSection: React.FC<RahuKaalEducationSectionProps> = ({
  activeWeekdayIndex,
  activeWeekdayName,
  isTodayInLocation,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="space-y-8">
      {/* 1. What Is Rahu Kaal? */}
      <section
        id="rahu-kaal-what-is-section"
        aria-labelledby="rahu-kaal-intro-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm scroll-mt-24"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            VEDIC MUHURAT TRADITION · UNDERSTANDING RAHU KAAL
          </p>
          <h2
            id="rahu-kaal-intro-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <BookOpen className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            What Is Rahu Kaal?
          </h2>
        </div>

        <div className="mt-5 space-y-4 text-sm sm:text-[15px] text-[#4E311E] leading-relaxed">
          <p>
            <strong className="text-[#6B2B12]">Rahu Kaal</strong> (also spelled <em>Rahu Kalam</em> or{' '}
            <em>Rahukala</em>) is a daily daytime period in traditional Vedic astrology associated with{' '}
            <strong className="text-[#6B2B12]">Rahu</strong>, the northern lunar node (Chhaya Graha). In classical
            Panchang practice—especially prominent across North and South Indian Muhurat traditions—daytime from local
            Sunrise to local Sunset is divided into eight equal intervals, and one specific interval each weekday is
            designated as Rahu Kaal.
          </p>
          <p>
            Because Rahu symbolically represents eclipse, unpredictability, and distraction in Jyotish scripture,
            followers of traditional Muhurat customs prefer not to inaugurate brand-new ventures, weddings, or sacred
            ceremonies during this window. At the same time, it is important to maintain a balanced perspective: Rahu
            Kaal is a <strong className="text-[#6B2B12]">traditional astrological belief</strong> rather than a
            scientifically established period of danger. Ordinary daily work, office duties, studies, travel already
            underway, and essential responsibilities continue normally without disruption.
          </p>
        </div>
      </section>

      {/* 2. How to Calculate Rahu Kaal? (7 Steps + Clearly Labelled Illustrative Example) */}
      <section
        id="rahu-kaal-how-to-calc-section"
        aria-labelledby="rahu-kaal-calc-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm scroll-mt-24"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            ASTRONOMICAL FORMULA · STEP-BY-STEP METHODOLOGY
          </p>
          <h2
            id="rahu-kaal-calc-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <Calculator className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            How to Calculate Rahu Kaal?
          </h2>
          <p className="text-sm text-[#7A5433] mt-1.5">
            Authentic Rahu Kaal is anchored to your city&apos;s exact Sunrise and Sunset—never a fixed 90-minute clock
            table.
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {RAHU_KAAL_CALCULATION_STEPS.map((step) => (
            <li
              key={step.stepNumber}
              className="rounded-xl border border-[#EFE0BC] bg-[#FFF9EA]/70 p-4 flex items-start gap-3.5"
            >
              <span className="w-8 h-8 rounded-lg bg-[#FFC43D] text-[#4A1D0B] font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                {step.stepNumber}
              </span>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[#6B2B12] leading-snug">
                  Step {step.stepNumber}: {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5C3A1E] mt-1 leading-relaxed">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Clearly Labelled Non-Live Illustrative Example */}
        <div className="mt-6 rounded-xl border border-[#E5C170] bg-[#FFF6DF]/75 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E8D4A2]">
            <h3 className="text-base font-serif font-bold text-[#6B2B12]">
              Illustrative Arithmetic Example (Non-Live Sample)
            </h3>
            <span className="text-xs font-semibold text-[#7A5433]">
              Sample walkthrough only — live city timings are calculated automatically above
            </span>
          </div>
          <div className="mt-3 space-y-2 text-xs sm:text-sm text-[#4E311E] leading-relaxed">
            <p>
              Suppose on a sample <strong className="text-[#6B2B12]">Monday</strong> at a hypothetical city, local
              Sunrise is <span className="font-semibold tabular-nums">06:00 AM</span> and local Sunset is{' '}
              <span className="font-semibold tabular-nums">06:40 PM</span>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-[#6B2B12]">Total Daytime (Dinamana):</strong> 12 hours 40 minutes ={' '}
                <span className="font-semibold tabular-nums">760 minutes</span>.
              </li>
              <li>
                <strong className="text-[#6B2B12]">One Eighth Segment:</strong> 760 minutes ÷ 8 ={' '}
                <span className="font-semibold tabular-nums">95 minutes (1h 35m)</span> per slot.
              </li>
              <li>
                <strong className="text-[#6B2B12]">Monday Slot (2nd of 8):</strong> Start = 06:00 AM + (2 − 1) × 95m ={' '}
                <span className="font-semibold tabular-nums">07:35 AM</span>; End = 06:00 AM + 2 × 95m ={' '}
                <span className="font-semibold tabular-nums">09:10 AM</span>.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Weekday Rahu Kaal Slot Table */}
      <section
        id="rahu-kaal-weekday-table-section"
        aria-labelledby="rahu-kaal-weekday-table-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm scroll-mt-24"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            EIGHT-PART DAYTIME MAPPING · SUNDAY TO SATURDAY
          </p>
          <h2
            id="rahu-kaal-weekday-table-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <CalendarDays className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            Weekday Rahu Kaal Slot Table
          </h2>
          <p className="text-sm text-[#7A5433] mt-1.5">
            Each weekday assigns Rahu Kaal to a fixed 1/8th daytime slot. Highlighted below is{' '}
            <strong className="text-[#6B2B12]">{activeWeekdayName}</strong> (the currently selected date).
          </p>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E8D4A2]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFF6DF] border-b border-[#E8D4A2] text-[11px] font-semibold tracking-[0.06em] text-[#7A5433]">
                <th scope="col" className="py-3 px-3 sm:px-4">
                  Weekday
                </th>
                <th scope="col" className="py-3 px-3 sm:px-4">
                  Vedic Vaar
                </th>
                <th scope="col" className="py-3 px-3 sm:px-4">
                  Daytime Slot
                </th>
                <th scope="col" className="py-3 px-3 sm:px-4 text-right">
                  Equinox Approx. (6 AM–6 PM)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E2BE] text-xs sm:text-sm">
              {RAHU_KAAL_WEEKDAY_SLOTS.map((row) => {
                const isSelectedDay = row.weekdayIndex === activeWeekdayIndex;
                return (
                  <tr
                    key={row.weekday}
                    data-active-weekday={isSelectedDay ? 'true' : 'false'}
                    className={
                      isSelectedDay
                        ? 'bg-[#FFF3CC] ring-1 ring-inset ring-[#D99B16]'
                        : 'bg-[#FFFDF7] hover:bg-[#FFFBF0]'
                    }
                  >
                    <td className="py-3 px-3 sm:px-4 font-bold text-[#6B2B12] whitespace-nowrap">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{row.weekday}</span>
                        {isSelectedDay && (
                          <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#FFC43D] text-[#3F1A0B]">
                            {isTodayInLocation ? "Today's Slot" : 'Selected Day'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 sm:px-4 text-[#5C3A1E] whitespace-nowrap">{row.hindiVaar}</td>
                    <td className="py-3 px-3 sm:px-4 font-semibold text-[#6B2B12] tabular-nums whitespace-nowrap">
                      {row.slotOrdinal} of 8
                    </td>
                    <td className="py-3 px-3 sm:px-4 text-right text-[#5C3A1E] tabular-nums whitespace-nowrap">
                      {EQUINOX_REFERENCE_BY_SLOT[row.slotNumber]}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-[#7A5433] leading-relaxed">
          Note: The final column illustrates approximate equinox hours (when Sunrise is 06:00 AM and Sunset is 06:00
          PM). Always refer to the live calculator above for your city&apos;s true astronomical Sunrise-to-Sunset
          timing.
        </p>
      </section>

      {/* 4. What to Avoid During Rahu Kaal? (9 Balanced Guidance Cards) */}
      <section
        id="rahu-kaal-avoid-section"
        aria-labelledby="rahu-kaal-avoid-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm scroll-mt-24"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            TRADITIONAL PANCHANG CUSTOMS · PRACTICAL PERSPECTIVE
          </p>
          <h2
            id="rahu-kaal-avoid-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <AlertTriangle className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            What to Avoid During Rahu Kaal?
          </h2>
          <p className="text-sm text-[#7A5433] mt-1.5">
            Activities traditionally scheduled outside Rahu Kaal when planning optional auspicious new beginnings.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {RAHU_KAAL_AVOID_ITEMS.map((item, idx) => (
            <article
              key={item.title}
              className="rounded-xl border border-[#E8D4A2] bg-[#FFF9EA]/60 p-4 sm:p-5 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-[#8C5A2B] tabular-nums">
                  {String(idx + 1).padStart(2, '0')} · {item.category}
                </p>
                <h3 className="text-base sm:text-lg font-serif font-bold text-[#6B2B12] mt-1 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#4E311E] mt-2.5 leading-relaxed">{item.guidance}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-[#E5C170] bg-[#FFF6DF]/75 p-4 sm:p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#8C5A2B] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-[#4E311E] leading-relaxed space-y-1.5">
            <p className="font-bold text-[#6B2B12]">Balanced Traditional Guidance Notice</p>
            <p>
              Rahu Kaal guidelines reflect traditional Vedic astrological beliefs for optionally timing major new
              beginnings—not scientific certainty, medical counsel, or financial/legal advice.{' '}
              <strong className="text-[#6B2B12]">
                Routine daily work, ongoing tasks, studies, family care, and necessary medical or emergency actions
                should always proceed normally without delay.
              </strong>
            </p>
          </div>
        </div>
      </section>

      {/* 5. Frequently Asked Questions (12 Original FAQs synced with FAQPage JSON-LD) */}
      <section
        id="rahu-kaal-faq-section"
        aria-labelledby="rahu-kaal-faq-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm scroll-mt-24"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            COMMON QUESTIONS · RAHU KAAL EXPLAINED
          </p>
          <h2
            id="rahu-kaal-faq-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <HelpCircle className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            Frequently Asked Questions About Rahu Kaal
          </h2>
        </div>

        <div className="mt-4 divide-y divide-[#EFE0BC]">
          {RAHU_KAAL_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.question} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full text-left flex items-center justify-between gap-4 py-1 text-sm sm:text-base font-bold text-[#6B2B12] hover:text-[#8B3A10] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#B47A1E] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-xs sm:text-sm text-[#4E311E] leading-relaxed pr-6">{faq.answer}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
