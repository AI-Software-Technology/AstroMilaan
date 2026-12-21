import React from 'react';
import {
  BookOpen,
  Calendar,
  Copy,
  Eye,
  FileDown,
  Info,
  Loader2,
  Share2,
  Sparkles,
  User,
} from 'lucide-react';
import {
  NumerologyProfileReport,
  NumerologySystemId,
} from '../../../utils/numerology/numerologyEngine';
import {
  CORE_NUMBER_MAP,
  KARMIC_DEBT_PROFILES,
  MASTER_NUMBER_MAP,
} from '../../../data/numerology/numerologyData';
import { NumerologyDetailModalData } from './NumerologyDetailModal';

interface NumerologyResultProps {
  report: NumerologyProfileReport;
  onSwitchSystem: (system: NumerologySystemId) => void;
  onOpenDetail: (data: NumerologyDetailModalData) => void;
  onCopyResult: () => void;
  onShareResult: () => void;
  onExportPdf: () => void;
  isExportingPdf?: boolean;
}

interface DashboardCardItem {
  id: string;
  label: string;
  basisGroup: 'birth' | 'name';
  number: number;
  baseRoot: number;
  isMasterNumber: boolean;
  compoundTotal?: number;
  shortInterpretation: string;
  planetaryOrAssociation: string;
  detailPayload: NumerologyDetailModalData;
}

export const NumerologyResult: React.FC<NumerologyResultProps> = ({
  report,
  onSwitchSystem,
  onOpenDetail,
  onCopyResult,
  onShareResult,
  onExportPdf,
  isExportingPdf = false,
}) => {
  const { birthDateNumbers, nameNumbers, masterNumbers, karmicDebtNumbers } = report;

  const getSummaryForNumber = (num: number, baseRoot: number, isMaster: boolean) => {
    if (isMaster && (num === 11 || num === 22 || num === 33)) {
      const mp = MASTER_NUMBER_MAP[num];
      return {
        archetype: mp.title,
        short: mp.symbolicMeaning,
        association: `Master Number ${num} · Root ${mp.baseRoot} (${CORE_NUMBER_MAP[mp.baseRoot].planetaryAssociation})`,
      };
    }
    const cp = CORE_NUMBER_MAP[baseRoot] || CORE_NUMBER_MAP[1];
    return {
      archetype: cp.archetype,
      short: cp.traditionalThemes,
      association: cp.planetaryAssociation,
    };
  };

  const mulankMeta = getSummaryForNumber(birthDateNumbers.mulank.number, birthDateNumbers.mulank.number, false);
  const lifePathMeta = getSummaryForNumber(
    birthDateNumbers.lifePath.number,
    birthDateNumbers.lifePath.baseRoot,
    birthDateNumbers.lifePath.isMasterNumber
  );
  const destinyMeta = getSummaryForNumber(
    nameNumbers.destiny.number,
    nameNumbers.destiny.baseRoot,
    nameNumbers.destiny.isMasterNumber
  );
  const soulUrgeMeta = getSummaryForNumber(
    nameNumbers.soulUrge.number,
    nameNumbers.soulUrge.baseRoot,
    nameNumbers.soulUrge.isMasterNumber
  );
  const personalityMeta = getSummaryForNumber(
    nameNumbers.personality.number,
    nameNumbers.personality.baseRoot,
    nameNumbers.personality.isMasterNumber
  );

  const cards: DashboardCardItem[] = [
    {
      id: 'mulank',
      label: 'Mulank / Birth Number',
      basisGroup: 'birth',
      number: birthDateNumbers.mulank.number,
      baseRoot: birthDateNumbers.mulank.number,
      isMasterNumber: false,
      compoundTotal: birthDateNumbers.mulank.birthDay >= 10 ? birthDateNumbers.mulank.birthDay : undefined,
      shortInterpretation: mulankMeta.short,
      planetaryOrAssociation: mulankMeta.association,
      detailPayload: {
        title: 'Mulank / Birth Number',
        subtitle: `Day ${birthDateNumbers.mulank.birthDay} of ${report.birthDate.displayDate} · ${mulankMeta.archetype}`,
        calculatedNumber: birthDateNumbers.mulank.number,
        baseRoot: birthDateNumbers.mulank.number,
        isMasterNumber: false,
        calculationMethod: 'Vedic Birth-Day Reduction (1–9)',
        basisType: 'Birth Date Calculation',
        steps: birthDateNumbers.mulank.steps,
        conventionNote: birthDateNumbers.mulank.conventionNote,
        compoundTotal: birthDateNumbers.mulank.birthDay >= 10 ? birthDateNumbers.mulank.birthDay : undefined,
        contextKey: 'mulank',
      },
    },
    {
      id: 'life-path',
      label: 'Bhagyank / Life Path Number',
      basisGroup: 'birth',
      number: birthDateNumbers.lifePath.number,
      baseRoot: birthDateNumbers.lifePath.baseRoot,
      isMasterNumber: birthDateNumbers.lifePath.isMasterNumber,
      compoundTotal:
        birthDateNumbers.lifePath.compoundTotal >= 10
          ? birthDateNumbers.lifePath.compoundTotal
          : undefined,
      shortInterpretation: lifePathMeta.short,
      planetaryOrAssociation: lifePathMeta.association,
      detailPayload: {
        title: 'Bhagyank / Life Path Number',
        subtitle: `Full Date of Birth ${report.birthDate.displayDate} · ${lifePathMeta.archetype}`,
        calculatedNumber: birthDateNumbers.lifePath.number,
        baseRoot: birthDateNumbers.lifePath.baseRoot,
        isMasterNumber: birthDateNumbers.lifePath.isMasterNumber,
        calculationMethod: report.systemLabel,
        basisType: 'Birth Date Calculation',
        steps: birthDateNumbers.lifePath.steps,
        conventionNote: birthDateNumbers.lifePath.conventionNote,
        compoundTotal: birthDateNumbers.lifePath.compoundTotal,
        contextKey: 'lifePath',
      },
    },
    {
      id: 'destiny',
      label: 'Destiny / Expression Number',
      basisGroup: 'name',
      number: nameNumbers.destiny.number,
      baseRoot: nameNumbers.destiny.baseRoot,
      isMasterNumber: nameNumbers.destiny.isMasterNumber,
      compoundTotal: nameNumbers.destiny.compoundTotal,
      shortInterpretation: destinyMeta.short,
      planetaryOrAssociation: destinyMeta.association,
      detailPayload: {
        title: 'Destiny / Expression Number',
        subtitle: `All letters in "${report.normalizedName}" · ${destinyMeta.archetype}`,
        calculatedNumber: nameNumbers.destiny.number,
        baseRoot: nameNumbers.destiny.baseRoot,
        isMasterNumber: nameNumbers.destiny.isMasterNumber,
        calculationMethod: report.systemLabel,
        basisType: 'Name Calculation',
        steps: nameNumbers.destiny.steps,
        conventionNote: nameNumbers.destiny.conventionNote,
        compoundTotal: nameNumbers.destiny.compoundTotal,
        compoundInterpretation: nameNumbers.destinyCompoundInterpretation,
        yTreatmentNotes: nameNumbers.destiny.yTreatmentNotes,
        contextKey: 'destiny',
      },
    },
    {
      id: 'soul-urge',
      label: 'Soul Urge Number',
      basisGroup: 'name',
      number: nameNumbers.soulUrge.number,
      baseRoot: nameNumbers.soulUrge.baseRoot,
      isMasterNumber: nameNumbers.soulUrge.isMasterNumber,
      compoundTotal: nameNumbers.soulUrge.compoundTotal,
      shortInterpretation: soulUrgeMeta.short,
      planetaryOrAssociation: soulUrgeMeta.association,
      detailPayload: {
        title: 'Soul Urge Number',
        subtitle: `Vowels in "${report.normalizedName}" · ${soulUrgeMeta.archetype}`,
        calculatedNumber: nameNumbers.soulUrge.number,
        baseRoot: nameNumbers.soulUrge.baseRoot,
        isMasterNumber: nameNumbers.soulUrge.isMasterNumber,
        calculationMethod: report.systemLabel,
        basisType: 'Name Calculation',
        steps: nameNumbers.soulUrge.steps,
        conventionNote: nameNumbers.soulUrge.conventionNote,
        compoundTotal: nameNumbers.soulUrge.compoundTotal,
        compoundInterpretation:
          'compoundInterpretation' in nameNumbers.soulUrge
            ? nameNumbers.soulUrge.compoundInterpretation
            : null,
        yTreatmentNotes: nameNumbers.soulUrge.yTreatmentNotes,
        contextKey: 'soulUrge',
      },
    },
    {
      id: 'personality',
      label: 'Personality Number',
      basisGroup: 'name',
      number: nameNumbers.personality.number,
      baseRoot: nameNumbers.personality.baseRoot,
      isMasterNumber: nameNumbers.personality.isMasterNumber,
      compoundTotal: nameNumbers.personality.compoundTotal,
      shortInterpretation: personalityMeta.short,
      planetaryOrAssociation: personalityMeta.association,
      detailPayload: {
        title: 'Personality Number',
        subtitle: `Consonants in "${report.normalizedName}" · ${personalityMeta.archetype}`,
        calculatedNumber: nameNumbers.personality.number,
        baseRoot: nameNumbers.personality.baseRoot,
        isMasterNumber: nameNumbers.personality.isMasterNumber,
        calculationMethod: report.systemLabel,
        basisType: 'Name Calculation',
        steps: nameNumbers.personality.steps,
        conventionNote: nameNumbers.personality.conventionNote,
        compoundTotal: nameNumbers.personality.compoundTotal,
        compoundInterpretation:
          'compoundInterpretation' in nameNumbers.personality
            ? nameNumbers.personality.compoundInterpretation
            : null,
        yTreatmentNotes: nameNumbers.personality.yTreatmentNotes,
        contextKey: 'personality',
      },
    },
  ];

  const primaryMaster = masterNumbers[0] ?? null;

  return (
    <div className="space-y-6" aria-live="polite">
      {/* Results Summary Header + Instant System Switcher + Actions */}
      <div className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-[#E5BE67]/60">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#85420E]">
              PERSONAL NUMEROLOGY DASHBOARD · {report.systemLabel.toUpperCase()}
            </p>
            <h3 className="mt-1 text-xl sm:text-2xl font-bold text-[#6B2B12]">
              {report.fullName}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[#5C4433] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Date of Birth: {report.birthDate.displayDate}</span>
              <span aria-hidden="true">·</span>
              <span>Normalized Name: {report.normalizedName}</span>
              <span aria-hidden="true">·</span>
              <span>Sun Number: {birthDateNumbers.sunNumber.number}</span>
            </p>
          </div>

          {/* Instant Switch + Copy / Share / Export PDF */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div
              className="inline-flex items-center p-1 rounded-lg bg-[#FFF6DF] border border-[#E5BE67]"
              role="group"
              aria-label="Instant numerology system switch"
            >
              <button
                type="button"
                onClick={() => onSwitchSystem('pythagorean')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  report.system === 'pythagorean'
                    ? 'bg-[#6B2B12] text-[#FFFDF7]'
                    : 'text-[#6B2B12] hover:bg-[#FFC43D]/30'
                }`}
              >
                Pythagorean
              </button>
              <button
                type="button"
                onClick={() => onSwitchSystem('chaldean')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  report.system === 'chaldean'
                    ? 'bg-[#6B2B12] text-[#FFFDF7]'
                    : 'text-[#6B2B12] hover:bg-[#FFC43D]/30'
                }`}
              >
                Chaldean
              </button>
            </div>

            <button
              type="button"
              onClick={onCopyResult}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E5BE67] bg-white hover:bg-[#FFF6DF] text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy Result</span>
            </button>
            <button
              type="button"
              onClick={onShareResult}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E5BE67] bg-white hover:bg-[#FFF6DF] text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share Result</span>
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border border-[#6B2B12] bg-[#6B2B12] hover:bg-[#52200D] disabled:opacity-60 text-[#FFFDF7] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Exporting PDF…</span>
                </>
              ) : (
                <>
                  <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Convention transparency banner */}
        <p className="text-xs text-[#5C4433] leading-relaxed flex items-start gap-2">
          <Info className="w-4 h-4 text-[#85420E] mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-[#6B2B12]">Calculation Convention:</strong>{' '}
            {report.systemConventionSummary}
          </span>
        </p>

        {/* 6 Core Result Cards Grid (Mulank, Bhagyank, Destiny, Soul Urge, Personality, Master Number) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((card) => (
            <article
              key={card.id}
              className="rounded-xl bg-white border border-[#E5BE67]/85 p-4 sm:p-5 flex flex-col justify-between gap-3.5 hover:border-[#D98A12] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#85420E] flex items-center gap-1">
                      {card.basisGroup === 'birth' ? (
                        <Calendar className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <User className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>
                        {card.basisGroup === 'birth' ? 'Birth Date' : report.systemLabel}
                      </span>
                    </p>
                    <h4 className="mt-1 text-base font-bold text-[#6B2B12]">{card.label}</h4>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-[#FFF6DF] border border-[#E5BE67] text-[#6B2B12] flex items-center justify-center text-2xl font-bold tabular-nums shrink-0">
                    {card.number}
                  </div>
                </div>

                {typeof card.compoundTotal === 'number' && card.compoundTotal >= 10 && (
                  <p className="mt-2 text-xs font-semibold text-[#85420E] tabular-nums">
                    {card.isMasterNumber
                      ? `Master Number ${card.number} (Root ${card.baseRoot})`
                      : `Compound Total ${card.compoundTotal} → ${card.number}`}
                  </p>
                )}

                <p className="mt-2 text-xs text-[#3A281E] leading-relaxed">
                  {card.shortInterpretation}
                </p>
                <p className="mt-2 text-[11px] text-[#6B5748]">{card.planetaryOrAssociation}</p>
              </div>

              <div className="pt-3 border-t border-[#E5BE67]/45 print:hidden">
                <button
                  type="button"
                  onClick={() => onOpenDetail(card.detailPayload)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12] hover:text-[#85420E] transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View Detailed Meaning</span>
                </button>
              </div>
            </article>
          ))}

          {/* 6th Card: Master Number Status Card */}
          <article className="rounded-xl bg-[#FFF6DF]/70 border border-[#E5BE67] p-4 sm:p-5 flex flex-col justify-between gap-3.5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#85420E] flex items-center gap-1">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>Master Number Status</span>
                  </p>
                  <h4 className="mt-1 text-base font-bold text-[#6B2B12]">
                    {primaryMaster ? `Master Number ${primaryMaster.number}` : 'Master Number'}
                  </h4>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#6B2B12] text-[#FFC43D] flex items-center justify-center text-xl font-bold tabular-nums shrink-0">
                  {primaryMaster ? primaryMaster.number : '—'}
                </div>
              </div>

              {primaryMaster ? (
                <>
                  <p className="mt-2 text-xs font-semibold text-[#85420E]">
                    Detected in: {primaryMaster.sources.join(', ')}
                  </p>
                  <p className="mt-1.5 text-xs text-[#3A281E] leading-relaxed">
                    {MASTER_NUMBER_MAP[primaryMaster.number].symbolicMeaning}
                  </p>
                  {masterNumbers.length > 1 && (
                    <p className="mt-1.5 text-[11px] text-[#6B5748]">
                      Also detected:{' '}
                      {masterNumbers
                        .slice(1)
                        .map((m) => `${m.number} (${m.sources.join(', ')})`)
                        .join(' · ')}
                    </p>
                  )}
                </>
              ) : report.system === 'chaldean' ? (
                <p className="mt-2 text-xs text-[#4A3728] leading-relaxed">
                  Chaldean numerology interprets unreduced compound totals (e.g., Destiny compound{' '}
                  <strong className="tabular-nums">{nameNumbers.destiny.compoundTotal}</strong>)
                  with single-digit roots rather than forcing Western Master Number rules. Switch to{' '}
                  <strong>Pythagorean</strong> to evaluate Master Numbers 11, 22, and 33.
                </p>
              ) : (
                <p className="mt-2 text-xs text-[#4A3728] leading-relaxed">
                  No Master Number (11, 22, or 33) appeared in your Life Path, Destiny, Soul Urge,
                  or Personality calculations under the Pythagorean convention.
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-[#E5BE67]/50 print:hidden">
              {primaryMaster ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenDetail({
                      title: `Master Number ${primaryMaster.number}`,
                      subtitle: `Detected in ${primaryMaster.sources.join(', ')}`,
                      calculatedNumber: primaryMaster.number,
                      baseRoot: primaryMaster.baseRoot,
                      isMasterNumber: true,
                      calculationMethod: 'Pythagorean Master Number Preservation',
                      basisType: 'Archetype Reference',
                      conventionNote:
                        'Master Numbers 11, 22, and 33 are preserved under Pythagorean convention without reducing them to 2, 4, and 6.',
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12] hover:text-[#85420E] transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View Detailed Meaning</span>
                </button>
              ) : (
                <a
                  href="#master-numbers-section"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12] hover:text-[#85420E]"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Learn About 11, 22 &amp; 33</span>
                </a>
              )}
            </div>
          </article>
        </div>

        {/* Chaldean Compound Name Interpretation Highlight (Chaldean mode) */}
        {report.system === 'chaldean' && nameNumbers.destinyCompoundInterpretation && (
          <div className="rounded-xl bg-[#FFF6DF]/75 border border-[#E5BE67] p-4 sm:p-5 space-y-1.5">
            <p className="text-xs font-bold tracking-wide text-[#85420E]">
              CHALDEAN COMPOUND DESTINY INTERPRETATION · COMPOUND{' '}
              {nameNumbers.destinyCompoundInterpretation.compound} (ROOT{' '}
              {nameNumbers.destinyCompoundInterpretation.reducedRoot})
            </p>
            <h4 className="text-base font-bold text-[#6B2B12]">
              {nameNumbers.destinyCompoundInterpretation.title}
            </h4>
            <p className="text-xs sm:text-sm text-[#3A281E] leading-relaxed">
              {nameNumbers.destinyCompoundInterpretation.summary}
            </p>
          </div>
        )}

        {/* Karmic Debt Detection (only shown when 13, 14, 16, or 19 occurs naturally) */}
        {karmicDebtNumbers.length > 0 && (
          <div className="rounded-xl bg-white border border-[#E5BE67] p-4 space-y-2.5">
            <p className="text-xs font-bold tracking-wide text-[#85420E]">
              KARMIC DEBT COMPOUND NUMBERS DETECTED
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {karmicDebtNumbers.map((kd) => {
                const profile = KARMIC_DEBT_PROFILES.find((p) => p.compound === kd.compound);
                return (
                  <div
                    key={kd.compound}
                    className="rounded-lg bg-[#FFFDF7] border border-[#E5BE67]/60 p-3 text-xs space-y-1"
                  >
                    <p className="font-bold text-[#6B2B12]">
                      {profile?.title || `Compound ${kd.compound}/${kd.reducedTo}`}
                    </p>
                    <p className="text-[#85420E] font-medium">
                      Observed in: {kd.sources.join(', ')}
                    </p>
                    {profile && (
                      <p className="text-[#4A3728] leading-relaxed">{profile.theme}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Dedicated Transparent Calculation Steps (Mulank, Life Path & Name Letter Breakdown) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          {/* Birth Date Steps: Mulank + Bhagyank + Sun Number */}
          <div className="rounded-xl border border-[#E5BE67]/70 bg-white p-4 space-y-3">
            <h4 className="text-sm font-bold text-[#6B2B12]">
              Mulank &amp; Life Path Step-by-Step Breakdown
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="rounded-lg bg-[#FFFDF7] border border-[#E5BE67]/45 p-3">
                <p className="font-bold text-[#6B2B12]">
                  Mulank (Birth Number) = {birthDateNumbers.mulank.number}
                </p>
                <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-[#3A281E]">
                  {birthDateNumbers.mulank.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-[#FFFDF7] border border-[#E5BE67]/45 p-3">
                <p className="font-bold text-[#6B2B12]">
                  Bhagyank / Life Path Number = {birthDateNumbers.lifePath.number}
                </p>
                <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-[#3A281E]">
                  {birthDateNumbers.lifePath.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-[#FFFDF7] border border-[#E5BE67]/45 p-3">
                <p className="font-bold text-[#6B2B12]">
                  Sun Number (Day + Month) = {birthDateNumbers.sunNumber.number}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#3A281E]">
                  {birthDateNumbers.sunNumber.steps.join(' · ')}
                </p>
              </div>
            </div>
          </div>

          {/* Name Letter-by-Letter Mapping & Reduction Steps */}
          <div className="rounded-xl border border-[#E5BE67]/70 bg-white p-4 space-y-3">
            <h4 className="text-sm font-bold text-[#6B2B12]">
              {report.systemLabel} Name Breakdown ({report.normalizedName})
            </h4>

            {/* Visual Letter Chips */}
            <div className="flex flex-wrap gap-1.5">
              {report.rawNameAnalysis.allLetters.map((item, idx) => (
                <div
                  key={`${item.letter}-${idx}`}
                  className={`min-w-[34px] px-1.5 py-1 rounded-lg border text-center tabular-nums ${
                    item.isVowel
                      ? 'bg-[#FFF6DF] border-[#D98A12] text-[#6B2B12]'
                      : 'bg-[#FFFDF7] border-[#E5BE67]/70 text-[#3A281E]'
                  }`}
                  title={`${item.letter} = ${item.value} (${item.isVowel ? 'Vowel' : 'Consonant'})`}
                >
                  <span className="block text-xs font-bold leading-tight">{item.letter}</span>
                  <span className="block text-[10px] font-semibold text-[#85420E]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#6B5748]">
              Warm gold highlight = Vowels (Soul Urge) · Cream = Consonants (Personality) · All
              letters = Destiny Number.
            </p>

            <div className="space-y-2 text-xs">
              <div className="rounded-lg bg-[#FFFDF7] border border-[#E5BE67]/45 p-2.5 font-mono text-[11px] text-[#3A281E] space-y-0.5">
                <p className="font-sans font-bold text-[#6B2B12] text-xs mb-1">
                  Destiny = {nameNumbers.destiny.number} (Compound {nameNumbers.destiny.compoundTotal})
                </p>
                {nameNumbers.destiny.steps.map((s, idx) => (
                  <p key={idx}>{s}</p>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#FFFDF7] border border-[#E5BE67]/45 p-2.5 font-mono text-[11px] text-[#3A281E]">
                  <p className="font-sans font-bold text-[#6B2B12] text-xs mb-1">
                    Soul Urge = {nameNumbers.soulUrge.number} (Compound{' '}
                    {nameNumbers.soulUrge.compoundTotal})
                  </p>
                  <p>{nameNumbers.soulUrge.steps[nameNumbers.soulUrge.steps.length - 1]}</p>
                </div>
                <div className="rounded-lg bg-[#FFFDF7] border border-[#E5BE67]/45 p-2.5 font-mono text-[11px] text-[#3A281E]">
                  <p className="font-sans font-bold text-[#6B2B12] text-xs mb-1">
                    Personality = {nameNumbers.personality.number} (Compound{' '}
                    {nameNumbers.personality.compoundTotal})
                  </p>
                  <p>{nameNumbers.personality.steps[nameNumbers.personality.steps.length - 1]}</p>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#6B5748] leading-relaxed">
              {nameNumbers.yRuleExplanation}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
