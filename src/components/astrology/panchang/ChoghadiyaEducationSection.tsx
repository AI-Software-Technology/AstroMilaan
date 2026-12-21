import React, { useState } from 'react';
import { BookOpen, Calculator, ChevronDown, HelpCircle, Sparkles } from 'lucide-react';
import {
  CHOGHADIYA_CALCULATION_STEPS,
  CHOGHADIYA_FAQS,
  CHOGHADIYA_SEVEN_TYPES,
} from '../../../data/choghadiyaContent';
import { ChoghadiyaClassification } from '../../../utils/panchang/choghadiyaEngine';

function getClassificationBadgeStyles(classification: ChoghadiyaClassification): string {
  switch (classification) {
    case 'Good':
      return 'bg-emerald-50 text-emerald-900 border border-emerald-200';
    case 'Neutral':
      return 'bg-sky-50 text-sky-900 border border-sky-200';
    case 'Bad':
      return 'bg-amber-50 text-amber-900 border border-amber-200';
    case 'Evil':
      return 'bg-rose-50 text-rose-900 border border-rose-200';
  }
}

export const ChoghadiyaEducationSection: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="space-y-8">
      {/* 1. General Introduction to Choghadiya */}
      <section
        aria-labelledby="choghadiya-intro-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            VEDIC TIME SELECTION · MUHURAT TRADITION
          </p>
          <h2
            id="choghadiya-intro-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <BookOpen className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            What Is Choghadiya in Vedic Astrology?
          </h2>
        </div>

        <div className="mt-5 space-y-4 text-sm sm:text-[15px] text-[#4E311E] leading-relaxed">
          <p>
            <strong className="text-[#6B2B12]">Choghadiya</strong> (derived from the Sanskrit and Hindi words{' '}
            <em>Chau</em> meaning four and <em>Ghadi</em> meaning a traditional 24-minute Vedic unit of time) is a
            classical Hindu time-selection system used to identify favourable, neutral, and unfavourable intervals
            throughout the day and night. Originally popularized across Western and Northern Indian Panchang traditions
            for scheduling journeys, commerce, and daily milestones, Choghadiya divides daytime and nighttime into eight
            equal segments each—sixteen periods in every complete solar cycle.
          </p>
          <p>
            Each interval is ruled by one of the seven visible classical planets—Sun, Venus, Mercury, Moon, Saturn,
            Jupiter, and Mars—corresponding to the seven Choghadiya names:{' '}
            <strong className="text-[#6B2B12]">Amrit</strong>, <strong className="text-[#6B2B12]">Shubh</strong>, and{' '}
            <strong className="text-[#6B2B12]">Labh</strong> (classified as <strong>Good</strong>);{' '}
            <strong className="text-[#6B2B12]">Chal / Char</strong> (classified as <strong>Neutral</strong>);{' '}
            <strong className="text-[#6B2B12]">Udveg</strong> (classified as <strong>Bad</strong>); and{' '}
            <strong className="text-[#6B2B12]">Kaal</strong> and <strong className="text-[#6B2B12]">Rog</strong>{' '}
            (classified as <strong>Evil</strong>). Because daytime and nighttime lengths change continuously with
            season and latitude, authentic Choghadiya timings must always be computed from exact local sunrise and
            sunset rather than fixed clock tables.
          </p>
        </div>
      </section>

      {/* 2. How to Calculate Choghadiya? (7 Steps + Illustrative Example) */}
      <section
        aria-labelledby="choghadiya-how-to-calc-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            ASTRONOMICAL METHODOLOGY · STEP-BY-STEP GUIDE
          </p>
          <h2
            id="choghadiya-how-to-calc-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <Calculator className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            How to Calculate Choghadiya?
          </h2>
          <p className="text-sm text-[#7A5433] mt-1.5">
            Authentic Choghadiya follows local sunrise and sunset boundaries rather than assuming every slot equals 90
            minutes.
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHOGHADIYA_CALCULATION_STEPS.map((step) => (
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

        {/* Clearly Labelled Illustrative Example */}
        <div className="mt-6 rounded-xl border border-[#E5C170] bg-[#FFF6DF]/75 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E8D4A2]">
            <h3 className="text-base font-serif font-bold text-[#6B2B12]">
              Illustrative Arithmetic Example (Non-Live Sample)
            </h3>
            <span className="text-xs font-semibold text-[#7A5433]">
              Educational walkthrough only — live city timings appear above
            </span>
          </div>
          <div className="mt-3 space-y-2 text-xs sm:text-sm text-[#4E311E] leading-relaxed">
            <p>
              Suppose on a sample <strong className="text-[#6B2B12]">Thursday</strong> at a hypothetical city, local
              Sunrise occurs at <span className="font-semibold tabular-nums">06:00 AM</span>, Sunset occurs at{' '}
              <span className="font-semibold tabular-nums">06:40 PM</span>, and the next morning&apos;s Sunrise occurs
              at <span className="font-semibold tabular-nums">06:00 AM</span>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-[#6B2B12]">Daytime span:</strong> 12 hours 40 minutes (760 minutes) ÷ 8 ={' '}
                <span className="font-semibold tabular-nums">95 minutes (1h 35m)</span> per daytime Choghadiya.
                Starting with Thursday&apos;s day lord (Jupiter → <strong>Shubh</strong>), the first daytime period runs
                from <span className="tabular-nums">06:00 AM – 07:35 AM</span> (Shubh), followed by Rog, Udveg, Chal,
                Labh, Amrit, Kaal, and Shubh.
              </li>
              <li>
                <strong className="text-[#6B2B12]">Nighttime span:</strong> 11 hours 20 minutes (680 minutes) ÷ 8 ={' '}
                <span className="font-semibold tabular-nums">85 minutes (1h 25m)</span> per nighttime Choghadiya.
                Applying Thursday&apos;s traditional night sequence (starting with <strong>Amrit</strong>), the first
                night period runs from <span className="tabular-nums">06:40 PM – 08:05 PM</span> (Amrit), followed by
                Chal, Rog, Kaal, Labh, Udveg, Shubh, and Amrit until the next Sunrise.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. What Are the Seven Types of Choghadiya? */}
      <section
        aria-labelledby="choghadiya-seven-types-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            SEVEN PLANETARY PERIODS · COMPLETE REFERENCE
          </p>
          <h2
            id="choghadiya-seven-types-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <Sparkles className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            What Are the Seven Types of Choghadiya?
          </h2>
          <p className="text-sm text-[#7A5433] mt-1.5">
            Each Choghadiya carries the traditional symbolic quality of its ruling Vedic planet (Graha).
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHOGHADIYA_SEVEN_TYPES.map((item, idx) => (
            <article
              key={item.key}
              className="rounded-xl border border-[#E8D4A2] bg-[#FFF9EA]/60 p-4 sm:p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#8C5A2B] tabular-nums">
                      0{idx + 1}. Ruling Planet: {item.rulingPlanet} ({item.sanskritPlanet})
                    </p>
                    <h3 className="text-lg font-serif font-bold text-[#6B2B12] mt-0.5">{item.title}</h3>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-xs font-semibold shrink-0 ${getClassificationBadgeStyles(
                      item.classification
                    )}`}
                  >
                    {item.classification}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4E311E] mt-3 leading-relaxed">{item.summary}</p>
              </div>
              <p className="text-xs text-[#6E4D3B] mt-3 pt-3 border-t border-[#EFE0BC] leading-relaxed">
                <strong className="text-[#6B2B12]">Traditional Context:</strong> {item.traditionalUse}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-[#E9C97E] bg-[#FFF6DF]/70 px-4 py-3 text-xs sm:text-sm text-[#6E4D3B] leading-relaxed">
          <strong className="text-[#6B2B12]">Traditional Guidance Notice:</strong> Choghadiya classifications represent
          classical Vedic astrological beliefs and cultural time-selection conventions. They are intended for reflective
          and educational awareness—not scientifically guaranteed outcomes, medical advice, financial advice, or legal
          counsel.
        </div>
      </section>

      {/* 4. Frequently Asked Questions */}
      <section
        aria-labelledby="choghadiya-faq-heading"
        className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
      >
        <div className="pb-4 border-b border-[#EFE0BC]">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
            COMMON QUESTIONS · CHOGHADIYA EXPLAINED
          </p>
          <h2
            id="choghadiya-faq-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 flex items-center gap-2.5"
          >
            <HelpCircle className="w-6 h-6 text-[#B47A1E] shrink-0" aria-hidden="true" />
            Frequently Asked Questions About Choghadiya
          </h2>
        </div>

        <div className="mt-4 divide-y divide-[#EFE0BC]">
          {CHOGHADIYA_FAQS.map((faq, idx) => {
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
