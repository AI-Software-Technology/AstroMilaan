import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  PersonFormInput,
  CompatibilityResult,
  FormValidationErrors,
  SignMismatchWarning
} from '../../types/compatibilityTypes';
import {
  LOVE_COMPATIBILITY_ASSETS,
  ALL_ZODIAC_SLUGS,
  ZODIAC_EXTENDED_CATALOG,
  deriveSunSignFromDate,
  parseDateParts,
  validateCompatibilityInputs,
  calculateLoveCompatibility
} from '../../utils/compatibilityEngine';
import { GAMES_PAGE_BACKGROUND } from '../../data/gamesData';
import { ZodiacSignSlug } from '../../types';

interface RelatedGame {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  route: string;
}

const RELATED_GAMES: RelatedGame[] = [
  {
    id: 'zodiac-wheel',
    title: 'Spin the Zodiac Wheel',
    description: 'Spin and discover what the stars have in store for you.',
    thumbnail: LOVE_COMPATIBILITY_ASSETS.spinWheelThumb,
    route: '/astrology/games/spin-zodiac-wheel'
  },
  {
    id: 'guess-zodiac',
    title: 'Guess Your Zodiac',
    description: 'Can you guess the zodiac sign? Put your intuition to the test!',
    thumbnail: LOVE_COMPATIBILITY_ASSETS.guessZodiacThumb,
    route: '/astrology/games/guess-your-zodiac'
  },
  {
    id: 'daily-lucky-card',
    title: 'Daily Lucky Card',
    description: 'Pick a card and receive a special message from the universe.',
    thumbnail: LOVE_COMPATIBILITY_ASSETS.dailyLuckyCardThumb,
    route: '/astrology/games/daily-lucky-card'
  }
];

export const LoveCompatibilityView: React.FC = () => {
  const { setCurrentTab, closeGame, showToast } = useApp();

  // Form State
  const [person1, setPerson1] = useState<PersonFormInput>({
    fullName: '',
    dateOfBirth: '',
    timeOfBirth: '',
    zodiacSign: ''
  });

  const [person2, setPerson2] = useState<PersonFormInput>({
    fullName: '',
    dateOfBirth: '',
    timeOfBirth: '',
    zodiacSign: ''
  });

  // Validation & UI State
  const [errors, setErrors] = useState<FormValidationErrors>({});
  const [isCalculating, setIsCalculating] = useState(false);
  const [result, setResult] = useState<CompatibilityResult | null>(null);
  const [signMismatches, setSignMismatches] = useState<SignMismatchWarning[]>([]);
  const [mismatchResolutions, setMismatchResolutions] = useState<{
    p1Choice?: 'derived' | 'selected';
    p2Choice?: 'derived' | 'selected';
  }>({});

  // Coming Soon Modal State for Related Games
  const [comingSoonGame, setComingSoonGame] = useState<RelatedGame | null>(null);

  // Hidden native picker inputs
  const p1DateInputRef = useRef<HTMLInputElement>(null);
  const p2DateInputRef = useRef<HTMLInputElement>(null);
  const p1TimeInputRef = useRef<HTMLInputElement>(null);
  const p2TimeInputRef = useRef<HTMLInputElement>(null);

  const resultRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Auto-populate derived zodiac sign when date of birth changes, if user hasn't explicitly picked a different sign
  const handleDobChange = (personIndex: 1 | 2, value: string) => {
    if (personIndex === 1) {
      setPerson1((prev) => {
        const next = { ...prev, dateOfBirth: value };
        const parsed = parseDateParts(value);
        if (parsed) {
          const derived = deriveSunSignFromDate(parsed.month, parsed.day);
          if (!prev.zodiacSign) {
            next.zodiacSign = derived;
          }
        }
        return next;
      });
      if (errors.person1Dob) {
        setErrors((prev) => ({ ...prev, person1Dob: undefined }));
      }
    } else {
      setPerson2((prev) => {
        const next = { ...prev, dateOfBirth: value };
        const parsed = parseDateParts(value);
        if (parsed) {
          const derived = deriveSunSignFromDate(parsed.month, parsed.day);
          if (!prev.zodiacSign) {
            next.zodiacSign = derived;
          }
        }
        return next;
      });
      if (errors.person2Dob) {
        setErrors((prev) => ({ ...prev, person2Dob: undefined }));
      }
    }
  };

  const handleNativeDatePicked = (personIndex: 1 | 2, isoDate: string) => {
    if (!isoDate) return;
    const parts = parseDateParts(isoDate);
    if (parts) {
      const formatted = `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}`;
      handleDobChange(personIndex, formatted);
    } else {
      handleDobChange(personIndex, isoDate);
    }
  };

  const handleNativeTimePicked = (personIndex: 1 | 2, rawTime: string) => {
    if (!rawTime) return;
    const parts = rawTime.split(':');
    if (parts.length >= 2) {
      const h = parseInt(parts[0], 10);
      const m = parts[1];
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      const formatted = `${String(h12).padStart(2, '0')}:${m} ${ampm}`;
      if (personIndex === 1) {
        setPerson1((prev) => ({ ...prev, timeOfBirth: formatted }));
      } else {
        setPerson2((prev) => ({ ...prev, timeOfBirth: formatted }));
      }
    }
  };

  // Check for zodiac / date mismatches
  const checkForMismatches = (): SignMismatchWarning[] => {
    const warnings: SignMismatchWarning[] = [];

    const d1 = parseDateParts(person1.dateOfBirth);
    if (d1 && person1.zodiacSign) {
      const derived1 = deriveSunSignFromDate(d1.month, d1.day);
      if (derived1 !== person1.zodiacSign) {
        warnings.push({
          personIndex: 1,
          personName: person1.fullName || 'Person 1',
          derivedSign: derived1,
          selectedSign: person1.zodiacSign as ZodiacSignSlug
        });
      }
    }

    const d2 = parseDateParts(person2.dateOfBirth);
    if (d2 && person2.zodiacSign) {
      const derived2 = deriveSunSignFromDate(d2.month, d2.day);
      if (derived2 !== person2.zodiacSign) {
        warnings.push({
          personIndex: 2,
          personName: person2.fullName || 'Person 2',
          derivedSign: derived2,
          selectedSign: person2.zodiacSign as ZodiacSignSlug
        });
      }
    }

    return warnings;
  };

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();

    const { isValid, errors: validationErrors } = validateCompatibilityInputs(person1, person2);
    if (!isValid) {
      setErrors(validationErrors);
      showToast('Please check the required fields for both individuals.', 'error');
      return;
    }

    setErrors({});

    // Check for zodiac sign / date mismatch
    const mismatches = checkForMismatches();
    if (
      mismatches.length > 0 &&
      ((!mismatchResolutions.p1Choice && mismatches.some((m) => m.personIndex === 1)) ||
        (!mismatchResolutions.p2Choice && mismatches.some((m) => m.personIndex === 2)))
    ) {
      setSignMismatches(mismatches);
      return;
    }

    executeCalculation();
  };

  const executeCalculation = () => {
    setIsCalculating(true);
    setSignMismatches([]);

    setTimeout(() => {
      const useDerivedP1 = mismatchResolutions.p1Choice === 'derived';
      const useDerivedP2 = mismatchResolutions.p2Choice === 'derived';

      const calculated = calculateLoveCompatibility(person1, person2, {
        useDerivedSignForP1: useDerivedP1,
        useDerivedSignForP2: useDerivedP2
      });

      setResult(calculated);
      setIsCalculating(false);
      showToast('Compatibility calculation completed!', 'success');

      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }, 450);
  };

  const handleReset = () => {
    setPerson1({ fullName: '', dateOfBirth: '', timeOfBirth: '', zodiacSign: '' });
    setPerson2({ fullName: '', dateOfBirth: '', timeOfBirth: '', zodiacSign: '' });
    setResult(null);
    setErrors({});
    setSignMismatches([]);
    setMismatchResolutions({});
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShareResult = () => {
    if (!result) return;
    const textToCopy = `ASTRO MILAAN Love Compatibility Challenge: ${result.person1.name} (${result.person1.signName}) & ${result.person2.name} (${result.person2.signName}) - ${result.overallScore}% Compatibility! Love Energy: ${result.breakdown.loveEnergy.score}%, Communication: ${result.breakdown.communication.score}%, Emotional Bond: ${result.breakdown.emotionalBond.score}%.`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy);
      showToast('Compatibility summary copied to clipboard!', 'success');
    } else {
      showToast('Summary generated for sharing.', 'info');
    }
  };

  // Close modal on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setComingSoonGame(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="relative min-h-screen text-[#3A1408] overflow-x-hidden bg-[#FFF6DF]">
      {/* Background Illustration fixed behind content */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-40 mix-blend-multiply"
        style={{
          backgroundImage: `url(${GAMES_PAGE_BACKGROUND})`,
          backgroundPosition: 'center top'
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-16 lg:pb-24">
        
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-[#6B5748] mb-6 sm:mb-8 font-medium"
        >
          <button
            type="button"
            onClick={() => {
              setCurrentTab('astro_home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 text-[#6B2B12] hover:text-[#85420E] transition-colors cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
            <span>Home</span>
          </button>
          <span className="text-[#E9C77C]">/</span>
          <button
            type="button"
            onClick={() => {
              closeGame();
            }}
            className="text-[#6B2B12] hover:text-[#85420E] transition-colors cursor-pointer"
          >
            Games
          </button>
          <span className="text-[#E9C77C]">/</span>
          <span className="text-[#3A1408] font-semibold" aria-current="page">
            Love Compatibility Challenge
          </span>
        </nav>

        {/* HERO SECTION */}
        <section className="relative mb-10 sm:mb-14">
          {/* Subtle Decorative Celestial Art: Moon & Clouds (top right) */}
          <div className="hidden lg:block absolute -top-4 right-6 pointer-events-none select-none z-0">
            <svg className="w-24 h-24 text-[#EAA51A]/80 drop-shadow-xs" viewBox="0 0 100 100" fill="currentColor">
              <path d="M50 15C38 15 28 22 23 32C32 30 42 34 47 42C52 50 50 61 43 68C58 69 72 56 70 40C69 26 60 15 50 15Z" />
              <path d="M68 62C65 62 62 64 61 67C59 66 56 67 55 69C51 69 48 72 48 76C48 80 51 83 55 83H75C79 83 82 80 82 76C82 73 79 70 76 69C76 65 72 62 68 62Z" opacity="0.6" />
            </svg>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10 lg:gap-12 text-center md:text-left">
            {/* Left Hero Couple Zodiac Illustration */}
            <div className="shrink-0 w-44 sm:w-56 md:w-64 lg:w-72 aspect-square relative flex items-center justify-center">
              <img
                src={LOVE_COMPATIBILITY_ASSETS.heroCoupleIllustration}
                alt="Zodiac couple cosmic resonance"
                className="w-full h-full object-contain drop-shadow-[0_8px_24px_rgba(234,165,26,0.22)] select-none"
              />
            </div>

            {/* Right Hero Text */}
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2.5">
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6B2B12] tracking-tight leading-tight">
                  Love Compatibility Challenge
                </h1>

                {/* For fun & self-reflection badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#E9C77C] bg-[#FFFDF7] text-[#85420E] text-xs font-semibold shadow-2xs">
                  <svg className="w-3.5 h-3.5 text-[#EAA51A]" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M21 6H3C1.9 6 1 6.9 1 8V16C1 17.1 1.9 18 3 18H21C22.1 18 23 17.1 23 16V8C23 6.9 22.1 6 21 6ZM6 13H5V15H4V13H2V12H4V10H5V12H6V13ZM15.5 15C14.7 15 14 14.3 14 13.5C14 12.7 14.7 12 15.5 12C16.3 12 17 12.7 17 13.5C17 14.3 16.3 15 15.5 15ZM19.5 12C18.7 12 18 11.3 18 10.5C18 9.7 18.7 9 19.5 9C20.3 9 21 9.7 21 10.5C21 11.3 20.3 12 19.5 12Z" />
                  </svg>
                  <span>For fun & self-reflection</span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#6B5748] leading-relaxed font-normal">
                Two people. Two zodiac signs. A spark of the stars. Find out how your cosmic energies
                align and discover the potential of your connection in a fun and insightful way.
              </p>
            </div>
          </div>
        </section>

        {/* TWO-PERSON FORM PANEL */}
        <section ref={formRef} className="mb-12">
          <form
            onSubmit={handleCalculate}
            className="rounded-3xl bg-[#FFFDF7] border border-[#E9C77C] shadow-[0_8px_30px_rgba(133,66,14,0.06)] p-6 sm:p-8 lg:p-10 relative overflow-hidden"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 relative">
              
              {/* PERSON 1 COLUMN */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 pb-2 border-b border-[#F4E4C4]">
                  <div className="w-10 h-10 rounded-full bg-[#FFF7E8] border border-[#E9C77C] flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#6B2B12] leading-tight">
                      Person 1
                    </h2>
                    <p className="text-xs text-[#7A6352]">Fill in the details of the first person</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label
                      htmlFor="p1-fullname"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Full Name <span className="text-amber-700">*</span>
                    </label>
                    <input
                      id="p1-fullname"
                      type="text"
                      placeholder="Enter name"
                      value={person1.fullName}
                      onChange={(e) => {
                        setPerson1({ ...person1, fullName: e.target.value });
                        if (errors.person1Name) setErrors({ ...errors, person1Name: undefined });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] placeholder-[#9E8A78] outline-hidden transition-all"
                    />
                    {errors.person1Name && (
                      <p className="text-xs text-amber-800 mt-1 font-medium">{errors.person1Name}</p>
                    )}
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label
                      htmlFor="p1-dob"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Date of Birth <span className="text-amber-700">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="p1-dob"
                        type="text"
                        placeholder="DD/MM/YYYY"
                        value={person1.dateOfBirth}
                        onChange={(e) => handleDobChange(1, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] placeholder-[#9E8A78] outline-hidden transition-all pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (p1DateInputRef.current) {
                            if ('showPicker' in HTMLInputElement.prototype && typeof (p1DateInputRef.current as any).showPicker === 'function') {
                              (p1DateInputRef.current as any).showPicker();
                            } else {
                              p1DateInputRef.current.focus();
                            }
                          }
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#85420E] hover:text-[#54250C] transition-colors cursor-pointer"
                        aria-label="Pick date of birth"
                      >
                        <svg className="w-4 h-4 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                      </button>
                      <input
                        ref={p1DateInputRef}
                        type="date"
                        className="sr-only"
                        tabIndex={-1}
                        onChange={(e) => handleNativeDatePicked(1, e.target.value)}
                      />
                    </div>
                    {errors.person1Dob && (
                      <p className="text-xs text-amber-800 mt-1 font-medium">{errors.person1Dob}</p>
                    )}
                  </div>

                  {/* Time of Birth (Optional) */}
                  <div>
                    <label
                      htmlFor="p1-tob"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Time of Birth <span className="text-xs text-[#9E8A78] font-normal">(Optional)</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="p1-tob"
                        type="text"
                        placeholder="HH:MM AM/PM"
                        value={person1.timeOfBirth}
                        onChange={(e) => setPerson1({ ...person1, timeOfBirth: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] placeholder-[#9E8A78] outline-hidden transition-all pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (p1TimeInputRef.current) {
                            if ('showPicker' in HTMLInputElement.prototype && typeof (p1TimeInputRef.current as any).showPicker === 'function') {
                              (p1TimeInputRef.current as any).showPicker();
                            } else {
                              p1TimeInputRef.current.focus();
                            }
                          }
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#85420E] hover:text-[#54250C] transition-colors cursor-pointer"
                        aria-label="Pick time of birth"
                      >
                        <svg className="w-4 h-4 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                      </button>
                      <input
                        ref={p1TimeInputRef}
                        type="time"
                        className="sr-only"
                        tabIndex={-1}
                        onChange={(e) => handleNativeTimePicked(1, e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Zodiac Sign */}
                  <div>
                    <label
                      htmlFor="p1-zodiac"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Zodiac Sign
                    </label>
                    <select
                      id="p1-zodiac"
                      value={person1.zodiacSign || ''}
                      onChange={(e) =>
                        setPerson1({ ...person1, zodiacSign: (e.target.value as ZodiacSignSlug) || '' })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] outline-hidden transition-all"
                    >
                      <option value="">Select zodiac sign</option>
                      {ALL_ZODIAC_SLUGS.map((slug) => {
                        const meta = ZODIAC_EXTENDED_CATALOG[slug];
                        return (
                          <option key={slug} value={slug}>
                            {meta.glyph} {meta.name} ({meta.element})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>

              {/* VERTICAL DIVIDER WITH GOLD HEART (Desktop) / HORIZONTAL (Mobile) */}
              <div
                className="hidden lg:flex absolute left-1/2 top-0 bottom-0 -translate-x-1/2 flex-col items-center justify-center pointer-events-none"
                aria-hidden="true"
              >
                <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-[#E9C77C] to-transparent" />
                <div className="absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#FFFDF7] border border-[#E9C77C] flex items-center justify-center shadow-xs">
                  <svg className="w-4 h-4 text-[#EAA51A] fill-[#EAA51A]" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                </div>
              </div>

              {/* Mobile Heart Divider */}
              <div className="lg:hidden flex items-center justify-center my-2 relative" aria-hidden="true">
                <div className="w-full h-[1px] bg-[#E9C77C]" />
                <div className="absolute px-3 bg-[#FFFDF7]">
                  <svg className="w-4 h-4 text-[#EAA51A] fill-[#EAA51A]" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                </div>
              </div>

              {/* PERSON 2 COLUMN */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 pb-2 border-b border-[#F4E4C4]">
                  <div className="w-10 h-10 rounded-full bg-[#FFF7E8] border border-[#E9C77C] flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#6B2B12] leading-tight">
                      Person 2
                    </h2>
                    <p className="text-xs text-[#7A6352]">Fill in the details of the second person</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label
                      htmlFor="p2-fullname"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Full Name <span className="text-amber-700">*</span>
                    </label>
                    <input
                      id="p2-fullname"
                      type="text"
                      placeholder="Enter name"
                      value={person2.fullName}
                      onChange={(e) => {
                        setPerson2({ ...person2, fullName: e.target.value });
                        if (errors.person2Name) setErrors({ ...errors, person2Name: undefined });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] placeholder-[#9E8A78] outline-hidden transition-all"
                    />
                    {errors.person2Name && (
                      <p className="text-xs text-amber-800 mt-1 font-medium">{errors.person2Name}</p>
                    )}
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label
                      htmlFor="p2-dob"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Date of Birth <span className="text-amber-700">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="p2-dob"
                        type="text"
                        placeholder="DD/MM/YYYY"
                        value={person2.dateOfBirth}
                        onChange={(e) => handleDobChange(2, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] placeholder-[#9E8A78] outline-hidden transition-all pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (p2DateInputRef.current) {
                            if ('showPicker' in HTMLInputElement.prototype && typeof (p2DateInputRef.current as any).showPicker === 'function') {
                              (p2DateInputRef.current as any).showPicker();
                            } else {
                              p2DateInputRef.current.focus();
                            }
                          }
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#85420E] hover:text-[#54250C] transition-colors cursor-pointer"
                        aria-label="Pick date of birth"
                      >
                        <svg className="w-4 h-4 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                      </button>
                      <input
                        ref={p2DateInputRef}
                        type="date"
                        className="sr-only"
                        tabIndex={-1}
                        onChange={(e) => handleNativeDatePicked(2, e.target.value)}
                      />
                    </div>
                    {errors.person2Dob && (
                      <p className="text-xs text-amber-800 mt-1 font-medium">{errors.person2Dob}</p>
                    )}
                  </div>

                  {/* Time of Birth (Optional) */}
                  <div>
                    <label
                      htmlFor="p2-tob"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Time of Birth <span className="text-xs text-[#9E8A78] font-normal">(Optional)</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="p2-tob"
                        type="text"
                        placeholder="HH:MM AM/PM"
                        value={person2.timeOfBirth}
                        onChange={(e) => setPerson2({ ...person2, timeOfBirth: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] placeholder-[#9E8A78] outline-hidden transition-all pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (p2TimeInputRef.current) {
                            if ('showPicker' in HTMLInputElement.prototype && typeof (p2TimeInputRef.current as any).showPicker === 'function') {
                              (p2TimeInputRef.current as any).showPicker();
                            } else {
                              p2TimeInputRef.current.focus();
                            }
                          }
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#85420E] hover:text-[#54250C] transition-colors cursor-pointer"
                        aria-label="Pick time of birth"
                      >
                        <svg className="w-4 h-4 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                      </button>
                      <input
                        ref={p2TimeInputRef}
                        type="time"
                        className="sr-only"
                        tabIndex={-1}
                        onChange={(e) => handleNativeTimePicked(2, e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Zodiac Sign */}
                  <div>
                    <label
                      htmlFor="p2-zodiac"
                      className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                    >
                      Zodiac Sign
                    </label>
                    <select
                      id="p2-zodiac"
                      value={person2.zodiacSign || ''}
                      onChange={(e) =>
                        setPerson2({ ...person2, zodiacSign: (e.target.value as ZodiacSignSlug) || '' })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFCF5] border border-[#E9C77C] focus:border-[#EAA51A] focus:ring-2 focus:ring-[#FFC43D]/30 text-sm text-[#3A1408] outline-hidden transition-all"
                    >
                      <option value="">Select zodiac sign</option>
                      {ALL_ZODIAC_SLUGS.map((slug) => {
                        const meta = ZODIAC_EXTENDED_CATALOG[slug];
                        return (
                          <option key={slug} value={slug}>
                            {meta.glyph} {meta.name} ({meta.element})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Mismatch Warning Prompt if triggered */}
            {signMismatches.length > 0 && (
              <div className="mt-6 p-4 rounded-2xl bg-[#FFF5DC] border border-[#EAA51A] text-xs text-[#5C3008] space-y-3">
                <p className="font-semibold text-sm text-[#6B2B12] flex items-center gap-1.5">
                  <span>✦</span> Zodiac Sign Confirmation
                </p>
                {signMismatches.map((m) => {
                  const derivedMeta = ZODIAC_EXTENDED_CATALOG[m.derivedSign];
                  const selectedMeta = ZODIAC_EXTENDED_CATALOG[m.selectedSign];
                  const currentChoice =
                    m.personIndex === 1 ? mismatchResolutions.p1Choice : mismatchResolutions.p2Choice;

                  return (
                    <div
                      key={m.personIndex}
                      className="p-3 bg-white/70 rounded-xl border border-[#E9C77C] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <span className="font-bold">{m.personName}</span>: Date of birth corresponds to{' '}
                        <span className="font-bold text-[#85420E]">{derivedMeta.name}</span>, but{' '}
                        <span className="font-bold text-[#85420E]">{selectedMeta.name}</span> was selected.
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setMismatchResolutions((prev) =>
                              m.personIndex === 1
                                ? { ...prev, p1Choice: 'derived' }
                                : { ...prev, p2Choice: 'derived' }
                            );
                            if (m.personIndex === 1) {
                              setPerson1((p) => ({ ...p, zodiacSign: m.derivedSign }));
                            } else {
                              setPerson2((p) => ({ ...p, zodiacSign: m.derivedSign }));
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                            currentChoice === 'derived'
                              ? 'bg-[#EAA51A] text-white border-[#EAA51A]'
                              : 'bg-white border-[#E9C77C] text-[#6B2B12] hover:bg-[#FFF8E8]'
                          }`}
                        >
                          Use {derivedMeta.name} (from Date)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMismatchResolutions((prev) =>
                              m.personIndex === 1
                                ? { ...prev, p1Choice: 'selected' }
                                : { ...prev, p2Choice: 'selected' }
                            );
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                            currentChoice === 'selected'
                              ? 'bg-[#EAA51A] text-white border-[#EAA51A]'
                              : 'bg-white border-[#E9C77C] text-[#6B2B12] hover:bg-[#FFF8E8]'
                          }`}
                        >
                          Keep {selectedMeta.name}
                        </button>
                      </div>
                    </div>
                  );
                })}
                <div className="pt-2 text-right">
                  <button
                    type="button"
                    onClick={executeCalculation}
                    className="px-5 py-2 rounded-full bg-[#EAA51A] hover:bg-[#D99309] text-[#4A1F06] font-bold text-xs cursor-pointer shadow-xs"
                  >
                    Confirm & Calculate Compatibility →
                  </button>
                </div>
              </div>
            )}

            {/* Centered Check Compatibility Action Button */}
            <div className="mt-8 pt-4 flex flex-col items-center justify-center">
              <button
                type="submit"
                disabled={isCalculating}
                className="px-8 sm:px-10 py-3.5 rounded-full bg-gradient-to-r from-[#F6BE3D] to-[#E9A924] hover:from-[#F0B429] hover:to-[#DB9815] text-[#54250C] font-bold text-sm sm:text-base tracking-wide shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer active:scale-95 disabled:opacity-60"
              >
                <svg className="w-4 h-4 text-[#54250C] fill-[#54250C]" viewBox="0 0 24 24">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
                <span>
                  {isCalculating ? 'Aligning Cosmic Rhythms...' : 'Check Our Compatibility →'}
                </span>
              </button>

              {/* Privacy Note */}
              <div className="flex items-center gap-2 mt-4 text-xs text-[#7A6352] text-center">
                <svg className="w-3.5 h-3.5 text-[#EAA51A]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 8H17V6C17 3.24 14.76 1 12 1C9.24 1 7 3.24 7 6V8H6C4.9 8 4 8.9 4 10V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V10C20 8.9 19.1 8 18 8ZM12 17C10.9 17 10 16.1 10 15C10 13.9 10.9 13 12 13C13.1 13 14 13.9 14 15C14 16.1 13.1 17 12 17ZM9 8V6C9 4.34 10.34 3 12 3C13.66 3 15 4.34 15 6V8H9Z" />
                </svg>
                <span>
                  Your information is private and secure. We use it only to create your compatibility results.
                </span>
              </div>
            </div>
          </form>
        </section>

        {/* HOW IT WORKS STRIP */}
        <section className="mb-12">
          <div className="rounded-2xl bg-[#FFFDF7] border border-[#E9C77C] p-6 sm:p-7 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              
              {/* Left Label */}
              <div className="lg:col-span-3 lg:border-r lg:border-[#F4E4C4] lg:pr-6 text-center lg:text-left">
                <h2 className="font-serif text-2xl font-bold text-[#6B2B12] leading-tight">
                  How it works?
                </h2>
                <p className="text-xs text-[#7A6352] mt-1">
                  Get your love compatibility result in 3 simple steps.
                </p>
              </div>

              {/* 3 Steps */}
              <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-5 relative">
                
                {/* Step 1 */}
                <div className="flex items-start gap-3 relative">
                  <div className="w-8 h-8 rounded-full bg-[#EAA51A] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    1
                  </div>
                  <div className="pr-4">
                    <h3 className="font-semibold text-sm text-[#6B2B12] leading-tight">
                      Enter Details
                    </h3>
                    <p className="text-xs text-[#7A6352] mt-1 leading-snug">
                      Add your and your partner's date of birth (and time, if known).
                    </p>
                  </div>
                  <div className="hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 text-[#EAA51A] font-bold text-base" aria-hidden="true">
                    ›
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-3 relative">
                  <div className="w-8 h-8 rounded-full bg-[#EAA51A] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    2
                  </div>
                  <div className="pr-4">
                    <h3 className="font-semibold text-sm text-[#6B2B12] leading-tight">
                      We Analyze
                    </h3>
                    <p className="text-xs text-[#7A6352] mt-1 leading-snug">
                      Our astrology system compares your zodiac energies.
                    </p>
                  </div>
                  <div className="hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 text-[#EAA51A] font-bold text-base" aria-hidden="true">
                    ›
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EAA51A] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    3
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-[#6B2B12] leading-tight">
                      See Your Result
                    </h3>
                    <p className="text-xs text-[#7A6352] mt-1 leading-snug">
                      Get a fun compatibility score with key insights.
                    </p>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </section>

        {/* COMPATIBILITY RESULT PANEL */}
        <section ref={resultRef} className="mb-14">
          {!result ? (
            /* INITIAL LOCKED / PLACEHOLDER STATE (Exact match to screenshot) */
            <div className="rounded-3xl bg-[#FFFDF7] border border-[#E9C77C] p-6 sm:p-8 lg:p-10 shadow-[0_8px_30px_rgba(133,66,14,0.06)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                
                {/* Left Locked Dial Artwork */}
                <div className="lg:col-span-3 flex justify-center">
                  <div className="w-36 sm:w-44 aspect-square relative flex items-center justify-center">
                    <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-sm select-none" fill="none">
                      {/* Outer subtle radial glow ring */}
                      <circle cx="80" cy="80" r="74" stroke="#E9C77C" strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
                      <circle cx="80" cy="80" r="66" stroke="#EAA51A" strokeWidth="1.5" strokeOpacity="0.4" />
                      
                      {/* Sunburst radial tick marks */}
                      {Array.from({ length: 24 }).map((_, i) => {
                        const angle = (i * 15 * Math.PI) / 180;
                        const x1 = 80 + 58 * Math.cos(angle);
                        const y1 = 80 + 58 * Math.sin(angle);
                        const x2 = 80 + 64 * Math.cos(angle);
                        const y2 = 80 + 64 * Math.sin(angle);
                        return (
                          <line
                            key={i}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="#EAA51A"
                            strokeWidth={i % 2 === 0 ? "1.5" : "0.8"}
                            strokeOpacity={i % 2 === 0 ? "0.9" : "0.5"}
                          />
                        );
                      })}

                      {/* Inner gradient dial */}
                      <circle cx="80" cy="80" r="54" fill="url(#lockedDialGrad)" stroke="#EAA51A" strokeWidth="2" />
                      <circle cx="80" cy="80" r="48" stroke="#E9C77C" strokeWidth="1" strokeDasharray="3 3" opacity="0.8" />
                      
                      <defs>
                        <radialGradient id="lockedDialGrad" cx="50%" cy="50%" r="50%">
                          <stop offset="0%" stopColor="#FFF9EC" />
                          <stop offset="70%" stopColor="#FFF1D1" />
                          <stop offset="100%" stopColor="#FFE4A0" />
                        </radialGradient>
                      </defs>

                      {/* Lock Icon and ??% text */}
                      <g transform="translate(73, 50)">
                        <path d="M11 6H10V4C10 2.34 8.66 1 7 1C5.34 1 4 2.34 4 4V6H3C2.45 6 2 6.45 2 7V13C2 13.55 2.45 14 3 14H11C11.55 14 12 13.55 12 13V7C12 6.45 11.55 6 11 6ZM7 11C6.45 11 6 10.55 6 10C6 9.45 6.45 9 7 9C7.55 9 8 9.45 8 10C8 10.55 7.55 11 7 11ZM5.5 6V4C5.5 3.17 6.17 2.5 7 2.5C7.83 2.5 8.5 3.17 8.5 4V6H5.5Z" fill="#85420E" />
                      </g>
                      <text x="80" y="88" textAnchor="middle" fill="#6B2B12" fontFamily="serif" fontSize="22" fontWeight="bold">
                        ??%
                      </text>
                    </svg>
                  </div>
                </div>

                {/* Center Text */}
                <div className="lg:col-span-5 text-center lg:text-left">
                  <span className="inline-block text-[11px] font-bold tracking-widest text-[#B87C18] uppercase mb-1">
                    YOUR COMPATIBILITY RESULT
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#6B2B12] leading-snug">
                    Your result appears here
                  </h2>
                  <p className="text-xs sm:text-sm text-[#7A6352] mt-2 leading-relaxed max-w-md mx-auto lg:mx-0">
                    Discover how well your stars align! Enter the details above to reveal your unique love
                    compatibility insights.
                  </p>
                </div>

                {/* Right 3 Locked Cards */}
                <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-3">
                  
                  {/* Locked Love Energy */}
                  <div className="rounded-2xl bg-[#FFF9EC] border border-[#F2DEB6] p-4 text-center flex flex-col items-center justify-center relative">
                    <div className="relative mb-2">
                      <div className="w-10 h-10 rounded-full bg-[#FFF1D1] flex items-center justify-center">
                        <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                      </div>
                      <span className="absolute -top-1 -right-1 text-[10px]" aria-label="locked">🔒</span>
                    </div>
                    <span className="text-xs font-semibold text-[#6B2B12] block">Love Energy</span>
                    <span className="text-sm font-bold text-[#A89280] tracking-widest mt-1 block">——</span>
                  </div>

                  {/* Locked Communication */}
                  <div className="rounded-2xl bg-[#FFF9EC] border border-[#F2DEB6] p-4 text-center flex flex-col items-center justify-center relative">
                    <div className="relative mb-2">
                      <div className="w-10 h-10 rounded-full bg-[#FFF1D1] flex items-center justify-center">
                        <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                      </div>
                      <span className="absolute -top-1 -right-1 text-[10px]" aria-label="locked">🔒</span>
                    </div>
                    <span className="text-xs font-semibold text-[#6B2B12] block">Communication</span>
                    <span className="text-sm font-bold text-[#A89280] tracking-widest mt-1 block">——</span>
                  </div>

                  {/* Locked Emotional Bond */}
                  <div className="rounded-2xl bg-[#FFF9EC] border border-[#F2DEB6] p-4 text-center flex flex-col items-center justify-center relative">
                    <div className="relative mb-2">
                      <div className="w-10 h-10 rounded-full bg-[#FFF1D1] flex items-center justify-center">
                        <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      </div>
                      <span className="absolute -top-1 -right-1 text-[10px]" aria-label="locked">🔒</span>
                    </div>
                    <span className="text-xs font-semibold text-[#6B2B12] block">Emotional Bond</span>
                    <span className="text-sm font-bold text-[#A89280] tracking-widest mt-1 block">——</span>
                  </div>

                </div>

              </div>
            </div>
          ) : (
            /* COMPLETED RESULT STATE */
            <div className="rounded-3xl bg-[#FFFDF7] border-2 border-[#EAA51A] p-6 sm:p-8 lg:p-10 shadow-[0_12px_40px_rgba(234,165,26,0.14)] animate-in fade-in zoom-in-95 duration-300">
              
              {/* Header result row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-[#F4E4C4]">
                
                {/* Large Result Score Dial */}
                <div className="lg:col-span-3 flex flex-col items-center justify-center">
                  <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-tr from-[#FFF3D1] via-[#FFF9EC] to-[#FFEEC2] border-4 border-[#EAA51A] flex flex-col items-center justify-center shadow-inner">
                    <span className="text-[10px] font-bold tracking-wider text-[#85420E] uppercase mb-0.5">
                      Overall Match
                    </span>
                    <span className="font-serif text-4xl sm:text-5xl font-extrabold text-[#6B2B12] tracking-tight">
                      {result.overallScore}%
                    </span>
                    <div className="flex items-center gap-1 mt-1 text-[#EAA51A] text-xs">
                      <span>✦</span>
                      <span>✦</span>
                      <span>✦</span>
                    </div>
                  </div>
                </div>

                {/* Narrative Summary */}
                <div className="lg:col-span-9 text-center lg:text-left space-y-3">
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#B87C18]">
                      YOUR COMPATIBILITY RESULT
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFF3D1] border border-[#E9C77C] text-[11px] font-semibold text-[#85420E]">
                      ✦ For fun & self-reflection
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#6B2B12] leading-tight">
                    {result.headline}
                  </h2>

                  <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed">
                    {result.summary}
                  </p>

                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1 text-xs text-[#7A6352]">
                    <span className="px-3 py-1 rounded-lg bg-[#FFF8E8] border border-[#F2DEB6]">
                      {result.person1.name}: <strong>{result.person1.signName}</strong> ({result.person1.element} / {result.person1.modality})
                    </span>
                    <span className="text-[#EAA51A] font-bold">♥</span>
                    <span className="px-3 py-1 rounded-lg bg-[#FFF8E8] border border-[#F2DEB6]">
                      {result.person2.name}: <strong>{result.person2.signName}</strong> ({result.person2.element} / {result.person2.modality})
                    </span>
                  </div>
                </div>

              </div>

              {/* 3 Insight Cards Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">
                
                {/* 1. Love Energy Card */}
                <div className="rounded-2xl bg-[#FFF9EC] border border-[#E9C77C] p-5 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#FFF1D1] border border-[#E9C77C] flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                          </svg>
                        </div>
                        <h3 className="font-serif text-base font-bold text-[#6B2B12]">
                          Love Energy
                        </h3>
                      </div>
                      <span className="font-serif text-2xl font-bold text-[#EAA51A]">
                        {result.breakdown.loveEnergy.score}%
                      </span>
                    </div>

                    <div className="w-full bg-[#F4E4C4] h-2 rounded-full overflow-hidden mb-3">
                      <div
                        className="bg-gradient-to-r from-[#FFC43D] to-[#EAA51A] h-full rounded-full transition-all duration-700"
                        style={{ width: `${result.breakdown.loveEnergy.score}%` }}
                      />
                    </div>

                    <p className="text-xs text-[#6B5748] leading-relaxed">
                      {result.breakdown.loveEnergy.explanation}
                    </p>
                  </div>
                </div>

                {/* 2. Communication Card */}
                <div className="rounded-2xl bg-[#FFF9EC] border border-[#E9C77C] p-5 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#FFF1D1] border border-[#E9C77C] flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                          </svg>
                        </div>
                        <h3 className="font-serif text-base font-bold text-[#6B2B12]">
                          Communication
                        </h3>
                      </div>
                      <span className="font-serif text-2xl font-bold text-[#EAA51A]">
                        {result.breakdown.communication.score}%
                      </span>
                    </div>

                    <div className="w-full bg-[#F4E4C4] h-2 rounded-full overflow-hidden mb-3">
                      <div
                        className="bg-gradient-to-r from-[#FFC43D] to-[#EAA51A] h-full rounded-full transition-all duration-700"
                        style={{ width: `${result.breakdown.communication.score}%` }}
                      />
                    </div>

                    <p className="text-xs text-[#6B5748] leading-relaxed">
                      {result.breakdown.communication.explanation}
                    </p>
                  </div>
                </div>

                {/* 3. Emotional Bond Card */}
                <div className="rounded-2xl bg-[#FFF9EC] border border-[#E9C77C] p-5 flex flex-col justify-between shadow-2xs hover:shadow-xs transition-shadow">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#FFF1D1] border border-[#E9C77C] flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-[#85420E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                          </svg>
                        </div>
                        <h3 className="font-serif text-base font-bold text-[#6B2B12]">
                          Emotional Bond
                        </h3>
                      </div>
                      <span className="font-serif text-2xl font-bold text-[#EAA51A]">
                        {result.breakdown.emotionalBond.score}%
                      </span>
                    </div>

                    <div className="w-full bg-[#F4E4C4] h-2 rounded-full overflow-hidden mb-3">
                      <div
                        className="bg-gradient-to-r from-[#FFC43D] to-[#EAA51A] h-full rounded-full transition-all duration-700"
                        style={{ width: `${result.breakdown.emotionalBond.score}%` }}
                      />
                    </div>

                    <p className="text-xs text-[#6B5748] leading-relaxed">
                      {result.breakdown.emotionalBond.explanation}
                    </p>
                  </div>
                </div>

              </div>

              {/* Bottom Actions Row */}
              <div className="mt-8 pt-5 border-t border-[#F4E4C4] flex flex-wrap items-center justify-between gap-4">
                <p className="text-[11px] text-[#8C7665] italic">
                  * Astrological compatibility assessment is designed for entertainment and personal reflection.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleShareResult}
                    className="px-4 py-2 rounded-full border border-[#E9C77C] bg-white hover:bg-[#FFF7E8] text-[#6B2B12] text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
                  >
                    Share Result ✦
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-2 rounded-full bg-[#EAA51A] hover:bg-[#D99309] text-[#4A1F06] text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                  >
                    Test Another Couple ↺
                  </button>
                </div>
              </div>

            </div>
          )}
        </section>

        {/* EXPLORE MORE ASTRO GAMES */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#6B2B12]">
              Explore more Astro Games
            </h2>
            <button
              type="button"
              onClick={() => {
                closeGame();
              }}
              className="text-xs sm:text-sm font-semibold text-[#85420E] hover:text-[#54250C] transition-colors cursor-pointer flex items-center gap-1"
            >
              <span>View All Games</span>
              <span className="text-sm font-bold">→</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {RELATED_GAMES.map((game) => (
              <div
                key={game.id}
                className="rounded-2xl bg-[#FFFDF7] border border-[#E9C77C] p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-300 flex items-center gap-4"
              >
                {/* Thumbnail */}
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 bg-[#FFF7E8] border border-[#F2DEB6] flex items-center justify-center">
                  <img
                    src={game.thumbnail}
                    alt={game.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>

                {/* Details & Button */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-serif text-base font-bold text-[#6B2B12] truncate">
                    {game.title}
                  </h3>
                  <p className="text-xs text-[#7A6352] line-clamp-2 mt-1 leading-snug">
                    {game.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => setComingSoonGame(game)}
                    className="mt-3 inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F6BE3D] to-[#E9A924] hover:from-[#F0B429] hover:to-[#DB9815] text-[#54250C] font-bold text-xs shadow-2xs hover:shadow-xs transition-colors cursor-pointer"
                  >
                    <span>Play Now</span>
                    <span className="text-xs">→</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>

      {/* GAME COMING SOON MODAL */}
      {comingSoonGame && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setComingSoonGame(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#FFF7E8] border-2 border-[#E7A92E] p-6 shadow-2xl text-center relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setComingSoonGame(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#FFF3D1] border border-[#E7A92E]/40 text-[#5C3008] hover:bg-[#FFE5A3] flex items-center justify-center text-sm font-bold cursor-pointer transition-colors"
              aria-label="Close dialog"
            >
              ✕
            </button>

            <div className="w-20 h-20 mx-auto rounded-full bg-[#FFF3D1] border-2 border-[#E7A92E] flex items-center justify-center text-[#85420E] text-3xl shadow-inner mb-4 overflow-hidden">
              <img
                src={comingSoonGame.thumbnail}
                alt={comingSoonGame.title}
                className="w-full h-full object-cover"
              />
            </div>

            <span className="inline-block px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[11px] font-bold text-[#85420E] uppercase tracking-wider mb-2">
              Game Coming Soon ✦
            </span>

            <h3 id="game-modal-title" className="font-serif text-xl sm:text-2xl font-bold text-[#3B190C] mb-2">
              {comingSoonGame.title}
            </h3>

            <p className="text-xs sm:text-sm text-[#5B3E31] leading-relaxed mb-4">
              {comingSoonGame.description}
            </p>

            <div className="bg-[#FAF4E6] border border-[#E8D1A0] rounded-xl p-3 text-xs text-[#695347] mb-5 space-y-1">
              <p className="font-semibold text-[#4A2612]">
                Our scholars and game designers are crafting this interactive experience.
              </p>
              <p className="text-[11px] text-[#7E6554] font-mono">
                Assigned Route: {comingSoonGame.route}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setComingSoonGame(null)}
              className="w-full py-2.5 px-6 rounded-full bg-gradient-to-r from-[#F6BE3D] to-[#E9A924] hover:from-[#F0B429] hover:to-[#DB9815] text-[#341707] font-bold text-xs sm:text-sm tracking-wide shadow-xs hover:shadow-sm transition-colors cursor-pointer"
            >
              Continue Playing →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
