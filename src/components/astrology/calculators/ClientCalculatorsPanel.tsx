import React, { useCallback, useMemo, useState } from 'react';
import {
  Calendar,
  Car,
  CheckCircle2,
  Flame,
  Heart,
  Moon,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import {
  AgeCalculatorResult,
  FLAMES_CATALOG,
  FlamesCalculatorResult,
  FriendshipCalculatorResult,
  GenderChoice,
  LoShuGridResult,
  LoveCalculatorResult,
  MobileNumerologyResult,
  MoonPhaseResult,
  MulankCalculatorResult,
  NameCompatibilityResult,
  SunSignCalculatorResult,
  VehicleNumerologyResult,
  DestinyNumberResult,
  calculateExactAge,
  calculateFlames,
  calculateFriendship,
  calculateLoShuGrid,
  calculateLoveCompatibility,
  calculateMobileNumerology,
  calculateMoonPhase,
  calculateMulankReport,
  calculateNameCompatibility,
  calculateSunSign,
  calculateVehicleNumerology,
  calculateDestinyNumberReport,
} from '../../../utils/calculators/clientCalculators';
import {
  NumerologyProfileReport,
  NumerologySystemId,
  calculateNumerologyProfile,
  validateNumerologyInputs,
} from '../../../utils/numerology/numerologyEngine';
import { CORE_NUMBER_MAP, MASTER_NUMBER_MAP } from '../../../data/numerology/numerologyData';
import { NumerologyCalculator } from '../numerology/NumerologyCalculator';
import { NumerologyResult } from '../numerology/NumerologyResult';
import {
  NumerologyDetailModal,
  NumerologyDetailModalData,
} from '../numerology/NumerologyDetailModal';
import { useApp } from '../../../context/AppContext';
import { useBirthProfiles } from '../../../context/BirthProfilesContext';
import { BirthProfileQuickBar } from './BirthProfileQuickBar';

export interface ClientPanelRenderOutput {
  formSlot: React.ReactNode;
  resultSlot?: React.ReactNode;
}

// ---------------------------------------------------------------------------
// ASTRONOMICAL MOON DISC SVG (Renders exact phaseAngleDeg 0..360)
// ---------------------------------------------------------------------------

const MoonDiscSvg: React.FC<{ phaseAngleDeg: number; phaseName: string }> = ({
  phaseAngleDeg,
  phaseName,
}) => {
  const rad = (phaseAngleDeg * Math.PI) / 180;
  // Horizontal terminator ellipse rx = R * |cos(phase)|
  const R = 64;
  const cx = 80;
  const cy = 80;
  const cosVal = Math.cos(rad);
  const rx = Math.abs(R * cosVal);
  const isWaxing = phaseAngleDeg < 180;
  // Build SVG path for lit half + terminator ellipse
  // Outer semicircle: right side lit when waxing (0..180), left side lit when waning (180..360)
  const outerSweep = isWaxing ? 1 : 0;
  // Terminator sweep flips at First/Last Quarter (90 & 270 deg)
  const innerSweep = isWaxing ? (cosVal > 0 ? 0 : 1) : cosVal > 0 ? 1 : 0;
  const litPath = `M ${cx} ${cy - R} A ${R} ${R} 0 0 ${outerSweep} ${cx} ${cy + R} A ${rx.toFixed(2)} ${R} 0 0 ${innerSweep} ${cx} ${cy - R} Z`;

  return (
    <svg
      viewBox="0 0 160 160"
      className="w-36 h-36 mx-auto select-none"
      role="img"
      aria-label={`Astronomical illustration of ${phaseName}`}
    >
      <defs>
        <radialGradient id="moonLitGrad" cx="42%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#FFFDF5" />
          <stop offset="70%" stopColor="#F6E2B3" />
          <stop offset="100%" stopColor="#D6A954" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={R + 7} fill="#4C1709" opacity="0.14" />
      <circle cx={cx} cy={cy} r={R} fill="#2A120C" stroke="#D99A26" strokeWidth="2" />
      {phaseAngleDeg > 2 && phaseAngleDeg < 358 && <path d={litPath} fill="url(#moonLitGrad)" />}
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="#F5C563" strokeWidth="1.5" opacity="0.6" />
    </svg>
  );
};

function scrollToResults() {
  if (typeof document === 'undefined') return;
  setTimeout(() => {
    const el = document.getElementById('calculator-result-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
}

const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] font-bold text-sm shadow-sm transition-colors cursor-pointer whitespace-nowrap';

const resetBtnClass =
  'inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFF0C2] border border-[#DFB658] text-[#6B2B12] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap';

const inputClass =
  'w-full h-11 px-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] placeholder:text-[#A39282] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]';

const ScoreBar: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs font-semibold text-[#6B2B12]">
      <span>{label}</span>
      <span className="tabular-nums font-mono">{value}%</span>
    </div>
    <div className="h-2.5 w-full rounded-full bg-[#F3E5C2] overflow-hidden">
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#FFC43D] to-[#9A5B13] transition-all duration-300"
        style={{ width: `${value}%` }}
      />
    </div>
  </div>
);

export function useClientCalculatorPanel(slug: string): ClientPanelRenderOutput | null {
  const { showToast } = useApp();
  const { activeProfile } = useBirthProfiles();
  const lastAppliedProfileRef = React.useRef<string | null>(null);

  // Shared transient states per calculator
  const [error, setError] = useState<string | null>(null);

  // 1. Love Calculator
  const [loveNameA, setLoveNameA] = useState('');
  const [loveGenderA, setLoveGenderA] = useState<GenderChoice>('female');
  const [loveNameB, setLoveNameB] = useState('');
  const [loveGenderB, setLoveGenderB] = useState<GenderChoice>('male');
  const [loveResult, setLoveResult] = useState<LoveCalculatorResult | null>(null);

  // 3. Numerology Calculator (embedded full engine + Export PDF)
  const [numName, setNumName] = useState('');
  const [numDob, setNumDob] = useState('');
  const [numSystem, setNumSystem] = useState<NumerologySystemId>('pythagorean');
  const [numErrors, setNumErrors] = useState<{ fullName?: string; dateOfBirth?: string }>({});
  const [numSubmitted, setNumSubmitted] = useState<{ fullName: string; dateOfBirth: string } | null>(null);
  const [numModalData, setNumModalData] = useState<NumerologyDetailModalData | null>(null);
  const [numExportingPdf, setNumExportingPdf] = useState(false);

  // 4. Sun Sign
  const [sunDob, setSunDob] = useState('1996-05-14');
  const [sunSystem, setSunSystem] = useState<'tropical' | 'sidereal'>('tropical');
  const [sunResult, setSunResult] = useState<SunSignCalculatorResult | null>(null);

  // 11. Moon Phase
  const [moonDate, setMoonDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [moonTime, setMoonTime] = useState('12:00');
  const [moonResult, setMoonResult] = useState<MoonPhaseResult | null>(null);

  // 13. FLAMES
  const [flamesA, setFlamesA] = useState('');
  const [flamesB, setFlamesB] = useState('');
  const [flamesResult, setFlamesResult] = useState<FlamesCalculatorResult | null>(null);

  // 14. Lucky Vehicle Number
  const [vehReg, setVehReg] = useState('');
  const [vehMaster, setVehMaster] = useState(true);
  const [vehDob, setVehDob] = useState('');
  const [vehResult, setVehResult] = useState<VehicleNumerologyResult | null>(null);

  // 15. Friendship
  const [frNameA, setFrNameA] = useState('');
  const [frNameB, setFrNameB] = useState('');
  const [frDobA, setFrDobA] = useState('');
  const [frDobB, setFrDobB] = useState('');
  const [frResult, setFrResult] = useState<FriendshipCalculatorResult | null>(null);

  // 18. Lo Shu Grid
  const [loShuDob, setLoShuDob] = useState('1994-11-23');
  const [loShuIncludeDC, setLoShuIncludeDC] = useState(false);
  const [loShuResult, setLoShuResult] = useState<LoShuGridResult | null>(null);

  // 20. Name Compatibility
  const [ncNameA, setNcNameA] = useState('');
  const [ncNameB, setNcNameB] = useState('');
  const [ncSystem, setNcSystem] = useState<NumerologySystemId>('pythagorean');
  const [ncResult, setNcResult] = useState<NameCompatibilityResult | null>(null);

  // 21. Mulank
  const [mulankDob, setMulankDob] = useState('1995-07-24');
  const [mulankResult, setMulankResult] = useState<MulankCalculatorResult | null>(null);

  // 22. Destiny Number
  const [destinyDob, setDestinyDob] = useState('1998-12-15');
  const [destinyMaster, setDestinyMaster] = useState(true);
  const [destinyResult, setDestinyResult] = useState<DestinyNumberResult | null>(null);

  // 23. Age Calculator
  const [ageDob, setAgeDob] = useState('1996-02-29');
  const [ageAsOf, setAgeAsOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [ageResult, setAgeResult] = useState<AgeCalculatorResult | null>(null);

  // 24. Mobile Number Numerology (volatile memory only, never persisted)
  const [mobileInput, setMobileInput] = useState('');
  const [mobileMaster, setMobileMaster] = useState(true);
  const [mobileResult, setMobileResult] = useState<MobileNumerologyResult | null>(null);

  // Reset transient error & stale results when switching calculator routes
  React.useEffect(() => {
    setError(null);
    setLoveResult(null);
    setSunResult(null);
    setMoonResult(null);
    setFlamesResult(null);
    setVehResult(null);
    setFrResult(null);
    setLoShuResult(null);
    setNcResult(null);
    setMulankResult(null);
    setDestinyResult(null);
    setAgeResult(null);
    setMobileInput('');
    setMobileResult(null);
  }, [slug]);

  // Auto-fill single-person DOB/name calculators from the active saved birth profile
  React.useEffect(() => {
    if (!activeProfile) return;
    const token = `${activeProfile.id}:${activeProfile.updatedAt}`;
    if (lastAppliedProfileRef.current === token) return;
    lastAppliedProfileRef.current = token;

    setNumName(activeProfile.fullName);
    setNumDob(activeProfile.dob);
    setSunDob(activeProfile.dob);
    setLoShuDob(activeProfile.dob);
    setMulankDob(activeProfile.dob);
    setDestinyDob(activeProfile.dob);
    setAgeDob(activeProfile.dob);
  }, [activeProfile]);

  const numerologyReport: NumerologyProfileReport | null = useMemo(() => {
    if (slug !== 'numerology-calculator' || !numSubmitted) return null;
    try {
      return calculateNumerologyProfile({
        fullName: numSubmitted.fullName,
        dateOfBirth: numSubmitted.dateOfBirth,
        system: numSystem,
      });
    } catch {
      return null;
    }
  }, [slug, numSubmitted, numSystem]);

  const handleExportNumerologyPdf = useCallback(async () => {
    if (!numerologyReport || !numSubmitted) return;
    setNumExportingPdf(true);
    try {
      const resp = await fetch('/api/numerology/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'profile',
          fullName: numSubmitted.fullName,
          dateOfBirth: numSubmitted.dateOfBirth,
          system: numSystem,
        }),
      });
      if (!resp.ok) {
        showToast('Could not generate Numerology PDF right now.', 'error');
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AstroMilaan_Numerology_${numerologyReport.birthDate.isoDate}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Numerology PDF report downloaded!', 'success');
    } catch {
      showToast('Failed to export PDF report.', 'error');
    } finally {
      setNumExportingPdf(false);
    }
  }, [numerologyReport, numSubmitted, numSystem, showToast]);

  // 1. LOVE CALCULATOR
  if (slug === 'love-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              const res = calculateLoveCompatibility(loveNameA, loveGenderA, loveNameB, loveGenderB);
              setLoveResult(res);
              scrollToResults();
            } catch (err) {
              setLoveResult(null);
              setError(err instanceof Error ? err.message : 'Please check both names.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="pair"
            firstLabel="Your Details"
            secondLabel="Partner"
            helperHint="Fills names & gender in one click"
            onSelectFirst={(p) => {
              setLoveNameA(p.fullName);
              setLoveGenderA(p.gender);
              setLoveResult(null);
              setError(null);
            }}
            onSelectSecond={(p) => {
              setLoveNameB(p.fullName);
              setLoveGenderB(p.gender);
              setLoveResult(null);
              setError(null);
            }}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-3 p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
              <h3 className="text-sm font-bold text-[#6B2B12]">Your Details</h3>
              <div className="space-y-1.5">
                <label htmlFor="love-your-name" className="block text-xs font-semibold text-[#5A2D18]">
                  Your Name <span className="text-red-700">*</span>
                </label>
                <input
                  id="love-your-name"
                  type="text"
                  value={loveNameA}
                  onChange={e => {
                    setLoveNameA(e.target.value);
                    setLoveResult(null);
                    setError(null);
                  }}
                  placeholder="e.g., Ananya Sharma"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#5A2D18]">Your Gender</span>
                <div className="flex gap-2">
                  {(['female', 'male', 'other'] as GenderChoice[]).map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setLoveGenderA(g);
                        setLoveResult(null);
                      }}
                      className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                        loveGenderA === g
                          ? 'bg-[#6B2B12] text-[#FFFDF7] border-[#6B2B12]'
                          : 'bg-white text-[#6B2B12] border-[#E2C88D] hover:bg-[#FFF6DF]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
              <h3 className="text-sm font-bold text-[#6B2B12]">Partner’s Details</h3>
              <div className="space-y-1.5">
                <label htmlFor="love-partner-name" className="block text-xs font-semibold text-[#5A2D18]">
                  Partner’s Name <span className="text-red-700">*</span>
                </label>
                <input
                  id="love-partner-name"
                  type="text"
                  value={loveNameB}
                  onChange={e => {
                    setLoveNameB(e.target.value);
                    setLoveResult(null);
                    setError(null);
                  }}
                  placeholder="e.g., Rohan Verma"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#5A2D18]">Partner’s Gender</span>
                <div className="flex gap-2">
                  {(['male', 'female', 'other'] as GenderChoice[]).map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setLoveGenderB(g);
                        setLoveResult(null);
                      }}
                      className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                        loveGenderB === g
                          ? 'bg-[#6B2B12] text-[#FFFDF7] border-[#6B2B12]'
                          : 'bg-white text-[#6B2B12] border-[#E2C88D] hover:bg-[#FFF6DF]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Heart className="w-4 h-4 text-[#FFC43D]" /> Calculate Love Compatibility
            </button>
            <button
              type="button"
              onClick={() => {
                setLoveNameA('');
                setLoveNameB('');
                setLoveResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: loveResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-2">
              <Heart className="w-8 h-8 text-[#9A5B13] mx-auto" />
              <div className="text-5xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {loveResult.percentage}%
              </div>
              <div className="text-sm font-bold text-[#85420E]">{loveResult.tier}</div>
              <div className="text-xs text-[#6B5748]">
                {loveResult.yourName} &amp; {loveResult.partnerName}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Romantic Harmony Breakdown
              </h3>
              <p className="text-sm text-[#523A2B] leading-relaxed">{loveResult.summary}</p>
              <div className="space-y-3 pt-1">
                <ScoreBar label="Emotional Resonance" value={loveResult.emotionalResonance} />
                <ScoreBar label="Communication Flow" value={loveResult.communicationScore} />
                <ScoreBar label="Trust & Dependability" value={loveResult.trustScore} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] p-5 space-y-2">
              <h4 className="text-sm font-bold text-[#6B2B12]">Relationship Strengths</h4>
              <ul className="space-y-1.5 text-sm text-[#523A2B]">
                {loveResult.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] p-5 space-y-2">
              <h4 className="text-sm font-bold text-[#6B2B12]">Mindful Growth Areas</h4>
              <ul className="space-y-1.5 text-sm text-[#523A2B]">
                {loveResult.growthAreas.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-xs text-[#6B5748] border-t border-[#F3E5C2] pt-4">
            {loveResult.methodologyNote}
          </p>
        </div>
      ) : undefined,
    };
  }

  // 3. NUMEROLOGY CALCULATOR (Reuses ASTRO MILAAN's full Numerology engine + Export PDF)
  if (slug === 'numerology-calculator') {
    return {
      formSlot: (
        <div className="space-y-4">
          <BirthProfileQuickBar
            mode="single"
            helperHint="One-click fills full name & date of birth"
            onSelectProfile={(p) => {
              setNumName(p.fullName);
              setNumDob(p.dob);
              setNumErrors({});
            }}
            currentDraft={
              numName.trim() && numDob
                ? { fullName: numName.trim(), dob: numDob }
                : null
            }
          />
          <NumerologyCalculator
            fullName={numName}
            dateOfBirth={numDob}
            system={numSystem}
            onChangeFullName={v => {
              setNumName(v);
              setNumErrors(prev => ({ ...prev, fullName: undefined }));
            }}
            onChangeDateOfBirth={v => {
              setNumDob(v);
              setNumErrors(prev => ({ ...prev, dateOfBirth: undefined }));
            }}
            onChangeSystem={setNumSystem}
            onSubmitCalculate={() => {
              const check = validateNumerologyInputs(numName, numDob);
              if (!check.valid) {
                setNumErrors(check.errors);
                return;
              }
              setNumErrors({});
              setNumSubmitted({ fullName: numName.trim(), dateOfBirth: numDob.trim() });
              scrollToResults();
            }}
            onLoadWorkedExample={() => {
              setNumName('Aarav Sharma');
              setNumDob('1998-12-15');
              setNumErrors({});
              setNumSubmitted({ fullName: 'Aarav Sharma', dateOfBirth: '1998-12-15' });
              scrollToResults();
            }}
            validationErrors={numErrors}
          />
        </div>
      ),
      resultSlot: numerologyReport ? (
        <>
          <NumerologyResult
            report={numerologyReport}
            onSwitchSystem={setNumSystem}
            onOpenDetail={setNumModalData}
            onCopyResult={async () => {
              try {
                await navigator.clipboard.writeText(
                  `${numerologyReport.fullName} · Mulank ${numerologyReport.birthDateNumbers.mulank.number} · Life Path ${numerologyReport.birthDateNumbers.lifePath.number} · Destiny ${numerologyReport.nameNumbers.destiny.number}`
                );
                showToast('Numerology summary copied to clipboard.', 'success');
              } catch {
                showToast('Copy unavailable — use Export PDF instead.', 'info');
              }
            }}
            onShareResult={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                showToast('Calculator link copied to clipboard.', 'success');
              } catch {
                showToast('Share unavailable in this browser.', 'info');
              }
            }}
            onExportPdf={handleExportNumerologyPdf}
            isExportingPdf={numExportingPdf}
          />
          <NumerologyDetailModal
            data={numModalData}
            onClose={() => setNumModalData(null)}
            onExportPdf={handleExportNumerologyPdf}
            isExportingPdf={numExportingPdf}
            onSelectRelatedNumber={n => {
              if (n === 11 || n === 22 || n === 33) {
                const mp = MASTER_NUMBER_MAP[n];
                setNumModalData({
                  title: `Master Number ${mp.number} — ${mp.title}`,
                  subtitle: `Base Root ${mp.baseRoot}`,
                  calculatedNumber: mp.number,
                  baseRoot: mp.baseRoot,
                  isMasterNumber: true,
                  calculationMethod: `Master Number ${mp.number}`,
                  basisType: 'Archetype Reference',
                });
                return;
              }
              const prof = CORE_NUMBER_MAP[n];
              if (prof) {
                setNumModalData({
                  title: `Numerology Number ${prof.number} — ${prof.archetype}`,
                  subtitle: prof.planetaryAssociation,
                  calculatedNumber: prof.number,
                  baseRoot: prof.number,
                  isMasterNumber: false,
                  calculationMethod: `Core Number ${prof.number}`,
                  basisType: 'Archetype Reference',
                });
              }
            }}
          />
        </>
      ) : undefined,
    };
  }

  // 4. SUN SIGN CALCULATOR
  if (slug === 'sun-sign-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setSunResult(calculateSunSign(sunDob, sunSystem));
              scrollToResults();
            } catch (err) {
              setSunResult(null);
              setError(err instanceof Error ? err.message : 'Please select a valid Date of Birth.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="single"
            helperHint="One-click fills date of birth"
            onSelectProfile={(p) => {
              setSunDob(p.dob);
              setSunResult(null);
              setError(null);
            }}
            currentDraft={sunDob ? { dob: sunDob } : null}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sun-dob" className="block text-xs font-semibold text-[#5A2D18]">
                Date of Birth <span className="text-red-700">*</span>
              </label>
              <input
                id="sun-dob"
                type="date"
                value={sunDob}
                onChange={e => {
                  setSunDob(e.target.value);
                  setSunResult(null);
                  setError(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#5A2D18]">Zodiac Convention</span>
              <div className="flex gap-2 h-11 p-1 rounded-xl bg-[#FFF6DF] border border-[#E5BE67]">
                {(['tropical', 'sidereal'] as const).map(sys => (
                  <button
                    key={sys}
                    type="button"
                    onClick={() => {
                      setSunSystem(sys);
                      if (sunResult) setSunResult(calculateSunSign(sunDob, sys));
                    }}
                    className={`flex-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      sunSystem === sys
                        ? 'bg-[#6B2B12] text-[#FFFDF7]'
                        : 'text-[#6B2B12] hover:bg-[#FFFDF7]'
                    }`}
                  >
                    {sys === 'tropical' ? 'Western Tropical' : 'Vedic Sidereal (Lahiri)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Sun className="w-4 h-4 text-[#FFC43D]" /> Calculate Sun Sign
            </button>
            <button
              type="button"
              onClick={() => {
                setSunDob('');
                setSunResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: sunResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
              <div className="text-5xl text-[#9A5B13]" aria-hidden="true">
                {sunResult.primarySign.symbol}
              </div>
              <div className="text-2xl font-extrabold text-[#6B2B12]">
                {sunResult.primarySign.name}
              </div>
              <div className="text-xs text-[#9A5B13] font-bold">
                {sunResult.primarySign.sanskrit} ·{' '}
                {sunResult.system === 'tropical' ? 'Western Tropical' : 'Vedic Sidereal'}
              </div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748] pt-1">
                Sun at {sunResult.system === 'tropical' ? sunResult.tropicalDegree : sunResult.siderealDegree}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Solar Zodiac Profile
              </h3>
              <p className="text-sm text-[#523A2B] leading-relaxed">{sunResult.primarySign.overview}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Element</div>
                  <div className="font-bold text-[#6B2B12]">{sunResult.primarySign.element}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Modality</div>
                  <div className="font-bold text-[#6B2B12]">{sunResult.primarySign.modality}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Ruling Planet</div>
                  <div className="font-bold text-[#6B2B12]">{sunResult.primarySign.rulingPlanet}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">
                    {sunResult.system === 'tropical' ? 'Vedic Surya Rashi' : 'Tropical Sun Sign'}
                  </div>
                  <div className="font-bold text-[#6B2B12]">{sunResult.secondarySign.name}</div>
                </div>
              </div>
              <div className="text-xs text-[#6B5748]">
                Key traits: {sunResult.primarySign.traits.join(' · ')}
              </div>
              {sunResult.cuspNotice && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                  {sunResult.cuspNotice}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 11. MOON PHASE CALCULATOR
  if (slug === 'moon-phase-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setMoonResult(calculateMoonPhase(moonDate, moonTime));
              scrollToResults();
            } catch (err) {
              setMoonResult(null);
              setError(err instanceof Error ? err.message : 'Please select a valid date.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="single"
            helperHint="Optional: use a saved birth date & time"
            onSelectProfile={(p) => {
              setMoonDate(p.dob);
              setMoonTime(p.timeUnknown ? '12:00' : p.tob || '12:00');
              setMoonResult(null);
              setError(null);
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="moon-date" className="block text-xs font-semibold text-[#5A2D18]">
                Select Date (Today or Birth Date) <span className="text-red-700">*</span>
              </label>
              <input
                id="moon-date"
                type="date"
                value={moonDate}
                onChange={e => {
                  setMoonDate(e.target.value);
                  setMoonResult(null);
                  setError(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="moon-time" className="block text-xs font-semibold text-[#5A2D18]">
                Time (UTC · Optional)
              </label>
              <input
                id="moon-time"
                type="time"
                value={moonTime}
                onChange={e => {
                  setMoonTime(e.target.value);
                  setMoonResult(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Moon className="w-4 h-4 text-[#FFC43D]" /> Calculate Moon Phase
            </button>
            <button
              type="button"
              onClick={() => {
                setMoonDate(new Date().toISOString().slice(0, 10));
                setMoonTime('12:00');
                setMoonResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: moonResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-3">
              <MoonDiscSvg phaseAngleDeg={moonResult.phaseAngleDeg} phaseName={moonResult.phaseName} />
              <div className="text-xl font-extrabold text-[#6B2B12]">{moonResult.phaseName}</div>
              <div className="text-xs font-mono tabular-nums text-[#6B5748]">
                {moonResult.illuminationPct}% Illuminated · {moonResult.isWaxing ? 'Waxing' : 'Waning'}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Lunar Ephemeris Snapshot ({moonResult.date})
              </h3>
              <p className="text-sm text-[#523A2B] leading-relaxed">{moonResult.interpretation}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Moon Age</div>
                  <div className="font-bold font-mono tabular-nums text-[#6B2B12]">
                    {moonResult.moonAgeDays} / {moonResult.synodicCycleDays} d
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Vedic Tithi</div>
                  <div className="font-bold text-[#6B2B12]">{moonResult.tithiName}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Paksha</div>
                  <div className="font-bold text-[#6B2B12]">{moonResult.paksha}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Sidereal Moon Sign</div>
                  <div className="font-bold text-[#6B2B12]">{moonResult.moonSignSidereal}</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Next Full Moon</div>
                  <div className="font-bold text-xs font-mono tabular-nums text-[#6B2B12]">
                    {moonResult.nextFullMoonDisplay}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-[11px] text-[#6B5748]">Next New Moon</div>
                  <div className="font-bold text-xs font-mono tabular-nums text-[#6B2B12]">
                    {moonResult.nextNewMoonDisplay}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 13. FLAMES CALCULATOR
  if (slug === 'flames-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setFlamesResult(calculateFlames(flamesA, flamesB));
              scrollToResults();
            } catch (err) {
              setFlamesResult(null);
              setError(err instanceof Error ? err.message : 'Please enter two valid names.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="pair"
            firstLabel="Your Name"
            secondLabel="Partner"
            helperHint="Fills both names in one click"
            onSelectFirst={(p) => {
              setFlamesA(p.fullName);
              setFlamesResult(null);
              setError(null);
            }}
            onSelectSecond={(p) => {
              setFlamesB(p.fullName);
              setFlamesResult(null);
              setError(null);
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="flames-a" className="block text-xs font-semibold text-[#5A2D18]">
                Your Name <span className="text-red-700">*</span>
              </label>
              <input
                id="flames-a"
                type="text"
                value={flamesA}
                onChange={e => {
                  setFlamesA(e.target.value);
                  setFlamesResult(null);
                  setError(null);
                }}
                placeholder="e.g., Priya"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="flames-b" className="block text-xs font-semibold text-[#5A2D18]">
                Partner’s / Friend’s Name <span className="text-red-700">*</span>
              </label>
              <input
                id="flames-b"
                type="text"
                value={flamesB}
                onChange={e => {
                  setFlamesB(e.target.value);
                  setFlamesResult(null);
                  setError(null);
                }}
                placeholder="e.g., Arjun"
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Flame className="w-4 h-4 text-[#FFC43D]" /> Run FLAMES
            </button>
            <button
              type="button"
              onClick={() => {
                setFlamesA('');
                setFlamesB('');
                setFlamesResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: flamesResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          {/* 6-Letter FLAMES Board */}
          <div className="grid grid-cols-6 gap-2 sm:gap-3">
            {(['F', 'L', 'A', 'M', 'E', 'S'] as const).map(code => {
              const isWinner = flamesResult.outcome.code === code;
              const info = FLAMES_CATALOG[code];
              return (
                <div
                  key={code}
                  className={`rounded-xl p-3 text-center border transition-all duration-300 ${
                    isWinner
                      ? 'bg-[#6B2B12] text-[#FFC43D] border-[#6B2B12] scale-105 shadow-md'
                      : 'bg-[#FFF6DF]/70 text-[#8C735B] border-[#EED7A1] opacity-65'
                  }`}
                >
                  <div className="text-2xl sm:text-3xl font-extrabold">{code}</div>
                  <div className="text-[11px] font-semibold mt-0.5 truncate">{info.label}</div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] p-5 space-y-2">
            <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
              Result: {flamesResult.outcome.label} ({flamesResult.outcome.code}) — {flamesResult.outcome.tagline}
            </h3>
            <p className="text-sm text-[#523A2B] leading-relaxed">{flamesResult.outcome.description}</p>
            {flamesResult.identicalLettersNote && (
              <p className="text-xs text-[#9A5B13] pt-1">{flamesResult.identicalLettersNote}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl border border-[#EED7A1] bg-[#FFFDF7] space-y-1.5">
              <div className="font-bold text-[#6B2B12]">Step 1 · Common Letter Cancellation</div>
              <p className="text-xs text-[#6B5748]">
                Cancelled pairs ({flamesResult.cancelledLetters.length}):{' '}
                <span className="font-mono font-semibold text-[#3A281E]">
                  {flamesResult.cancelledLetters.length > 0 ? flamesResult.cancelledLetters.join(', ') : 'None'}
                </span>
              </p>
              <p className="text-xs text-[#6B5748]">
                Remaining unmatched letters ({flamesResult.remainingCount}):{' '}
                <span className="font-mono font-semibold text-[#6B2B12]">
                  {flamesResult.remainingLetters.length > 0 ? flamesResult.remainingLetters.join(', ') : '0'}
                </span>
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#EED7A1] bg-[#FFFDF7] space-y-1.5">
              <div className="font-bold text-[#6B2B12]">Step 2 · Circular Elimination Trace</div>
              <div className="space-y-1 text-xs font-mono tabular-nums text-[#6B5748]">
                {flamesResult.eliminationSteps.length > 0 ? (
                  flamesResult.eliminationSteps.map(st => (
                    <div key={st.step}>
                      Round {st.step}: Removed <span className="text-red-700 font-bold">{st.removed}</span> → Left:{' '}
                      <span className="text-[#6B2B12] font-semibold">{st.remaining.join(' ')}</span>
                    </div>
                  ))
                ) : (
                  <div>Mirror-letter match (0 elimination rounds required).</div>
                )}
              </div>
            </div>
          </div>

          <p className="text-xs text-[#6B5748]">
            Entertainment Notice: FLAMES is a nostalgic letter-counting game created purely for lighthearted fun.
          </p>
        </div>
      ) : undefined,
    };
  }

  // 14. LUCKY VEHICLE NUMBER CALCULATOR
  if (slug === 'lucky-vehicle-number-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setVehResult(calculateVehicleNumerology(vehReg, vehMaster, vehDob || undefined));
              scrollToResults();
            } catch (err) {
              setVehResult(null);
              setError(err instanceof Error ? err.message : 'Please enter a valid vehicle number.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="single"
            helperHint="Optional: fills owner date of birth for Mulank harmony"
            onSelectProfile={(p) => {
              setVehDob(p.dob);
              setVehResult(null);
              setError(null);
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="veh-reg" className="block text-xs font-semibold text-[#5A2D18]">
                Vehicle Registration Number <span className="text-red-700">*</span>
              </label>
              <input
                id="veh-reg"
                type="text"
                value={vehReg}
                onChange={e => {
                  setVehReg(e.target.value);
                  setVehResult(null);
                  setError(null);
                }}
                placeholder="e.g., MH 12 AB 1234 or 4567"
                className={`${inputClass} uppercase font-mono`}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="veh-dob" className="block text-xs font-semibold text-[#5A2D18]">
                Owner’s Date of Birth (Optional · Mulank Check)
              </label>
              <input
                id="veh-dob"
                type="date"
                value={vehDob}
                onChange={e => {
                  setVehDob(e.target.value);
                  setVehResult(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#5A2D18] cursor-pointer">
            <input
              type="checkbox"
              checked={vehMaster}
              onChange={e => {
                setVehMaster(e.target.checked);
                if (vehResult && vehReg.trim()) {
                  setVehResult(calculateVehicleNumerology(vehReg, e.target.checked, vehDob || undefined));
                }
              }}
              className="rounded border-[#DFB658] accent-[#6B2B12]"
            />
            Preserve Master Numbers (11, 22, 33) before final single-digit reduction
          </label>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Car className="w-4 h-4 text-[#FFC43D]" /> Analyze Vehicle Number
            </button>
            <button
              type="button"
              onClick={() => {
                setVehReg('');
                setVehDob('');
                setVehResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: vehResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-2">
              <div className="text-xs font-mono tracking-wider text-[#9A5B13] font-bold border border-[#E5BE67] bg-[#FFFDF7] rounded-lg py-1 px-2.5 inline-block">
                {vehResult.normalizedRegistration}
              </div>
              <div className="text-5xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {vehResult.finalNumber}
              </div>
              <div className="text-sm font-bold text-[#85420E]">
                {vehResult.isMasterNumber
                  ? `Master Number ${vehResult.finalNumber} (Root ${vehResult.baseRoot})`
                  : vehResult.coreProfile.archetype}
              </div>
              <div className="text-xs text-[#6B5748]">
                {vehResult.coreProfile.planetaryAssociation}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Vehicle Digit Breakdown &amp; Vibration
              </h3>
              <div className="p-3.5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] text-xs sm:text-sm font-mono tabular-nums text-[#6B2B12]">
                Digits: {vehResult.extractedDigits.join(' + ')} = {vehResult.digitSum}
                {vehResult.reductionSteps.length > 1
                  ? ` → ${vehResult.reductionSteps.slice(1).join(' → ')}`
                  : ''}
              </div>
              <p className="text-sm text-[#523A2B] leading-relaxed">{vehResult.vehicleTraits}</p>
              {vehResult.masterProfile && (
                <p className="text-sm text-[#6B2B12] bg-[#FFF6DF] p-3.5 rounded-xl border border-[#E5BE67]">
                  <strong>Master Number {vehResult.masterProfile.number}:</strong>{' '}
                  {vehResult.masterProfile.symbolicMeaning}
                </p>
              )}
              {vehResult.ownerHarmony && (
                <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="text-sm font-bold text-[#6B2B12]">
                    Owner Mulank Harmony: {vehResult.ownerHarmony.status} (Mulank {vehResult.ownerHarmony.ownerMulank})
                  </div>
                  <p className="text-xs sm:text-sm text-[#523A2B]">{vehResult.ownerHarmony.note}</p>
                </div>
              )}
            </div>
          </div>
          <p className="text-xs text-[#6B5748] border-t border-[#F3E5C2] pt-3">{vehResult.disclaimer}</p>
        </div>
      ) : undefined,
    };
  }

  // 15. FRIENDSHIP CALCULATOR
  if (slug === 'friendship-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setFrResult(calculateFriendship(frNameA, frNameB, frDobA || undefined, frDobB || undefined));
              scrollToResults();
            } catch (err) {
              setFrResult(null);
              setError(err instanceof Error ? err.message : 'Please enter both names.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="pair"
            firstLabel="You"
            secondLabel="Friend"
            helperHint="Fills names & optional DOBs in one click"
            onSelectFirst={(p) => {
              setFrNameA(p.fullName);
              setFrDobA(p.dob);
              setFrResult(null);
              setError(null);
            }}
            onSelectSecond={(p) => {
              setFrNameB(p.fullName);
              setFrDobB(p.dob);
              setFrResult(null);
              setError(null);
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fr-name-a" className="block text-xs font-semibold text-[#5A2D18]">
                Your Name <span className="text-red-700">*</span>
              </label>
              <input
                id="fr-name-a"
                type="text"
                value={frNameA}
                onChange={e => {
                  setFrNameA(e.target.value);
                  setFrResult(null);
                  setError(null);
                }}
                placeholder="e.g., Kabir"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fr-name-b" className="block text-xs font-semibold text-[#5A2D18]">
                Friend’s Name <span className="text-red-700">*</span>
              </label>
              <input
                id="fr-name-b"
                type="text"
                value={frNameB}
                onChange={e => {
                  setFrNameB(e.target.value);
                  setFrResult(null);
                  setError(null);
                }}
                placeholder="e.g., Meera"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fr-dob-a" className="block text-xs font-semibold text-[#5A2D18]">
                Your Date of Birth (Optional)
              </label>
              <input
                id="fr-dob-a"
                type="date"
                value={frDobA}
                onChange={e => {
                  setFrDobA(e.target.value);
                  setFrResult(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fr-dob-b" className="block text-xs font-semibold text-[#5A2D18]">
                Friend’s Date of Birth (Optional)
              </label>
              <input
                id="fr-dob-b"
                type="date"
                value={frDobB}
                onChange={e => {
                  setFrDobB(e.target.value);
                  setFrResult(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Users className="w-4 h-4 text-[#FFC43D]" /> Calculate Friendship
            </button>
            <button
              type="button"
              onClick={() => {
                setFrNameA('');
                setFrNameB('');
                setFrDobA('');
                setFrDobB('');
                setFrResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: frResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-2">
              <Users className="w-8 h-8 text-[#9A5B13] mx-auto" />
              <div className="text-5xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {frResult.score}%
              </div>
              <div className="text-sm font-bold text-[#85420E]">{frResult.tier}</div>
              <div className="text-xs text-[#6B5748]">
                {frResult.yourName} &amp; {frResult.friendName}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Friendship Dynamics
              </h3>
              <p className="text-sm text-[#523A2B] leading-relaxed">{frResult.summary}</p>
              <div className="space-y-3">
                <ScoreBar label="Communication & Humor" value={frResult.communicationScore} />
                <ScoreBar label="Trust & Reliability" value={frResult.trustScore} />
                <ScoreBar label="Shared Bonding" value={frResult.bondingScore} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-2">
              <h4 className="text-sm font-bold text-[#6B2B12]">Friendship Strengths</h4>
              <ul className="space-y-1.5 text-sm text-[#523A2B]">
                {frResult.strengths.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-2">
              <h4 className="text-sm font-bold text-[#6B2B12]">Keeping Your Bond Strong</h4>
              <ul className="space-y-1.5 text-sm text-[#523A2B]">
                {frResult.challenges.map((c, i) => (
                  <li key={i}>• {c}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-xs text-[#6B5748]">{frResult.methodNote}</p>
        </div>
      ) : undefined,
    };
  }

  // 18. LO SHU GRID CALCULATOR
  if (slug === 'lo-shu-grid-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setLoShuResult(calculateLoShuGrid(loShuDob, loShuIncludeDC));
              scrollToResults();
            } catch (err) {
              setLoShuResult(null);
              setError(err instanceof Error ? err.message : 'Please select a valid Date of Birth.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="single"
            helperHint="One-click fills date of birth"
            onSelectProfile={(p) => {
              setLoShuDob(p.dob);
              setLoShuResult(null);
              setError(null);
            }}
            currentDraft={loShuDob ? { dob: loShuDob } : null}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <label htmlFor="loshu-dob" className="block text-xs font-semibold text-[#5A2D18]">
                Date of Birth <span className="text-red-700">*</span>
              </label>
              <input
                id="loshu-dob"
                type="date"
                value={loShuDob}
                onChange={e => {
                  setLoShuDob(e.target.value);
                  setLoShuResult(null);
                  setError(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#5A2D18] pb-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={loShuIncludeDC}
                onChange={e => {
                  setLoShuIncludeDC(e.target.checked);
                  if (loShuResult && loShuDob) {
                    setLoShuResult(calculateLoShuGrid(loShuDob, e.target.checked));
                  }
                }}
                className="rounded border-[#DFB658] accent-[#6B2B12]"
              />
              Include Driver (Mulank) &amp; Conductor (Destiny) digits
            </label>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Sparkles className="w-4 h-4 text-[#FFC43D]" /> Build 3×3 Lo Shu Grid
            </button>
            <button
              type="button"
              onClick={() => {
                setLoShuDob('');
                setLoShuResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: loShuResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive 3x3 Sacred Magic Square */}
            <div className="lg:col-span-5 space-y-3">
              <h3 id="calculator-result-heading" className="text-lg font-bold text-[#6B2B12]">
                Your 3×3 Lo Shu Grid ({loShuResult.displayDate})
              </h3>
              <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-[#FFF1CC] border-2 border-[#E5BE67]">
                {loShuResult.gridLayout.flat().map(cellDigit => {
                  const count = loShuResult.counts[cellDigit] || 0;
                  const present = count > 0;
                  return (
                    <div
                      key={cellDigit}
                      className={`aspect-square rounded-xl flex flex-col items-center justify-center p-2 border transition-colors ${
                        present
                          ? 'bg-[#FFFDF7] border-[#D99A26] text-[#6B2B12] shadow-xs'
                          : 'bg-[#FFF6DF]/60 border-[#EED7A1] text-[#8C735B]'
                      }`}
                    >
                      <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums tracking-tight">
                        {present ? String(cellDigit).repeat(Math.min(count, 4)) : '—'}
                      </span>
                      <span className="text-[10px] font-semibold mt-1 opacity-85">
                        House {cellDigit} {count > 1 ? `(${count}×)` : present ? '' : '(Missing)'}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="text-xs text-[#6B5748] flex flex-wrap gap-x-4 gap-y-1">
                <span>Driver (Mulank): <strong className="text-[#6B2B12]">{loShuResult.driverNumber}</strong></span>
                <span>Conductor (Destiny): <strong className="text-[#6B2B12]">{loShuResult.conductorNumber}</strong></span>
                <span>Missing: <strong className="text-[#6B2B12]">{loShuResult.missingNumbers.join(', ') || 'None'}</strong></span>
              </div>
            </div>

            {/* 8 Classical Planes */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-bold text-[#6B2B12]">All 8 Lo Shu Planes</h4>
                <span className="text-xs font-bold text-[#9A5B13]">
                  {loShuResult.completePlanes.length} of 8 Complete
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {loShuResult.planes.map(plane => (
                  <div
                    key={plane.id}
                    className={`p-3.5 rounded-xl border ${
                      plane.isComplete
                        ? 'bg-[#FFF1CC]/70 border-[#D99A26]'
                        : 'bg-[#FFF6DF]/60 border-[#EED7A1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#6B2B12]">{plane.name}</span>
                      <span className="text-[11px] font-mono tabular-nums font-bold text-[#9A5B13]">
                        {plane.digits.join('-')}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold mt-1 text-[#6B5748]">
                      {plane.isComplete
                        ? 'Complete Plane'
                        : `Partial (${plane.presentDigits.length}/3 present)`}
                    </div>
                    <p className="text-xs text-[#523A2B] mt-1 leading-relaxed">{plane.meaning}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {loShuResult.missingNumberGuidance.length > 0 && (
            <div className="border-t border-[#F3E5C2] pt-5 space-y-3">
              <h4 className="text-base font-bold text-[#6B2B12]">Constructive Missing-Number Reflections</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {loShuResult.missingNumberGuidance.map(item => (
                  <div key={item.digit} className="p-3.5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                    <div className="text-xs font-bold text-[#6B2B12]">
                      Missing {item.digit} · {item.element}
                    </div>
                    <p className="text-xs text-[#523A2B] leading-relaxed">{item.meaning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : undefined,
    };
  }

  // 20. NAME COMPATIBILITY CALCULATOR
  if (slug === 'name-compatibility-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setNcResult(calculateNameCompatibility(ncNameA, ncNameB, ncSystem));
              scrollToResults();
            } catch (err) {
              setNcResult(null);
              setError(err instanceof Error ? err.message : 'Please enter both names.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="pair"
            firstLabel="Person 1"
            secondLabel="Person 2"
            helperHint="Fills both names in one click"
            onSelectFirst={(p) => {
              setNcNameA(p.fullName);
              setNcResult(null);
              setError(null);
            }}
            onSelectSecond={(p) => {
              setNcNameB(p.fullName);
              setNcResult(null);
              setError(null);
            }}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="nc-a" className="block text-xs font-semibold text-[#5A2D18]">
                First Person’s Name <span className="text-red-700">*</span>
              </label>
              <input
                id="nc-a"
                type="text"
                value={ncNameA}
                onChange={e => {
                  setNcNameA(e.target.value);
                  setNcResult(null);
                  setError(null);
                }}
                placeholder="e.g., Siddharth Nair"
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="nc-b" className="block text-xs font-semibold text-[#5A2D18]">
                Second Person’s Name <span className="text-red-700">*</span>
              </label>
              <input
                id="nc-b"
                type="text"
                value={ncNameB}
                onChange={e => {
                  setNcNameB(e.target.value);
                  setNcResult(null);
                  setError(null);
                }}
                placeholder="e.g., Kavya Menon"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#5A2D18]">Numerology System:</span>
            <div className="inline-flex p-1 rounded-xl bg-[#FFF6DF] border border-[#E5BE67]">
              {(['pythagorean', 'chaldean'] as NumerologySystemId[]).map(sys => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => {
                    setNcSystem(sys);
                    if (ncResult && ncNameA.trim() && ncNameB.trim()) {
                      setNcResult(calculateNameCompatibility(ncNameA, ncNameB, sys));
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    ncSystem === sys ? 'bg-[#6B2B12] text-[#FFFDF7]' : 'text-[#6B2B12] hover:bg-[#FFFDF7]'
                  }`}
                >
                  {sys === 'pythagorean' ? 'Pythagorean (1–9)' : 'Chaldean (1–8)'}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Sparkles className="w-4 h-4 text-[#FFC43D]" /> Compare Name Compatibility
            </button>
            <button
              type="button"
              onClick={() => {
                setNcNameA('');
                setNcNameB('');
                setNcResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: ncResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            <div className="p-5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-2">
              <div className="text-xs font-bold text-[#9A5B13]">First Name</div>
              <div className="text-lg font-bold text-[#6B2B12]">{ncResult.firstName}</div>
              <div className="text-xs text-[#6B5748]">{ncResult.firstNumbers.archetype}</div>
              <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono tabular-nums">
                <div className="bg-[#FFFDF7] p-2 rounded-lg border border-[#EED7A1]">
                  <div className="text-lg font-extrabold text-[#6B2B12]">{ncResult.firstNumbers.destiny}</div>
                  <div className="text-[10px] text-[#6B5748]">Destiny</div>
                </div>
                <div className="bg-[#FFFDF7] p-2 rounded-lg border border-[#EED7A1]">
                  <div className="text-lg font-extrabold text-[#6B2B12]">{ncResult.firstNumbers.soulUrge}</div>
                  <div className="text-[10px] text-[#6B5748]">Soul Urge</div>
                </div>
                <div className="bg-[#FFFDF7] p-2 rounded-lg border border-[#EED7A1]">
                  <div className="text-lg font-extrabold text-[#6B2B12]">{ncResult.firstNumbers.personality}</div>
                  <div className="text-[10px] text-[#6B5748]">Persona</div>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] flex flex-col items-center justify-center text-center space-y-1.5">
              <div className="text-xs text-[#9A5B13] font-bold">
                {ncResult.system === 'pythagorean' ? 'Pythagorean (1–9)' : 'Chaldean (1–8)'}
              </div>
              <div className="text-5xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {ncResult.overallScore}%
              </div>
              <div className="text-sm font-bold text-[#85420E]">{ncResult.verdict}</div>
            </div>

            <div className="p-5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-2">
              <div className="text-xs font-bold text-[#9A5B13]">Second Name</div>
              <div className="text-lg font-bold text-[#6B2B12]">{ncResult.secondName}</div>
              <div className="text-xs text-[#6B5748]">{ncResult.secondNumbers.archetype}</div>
              <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono tabular-nums">
                <div className="bg-[#FFFDF7] p-2 rounded-lg border border-[#EED7A1]">
                  <div className="text-lg font-extrabold text-[#6B2B12]">{ncResult.secondNumbers.destiny}</div>
                  <div className="text-[10px] text-[#6B5748]">Destiny</div>
                </div>
                <div className="bg-[#FFFDF7] p-2 rounded-lg border border-[#EED7A1]">
                  <div className="text-lg font-extrabold text-[#6B2B12]">{ncResult.secondNumbers.soulUrge}</div>
                  <div className="text-[10px] text-[#6B5748]">Soul Urge</div>
                </div>
                <div className="bg-[#FFFDF7] p-2 rounded-lg border border-[#EED7A1]">
                  <div className="text-lg font-extrabold text-[#6B2B12]">{ncResult.secondNumbers.personality}</div>
                  <div className="text-[10px] text-[#6B5748]">Persona</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 id="calculator-result-heading" className="text-lg font-bold text-[#6B2B12]">
              Detailed Name Resonance Analysis
            </h3>
            <p className="text-sm text-[#523A2B] leading-relaxed">{ncResult.analysis}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <ScoreBar label="Expression Harmony" value={ncResult.destinyHarmony} />
              <ScoreBar label="Soul Urge Harmony" value={ncResult.soulUrgeHarmony} />
              <ScoreBar label="Personality Harmony" value={ncResult.personalityHarmony} />
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 21. MULANK CALCULATOR
  if (slug === 'mulank-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setMulankResult(calculateMulankReport(mulankDob));
              scrollToResults();
            } catch (err) {
              setMulankResult(null);
              setError(err instanceof Error ? err.message : 'Please select a valid Date of Birth.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="single"
            helperHint="One-click fills date of birth"
            onSelectProfile={(p) => {
              setMulankDob(p.dob);
              setMulankResult(null);
              setError(null);
            }}
            currentDraft={mulankDob ? { dob: mulankDob } : null}
          />
          <div className="max-w-sm space-y-1.5">
            <label htmlFor="mulank-dob" className="block text-xs font-semibold text-[#5A2D18]">
              Date of Birth <span className="text-red-700">*</span>
            </label>
            <input
              id="mulank-dob"
              type="date"
              value={mulankDob}
              onChange={e => {
                setMulankDob(e.target.value);
                setMulankResult(null);
                setError(null);
              }}
              className={`${inputClass} tabular-nums`}
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Sparkles className="w-4 h-4 text-[#FFC43D]" /> Calculate Mulank
            </button>
            <button
              type="button"
              onClick={() => {
                setMulankDob('');
                setMulankResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: mulankResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
              <div className="text-xs text-[#9A5B13] font-bold">
                Birth Day {mulankResult.birthDay} ({mulankResult.reductionChain})
              </div>
              <div className="text-6xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {mulankResult.mulank}
              </div>
              <div className="text-base font-bold text-[#85420E]">{mulankResult.profile.archetype}</div>
              <div className="text-xs text-[#6B5748]">{mulankResult.profile.planetaryAssociation}</div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Mulank {mulankResult.mulank} — Personality &amp; Vedic Profile
              </h3>
              <p className="text-sm text-[#523A2B] leading-relaxed">{mulankResult.profile.traditionalMeaning}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12]">Core Strengths</div>
                  <p className="text-xs text-[#523A2B]">{mulankResult.profile.strengths.join(' · ')}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12]">Career Tendencies</div>
                  <p className="text-xs text-[#523A2B]">{mulankResult.profile.careerTendencies}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12]">Relationship Style</div>
                  <p className="text-xs text-[#523A2B]">{mulankResult.profile.relationshipTendencies}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] space-y-1">
                  <div className="font-bold text-[#6B2B12]">Growth Focus</div>
                  <p className="text-xs text-[#523A2B]">{mulankResult.profile.challenges.join(' · ')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 22. DESTINY NUMBER (BHAGYANK) CALCULATOR
  if (slug === 'destiny-number-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setDestinyResult(calculateDestinyNumberReport(destinyDob, destinyMaster));
              scrollToResults();
            } catch (err) {
              setDestinyResult(null);
              setError(err instanceof Error ? err.message : 'Please select a valid Date of Birth.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="single"
            helperHint="One-click fills date of birth"
            onSelectProfile={(p) => {
              setDestinyDob(p.dob);
              setDestinyResult(null);
              setError(null);
            }}
            currentDraft={destinyDob ? { dob: destinyDob } : null}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <label htmlFor="destiny-dob" className="block text-xs font-semibold text-[#5A2D18]">
                Full Date of Birth <span className="text-red-700">*</span>
              </label>
              <input
                id="destiny-dob"
                type="date"
                value={destinyDob}
                onChange={e => {
                  setDestinyDob(e.target.value);
                  setDestinyResult(null);
                  setError(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#5A2D18] pb-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={destinyMaster}
                onChange={e => {
                  setDestinyMaster(e.target.checked);
                  if (destinyResult && destinyDob) {
                    setDestinyResult(calculateDestinyNumberReport(destinyDob, e.target.checked));
                  }
                }}
                className="rounded border-[#DFB658] accent-[#6B2B12]"
              />
              Preserve Master Numbers (11, 22, 33)
            </label>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Sparkles className="w-4 h-4 text-[#FFC43D]" /> Calculate Destiny Number
            </button>
            <button
              type="button"
              onClick={() => {
                setDestinyDob('');
                setDestinyResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: destinyResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-1.5">
              <div className="text-xs text-[#9A5B13] font-bold uppercase tracking-wide">Bhagyank / Life Path</div>
              <div className="text-6xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {destinyResult.destinyNumber}
              </div>
              <div className="text-base font-bold text-[#85420E]">
                {destinyResult.masterProfile
                  ? `Master ${destinyResult.masterProfile.number} — ${destinyResult.masterProfile.title}`
                  : destinyResult.coreProfile.archetype}
              </div>
              <div className="text-xs text-[#6B5748]">
                {destinyResult.coreProfile.planetaryAssociation}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Step-by-Step Destiny Calculation ({destinyResult.displayDate})
              </h3>
              <div className="p-3.5 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] font-mono text-xs sm:text-sm tabular-nums text-[#6B2B12]">
                {destinyResult.formulaDisplay}
              </div>
              <p className="text-sm text-[#523A2B] leading-relaxed">
                {destinyResult.masterProfile
                  ? destinyResult.masterProfile.symbolicMeaning
                  : destinyResult.coreProfile.traditionalMeaning}
              </p>
              <div className="p-4 rounded-xl bg-[#FFF6DF] border border-[#E5BE67] text-xs sm:text-sm text-[#6B2B12]">
                <strong>Destiny vs. Mulank Comparison:</strong> Your full-date Destiny Number (Bhagyank) is{' '}
                <strong>{destinyResult.destinyNumber}</strong>, while your birth-day Mulank (Psychic Number) is{' '}
                <strong>{destinyResult.mulankComparison}</strong>. Together they show how your inner instincts
                (Mulank) meet your long-term life path (Bhagyank).
              </div>
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 23. AGE CALCULATOR
  if (slug === 'age-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setAgeResult(calculateExactAge(ageDob, ageAsOf));
              scrollToResults();
            } catch (err) {
              setAgeResult(null);
              setError(err instanceof Error ? err.message : 'Please check both dates.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <BirthProfileQuickBar
            mode="single"
            helperHint="One-click fills date of birth"
            onSelectProfile={(p) => {
              setAgeDob(p.dob);
              setAgeResult(null);
              setError(null);
            }}
            currentDraft={ageDob ? { dob: ageDob } : null}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="age-dob" className="block text-xs font-semibold text-[#5A2D18]">
                Date of Birth <span className="text-red-700">*</span>
              </label>
              <input
                id="age-dob"
                type="date"
                value={ageDob}
                onChange={e => {
                  setAgeDob(e.target.value);
                  setAgeResult(null);
                  setError(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="age-as-of" className="block text-xs font-semibold text-[#5A2D18]">
                Calculate Age As Of
              </label>
              <input
                id="age-as-of"
                type="date"
                value={ageAsOf}
                onChange={e => {
                  setAgeAsOf(e.target.value);
                  setAgeResult(null);
                  setError(null);
                }}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Calendar className="w-4 h-4 text-[#FFC43D]" /> Calculate Exact Age
            </button>
            <button
              type="button"
              onClick={() => {
                setAgeDob('');
                setAgeAsOf(new Date().toISOString().slice(0, 10));
                setAgeResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: ageResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="p-6 rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF6DF] to-[#FFF1CC] border border-[#E5BE67] text-[#3A281E] grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {ageResult.years}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#85420E] mt-1">Years</div>
            </div>
            <div>
              <div className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {ageResult.months}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#85420E] mt-1">Months</div>
            </div>
            <div>
              <div className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {ageResult.days}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#85420E] mt-1">Days</div>
            </div>
          </div>

          <h3 id="calculator-result-heading" className="text-lg font-bold text-[#6B2B12]">
            Detailed Chronological Breakdown (As of {ageResult.asOfDate})
          </h3>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
              <div className="text-[11px] text-[#6B5748]">Total Days Lived</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#6B2B12]">
                {ageResult.totalDays.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
              <div className="text-[11px] text-[#6B5748]">Total Weeks</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#6B2B12]">
                {ageResult.totalWeeks.toLocaleString()}w {ageResult.remainingWeekDays}d
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
              <div className="text-[11px] text-[#6B5748]">Born On Weekday</div>
              <div className="text-xl font-bold text-[#6B2B12]">{ageResult.birthWeekday}</div>
            </div>
            <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
              <div className="text-[11px] text-[#6B5748]">Next Birthday</div>
              <div className="text-base font-bold text-[#6B2B12]">
                {ageResult.isBirthdayToday
                  ? 'Happy Birthday Today!'
                  : `${ageResult.daysUntilNextBirthday} days (${ageResult.nextBirthdayDisplay})`}
              </div>
              <div className="text-[11px] text-[#6B5748]">{ageResult.nextBirthdayWeekday}</div>
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  // 24. MOBILE NUMBER NUMEROLOGY CALCULATOR (Privacy-First: Masked, Zero Storage)
  if (slug === 'mobile-number-numerology-calculator') {
    return {
      formSlot: (
        <form
          onSubmit={e => {
            e.preventDefault();
            setError(null);
            try {
              setMobileResult(calculateMobileNumerology(mobileInput, mobileMaster));
              scrollToResults();
            } catch (err) {
              setMobileResult(null);
              setError(err instanceof Error ? err.message : 'Please enter a valid mobile number.');
            }
          }}
          className="space-y-5"
          noValidate
        >
          <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] px-4 py-3 flex items-start gap-2.5 text-xs text-[#5A2D18]">
            <ShieldCheck className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
            <span>
              <strong>Strict Privacy Guarantee:</strong> Your mobile number is computed exclusively inside your browser, masked automatically in the output (e.g., ******4321), and never logged, stored, or sent to any server.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <label htmlFor="mobile-num-input" className="block text-xs font-semibold text-[#5A2D18]">
                Mobile Number (7–15 Digits) <span className="text-red-700">*</span>
              </label>
              <input
                id="mobile-num-input"
                type="tel"
                autoComplete="off"
                value={mobileInput}
                onChange={e => {
                  setMobileInput(e.target.value);
                  setMobileResult(null);
                  setError(null);
                }}
                placeholder="e.g., 98765 43210"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#5A2D18] pb-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={mobileMaster}
                onChange={e => {
                  setMobileMaster(e.target.checked);
                  if (mobileResult && mobileInput.trim()) {
                    setMobileResult(calculateMobileNumerology(mobileInput, e.target.checked));
                  }
                }}
                className="rounded border-[#DFB658] accent-[#6B2B12]"
              />
              Preserve Master Numbers (11, 22, 33)
            </label>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryBtnClass}>
              <Smartphone className="w-4 h-4 text-[#FFC43D]" /> Analyze Mobile Number
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileInput('');
                setMobileResult(null);
                setError(null);
              }}
              className={resetBtnClass}
            >
              <RotateCcw className="w-4 h-4" /> Clear &amp; Reset
            </button>
          </div>
        </form>
      ),
      resultSlot: mobileResult ? (
        <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] shadow-sm p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 text-center p-6 rounded-2xl bg-gradient-to-b from-[#FFF1CC] to-[#FFF6DF] border border-[#E5BE67] text-[#3A281E] space-y-2">
              <div className="text-xs font-mono tracking-wider text-[#9A5B13] font-bold">
                Masked: {mobileResult.maskedNumber}
              </div>
              <div className="text-6xl font-extrabold font-mono tabular-nums text-[#6B2B12]">
                {mobileResult.finalNumber}
              </div>
              <div className="text-sm font-bold text-[#85420E]">
                {mobileResult.masterProfile
                  ? `Master ${mobileResult.masterProfile.number} — ${mobileResult.masterProfile.title}`
                  : mobileResult.coreProfile.archetype}
              </div>
              <div className="text-xs text-[#6B5748]">
                {mobileResult.coreProfile.planetaryAssociation}
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <h3 id="calculator-result-heading" className="text-xl font-bold text-[#6B2B12]">
                Mobile Numerology Profile
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center font-mono tabular-nums">
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-lg font-bold text-[#6B2B12]">{mobileResult.compoundTotal}</div>
                  <div className="text-[11px] font-sans text-[#6B5748]">Compound Sum</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-lg font-bold text-[#6B2B12]">
                    {mobileResult.reductionSteps.join(' → ')}
                  </div>
                  <div className="text-[11px] font-sans text-[#6B5748]">Reduction</div>
                </div>
                <div className="p-3 rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1]">
                  <div className="text-lg font-bold text-[#6B2B12]">
                    Digit {mobileResult.dominantDigit.digit} ({mobileResult.dominantDigit.count}×)
                  </div>
                  <div className="text-[11px] font-sans text-[#6B5748]">Most Frequent</div>
                </div>
              </div>
              <p className="text-sm text-[#523A2B] leading-relaxed">{mobileResult.communicationTheme}</p>
              <p className="text-xs text-[#6B5748]">{mobileResult.disclaimer}</p>
            </div>
          </div>
        </div>
      ) : undefined,
    };
  }

  return null;
}
