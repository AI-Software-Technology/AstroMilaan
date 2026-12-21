import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Cloud,
  HardDrive,
  Loader2,
  MapPin,
  Pencil,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useBirthProfiles } from '../../../context/BirthProfilesContext';
import { useApp } from '../../../context/AppContext';
import {
  BirthProfileGender,
  BirthProfileRelation,
  MAX_SAVED_BIRTH_PROFILES,
  RELATION_LABELS,
  SavedBirthProfile,
  formatProfileShortDate,
} from '../../../utils/calculators/birthProfiles';
import type { GeocodedCityOption } from './VedicBirthInputForm';

const DEFAULT_CITY: GeocodedCityOption = {
  name: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  lat: 28.6139,
  lng: 77.209,
  timezone: 5.5,
  timezoneId: 'Asia/Kolkata',
};

const inputCls =
  'w-full h-10 px-3 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] placeholder:text-[#A39282] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]';

export const BirthProfileManagerModal: React.FC = () => {
  const {
    profiles,
    syncStatus,
    isManagerOpen,
    managerPrefill,
    closeManager,
    saveProfile,
    deleteProfile,
    setDefaultProfile,
    setActiveProfileId,
  } = useBirthProfiles();
  const { isAuthenticated, openAuthModal, showToast } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [relation, setRelation] = useState<BirthProfileRelation>('self');
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<BirthProfileGender>('female');
  const [dob, setDob] = useState('');
  const [tob, setTob] = useState('09:30');
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [isDefault, setIsDefault] = useState(false);

  const [cityQuery, setCityQuery] = useState('New Delhi, Delhi, India');
  const [selectedCity, setSelectedCity] = useState<GeocodedCityOption | null>(DEFAULT_CITY);
  const [cityResults, setCityResults] = useState<GeocodedCityOption[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchingCities, setSearchingCities] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetFormToPrefill = (prefill: typeof managerPrefill) => {
    setEditingId(null);
    setLabel(prefill?.label || '');
    setRelation(prefill?.relation || (profiles.length === 0 ? 'self' : 'family'));
    setFullName(prefill?.fullName || '');
    setGender(prefill?.gender || 'female');
    setDob(prefill?.dob || '');
    setTob(prefill?.tob || '09:30');
    setTimeUnknown(Boolean(prefill?.timeUnknown));
    setIsDefault(profiles.length === 0 || Boolean(prefill?.isDefault));
    if (prefill?.cityName && typeof prefill.lat === 'number' && typeof prefill.lng === 'number') {
      const c: GeocodedCityOption = {
        name: prefill.cityName,
        state: prefill.state || '',
        country: prefill.country || 'India',
        lat: prefill.lat,
        lng: prefill.lng,
        timezone: prefill.timezone ?? 5.5,
        timezoneId: prefill.timezoneId || 'Asia/Kolkata',
      };
      setSelectedCity(c);
      setCityQuery(prefill.place || `${c.name}, ${c.state}, ${c.country}`);
    } else {
      setSelectedCity(DEFAULT_CITY);
      setCityQuery('New Delhi, Delhi, India');
    }
    setFormError(null);
  };

  useEffect(() => {
    if (!isManagerOpen) return;
    resetFormToPrefill(managerPrefill);
  }, [isManagerOpen, managerPrefill]);

  useEffect(() => {
    if (!isManagerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeManager();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isManagerOpen, closeManager]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  if (!isManagerOpen) return null;

  const searchCity = (query: string) => {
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

  const startEditing = (p: SavedBirthProfile) => {
    setEditingId(p.id);
    setLabel(p.label);
    setRelation(p.relation);
    setFullName(p.fullName);
    setGender(p.gender);
    setDob(p.dob);
    setTob(p.tob);
    setTimeUnknown(p.timeUnknown);
    setIsDefault(p.isDefault);
    setSelectedCity({
      name: p.cityName,
      state: p.state,
      country: p.country,
      lat: p.lat,
      lng: p.lng,
      timezone: p.timezone,
      timezoneId: p.timezoneId,
    });
    setCityQuery(p.place);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError('Please enter a full name (at least 2 characters).');
      return;
    }
    if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      setFormError('Please choose a valid date of birth.');
      return;
    }
    if (!timeUnknown && (!tob || !/^\d{1,2}:\d{2}/.test(tob))) {
      setFormError('Please enter a valid birth time or mark birth time unknown.');
      return;
    }
    if (!selectedCity) {
      setFormError('Please select a birth city from the autocomplete suggestions.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveProfile({
        id: editingId ?? undefined,
        label: label.trim() || fullName.trim().split(/\s+/)[0] || RELATION_LABELS[relation],
        relation,
        fullName: fullName.trim(),
        gender,
        dob,
        tob: timeUnknown ? '12:00' : tob,
        timeUnknown,
        place: `${selectedCity.name}, ${selectedCity.state}, ${selectedCity.country}`,
        cityName: selectedCity.name,
        state: selectedCity.state,
        country: selectedCity.country,
        lat: selectedCity.lat,
        lng: selectedCity.lng,
        timezone: selectedCity.timezone,
        timezoneId: selectedCity.timezoneId,
        isDefault,
      });
      if (saved) {
        showToast(
          editingId ? `Updated birth profile "${saved.label}".` : `Saved birth profile "${saved.label}" for one-click autofill.`,
          'success'
        );
        resetFormToPrefill(null);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="birth-profile-manager-title"
      onClick={closeManager}
    >
      <div
        className="relative w-full max-w-3xl my-auto rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FFF6DF] border-b border-[#E5BE67]/75 px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="birth-profile-manager-title"
              className="text-lg sm:text-xl font-bold text-[#6B2B12] leading-snug"
            >
              Saved Birth Profiles
            </h2>
            <p className="mt-0.5 text-xs text-[#6B5748]">
              One-click autofill across all Vedic, Dasha, Sade Sati, Compatibility, and Numerology calculators.
            </p>
          </div>
          <button
            type="button"
            onClick={closeManager}
            aria-label="Close saved birth profiles manager"
            className="p-2 rounded-xl hover:bg-[#FFF0C2] text-[#6B2B12] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Storage & Sync Status Banner */}
          <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#523A2B]">
              {isAuthenticated && syncStatus === 'synced' ? (
                <>
                  <Cloud className="w-4 h-4 text-[#9A5B13] shrink-0" />
                  <span>
                    <strong>Account Sync Active:</strong> Your saved profiles are stored in this browser and synced with your ASTRO MILAAN account.
                  </span>
                </>
              ) : isAuthenticated && syncStatus === 'syncing' ? (
                <>
                  <Loader2 className="w-4 h-4 text-[#9A5B13] animate-spin shrink-0" />
                  <span>Syncing your birth profiles with your ASTRO MILAAN account…</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-4 h-4 text-[#9A5B13] shrink-0" />
                  <span>
                    <strong>Guest Browser Storage:</strong> Profiles work immediately on this device. Sign in to sync them across devices.
                  </span>
                </>
              )}
            </div>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  closeManager();
                  openAuthModal('login');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign In to Sync
              </button>
            )}
          </div>

          {/* Existing Profiles List */}
          {profiles.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#9A5B13]">
                  Your Profiles ({profiles.length} / {MAX_SAVED_BIRTH_PROFILES})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profiles.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                      editingId === p.id
                        ? 'bg-[#FFF6DF] border-[#D99A26]'
                        : 'bg-white border-[#EED7A1]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-sm text-[#6B2B12] truncate">{p.label}</span>
                          <span className="text-[11px] text-[#9A5B13] shrink-0">
                            · {RELATION_LABELS[p.relation]}
                          </span>
                        </div>
                        {p.isDefault && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#85420E] bg-[#FFF6DF] border border-[#E5BE67] px-2 py-0.5 rounded-md shrink-0">
                            <Star className="w-2.5 h-2.5 fill-[#D99A26] text-[#D99A26]" /> Default
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-medium text-[#3A281E]">{p.fullName}</div>
                      <div className="text-[11px] text-[#6B5748] tabular-nums">
                        {formatProfileShortDate(p.dob)} · {p.timeUnknown ? 'Time unknown' : p.tob} · {p.cityName}, {p.country}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F3E5C2]">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProfileId(p.id);
                          closeManager();
                          showToast(`Switched active profile to "${p.label}".`, 'success');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-[11px] font-semibold cursor-pointer"
                      >
                        Use Now
                      </button>
                      {!p.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultProfile(p.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#FFFDF7] hover:bg-[#FFF0C2] border border-[#DFB658] text-[#6B2B12] text-[11px] font-semibold cursor-pointer"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditing(p)}
                        aria-label={`Edit ${p.label}`}
                        className="p-1.5 rounded-lg hover:bg-[#FFF6DF] text-[#6B5748] cursor-pointer ml-auto"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteProfile(p.id);
                          if (editingId === p.id) resetFormToPrefill(null);
                          showToast(`Removed profile "${p.label}".`, 'info');
                        }}
                        aria-label={`Delete ${p.label}`}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add / Edit Form */}
          <form onSubmit={handleSubmit} className="rounded-xl bg-white border border-[#E5BE67] p-4 sm:p-5 space-y-4" noValidate>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#6B2B12]">
                {editingId ? 'Edit Saved Birth Profile' : 'Add New Birth Profile'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={() => resetFormToPrefill(null)}
                  className="text-xs font-semibold text-[#85420E] hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label htmlFor="bp-label" className="block text-xs font-semibold text-[#5A2D18]">
                  Short Label
                </label>
                <input
                  id="bp-label"
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g., Self, Partner, Mom"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="bp-relation" className="block text-xs font-semibold text-[#5A2D18]">
                  Relationship Tag
                </label>
                <select
                  id="bp-relation"
                  value={relation}
                  onChange={(e) => setRelation(e.target.value as BirthProfileRelation)}
                  className={inputCls}
                >
                  <option value="self">Self</option>
                  <option value="partner">Partner</option>
                  <option value="family">Family</option>
                  <option value="friend">Friend</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="bp-gender" className="block text-xs font-semibold text-[#5A2D18]">
                  Gender
                </label>
                <select
                  id="bp-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as BirthProfileGender)}
                  className={inputCls}
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label htmlFor="bp-name" className="block text-xs font-semibold text-[#5A2D18]">
                  Full Name <span className="text-red-700">*</span>
                </label>
                <input
                  id="bp-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Aarav Sharma"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="bp-dob" className="block text-xs font-semibold text-[#5A2D18]">
                  Date of Birth <span className="text-red-700">*</span>
                </label>
                <input
                  id="bp-dob"
                  type="date"
                  min="1900-01-01"
                  max="2100-12-31"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="bp-tob" className="block text-xs font-semibold text-[#5A2D18]">
                  Birth Time {timeUnknown ? '(Unknown)' : ''}
                </label>
                <input
                  id="bp-tob"
                  type="time"
                  value={tob}
                  disabled={timeUnknown}
                  onChange={(e) => setTob(e.target.value)}
                  className={`${inputCls} tabular-nums disabled:opacity-50`}
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6B5748] pt-0.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={timeUnknown}
                    onChange={(e) => setTimeUnknown(e.target.checked)}
                    className="rounded border-[#DFB658] accent-[#6B2B12]"
                  />
                  Birth time unknown
                </label>
              </div>
            </div>

            {/* City Autocomplete */}
            <div className="space-y-1 relative" ref={dropdownRef}>
              <label htmlFor="bp-city" className="block text-xs font-semibold text-[#5A2D18]">
                Birth City, State &amp; Country <span className="text-red-700">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#9A5B13] absolute left-3 top-3 pointer-events-none" />
                <input
                  id="bp-city"
                  type="text"
                  value={cityQuery}
                  onFocus={() => {
                    setShowDropdown(true);
                    if (cityResults.length === 0 && cityQuery.trim().length >= 2) {
                      searchCity(cityQuery.split(',')[0]);
                    }
                  }}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
                    setSelectedCity(null);
                    setShowDropdown(true);
                    searchCity(e.target.value);
                  }}
                  placeholder="Search city (e.g., Mumbai, Jaipur, London, New York)"
                  autoComplete="off"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E2C88D] bg-white text-sm text-[#3A281E] placeholder:text-[#A39282] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                />
              </div>
              {selectedCity && (
                <p className="text-[11px] text-[#6B5748] tabular-nums">
                  {selectedCity.name}, {selectedCity.state}, {selectedCity.country} ·{' '}
                  {selectedCity.lat.toFixed(2)}°N, {selectedCity.lng.toFixed(2)}°E · {selectedCity.timezoneId}
                </p>
              )}
              {showDropdown && (searchingCities || cityResults.length > 0) && (
                <div className="absolute z-30 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl bg-white border border-[#E5BE67] shadow-lg">
                  {searchingCities ? (
                    <div className="px-3 py-2 text-xs text-[#6B5748] flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching cities…
                    </div>
                  ) : (
                    cityResults.map((c, idx) => (
                      <button
                        key={`${c.name}-${c.state}-${idx}`}
                        type="button"
                        onClick={() => {
                          setSelectedCity(c);
                          setCityQuery(`${c.name}, ${c.state}, ${c.country}`);
                          setShowDropdown(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-[#FFF6DF] border-b last:border-b-0 border-[#F3E5C2] cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#6B2B12]">
                          {c.name}, {c.state}
                        </div>
                        <div className="text-[10px] text-[#6B5748] tabular-nums">
                          {c.country} · {c.timezoneId}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#523A2B] cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="rounded border-[#DFB658] accent-[#6B2B12]"
              />
              Use as my default profile to autofill calculators automatically
            </label>

            {formError && (
              <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
                {formError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#FFC43D]" />
                ) : (
                  <BookmarkPlus className="w-4 h-4 text-[#FFC43D]" />
                )}
                {editingId ? 'Update Birth Profile' : 'Save Birth Profile'}
              </button>
              <button
                type="button"
                onClick={closeManager}
                className="px-4 py-2.5 rounded-xl bg-[#FFFDF7] hover:bg-[#FFF0C2] border border-[#DFB658] text-[#6B2B12] font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
