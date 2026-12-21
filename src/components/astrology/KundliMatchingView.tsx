import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Sparkles,
  Heart,
  MapPin,
  Clock,
  Calendar,
  User,
  Download,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  Info,
  Compass,
  ShieldCheck,
  BookOpen,
  ArrowRight,
  MessageCircle,
  Scale,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getAstroSubPageBySlug } from '../../data/astrologyNavData';
import {
  KundliMatchingReport,
  MatchingCityOption,
  PartnerBirthInput,
  PartnerValidationErrors,
  StatusTone,
  DEFAULT_GROOM_INPUT,
  DEFAULT_BRIDE_INPUT,
  validatePartnerBirthInput,
  isPartnerInputValid,
  calculateKundliMatchingReport,
  fetchKundliMatchingPdf,
  searchMatchingCities,
  buildMatchingCardViewModels,
} from '../../services/kundliMatchingService';
import { KundliChartSvg } from './KundliChartSvg';
import {
  HOW_IT_WORKS_STEPS,
  ASHTAKOOTA_SUMMARY_TABLE,
  EIGHT_KOOTAS_DETAIL,
  DOSHAS_GUIDE,
  SCORE_BANDS_GUIDE,
  WHY_CHOOSE_ASTRO_MILAAN,
  HOW_ASTRO_MILAAN_DIFFERENT,
  KUNDLI_MATCHING_FAQS,
} from '../../data/kundliMatchingContent';
import {
  getMatchingUiCopy,
  localizeKootaLevel,
  localizeDoshaStatus,
  localizeGender,
  localizeScoreBandLabel,
} from '../../utils/kundli/matchingLocalization';
const kundliMatchingHeroImg = '/images/kundli_matching_hero_1796381198297.jpg';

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
  'Pacific/Auckland',
  'UTC',
];

function formatOffsetLabel(hours: number, tz: string, isDst: boolean): string {
  const sign = hours >= 0 ? '+' : '-';
  const abs = Math.abs(hours);
  const hh = Math.floor(abs);
  const mm = Math.round((abs - hh) * 60);
  return `${tz} (UTC${sign}${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${isDst ? ', DST' : ''})`;
}

/**
 * Reusable Partner Birth Profile Card with shared city autocomplete (/api/kundli/cities)
 * and per-field live validation states.
 */
const PartnerBirthFormCard: React.FC<{
  title: string;
  subtitle: string;
  accentLabel: string;
  idPrefix: string;
  value: PartnerBirthInput;
  errors: PartnerValidationErrors;
  onChange: (next: PartnerBirthInput, changedField?: keyof PartnerValidationErrors) => void;
  onFieldBlur: (field: keyof PartnerValidationErrors) => void;
}> = ({ title, subtitle, accentLabel, idPrefix, value, errors, onChange, onFieldBlur }) => {
  const [cityQuery, setCityQuery] = useState(value.place);
  const [cityResults, setCityResults] = useState<MatchingCityOption[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchingCity, setSearchingCity] = useState(false);
  const [hasSearchedCity, setHasSearchedCity] = useState(false);
  const [showAdvancedCoords, setShowAdvancedCoords] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const errorCount = Object.keys(errors).length;
  const profileReady = isPartnerInputValid(value);

  useEffect(() => {
    setCityQuery(value.place);
  }, [value.place]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!showDropdown) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchingCity(true);
      try {
        const cities = await searchMatchingCities(cityQuery, controller.signal);
        setCityResults(cities);
        setHasSearchedCity(true);
      } catch {
        // ignore abort or transient fetch failures
      } finally {
        setSearchingCity(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery, showDropdown]);

  const selectCity = (city: MatchingCityOption) => {
    onChange(
      {
        ...value,
        place: city.name,
        state: city.state || '',
        country: city.country || '',
        lat: city.lat.toFixed(4),
        lng: city.lng.toFixed(4),
        timezoneId: city.timezoneId || 'Asia/Kolkata',
      },
      'place'
    );
    setCityQuery(city.name);
    setShowDropdown(false);
  };

  return (
    <div
      className={`bg-[#FFFDF7] border rounded-2xl p-5 sm:p-6 shadow-sm transition-colors ${
        errorCount > 0 ? 'border-[#D97777]' : 'border-[#E5BE67]'
      }`}
    >
      <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-[#EFE0BC]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A5B13]">
              {accentLabel}
            </p>
            {errorCount > 0 ? (
              <span className="text-[11px] font-semibold text-[#B42318]">
                · {errorCount} {errorCount === 1 ? 'field needs' : 'fields need'} attention
              </span>
            ) : profileReady ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#166534]">
                · <CheckCircle2 className="w-3.5 h-3.5" /> Ready
              </span>
            ) : null}
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-[#6B2B12]">{title}</h3>
          <p className="text-xs text-[#6B5748] mt-0.5">{subtitle}</p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-[#FFF6DF] border border-[#E9C77C] flex items-center justify-center text-[#85420E] shrink-0">
          <User className="w-5 h-5" />
        </div>
      </div>

      <div className="space-y-4">
        {/* Full Name & Gender */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label
              htmlFor={`${idPrefix}-name`}
              className="block text-xs font-semibold text-[#5A2D18] mb-1.5"
            >
              Full Name <span className="text-[#B42318]">*</span>
            </label>
            <input
              id={`${idPrefix}-name`}
              type="text"
              value={value.fullName}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? `${idPrefix}-name-err` : undefined}
              onChange={e => onChange({ ...value, fullName: e.target.value }, 'fullName')}
              onBlur={() => onFieldBlur('fullName')}
              placeholder={idPrefix === 'groom' ? 'e.g. Aarav Sharma' : 'e.g. Ananya Verma'}
              maxLength={120}
              className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#3A281E] placeholder:text-[#A39282] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                errors.fullName ? 'border-[#C62828]' : 'border-[#E2C88D]'
              }`}
            />
            {errors.fullName && (
              <p id={`${idPrefix}-name-err`} className="text-xs text-[#B42318] mt-1">
                {errors.fullName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-gender`}
              className="block text-xs font-semibold text-[#5A2D18] mb-1.5"
            >
              Gender <span className="text-[#8C735B] font-normal">(Optional)</span>
            </label>
            <select
              id={`${idPrefix}-gender`}
              value={value.gender}
              onChange={e =>
                onChange({ ...value, gender: e.target.value as 'male' | 'female' | 'other' })
              }
              className="w-full px-3 py-2.5 text-sm bg-white border border-[#E2C88D] rounded-xl text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        {/* Date of Birth & Time of Birth */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor={`${idPrefix}-dob`}
              className="block text-xs font-semibold text-[#5A2D18] mb-1.5"
            >
              Date of Birth <span className="text-[#B42318]">*</span>
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#9A5B13] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id={`${idPrefix}-dob`}
                type="date"
                value={value.dob}
                aria-invalid={Boolean(errors.dob)}
                aria-describedby={errors.dob ? `${idPrefix}-dob-err` : undefined}
                onChange={e => onChange({ ...value, dob: e.target.value }, 'dob')}
                onBlur={() => onFieldBlur('dob')}
                min="1850-01-01"
                max="2100-12-31"
                className={`w-full pl-9 pr-3 py-2.5 text-sm bg-white border rounded-xl text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                  errors.dob ? 'border-[#C62828]' : 'border-[#E2C88D]'
                }`}
              />
            </div>
            {errors.dob && (
              <p id={`${idPrefix}-dob-err`} className="text-xs text-[#B42318] mt-1">
                {errors.dob}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-tob`}
              className="block text-xs font-semibold text-[#5A2D18] mb-1.5"
            >
              Time of Birth {!value.timeUnknown && <span className="text-[#B42318]">*</span>}
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-[#9A5B13] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id={`${idPrefix}-tob`}
                type="time"
                value={value.timeUnknown ? '' : value.tob}
                disabled={value.timeUnknown}
                aria-invalid={Boolean(errors.tob)}
                aria-describedby={errors.tob ? `${idPrefix}-tob-err` : undefined}
                onChange={e => onChange({ ...value, tob: e.target.value }, 'tob')}
                onBlur={() => onFieldBlur('tob')}
                className={`w-full pl-9 pr-3 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                  value.timeUnknown
                    ? 'bg-[#F6EFE0] text-[#8C735B] border-[#E8D8B5] cursor-not-allowed'
                    : errors.tob
                      ? 'bg-white text-[#3A281E] border-[#C62828]'
                      : 'bg-white text-[#3A281E] border-[#E2C88D]'
                }`}
              />
            </div>
            {errors.tob && (
              <p id={`${idPrefix}-tob-err`} className="text-xs text-[#B42318] mt-1">
                {errors.tob}
              </p>
            )}
          </div>
        </div>

        {/* Unknown Birth Time toggle */}
        <div className="bg-[#FFF6DF]/70 border border-[#EED7A1] rounded-xl px-3.5 py-2.5">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={value.timeUnknown}
              onChange={e =>
                onChange(
                  {
                    ...value,
                    timeUnknown: e.target.checked,
                    tob: e.target.checked ? '' : value.tob,
                  },
                  'tob'
                )
              }
              className="mt-0.5 w-4 h-4 accent-[#6B2B12] rounded"
            />
            <span className="text-xs text-[#5A2D18] leading-relaxed">
              <strong className="font-semibold">Unknown Birth Time</strong> — Calculate provisional
              lunar Guna Milan without fabricating Ascendant (Lagna), 7th house, or Lagna Manglik
              placement.
            </span>
          </label>
        </div>

        {/* City / Birth Place Autocomplete */}
        <div ref={containerRef} className="relative">
          <label
            htmlFor={`${idPrefix}-city`}
            className="block text-xs font-semibold text-[#5A2D18] mb-1.5"
          >
            City / Birth Place <span className="text-[#B42318]">*</span>
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-[#9A5B13] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`${idPrefix}-city`}
              type="text"
              value={cityQuery}
              aria-invalid={Boolean(errors.place)}
              aria-describedby={errors.place ? `${idPrefix}-city-err` : undefined}
              onFocus={() => setShowDropdown(true)}
              onKeyDown={e => {
                if (e.key === 'Escape') setShowDropdown(false);
              }}
              onChange={e => {
                setCityQuery(e.target.value);
                onChange({ ...value, place: e.target.value }, 'place');
                setShowDropdown(true);
              }}
              onBlur={() => onFieldBlur('place')}
              placeholder="Search city (e.g. Jaipur, Mumbai, London, New York)"
              autoComplete="off"
              className={`w-full pl-9 pr-9 py-2.5 text-sm bg-white border rounded-xl text-[#3A281E] placeholder:text-[#A39282] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                errors.place ? 'border-[#C62828]' : 'border-[#E2C88D]'
              }`}
            />
            {searchingCity && (
              <Loader2 className="w-4 h-4 text-[#9A5B13] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
            )}
          </div>
          {errors.place && (
            <p id={`${idPrefix}-city-err`} className="text-xs text-[#B42318] mt-1">
              {errors.place}
            </p>
          )}

          {showDropdown && (cityResults.length > 0 || (hasSearchedCity && !searchingCity)) && (
            <ul
              role="listbox"
              className="absolute z-30 left-0 right-0 mt-1.5 bg-[#FFFDF7] border border-[#E5BE67] rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-[#F3E5C2]"
            >
              {cityResults.length > 0 ? (
                cityResults.map((city, idx) => (
                  <li key={`${city.name}-${city.lat}-${city.lng}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => selectCity(city)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[#FFF6DF] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#3A281E]">{city.name}</p>
                        <p className="text-xs text-[#6B5748]">
                          {[city.state, city.country].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#85420E] shrink-0">
                        {city.timezoneId}
                      </span>
                    </button>
                  </li>
                ))
              ) : (
                <li className="px-3.5 py-3 text-xs text-[#6B5748]">
                  No matching cities found. You can enter coordinates manually below.
                </li>
              )}
            </ul>
          )}
        </div>

        {/* Country & State */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor={`${idPrefix}-state`}
              className="block text-xs font-semibold text-[#5A2D18] mb-1.5"
            >
              State / Region <span className="text-[#8C735B] font-normal">(Auto-filled)</span>
            </label>
            <input
              id={`${idPrefix}-state`}
              type="text"
              value={value.state}
              onChange={e => onChange({ ...value, state: e.target.value })}
              placeholder="State / Province"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E2C88D] rounded-xl text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
            />
          </div>
          <div>
            <label
              htmlFor={`${idPrefix}-country`}
              className="block text-xs font-semibold text-[#5A2D18] mb-1.5"
            >
              Country <span className="text-[#8C735B] font-normal">(Auto-filled)</span>
            </label>
            <input
              id={`${idPrefix}-country`}
              type="text"
              value={value.country}
              onChange={e => onChange({ ...value, country: e.target.value })}
              placeholder="Country"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E2C88D] rounded-xl text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
            />
          </div>
        </div>

        {/* Coordinates & Timezone Summary + Toggle */}
        <div className="pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5748]">
            <span className="tabular-nums">
              Coords: <strong className="text-[#3A281E]">{value.lat || '—'}°, {value.lng || '—'}°</strong> ·{' '}
              TZ: <strong className="text-[#3A281E]">{value.timezoneId || 'Auto'}</strong>
            </span>
            <button
              type="button"
              onClick={() => setShowAdvancedCoords(prev => !prev)}
              className="text-xs font-semibold text-[#85420E] hover:text-[#6B2B12] underline underline-offset-2"
            >
              {showAdvancedCoords ? 'Hide Coordinates & Timezone' : 'Edit Lat / Lng / Timezone'}
            </button>
          </div>

          {(showAdvancedCoords || errors.lat || errors.lng || errors.timezoneId) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 p-3 bg-[#FFF6DF]/60 border border-[#EED7A1] rounded-xl">
              <div>
                <label
                  htmlFor={`${idPrefix}-lat`}
                  className="block text-[11px] font-semibold text-[#5A2D18] mb-1"
                >
                  Latitude <span className="text-[#B42318]">*</span>
                </label>
                <input
                  id={`${idPrefix}-lat`}
                  type="text"
                  inputMode="decimal"
                  value={value.lat}
                  aria-invalid={Boolean(errors.lat)}
                  onChange={e => onChange({ ...value, lat: e.target.value }, 'lat')}
                  onBlur={() => onFieldBlur('lat')}
                  className={`w-full px-2.5 py-1.5 text-xs tabular-nums bg-white border rounded-lg text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                    errors.lat ? 'border-[#C62828]' : 'border-[#E2C88D]'
                  }`}
                />
                {errors.lat && <p className="text-[11px] text-[#B42318] mt-0.5">{errors.lat}</p>}
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-lng`}
                  className="block text-[11px] font-semibold text-[#5A2D18] mb-1"
                >
                  Longitude <span className="text-[#B42318]">*</span>
                </label>
                <input
                  id={`${idPrefix}-lng`}
                  type="text"
                  inputMode="decimal"
                  value={value.lng}
                  aria-invalid={Boolean(errors.lng)}
                  onChange={e => onChange({ ...value, lng: e.target.value }, 'lng')}
                  onBlur={() => onFieldBlur('lng')}
                  className={`w-full px-2.5 py-1.5 text-xs tabular-nums bg-white border rounded-lg text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                    errors.lng ? 'border-[#C62828]' : 'border-[#E2C88D]'
                  }`}
                />
                {errors.lng && <p className="text-[11px] text-[#B42318] mt-0.5">{errors.lng}</p>}
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-tz`}
                  className="block text-[11px] font-semibold text-[#5A2D18] mb-1"
                >
                  IANA Timezone
                </label>
                <input
                  id={`${idPrefix}-tz`}
                  list={`${idPrefix}-tz-list`}
                  value={value.timezoneId}
                  aria-invalid={Boolean(errors.timezoneId)}
                  onChange={e => onChange({ ...value, timezoneId: e.target.value }, 'timezoneId')}
                  onBlur={() => onFieldBlur('timezoneId')}
                  placeholder="Asia/Kolkata"
                  className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                    errors.timezoneId ? 'border-[#C62828]' : 'border-[#E2C88D]'
                  }`}
                />
                {errors.timezoneId && (
                  <p className="text-[11px] text-[#B42318] mt-0.5">{errors.timezoneId}</p>
                )}
                <datalist id={`${idPrefix}-tz-list`}>
                  {COMMON_TIMEZONES.map(tz => (
                    <option key={tz} value={tz} />
                  ))}
                </datalist>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Circular Guna Milan Score Gauge
 */
const ScoreGauge: React.FC<{ score: number; maxScore: number; percentage: number }> = ({
  score,
  maxScore,
  percentage,
}) => {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, score / maxScore));
  const strokeDashoffset = circumference * (1 - progress);
  const strokeColor = score >= 24 ? '#166534' : score >= 18 ? '#B45309' : '#991B1B';

  return (
    <div className="relative w-36 h-36 sm:w-40 sm:h-40 mx-auto shrink-0">
      <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90" role="img" aria-label={`Guna Milan score ${score} out of ${maxScore}`}>
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="#FFFDF7"
          stroke="#EFE0BC"
          strokeWidth="11"
        />
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl sm:text-4xl font-extrabold text-[#6B2B12] tabular-nums leading-none">
          {score}
        </span>
        <span className="text-xs font-semibold text-[#85420E] mt-1 tabular-nums">
          out of {maxScore}
        </span>
        <span className="text-[11px] font-medium text-[#6B5748] mt-0.5 tabular-nums">
          {percentage}%
        </span>
      </div>
    </div>
  );
};

function statusToneClasses(tone: StatusTone): {
  bar: string;
  text: string;
  bg: string;
} {
  switch (tone) {
    case 'positive':
      return { bar: 'bg-[#166534]', text: 'text-[#166534]', bg: 'bg-[#ECFDF3]' };
    case 'moderate':
      return { bar: 'bg-[#85420E]', text: 'text-[#85420E]', bg: 'bg-[#FFF6DF]' };
    case 'caution':
      return { bar: 'bg-[#B45309]', text: 'text-[#92400E]', bg: 'bg-[#FEF3C7]' };
    case 'alert':
      return { bar: 'bg-[#991B1B]', text: 'text-[#991B1B]', bg: 'bg-[#FEF2F2]' };
  }
}

export const KundliMatchingView: React.FC = () => {
  const { openAstroSubPage, openConsultationDirectory, openGame, navigateHoroscope } = useApp();

  const [groomForm, setGroomForm] = useState<PartnerBirthInput>(DEFAULT_GROOM_INPUT);
  const [brideForm, setBrideForm] = useState<PartnerBirthInput>(DEFAULT_BRIDE_INPUT);
  const [groomErrors, setGroomErrors] = useState<PartnerValidationErrors>({});
  const [brideErrors, setBrideErrors] = useState<PartnerValidationErrors>({});

  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');

  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [report, setReport] = useState<KundliMatchingReport | null>(null);
  const [submittedSnapshot, setSubmittedSnapshot] = useState<{
    groom: PartnerBirthInput;
    bride: PartnerBirthInput;
    language: 'en' | 'hi';
    transitDate: string;
    generatedAt: string;
  } | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const formSectionRef = useRef<HTMLElement>(null);
  const resultSectionRef = useRef<HTMLElement>(null);
  const howItWorksRef = useRef<HTMLElement>(null);

  const isSnapshotStale = useMemo(() => {
    if (!submittedSnapshot) return false;
    return (
      submittedSnapshot.language !== language ||
      JSON.stringify(submittedSnapshot.groom) !== JSON.stringify(groomForm) ||
      JSON.stringify(submittedSnapshot.bride) !== JSON.stringify(brideForm)
    );
  }, [submittedSnapshot, language, groomForm, brideForm]);

  // Route-level SEO metadata, canonical URL, OpenGraph, Twitter Cards & FAQPage JSON-LD
  // are managed centrally by RouteSeoManager + server/utils/siteSeo.ts (single canonical guarantee).

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToHowItWorks = () => {
    howItWorksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePartnerChange = (
    partner: 'groom' | 'bride',
    next: PartnerBirthInput,
    changedField?: keyof PartnerValidationErrors
  ) => {
    if (partner === 'groom') {
      setGroomForm(next);
      if (changedField && groomErrors[changedField]) {
        const nextErrs = validatePartnerBirthInput(next);
        setGroomErrors(prev => {
          const updated = { ...prev };
          if (nextErrs[changedField]) updated[changedField] = nextErrs[changedField];
          else delete updated[changedField];
          return updated;
        });
      }
    } else {
      setBrideForm(next);
      if (changedField && brideErrors[changedField]) {
        const nextErrs = validatePartnerBirthInput(next);
        setBrideErrors(prev => {
          const updated = { ...prev };
          if (nextErrs[changedField]) updated[changedField] = nextErrs[changedField];
          else delete updated[changedField];
          return updated;
        });
      }
    }
  };

  const handlePartnerFieldBlur = (
    partner: 'groom' | 'bride',
    field: keyof PartnerValidationErrors
  ) => {
    const form = partner === 'groom' ? groomForm : brideForm;
    const fieldErr = validatePartnerBirthInput(form)[field];
    const setter = partner === 'groom' ? setGroomErrors : setBrideErrors;
    setter(prev => {
      const updated = { ...prev };
      if (fieldErr) updated[field] = fieldErr;
      else delete updated[field];
      return updated;
    });
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const gErrs = validatePartnerBirthInput(groomForm);
    const bErrs = validatePartnerBirthInput(brideForm);
    setGroomErrors(gErrs);
    setBrideErrors(bErrs);

    if (Object.keys(gErrs).length > 0 || Object.keys(bErrs).length > 0) {
      setApiError('Please review the highlighted fields for both Groom and Bride before matching.');
      return;
    }

    setLoading(true);
    console.info('[KundliMatchingView] Submitting birth inputs for calculation', {
      language,
      chartStyle,
      groom: {
        dob: groomForm.dob,
        tob: groomForm.tob,
        timeUnknown: groomForm.timeUnknown,
        lat: groomForm.lat,
        lng: groomForm.lng,
        timezoneId: groomForm.timezoneId,
      },
      bride: {
        dob: brideForm.dob,
        tob: brideForm.tob,
        timeUnknown: brideForm.timeUnknown,
        lat: brideForm.lat,
        lng: brideForm.lng,
        timezoneId: brideForm.timezoneId,
      },
    });
    try {
      const nextReport = await calculateKundliMatchingReport(groomForm, brideForm, language);
      console.info('[KundliMatchingView] Calculation succeeded; chart state verified', {
        reportId: nextReport.id,
        totalScore: nextReport.totalScore,
        groomD1Asc: nextReport.groomCharts?.D1?.ascendantSign ?? null,
        groomD9Present: Boolean(nextReport.groomCharts?.D9),
        groomD9Asc: nextReport.groomCharts?.D9?.ascendantSign ?? null,
        brideD1Asc: nextReport.brideCharts?.D1?.ascendantSign ?? null,
        brideD9Present: Boolean(nextReport.brideCharts?.D9),
        brideD9Asc: nextReport.brideCharts?.D9?.ascendantSign ?? null,
      });
      setReport(nextReport);
      setSubmittedSnapshot({
        groom: { ...groomForm },
        bride: { ...brideForm },
        language,
        transitDate: nextReport.generatedAt.slice(0, 10),
        generatedAt: nextReport.generatedAt,
      });
      window.setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      console.error('[KundliMatchingView] Calculation failed', err);
      setApiError(err instanceof Error ? err.message : 'Unable to compute Kundli Matching.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    // Strictly require the exact submitted snapshot so unsaved form edits can never diverge from the displayed report
    if (!report || !submittedSnapshot) return;
    setDownloadingPdf(true);
    setApiError(null);
    console.info('[KundliMatchingView] Requesting PDF for submitted snapshot', {
      chartStyle,
      language: submittedSnapshot.language,
      transitDate: submittedSnapshot.transitDate,
      generatedAt: submittedSnapshot.generatedAt,
      groomD1Present: Boolean(report.groomCharts?.D1),
      groomD9Present: Boolean(report.groomCharts?.D9),
      brideD1Present: Boolean(report.brideCharts?.D1),
      brideD9Present: Boolean(report.brideCharts?.D9),
    });
    try {
      const { blob, filename } = await fetchKundliMatchingPdf(
        submittedSnapshot.groom,
        submittedSnapshot.bride,
        {
          language: submittedSnapshot.language,
          chartStyle,
          transitDate: submittedSnapshot.transitDate,
          generatedAt: submittedSnapshot.generatedAt,
        }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('[KundliMatchingView] PDF download failed', err);
      setApiError(err instanceof Error ? err.message : 'Unable to download PDF report.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOpenFreeKundli = () => {
    const item = getAstroSubPageBySlug('free-kundli');
    if (item) openAstroSubPage(item);
  };

  const handleOpenDailyHoroscope = () => {
    navigateHoroscope({
      isActive: true,
      viewMode: 'reading',
      period: 'daily',
      dayVariant: 'today',
      offset: 0,
    });
  };

  const cardModels = useMemo(
    () => (report ? buildMatchingCardViewModels(report) : null),
    [report]
  );

  const reportCopy = useMemo(
    () => getMatchingUiCopy(report?.language ?? 'en'),
    [report?.language]
  );

  const kootaVerifiedSum = cardModels
    ? cardModels.kootaCards.reduce((acc, k) => acc + k.obtainedPoints, 0)
    : 0;

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3A281E]">
      {/* =====================================================================
          PART 2 — HERO SECTION
         ===================================================================== */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF1CC] via-[#FFF6DF] to-[#FFF6DF] border-b border-[#EED69C] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9A5B13]">
                Vedic Ashtakoota Guna Milan · Lahiri Sidereal Ephemeris
              </p>

              <div className="space-y-2.5">
                <h1
                  className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#6B2B12] tracking-tight leading-[1.12]"
                  style={{ textWrap: 'balance' }}
                >
                  Free Kundli Matching Online
                </h1>
                <p className="text-lg sm:text-xl font-semibold text-[#85420E]">
                  Discover Your Marriage Compatibility with Vedic Astrology
                </p>
              </div>

              <p className="text-sm sm:text-base text-[#523A2B] leading-relaxed max-w-2xl">
                Explore marriage compatibility through traditional Vedic Kundli Milan. Compare both
                birth charts, understand all eight Ashtakoota factors, review your 36-point Guna
                Milan score, check Manglik, Nadi, and Bhakoot considerations, and download a clean
                PDF report in one convenient place.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-sm font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#FFC43D]" />
                  Match Kundli Now
                </button>
                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#FFFDF7] hover:bg-[#FFF0C2] text-[#6B2B12] border border-[#DFB658] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#9A5B13]" />
                  How Kundli Matching Works
                </button>
              </div>

              <p className="text-xs text-[#6B5748] pt-1">
                36-Point Ashtakoota · North &amp; South Indian Charts · Manglik, Nadi &amp; Bhakoot Checks · Free Unicode PDF
              </p>
            </div>

            {/* Original Vedic Astrology Illustration */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-[#E5BE67] bg-[#FFFDF7] shadow-md aspect-[4/3]">
                {!heroImgFailed ? (
                  <img
                    src={kundliMatchingHeroImg}
                    alt="Original Astro Milaan Vedic Kundli Matching artwork showing paired golden North Indian birth charts, lunar constellation threads, and sacred lotus motif"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#FFF6DF] via-[#FCECC4] to-[#F7DC9E] text-center">
                    <svg viewBox="0 0 220 140" className="w-56 h-36 mb-3" aria-hidden="true">
                      <rect x="14" y="16" width="84" height="84" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="1.5" />
                      <line x1="14" y1="16" x2="98" y2="100" stroke="#D98A12" strokeWidth="1" />
                      <line x1="98" y1="16" x2="14" y2="100" stroke="#D98A12" strokeWidth="1" />
                      <polygon points="56,16 98,58 56,100 14,58" fill="none" stroke="#D98A12" strokeWidth="1.2" />
                      <rect x="122" y="16" width="84" height="84" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="1.5" />
                      <line x1="122" y1="16" x2="206" y2="100" stroke="#D98A12" strokeWidth="1" />
                      <line x1="206" y1="16" x2="122" y2="100" stroke="#D98A12" strokeWidth="1" />
                      <polygon points="164,16 206,58 164,100 122,58" fill="none" stroke="#D98A12" strokeWidth="1.2" />
                      <circle cx="110" cy="58" r="10" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.2" />
                    </svg>
                    <p className="text-sm font-bold text-[#6B2B12]">Ashtakoota Kundli Milan</p>
                    <p className="text-xs text-[#85420E] mt-0.5">Classical 36-Guna Vedic Chart Comparison</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 3 — KUNDLI MATCHING CALCULATOR FORM
         ===================================================================== */}
      <section
        id="kundli-matching-form"
        ref={formSectionRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 print:hidden"
      >
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
              Online Kundli Milan Calculator
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12] mt-1">
              Enter Birth Details for Both Partners
            </h2>
            <p className="text-sm text-[#6B5748] mt-1">
              Fields marked with <span className="text-[#B42318] font-semibold">*</span> are
              required. City selection automatically resolves exact latitude, longitude, and
              historical timezone rules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-[#FFFDF7] border border-[#E5BE67] rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => setChartStyle('north')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  chartStyle === 'north'
                    ? 'bg-[#6B2B12] text-[#FFFDF7]'
                    : 'text-[#6B2B12] hover:bg-[#FFF6DF]'
                }`}
              >
                North Indian
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('south')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  chartStyle === 'south'
                    ? 'bg-[#6B2B12] text-[#FFFDF7]'
                    : 'text-[#6B2B12] hover:bg-[#FFF6DF]'
                }`}
              >
                South Indian
              </button>
            </div>

            <select
              aria-label="Report Language"
              value={language}
              onChange={e => setLanguage(e.target.value === 'hi' ? 'hi' : 'en')}
              className="px-3 py-2 text-xs font-semibold bg-[#FFFDF7] border border-[#E5BE67] rounded-xl text-[#6B2B12] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
            >
              <option value="en">English Report</option>
              <option value="hi">Hindi + English Terms</option>
            </select>
          </div>
        </div>

        <form onSubmit={handleCalculate} noValidate>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PartnerBirthFormCard
              accentLabel="Partner 1"
              title="Groom / Person 1 Details"
              subtitle="Enter accurate date, time, and birthplace for the first partner."
              idPrefix="groom"
              value={groomForm}
              errors={groomErrors}
              onChange={(next, field) => handlePartnerChange('groom', next, field)}
              onFieldBlur={field => handlePartnerFieldBlur('groom', field)}
            />

            <PartnerBirthFormCard
              accentLabel="Partner 2"
              title="Bride / Person 2 Details"
              subtitle="Enter accurate date, time, and birthplace for the second partner."
              idPrefix="bride"
              value={brideForm}
              errors={brideErrors}
              onChange={(next, field) => handlePartnerChange('bride', next, field)}
              onFieldBlur={field => handlePartnerFieldBlur('bride', field)}
            />
          </div>

          {apiError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 p-4 rounded-xl bg-[#FEF2F2] border border-[#F5B7B1] text-[#991B1B] text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{apiError}</p>
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-[#6B5748] leading-relaxed max-w-2xl">
              <strong className="text-[#5A2D18]">Privacy Notice:</strong> Guest Kundli Matching is
              computed in real time and does not store personal birth details in our database.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] disabled:opacity-60 text-[#FFFDF7] text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#FFC43D]" />
                  Calculating 36 Gunas...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#FFC43D]" />
                  Calculate Kundli Matching
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* =====================================================================
          PARTS 4, 5 & 6 — KUNDLI MATCHING RESULT DISPLAY
         ===================================================================== */}
      {report && (
        <section
          ref={resultSectionRef}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 space-y-8"
        >
          {/* Result Action Bar */}
          <div className="bg-[#6B2B12] text-[#FFFDF7] rounded-2xl p-5 sm:p-6 shadow-md space-y-4 kundli-print-card">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FFC43D]">
                  {reportCopy.reportBannerKicker} · {report.metadata.ayanamsha}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold mt-1">
                  {report.groom.fullName} &amp; {report.bride.fullName}
                </h2>
                <p className="text-xs text-[#F5DFB0] mt-1">
                  {reportCopy.gunaMilanLabel}: {report.totalScore} / {report.maxScore} ({report.percentage}%) ·{' '}
                  {reportCopy.scoreBandLabel}: {localizeScoreBandLabel(report.scoreBand, report.language)} (
                  {report.scoreBandTitle})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 print:hidden">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F4B528] text-[#4A1C0A] text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {downloadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {downloadingPdf ? reportCopy.generatingPdf : reportCopy.downloadPdf}
                </button>
                <button
                  type="button"
                  onClick={() => openConsultationDirectory('all')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#FFC43D] border border-[#FFC43D]/40 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  {reportCopy.talkToAstrologer}
                </button>
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-transparent hover:bg-white/10 text-[#F5DFB0] text-xs font-medium transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {reportCopy.editDetails}
                </button>
              </div>
            </div>

            {isSnapshotStale && (
              <div className="flex items-start gap-2 rounded-xl bg-[#FFF6DF]/15 border border-[#FFC43D]/40 px-3.5 py-2.5 text-xs text-[#FDE8B4] print:hidden">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#FFC43D]" />
                <p>{reportCopy.snapshotStaleNotice}</p>
              </div>
            )}
          </div>

          {/* Unknown Birth Time Notice Banner */}
          {report.unknownTimeNotice && (
            <div
              role="status"
              className="flex items-start gap-3 p-4 rounded-2xl bg-[#FEF3C7] border border-[#E5B85B] text-[#78350F] text-xs sm:text-sm shadow-xs"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#B45309]" />
              <p className="leading-relaxed font-medium">{report.unknownTimeNotice}</p>
            </div>
          )}

          {/* 1. Overall Score Summary + Band Scale */}
          <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-6 sm:p-7 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4 lg:col-span-3 flex flex-col items-center">
                <ScoreGauge
                  score={report.totalScore}
                  maxScore={report.maxScore}
                  percentage={report.percentage}
                />
              </div>

              <div className="md:col-span-8 lg:col-span-9 space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                    {reportCopy.overallSectionKicker} · {reportCopy.scoreBandLabel}:{' '}
                    {localizeScoreBandLabel(report.scoreBand, report.language)}
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-1">
                    {report.scoreBandTitle}
                  </h3>
                  <p className="text-sm text-[#523A2B] mt-2 leading-relaxed">
                    {report.scoreBandDescription}
                  </p>
                </div>

                {/* 4-Band Visual Reference Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {(['Below 18', '18 to 23.5', '24 to 31.5', '32 to 36'] as const).map(band => {
                    const active = report.scoreBand === band;
                    return (
                      <div
                        key={band}
                        className={`rounded-xl px-3 py-2.5 border text-center transition-colors ${
                          active
                            ? 'bg-[#6B2B12] text-[#FFFDF7] border-[#6B2B12]'
                            : 'bg-[#FFF6DF]/70 text-[#6B5748] border-[#EED7A1]'
                        }`}
                      >
                        <p className="text-xs font-bold tabular-nums">
                          {localizeScoreBandLabel(band, report.language)}
                        </p>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-[#FFC43D]' : 'text-[#8C735B]'
                          }`}
                        >
                          {reportCopy.bandShortLabels[band]}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Groom & Bride Vedic Summaries */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              { label: reportCopy.groomSummaryTitle, data: report.groom },
              { label: reportCopy.brideSummaryTitle, data: report.bride },
            ].map(({ label, data }) => (
              <div
                key={label}
                className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 sm:p-6 shadow-sm"
              >
                <div className="pb-3 mb-4 border-b border-[#EFE0BC]">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                    {label}
                  </p>
                  <div className="flex items-baseline justify-between gap-2 mt-0.5">
                    <h3 className="text-lg font-bold text-[#6B2B12]">{data.fullName}</h3>
                    <span className="text-xs text-[#6B5748]">
                      {reportCopy.genderLabel}:{' '}
                      <strong className="text-[#3A281E]">
                        {localizeGender(data.gender, report.language)}
                      </strong>
                    </span>
                  </div>
                  <p className="text-xs text-[#6B5748] mt-1">
                    {data.dob} ·{' '}
                    {data.timeUnknown
                      ? reportCopy.unavailableTimeUnknown
                      : `${data.tob} · ${formatOffsetLabel(data.utcOffsetHours, data.ianaTimezone, data.isDst)}`}
                  </p>
                  <p className="text-xs text-[#6B5748] mt-0.5 tabular-nums">
                    {data.placeLabel} ({data.lat.toFixed(4)}°, {data.lng.toFixed(4)}°)
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <dt className="text-[#8C735B] font-medium">{reportCopy.moonSignLabel}</dt>
                    <dd className="text-[#3A281E] font-bold mt-0.5">
                      {data.moonSign} ({data.moonHindiSign})
                    </dd>
                    <dd className="text-[11px] text-[#6B5748]">
                      {reportCopy.lordLabel}: {data.moonSignLord}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8C735B] font-medium">{reportCopy.sunSignLabel}</dt>
                    <dd className="text-[#3A281E] font-bold mt-0.5">{data.sunSign}</dd>
                  </div>
                  <div>
                    <dt className="text-[#8C735B] font-medium">{reportCopy.nakshatraPadaLabel}</dt>
                    <dd className="text-[#3A281E] font-bold mt-0.5">
                      {data.nakshatra} (Pada {data.nakshatraPada})
                    </dd>
                    <dd className="text-[11px] text-[#6B5748]">
                      {reportCopy.lordLabel}: {data.nakshatraLord}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8C735B] font-medium">{reportCopy.ascendantLabel}</dt>
                    <dd className="text-[#3A281E] font-bold mt-0.5">
                      {data.ascendantSign
                        ? `${data.ascendantSign} (${data.ascendantDegree})`
                        : reportCopy.unavailableTimeUnknown}
                    </dd>
                    <dd className="text-[11px] text-[#6B5748]">
                      {reportCopy.ascendantLordLabel}:{' '}
                      {data.ascendantLord || reportCopy.unavailableTimeUnknown}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#8C735B] font-medium">{reportCopy.dashaLabel}</dt>
                    <dd className="text-[#3A281E] font-bold mt-0.5">
                      {data.dashaApproximate || !data.currentAntardasha
                        ? `${data.currentMahadasha} MD — ${reportCopy.approximateDashaNote}`
                        : `${data.currentMahadasha} MD / ${data.currentAntardasha} AD`}
                    </dd>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-[#F3E5C2]">
                    <dt className="text-[#8C735B] font-medium mb-0.5">
                      {reportCopy.ashtakootaTraitsLabel}
                    </dt>
                    <dd className="text-[#3A281E]">
                      Varna: <strong>{data.varna}</strong> · Vashya: <strong>{data.vashya}</strong> ·
                      Yoni: <strong>{data.yoni}</strong> · Gana: <strong>{data.gana}</strong> ·
                      Nadi: <strong>{data.nadi}</strong>
                    </dd>
                  </div>
                </dl>

                {data.timeUnknown && data.affectedByUnknownTime.length > 0 && (
                  <div className="mt-3 text-xs text-[#92400E] bg-[#FEF3C7] border border-[#F3D283] rounded-xl px-3 py-2 space-y-1">
                    {data.affectedByUnknownTime.map((msg, i) => (
                      <p key={i}>{msg}</p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 3. Individual 8 Koota Score Cards + Audited Total */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                  {reportCopy.kootaSectionKicker}
                </p>
                <h3 className="text-2xl font-bold text-[#6B2B12] mt-0.5">
                  {reportCopy.kootaSectionTitle}
                </h3>
              </div>
              <p className="text-xs font-semibold text-[#6B5748] tabular-nums">
                {reportCopy.verifiedTotalLabel}:{' '}
                <strong className="text-[#6B2B12]">{kootaVerifiedSum} / 36</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(cardModels?.kootaCards ?? []).map(koota => {
                const tone = statusToneClasses(koota.tone);
                return (
                  <div
                    key={koota.id}
                    className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-base font-bold text-[#6B2B12]">
                            {koota.name}{' '}
                            <span className="text-sm font-medium text-[#9A5B13]">
                              ({koota.hindiName})
                            </span>
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            <p className={`text-xs font-semibold ${tone.text}`}>
                              {localizeKootaLevel(koota.compatibilityResult, report.language)}
                            </p>
                            {koota.uncertainDueToTime && (
                              <span className="text-[11px] font-semibold text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded-md">
                                {report.language === 'hi'
                                  ? 'जन्म समय संवेदनशील'
                                  : 'Provisional (Birth Time Unknown)'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <span className="text-xl font-extrabold text-[#6B2B12]">
                            {koota.obtainedPoints}
                          </span>
                          <span className="text-xs font-semibold text-[#8C735B]">
                            {' '}
                            / {koota.maxPoints}
                          </span>
                        </div>
                      </div>

                      {/* Score bar */}
                      <div className="w-full h-2 bg-[#EFE0BC] rounded-full overflow-hidden mt-3">
                        <div
                          className={`h-full rounded-full ${tone.bar}`}
                          style={{
                            width: `${Math.max(koota.percentage, koota.obtainedPoints > 0 ? 8 : 0)}%`,
                          }}
                        />
                      </div>

                      {/* Groom vs Bride values */}
                      <div className="grid grid-cols-2 gap-2 mt-3.5 text-xs bg-[#FFF6DF]/70 border border-[#F1DFB2] rounded-xl px-3 py-2">
                        <div>
                          <span className="text-[#8C735B] block">{reportCopy.groomShort}</span>
                          <strong className="text-[#3A281E]">{koota.groomValue}</strong>
                        </div>
                        <div>
                          <span className="text-[#8C735B] block">{reportCopy.brideShort}</span>
                          <strong className="text-[#3A281E]">{koota.brideValue}</strong>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-[#4A3528] mt-3 leading-relaxed">
                        {koota.explanation}
                      </p>
                    </div>

                    <p className="text-[11px] text-[#6B5748] pt-2.5 border-t border-[#F3E5C2]">
                      <strong className="text-[#6B2B12]">{reportCopy.significanceLabel}:</strong>{' '}
                      {koota.traditionalSignificance}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Individual Dosha & Compatibility Sections (Part 5) */}
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                {reportCopy.doshaSectionKicker}
              </p>
              <h3 className="text-2xl font-bold text-[#6B2B12] mt-0.5">
                {reportCopy.doshaSectionTitle}
              </h3>
            </div>

            {/* Manglik Dosha Full-Width Comparison */}
            {cardModels && (
              <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFE0BC]">
                  <div>
                    <h4 className="text-lg font-bold text-[#6B2B12]">{reportCopy.manglikTitle}</h4>
                    <p className="text-xs text-[#6B5748] mt-0.5">
                      {cardModels.manglikCard.houseConvention}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg ${statusToneClasses(cardModels.manglikCard.tone).bg} ${statusToneClasses(cardModels.manglikCard.tone).text}`}
                  >
                    {localizeDoshaStatus(cardModels.manglikCard.overallStatus, report.language)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[cardModels.manglikCard.groom, cardModels.manglikCard.bride].map(m => (
                    <div
                      key={m.partnerLabel}
                      className="bg-[#FFF6DF]/60 border border-[#EED7A1] rounded-xl p-4 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm text-[#6B2B12]">
                          {m.partnerLabel}: {m.fullName}
                        </strong>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#FFFDF7] border border-[#EFE0BC] rounded-lg p-2.5">
                        <div>
                          <span className="text-[11px] text-[#8C735B] block">
                            {reportCopy.lagnaManglikLabel}
                          </span>
                          <strong className="text-[#6B2B12]">
                            {localizeDoshaStatus(m.status, report.language)}
                          </strong>
                          <span className="block text-[11px] text-[#6B5748]">
                            {reportCopy.fromLagnaLabel}:{' '}
                            {m.marsHouseFromLagna !== null
                              ? `House ${m.marsHouseFromLagna}`
                              : reportCopy.unavailableTimeUnknown}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-[#8C735B] block">
                            {reportCopy.moonManglikLabel}
                          </span>
                          <strong className="text-[#85420E]">
                            {localizeDoshaStatus(m.moonChartStatus, report.language)}
                          </strong>
                          <span className="block text-[11px] text-[#6B5748]">
                            {reportCopy.fromMoonLabel}: House {m.marsHouseFromMoon}
                          </span>
                        </div>
                      </div>
                      <p className="text-[#3A281E] tabular-nums">
                        Mars in <strong>{m.marsSign}</strong> ({m.marsDegree}) · Dignity:{' '}
                        <strong>{m.marsDignity}</strong>
                      </p>
                      <p className="text-[#6B5748] leading-relaxed">{m.description}</p>
                      {m.secondHouseNote && (
                        <p className="text-[#92400E] bg-[#FEF3C7]/80 rounded-lg p-2 leading-relaxed">
                          {m.secondHouseNote}
                        </p>
                      )}
                      {m.cancellationFactors.length > 0 && (
                        <p className="text-[#166534] pt-1">
                          <strong>{reportCopy.cancellationsNotedLabel}:</strong>{' '}
                          {m.cancellationFactors.join(' ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <p className="text-sm text-[#4A3528] leading-relaxed">
                  {cardModels.manglikCard.summary}
                </p>
                <p className="text-xs text-[#6B5748] leading-relaxed">
                  {cardModels.manglikCard.moonChartComparisonNote}
                </p>
                {cardModels.manglikCard.cancellationRulesEvaluated.length > 0 && (
                  <ul className="text-xs text-[#523A2B] space-y-1 list-disc pl-5">
                    {cardModels.manglikCard.cancellationRulesEvaluated.map((rule, i) => (
                      <li key={i}>{rule}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Nadi, Bhakoot & Gana Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Nadi */}
              {cardModels && (
                <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-base font-bold text-[#6B2B12]">
                      {reportCopy.nadiCardTitle}
                    </h4>
                    <span className="text-xs font-bold tabular-nums text-[#85420E]">
                      {cardModels.nadiCard.obtainedPoints}/{cardModels.nadiCard.maxPoints} pts
                    </span>
                  </div>
                  <p className={`text-xs font-bold ${statusToneClasses(cardModels.nadiCard.tone).text}`}>
                    {reportCopy.statusLabel}:{' '}
                    {localizeDoshaStatus(cardModels.nadiCard.doshaStatus, report.language)}
                  </p>
                  <p className="text-xs text-[#3A281E]">
                    {reportCopy.groomShort}: <strong>{cardModels.nadiCard.groomNadi}</strong> ·{' '}
                    {reportCopy.brideShort}: <strong>{cardModels.nadiCard.brideNadi}</strong>
                  </p>
                  <p className="text-xs text-[#523A2B] leading-relaxed">
                    {cardModels.nadiCard.explanation}
                  </p>
                  {cardModels.nadiCard.cancellationRulesApplied.length > 0 && (
                    <p className="text-xs text-[#166534] bg-[#ECFDF3] rounded-lg p-2.5 leading-relaxed">
                      {cardModels.nadiCard.cancellationRulesApplied.join(' ')}
                    </p>
                  )}
                </div>
              )}

              {/* Bhakoot */}
              <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-base font-bold text-[#6B2B12]">
                    {reportCopy.bhakootCardTitle}
                  </h4>
                  <span className="text-xs font-bold tabular-nums text-[#85420E]">
                    {report.bhakootAnalysis.obtainedPoints}/{report.bhakootAnalysis.maxPoints} pts
                  </span>
                </div>
                <p
                  className={`text-xs font-bold ${
                    report.bhakootAnalysis.doshaStatus === 'Not Present'
                      ? 'text-[#166534]'
                      : report.bhakootAnalysis.doshaStatus === 'Cancellation Indicated'
                        ? 'text-[#92400E]'
                        : 'text-[#991B1B]'
                  }`}
                >
                  {reportCopy.statusLabel}:{' '}
                  {localizeDoshaStatus(report.bhakootAnalysis.doshaStatus, report.language)}
                </p>
                <p className="text-xs text-[#3A281E]">
                  {report.bhakootAnalysis.groomMoonSign} ↔ {report.bhakootAnalysis.brideMoonSign} (
                  <strong>{report.bhakootAnalysis.relationshipLabel}</strong>)
                </p>
                <p className="text-xs text-[#523A2B] leading-relaxed">
                  {report.bhakootAnalysis.explanation}
                </p>
                {report.bhakootAnalysis.cancellationRulesApplied.length > 0 && (
                  <p className="text-xs text-[#166534] bg-[#ECFDF3] rounded-lg p-2.5 leading-relaxed">
                    {report.bhakootAnalysis.cancellationRulesApplied.join(' ')}
                  </p>
                )}
                {report.bhakootAnalysis.rawScoreRetainedNote && (
                  <p className="text-[11px] text-[#6B5748] bg-[#FFF6DF]/70 rounded-lg p-2 leading-relaxed">
                    {report.bhakootAnalysis.rawScoreRetainedNote}
                  </p>
                )}
              </div>

              {/* Gana */}
              <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-base font-bold text-[#6B2B12]">{reportCopy.ganaCardTitle}</h4>
                  <span className="text-xs font-bold tabular-nums text-[#85420E]">
                    {report.ganaAnalysis.obtainedPoints}/{report.ganaAnalysis.maxPoints} pts
                  </span>
                </div>
                <p
                  className={`text-xs font-bold ${
                    report.ganaAnalysis.doshaStatus === 'Not Present'
                      ? 'text-[#166534]'
                      : report.ganaAnalysis.doshaStatus === 'Mild Variance'
                        ? 'text-[#92400E]'
                        : 'text-[#991B1B]'
                  }`}
                >
                  {reportCopy.statusLabel}:{' '}
                  {localizeDoshaStatus(report.ganaAnalysis.doshaStatus, report.language)}
                </p>
                <p className="text-xs text-[#3A281E]">
                  {reportCopy.groomShort}: <strong>{report.ganaAnalysis.groomGana}</strong> ·{' '}
                  {reportCopy.brideShort}: <strong>{report.ganaAnalysis.brideGana}</strong>
                </p>
                <p className="text-xs text-[#523A2B] leading-relaxed">
                  {report.ganaAnalysis.interpretation}
                </p>
              </div>
            </div>
          </div>

          {/* 5. Side-by-Side D1 Lagna & D9 Navamsa Graphical Charts */}
          <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EFE0BC]">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                  {reportCopy.chartsSectionKicker}
                </p>
                <h3 className="text-xl font-bold text-[#6B2B12] mt-0.5">
                  {reportCopy.chartsSectionTitle}
                </h3>
              </div>
              <div className="flex items-center bg-[#FFF6DF] border border-[#E5BE67] rounded-xl p-1 text-xs print:hidden">
                <button
                  type="button"
                  onClick={() => setChartStyle('north')}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    chartStyle === 'north' ? 'bg-[#6B2B12] text-[#FFFDF7]' : 'text-[#6B2B12]'
                  }`}
                >
                  North Indian
                </button>
                <button
                  type="button"
                  onClick={() => setChartStyle('south')}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    chartStyle === 'south' ? 'bg-[#6B2B12] text-[#FFFDF7]' : 'text-[#6B2B12]'
                  }`}
                >
                  South Indian
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-2 gap-5 print:gap-4">
              {[
                {
                  id: 'groom-d1',
                  title: `${report.groom.fullName} — D1 Lagna`,
                  sub: report.groom.ascendantSign
                    ? `Asc: ${report.groom.ascendantSign} · Moon: ${report.groom.moonSign}`
                    : `${reportCopy.d1SignOnlyLabel} · Moon: ${report.groom.moonSign}`,
                  chart: report.groomCharts?.D1 ?? null,
                  unavailableTitle: reportCopy.d1UnavailableTitle,
                  unavailableBody: reportCopy.d1UnavailableBody,
                },
                {
                  id: 'groom-d9',
                  title: `${report.groom.fullName} — D9 Navamsa`,
                  sub:
                    report.groom.d9Available && report.groom.d9MoonSign
                      ? `D9 Asc: ${report.groom.d9AscendantSign ?? '—'} · D9 Moon: ${report.groom.d9MoonSign}`
                      : reportCopy.unavailableTimeUnknown,
                  chart: report.groomCharts?.D9 ?? null,
                  unavailableTitle: reportCopy.d9UnavailableTitle,
                  unavailableBody: reportCopy.d9UnavailableBody,
                },
                {
                  id: 'bride-d1',
                  title: `${report.bride.fullName} — D1 Lagna`,
                  sub: report.bride.ascendantSign
                    ? `Asc: ${report.bride.ascendantSign} · Moon: ${report.bride.moonSign}`
                    : `${reportCopy.d1SignOnlyLabel} · Moon: ${report.bride.moonSign}`,
                  chart: report.brideCharts?.D1 ?? null,
                  unavailableTitle: reportCopy.d1UnavailableTitle,
                  unavailableBody: reportCopy.d1UnavailableBody,
                },
                {
                  id: 'bride-d9',
                  title: `${report.bride.fullName} — D9 Navamsa`,
                  sub:
                    report.bride.d9Available && report.bride.d9MoonSign
                      ? `D9 Asc: ${report.bride.d9AscendantSign ?? '—'} · D9 Moon: ${report.bride.d9MoonSign}`
                      : reportCopy.unavailableTimeUnknown,
                  chart: report.brideCharts?.D9 ?? null,
                  unavailableTitle: reportCopy.d9UnavailableTitle,
                  unavailableBody: reportCopy.d9UnavailableBody,
                },
              ].map(item => {
                const hasValidChart = Boolean(
                  item.chart &&
                    item.chart.signMap &&
                    typeof item.chart.signMap === 'object' &&
                    item.chart.houseMap &&
                    typeof item.chart.houseMap === 'object'
                );
                return (
                  <div
                    key={item.id}
                    className="bg-[#FFF6DF]/50 border border-[#EED7A1] rounded-xl p-3.5 text-center space-y-2 flex flex-col justify-between kundli-print-card"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-[#6B2B12] truncate">{item.title}</h4>
                      <p className="text-[11px] text-[#6B5748]">{item.sub}</p>
                    </div>
                    {hasValidChart && item.chart ? (
                      <KundliChartSvg chart={item.chart} style={chartStyle} compact />
                    ) : (
                      <div className="aspect-square w-full rounded-lg border border-dashed border-[#D9A74A] bg-[#FFFDF7] p-4 flex flex-col items-center justify-center text-center space-y-2">
                        <AlertCircle className="w-6 h-6 text-[#B45309]" />
                        <p className="text-xs font-bold text-[#6B2B12]">
                          {item.unavailableTitle}
                        </p>
                        <p className="text-[11px] text-[#6B5748] leading-relaxed">
                          {item.unavailableBody}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Additional Supported Chart Factors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
              <div className="bg-[#FFF6DF]/60 border border-[#EED7A1] rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-[#6B2B12]">
                  {reportCopy.seventhAndNavamsaTitle}
                </h4>
                <p className="text-[#4A3528] leading-relaxed">
                  <strong>{reportCopy.seventhHouseLabel}:</strong>{' '}
                  {report.supportedFactors.seventhHouseSummary}
                </p>
                <p className="text-[#4A3528] leading-relaxed">
                  <strong>{reportCopy.navamsaLabel}:</strong>{' '}
                  {report.supportedFactors.navamsaSummary}
                </p>
                <p className="text-[#4A3528] leading-relaxed">
                  <strong>{reportCopy.activeDashaLabel}:</strong>{' '}
                  {report.supportedFactors.dashaSummary}
                </p>
              </div>
              <div className="bg-[#FFF6DF]/60 border border-[#EED7A1] rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-bold text-[#6B2B12]">
                  {reportCopy.separateConsiderationsTitle}
                </h4>
                <p className="text-[#4A3528] leading-relaxed">
                  <strong>{reportCopy.kaalSarpLabel}:</strong> {reportCopy.groomShort}:{' '}
                  <strong>{report.supportedFactors.kaalSarpSeparateCheck.groomStatus}</strong> ·{' '}
                  {reportCopy.brideShort}:{' '}
                  <strong>{report.supportedFactors.kaalSarpSeparateCheck.brideStatus}</strong>.{' '}
                  {report.supportedFactors.kaalSarpSeparateCheck.note}
                </p>
                <p className="text-[#6B5748] leading-relaxed">
                  <strong>{reportCopy.pitraDoshaLabel}:</strong>{' '}
                  {report.supportedFactors.pitraDoshaNote}
                </p>
              </div>
            </div>
          </div>

          {/* 6. Observations, Detailed Explanation & Disclaimer */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#166534]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <h3 className="text-lg font-bold text-[#6B2B12]">{reportCopy.positiveObsTitle}</h3>
              </div>
              <ul className="space-y-2 text-sm text-[#4A3528] list-disc pl-5">
                {report.positiveObservations.map((obs, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {obs}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#B45309]">
                <Scale className="w-5 h-5 shrink-0" />
                <h3 className="text-lg font-bold text-[#6B2B12]">{reportCopy.factorsReviewTitle}</h3>
              </div>
              <ul className="space-y-2 text-sm text-[#4A3528] list-disc pl-5">
                {report.factorsRequiringInterpretation.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-[#6B2B12]">{reportCopy.detailedSummaryTitle}</h3>
            <p className="text-sm text-[#4A3528] leading-relaxed">{report.detailedExplanation}</p>

            {report.methodologyNotes.length > 0 && (
              <div className="pt-3 border-t border-[#EFE0BC] space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9A5B13]">
                  {reportCopy.methodologyNoteTitle}
                </p>
                <ul className="space-y-1.5 text-xs text-[#523A2B] list-disc pl-5">
                  {report.methodologyNotes.map((note, i) => (
                    <li key={i}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-3 border-t border-[#EFE0BC] space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9A5B13]">
                {reportCopy.limitationsTitle}
              </p>
              <ul className="space-y-1.5 text-xs text-[#6B5748] list-disc pl-5">
                {report.limitations.map((lim, i) => (
                  <li key={i}>{lim}</li>
                ))}
              </ul>
              <p className="text-xs italic text-[#6B5748] pt-2">{report.disclaimer}</p>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          PART 7 — COMPLETE ORIGINAL SEO EDUCATIONAL CONTENT (ALL 14 SECTIONS)
         ===================================================================== */}
      <article className="bg-[#FFFDF7] border-t border-[#EED69C] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
          {/* Sections 1, 2 & 3 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="bg-[#FFF6DF]/70 border border-[#EED7A1] rounded-2xl p-6 space-y-3">
              <h2 className="text-xl font-bold text-[#6B2B12]">1. What Is Kundli Matching?</h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                Kundli Matching—traditionally known as <em>Kundli Milan</em>, <em>Guna Milan</em>,
                or <em>Horoscope Matching</em>—is a classical Vedic astrology method for comparing
                two natal birth charts before marriage. By studying both partners’ Moon signs
                (Rashi), Janma Nakshatras, planetary placements, and divisional charts, families and
                couples explore emotional rapport, communication style, household rhythm, and shared
                long-term direction.
              </p>
            </section>

            <section className="bg-[#FFF6DF]/70 border border-[#EED7A1] rounded-2xl p-6 space-y-3">
              <h2 className="text-xl font-bold text-[#6B2B12]">
                2. Why Is Kundli Matching Important Before Marriage?
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                In Indian marriage traditions, Kundli Matching serves as a structured reflection
                tool rather than a rigid verdict. It highlights natural strengths between two
                individuals—such as mental friendship or shared emotional values—while bringing
                potential temperament differences, Manglik alignment, or Dasha transitions into open
                awareness before lifelong commitments are made.
              </p>
            </section>

            <section className="bg-[#FFF6DF]/70 border border-[#EED7A1] rounded-2xl p-6 space-y-3">
              <h2 className="text-xl font-bold text-[#6B2B12]">
                3. Does Kundli Matching Matter in Love Marriage?
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                Couples choosing a love marriage already share emotional trust, yet many still use
                Kundli Milan to understand how their personalities interact under stress, how
                domestic expectations align, and which planetary Dasha periods lie ahead. Used
                thoughtfully, Vedic chart comparison supports conscious communication and family
                reassurance without overriding personal commitment.
              </p>
            </section>
          </div>

          {/* Section 4: How Online Kundli Matching Works */}
          <section id="how-kundli-matching-works" ref={howItWorksRef} className="space-y-6">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                Transparent Step-by-Step Process
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12] mt-1">
                4. How Does Online Kundli Matching Work?
              </h2>
              <p className="text-sm text-[#523A2B] mt-2 leading-relaxed">
                Astro Milaan combines real astronomical ephemeris math with classical Jyotish
                scoring tables so every score on your screen is reproducible and transparent.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {HOW_IT_WORKS_STEPS.map(item => (
                <div
                  key={item.step}
                  className="bg-[#FFF6DF]/55 border border-[#EED7A1] rounded-2xl p-5 space-y-2"
                >
                  <span className="text-xs font-extrabold tracking-widest text-[#9A5B13] tabular-nums">
                    STEP {item.step}
                  </span>
                  <h3 className="text-base font-bold text-[#6B2B12]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#523A2B] leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: What Is Ashtakoota Guna Milan + Summary Table */}
          <section className="space-y-5">
            <div className="max-w-3xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12]">
                5. What Is Ashtakoota Guna Milan?
              </h2>
              <p className="text-sm text-[#523A2B] mt-2 leading-relaxed">
                <em>Ashta</em> means eight and <em>Koota</em> means category. Ashtakoota Guna Milan
                is the classical North Indian compatibility model that assigns progressive weights
                from 1 to 8 points across eight lunar dimensions—summing to an exact maximum of 36
                Gunas.
              </p>
            </div>

            <div className="overflow-x-auto border border-[#E5BE67] rounded-2xl bg-[#FFFDF7]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#6B2B12] text-[#FFFDF7]">
                    <th className="py-3.5 px-4 font-bold">Koota</th>
                    <th className="py-3.5 px-4 font-bold text-center">Max Points</th>
                    <th className="py-3.5 px-4 font-bold">Compatibility Focus</th>
                    <th className="py-3.5 px-4 font-bold">Classical Basis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE0BC]">
                  {ASHTAKOOTA_SUMMARY_TABLE.map(row => (
                    <tr key={row.koota} className="hover:bg-[#FFF6DF]/60">
                      <td className="py-3 px-4 font-bold text-[#6B2B12]">
                        {row.koota}{' '}
                        <span className="text-xs font-medium text-[#9A5B13]">({row.hindi})</span>
                      </td>
                      <td className="py-3 px-4 text-center font-bold tabular-nums text-[#6B2B12]">
                        {row.maxPoints}
                      </td>
                      <td className="py-3 px-4 text-[#3A281E]">{row.focusArea}</td>
                      <td className="py-3 px-4 text-xs text-[#6B5748]">{row.keyBasis}</td>
                    </tr>
                  ))}
                  <tr className="bg-[#FFF6DF] font-bold text-[#6B2B12]">
                    <td className="py-3.5 px-4">Total Ashtakoota Score</td>
                    <td className="py-3.5 px-4 text-center tabular-nums">36</td>
                    <td className="py-3.5 px-4" colSpan={2}>
                      Exact sum of all eight Kootas (1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 = 36)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 6: Understanding the Eight Kootas */}
          <section className="space-y-5">
            <div className="max-w-3xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12]">
                6. Understanding the Eight Kootas in Detail
              </h2>
              <p className="text-sm text-[#523A2B] mt-2 leading-relaxed">
                Each Koota captures a specific facet of partnership harmony. Reviewing individual
                Kootas reveals far more than looking at a headline total alone.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EIGHT_KOOTAS_DETAIL.map(k => (
                <div
                  key={k.id}
                  className="bg-[#FFF6DF]/55 border border-[#EED7A1] rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#6B2B12]">{k.title}</h3>
                    <span className="text-xs font-bold text-[#9A5B13] tabular-nums">
                      Max {k.maxPoints} {k.maxPoints === 1 ? 'pt' : 'pts'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#85420E]">{k.summary}</p>
                  <p className="text-xs sm:text-sm text-[#4A3528] leading-relaxed">
                    {k.howItWorks}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 7: Understanding Different Doshas in Kundli Matching */}
          <section className="space-y-5">
            <div className="max-w-3xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12]">
                7. Understanding Different Doshas in Kundli Matching
              </h2>
              <p className="text-sm text-[#523A2B] mt-2 leading-relaxed">
                Not every astrological Dosha belongs to Ashtakoota Guna Milan. Below we clearly
                separate Ashtakoota Doshas from planetary natal-chart factors and separate chart
                considerations so you know what is actually being measured.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {DOSHAS_GUIDE.map(d => (
                <div
                  key={d.id}
                  className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9A5B13]">
                      {d.category}
                    </p>
                    <h3 className="text-base font-bold text-[#6B2B12]">{d.title}</h3>
                    <p className="text-xs sm:text-sm text-[#4A3528] leading-relaxed">
                      {d.overview}
                    </p>
                    <p className="text-xs text-[#6B5748] leading-relaxed">{d.matchingContext}</p>
                  </div>
                  <p className="text-[11px] font-medium text-[#5A2D18] pt-2.5 border-t border-[#F3E5C2]">
                    {d.automatedStatus}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 8 & Section 9: Score Bands & Low Score Guidance */}
          <div className="space-y-8">
            <section className="space-y-5">
              <div className="max-w-3xl">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12]">
                  8. How to Understand Your Kundli Matching Score Out of 36?
                </h2>
                <p className="text-sm text-[#523A2B] mt-2 leading-relaxed">
                  Classical North Indian matching groups the 36-point Guna Milan score into four
                  interpretive bands. Always read your score band alongside Dosha cancellations and
                  individual charts.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SCORE_BANDS_GUIDE.map(band => (
                  <div
                    key={band.range}
                    className="bg-[#FFF6DF]/65 border border-[#E5BE67] rounded-2xl p-5 space-y-2.5"
                  >
                    <p className="text-lg font-extrabold text-[#6B2B12] tabular-nums">
                      {band.range}
                    </p>
                    <h3 className="text-sm font-bold text-[#85420E]">{band.label}</h3>
                    <p className="text-xs text-[#4A3528] leading-relaxed">{band.meaning}</p>
                    <p className="text-xs text-[#6B5748] pt-2 border-t border-[#EED7A1]">
                      <strong>Guidance:</strong> {band.nextStep}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-[#FFF6DF] border border-[#E5BE67] rounded-2xl p-6 sm:p-7 space-y-3">
              <h2 className="text-xl sm:text-2xl font-bold text-[#6B2B12]">
                9. What Should You Do If Your Kundli Matching Score Is Too Low?
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                A score below 18 can feel discouraging at first glance, yet experienced Vedic
                astrologers never treat a raw lunar number as a final verdict. Because Nadi (8
                points) and Bhakoot (7 points) together account for 15 of the 36 points, a single
                overlapping Nadi or Rashi axis can push an otherwise compatible pair under 18—even
                when classical cancellation rules apply.
              </p>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                If your score is low, first verify both birth dates, birth times, and birth cities.
                Next review whether Nadi or Bhakoot cancellations are present, check Graha Maitri
                (mental friendship), examine both partners’ 7th house and Navamsa (D9) charts, and
                consider consulting a qualified astrologer for holistic guidance rather than making
                fear-driven decisions.
              </p>
            </section>
          </div>

          {/* Sections 10, 11, 12, 13 & 14 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-[#FFF6DF]/55 border border-[#EED7A1] rounded-2xl p-6 space-y-2.5">
              <h2 className="text-xl font-bold text-[#6B2B12]">
                10. Kundli Matching by Date of Birth vs Name
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                Kundli Matching by date, time, and place of birth calculates the Moon’s true
                astronomical degree to identify exact Janma Rashi, Nakshatra, Pada, Lagna, and
                planetary houses. Matching strictly by spoken name guesses a Moon sign from the
                first syllable of a name—which frequently differs from the actual birth chart and
                cannot evaluate Manglik Dosha, the 7th house, or D9 Navamsa. Always prefer birth
                details whenever available.
              </p>
            </section>

            <section className="bg-[#FFF6DF]/55 border border-[#EED7A1] rounded-2xl p-6 space-y-2.5">
              <h2 className="text-xl font-bold text-[#6B2B12]">
                11. North Indian vs South Indian Kundli Matching
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                North Indian tradition uses the 36-point <strong>Ashtakoota Guna Milan</strong>{' '}
                method (Varna through Nadi) paired with diamond-style house charts. South Indian
                traditions commonly emphasize <strong>Dashakoota (10 Poruthams)</strong>—including
                Rajju, Vedha, Mahendra, and Stree Deergha—paired with fixed-sign 4×4 grid charts.
                Astro Milaan computes the complete 36-point Ashtakoota score and lets you inspect
                both North Indian and South Indian chart layouts.
              </p>
            </section>

            <section className="bg-[#FFF6DF]/55 border border-[#EED7A1] rounded-2xl p-6 space-y-2.5">
              <h2 className="text-xl font-bold text-[#6B2B12]">
                12. Importance of the 7th House in Marriage Compatibility
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                In every Janam Kundli (D1 Lagna chart), the 7th house governs committed
                partnership, spouse qualities, mutual give-and-take, and marital longevity. Even a
                high Ashtakoota score should be read alongside the condition of the 7th house, the
                dignity of the 7th lord, and the placement of relationship significators Venus and
                Jupiter—which require an accurate birth time to determine precisely.
              </p>
            </section>

            <section className="bg-[#FFF6DF]/55 border border-[#EED7A1] rounded-2xl p-6 space-y-2.5">
              <h2 className="text-xl font-bold text-[#6B2B12]">
                13. Importance of Navamsa Chart (D9)
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                The Navamsa (D9) divides each 30° zodiac sign into nine equal 3°20′ segments and is
                revered in Parashari Jyotish as the primary divisional chart of dharma and married
                life. While the D1 chart shows initial promise, the D9 chart reveals inner strength
                and how marital harmony matures over decades. Because the Navamsa Ascendant and
                Navamsa Moon shift quickly, accurate birth times are required—when birth time is
                known, Astro Milaan displays both partners’ D9 charts side-by-side, and withholds D9
                when birth time is unknown.
              </p>
            </section>

            <section className="md:col-span-2 bg-[#FFF6DF]/55 border border-[#EED7A1] rounded-2xl p-6 space-y-2.5">
              <h2 className="text-xl font-bold text-[#6B2B12]">
                14. Role of Planetary Positions and Dasha
              </h2>
              <p className="text-sm text-[#4A3528] leading-relaxed">
                Two charts can appear very harmonious on paper yet experience different life rhythms
                depending on their active <strong>Vimshottari Dasha</strong> (planetary period)
                timelines. Comparing both partners’ ongoing Mahadasha and Antardasha helps reveal
                whether both individuals are entering supportive, growth-oriented periods or
                navigating temporary career, relocation, or personal transitions that benefit from
                extra patience and mutual support. Exact Dasha balance and Antardasha boundaries
                require an accurate birth time.
              </p>
            </section>
          </div>
        </div>
      </article>

      {/* =====================================================================
          PART 8 & PART 9 — WHY CHOOSE ASTRO MILAAN & HOW WE ARE DIFFERENT
         ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14 print:hidden">
        {/* Part 8: Why Choose Astro Milaan */}
        <div className="space-y-6">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
              Built for Trust &amp; Clarity
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12] mt-1">
              Why Choose Astro Milaan?
            </h2>
            <p className="text-sm text-[#523A2B] mt-2 leading-relaxed">
              Every aspect of our Kundli Matching workflow is engineered for astronomical honesty,
              readable presentation, and genuine respect for traditional Vedic principles.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {WHY_CHOOSE_ASTRO_MILAAN.map((item, idx) => (
              <div
                key={item.title}
                className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl p-4 sm:p-5 space-y-2 shadow-sm"
              >
                <span className="text-xs font-extrabold text-[#9A5B13] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="text-sm font-bold text-[#6B2B12] leading-snug">{item.title}</h3>
                <p className="text-xs text-[#523A2B] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Part 9: How Is Astro Milaan Kundli Matching Different? */}
        <div className="bg-[#FFFDF7] border border-[#E5BE67] rounded-3xl p-6 sm:p-8 lg:p-10 space-y-6 shadow-sm">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
              Thoughtful Vedic Engineering
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12] mt-1">
              How Is Astro Milaan Kundli Matching Different?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_ASTRO_MILAAN_DIFFERENT.map(item => (
              <div key={item.title} className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#85420E]">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-[#D98A12]" />
                  <h3 className="text-sm font-bold text-[#6B2B12]">{item.title}</h3>
                </div>
                <p className="text-xs sm:text-sm text-[#523A2B] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 10 — ASTROLOGER CONSULTATION CTA SECTION
         ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 print:hidden">
        <div className="bg-[#6B2B12] text-[#FFFDF7] rounded-3xl p-7 sm:p-10 shadow-md border border-[#8E3F1C]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FFC43D]">
                Personalized Vedic Guidance
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
                Need Help Understanding Your Kundli Matching Report?
              </h2>
              <p className="text-sm text-[#F5DFB0] leading-relaxed max-w-2xl">
                Automated Ashtakoota calculations provide an excellent foundation, while nuanced
                questions—such as Nadi or Bhakoot cancellations, Manglik balance, D9 Navamsa
                dignity, or marriage timing Dashas—benefit from personal review by an experienced
                Vedic astrologer.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-wrap lg:flex-col gap-3">
              <button
                type="button"
                onClick={() => openConsultationDirectory('all')}
                className="flex-1 lg:flex-none inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#4A1C0A] text-sm font-bold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                Talk to an Astrologer
              </button>
              <button
                type="button"
                onClick={() => openConsultationDirectory('all')}
                className="flex-1 lg:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-[#FFFDF7] border border-white/25 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#FFC43D]" />
                Explore Astrologers
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 11 — EXPLORE MORE FREE ASTROLOGY TOOLS (HONEST LIVE VS PLANNED)
         ===================================================================== */}
      <section className="bg-[#FFFDF7] border-t border-[#EED69C] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
              Continue Your Vedic Journey
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12] mt-1">
              Explore More Free Astrology Tools
            </h2>
            <p className="text-sm text-[#523A2B] mt-1.5">
              Access live ASTRO MILAAN tools below. Upcoming standalone calculators are transparently
              labeled until released.
            </p>
          </div>

          {/* Live Working Tools */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <button
              type="button"
              onClick={handleOpenFreeKundli}
              className="text-left bg-[#FFF6DF]/70 hover:bg-[#FFF0C2] border border-[#E5BE67] rounded-2xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#166534]">
                  Live Tool
                </span>
                <h3 className="text-lg font-bold text-[#6B2B12]">Free Kundli</h3>
                <p className="text-xs sm:text-sm text-[#523A2B] leading-relaxed">
                  Generate your complete Janam Kundli with 16 divisional charts, Moon Sign, Sun
                  Sign, Birth Panchang, Ashtakvarga, Shadbala, Dasha, and Unicode PDF download.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12]">
                Open Free Kundli <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => openGame('love-compatibility')}
              className="text-left bg-[#FFF6DF]/70 hover:bg-[#FFF0C2] border border-[#E5BE67] rounded-2xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#166534]">
                  Live Tool
                </span>
                <h3 className="text-lg font-bold text-[#6B2B12]">Love Calculator</h3>
                <p className="text-xs sm:text-sm text-[#523A2B] leading-relaxed">
                  Explore playful zodiac chemistry and relationship compatibility insights in our
                  interactive Love Compatibility experience.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12]">
                Open Love Calculator <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenDailyHoroscope}
              className="text-left bg-[#FFF6DF]/70 hover:bg-[#FFF0C2] border border-[#E5BE67] rounded-2xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#166534]">
                  Live Tool
                </span>
                <h3 className="text-lg font-bold text-[#6B2B12]">Daily Horoscope</h3>
                <p className="text-xs sm:text-sm text-[#523A2B] leading-relaxed">
                  Read today’s planetary guidance across all twelve zodiac signs for relationships,
                  career, vitality, and mindful daily decisions.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12]">
                Open Daily Horoscope <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>

          {/* Transparently Marked Upcoming Standalone Tools */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {[
              {
                name: 'Moon Sign Calculator',
                note: 'Standalone tool planned — your exact Moon Sign is already computed inside Free Kundli.',
              },
              {
                name: 'Sun Sign Calculator',
                note: 'Standalone tool planned — your Sidereal Sun Sign is already included in Free Kundli.',
              },
              {
                name: 'Flames Calculator',
                note: 'Planned entertainment tool — currently unavailable.',
              },
              {
                name: 'Daily Panchang',
                note: 'Standalone daily Panchang planned — birth-day Panchang is available inside Free Kundli.',
              },
            ].map(tool => (
              <div
                key={tool.name}
                className="bg-[#FFFDF7] border border-dashed border-[#DFC285] rounded-2xl p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#6B2B12]">{tool.name}</h3>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C735B]">
                    Planned
                  </span>
                </div>
                <p className="text-xs text-[#6B5748] leading-relaxed">{tool.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          PART 12 — FREQUENTLY ASKED QUESTIONS (15 QUESTIONS)
         ===================================================================== */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6 print:hidden">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
            Frequently Asked Questions
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#6B2B12] mt-1">
            Kundli Matching Questions Answered
          </h2>
          <p className="text-sm text-[#6B5748] mt-1.5">
            Clear, practical answers covering Ashtakoota Guna Milan, Doshas, birth time accuracy,
            and traditional interpretation.
          </p>
        </div>

        <div className="space-y-3">
          {KUNDLI_MATCHING_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            const panelId = `kundli-matching-faq-panel-${idx}`;
            return (
              <div
                key={faq.question}
                className="bg-[#FFFDF7] border border-[#E5BE67] rounded-2xl overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FFF6DF]/60 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-bold text-[#6B2B12]">
                    {faq.question}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-[#9A5B13] shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#9A5B13] shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    className="px-5 pb-5 pt-1 text-sm text-[#4A3528] leading-relaxed border-t border-[#F3E5C2]"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Legal & Traditional Guidance Note */}
        <div className="flex items-start gap-2.5 text-xs text-[#6B5748] bg-[#FFFDF7] border border-[#EED7A1] rounded-2xl p-4">
          <Info className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Traditional Astrology Note:</strong> Kundli Matching on Astro Milaan uses real
            astronomical longitudes (VSOP87, Lahiri Ayanamsha) for calculations and presents
            classical Vedic compatibility interpretations for cultural guidance and self-reflection.
            It is not a scientific guarantee or a substitute for personal judgment, medical advice,
            or legal counsel.
          </p>
        </div>
      </section>
    </div>
  );
};
