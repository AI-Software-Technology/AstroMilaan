import React, { useEffect } from 'react';
import { BookOpen, FileDown, Info, Loader2, Sparkles, X } from 'lucide-react';
import {
  CORE_NUMBER_MAP,
  MASTER_NUMBER_MAP,
  NUMEROLOGY_DISCLAIMER,
} from '../../../data/numerology/numerologyData';
import { ChaldeanCompoundMeaning } from '../../../utils/numerology/chaldean';

export interface NumerologyDetailModalData {
  title: string;
  subtitle: string;
  calculatedNumber: number;
  baseRoot: number;
  isMasterNumber: boolean;
  calculationMethod: string;
  basisType: 'Birth Date Calculation' | 'Name Calculation' | 'Archetype Reference';
  steps?: string[];
  conventionNote?: string;
  compoundTotal?: number;
  compoundInterpretation?: ChaldeanCompoundMeaning | null;
  yTreatmentNotes?: string[];
  contextKey?: 'mulank' | 'lifePath' | 'sunNumber' | 'destiny' | 'soulUrge' | 'personality';
}

interface NumerologyDetailModalProps {
  data: NumerologyDetailModalData | null;
  onClose: () => void;
  onSelectRelatedNumber?: (num: number) => void;
  onExportPdf: (data: NumerologyDetailModalData) => void;
  isExportingPdf?: boolean;
}

export const NumerologyDetailModal: React.FC<NumerologyDetailModalProps> = ({
  data,
  onClose,
  onSelectRelatedNumber,
  onExportPdf,
  isExportingPdf = false,
}) => {
  useEffect(() => {
    if (!data) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [data, onClose]);

  if (!data) return null;

  const masterProfile =
    data.isMasterNumber && (data.calculatedNumber === 11 || data.calculatedNumber === 22 || data.calculatedNumber === 33)
      ? MASTER_NUMBER_MAP[data.calculatedNumber]
      : null;

  const coreProfile = CORE_NUMBER_MAP[data.baseRoot] || CORE_NUMBER_MAP[1];

  const strengths = masterProfile ? masterProfile.strengths : coreProfile.strengths;
  const challenges = masterProfile ? masterProfile.challenges : coreProfile.challenges;
  const careerTendencies = masterProfile
    ? masterProfile.careerTendencies
    : coreProfile.careerTendencies;
  const relationshipTendencies = masterProfile
    ? masterProfile.relationshipTendencies
    : coreProfile.relationshipTendencies;
  const personalGrowth = masterProfile
    ? masterProfile.personalGrowthThemes
    : coreProfile.personalDevelopment;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="numerology-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl my-auto rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#FFF6DF] border-b border-[#E5BE67]/75 px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-[#85420E]">
              {data.basisType} · {data.calculationMethod}
            </p>
            <h2
              id="numerology-detail-modal-title"
              className="mt-1 text-xl sm:text-2xl font-bold text-[#6B2B12] leading-snug"
            >
              {data.title} — Number {data.calculatedNumber}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#5C4433]">{data.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detailed numerology meaning"
            className="p-2 rounded-lg text-[#6B2B12] hover:bg-[#FFC43D]/30 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto text-sm text-[#3A281E]">
          {/* Number Hero Strip */}
          <div className="rounded-xl bg-[#FFF6DF]/80 border border-[#E5BE67] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#6B2B12] text-[#FFC43D] flex items-center justify-center text-3xl font-bold tabular-nums shrink-0 shadow-xs">
              {data.calculatedNumber}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-base font-bold text-[#6B2B12]">
                {masterProfile ? masterProfile.title : `${coreProfile.archetype}`}
              </p>
              <p className="text-xs text-[#5C4433]">
                {masterProfile
                  ? `Master Number ${masterProfile.number} (Base Single-Digit Root: ${masterProfile.baseRoot})`
                  : `Traditional Planetary Association: ${coreProfile.planetaryAssociation}`}
              </p>
              {typeof data.compoundTotal === 'number' && data.compoundTotal >= 10 && (
                <p className="text-xs font-semibold text-[#85420E] tabular-nums">
                  Compound Total: {data.compoundTotal} → Reduced Value: {data.calculatedNumber}
                </p>
              )}
            </div>
          </div>

          {/* Step-by-Step Calculation (when opened from calculator result) */}
          {data.steps && data.steps.length > 0 && (
            <div className="rounded-xl border border-[#E5BE67]/75 bg-white p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[#6B2B12] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#85420E]" aria-hidden="true" />
                <span>Step-by-Step Calculation</span>
              </h3>
              <ol className="space-y-1.5 text-xs text-[#3A281E] font-mono bg-[#FFFDF7] rounded-lg p-3 border border-[#E5BE67]/45">
                {data.steps.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">
                    <span className="text-[#85420E] font-semibold mr-2">{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {data.conventionNote && (
                <p className="text-xs text-[#5C4433] leading-relaxed">{data.conventionNote}</p>
              )}
              {data.yTreatmentNotes && data.yTreatmentNotes.length > 0 && (
                <div className="text-xs text-[#6B5748] pt-1 border-t border-[#E5BE67]/40 space-y-1">
                  {data.yTreatmentNotes.map((note, idx) => (
                    <p key={idx}>• {note}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Chaldean Compound Meaning (when applicable) */}
          {data.compoundInterpretation && (
            <div className="rounded-xl border border-[#E5BE67] bg-[#FFF6DF]/55 p-4 space-y-1">
              <p className="text-xs font-bold text-[#85420E]">
                Chaldean Compound Number {data.compoundInterpretation.compound} ·{' '}
                {data.compoundInterpretation.title}
              </p>
              <p className="text-xs sm:text-sm text-[#3A281E] leading-relaxed">
                {data.compoundInterpretation.summary}
              </p>
            </div>
          )}

          {/* Symbolic Meaning */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#6B2B12] flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#85420E]" aria-hidden="true" />
              <span>Traditional Meaning &amp; Core Themes</span>
            </h3>
            <p className="text-sm text-[#4A3728] leading-relaxed">
              {masterProfile ? masterProfile.symbolicMeaning : coreProfile.traditionalMeaning}
            </p>
            {masterProfile && (
              <p className="text-xs text-[#5C4433] leading-relaxed">
                <strong>Personality Characteristics:</strong> {masterProfile.personalityCharacteristics}
              </p>
            )}
          </div>

          {/* Strengths & Challenges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E5BE67]/65 bg-white p-4">
              <h4 className="text-xs font-bold tracking-wide text-[#6B2B12] uppercase">
                Key Strengths
              </h4>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#3A281E]">
                {strengths.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <span className="text-[#85420E] font-bold">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[#E5BE67]/65 bg-white p-4">
              <h4 className="text-xs font-bold tracking-wide text-[#6B2B12] uppercase">
                Growth Challenges
              </h4>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#3A281E]">
                {challenges.map((c) => (
                  <li key={c} className="flex items-start gap-2">
                    <span className="text-[#85420E] font-bold">•</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Career, Relationships & Personal Growth */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
            <div className="rounded-xl border border-[#E5BE67]/55 bg-white p-3.5 space-y-1">
              <h4 className="font-bold text-[#6B2B12]">Career Tendencies</h4>
              <p className="text-[#4A3728] leading-relaxed">{careerTendencies}</p>
            </div>
            <div className="rounded-xl border border-[#E5BE67]/55 bg-white p-3.5 space-y-1">
              <h4 className="font-bold text-[#6B2B12]">Relationship Tendencies</h4>
              <p className="text-[#4A3728] leading-relaxed">{relationshipTendencies}</p>
            </div>
            <div className="rounded-xl border border-[#E5BE67]/55 bg-white p-3.5 space-y-1">
              <h4 className="font-bold text-[#6B2B12]">Personal Growth</h4>
              <p className="text-[#4A3728] leading-relaxed">{personalGrowth}</p>
            </div>
          </div>

          {/* Related Numbers */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#6B2B12]">Related Numbers:</span>
            {coreProfile.relatedNumbers.map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => onSelectRelatedNumber?.(rel)}
                className="px-2.5 py-1 rounded-lg border border-[#E5BE67] bg-[#FFF6DF] hover:bg-[#FFC43D]/40 text-[#6B2B12] font-semibold tabular-nums transition-colors cursor-pointer"
              >
                Number {rel}
              </button>
            ))}
          </div>

          {/* Educational Disclaimer */}
          <div className="rounded-xl bg-[#FFF6DF]/60 border border-[#E5BE67]/75 p-3.5 text-xs text-[#5C4433] flex items-start gap-2.5 leading-relaxed">
            <Info className="w-4 h-4 text-[#85420E] mt-0.5 shrink-0" aria-hidden="true" />
            <p>{NUMEROLOGY_DISCLAIMER}</p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-[#E5BE67]/60 bg-[#FFF6DF]/70 px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
          <button
            type="button"
            onClick={() => onExportPdf(data)}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border border-[#6B2B12] bg-[#6B2B12] hover:bg-[#52200D] disabled:opacity-60 text-[#FFFDF7] transition-colors cursor-pointer"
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
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-[#6B2B12] hover:bg-[#52200D] text-[#FFFDF7] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
