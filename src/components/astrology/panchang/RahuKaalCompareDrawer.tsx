import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  MapPin,
  Plus,
  Search,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { MAJOR_PANCHANG_CITIES } from '../../../data/panchangCities';
import {
  DISAMBIGUATED_RAHU_KAAL_CITIES,
  normalizeLocationToken,
  normalizeStateName,
} from '../../../data/rahuKaalLocations';
import {
  RahuKaalReport,
  calculateRahuKaal,
  evaluateLiveRahuKaalState,
} from '../../../utils/panchang/rahuKaalEngine';

export interface CompareCityOption {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  isStateEstimate?: boolean;
  locationPrecisionNote?: string;
}

interface RahuKaalCompareDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  activeCity: CompareCityOption;
  liveNowMs: number;
  isTodayInActiveCity: boolean;
  onSelectCity: (city: CompareCityOption) => void;
  onShiftDay: (deltaDays: number) => void;
  onJumpToday: () => void;
}

const MAX_COMPARE_CITIES = 8;

const GLOBAL_HUB_CITIES: readonly CompareCityOption[] = [
  {
    name: 'Dubai',
    state: 'Dubai',
    country: 'United Arab Emirates',
    lat: 25.2048,
    lng: 55.2708,
    timezoneId: 'Asia/Dubai',
  },
  {
    name: 'Singapore',
    state: 'Singapore',
    country: 'Singapore',
    lat: 1.3521,
    lng: 103.8198,
    timezoneId: 'Asia/Singapore',
  },
  {
    name: 'London',
    state: 'England',
    country: 'United Kingdom',
    lat: 51.5072,
    lng: -0.1276,
    timezoneId: 'Europe/London',
  },
  {
    name: 'New York',
    state: 'New York',
    country: 'United States',
    lat: 40.7128,
    lng: -74.006,
    timezoneId: 'America/New_York',
  },
  {
    name: 'Sydney',
    state: 'New South Wales',
    country: 'Australia',
    lat: -33.8688,
    lng: 151.2093,
    timezoneId: 'Australia/Sydney',
  },
];

function makeCompareCityKey(city: Pick<CompareCityOption, 'name' | 'state' | 'country'>): string {
  return `${normalizeLocationToken(city.name)}|${normalizeStateName(city.state)}|${normalizeLocationToken(city.country)}`;
}

const BASE_COMPARE_CATALOG: readonly CompareCityOption[] = (() => {
  const merged: CompareCityOption[] = [];
  const seen = new Set<string>();
  const add = (opt: CompareCityOption) => {
    const key = makeCompareCityKey(opt);
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(opt);
  };

  for (const c of MAJOR_PANCHANG_CITIES) {
    add({
      name: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    });
  }
  for (const c of DISAMBIGUATED_RAHU_KAAL_CITIES) {
    add({
      name: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    });
  }
  for (const c of GLOBAL_HUB_CITIES) {
    add(c);
  }
  return merged;
})();

const FEATURED_QUICK_CITY_NAMES = [
  'Delhi',
  'Mumbai',
  'Kolkata',
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Guwahati',
  'Jaipur',
  'Ahmedabad',
  'Pune',
  'Varanasi',
  'Dubai',
  'London',
  'New York',
  'Singapore',
] as const;

interface ComparePreset {
  id: string;
  label: string;
  cityNames: readonly string[];
}

const COMPARE_PRESETS: readonly ComparePreset[] = [
  {
    id: 'india-metros',
    label: 'India 4 Metros',
    cityNames: ['Delhi', 'Mumbai', 'Kolkata', 'Chennai'],
  },
  {
    id: 'east-west',
    label: 'East–West Span',
    cityNames: ['Guwahati', 'Kolkata', 'Delhi', 'Mumbai'],
  },
  {
    id: 'south-west',
    label: 'South & West',
    cityNames: ['Bengaluru', 'Chennai', 'Hyderabad', 'Mumbai'],
  },
  {
    id: 'global-hubs',
    label: 'Global Hubs',
    cityNames: ['Delhi', 'Dubai', 'London', 'New York', 'Singapore'],
  },
];

function findCatalogCityByName(
  catalog: readonly CompareCityOption[],
  name: string
): CompareCityOption | undefined {
  const token = normalizeLocationToken(name);
  return catalog.find((c) => normalizeLocationToken(c.name) === token);
}

function buildDefaultSelection(
  catalog: readonly CompareCityOption[],
  activeCity: CompareCityOption
): CompareCityOption[] {
  const result: CompareCityOption[] = [];
  const seen = new Set<string>();
  const pushUnique = (city: CompareCityOption | undefined) => {
    if (!city) return;
    const key = makeCompareCityKey(city);
    if (seen.has(key)) return;
    seen.add(key);
    result.push(city);
  };

  pushUnique(activeCity);
  for (const fallbackName of ['Delhi', 'Mumbai', 'Kolkata', 'Chennai']) {
    if (result.length >= 4) break;
    pushUnique(findCatalogCityByName(catalog, fallbackName));
  }
  return result;
}

export const RahuKaalCompareDrawer: React.FC<RahuKaalCompareDrawerProps> = ({
  isOpen,
  onClose,
  selectedDate,
  activeCity,
  liveNowMs,
  isTodayInActiveCity,
  onSelectCity,
  onShiftDay,
  onJumpToday,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const catalog = useMemo(() => {
    const activeKey = makeCompareCityKey(activeCity);
    const hasActive = BASE_COMPARE_CATALOG.some((c) => makeCompareCityKey(c) === activeKey);
    return hasActive ? BASE_COMPARE_CATALOG : [activeCity, ...BASE_COMPARE_CATALOG];
  }, [activeCity]);

  const [selectedCities, setSelectedCities] = useState<CompareCityOption[]>(() =>
    buildDefaultSelection(catalog, activeCity)
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortByEarliest, setSortByEarliest] = useState<boolean>(false);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);

  // When the drawer opens, ensure the user's currently active city is included if there is room
  useEffect(() => {
    if (!isOpen) return;
    setLimitNotice(null);
    setSelectedCities((prev) => {
      if (prev.length === 0) {
        return buildDefaultSelection(catalog, activeCity);
      }
      const activeKey = makeCompareCityKey(activeCity);
      if (prev.some((c) => makeCompareCityKey(c) === activeKey)) {
        return prev;
      }
      if (prev.length < MAX_COMPARE_CITIES) {
        return [activeCity, ...prev];
      }
      return [activeCity, ...prev.slice(0, MAX_COMPARE_CITIES - 1)];
    });
  }, [isOpen, activeCity, catalog]);

  // Escape key & body scroll lock while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  const selectedKeySet = useMemo(
    () => new Set(selectedCities.map((c) => makeCompareCityKey(c))),
    [selectedCities]
  );

  // Heavy astronomical sunrise/sunset & Rahu Kaal computation runs ONLY when date or selected cities change
  const baseEntries = useMemo(() => {
    if (!isOpen) return [] as Array<{ key: string; city: CompareCityOption; baseReport: RahuKaalReport }>;
    return selectedCities.map((city) => ({
      key: makeCompareCityKey(city),
      city,
      baseReport: calculateRahuKaal({
        date: selectedDate,
        city: city.name,
        state: city.state,
        country: city.country,
        lat: city.lat,
        lng: city.lng,
        timezoneId: city.timezoneId,
        isStateEstimate: city.isStateEstimate,
        locationPrecisionNote: city.locationPrecisionNote,
      }),
    }));
  }, [isOpen, selectedCities, selectedDate]);

  // Lightweight 1-second live status evaluation (syncs countdowns with RahuKaalView's liveNowMs)
  const liveEntries = useMemo(() => {
    const evaluated = baseEntries.map((entry) => ({
      ...entry,
      report: evaluateLiveRahuKaalState(entry.baseReport, liveNowMs),
    }));

    if (!sortByEarliest) return evaluated;

    return [...evaluated].sort((a, b) => {
      const aStart = a.report.rahuKaal.startMs ?? Number.MAX_SAFE_INTEGER;
      const bStart = b.report.rahuKaal.startMs ?? Number.MAX_SAFE_INTEGER;
      return aStart - bStart;
    });
  }, [baseEntries, liveNowMs, sortByEarliest]);

  const comparisonSummary = useMemo(() => {
    const valid = liveEntries.filter(
      (item) => item.report.rahuKaal.available && item.report.rahuKaal.startMs !== null && item.report.rahuKaal.endMs !== null
    );
    if (valid.length === 0) return null;

    let earliest = valid[0];
    let latest = valid[0];
    let runningCount = 0;

    for (const item of valid) {
      if ((item.report.rahuKaal.startMs ?? 0) < (earliest.report.rahuKaal.startMs ?? 0)) {
        earliest = item;
      }
      if ((item.report.rahuKaal.endMs ?? 0) > (latest.report.rahuKaal.endMs ?? 0)) {
        latest = item;
      }
      if (item.report.liveStatus.isCurrentlyRunning) {
        runningCount += 1;
      }
    }

    const sameTimezone = valid.every(
      (item) => item.report.location.timezoneId === valid[0].report.location.timezoneId
    );
    const spreadMinutes =
      earliest.report.rahuKaal.startMs !== null && latest.report.rahuKaal.startMs !== null
        ? Math.round(
            Math.abs(
              Math.max(...valid.map((v) => v.report.rahuKaal.startMs ?? 0)) -
                Math.min(...valid.map((v) => v.report.rahuKaal.startMs ?? 0))
            ) / 60000
          )
        : 0;

    return {
      earliest,
      latest,
      runningCount,
      sameTimezone,
      spreadMinutes,
    };
  }, [liveEntries]);

  const pickerCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      const featured: CompareCityOption[] = [];
      for (const name of FEATURED_QUICK_CITY_NAMES) {
        const match = findCatalogCityByName(catalog, name);
        if (match) featured.push(match);
      }
      return featured;
    }

    return catalog
      .filter((c) => {
        const hay = `${c.name} ${c.state} ${c.country} ${c.timezoneId}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 16);
  }, [catalog, searchQuery]);

  const handleToggleCity = (city: CompareCityOption) => {
    const key = makeCompareCityKey(city);
    setLimitNotice(null);

    setSelectedCities((prev) => {
      const exists = prev.some((c) => makeCompareCityKey(c) === key);
      if (exists) {
        if (prev.length <= 1) return prev;
        return prev.filter((c) => makeCompareCityKey(c) !== key);
      }
      if (prev.length >= MAX_COMPARE_CITIES) {
        setLimitNotice(`You can compare up to ${MAX_COMPARE_CITIES} cities at once. Remove a city first to add ${city.name}.`);
        return prev;
      }
      return [...prev, city];
    });
  };

  const handleApplyPreset = (preset: ComparePreset) => {
    setLimitNotice(null);
    const resolved = preset.cityNames
      .map((name) => findCatalogCityByName(catalog, name))
      .filter((c): c is CompareCityOption => Boolean(c));
    if (resolved.length > 0) {
      setSelectedCities(resolved);
    }
  };

  const activeCityKey = makeCompareCityKey(activeCity);

  if (!isOpen) return null;

  const formattedHeaderDate =
    liveEntries[0]?.report.dateInfo.civilDateFormatted || selectedDate;
  const headerWeekdaySlot = liveEntries[0]?.report.rahuKaal
    ? `${liveEntries[0].report.dateInfo.civilWeekday} · ${liveEntries[0].report.rahuKaal.slotOrdinal} of 8 Daytime Parts`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rahu-compare-drawer-title"
      data-rahu-compare-drawer="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#2A1508]/55 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 w-full max-w-2xl h-full bg-[#FFF6DF] border-l border-[#D9B15F] shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Drawer Header */}
        <header className="shrink-0 bg-gradient-to-b from-[#FFFDF7] to-[#FFF6DF] border-b border-[#E8D4A2] px-4 sm:px-6 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#8C5A2B] uppercase flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#B47A1E]" aria-hidden="true" />
                Multi-City Vedic Solar Comparison
              </p>
              <h2
                id="rahu-compare-drawer-title"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 leading-tight"
              >
                Compare Rahu Kaal Across Cities
              </h2>
              <p className="text-xs text-[#7A5433] mt-1">
                Live sunrise-to-sunset calculations updated simultaneously for {selectedCities.length} of{' '}
                {MAX_COMPARE_CITIES} cities.
              </p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close city comparison drawer"
              className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-[#6B2B12] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Synced Date & Sort Controls */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFE0BC]">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#5C3A1E] min-w-0">
              <Calendar className="w-4 h-4 text-[#B47A1E] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="font-semibold text-[#6B2B12]">{formattedHeaderDate}</span>
                {headerWeekdaySlot && (
                  <span className="hidden sm:inline text-xs text-[#8C5A2B] ml-2">
                    ({headerWeekdaySlot})
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onShiftDay(-1)}
                aria-label="Previous day"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Prev
              </button>
              {!isTodayInActiveCity && (
                <button
                  type="button"
                  onClick={onJumpToday}
                  className="inline-flex items-center px-2.5 py-1.5 rounded-lg border border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors cursor-pointer"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={() => onShiftDay(1)}
                aria-label="Next day"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSortByEarliest((v) => !v)}
                aria-pressed={sortByEarliest}
                title="Toggle sorting by earliest Rahu Kaal start time"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  sortByEarliest
                    ? 'border-[#B47A1E] bg-[#FFC43D] text-[#4A1D0B]'
                    : 'border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-[#6B2B12]'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                {sortByEarliest ? 'Earliest First' : 'Sort Earliest'}
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {/* Quick Presets + Add/Remove City Selector */}
          <section
            aria-label="Select cities to compare"
            className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5 sm:p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] text-[#8C5A2B] uppercase">
                Quick Presets
              </span>
              <span className="text-xs font-semibold text-[#6B2B12] tabular-nums">
                {selectedCities.length} / {MAX_COMPARE_CITIES} Selected
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COMPARE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-compare-preset={preset.id}
                  onClick={() => handleApplyPreset(preset)}
                  className="px-2.5 py-2 rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/70 hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] text-center transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Search & Toggle Cities */}
            <div className="pt-2 border-t border-[#F4E6C5]">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#8C5A2B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="rahu-compare-city-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setLimitNotice(null);
                  }}
                  placeholder="Search major Indian or global cities (e.g., Jaipur, Guwahati, Dubai, London)..."
                  className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] pl-9 pr-8 py-2 text-xs sm:text-sm text-[#3B1E0D] placeholder:text-[#9A744B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear city search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C5A2B] hover:text-[#6B2B12] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {pickerCities.length === 0 ? (
                  <p className="text-xs text-[#7A5433] py-1">
                    No matching cities in quick catalog. Try Delhi, Mumbai, Kolkata, Chennai, Bengaluru, or London.
                  </p>
                ) : (
                  pickerCities.map((city) => {
                    const key = makeCompareCityKey(city);
                    const isPicked = selectedKeySet.has(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        data-compare-toggle-city={city.name}
                        aria-pressed={isPicked}
                        onClick={() => handleToggleCity(city)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          isPicked
                            ? 'border-[#B47A1E] bg-[#FFC43D] text-[#4A1D0B]'
                            : 'border-[#E8D4A2] bg-[#FFF6DF]/60 hover:bg-[#FFEDBE] text-[#6B2B12]'
                        }`}
                      >
                        {isPicked ? (
                          <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <Plus className="w-3 h-3 shrink-0 text-[#B47A1E]" aria-hidden="true" />
                        )}
                        <span>{city.name}</span>
                      </button>
                    );
                  })
                )}
              </div>

              {limitNotice && (
                <p role="alert" className="mt-2 text-xs font-medium text-[#9A3412]">
                  {limitNotice}
                </p>
              )}
            </div>
          </section>

          {/* Comparison Insight Summary Strip */}
          {comparisonSummary && (
            <section
              aria-label="Comparison summary"
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] px-3.5 py-2.5">
                <p className="text-[10px] font-bold tracking-[0.12em] text-[#8C5A2B] uppercase">
                  Earliest Start
                </p>
                <p className="text-sm font-bold text-[#6B2B12] mt-0.5 tabular-nums">
                  {comparisonSummary.earliest.city.name} ·{' '}
                  {comparisonSummary.earliest.report.rahuKaal.startTimeFormatted}
                </p>
              </div>
              <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] px-3.5 py-2.5">
                <p className="text-[10px] font-bold tracking-[0.12em] text-[#8C5A2B] uppercase">
                  Latest End
                </p>
                <p className="text-sm font-bold text-[#6B2B12] mt-0.5 tabular-nums">
                  {comparisonSummary.latest.city.name} ·{' '}
                  {comparisonSummary.latest.report.rahuKaal.endTimeFormatted}
                </p>
              </div>
              <div
                className={`rounded-xl border px-3.5 py-2.5 ${
                  comparisonSummary.runningCount > 0
                    ? 'border-[#D98218] bg-[#FFF4DC]'
                    : 'border-[#E8D4A2] bg-[#FFFDF7]'
                }`}
              >
                <p className="text-[10px] font-bold tracking-[0.12em] text-[#8C5A2B] uppercase">
                  {comparisonSummary.runningCount > 0
                    ? 'Live Active Status'
                    : comparisonSummary.sameTimezone
                      ? 'East–West Shift'
                      : 'Live Active Status'}
                </p>
                <p className="text-sm font-bold text-[#6B2B12] mt-0.5 tabular-nums">
                  {comparisonSummary.runningCount > 0
                    ? `${comparisonSummary.runningCount} ${comparisonSummary.runningCount === 1 ? 'City' : 'Cities'} Running Now`
                    : comparisonSummary.sameTimezone
                      ? `${comparisonSummary.spreadMinutes} min start spread`
                      : 'None Running Now'}
                </p>
              </div>
            </section>
          )}

          {/* City Comparison Cards */}
          <section aria-label="Compared cities Rahu Kaal timings" className="space-y-3">
            {liveEntries.map(({ key, city, report }) => {
              const isRunning = report.liveStatus.isCurrentlyRunning;
              const isUpcoming = report.liveStatus.status === 'Upcoming';
              const isActiveOnMain = key === activeCityKey;

              return (
                <article
                  key={key}
                  data-compare-city-card={city.name}
                  data-compare-running={isRunning ? 'true' : 'false'}
                  className={`rounded-2xl p-4 transition-all ${
                    isRunning
                      ? 'rahu-running-card-pulse border-2 border-[#D98218] bg-gradient-to-br from-[#FFF4DC] via-[#FFFDF7] to-[#FFEDC4]'
                      : isActiveOnMain
                        ? 'border-2 border-[#D99B16] bg-[#FFFDF7] shadow-xs'
                        : 'border border-[#E8D4A2] bg-[#FFFDF7]'
                  }`}
                >
                  {/* Top Row: City Identity + Status + Actions */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-serif font-bold text-[#6B2B12] leading-snug">
                          {city.name}
                        </h3>
                        {isActiveOnMain && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#D99B16] bg-[#FFF6DF] text-[10px] font-bold tracking-[0.08em] text-[#85420E] uppercase">
                            Current Page City
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#7A5433] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#B47A1E]" aria-hidden="true" />
                          {[city.state, city.country].filter(Boolean).join(', ')}
                        </span>
                        <span className="text-[#C7A66B]" aria-hidden="true">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Globe className="w-3 h-3 text-[#B47A1E]" aria-hidden="true" />
                          {report.location.timezoneId} ({report.location.utcOffsetFormatted})
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isActiveOnMain && (
                        <button
                          type="button"
                          data-compare-use-city={city.name}
                          onClick={() => {
                            onSelectCity(city);
                            onClose();
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D99B16] bg-[#FFC43D] hover:bg-[#F5B427] text-xs font-bold text-[#4A1D0B] transition-colors cursor-pointer"
                        >
                          Use City
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={selectedCities.length <= 1}
                        onClick={() => handleToggleCity(city)}
                        aria-label={`Remove ${city.name} from comparison`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-[#E8D4A2] bg-[#FFF6DF]/70 hover:bg-[#FEE2E2] hover:border-[#FCA5A5] text-[#7A5433] hover:text-[#991B1B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Primary Rahu Kaal Window + Live Countdown Badge */}
                  <div className="mt-3 pt-3 border-t border-[#EFE0BC] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <div className="text-[10px] font-bold tracking-[0.12em] text-[#8C5A2B] uppercase flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#B47A1E]" aria-hidden="true" />
                        Rahu Kaal ({report.rahuKaal.slotOrdinal} Part · {report.rahuKaal.durationFormatted})
                      </div>
                      {report.rahuKaal.available ? (
                        <div
                          data-compare-window={city.name}
                          className="text-lg sm:text-xl font-bold text-[#4A1D0B] mt-0.5 tabular-nums tracking-tight"
                        >
                          {report.rahuKaal.startTimeFormatted} – {report.rahuKaal.endTimeFormatted}
                        </div>
                      ) : (
                        <div className="text-sm font-semibold text-[#7A5433] mt-0.5">
                          {report.rahuKaal.unavailableReason || 'Unavailable (polar day/night)'}
                        </div>
                      )}
                    </div>

                    {/* Live Status & Second-by-Second Countdown Badge */}
                    <div className="shrink-0">
                      {isRunning ? (
                        <div
                          data-compare-running-countdown="true"
                          aria-live="polite"
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#D98218] bg-[#FFF4DC] text-xs font-bold text-[#9A3412] shadow-xs tabular-nums"
                        >
                          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D98218] opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#C2410C]" />
                          </span>
                          <span>
                            LIVE · Ends in {report.liveStatus.remainingFormatted || '0m 00s'}
                          </span>
                        </div>
                      ) : isUpcoming ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E8D4A2] bg-[#FFF6DF] text-xs font-semibold text-[#7C4A15] tabular-nums">
                          <span>Upcoming</span>
                          {report.liveStatus.remainingFormatted && (
                            <span className="text-[#9A6324]">
                              · Starts in {report.liveStatus.remainingFormatted}
                            </span>
                          )}
                        </div>
                      ) : report.liveStatus.status === 'Completed' ? (
                        <div className="inline-flex items-center px-2.5 py-1 rounded-lg border border-[#E5DCC8] bg-[#F8F3E6] text-xs font-semibold text-[#6B5A47]">
                          Completed
                        </div>
                      ) : (
                        <div className="inline-flex items-center px-2.5 py-1 rounded-lg border border-[#E5DCC8] bg-[#F8F3E6] text-xs font-semibold text-[#6B5A47]">
                          Unavailable
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Solar Reference Footer */}
                  <div className="mt-3 grid grid-cols-3 gap-2 pt-2.5 border-t border-[#F4E6C5] text-xs">
                    <div className="flex items-center gap-1.5 text-[#5C3A1E] min-w-0">
                      <Sunrise className="w-3.5 h-3.5 text-[#D98218] shrink-0" aria-hidden="true" />
                      <div className="truncate tabular-nums">
                        <span className="text-[#8C5A2B]">Rise: </span>
                        <span className="font-semibold text-[#3B1E0D]">
                          {report.sunMoonTimings.sunriseFormatted}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#5C3A1E] min-w-0">
                      <Sunset className="w-3.5 h-3.5 text-[#B45309] shrink-0" aria-hidden="true" />
                      <div className="truncate tabular-nums">
                        <span className="text-[#8C5A2B]">Set: </span>
                        <span className="font-semibold text-[#3B1E0D]">
                          {report.sunMoonTimings.sunsetFormatted}
                        </span>
                      </div>
                    </div>
                    <div className="text-right text-[#7A5433] truncate tabular-nums">
                      <span>Now: </span>
                      <span className="font-semibold text-[#3B1E0D]">
                        {report.liveStatus.referenceLocalFormatted}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </div>

        {/* Sticky Footer Note */}
        <footer className="shrink-0 border-t border-[#E8D4A2] bg-[#FFFDF7] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7A5433]">
          <span>
            Every city uses exact latitude, longitude, sunrise, sunset, and local IANA timezone.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors cursor-pointer"
          >
            Done
          </button>
        </footer>
      </aside>
    </div>
  );
};
