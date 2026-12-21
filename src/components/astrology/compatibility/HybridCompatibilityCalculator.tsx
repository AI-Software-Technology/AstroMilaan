/**
 * ASTRO MILAAN — Hybrid Zodiac Compatibility Calculator
 *
 * Level 1: Instant Sun Sign Compatibility (Your Sign + Partner's Sign -> /compatibility/:s1/:s2)
 *          Works immediately with zero login, zero registration, and zero birth details.
 *
 * Level 2: Optional "Get More Personalized Vedic Compatibility Insights"
 *          Reuses existing `/api/kundli/cities` autocomplete and Free Kundli engine
 *          (`/api/kundli/calculate`) with strict unknown birth time safeguards.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { ZodiacSignSlug } from '../../../types';
import {
  ZODIAC_COMPATIBILITY_PROFILES,
  isCompatibilityZodiacSlug,
} from '../../../data/zodiacCompatibilityData';
import {
  PartnerBirthInput,
  PartnerValidationErrors,
  MatchingCityOption,
  VedicCompatibilityInsightsReport,
  createEmptyVedicBirthInput,
  validateOptionalVedicBirthInput,
  searchMatchingCities,
  computePersonalizedVedicInsights,
} from '../../../utils/vedicCompatibilityInsights';

const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Kathmandu',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'America/Toronto',
  'Australia/Sydney',
  'UTC',
];

const VedicBirthSubForm: React.FC<{
  title: string;
  idPrefix: string;
  value: PartnerBirthInput;
  errors: PartnerValidationErrors;
  onChange: (next: PartnerBirthInput) => void;
}> = ({ title, idPrefix, value, errors, onChange }) => {
  const [cityQuery, setCityQuery] = useState(value.place);
  const [cityOptions, setCityOptions] = useState<MatchingCityOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCityQuery(value.place);
  }, [value.place]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const q = cityQuery.trim();
    if (!dropdownOpen || q.length < 2) {
      setCityOptions([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchMatchingCities(q);
        if (!cancelled) setCityOptions(results.slice(0, 8));
      } catch {
        if (!cancelled) setCityOptions([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cityQuery, dropdownOpen]);

  const handleSelectCity = (city: MatchingCityOption) => {
    setCityQuery(city.name);
    setDropdownOpen(false);
    onChange({
      ...value,
      place: city.name,
      state: city.state || '',
      country: city.country || '',
      lat: String(city.lat),
      lng: String(city.lng),
      timezoneId: city.timezoneId || value.timezoneId || 'Asia/Kolkata',
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[#FFFDF7] border border-[#F0D9A3] space-y-3.5">
      <h4 className="text-sm font-serif font-bold text-[#6B2B12]">{title}</h4>

      <div>
        <label
          htmlFor={`${idPrefix}-name`}
          className="block text-xs font-medium text-[#5C4030] mb-1"
        >
          Full Name (optional)
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          value={value.fullName}
          onChange={e => onChange({ ...value, fullName: e.target.value })}
          placeholder="e.g., Aarav Sharma"
          className="w-full px-3 py-2 text-sm rounded-lg bg-white border border-[#E5CFA0] text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor={`${idPrefix}-dob`}
            className="block text-xs font-medium text-[#5C4030] mb-1"
          >
            Date of Birth *
          </label>
          <input
            id={`${idPrefix}-dob`}
            type="date"
            value={value.dob}
            onChange={e => onChange({ ...value, dob: e.target.value })}
            className={`w-full px-3 py-2 text-sm rounded-lg bg-white border text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
              errors.dob ? 'border-red-500' : 'border-[#E5CFA0]'
            }`}
          />
          {errors.dob && (
            <p className="mt-1 text-xs text-red-700" role="alert">
              {errors.dob}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-tob`}
            className="block text-xs font-medium text-[#5C4030] mb-1"
          >
            Birth Time {value.timeUnknown ? '(Unknown)' : '*'}
          </label>
          <input
            id={`${idPrefix}-tob`}
            type="time"
            value={value.timeUnknown ? '' : value.tob}
            disabled={value.timeUnknown}
            onChange={e => onChange({ ...value, tob: e.target.value })}
            className={`w-full px-3 py-2 text-sm rounded-lg border text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
              value.timeUnknown
                ? 'bg-[#F8F1E1] border-[#E5CFA0] text-[#8E6A4E] cursor-not-allowed'
                : errors.tob
                ? 'bg-white border-red-500'
                : 'bg-white border-[#E5CFA0]'
            }`}
          />
          {errors.tob && !value.timeUnknown && (
            <p className="mt-1 text-xs text-red-700" role="alert">
              {errors.tob}
            </p>
          )}
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-[#5C4030] cursor-pointer select-none">
        <input
          id={`${idPrefix}-time-unknown`}
          type="checkbox"
          checked={value.timeUnknown}
          onChange={e =>
            onChange({
              ...value,
              timeUnknown: e.target.checked,
              tob: e.target.checked ? '' : value.tob,
            })
          }
          className="w-4 h-4 rounded border-[#D4B06A] accent-[#6B2B12] cursor-pointer"
        />
        <span>Birth time is unknown (withholds Ascendant, houses &amp; D9 Navamsa)</span>
      </label>

      <div ref={wrapperRef} className="relative">
        <label
          htmlFor={`${idPrefix}-city`}
          className="block text-xs font-medium text-[#5C4030] mb-1"
        >
          Birth City / Place *
        </label>
        <div className="relative">
          <MapPin
            className="w-4 h-4 text-[#9A6B2F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={`${idPrefix}-city`}
            type="text"
            autoComplete="off"
            value={cityQuery}
            onFocus={() => setDropdownOpen(true)}
            onChange={e => {
              const txt = e.target.value;
              setCityQuery(txt);
              setDropdownOpen(true);
              onChange({
                ...value,
                place: txt,
                lat: '',
                lng: '',
              });
            }}
            placeholder="Search city (e.g., New Delhi, Mumbai, London)"
            className={`w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-white border text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
              errors.place || errors.lat || errors.lng ? 'border-red-500' : 'border-[#E5CFA0]'
            }`}
          />
        </div>

        {dropdownOpen && (searching || cityOptions.length > 0) && (
          <div className="absolute z-30 mt-1 w-full rounded-xl bg-white border border-[#E5CFA0] shadow-lg max-h-52 overflow-y-auto">
            {searching ? (
              <div className="px-3 py-2.5 text-xs text-[#7A543E] flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Searching cities...
              </div>
            ) : (
              cityOptions.map(city => (
                <button
                  key={`${city.name}-${city.state}-${city.lat}-${city.lng}`}
                  type="button"
                  onClick={() => handleSelectCity(city)}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-[#FFF6DF] transition-colors border-b last:border-b-0 border-[#F5E6C3] cursor-pointer"
                >
                  <div className="font-semibold text-[#6B2B12]">
                    {city.name}
                    {city.state ? `, ${city.state}` : ''}
                    {city.country ? `, ${city.country}` : ''}
                  </div>
                  <div className="text-[11px] text-[#8E6A4E] tabular-nums">
                    {city.lat.toFixed(3)}°, {city.lng.toFixed(3)}° · {city.timezoneId}
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {value.lat.trim() !== '' &&
          value.lng.trim() !== '' &&
          Number.isFinite(Number(value.lat)) &&
          Number.isFinite(Number(value.lng)) && (
            <p className="mt-1 text-[11px] text-emerald-800 flex items-center gap-1 tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Coordinates locked: {Number(value.lat).toFixed(4)}°, {Number(value.lng).toFixed(4)}° (
              {value.timezoneId})
            </p>
          )}
        {(errors.place || errors.lat || errors.lng) && (
          <p className="mt-1 text-xs text-red-700" role="alert">
            {errors.place || errors.lat || errors.lng}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-tz`}
          className="block text-xs font-medium text-[#5C4030] mb-1"
        >
          Timezone (IANA)
        </label>
        <select
          id={`${idPrefix}-tz`}
          value={value.timezoneId}
          onChange={e => onChange({ ...value, timezoneId: e.target.value })}
          className="w-full px-3 py-2 text-sm rounded-lg bg-white border border-[#E5CFA0] text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
        >
          {!COMMON_TIMEZONES.includes(value.timezoneId) && value.timezoneId && (
            <option value={value.timezoneId}>{value.timezoneId}</option>
          )}
          {COMMON_TIMEZONES.map(tz => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export interface HybridCompatibilityCalculatorProps {
  heading?: string;
  subheading?: string;
  defaultSign1?: ZodiacSignSlug | '';
  defaultSign2?: ZodiacSignSlug | '';
  vedicOnlyMode?: boolean;
  defaultVedicExpanded?: boolean;
  onNavigatePair: (sign1: ZodiacSignSlug, sign2: ZodiacSignSlug) => void;
  onVedicInsightsReady: (
    insights: VedicCompatibilityInsightsReport,
    inputs: { person1: PartnerBirthInput; person2: PartnerBirthInput }
  ) => void;
  initialVedicInputs?: { person1: PartnerBirthInput; person2: PartnerBirthInput } | null;
}

export const HybridCompatibilityCalculator: React.FC<HybridCompatibilityCalculatorProps> = ({
  heading = 'Are You Compatible?',
  subheading = 'Choose both zodiac signs for instant Sun Sign compatibility, or optionally add birth details for Vedic Moon and planetary insights.',
  defaultSign1 = '',
  defaultSign2 = '',
  vedicOnlyMode = false,
  defaultVedicExpanded = false,
  onNavigatePair,
  onVedicInsightsReady,
  initialVedicInputs,
}) => {
  const [sign1, setSign1] = useState<ZodiacSignSlug | ''>(defaultSign1);
  const [sign2, setSign2] = useState<ZodiacSignSlug | ''>(defaultSign2);
  const [sunError, setSunError] = useState<string | null>(null);

  // Level 2 optional Vedic state
  const [vedicExpanded, setVedicExpanded] = useState<boolean>(
    vedicOnlyMode || defaultVedicExpanded
  );
  const [person1, setPerson1] = useState<PartnerBirthInput>(
    () => initialVedicInputs?.person1 ?? createEmptyVedicBirthInput()
  );
  const [person2, setPerson2] = useState<PartnerBirthInput>(
    () => initialVedicInputs?.person2 ?? createEmptyVedicBirthInput()
  );
  const [p1Errors, setP1Errors] = useState<PartnerValidationErrors>({});
  const [p2Errors, setP2Errors] = useState<PartnerValidationErrors>({});
  const [vedicLoading, setVedicLoading] = useState(false);
  const [vedicApiError, setVedicApiError] = useState<string | null>(null);

  useEffect(() => {
    setSign1(defaultSign1);
  }, [defaultSign1]);

  useEffect(() => {
    setSign2(defaultSign2);
  }, [defaultSign2]);

  const handleSwapSigns = () => {
    setSign1(sign2);
    setSign2(sign1);
    setSunError(null);
  };

  const handleSubmitSunSigns = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCompatibilityZodiacSlug(sign1) || !isCompatibilityZodiacSlug(sign2)) {
      setSunError('Please select both Your Sign and Partner’s Sign to check compatibility.');
      return;
    }
    setSunError(null);
    onNavigatePair(sign1, sign2);
  };

  const handleCalculateVedic = async (e: React.FormEvent) => {
    e.preventDefault();
    setVedicApiError(null);

    if (!vedicOnlyMode && (!isCompatibilityZodiacSlug(sign1) || !isCompatibilityZodiacSlug(sign2))) {
      setSunError('Please select both zodiac signs above so we can open your combined result page.');
      return;
    }

    const e1 = validateOptionalVedicBirthInput(person1);
    const e2 = validateOptionalVedicBirthInput(person2);
    setP1Errors(e1);
    setP2Errors(e2);

    if (Object.keys(e1).length > 0 || Object.keys(e2).length > 0) {
      setVedicApiError(
        'Please complete Date of Birth, Birth City (select from suggestions for coordinates), and Birth Time (or check Birth Time Unknown) for both people.'
      );
      return;
    }

    setVedicLoading(true);
    try {
      const report = await computePersonalizedVedicInsights(person1, person2);
      onVedicInsightsReady(report, { person1, person2 });
      if (!vedicOnlyMode && isCompatibilityZodiacSlug(sign1) && isCompatibilityZodiacSlug(sign2)) {
        onNavigatePair(sign1, sign2);
      }
    } catch (err) {
      setVedicApiError(
        err instanceof Error
          ? err.message
          : 'Unable to calculate Vedic insights right now. Please verify birth details and retry.'
      );
    } finally {
      setVedicLoading(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-5 sm:p-7 space-y-6">
      {!vedicOnlyMode && (
        <div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12]">{heading}</h2>
          <p className="mt-1 text-sm text-[#6E4D3B]">{subheading}</p>

          <form onSubmit={handleSubmitSunSigns} className="mt-5 space-y-4" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
              <div>
                <label
                  htmlFor="compat-your-sign"
                  className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                >
                  Your Sign
                </label>
                <select
                  id="compat-your-sign"
                  value={sign1}
                  onChange={e => {
                    setSign1(e.target.value as ZodiacSignSlug | '');
                    setSunError(null);
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#E5CFA0] text-sm font-medium text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                >
                  <option value="">Select Your Zodiac Sign</option>
                  {ZODIAC_COMPATIBILITY_PROFILES.map(s => (
                    <option key={s.slug} value={s.slug}>
                      {s.symbol} {s.name} ({s.shortDateRange})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleSwapSigns}
                  title="Swap signs"
                  aria-label="Swap Your Sign and Partner's Sign"
                  className="h-11 w-11 rounded-xl border border-[#E5CFA0] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-[#6B2B12] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
                >
                  <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="compat-partner-sign"
                  className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                >
                  Partner&apos;s Sign
                </label>
                <select
                  id="compat-partner-sign"
                  value={sign2}
                  onChange={e => {
                    setSign2(e.target.value as ZodiacSignSlug | '');
                    setSunError(null);
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#E5CFA0] text-sm font-medium text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                >
                  <option value="">Select Partner&apos;s Zodiac Sign</option>
                  {ZODIAC_COMPATIBILITY_PROFILES.map(s => (
                    <option key={s.slug} value={s.slug}>
                      {s.symbol} {s.name} ({s.shortDateRange})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {sunError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{sunError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#7A543E]">
                Instant Sun Sign Compatibility · No login or birth details required
              </p>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                Check Compatibility
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Level 2: Optional Personalized Vedic Insights */}
      <div className={vedicOnlyMode ? '' : 'pt-5 border-t border-[#F0D9A3]'}>
        {!vedicOnlyMode ? (
          <button
            type="button"
            aria-expanded={vedicExpanded}
            onClick={() => setVedicExpanded(prev => !prev)}
            className="w-full flex items-center justify-between gap-3 text-left py-1.5 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded-lg"
          >
            <div>
              <span className="text-sm sm:text-base font-serif font-bold text-[#6B2B12] group-hover:text-[#9A4218] transition-colors">
                Get More Personalized Vedic Compatibility Insights (Optional)
              </span>
              <p className="text-xs text-[#7A543E] mt-0.5">
                Add birth dates, places, and optional birth times to view sidereal Moon Sign, Venus/Mars/Mercury/Jupiter placements, and chart insights powered by ASTRO MILAAN&apos;s Free Kundli engine.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B2B12] shrink-0 whitespace-nowrap">
              {vedicExpanded ? 'Hide' : 'Add Birth Details'}
              {vedicExpanded ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>
        ) : (
          <div className="mb-4">
            <h3 className="text-lg font-serif font-bold text-[#6B2B12]">
              Get More Personalized Vedic Compatibility Insights
            </h3>
            <p className="text-xs sm:text-sm text-[#6E4D3B] mt-1">
              Optional sidereal Vedic analysis calculated separately via ASTRO MILAAN&apos;s Free Kundli engine. Birth details are processed statelessly and never stored.
            </p>
          </div>
        )}

        {vedicExpanded && (
          <form onSubmit={handleCalculateVedic} className="mt-4 space-y-4" noValidate>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <VedicBirthSubForm
                title="Person 1 Birth Details"
                idPrefix="vedic-p1"
                value={person1}
                errors={p1Errors}
                onChange={next => {
                  setPerson1(next);
                  setP1Errors({});
                }}
              />
              <VedicBirthSubForm
                title="Person 2 Birth Details"
                idPrefix="vedic-p2"
                value={person2}
                errors={p2Errors}
                onChange={next => {
                  setPerson2(next);
                  setP2Errors({});
                }}
              />
            </div>

            {vedicApiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{vedicApiError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#7A543E]">
                Lahiri Chitrapaksha Sidereal Ephemeris · Kept separate from Sun Sign score
              </p>
              <button
                type="submit"
                disabled={vedicLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] disabled:opacity-60 text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                {vedicLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Calculating Vedic Insights...
                  </>
                ) : (
                  <>
                    Calculate Vedic Insights
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
