import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import { useBirthProfiles } from '../../../context/BirthProfilesContext';
import { SavedBirthProfile } from '../../../utils/calculators/birthProfiles';
import { BirthProfileQuickBar } from './BirthProfileQuickBar';

export interface GeocodedCityOption {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezone: number;
  timezoneId: string;
}

export interface VedicBirthFormPayload {
  fullName?: string;
  dob: string;
  tob: string;
  timeUnknown: boolean;
  place: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezone: number;
  timezoneId: string;
}

interface VedicBirthInputFormProps {
  submitLabel: string;
  requireExactTime?: boolean;
  showNameField?: boolean;
  loading?: boolean;
  errorMessage?: string | null;
  extraFieldsSlot?: React.ReactNode;
  onSubmit: (payload: VedicBirthFormPayload) => void;
  onReset: () => void;
  onInputChange?: () => void;
}

const DEFAULT_CITY: GeocodedCityOption = {
  name: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  lat: 28.6139,
  lng: 77.209,
  timezone: 5.5,
  timezoneId: 'Asia/Kolkata',
};

export const VedicBirthInputForm: React.FC<VedicBirthInputFormProps> = ({
  submitLabel,
  requireExactTime = false,
  showNameField = false,
  loading = false,
  errorMessage = null,
  extraFieldsSlot,
  onSubmit,
  onReset,
  onInputChange,
}) => {
  const { activeProfile } = useBirthProfiles();
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('1995-08-15');
  const [tob, setTob] = useState('09:30');
  const [timeUnknown, setTimeUnknown] = useState(false);

  const [cityQuery, setCityQuery] = useState('New Delhi, Delhi, India');
  const [selectedCity, setSelectedCity] = useState<GeocodedCityOption | null>(DEFAULT_CITY);
  const [cityResults, setCityResults] = useState<GeocodedCityOption[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchingCities, setSearchingCities] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAppliedProfileRef = useRef<string | null>(null);

  const applySavedProfile = (profile: SavedBirthProfile, notifyChange = true) => {
    setFullName(profile.fullName);
    setDob(profile.dob);
    setTob(profile.tob || '09:30');
    setTimeUnknown(requireExactTime ? false : profile.timeUnknown);
    setSelectedCity({
      name: profile.cityName,
      state: profile.state,
      country: profile.country,
      lat: profile.lat,
      lng: profile.lng,
      timezone: profile.timezone,
      timezoneId: profile.timezoneId,
    });
    setCityQuery(profile.place);
    setSelectedProfileId(profile.id);
    setLocalError(
      requireExactTime && profile.timeUnknown
        ? `"${profile.label}" has birth time marked unknown — please enter an exact birth time above for accurate Ascendant calculation.`
        : null
    );
    if (notifyChange) onInputChange?.();
  };

  // Auto-fill from active saved profile on mount or whenever user selects a new active profile
  useEffect(() => {
    if (!activeProfile) return;
    const token = `${activeProfile.id}:${activeProfile.updatedAt}`;
    if (lastAppliedProfileRef.current === token) return;
    lastAppliedProfileRef.current = token;
    applySavedProfile(activeProfile, false);
  }, [activeProfile, requireExactTime]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchCityQuery = (query: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setCityResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearchingCities(true);
      try {
        const res = await fetch(`/api/kundli/cities?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setCityResults(Array.isArray(data.cities) ? data.cities : []);
        }
      } catch {
        setCityResults([]);
      } finally {
        setSearchingCities(false);
      }
    }, 220);
  };

  const handleFieldChange = () => {
    setLocalError(null);
    onInputChange?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (showNameField && fullName.trim().length < 2) {
      setLocalError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      setLocalError('Please select a valid date of birth.');
      return;
    }
    const effectiveUnknown = requireExactTime ? false : timeUnknown;
    if (!effectiveUnknown && (!tob || !/^\d{1,2}:\d{2}/.test(tob))) {
      setLocalError('Please enter your exact birth time (HH:MM).');
      return;
    }
    if (!selectedCity) {
      setLocalError('Please select a valid birth city from the autocomplete suggestions so coordinates and timezone resolve accurately.');
      return;
    }

    onSubmit({
      fullName: showNameField ? fullName.trim() : undefined,
      dob,
      tob: effectiveUnknown ? '12:00' : tob,
      timeUnknown: effectiveUnknown,
      place: `${selectedCity.name}, ${selectedCity.state}, ${selectedCity.country}`,
      state: selectedCity.state,
      country: selectedCity.country,
      lat: selectedCity.lat,
      lng: selectedCity.lng,
      timezone: selectedCity.timezone,
      timezoneId: selectedCity.timezoneId,
    });
  };

  const handleReset = () => {
    setFullName('');
    setDob('');
    setTob('09:30');
    setTimeUnknown(false);
    setCityQuery('');
    setSelectedCity(null);
    setCityResults([]);
    setSelectedProfileId(null);
    setLocalError(null);
    onReset();
  };

  const displayError = localError || errorMessage;

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <BirthProfileQuickBar
        mode="single"
        selectedProfileId={selectedProfileId}
        helperHint="One-click fills DOB, birth time & city"
        onSelectProfile={(p) => applySavedProfile(p, true)}
        currentDraft={
          dob
            ? {
                fullName: fullName.trim() || undefined,
                dob,
                tob,
                timeUnknown,
                cityName: selectedCity?.name,
                state: selectedCity?.state,
                country: selectedCity?.country,
                place: selectedCity
                  ? `${selectedCity.name}, ${selectedCity.state}, ${selectedCity.country}`
                  : undefined,
                lat: selectedCity?.lat,
                lng: selectedCity?.lng,
                timezone: selectedCity?.timezone,
                timezoneId: selectedCity?.timezoneId,
              }
            : null
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {showNameField && (
          <div className="space-y-1.5">
            <label htmlFor="vedic-full-name" className="block text-xs font-semibold text-[#5A2D18]">
              Full Name <span className="text-[#B42318]">*</span>
            </label>
            <input
              id="vedic-full-name"
              type="text"
              value={fullName}
              onChange={e => {
                setFullName(e.target.value);
                handleFieldChange();
              }}
              placeholder="e.g., Aarav Sharma"
              className="w-full h-11 px-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] placeholder:text-[#A39282] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="vedic-dob" className="block text-xs font-semibold text-[#5A2D18]">
            Date of Birth <span className="text-[#B42318]">*</span>
          </label>
          <input
            id="vedic-dob"
            type="date"
            value={dob}
            max="2100-12-31"
            min="1900-01-01"
            onChange={e => {
              setDob(e.target.value);
              handleFieldChange();
            }}
            className="w-full h-11 px-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="vedic-tob" className="block text-xs font-semibold text-[#5A2D18]">
            Exact Birth Time {!requireExactTime && timeUnknown ? '(Disabled)' : <span className="text-[#B42318]">*</span>}
          </label>
          <input
            id="vedic-tob"
            type="time"
            value={tob}
            disabled={!requireExactTime && timeUnknown}
            onChange={e => {
              setTob(e.target.value);
              handleFieldChange();
            }}
            className="w-full h-11 px-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] tabular-nums disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
          />
          {!requireExactTime && (
            <label className="inline-flex items-center gap-2 text-xs text-[#6B5748] pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={timeUnknown}
                onChange={e => {
                  setTimeUnknown(e.target.checked);
                  handleFieldChange();
                }}
                className="rounded border-[#E2C88D] text-[#6B2B12] focus:ring-[#FFC43D]"
              />
              Birth time unknown (limits Ascendant/house features)
            </label>
          )}
        </div>

        <div className={`space-y-1.5 relative ${showNameField ? 'sm:col-span-2 lg:col-span-3' : 'sm:col-span-2 lg:col-span-1'}`} ref={dropdownRef}>
          <label htmlFor="vedic-city" className="block text-xs font-semibold text-[#5A2D18]">
            Birth City, State &amp; Country <span className="text-[#B42318]">*</span>
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-[#9A5B13] absolute left-3 top-3.5 pointer-events-none" />
            <input
              id="vedic-city"
              type="text"
              value={cityQuery}
              onFocus={() => {
                setShowDropdown(true);
                if (cityResults.length === 0 && cityQuery.trim().length >= 2) {
                  searchCityQuery(cityQuery.split(',')[0]);
                }
              }}
              onChange={e => {
                const v = e.target.value;
                setCityQuery(v);
                setSelectedCity(null);
                setShowDropdown(true);
                searchCityQuery(v);
                handleFieldChange();
              }}
              placeholder="Search city (e.g., Mumbai, Jaipur, London, New York)"
              autoComplete="off"
              className="w-full h-11 pl-9 pr-3.5 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] placeholder:text-[#A39282] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
            />
          </div>

          {selectedCity && (
            <p className="text-[11px] text-[#6B5748] tabular-nums">
              Resolved: {selectedCity.name}, {selectedCity.state}, {selectedCity.country} ·{' '}
              {selectedCity.lat.toFixed(2)}°N, {selectedCity.lng.toFixed(2)}°E · {selectedCity.timezoneId}
            </p>
          )}

          {showDropdown && (searchingCities || cityResults.length > 0) && (
            <div className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl bg-white border border-[#E5BE67] shadow-lg">
              {searchingCities && (
                <div className="px-3.5 py-2.5 text-xs text-[#6B5748] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A5B13]" /> Searching cities…
                </div>
              )}
              {!searchingCities &&
                cityResults.map((c, idx) => (
                  <button
                    key={`${c.name}-${c.state}-${c.country}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedCity(c);
                      setCityQuery(`${c.name}, ${c.state}, ${c.country}`);
                      setShowDropdown(false);
                      handleFieldChange();
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#FFF6DF] border-b last:border-b-0 border-[#EFE0BC] transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-[#6B2B12]">
                      {c.name}, {c.state}
                    </div>
                    <div className="text-[11px] text-[#6B5748] tabular-nums">
                      {c.country} · {c.timezoneId} ({c.lat.toFixed(2)}, {c.lng.toFixed(2)})
                    </div>
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      {extraFieldsSlot}

      {displayError && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF2F2] border border-[#F5B7B1] px-4 py-3 text-xs sm:text-sm text-[#991B1B]"
        >
          {displayError}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] font-bold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#FFC43D]" /> Calculating…
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#FFC43D]" /> {submitLabel}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFF0C2] border border-[#DFB658] text-[#6B2B12] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </button>
      </div>
    </form>
  );
};
