/**
 * ASTRO MILAAN — Personalized Vedic Compatibility Insights Section (Phase 8)
 *
 * Displayed on `/compatibility/:sign1/:sign2` ONLY when valid birth details
 * have been supplied. Clearly separated from Sun Sign compatibility scores,
 * enforces honest unknown-birth-time limitations, and links cleanly to the
 * existing 36-Guna Kundli Matching module.
 */

import React from 'react';
import { ArrowRight, AlertTriangle, Scale, RefreshCw } from 'lucide-react';
import { VedicCompatibilityInsightsReport } from '../../../utils/vedicCompatibilityInsights';
import { useApp } from '../../../context/AppContext';
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';

export const VedicInsightsPanel: React.FC<{
  insights: VedicCompatibilityInsightsReport;
  onEditInputs: () => void;
  onClearInsights: () => void;
}> = ({ insights, onEditInputs, onClearInsights }) => {
  const { openAstroSubPage } = useApp();

  const handleOpenKundliMatching = () => {
    const item = getAstroSubPageBySlug('kundli-matching');
    if (item) openAstroSubPage(item);
  };

  const { person1, person2, moonSignCompatibility, planetaryHighlights, chartBasedInsights, timeLimitations } =
    insights;

  return (
    <section
      id="vedic-compatibility-insights"
      aria-labelledby="vedic-insights-heading"
      className="rounded-2xl bg-[#FFFDF7] border border-[#D9A234] p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-[#F0D9A3]">
        <div>
          <p className="text-xs font-medium text-[#8B5A19] mb-1">
            Separate Sidereal Vedic Analysis · {insights.ayanamsha}
          </p>
          <h2
            id="vedic-insights-heading"
            className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]"
          >
            Personalized Vedic Compatibility Insights
          </h2>
          <p className="mt-1.5 text-sm text-[#6E4D3B] max-w-2xl">
            {insights.methodologyDisclaimer}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEditInputs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5CFA0] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Birth Details
          </button>
          <button
            type="button"
            onClick={onClearInsights}
            className="px-3 py-2 rounded-xl text-xs font-medium text-[#7A543E] hover:text-[#6B2B12] hover:bg-[#FFF6DF] transition-colors whitespace-nowrap cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Sidereal Profile Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[person1, person2].map(person => (
          <div
            key={`${person.label}-${person.dob}`}
            className="p-4 sm:p-5 rounded-xl bg-[#FFF6DF]/70 border border-[#F0D9A3] space-y-2"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-serif font-bold text-[#6B2B12]">{person.fullName}</h3>
              <span className="text-xs text-[#7A543E] tabular-nums">{person.dob}</span>
            </div>
            <p className="text-xs text-[#7A543E]">
              {person.placeLabel} · {person.timeUnknown ? 'Birth Time Unknown (Noon Reference)' : `${person.tob} (${person.timezoneId})`}
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 text-xs sm:text-sm border-t border-[#EED9A9]">
              <div>
                <dt className="text-[#8E6A4E]">Moon Sign (Rashi)</dt>
                <dd className="font-semibold text-[#6B2B12]">
                  {person.moonSign} ({person.moonSignLord})
                </dd>
              </div>
              <div>
                <dt className="text-[#8E6A4E]">Janma Nakshatra</dt>
                <dd className="font-semibold text-[#6B2B12]">
                  {person.nakshatra} (Pada {person.nakshatraPada})
                </dd>
              </div>
              <div>
                <dt className="text-[#8E6A4E]">Ascendant (Lagna)</dt>
                <dd className="font-semibold text-[#6B2B12]">
                  {person.ascendantSign ? `${person.ascendantSign}` : 'Withheld (Time Unknown)'}
                </dd>
              </div>
              <div>
                <dt className="text-[#8E6A4E]">Navamsa (D9)</dt>
                <dd className="font-semibold text-[#6B2B12]">
                  {person.d9AscendantSign
                    ? `Lagna ${person.d9AscendantSign} / Moon ${person.d9MoonSign ?? '—'}`
                    : 'Withheld (Time Unknown)'}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      {/* Moon Sign Compatibility */}
      <div className="p-5 rounded-xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-serif font-bold text-[#6B2B12]">
            Moon Sign (Chandra Rashi) Emotional Compatibility
          </h3>
          <span className="text-xs font-semibold text-[#8B5A19]">
            {moonSignCompatibility.moonAxisLabel} · {moonSignCompatibility.moonAxisTone}
          </span>
        </div>
        <p className="text-xs sm:text-sm font-medium text-[#6B2B12]">
          {moonSignCompatibility.lordFriendshipLabel}
        </p>
        <p className="text-sm text-[#5C4030] leading-relaxed">
          {moonSignCompatibility.emotionalSummary}
        </p>
      </div>

      {/* Planetary Relationship Insights */}
      <div className="space-y-3">
        <h3 className="text-lg font-serif font-bold text-[#6B2B12]">
          Planetary Relationship Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {planetaryHighlights.map(item => (
            <div
              key={item.planet}
              className="p-4 rounded-xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-1.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-bold text-[#6B2B12]">{item.planet}</h4>
                <span className="text-xs font-medium text-[#8B5A19]">{item.elementalTone}</span>
              </div>
              <p className="text-xs text-[#7A543E]">
                {item.domain} · {person1.fullName}: {item.person1Sign} / {person2.fullName}: {item.person2Sign}
              </p>
              <p className="text-xs sm:text-sm text-[#5C4030] leading-relaxed">{item.insight}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Available Chart-Based Insights */}
      <div className="p-5 rounded-xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-2.5">
        <h3 className="text-lg font-serif font-bold text-[#6B2B12]">
          Available Chart-Based Insights (Lagna, 7th House, D9 &amp; Dasha)
        </h3>
        <p className="text-sm text-[#5C4030] leading-relaxed">{chartBasedInsights.summary}</p>
        {chartBasedInsights.items.length > 0 && (
          <ul className="space-y-1.5 pt-1 text-xs sm:text-sm text-[#3F1A0B] list-disc pl-5">
            {chartBasedInsights.items.map(line => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Unknown Birth Time Limitations */}
      {timeLimitations.length > 0 && (
        <div
          role="note"
          className="p-4 sm:p-5 rounded-xl bg-[#FFF6DF] border border-[#D9A234] space-y-2"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#6B2B12]">
            <AlertTriangle className="w-4 h-4 text-[#B87D14] shrink-0" aria-hidden="true" />
            <span>Birth Time Accuracy Notice</span>
          </div>
          <ul className="space-y-1.5 text-xs sm:text-sm text-[#5C4030] list-disc pl-5">
            {timeLimitations.map(note => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {/* CTA to Dedicated 36-Guna Kundli Matching */}
      <div className="pt-4 border-t border-[#F0D9A3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-[#6B2B12]">
            Need Traditional 36-Guna Ashtakoota Marriage Matching?
          </p>
          <p className="text-xs text-[#6E4D3B] mt-0.5">
            Run full Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi, Manglik Dosha, D1/D9 charts, and downloadable PDF in our dedicated module.
          </p>
        </div>
        <a
          href="/astrology/services/kundli-matching"
          onClick={e => {
            e.preventDefault();
            handleOpenKundliMatching();
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
        >
          <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
          Get Detailed Kundli Matching
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
};
