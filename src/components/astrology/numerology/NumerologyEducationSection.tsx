import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  Compass,
  Info,
  Layers,
  Scale,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  CORE_NUMBER_MAP,
  EXPLORE_MORE_NUMEROLOGY_TOPICS,
  MASTER_NUMBER_PROFILES,
  NUMEROLOGY_CORE_NUMBERS,
  NUMEROLOGY_DISCLAIMER,
  NUMEROLOGY_FAQS,
  NUMEROLOGY_TYPES_CARDS,
  OTHER_NUMEROLOGY_NUMBERS_CARDS,
} from '../../../data/numerology/numerologyData';
import { NumerologySystemId } from '../../../utils/numerology/numerologyEngine';
import { NumerologyDetailModalData } from './NumerologyDetailModal';

interface NumerologyEducationSectionProps {
  selectedCoreNumber: number;
  onSelectCoreNumber: (num: number) => void;
  onOpenDetailModal: (data: NumerologyDetailModalData) => void;
  onChooseSystemAndScroll: (system: NumerologySystemId) => void;
  onLoadWorkedExampleAndScroll: () => void;
  onScrollToSection: (sectionId: string) => void;
  onNavigateServiceSlug: (slug: string) => void;
  onOpenCompatibility: () => void;
  onOpenTarot: () => void;
}

export const NumerologyEducationSection: React.FC<NumerologyEducationSectionProps> = ({
  selectedCoreNumber,
  onSelectCoreNumber,
  onOpenDetailModal,
  onChooseSystemAndScroll,
  onLoadWorkedExampleAndScroll,
  onScrollToSection,
  onNavigateServiceSlug,
  onOpenCompatibility,
  onOpenTarot,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const activeCoreProfile = CORE_NUMBER_MAP[selectedCoreNumber] || NUMEROLOGY_CORE_NUMBERS[0];

  const openCoreNumberModal = (num: number) => {
    const profile = CORE_NUMBER_MAP[num];
    if (!profile) return;
    onOpenDetailModal({
      title: `Numerology Number ${profile.number} — ${profile.archetype}`,
      subtitle: profile.planetaryAssociation,
      calculatedNumber: profile.number,
      baseRoot: profile.number,
      isMasterNumber: false,
      calculationMethod: `Core Single-Digit Archetype (1–9 Cycle) · ${profile.planetaryAssociation}`,
      basisType: 'Archetype Reference',
    });
  };

  const openMasterNumberModal = (num: 11 | 22 | 33) => {
    const profile = MASTER_NUMBER_PROFILES.find((m) => m.number === num);
    if (!profile) return;
    onOpenDetailModal({
      title: `Master Number ${profile.number} — ${profile.title}`,
      subtitle: `Preserved Pythagorean Double Digit · Base Root ${profile.baseRoot}`,
      calculatedNumber: profile.number,
      baseRoot: profile.baseRoot,
      isMasterNumber: true,
      calculationMethod: `Pythagorean Master Number ${profile.number} (not reduced to ${profile.baseRoot} during primary calculation)`,
      basisType: 'Archetype Reference',
    });
  };

  const handleExploreMoreAction = (topic: (typeof EXPLORE_MORE_NUMEROLOGY_TOPICS)[number]) => {
    if (topic.actionType === 'route' && topic.routeSlug) {
      if (topic.routeSlug === '__compatibility__') {
        onOpenCompatibility();
      } else {
        onNavigateServiceSlug(topic.routeSlug);
      }
      return;
    }
    if (topic.sectionId) {
      if (topic.id === 'finance-numerology') {
        onSelectCoreNumber(8);
      }
      onScrollToSection(topic.sectionId);
    }
  };

  return (
    <div className="space-y-12">
      {/* SECTION 8 — MASTER NUMBERS (11, 22, 33) */}
      <section
        id="master-numbers-section"
        aria-labelledby="master-numbers-heading"
        className="scroll-mt-24 rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm overflow-hidden"
      >
        <div className="bg-gradient-to-r from-[#FFF1CC] via-[#FFF6DF] to-[#FFF1CC] border-b border-[#E5BE67] px-5 sm:px-7 py-6 text-[#3A281E]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A5B13]">
                PYTHAGOREAN SPECIAL ARCHETYPES
              </p>
              <h2
                id="master-numbers-heading"
                className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
              >
                Master Numbers: 11, 22 &amp; 33
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF7] border border-[#E5BE67] text-xs font-semibold text-[#6B2B12] shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#FFC43D]" />
              Preserved Before Single-Digit Reduction
            </span>
          </div>
          <p className="mt-2.5 text-sm text-[#523A2B] max-w-3xl leading-relaxed">
            In Pythagorean numerology, the repeating double-digit totals <strong>11</strong>,{' '}
            <strong>22</strong>, and <strong>33</strong> are traditionally preserved as Master
            Numbers rather than immediately reduced to 2, 4, or 6. They symbolise amplified
            qualities of their base digits alongside deeper practical responsibility.
          </p>
        </div>

        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {MASTER_NUMBER_PROFILES.map((master) => (
            <article
              key={master.number}
              className="rounded-xl bg-[#FFF9EC] border border-[#E5BE67]/85 p-5 flex flex-col justify-between hover:border-[#C58118] hover:shadow-sm transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#F5C563] to-[#C88219] text-[#4A1C0A] font-extrabold text-xl flex items-center justify-center shadow-sm shrink-0">
                      {master.number}
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9A4C10]">
                        Master Number · Root {master.baseRoot}
                      </span>
                      <h3 className="text-lg font-bold text-[#6B2B12] leading-snug">
                        {master.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-sm text-[#4B3627] leading-relaxed">
                  {master.symbolicMeaning}
                </p>

                <div className="mt-4 space-y-3 text-xs text-[#5C4433]">
                  <div className="rounded-lg bg-[#FFFDF7] border border-[#EFE0BC] p-3">
                    <p className="font-bold text-[#6B2B12] mb-1">Key Strengths</p>
                    <ul className="space-y-1">
                      {master.strengths.slice(0, 3).map((s) => (
                        <li key={s} className="flex items-start gap-1.5">
                          <span className="text-[#B86A14] font-bold">•</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-[#FFFDF7] border border-[#EFE0BC] p-3">
                    <p className="font-bold text-[#6B2B12] mb-1">Growth Challenges</p>
                    <ul className="space-y-1">
                      {master.challenges.slice(0, 2).map((c) => (
                        <li key={c} className="flex items-start gap-1.5">
                          <span className="text-[#8E351B] font-bold">•</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="font-bold text-[#6B2B12]">Personality &amp; Career Themes</p>
                    <p className="mt-0.5 leading-relaxed">{master.personalityCharacteristics}</p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openMasterNumberModal(master.number)}
                className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#6B2B12] hover:bg-[#53200D] text-[#FFF8EC] text-xs font-semibold transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#F5C563]" />
                View Full Master {master.number} Guide
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 9 — NUMEROLOGY NUMBERS 1 TO 9 EXPLORER */}
      <section
        id="numbers-1-to-9"
        aria-labelledby="numbers-1-to-9-heading"
        className="scroll-mt-24 rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm p-5 sm:p-7"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#EFE0BC] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
              THE NINE CORE ARCHETYPES
            </p>
            <h2
              id="numbers-1-to-9-heading"
              className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
            >
              Numerology Numbers 1 to 9
            </h2>
            <p className="mt-1.5 text-sm text-[#5C4433] max-w-2xl">
              Every birth date and name in single-digit numerology resolves to one of nine core
              numbers. Select any number below to explore its symbolic meaning, strengths,
              challenges, career, relationships, and planetary tradition.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onScrollToSection('numerology-calculator')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FFF4D6] hover:bg-[#FDE8B0] border border-[#D99A26] text-xs font-bold text-[#6B2B12] transition-colors shrink-0 cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            Find My Personal Number
          </button>
        </div>

        {/* 9 Interactive Number Cards */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NUMEROLOGY_CORE_NUMBERS.map((item) => {
            const isSelected = item.number === selectedCoreNumber;
            return (
              <div
                key={item.number}
                className={`rounded-xl border p-4 transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#FFF5DC] border-[#C58118] ring-2 ring-[#E5BE67]/60 shadow-sm'
                    : 'bg-[#FFFBF2] border-[#EFE0BC] hover:border-[#D99A26] hover:bg-[#FFF8E8]'
                }`}
              >
                <div>
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectCoreNumber(item.number)}
                      aria-label={`Select Numerology Number ${item.number}`}
                      className={`w-11 h-11 rounded-xl font-extrabold text-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#6B2B12] text-[#F5C563]'
                          : 'bg-gradient-to-br from-[#F7D07A] to-[#D99A26] text-[#4A1C0A]'
                      }`}
                    >
                      {item.number}
                    </button>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#9A4C10] truncate">
                        {item.planetaryAssociation}
                      </p>
                      <h3 className="text-base font-bold text-[#6B2B12] leading-snug">
                        Number {item.number}: {item.archetype}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs text-[#4B3627] leading-relaxed">
                    {item.traditionalThemes}
                  </p>
                </div>

                <div className="mt-3.5 pt-3 border-t border-[#EFE0BC]/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCoreNumber(item.number)}
                    className={`text-xs font-semibold cursor-pointer ${
                      isSelected ? 'text-[#6B2B12] underline' : 'text-[#85420E] hover:text-[#6B2B12]'
                    }`}
                  >
                    {isSelected ? 'Viewing Below' : 'Read Full Profile'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openCoreNumberModal(item.number)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B2B12] hover:text-[#9A4C10] cursor-pointer"
                  >
                    Detailed View
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Expanded Active Core Number Detail Panel */}
        <div
          id="active-number-detail-panel"
          className="mt-6 rounded-2xl bg-[#FFF8E7] border border-[#D99A26] p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5BE67]/70 pb-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-[#6B2B12] text-[#F5C563] font-extrabold text-2xl flex items-center justify-center shadow-sm shrink-0">
                {activeCoreProfile.number}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
                  {activeCoreProfile.planetaryAssociation}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#6B2B12]">
                  Numerology Number {activeCoreProfile.number} — {activeCoreProfile.archetype}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openCoreNumberModal(activeCoreProfile.number)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#53200D] text-[#FFF8EC] text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#F5C563]" />
              Open Number {activeCoreProfile.number} Guide &amp; PDF
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h4 className="text-sm font-bold text-[#6B2B12]">Introduction &amp; Traditional Meaning</h4>
                <p className="mt-1 text-sm text-[#4B3627] leading-relaxed">
                  {activeCoreProfile.introduction} {activeCoreProfile.traditionalMeaning}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/60 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B2B12]">
                    Core Strengths
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#4B3627]">
                    {activeCoreProfile.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <span className="text-[#B86A14] font-bold">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/60 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8E351B]">
                    Growth Challenges
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#4B3627]">
                    {activeCoreProfile.challenges.map((c) => (
                      <li key={c} className="flex items-start gap-1.5">
                        <span className="text-[#8E351B] font-bold">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3.5">
              <div className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/60 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B2B12]">
                  Career &amp; Work Tendencies
                </h4>
                <p className="mt-1 text-xs text-[#4B3627] leading-relaxed">
                  {activeCoreProfile.careerTendencies}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/60 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B2B12]">
                  Relationships &amp; Personal Development
                </h4>
                <p className="mt-1 text-xs text-[#4B3627] leading-relaxed">
                  {activeCoreProfile.relationshipTendencies}
                </p>
                <p className="mt-2 text-xs text-[#5C4433] leading-relaxed">
                  <strong className="text-[#6B2B12]">Personal Growth:</strong>{' '}
                  {activeCoreProfile.personalDevelopment}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/60 p-4 flex flex-col gap-2">
                <p className="text-xs text-[#5C4433]">
                  <strong className="text-[#6B2B12]">Traditional Contemplative Note:</strong>{' '}
                  {activeCoreProfile.traditionalMantraNote}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-[#6B2B12]">Related Numbers:</span>
                  {activeCoreProfile.relatedNumbers.map((rel) => (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => onSelectCoreNumber(rel)}
                      className="px-2.5 py-1 rounded-md bg-[#FFF4D6] hover:bg-[#F5C563] border border-[#D99A26] text-xs font-bold text-[#6B2B12] transition-colors cursor-pointer"
                    >
                      Number {rel}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10 — NUMEROLOGY INTRODUCTION CONTENT (A–E) */}
      <section
        id="numerology-introduction"
        aria-labelledby="numerology-intro-heading"
        className="scroll-mt-24 space-y-6"
      >
        <div className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm p-5 sm:p-7 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
              COMPLETE NUMEROLOGY GUIDE
            </p>
            <h2
              id="numerology-intro-heading"
              className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
            >
              What Is Numerology &amp; How Does It Work?
            </h2>
          </div>

          {/* A. What Is Numerology? & B. What Is the Science of Numbers About? */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <article className="rounded-xl bg-[#FFFBF2] border border-[#EFE0BC] p-5 space-y-3">
              <h3 className="text-lg font-bold text-[#6B2B12]">A. What Is Numerology?</h3>
              <p className="text-sm text-[#4B3627] leading-relaxed">
                Numerology (known in Indian tradition as <em>Anka Shastra</em>) is an ancient
                symbolic discipline that studies qualitative relationships between numbers, birth
                dates, and the alphabetical letters of a person’s name. Across centuries and
                cultures, seekers have used numerology as a reflective language to examine personal
                strengths, creative inclinations, life themes, and decision-making rhythms.
              </p>
              <p className="text-sm text-[#4B3627] leading-relaxed">
                Rather than replacing free will or practical planning, numerology offers a
                structured mirror for self-inquiry—inviting you to look at recurring patterns in
                your temperament (through your birth date) alongside your outward skills and
                communication style (through your name).
              </p>
            </article>

            <article className="rounded-xl bg-[#FFFBF2] border border-[#EFE0BC] p-5 space-y-3">
              <h3 className="text-lg font-bold text-[#6B2B12]">
                B. What Is the “Science of Numbers” About?
              </h3>
              <p className="text-sm text-[#4B3627] leading-relaxed">
                While numerology is poetically called the <em>“Science of Numbers”</em> because of
                its structured arithmetic rules, ASTRO MILAAN clearly presents it as a{' '}
                <strong>traditional symbolic and philosophical belief system</strong> rather than an
                experimentally established predictive science.
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#4B3627]">
                <li className="flex items-start gap-2">
                  <span className="text-[#B86A14] font-bold">•</span>
                  <span>
                    <strong>Birth Date Number (Mulank):</strong> Derived from your day of birth
                    (1–31 reduced to 1–9), reflecting everyday instincts and disposition.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B86A14] font-bold">•</span>
                  <span>
                    <strong>Life Path Number (Bhagyank):</strong> Derived from your full date of
                    birth (day + month + year), symbolising overarching life themes.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B86A14] font-bold">•</span>
                  <span>
                    <strong>Sun Number &amp; Karmic Cycle / Debt Numbers:</strong> Sun Number sums
                    your birth day and month, while Karmic Debt compounds (13, 14, 16, 19) highlight
                    reflective growth lessons prior to reduction.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#B86A14] font-bold">•</span>
                  <span>
                    <strong>Name-Based Numbers &amp; Birth-Date Relationship:</strong> Your name
                    yields Destiny, Soul Urge, and Personality numbers—showing how your expressive
                    skills complement the constant anchor of your birth date.
                  </span>
                </li>
              </ul>
            </article>
          </div>

          {/* C. History of Numerology */}
          <article
            id="numerology-history"
            className="scroll-mt-24 rounded-xl bg-[#FFFBF2] border border-[#EFE0BC] p-5 space-y-3"
          >
            <h3 className="text-lg font-bold text-[#6B2B12]">C. History of Numerology</h3>
            <p className="text-sm text-[#4B3627] leading-relaxed">
              Symbolic number systems evolved independently across several ancient civilisations,
              each viewing numbers not merely as quantities for commerce, but as meaningful
              archetypes of order and harmony:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
              <div className="rounded-lg bg-[#FFFDF7] border border-[#EFE0BC] p-3.5">
                <p className="text-xs font-bold text-[#9A4C10]">Ancient &amp; Vedic Traditions</p>
                <p className="mt-1 text-xs text-[#4B3627] leading-relaxed">
                  Indian <em>Anka Shastra</em> and Tamil <em>Enn Kanitham</em> linked digits 1–9
                  with the nine Navagraha planets, alongside sacred geometry in Egyptian and Chinese
                  calendrical thought.
                </p>
              </div>
              <div className="rounded-lg bg-[#FFFDF7] border border-[#EFE0BC] p-3.5">
                <p className="text-xs font-bold text-[#9A4C10]">Chaldean Numerology</p>
                <p className="mt-1 text-xs text-[#4B3627] leading-relaxed">
                  Originating in ancient Babylon, Chaldean numerology assigns letters across 1–8 by
                  traditional phonetic vibration, keeping 9 sacred and interpreting unreduced
                  compound totals.
                </p>
              </div>
              <div className="rounded-lg bg-[#FFFDF7] border border-[#EFE0BC] p-3.5">
                <p className="text-xs font-bold text-[#9A4C10]">Kabbalah (Gematria)</p>
                <p className="mt-1 text-xs text-[#4B3627] leading-relaxed">
                  Rooted in Hebrew contemplative literature, Kabbalistic numerology explores the
                  numerical correspondences of names and words for spiritual study rather than birth
                  dates.
                </p>
              </div>
              <div className="rounded-lg bg-[#FFFDF7] border border-[#EFE0BC] p-3.5">
                <p className="text-xs font-bold text-[#9A4C10]">Pythagorean &amp; Modern</p>
                <p className="mt-1 text-xs text-[#4B3627] leading-relaxed">
                  Attributed to the 6th-century BCE Greek philosopher Pythagoras and systematised in
                  modern Western numerology (A–Z mapped 1–9 with Master Numbers 11, 22, and 33).
                </p>
              </div>
            </div>
          </article>

          {/* D. How Does Numerology Work? (with explicit 15-12-1998 worked example) */}
          <article className="rounded-xl bg-[#FFF8E7] border border-[#D99A26] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#6B2B12]">D. How Does Numerology Work?</h3>
                <p className="mt-1 text-sm text-[#4B3627]">
                  Numerology converts dates and alphabetical letters into numbers, then adds the
                  digits repeatedly until reaching a core single digit (1–9) or a preserved
                  Pythagorean Master Number (11, 22, 33).
                </p>
              </div>
              <button
                type="button"
                onClick={onLoadWorkedExampleAndScroll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#53200D] text-[#FFF8EC] text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5 text-[#F5C563]" />
                Run 15-12-1998 in Calculator
              </button>
            </div>

            {/* Worked Step-by-Step Example Box */}
            <div className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67] p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A4C10]">
                STEP-BY-STEP WORKED EXAMPLE · BIRTH DATE: 15-12-1998
              </p>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg bg-[#FFF9EC] border border-[#EFE0BC] p-4 space-y-2">
                  <p className="text-sm font-bold text-[#6B2B12]">
                    1. Mulank (Birth Day Number)
                  </p>
                  <p className="text-xs text-[#5C4433]">
                    Uses only the calendar day of birth (<strong>15</strong>):
                  </p>
                  <div className="font-mono text-xs sm:text-sm text-[#6B2B12] bg-[#FFFDF7] border border-[#E5BE67]/70 rounded-lg px-3 py-2">
                    Day 15 → 1 + 5 = <strong>6</strong>
                  </div>
                  <p className="text-xs text-[#4B3627]">
                    Result: <strong>Mulank = 6</strong> (Harmony, Care &amp; Responsibility).
                  </p>
                </div>

                <div className="rounded-lg bg-[#FFF9EC] border border-[#EFE0BC] p-4 space-y-2">
                  <p className="text-sm font-bold text-[#6B2B12]">
                    2. Life Path Number (Bhagyank)
                  </p>
                  <p className="text-xs text-[#5C4433]">
                    Reduces Day, Month, and Year components, then sums them:
                  </p>
                  <div className="font-mono text-xs text-[#6B2B12] bg-[#FFFDF7] border border-[#E5BE67]/70 rounded-lg px-3 py-2 space-y-1">
                    <div>Day: 15 → 1 + 5 = <strong>6</strong></div>
                    <div>Month: 12 → 1 + 2 = <strong>3</strong></div>
                    <div>Year: 1998 → 1 + 9 + 9 + 8 = 27 → 2 + 7 = <strong>9</strong></div>
                    <div>Final Sum: 6 + 3 + 9 = 18 → 1 + 8 = <strong>9</strong></div>
                  </div>
                  <p className="text-xs text-[#4B3627]">
                    Result: <strong>Life Path Number = 9</strong> (Compassion, Wisdom &amp; Service).
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-[#5C4433] leading-relaxed">
                <strong>Name-Based Calculation:</strong> Each letter of your full name is mapped to
                its numeric value using either the Pythagorean (1–9) or Chaldean (1–8) table.
                Summing <em>all letters</em> yields your <strong>Destiny / Expression Number</strong>;
                summing <em>vowels</em> yields your <strong>Soul Urge Number</strong>; summing{' '}
                <em>consonants</em> yields your <strong>Personality Number</strong>.
              </p>
            </div>
          </article>

          {/* E. Benefits of Numerology */}
          <article
            id="numerology-benefits"
            className="scroll-mt-24 rounded-xl bg-[#FFFBF2] border border-[#EFE0BC] p-5 space-y-3"
          >
            <h3 className="text-lg font-bold text-[#6B2B12]">E. Reflective Benefits of Numerology</h3>
            <p className="text-sm text-[#4B3627] leading-relaxed">
              Approached thoughtfully without fatalism or guaranteed-outcome promises, numerology
              can serve as a practical personal-reflection tool in everyday life:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
              {[
                {
                  title: 'Self-Reflection & Awareness',
                  body: 'Articulates core strengths and recurring blind spots in clear, memorable archetypes.',
                },
                {
                  title: 'Relationship Dynamics',
                  body: 'Encourages empathy by highlighting contrasting communication styles and emotional needs.',
                },
                {
                  title: 'Career & Work Alignment',
                  body: 'Prompts reflection on environments where your temperament and expressive talents flourish.',
                },
                {
                  title: 'Life Path Perspective',
                  body: 'Frames multi-year priorities and learning themes around patience, structure, or creativity.',
                },
                {
                  title: 'Personal Growth Rituals',
                  body: 'Pairs naturally with journaling, goal-setting, and mindful habit-building.',
                },
                {
                  title: 'Traditional Mantra Contemplation',
                  body: 'In Indian Anka Shastra, ruling planetary associations inspire serene, optional devotional reflection.',
                },
              ].map((benefit) => (
                <div
                  key={benefit.title}
                  className="rounded-lg bg-[#FFFDF7] border border-[#EFE0BC] p-3.5"
                >
                  <h4 className="text-xs font-bold text-[#6B2B12]">{benefit.title}</h4>
                  <p className="mt-1 text-xs text-[#4B3627] leading-relaxed">{benefit.body}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* SECTION 11 — TYPES OF NUMEROLOGY (4 CARDS) */}
      <section
        aria-labelledby="types-of-numerology-heading"
        className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm p-5 sm:p-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
              WORLD NUMEROLOGY TRADITIONS
            </p>
            <h2
              id="types-of-numerology-heading"
              className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
            >
              Types of Numerology
            </h2>
          </div>
          <span className="text-xs text-[#5C4433]">
            Pythagorean &amp; Chaldean calculators are built right into this page
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {NUMEROLOGY_TYPES_CARDS.map((card) => (
            <article
              key={card.id}
              className="rounded-xl bg-[#FFFBF2] border border-[#EFE0BC] p-5 flex flex-col justify-between hover:border-[#D99A26] transition-colors"
            >
              <div>
                <span
                  className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold ${
                    card.isInteractive
                      ? 'bg-[#6B2B12] text-[#F5C563]'
                      : 'bg-[#FFF3D1] text-[#85420E] border border-[#E5BE67]'
                  }`}
                >
                  {card.status}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#6B2B12]">{card.title}</h3>
                <p className="mt-2 text-xs text-[#4B3627] leading-relaxed">{card.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (card.systemKey) {
                    onChooseSystemAndScroll(card.systemKey);
                  } else {
                    onScrollToSection('numerology-history');
                  }
                }}
                className={`mt-4 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  card.isInteractive
                    ? 'bg-[#6B2B12] hover:bg-[#53200D] text-[#FFF8EC]'
                    : 'bg-[#FFFDF7] hover:bg-[#FFF3D1] border border-[#D99A26] text-[#6B2B12]'
                }`}
              >
                {card.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 12 — OTHER TYPES OF NUMEROLOGY NUMBERS (6 CARDS) */}
      <section
        aria-labelledby="other-numerology-numbers-heading"
        className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm p-5 sm:p-7"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
          SUPPORTED CALCULATIONS &amp; CONCEPTS
        </p>
        <h2
          id="other-numerology-numbers-heading"
          className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
        >
          Other Types of Numerology Numbers
        </h2>
        <p className="mt-1.5 text-sm text-[#5C4433] max-w-2xl">
          Every number category below is genuinely computed or detailed on ASTRO MILAAN—click any
          card to jump directly to its live calculator output or dedicated guide.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {OTHER_NUMEROLOGY_NUMBERS_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onScrollToSection(card.targetId)}
              className="text-left rounded-xl bg-[#FFFBF2] hover:bg-[#FFF5DC] border border-[#EFE0BC] hover:border-[#D99A26] p-4 transition-all flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#9A4C10] bg-[#FFF3D1] border border-[#E5BE67]/70 px-2 py-0.5 rounded">
                    {card.badge}
                  </span>
                  <Layers className="w-4 h-4 text-[#B86A14] group-hover:translate-x-0.5 transition-transform" />
                </div>
                <h3 className="mt-2.5 text-base font-bold text-[#6B2B12]">{card.title}</h3>
                <p className="mt-1.5 text-xs text-[#4B3627] leading-relaxed">{card.description}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6B2B12]">
                Explore now <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 13 — EXPLORE MORE (6 CARDS) */}
      <section
        aria-labelledby="explore-more-numerology-heading"
        className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm p-5 sm:p-7"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
          LIFE DOMAINS &amp; PRACTICAL CONTEXT
        </p>
        <h2
          id="explore-more-numerology-heading"
          className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
        >
          Explore More with Numerology
        </h2>
        <p className="mt-1.5 text-sm text-[#5C4433] max-w-2xl">
          Discover how numerology themes intersect with relationships, career reflection, financial
          stewardship, and traditional Indian auspicious planning.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EXPLORE_MORE_NUMEROLOGY_TOPICS.map((topic) => (
            <article
              key={topic.id}
              className="rounded-xl bg-[#FFFBF2] border border-[#EFE0BC] p-5 flex flex-col justify-between hover:border-[#D99A26] transition-colors"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A4C10]">
                  {topic.subtitle}
                </p>
                <h3 className="mt-1 text-base font-bold text-[#6B2B12]">{topic.title}</h3>
                <p className="mt-2 text-xs text-[#4B3627] leading-relaxed">{topic.insight}</p>
              </div>
              <button
                type="button"
                onClick={() => handleExploreMoreAction(topic)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12] hover:text-[#9A4C10] cursor-pointer"
              >
                {topic.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 14 — VEDIC ASTROLOGY INTEGRATION */}
      <section
        aria-labelledby="vedic-integration-heading"
        className="rounded-2xl bg-gradient-to-br from-[#FFF8E7] via-[#FFFDF7] to-[#FFF2D4] border border-[#D99A26] shadow-sm p-5 sm:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="lg:max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
              <Compass className="w-4 h-4 text-[#C58118]" />
              ASTRO MILAAN ECOSYSTEM
            </div>
            <h2
              id="vedic-integration-heading"
              className="text-2xl sm:text-3xl font-bold text-[#6B2B12]"
            >
              Exploring Numerology Alongside Vedic Astrology &amp; Tarot
            </h2>
            <p className="text-sm text-[#4B3627] leading-relaxed">
              Many seekers enjoy viewing their core numerology numbers alongside their{' '}
              <strong>Vedic Birth Chart (Janam Kundli)</strong>, <strong>Lunar Nakshatra</strong>,{' '}
              <strong>Ruling Number planetary associations</strong>, and{' '}
              <strong>Tarot Archetypes</strong>. While each discipline illuminates personality and
              timing from a distinct lens, ASTRO MILAAN strictly preserves methodological clarity:
              <strong>
                {' '}
                Western &amp; Chaldean numerology formulas are never mixed into Vedic sidereal
                astronomical calculations.
              </strong>
            </p>
            <div className="rounded-xl bg-[#FFFDF7]/90 border border-[#E5BE67] p-3.5 flex items-start gap-2.5 text-xs text-[#5C4433]">
              <Scale className="w-4 h-4 text-[#B86A14] shrink-0 mt-0.5" />
              <span>
                <strong>Methodological Separation:</strong> Free Kundli and Today Panchang compute
                sidereal Lahiri longitudes from exact coordinates and timezones; Numerology computes
                deterministic Pythagorean and Chaldean reductions from your calendar birth date and
                name.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:w-[420px] shrink-0">
            <button
              type="button"
              onClick={() => onNavigateServiceSlug('free-kundli')}
              className="text-left rounded-xl bg-[#FFFDF7] hover:bg-[#6B2B12] hover:text-[#FFF8EC] border border-[#E5BE67] p-4 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <Star className="w-4 h-4 text-[#C58118] group-hover:text-[#F5C563]" />
                <ArrowRight className="w-4 h-4 text-[#9A4C10] group-hover:text-[#F5C563]" />
              </div>
              <p className="mt-2 text-sm font-bold text-[#6B2B12] group-hover:text-[#FFFDF7]">
                Free Janam Kundli
              </p>
              <p className="mt-0.5 text-xs text-[#5C4433] group-hover:text-[#FCEFD7]/85">
                Sidereal birth chart, Nakshatra &amp; Dasha
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateServiceSlug('today-panchang')}
              className="text-left rounded-xl bg-[#FFFDF7] hover:bg-[#6B2B12] hover:text-[#FFF8EC] border border-[#E5BE67] p-4 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <Sparkles className="w-4 h-4 text-[#C58118] group-hover:text-[#F5C563]" />
                <ArrowRight className="w-4 h-4 text-[#9A4C10] group-hover:text-[#F5C563]" />
              </div>
              <p className="mt-2 text-sm font-bold text-[#6B2B12] group-hover:text-[#FFFDF7]">
                Today Panchang
              </p>
              <p className="mt-0.5 text-xs text-[#5C4433] group-hover:text-[#FCEFD7]/85">
                Live Tithi, Nakshatra, Vaar &amp; Muhurat
              </p>
            </button>

            <button
              type="button"
              onClick={onOpenTarot}
              className="text-left rounded-xl bg-[#FFFDF7] hover:bg-[#6B2B12] hover:text-[#FFF8EC] border border-[#E5BE67] p-4 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <BookOpen className="w-4 h-4 text-[#C58118] group-hover:text-[#F5C563]" />
                <ArrowRight className="w-4 h-4 text-[#9A4C10] group-hover:text-[#F5C563]" />
              </div>
              <p className="mt-2 text-sm font-bold text-[#6B2B12] group-hover:text-[#FFFDF7]">
                Tarot Card Reading
              </p>
              <p className="mt-0.5 text-xs text-[#5C4433] group-hover:text-[#FCEFD7]/85">
                Explore numbered Tarot archetypes &amp; spreads
              </p>
            </button>

            <button
              type="button"
              onClick={onOpenCompatibility}
              className="text-left rounded-xl bg-[#FFFDF7] hover:bg-[#6B2B12] hover:text-[#FFF8EC] border border-[#E5BE67] p-4 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <Compass className="w-4 h-4 text-[#C58118] group-hover:text-[#F5C563]" />
                <ArrowRight className="w-4 h-4 text-[#9A4C10] group-hover:text-[#F5C563]" />
              </div>
              <p className="mt-2 text-sm font-bold text-[#6B2B12] group-hover:text-[#FFFDF7]">
                Zodiac Compatibility
              </p>
              <p className="mt-0.5 text-xs text-[#5C4433] group-hover:text-[#FCEFD7]/85">
                Compare all 144 sun-sign pairings
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 16 — 10-QUESTION FAQ ACCORDION */}
      <section
        id="numerology-faqs"
        aria-labelledby="numerology-faq-heading"
        className="scroll-mt-24 rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm p-5 sm:p-7"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-[#9A4C10]">
          FREQUENTLY ASKED QUESTIONS
        </p>
        <h2
          id="numerology-faq-heading"
          className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
        >
          Numerology FAQs
        </h2>
        <p className="mt-1.5 text-sm text-[#5C4433]">
          Clear answers on Mulank, Life Path, Pythagorean vs. Chaldean systems, Master Numbers, and
          how name and birth-date calculations work.
        </p>

        <div className="mt-5 divide-y divide-[#EFE0BC] border border-[#EFE0BC] rounded-xl overflow-hidden bg-[#FFFBF2]">
          {NUMEROLOGY_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            const panelId = `numerology-faq-panel-${idx}`;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-4 sm:px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FFF5DC] transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-[#6B2B12]">
                    {faq.question}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#9A4C10] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#9A4C10] shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    className="px-4 sm:px-5 pb-4 pt-1 text-sm text-[#4B3627] leading-relaxed bg-[#FFFDF7]"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* TRANSPARENCY & EDITORIAL DISCLAIMER */}
      <aside className="rounded-xl bg-[#FFF9EC] border border-[#E5BE67]/80 p-4 sm:p-5 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#9A4C10] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed">
          <strong className="text-[#6B2B12]">Editorial &amp; Educational Note:</strong>{' '}
          {NUMEROLOGY_DISCLAIMER}
        </p>
      </aside>
    </div>
  );
};
