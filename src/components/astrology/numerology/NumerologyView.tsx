import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowDown,
  BookOpen,
  Calculator,
  ChevronRight,
  Home,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';
import {
  CORE_NUMBER_MAP,
  MASTER_NUMBER_MAP,
  NUMEROLOGY_CORE_NUMBERS,
} from '../../../data/numerology/numerologyData';
import {
  NumerologyProfileReport,
  NumerologySystemId,
  calculateNumerologyProfile,
  validateNumerologyInputs,
} from '../../../utils/numerology/numerologyEngine';
import { NumerologyCalculator } from './NumerologyCalculator';
import { NumerologyResult } from './NumerologyResult';
import { NumerologyDetailModal, NumerologyDetailModalData } from './NumerologyDetailModal';
import { NumerologyEducationSection } from './NumerologyEducationSection';

const WORKED_EXAMPLE_NAME = 'Aarav Sharma';
const WORKED_EXAMPLE_DOB = '1998-12-15'; // 15-12-1998 -> Mulank 6, Life Path 9

export const NumerologyView: React.FC = () => {
  const {
    setCurrentTab,
    openAstroSubPage,
    navigateCompatibility,
    navigateTarot,
    showToast,
  } = useApp();

  const [fullName, setFullName] = useState<string>('');
  const [dateOfBirth, setDateOfBirth] = useState<string>('');
  const [system, setSystem] = useState<NumerologySystemId>('pythagorean');
  const [validationErrors, setValidationErrors] = useState<{
    fullName?: string;
    dateOfBirth?: string;
  }>({});
  const [hasCalculated, setHasCalculated] = useState<boolean>(false);
  const [submittedInputs, setSubmittedInputs] = useState<{
    fullName: string;
    dateOfBirth: string;
  } | null>(null);
  const [selectedCoreNumber, setSelectedCoreNumber] = useState<number>(1);
  const [detailModalData, setDetailModalData] = useState<NumerologyDetailModalData | null>(null);
  const [heroImageError, setHeroImageError] = useState<boolean>(false);
  const [exportingProfilePdf, setExportingProfilePdf] = useState<boolean>(false);
  const [exportingDetailPdf, setExportingDetailPdf] = useState<boolean>(false);

  // Instant recalculation whenever user switches Pythagorean <-> Chaldean after computing
  const report: NumerologyProfileReport | null = useMemo(() => {
    if (!hasCalculated || !submittedInputs) return null;
    try {
      return calculateNumerologyProfile({
        fullName: submittedInputs.fullName,
        dateOfBirth: submittedInputs.dateOfBirth,
        system,
      });
    } catch {
      return null;
    }
  }, [hasCalculated, submittedInputs, system]);

  const scrollToSection = useCallback((sectionId: string) => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSubmitCalculate = useCallback(() => {
    const check = validateNumerologyInputs(fullName, dateOfBirth);
    if (!check.valid) {
      setValidationErrors(check.errors);
      return;
    }
    setValidationErrors({});
    setSubmittedInputs({ fullName: fullName.trim(), dateOfBirth: dateOfBirth.trim() });
    setHasCalculated(true);
    setTimeout(() => scrollToSection('numerology-results-dashboard'), 80);
  }, [fullName, dateOfBirth, scrollToSection]);

  const handleLoadWorkedExample = useCallback(() => {
    setFullName(WORKED_EXAMPLE_NAME);
    setDateOfBirth(WORKED_EXAMPLE_DOB);
    setValidationErrors({});
    setSubmittedInputs({ fullName: WORKED_EXAMPLE_NAME, dateOfBirth: WORKED_EXAMPLE_DOB });
    setHasCalculated(true);
    setTimeout(() => scrollToSection('numerology-results-dashboard'), 80);
  }, [scrollToSection]);

  const handleSwitchSystem = useCallback(
    (nextSystem: NumerologySystemId) => {
      setSystem(nextSystem);
      if (hasCalculated) {
        showToast(
          `Switched to ${nextSystem === 'pythagorean' ? 'Pythagorean (1–9)' : 'Chaldean (1–8)'} Numerology.`,
          'info'
        );
      }
    },
    [hasCalculated, showToast]
  );

  const handleChooseSystemAndScroll = useCallback(
    (nextSystem: NumerologySystemId) => {
      setSystem(nextSystem);
      scrollToSection('numerology-calculator');
    },
    [scrollToSection]
  );

  const handleHeroNumberClick = useCallback(
    (num: number) => {
      setSelectedCoreNumber(num);
      const profile = CORE_NUMBER_MAP[num];
      if (profile) {
        setDetailModalData({
          title: `Numerology Number ${profile.number} — ${profile.archetype}`,
          subtitle: profile.planetaryAssociation,
          calculatedNumber: profile.number,
          baseRoot: profile.number,
          isMasterNumber: false,
          calculationMethod: `Core Single-Digit Archetype (1–9 Cycle) · ${profile.planetaryAssociation}`,
          basisType: 'Archetype Reference',
        });
      }
    },
    []
  );

  const handleSelectRelatedNumberInModal = useCallback((num: number) => {
    if (num === 11 || num === 22 || num === 33) {
      const mp = MASTER_NUMBER_MAP[num];
      setDetailModalData({
        title: `Master Number ${mp.number} — ${mp.title}`,
        subtitle: `Preserved Pythagorean Double Digit · Base Root ${mp.baseRoot}`,
        calculatedNumber: mp.number,
        baseRoot: mp.baseRoot,
        isMasterNumber: true,
        calculationMethod: `Pythagorean Master Number ${mp.number}`,
        basisType: 'Archetype Reference',
      });
      return;
    }
    const profile = CORE_NUMBER_MAP[num];
    if (!profile) return;
    setSelectedCoreNumber(num);
    setDetailModalData({
      title: `Numerology Number ${profile.number} — ${profile.archetype}`,
      subtitle: profile.planetaryAssociation,
      calculatedNumber: profile.number,
      baseRoot: profile.number,
      isMasterNumber: false,
      calculationMethod: `Core Single-Digit Archetype (1–9 Cycle) · ${profile.planetaryAssociation}`,
      basisType: 'Archetype Reference',
    });
  }, []);

  const buildShareSummary = useCallback((rep: NumerologyProfileReport): string => {
    const sysLabel = rep.system === 'pythagorean' ? 'Pythagorean (1–9)' : 'Chaldean (1–8)';
    const masterLine =
      rep.masterNumbers.length > 0
        ? `Master Numbers: ${rep.masterNumbers.map((m) => `${m.number} (${m.sources.join(', ')})`).join('; ')}`
        : 'Master Numbers: None detected';
    return [
      `ASTRO MILAAN — Numerology Report (${sysLabel})`,
      `Name: ${rep.fullName} | Birth Date: ${rep.birthDate.displayDate}`,
      `Mulank (Birth Number): ${rep.birthDateNumbers.mulank.number}`,
      `Bhagyank (Life Path): ${rep.birthDateNumbers.lifePath.number}`,
      `Sun Number: ${rep.birthDateNumbers.sunNumber.number}`,
      `Destiny / Expression: ${rep.nameNumbers.destiny.number} (Compound ${rep.nameNumbers.destiny.compoundTotal})`,
      `Soul Urge: ${rep.nameNumbers.soulUrge.number} (Compound ${rep.nameNumbers.soulUrge.compoundTotal})`,
      `Personality: ${rep.nameNumbers.personality.number} (Compound ${rep.nameNumbers.personality.compoundTotal})`,
      masterLine,
    ].join('\n');
  }, []);

  const handleCopyResult = useCallback(async () => {
    if (!report) return;
    const text = buildShareSummary(report);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Numerology summary copied to clipboard.', 'success');
    } catch {
      showToast('Unable to copy automatically — please use Export PDF instead.', 'warning');
    }
  }, [report, buildShareSummary, showToast]);

  const downloadPdfBlob = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, []);

  const handleExportProfilePdf = useCallback(async () => {
    if (!report || !submittedInputs) return;
    setExportingProfilePdf(true);
    try {
      const resp = await fetch('/api/numerology/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'profile',
          fullName: submittedInputs.fullName,
          dateOfBirth: submittedInputs.dateOfBirth,
          system,
        }),
      });
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        showToast(errData.error || 'Could not export Numerology PDF report.', 'error');
        return;
      }
      const blob = await resp.blob();
      const cd = resp.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/.exec(cd);
      const fallbackName = `AstroMilaan_Numerology_${report.birthDate.isoDate}.pdf`;
      downloadPdfBlob(blob, match?.[1] || fallbackName);
      showToast('Numerology PDF report exported!', 'success');
    } catch {
      showToast('Failed to export Numerology PDF report. Please try again.', 'error');
    } finally {
      setExportingProfilePdf(false);
    }
  }, [report, submittedInputs, system, downloadPdfBlob, showToast]);

  const handleExportDetailPdf = useCallback(
    async (data: NumerologyDetailModalData) => {
      setExportingDetailPdf(true);
      try {
        const resp = await fetch('/api/numerology/pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'numberGuide',
            number: data.calculatedNumber,
            contextKey: data.contextKey,
            fullName: submittedInputs?.fullName,
            dateOfBirth: submittedInputs?.dateOfBirth,
            system,
          }),
        });
        if (!resp.ok) {
          const errData = await resp.json().catch(() => ({}));
          showToast(errData.error || 'Could not export Numerology PDF guide.', 'error');
          return;
        }
        const blob = await resp.blob();
        const cd = resp.headers.get('Content-Disposition') || '';
        const match = /filename="([^"]+)"/.exec(cd);
        const fallbackName = `AstroMilaan_Numerology_Number_${data.calculatedNumber}_Guide.pdf`;
        downloadPdfBlob(blob, match?.[1] || fallbackName);
        showToast(`Exported Number ${data.calculatedNumber} PDF guide!`, 'success');
      } catch {
        showToast('Failed to export Numerology PDF guide. Please try again.', 'error');
      } finally {
        setExportingDetailPdf(false);
      }
    },
    [submittedInputs, system, downloadPdfBlob, showToast]
  );

  const handleShareResult = useCallback(async () => {
    if (!report) return;
    const text = buildShareSummary(report);
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/astrology/services/numerology`
        : '/astrology/services/numerology';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'My ASTRO MILAAN Numerology Report',
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled native share or unavailable — fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      showToast('Shareable Numerology summary copied to clipboard.', 'success');
    } catch {
      showToast('Sharing is unavailable in this browser.', 'info');
    }
  }, [report, buildShareSummary, showToast]);

  const handleNavigateServiceSlug = useCallback(
    (slug: string) => {
      const target = getAstroSubPageBySlug(slug);
      if (target) {
        openAstroSubPage(target);
      }
    },
    [openAstroSubPage]
  );

  const handleOpenCompatibility = useCallback(() => {
    navigateCompatibility('/compatibility');
  }, [navigateCompatibility]);

  const handleOpenTarot = useCallback(() => {
    navigateTarot('/tarot');
  }, [navigateTarot]);

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3A281E]">
      {/* SECTION 3 — PREMIUM HERO SECTION (Original ASTRO MILAAN Light Cream Theme) */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#FFF1CC] via-[#FFF6DF] to-[#FFF6DF] text-[#3A281E] border-b border-[#EED69C]">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
          {/* Breadcrumb: Home > Numerology Introduction */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B5748] mb-5"
          >
            <button
              type="button"
              onClick={() => setCurrentTab('astro_home')}
              className="inline-flex items-center gap-1 hover:text-[#6B2B12] transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#9A5B13]" />
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#9A5B13]/60" />
            <span className="text-[#6B2B12] font-semibold">Numerology Introduction</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Hero Text Column */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFDF7] border border-[#E5BE67] shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#FFC43D]" />
                <span className="text-[11px] font-bold tracking-[0.18em] text-[#9A5B13]">
                  NUMEROLOGY • THE SCIENCE OF NUMBERS
                </span>
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#6B2B12] leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Numerology: Everything You Need to Know
              </h1>

              <p className="text-sm sm:text-base text-[#523A2B] leading-relaxed max-w-2xl">
                Explore the ancient art of numbers with ASTRO MILAAN. Calculate your Mulank, Life
                Path Number, Destiny Number, Soul Urge and Personality Number using Pythagorean and
                Chaldean numerology.
              </p>

              <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed max-w-2xl">
                Understand the symbolic meanings behind numbers 1 to 9, Master Numbers 11, 22 and 33,
                and how numerology connects with personal reflection and Vedic traditions.
              </p>

              {/* Hero CTAs */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('numerology-calculator')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] font-bold text-sm shadow-sm transition-colors cursor-pointer"
                >
                  <Calculator className="w-4 h-4 text-[#FFC43D]" />
                  Calculate My Numbers
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('numbers-1-to-9')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#FFFDF7] hover:bg-[#FFF0C2] border border-[#DFB658] text-[#6B2B12] font-semibold text-sm transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#9A5B13]" />
                  Explore Numerology
                  <ArrowDown className="w-3.5 h-3.5 text-[#9A5B13]" />
                </button>
              </div>

              {/* Privacy / No-Login Trust Line */}
              <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#6B5748]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9A5B13]" />
                  100% Free &amp; Private (No Sign-In Required)
                </span>
                <span>Pythagorean (1–9) &amp; Chaldean (1–8)</span>
                <span>Master Numbers 11, 22 &amp; 33</span>
              </div>
            </div>

            {/* Hero Visual Column + Crisp Golden Numbers 1–9 Strip */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl overflow-hidden border border-[#E5BE67] shadow-md bg-[#FFFDF7]">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#FFF6DF]">
                  {!heroImageError ? (
                    <img
                      src="/images/numerology_hero.jpg"
                      alt="Ornate antique brass celestial astrolabe, golden mandala and warm parchment symbolising Vedic and classical numerology"
                      loading="eager"
                      onError={() => setHeroImageError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FFF6DF] via-[#FCECC4] to-[#F7DC9E]">
                      <Sparkles className="w-10 h-10 text-[#9A5B13] mb-2" />
                      <p className="text-sm font-bold text-[#6B2B12]">
                        ASTRO MILAAN • ANKA SHASTRA
                      </p>
                      <p className="text-xs text-[#85420E] mt-1">
                        Pythagorean &amp; Chaldean Numerology
                      </p>
                    </div>
                  )}
                </div>
                <div className="px-3.5 py-2 bg-[#FFFDF7] border-t border-[#EFE0BC] flex items-center justify-between text-[11px] font-semibold text-[#6B2B12]">
                  <span>Anka Shastra • Sacred Number Geometry</span>
                  <span className="text-[#9A5B13]">1 – 9 &amp; 11 · 22 · 33</span>
                </div>
              </div>

              {/* Crisp Golden Numbers 1–9 Interactive Medallion Strip */}
              <div className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm p-3.5">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A5B13]">
                    Tap Any Golden Number (1–9) for Instant Meaning
                  </span>
                </div>
                <div className="grid grid-cols-9 gap-1.5">
                  {NUMEROLOGY_CORE_NUMBERS.map((n) => (
                    <button
                      key={n.number}
                      type="button"
                      onClick={() => handleHeroNumberClick(n.number)}
                      title={`Number ${n.number}: ${n.archetype}`}
                      aria-label={`Inspect Numerology Number ${n.number}: ${n.archetype}`}
                      className="h-9 sm:h-10 rounded-lg bg-[#FFF6DF] hover:bg-[#FFC43D] border border-[#E5BE67] hover:border-[#D99A26] text-[#6B2B12] font-extrabold text-sm sm:text-base shadow-2xs transition-all hover:-translate-y-0.5 cursor-pointer flex items-center justify-center"
                    >
                      {n.number}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
        {/* SECTION 4 — MAIN INTERACTIVE NUMEROLOGY CALCULATOR */}
        <section
          id="numerology-calculator"
          aria-labelledby="numerology-calculator-heading"
          className="scroll-mt-24 space-y-6"
        >
          <NumerologyCalculator
            fullName={fullName}
            dateOfBirth={dateOfBirth}
            system={system}
            onChangeFullName={(val) => {
              setFullName(val);
              if (validationErrors.fullName) {
                setValidationErrors((prev) => ({ ...prev, fullName: undefined }));
              }
            }}
            onChangeDateOfBirth={(val) => {
              setDateOfBirth(val);
              if (validationErrors.dateOfBirth) {
                setValidationErrors((prev) => ({ ...prev, dateOfBirth: undefined }));
              }
            }}
            onChangeSystem={handleSwitchSystem}
            onSubmitCalculate={handleSubmitCalculate}
            onLoadWorkedExample={handleLoadWorkedExample}
            validationErrors={validationErrors}
          />

          {/* SECTION 5 — LIVE RESULTS DASHBOARD */}
          {report && (
            <div id="numerology-results-dashboard" className="scroll-mt-24">
              <NumerologyResult
                report={report}
                onSwitchSystem={handleSwitchSystem}
                onOpenDetail={setDetailModalData}
                onCopyResult={handleCopyResult}
                onShareResult={handleShareResult}
                onExportPdf={handleExportProfilePdf}
                isExportingPdf={exportingProfilePdf}
              />
            </div>
          )}
        </section>

        {/* SECTIONS 8–16 — MASTER NUMBERS, 1–9 EXPLORER, GUIDE, TYPES, EXPLORE MORE, VEDIC INTEGRATION & FAQS */}
        <NumerologyEducationSection
          selectedCoreNumber={selectedCoreNumber}
          onSelectCoreNumber={setSelectedCoreNumber}
          onOpenDetailModal={setDetailModalData}
          onChooseSystemAndScroll={handleChooseSystemAndScroll}
          onLoadWorkedExampleAndScroll={handleLoadWorkedExample}
          onScrollToSection={scrollToSection}
          onNavigateServiceSlug={handleNavigateServiceSlug}
          onOpenCompatibility={handleOpenCompatibility}
          onOpenTarot={handleOpenTarot}
        />
      </div>

      {/* DETAILED NUMBER MEANING MODAL */}
      <NumerologyDetailModal
        data={detailModalData}
        onClose={() => setDetailModalData(null)}
        onSelectRelatedNumber={handleSelectRelatedNumberInModal}
        onExportPdf={handleExportDetailPdf}
        isExportingPdf={exportingDetailPdf}
      />
    </div>
  );
};
