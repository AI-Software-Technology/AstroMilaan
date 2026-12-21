import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileDown,
  Info,
  Loader2,
  MapPin,
  Search,
  Share2,
  Sparkles,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';
import { DEFAULT_PANCHANG_CITY, MAJOR_PANCHANG_CITIES } from '../../../data/panchangCities';
import {
  DISAMBIGUATED_RAHU_KAAL_CITIES,
  INDIAN_STATE_REPRESENTATIVES,
  findIndianStateRepresentative,
  normalizeLocationToken,
  normalizeStateName,
} from '../../../data/rahuKaalLocations';
import { SHUBH_MUHURAT_OCCASION_PROFILES } from '../../../data/shubhMuhuratContent';
import {
  ShubhMuhuratItem,
  ShubhMuhuratOccasionId,
  ShubhMuhuratReport,
  SupportedMuhuratYear,
  UpcomingMuhuratsSummary,
  calculateShubhMuhurats,
  calculateUpcomingMuhuratsSummary,
  isValidMuhuratOccasion,
} from '../../../utils/panchang/shubhMuhuratEngine';
import { ShubhMuhuratDetailModal } from './ShubhMuhuratDetailModal';
import { ShubhMuhuratEducationSection } from './ShubhMuhuratEducationSection';
import { MuhuratDateIntervalCalculator } from './MuhuratDateIntervalCalculator';

interface CitySearchOption {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  isStateEstimate?: boolean;
  locationPrecisionNote?: string;
}

const MONTH_OPTIONS: { value: 'all' | number; label: string }[] = [
  { value: 'all', label: 'All Months' },
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

const DEFAULT_CITY_OPTION: CitySearchOption = {
  name: DEFAULT_PANCHANG_CITY.name,
  state: DEFAULT_PANCHANG_CITY.state,
  country: DEFAULT_PANCHANG_CITY.country,
  lat: DEFAULT_PANCHANG_CITY.lat,
  lng: DEFAULT_PANCHANG_CITY.lng,
  timezoneId: DEFAULT_PANCHANG_CITY.timezoneId,
};

const LOCAL_CITY_OPTIONS: CitySearchOption[] = (() => {
  const seen = new Set<string>();
  const out: CitySearchOption[] = [];
  const push = (item: CitySearchOption) => {
    const key = `${normalizeLocationToken(item.name)}|${normalizeStateName(item.state)}|${item.lat.toFixed(2)}|${item.lng.toFixed(2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };
  for (const c of MAJOR_PANCHANG_CITIES) {
    push({
      name: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    });
  }
  for (const c of DISAMBIGUATED_RAHU_KAAL_CITIES) {
    push({
      name: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    });
  }
  return out;
})();

const QUICK_MAJOR_CITIES: CitySearchOption[] = MAJOR_PANCHANG_CITIES.slice(0, 10).map((c) => ({
  name: c.name,
  state: c.state,
  country: c.country,
  lat: c.lat,
  lng: c.lng,
  timezoneId: c.timezoneId,
}));

function readInitialFilters(): {
  occasion: ShubhMuhuratOccasionId;
  year: SupportedMuhuratYear;
  month: 'all' | number;
  onlyUpcoming: boolean;
  city: CitySearchOption;
  state: string;
} {
  if (typeof window === 'undefined') {
    return {
      occasion: 'marriage',
      year: 2026,
      month: 'all',
      onlyUpcoming: false,
      city: DEFAULT_CITY_OPTION,
      state: DEFAULT_CITY_OPTION.state,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const rawOcc = (params.get('occasion') || '').trim().toLowerCase();
  const occasion: ShubhMuhuratOccasionId = isValidMuhuratOccasion(rawOcc) ? rawOcc : 'marriage';

  const rawYear = Number(params.get('year'));
  const year: SupportedMuhuratYear = rawYear === 2027 ? 2027 : 2026;

  const rawMonth = (params.get('month') || '').trim().toLowerCase();
  let month: 'all' | number = 'all';
  if (rawMonth && rawMonth !== 'all') {
    const num = Number(rawMonth);
    if (Number.isInteger(num) && num >= 1 && num <= 12) {
      month = num;
    }
  }

  const onlyUpcoming = params.get('onlyUpcoming') === 'true';
  const cityParam = (params.get('city') || '').trim();
  const stateParam = (params.get('state') || '').trim();

  let city = DEFAULT_CITY_OPTION;
  let state = DEFAULT_CITY_OPTION.state;

  if (cityParam) {
    const normCity = normalizeLocationToken(cityParam);
    const normState = stateParam ? normalizeStateName(stateParam) : '';
    const matches = LOCAL_CITY_OPTIONS.filter((c) => {
      if (normalizeLocationToken(c.name) !== normCity) return false;
      if (!normState) return true;
      const st = normalizeStateName(c.state);
      return st === normState || st.includes(normState) || normState.includes(st);
    });
    if (matches.length === 1) {
      city = matches[0];
      const rep = findIndianStateRepresentative(matches[0].state);
      state = rep ? rep.state : matches[0].state;
    }
  } else if (stateParam) {
    const rep = findIndianStateRepresentative(stateParam);
    if (rep) {
      city = {
        name: rep.representativeCity,
        state: rep.state,
        country: rep.country,
        lat: rep.lat,
        lng: rep.lng,
        timezoneId: rep.timezoneId,
        isStateEstimate: true,
        locationPrecisionNote: `State-level estimate for ${rep.state} based on ${rep.representativeCity} (${rep.lat.toFixed(4)}°N, ${rep.lng.toFixed(4)}°E). Select your exact city for local sunrise precision.`,
      };
      state = rep.state;
    }
  }

  return { occasion, year, month, onlyUpcoming, city, state };
}

export const ShubhMuhuratView: React.FC = () => {
  const { setCurrentTab, openAstroSubPage, openConsultationDirectory, showToast } = useApp();
  const initialRef = useRef(readInitialFilters());

  // Applied active filters
  const [activeOccasion, setActiveOccasion] = useState<ShubhMuhuratOccasionId>(
    initialRef.current.occasion
  );
  const [activeYear, setActiveYear] = useState<SupportedMuhuratYear>(initialRef.current.year);
  const [activeMonth, setActiveMonth] = useState<'all' | number>(initialRef.current.month);
  const [activeOnlyUpcoming, setActiveOnlyUpcoming] = useState<boolean>(
    initialRef.current.onlyUpcoming
  );
  const [activeCity, setActiveCity] = useState<CitySearchOption>(initialRef.current.city);

  // Draft Finder controls
  const [draftOccasion, setDraftOccasion] = useState<ShubhMuhuratOccasionId>(
    initialRef.current.occasion
  );
  const [draftYear, setDraftYear] = useState<SupportedMuhuratYear>(initialRef.current.year);
  const [draftMonth, setDraftMonth] = useState<'all' | number>(initialRef.current.month);
  const [draftOnlyUpcoming, setDraftOnlyUpcoming] = useState<boolean>(
    initialRef.current.onlyUpcoming
  );
  const [includeDetailedPanchang, setIncludeDetailedPanchang] = useState<boolean>(true);
  const [selectedState, setSelectedState] = useState<string>(initialRef.current.state);
  const [cityQuery, setCityQuery] = useState<string>(
    [initialRef.current.city.name, initialRef.current.city.state].filter(Boolean).join(', ')
  );
  const [draftCity, setDraftCity] = useState<CitySearchOption | null>(initialRef.current.city);

  // Autocomplete UI state
  const [showCityDropdown, setShowCityDropdown] = useState<boolean>(false);
  const [citySuggestions, setCitySuggestions] = useState<CitySearchOption[]>(
    LOCAL_CITY_OPTIONS.slice(0, 16)
  );
  const [isSearchingCities, setIsSearchingCities] = useState<boolean>(false);
  const cityContainerRef = useRef<HTMLDivElement | null>(null);

  // Results & Loading/Error states
  const [report, setReport] = useState<ShubhMuhuratReport>(() =>
    calculateShubhMuhurats({
      occasion: initialRef.current.occasion,
      year: initialRef.current.year,
      month: initialRef.current.month,
      onlyUpcoming: initialRef.current.onlyUpcoming,
      includeDetailedPanchang: true,
      city: initialRef.current.city.name,
      state: initialRef.current.city.state,
      country: initialRef.current.city.country,
      lat: initialRef.current.city.lat,
      lng: initialRef.current.city.lng,
      timezoneId: initialRef.current.city.timezoneId,
      isStateEstimate: initialRef.current.city.isStateEstimate,
      locationPrecisionNote: initialRef.current.city.locationPrecisionNote,
    })
  );
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);
  const [finderError, setFinderError] = useState<string | null>(null);

  // Upcoming Muhurats Section state
  const [upcomingSummary, setUpcomingSummary] = useState<UpcomingMuhuratsSummary>(() =>
    calculateUpcomingMuhuratsSummary({
      city: initialRef.current.city.name,
      state: initialRef.current.city.state,
      country: initialRef.current.city.country,
      lat: initialRef.current.city.lat,
      lng: initialRef.current.city.lng,
      timezoneId: initialRef.current.city.timezoneId,
      isStateEstimate: initialRef.current.city.isStateEstimate,
      locationPrecisionNote: initialRef.current.city.locationPrecisionNote,
      perOccasionLimit: 3,
    })
  );
  const [upcomingCategoryFilter, setUpcomingCategoryFilter] = useState<
    'all' | ShubhMuhuratOccasionId
  >('all');

  // Detail modal, PDF export, Date Interval Calculator & Hero fallback
  const [detailItem, setDetailItem] = useState<ShubhMuhuratItem | null>(null);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);
  const [intervalStartDate, setIntervalStartDate] = useState<string>(() => {
    return report.muhurats[0]?.date || upcomingSummary.items[0]?.date || '2026-02-06';
  });
  const [intervalEndDate, setIntervalEndDate] = useState<string>(() => {
    const first = report.muhurats[0]?.date || upcomingSummary.items[0]?.date;
    const second =
      report.muhurats.find((m) => m.date !== first)?.date ||
      upcomingSummary.items.find((m) => m.date !== first)?.date;
    return second || '2026-03-01';
  });
  const [heroImageFailed, setHeroImageFailed] = useState<boolean>(false);

  // Close autocomplete on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (cityContainerRef.current && !cityContainerRef.current.contains(e.target as Node)) {
        setShowCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Debounced city search combining local catalog + backend /api/panchang/cities
  useEffect(() => {
    const trimmed = cityQuery.trim();
    const normQ = normalizeLocationToken(trimmed);
    const normState = selectedState ? normalizeStateName(selectedState) : '';

    const localFiltered = LOCAL_CITY_OPTIONS.filter((c) => {
      const stateOk =
        !normState ||
        normalizeStateName(c.state) === normState ||
        normalizeStateName(c.state).includes(normState) ||
        normState.includes(normalizeStateName(c.state));
      if (!trimmed) return stateOk;
      const haystack = normalizeLocationToken(`${c.name} ${c.state} ${c.country}`);
      return haystack.includes(normQ) && (normQ.length >= 3 ? true : stateOk);
    });

    setCitySuggestions(localFiltered.slice(0, 18));

    if (trimmed.length < 2) {
      setIsSearchingCities(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearchingCities(true);
      try {
        const qs = new URLSearchParams({ q: trimmed });
        if (selectedState) qs.set('state', selectedState);
        const res = await fetch(`/api/panchang/cities?${qs.toString()}`);
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data?.cities) && data.cities.length > 0) {
          const merged: CitySearchOption[] = [];
          const seen = new Set<string>();
          for (const item of [...localFiltered, ...data.cities]) {
            if (!item || typeof item.name !== 'string') continue;
            const latNum = Number(item.lat);
            const lngNum = Number(item.lng);
            if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) continue;
            const key = `${normalizeLocationToken(item.name)}|${normalizeStateName(item.state || '')}`;
            if (seen.has(key)) continue;
            seen.add(key);
            merged.push({
              name: item.name,
              state: item.state || '',
              country: item.country || 'India',
              lat: latNum,
              lng: lngNum,
              timezoneId: item.timezoneId || 'Asia/Kolkata',
            });
          }
          setCitySuggestions(merged.slice(0, 18));
        }
      } catch {
        // Local catalog suggestions remain available
      } finally {
        if (!cancelled) setIsSearchingCities(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cityQuery, selectedState]);

  // Fetch authoritative backend Shubh Muhurat report whenever active filters change
  const fetchMuhuratReport = useCallback(
    async (params: {
      occasion: ShubhMuhuratOccasionId;
      year: SupportedMuhuratYear;
      month: 'all' | number;
      onlyUpcoming: boolean;
      includeDetailed: boolean;
      city: CitySearchOption;
      rawCityQuery?: string;
      rawState?: string;
    }) => {
      setIsLoadingReport(true);
      setFinderError(null);

      try {
        const qs = new URLSearchParams({
          occasion: params.occasion,
          year: String(params.year),
          month: String(params.month),
          onlyUpcoming: String(params.onlyUpcoming),
          includeDetailedPanchang: String(params.includeDetailed),
        });

        if (params.rawCityQuery) {
          qs.set('city', params.rawCityQuery);
          if (params.rawState) qs.set('state', params.rawState);
        } else {
          qs.set('city', params.city.name);
          if (params.city.state) qs.set('state', params.city.state);
          qs.set('latitude', String(params.city.lat));
          qs.set('longitude', String(params.city.lng));
          qs.set('timezone', params.city.timezoneId);
        }

        const res = await fetch(`/api/shubh-muhurat?${qs.toString()}`);
        const payload = await res.json();

        if (!res.ok) {
          setFinderError(
            payload?.error || 'Unable to resolve the requested city or Muhurat filters.'
          );
          return;
        }

        if (payload?.report) {
          setReport(payload.report as ShubhMuhuratReport);
          const resolvedLoc = payload.report.location as ShubhMuhuratReport['location'];
          const updatedCity: CitySearchOption = {
            name: resolvedLoc.city,
            state: resolvedLoc.state,
            country: resolvedLoc.country,
            lat: resolvedLoc.lat,
            lng: resolvedLoc.lng,
            timezoneId: resolvedLoc.timezoneId,
            isStateEstimate: resolvedLoc.isStateEstimate,
            locationPrecisionNote: resolvedLoc.locationPrecisionNote,
          };
          setActiveCity(updatedCity);
          setDraftCity(updatedCity);
        }
      } catch {
        // Fallback to local deterministic astronomy engine ONLY when the location itself is already validated
        if (!params.rawCityQuery) {
          const localReport = calculateShubhMuhurats({
            occasion: params.occasion,
            year: params.year,
            month: params.month,
            onlyUpcoming: params.onlyUpcoming,
            includeDetailedPanchang: params.includeDetailed,
            city: params.city.name,
            state: params.city.state,
            country: params.city.country,
            lat: params.city.lat,
            lng: params.city.lng,
            timezoneId: params.city.timezoneId,
            isStateEstimate: params.city.isStateEstimate,
            locationPrecisionNote: params.city.locationPrecisionNote,
          });
          setReport(localReport);
        } else {
          setFinderError('Unable to reach the server to verify that city. Please select a city from the list.');
        }
      } finally {
        setIsLoadingReport(false);
      }
    },
    []
  );

  // Synchronize Upcoming Muhurats whenever active city changes
  useEffect(() => {
    let cancelled = false;
    const localSummary = calculateUpcomingMuhuratsSummary({
      city: activeCity.name,
      state: activeCity.state,
      country: activeCity.country,
      lat: activeCity.lat,
      lng: activeCity.lng,
      timezoneId: activeCity.timezoneId,
      isStateEstimate: activeCity.isStateEstimate,
      locationPrecisionNote: activeCity.locationPrecisionNote,
      perOccasionLimit: 3,
    });
    setUpcomingSummary(localSummary);

    const qs = new URLSearchParams({
      city: activeCity.name,
      state: activeCity.state,
      latitude: String(activeCity.lat),
      longitude: String(activeCity.lng),
      timezone: activeCity.timezoneId,
      limit: '3',
    });

    fetch(`/api/shubh-muhurat/upcoming?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.upcoming) {
          setUpcomingSummary(data.upcoming as UpcomingMuhuratsSummary);
        }
      })
      .catch(() => {
        // Local astronomical summary already displayed
      });

    return () => {
      cancelled = true;
    };
  }, [activeCity]);

  const handleStateChange = (newState: string) => {
    setSelectedState(newState);
    setFinderError(null);
    if (!newState) return;
    const rep = findIndianStateRepresentative(newState);
    if (rep) {
      const stateCity: CitySearchOption = {
        name: rep.representativeCity,
        state: rep.state,
        country: rep.country,
        lat: rep.lat,
        lng: rep.lng,
        timezoneId: rep.timezoneId,
        isStateEstimate: true,
        locationPrecisionNote: `State-level estimate for ${rep.state} based on ${rep.representativeCity} (${rep.lat.toFixed(4)}°N, ${rep.lng.toFixed(4)}°E). Select your exact city for local sunrise precision.`,
      };
      setDraftCity(stateCity);
      setCityQuery(`${rep.representativeCity}, ${rep.state}`);
    }
  };

  const handleSelectCitySuggestion = (option: CitySearchOption) => {
    setDraftCity(option);
    setCityQuery([option.name, option.state].filter(Boolean).join(', '));
    const rep = findIndianStateRepresentative(option.state);
    if (rep) setSelectedState(rep.state);
    setShowCityDropdown(false);
    setFinderError(null);
  };

  const handleFinderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFinderError(null);

    const trimmedQuery = cityQuery.trim();
    if (!trimmedQuery && !draftCity) {
      setFinderError('Please enter or select a valid city to calculate location-specific Muhurats.');
      return;
    }

    setActiveOccasion(draftOccasion);
    setActiveYear(draftYear);
    setActiveMonth(draftMonth);
    setActiveOnlyUpcoming(draftOnlyUpcoming);

    if (draftCity) {
      setActiveCity(draftCity);
      await fetchMuhuratReport({
        occasion: draftOccasion,
        year: draftYear,
        month: draftMonth,
        onlyUpcoming: draftOnlyUpcoming,
        includeDetailed: includeDetailedPanchang,
        city: draftCity,
      });
    } else {
      // Unresolved typed city -> validate strictly via backend API (never silent Delhi fallback)
      const typedCityName = trimmedQuery.split(',')[0].trim();
      const typedState = trimmedQuery.includes(',')
        ? trimmedQuery.split(',').slice(1).join(',').trim()
        : selectedState;
      await fetchMuhuratReport({
        occasion: draftOccasion,
        year: draftYear,
        month: draftMonth,
        onlyUpcoming: draftOnlyUpcoming,
        includeDetailed: includeDetailedPanchang,
        city: activeCity,
        rawCityQuery: typedCityName,
        rawState: typedState,
      });
    }
  };

  const handleStepMonth = async (delta: -1 | 1) => {
    let nextYear: SupportedMuhuratYear = activeYear;
    let nextMonth: number;

    if (activeMonth === 'all') {
      nextMonth = delta === 1 ? 1 : 12;
    } else {
      const candidate = activeMonth + delta;
      if (candidate < 1) {
        if (activeYear === 2027) {
          nextYear = 2026;
          nextMonth = 12;
        } else {
          return;
        }
      } else if (candidate > 12) {
        if (activeYear === 2026) {
          nextYear = 2027;
          nextMonth = 1;
        } else {
          return;
        }
      } else {
        nextMonth = candidate;
      }
    }

    setActiveYear(nextYear);
    setDraftYear(nextYear);
    setActiveMonth(nextMonth);
    setDraftMonth(nextMonth);

    await fetchMuhuratReport({
      occasion: activeOccasion,
      year: nextYear,
      month: nextMonth,
      onlyUpcoming: activeOnlyUpcoming,
      includeDetailed: includeDetailedPanchang,
      city: activeCity,
    });
  };

  const handleExploreOccasionInFinder = async (
    occasion: ShubhMuhuratOccasionId,
    year: SupportedMuhuratYear
  ) => {
    setDraftOccasion(occasion);
    setActiveOccasion(occasion);
    setDraftYear(year);
    setActiveYear(year);
    setDraftMonth('all');
    setActiveMonth('all');
    setDraftOnlyUpcoming(false);
    setActiveOnlyUpcoming(false);

    const finderEl = document.getElementById('muhurat-finder');
    finderEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    await fetchMuhuratReport({
      occasion,
      year,
      month: 'all',
      onlyUpcoming: false,
      includeDetailed: includeDetailedPanchang,
      city: activeCity,
    });
  };

  const handleNavigateServiceSlug = (slug: string, extraQuery?: Record<string, string>) => {
    const target = getAstroSubPageBySlug(slug);
    if (!target) return;
    openAstroSubPage(target);
    if (extraQuery && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      for (const [k, v] of Object.entries(extraQuery)) {
        if (v) url.searchParams.set(k, v);
      }
      window.history.replaceState({}, '', url.pathname + url.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewPanchangForDate = (date: string) => {
    setDetailItem(null);
    handleNavigateServiceSlug('today-panchang', {
      date,
      city: report.location.city,
      state: report.location.state,
    });
  };

  const handleShareMuhurat = async (item?: ShubhMuhuratItem) => {
    const shareTitle = item
      ? `${item.occasionLabel} on ${item.civilDateFormatted} (${report.location.city}) | ASTRO MILAAN`
      : `${report.occasion.label} ${report.filters.year} for ${report.location.city} | ASTRO MILAAN`;
    const shareText = item
      ? `${item.occasionLabel} in ${report.location.city}: ${item.civilDateFormatted}, ${item.muhuratStartFormatted} – ${item.muhuratEndFormatted} (${item.paksha} ${item.tithi}, ${item.nakshatra} Nakshatra, ${item.hinduVaar}).`
      : `Explore ${report.occasion.label} ${report.filters.year} timings for ${report.location.city} on ASTRO MILAAN.`;
    const shareUrl =
      typeof window !== 'undefined' ? window.location.href : 'https://astromilaan.com/astrology/services/shubh-muhurat';

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        showToast('Muhurat details copied to clipboard.', 'success');
        return;
      }
      showToast('Share link ready.', 'info');
    } catch {
      // User dismissed native share dialog
    }
  };

  const handleExportMuhuratPdf = useCallback(
    async (item: ShubhMuhuratItem) => {
      if (exportingPdfId) return;
      setExportingPdfId(item.id);
      try {
        const loc = report.location;
        const qs = new URLSearchParams({
          occasion: item.occasion,
          date: item.date,
          city: loc.city,
          latitude: String(loc.lat),
          longitude: String(loc.lng),
          timezone: loc.timezoneId,
        });
        if (loc.state) qs.set('state', loc.state);

        const res = await fetch(`/api/shubh-muhurat/pdf?${qs.toString()}`);
        if (!res.ok) {
          let errMsg = 'Unable to export Shubh Muhurat PDF.';
          try {
            const payload = await res.json();
            if (payload?.error) errMsg = payload.error;
          } catch {
            // keep default error message
          }
          showToast(errMsg, 'error');
          return;
        }

        const blob = await res.blob();
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = /filename="([^"]+)"/.exec(disposition);
        const filename =
          match?.[1] || `astro-milaan-shubh-muhurat-${item.occasion}-${item.date}.pdf`;

        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        showToast(`Exported ${item.occasionLabel} (${item.date}) PDF.`, 'success');
      } catch {
        showToast('Could not generate the PDF right now. Please try again.', 'error');
      } finally {
        setExportingPdfId(null);
      }
    },
    [exportingPdfId, report.location, showToast]
  );

  const handleLoadIntoIntervalCalculator = useCallback(
    (item: ShubhMuhuratItem) => {
      if (!intervalStartDate || intervalStartDate === item.date) {
        setIntervalStartDate(item.date);
      } else if (intervalEndDate !== item.date) {
        setIntervalStartDate(intervalEndDate || intervalStartDate);
        setIntervalEndDate(item.date);
      }
      showToast(
        `Loaded ${item.civilDateFormatted} into the Date Interval Calculator.`,
        'info'
      );
      document
        .getElementById('muhurat-date-interval')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [intervalStartDate, intervalEndDate, showToast]
  );

  const combinedAvailableMuhurats = useMemo(
    () => [...report.muhurats, ...upcomingSummary.items],
    [report.muhurats, upcomingSummary.items]
  );

  const handleResetIntervalToSamplePair = useCallback(() => {
    const distinctDates = Array.from(
      new Set(combinedAvailableMuhurats.map((m) => m.date))
    ).sort();
    if (distinctDates.length >= 2) {
      setIntervalStartDate(distinctDates[0]);
      setIntervalEndDate(distinctDates[1]);
    } else if (distinctDates.length === 1) {
      setIntervalStartDate(distinctDates[0]);
      setIntervalEndDate(distinctDates[0]);
    }
  }, [combinedAvailableMuhurats]);

  const filteredUpcomingItems = useMemo(() => {
    if (upcomingCategoryFilter === 'all') return upcomingSummary.items;
    return upcomingSummary.items.filter((item) => item.occasion === upcomingCategoryFilter);
  }, [upcomingSummary.items, upcomingCategoryFilter]);

  const activeMonthLabel =
    activeMonth === 'all'
      ? 'All Months'
      : MONTH_OPTIONS.find((m) => m.value === activeMonth)?.label || '';

  const canStepPrev = !(activeYear === 2026 && activeMonth === 1);
  const canStepNext = !(activeYear === 2027 && activeMonth === 12);

  return (
    <div className="min-h-screen bg-[#FFF6DF]/45 text-[#3A281E]">
      {/* SECTION 3: PREMIUM HERO SECTION */}
      <section className="bg-gradient-to-b from-[#FFF6DF] via-[#FFF9EA] to-[#FFFDF7] border-b border-[#E5BE67]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-5 text-xs text-[#6B5748] print:hidden">
            <ol className="flex items-center gap-2">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentTab('astro_home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#6B2B12] transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-[#6B2B12]" aria-current="page">
                Shubh Muhurat
              </li>
            </ol>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Hero Copy */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-bold tracking-[0.14em] text-[#85420E]">
                VEDIC ASTROLOGY • AUSPICIOUS TIMINGS
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold text-[#6B2B12] tracking-tight leading-[1.12] [text-wrap:balance]">
                Shubh Muhurats 2026–27
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#3A281E] leading-relaxed max-w-2xl">
                In Vedic astrology, Shubh Muhurat refers to an auspicious time period selected for
                important occasions and new beginnings. It is determined by considering Panchang
                elements, planetary positions and other traditional astrological factors.
              </p>
              <p className="mt-3 text-sm sm:text-base text-[#5C4433] leading-relaxed max-w-2xl">
                Explore auspicious dates and timings for marriage, Griha Pravesh, vehicle purchase,
                Bhumi Pujan and other important ceremonies.
              </p>

              {/* Hero CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('muhurat-finder')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-[#FFC43D] hover:bg-[#f2b429] text-[#3D1A0D] shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Find Shubh Muhurat</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('upcoming-muhurats')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border border-[#85420E]/35 bg-[#FFFDF7] hover:bg-[#FFF6DF] text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-[#85420E]" aria-hidden="true" />
                  <span>Explore Upcoming Muhurats</span>
                </button>
              </div>

              {/* Clean unboxed metadata strip */}
              <div className="mt-6 pt-5 border-t border-[#E5BE67]/50 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#6B5748]">
                <span>8 Occasions Supported</span>
                <span aria-hidden="true">·</span>
                <span>Lahiri Sidereal Panchang</span>
                <span aria-hidden="true">·</span>
                <span>City-Specific Sunrise &amp; Rahu Kaal Exclusions</span>
              </div>
            </div>

            {/* Hero Image */}
            <div className="lg:col-span-5">
              <div className="relative w-full h-full min-h-[240px] sm:min-h-[300px] rounded-2xl overflow-hidden border border-[#E5BE67] bg-[#FFF6DF] shadow-md">
                {!heroImageFailed ? (
                  <img
                    src="/images/shubh_muhurat_hero.jpg"
                    alt="Sacred golden brass kalash with mango leaves, marigold garlands, brass diya lamp, and Vedic Panchang scroll"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#FFF6DF] to-[#F3D58D]">
                    <Sparkles className="w-10 h-10 text-[#85420E] mb-3" aria-hidden="true" />
                    <p className="text-lg font-bold text-[#6B2B12]">Shubh Muhurats 2026–27</p>
                    <p className="mt-1 text-xs text-[#5C4433]">
                      Authentic Vedic Panchang &amp; Auspicious Timings
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16 sm:space-y-20">
        {/* SECTION 4: INTERACTIVE SHUBH MUHURAT FINDER */}
        <section id="muhurat-finder" aria-labelledby="muhurat-finder-heading" className="scroll-mt-24">
          <div className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm overflow-hidden">
            {/* Finder Header */}
            <div className="bg-[#FFF6DF]/80 border-b border-[#E5BE67]/70 px-5 sm:px-7 py-5">
              <p className="text-xs font-semibold tracking-wider text-[#85420E]">
                ASTRONOMICAL MUHURAT CALCULATOR
              </p>
              <h2
                id="muhurat-finder-heading"
                className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
              >
                Interactive Shubh Muhurat Finder
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#5C4433]">
                Select your occasion, city, year (2026–2027), and month to calculate genuine
                location-specific Muhurat timings.
              </p>
            </div>

            {/* Finder Form */}
            <form
              onSubmit={handleFinderSubmit}
              className="p-5 sm:p-7 space-y-5 border-b border-[#E5BE67]/60 print:hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
                {/* 1. Select Occasion */}
                <div className="lg:col-span-3">
                  <label
                    htmlFor="muhurat-occasion-select"
                    className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                  >
                    Select Occasion
                  </label>
                  <select
                    id="muhurat-occasion-select"
                    value={draftOccasion}
                    onChange={(e) => setDraftOccasion(e.target.value as ShubhMuhuratOccasionId)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E5BE67] bg-white text-sm text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  >
                    {SHUBH_MUHURAT_OCCASION_PROFILES.map((occ) => (
                      <option key={occ.id} value={occ.id}>
                        {occ.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Select State */}
                <div className="lg:col-span-3">
                  <label
                    htmlFor="muhurat-state-select"
                    className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                  >
                    Select State (Optional)
                  </label>
                  <select
                    id="muhurat-state-select"
                    value={selectedState}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E5BE67] bg-white text-sm text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  >
                    <option value="">All States / Global</option>
                    {INDIAN_STATE_REPRESENTATIVES.map((st) => (
                      <option key={st.state} value={st.state}>
                        {st.state}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Select City (Searchable Autocomplete) */}
                <div className="lg:col-span-3 relative" ref={cityContainerRef}>
                  <label
                    htmlFor="muhurat-city-input"
                    className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                  >
                    Select City
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-[#85420E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="muhurat-city-input"
                      type="text"
                      value={cityQuery}
                      onFocus={() => setShowCityDropdown(true)}
                      onChange={(e) => {
                        setCityQuery(e.target.value);
                        setDraftCity(null);
                        setShowCityDropdown(true);
                        setFinderError(null);
                      }}
                      placeholder="Search city (e.g., Mumbai, Jaipur, Pune)"
                      autoComplete="off"
                      className="w-full h-11 pl-9 pr-8 rounded-xl border border-[#E5BE67] bg-white text-sm text-[#3A281E] placeholder:text-[#8E7A69] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                    />
                    {isSearchingCities && (
                      <Loader2
                        className="w-4 h-4 text-[#85420E] animate-spin absolute right-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {showCityDropdown && (
                    <div
                      role="listbox"
                      aria-label="City search suggestions"
                      className="absolute left-0 right-0 top-full mt-1.5 max-h-64 overflow-y-auto rounded-xl bg-white border border-[#E5BE67] shadow-xl z-30 divide-y divide-[#F5E7C4]"
                    >
                      {citySuggestions.length > 0 ? (
                        citySuggestions.map((opt) => (
                          <button
                            key={`${opt.name}-${opt.state}-${opt.lat.toFixed(2)}`}
                            type="button"
                            role="option"
                            onClick={() => handleSelectCitySuggestion(opt)}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-[#FFF6DF] transition-colors cursor-pointer flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-semibold text-[#3A281E] truncate">
                              {opt.name}
                              {opt.state ? `, ${opt.state}` : ''}
                            </span>
                            <span className="text-[11px] text-[#6B5748] shrink-0 tabular-nums">
                              {opt.country}
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="px-3.5 py-3 text-xs text-[#6B5748]">
                          No matching city found in suggestions. Submit to validate or try a major
                          nearby city.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 4. Select Year */}
                <div className="lg:col-span-1">
                  <label
                    htmlFor="muhurat-year-select"
                    className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                  >
                    Year
                  </label>
                  <select
                    id="muhurat-year-select"
                    value={draftYear}
                    onChange={(e) => setDraftYear(Number(e.target.value) as SupportedMuhuratYear)}
                    className="w-full h-11 px-2.5 rounded-xl border border-[#E5BE67] bg-white text-sm text-[#3A281E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  >
                    <option value={2026}>2026</option>
                    <option value={2027}>2027</option>
                  </select>
                </div>

                {/* 5. Select Month */}
                <div className="lg:col-span-2">
                  <label
                    htmlFor="muhurat-month-select"
                    className="block text-xs font-semibold text-[#6B2B12] mb-1.5"
                  >
                    Select Month
                  </label>
                  <select
                    id="muhurat-month-select"
                    value={String(draftMonth)}
                    onChange={(e) =>
                      setDraftMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    className="w-full h-11 px-3 rounded-xl border border-[#E5BE67] bg-white text-sm text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  >
                    {MONTH_OPTIONS.map((m) => (
                      <option key={String(m.value)} value={String(m.value)}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quick Major Indian Cities */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-[#6B5748] mr-1">Major Cities:</span>
                {QUICK_MAJOR_CITIES.map((cityOpt) => {
                  const isSelected =
                    draftCity &&
                    normalizeLocationToken(draftCity.name) === normalizeLocationToken(cityOpt.name);
                  return (
                    <button
                      key={`${cityOpt.name}-${cityOpt.state}`}
                      type="button"
                      onClick={() => handleSelectCitySuggestion(cityOpt)}
                      className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#6B2B12] text-[#FFFDF7] font-semibold'
                          : 'bg-[#FFF6DF] text-[#6B2B12] hover:bg-[#FFC43D]/35'
                      }`}
                    >
                      {cityOpt.name}
                    </button>
                  );
                })}
              </div>

              {/* Optional Filters + Primary Submit CTA */}
              <div className="pt-2 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#3A281E]">
                  {/* Upcoming vs All Eligible Segmented Control */}
                  <div
                    className="inline-flex items-center p-1 rounded-lg bg-[#FFF6DF] border border-[#E5BE67]/70"
                    role="group"
                    aria-label="Date range scope"
                  >
                    <button
                      type="button"
                      onClick={() => setDraftOnlyUpcoming(false)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        !draftOnlyUpcoming
                          ? 'bg-[#FFFDF7] text-[#6B2B12] shadow-2xs'
                          : 'text-[#6B5748] hover:text-[#6B2B12]'
                      }`}
                    >
                      Show all eligible dates
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftOnlyUpcoming(true)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        draftOnlyUpcoming
                          ? 'bg-[#FFFDF7] text-[#6B2B12] shadow-2xs'
                          : 'text-[#6B5748] hover:text-[#6B2B12]'
                      }`}
                    >
                      Show only upcoming Muhurats
                    </button>
                  </div>

                  {/* Detailed Panchang Toggle */}
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-[#4A3728]">
                    <input
                      type="checkbox"
                      checked={includeDetailedPanchang}
                      onChange={(e) => setIncludeDetailedPanchang(e.target.checked)}
                      className="w-4 h-4 rounded border-[#E5BE67] accent-[#6B2B12]"
                    />
                    <span>Include detailed Panchang information</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isLoadingReport}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-[#FFC43D] hover:bg-[#f2b429] disabled:opacity-60 text-[#3D1A0D] shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isLoadingReport ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Calculating Muhurats…</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                      <span>Find Shubh Muhurat</span>
                    </>
                  )}
                </button>
              </div>

              {finderError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{finderError}</span>
                </div>
              )}
            </form>

            {/* Results Toolbar & Methodology Summary */}
            <div className="p-5 sm:p-7 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#E5BE67]/50">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#6B2B12]">
                    {report.occasion.label} · {activeMonthLabel} {report.filters.year}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#5C4433] flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1 font-medium text-[#3A281E]">
                      <MapPin className="w-3.5 h-3.5 text-[#85420E]" aria-hidden="true" />
                      {[report.location.city, report.location.state, report.location.country]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {report.location.lat.toFixed(2)}°N, {report.location.lng.toFixed(2)}°E
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {report.location.timezoneId} ({report.location.utcOffsetFormatted})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#85420E] tabular-nums">
                      {report.muhurats.length} matching {report.muhurats.length === 1 ? 'date' : 'dates'}
                    </span>
                  </p>
                </div>

                {/* Month Navigation + Share */}
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <div className="inline-flex items-center rounded-lg border border-[#E5BE67] bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleStepMonth(-1)}
                      disabled={!canStepPrev || isLoadingReport}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#6B2B12] hover:bg-[#FFF6DF] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Prev Month</span>
                    </button>
                    <span className="h-5 w-px bg-[#E5BE67]/70" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => handleStepMonth(1)}
                      disabled={!canStepNext || isLoadingReport}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#6B2B12] hover:bg-[#FFF6DF] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Next Month</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleShareMuhurat()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E5BE67] bg-white text-[#6B2B12] hover:bg-[#FFF6DF] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* State-level precision notice (if applicable) */}
              {report.location.isStateEstimate && report.location.locationPrecisionNote && (
                <div className="rounded-xl bg-[#FFF6DF] border border-[#E5BE67] px-4 py-3 text-xs text-[#6B2B12] flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-[#85420E] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{report.location.locationPrecisionNote}</span>
                </div>
              )}

              {/* Transparent Occasion Rule & General vs Personalised Disclosure */}
              <div className="rounded-xl bg-[#FFF6DF]/55 border border-[#E5BE67]/70 p-4 text-xs text-[#4A3728] space-y-1.5 leading-relaxed">
                <p>
                  <strong className="text-[#6B2B12]">Calculation Basis ({report.occasion.label}):</strong>{' '}
                  {report.occasion.methodologySummary}
                </p>
                <p>
                  <strong className="text-[#6B2B12]">General vs. Personalised Notice:</strong>{' '}
                  {report.occasion.limitationDisclosure}
                </p>
              </div>

              {/* Results Grid OR Honest Empty State */}
              {report.muhurats.length === 0 ? (
                <div className="rounded-2xl border border-[#E5BE67]/80 bg-[#FFF6DF]/45 p-8 text-center max-w-2xl mx-auto">
                  <Calendar className="w-8 h-8 text-[#85420E] mx-auto mb-3" aria-hidden="true" />
                  <h4 className="text-lg font-bold text-[#6B2B12]">
                    No suitable Muhurat found for the selected filters.
                  </h4>
                  {report.emptyStateExplanation && (
                    <p className="mt-2 text-xs sm:text-sm text-[#4A3728] leading-relaxed">
                      {report.emptyStateExplanation}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3 print:hidden">
                    {activeMonth !== 'all' && (
                      <button
                        type="button"
                        onClick={() => handleExploreOccasionInFinder(activeOccasion, activeYear)}
                        className="px-4 py-2 rounded-lg text-xs font-bold bg-[#FFC43D] hover:bg-[#f2b429] text-[#3D1A0D] transition-colors cursor-pointer"
                      >
                        View All Months in {activeYear}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openConsultationDirectory('chat')}
                      className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#85420E]/35 bg-white text-[#6B2B12] hover:bg-[#FFF6DF] transition-colors cursor-pointer"
                    >
                      Talk to an Astrologer
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {report.muhurats.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl bg-white border border-[#E5BE67]/80 p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-[#D98A12] transition-colors"
                    >
                      <div>
                        {/* Card Top Row: Date + Vaar + Window */}
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-3 border-b border-[#E5BE67]/45">
                          <div>
                            <h4 className="text-base sm:text-lg font-bold text-[#6B2B12]">
                              {item.civilDateFormatted}
                            </h4>
                            <p className="mt-0.5 text-xs text-[#6B5748]">
                              {item.hinduVaar} ({item.weekday}) · {item.hinduMaas}
                            </p>
                          </div>
                          <div className="sm:text-right">
                            <p className="text-sm sm:text-base font-bold text-[#85420E] tabular-nums">
                              {item.muhuratStartFormatted} – {item.muhuratEndFormatted}
                            </p>
                            <p className="text-[11px] text-[#6B5748] tabular-nums">
                              {item.durationFormatted}
                              {item.overlapsAbhijit ? ' · Includes Abhijit' : ''}
                            </p>
                          </div>
                        </div>

                        {/* Panchang Details Grid */}
                        <dl className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 text-xs">
                          <div>
                            <dt className="text-[#6B5748]">Tithi</dt>
                            <dd className="font-semibold text-[#3A281E]">{item.tithi}</dd>
                            <dd className="text-[11px] text-[#6B5748]">{item.paksha}</dd>
                          </div>
                          <div>
                            <dt className="text-[#6B5748]">Nakshatra</dt>
                            <dd className="font-semibold text-[#3A281E]">{item.nakshatra}</dd>
                            <dd className="text-[11px] text-[#6B5748] tabular-nums">
                              Ends {item.nakshatraEndFormatted}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#6B5748]">Sunrise / Sunset</dt>
                            <dd className="font-semibold text-[#3A281E] tabular-nums flex items-center gap-1">
                              <Sunrise className="w-3 h-3 text-[#85420E]" aria-hidden="true" />
                              {item.sunriseFormatted}
                            </dd>
                            <dd className="text-[11px] text-[#6B5748] tabular-nums flex items-center gap-1">
                              <Sunset className="w-3 h-3 text-[#85420E]" aria-hidden="true" />
                              {item.sunsetFormatted}
                            </dd>
                          </div>

                          {includeDetailedPanchang && (
                            <>
                              <div>
                                <dt className="text-[#6B5748]">Yoga</dt>
                                <dd className="font-semibold text-[#3A281E]">{item.yoga}</dd>
                              </div>
                              <div>
                                <dt className="text-[#6B5748]">Karana</dt>
                                <dd className="font-semibold text-[#3A281E]">{item.karana}</dd>
                              </div>
                              <div>
                                <dt className="text-[#6B5748]">Vaar Lord</dt>
                                <dd className="font-semibold text-[#3A281E]">
                                  {item.hinduVaarLord}
                                </dd>
                              </div>
                            </>
                          )}
                        </dl>

                        {/* Inauspicious Exclusions Summary */}
                        {includeDetailedPanchang && (
                          <div className="mt-3 pt-2.5 border-t border-[#E5BE67]/35 text-[11px] text-[#5C4433] space-y-1">
                            <p className="font-semibold text-[#6B2B12]">
                              Excluded Inauspicious Windows:
                            </p>
                            <p className="tabular-nums leading-relaxed">
                              {item.inauspiciousExclusions
                                .map((ex) => `${ex.name} (${ex.startFormatted}–${ex.endFormatted})`)
                                .join(' · ')}
                            </p>
                          </div>
                        )}

                        {/* Short Suitability Explanation */}
                        <p className="mt-3 text-xs text-[#4A3728] leading-relaxed">
                          {item.suitabilityReason}
                        </p>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-3 border-t border-[#E5BE67]/45 flex flex-wrap items-center justify-between gap-2 print:hidden">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FFF6DF] hover:bg-[#FFC43D]/40 text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportMuhuratPdf(item)}
                            disabled={exportingPdfId === item.id}
                            aria-label={`Export ${item.occasionLabel} on ${item.civilDateFormatted} as PDF`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#6B2B12]/35 bg-white hover:bg-[#FFF6DF] disabled:opacity-60 text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {exportingPdfId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{exportingPdfId === item.id ? 'Exporting…' : 'Export PDF'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleViewPanchangForDate(item.date)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E5BE67] bg-white hover:bg-[#FFF6DF] text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Panchang</span>
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleLoadIntoIntervalCalculator(item)}
                            aria-label={`Compare ${item.civilDateFormatted} in Date Interval Calculator`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#85420E] hover:bg-[#FFF6DF] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Interval</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareMuhurat(item)}
                            aria-label={`Share ${item.occasionLabel} on ${item.civilDateFormatted}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#85420E] hover:bg-[#FFF6DF] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Share</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* DATE INTERVAL CALCULATOR TOOL */}
        <MuhuratDateIntervalCalculator
          availableMuhurats={combinedAvailableMuhurats}
          startDate={intervalStartDate}
          endDate={intervalEndDate}
          cityLabel={report.location.city}
          onChangeStartDate={setIntervalStartDate}
          onChangeEndDate={setIntervalEndDate}
          onSwapDates={() => {
            setIntervalStartDate(intervalEndDate);
            setIntervalEndDate(intervalStartDate);
          }}
          onResetToSamplePair={handleResetIntervalToSamplePair}
        />

        {/* SECTION 5: UPCOMING SHUBH MUHURATS 2026–27 */}
        <section
          id="upcoming-muhurats"
          aria-labelledby="upcoming-muhurats-heading"
          className="scroll-mt-24"
        >
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#85420E]">
                LIVE LOCATION SCHEDULE · {upcomingSummary.location.city.toUpperCase()}
              </p>
              <h2
                id="upcoming-muhurats-heading"
                className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#6B2B12] tracking-tight"
              >
                Upcoming Shubh Muhurats 2026–27
              </h2>
              <p className="mt-2 text-sm text-[#4A3728] leading-relaxed">
                Upcoming astronomically calculated dates for {upcomingSummary.location.city} across
                major ceremonies. Filter by occasion or click any card for complete Panchang details.
              </p>
            </div>
          </div>

          {/* Category Filter Bar */}
          <div
            className="mt-6 flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/75 print:hidden"
            role="tablist"
            aria-label="Filter upcoming Muhurats by occasion"
          >
            <button
              type="button"
              role="tab"
              aria-selected={upcomingCategoryFilter === 'all'}
              onClick={() => setUpcomingCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                upcomingCategoryFilter === 'all'
                  ? 'bg-[#6B2B12] text-[#FFFDF7]'
                  : 'text-[#6B2B12] hover:bg-[#FFF6DF]'
              }`}
            >
              All Occasions
            </button>
            {SHUBH_MUHURAT_OCCASION_PROFILES.map((occ) => (
              <button
                key={occ.id}
                type="button"
                role="tab"
                aria-selected={upcomingCategoryFilter === occ.id}
                onClick={() => setUpcomingCategoryFilter(occ.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  upcomingCategoryFilter === occ.id
                    ? 'bg-[#6B2B12] text-[#FFFDF7]'
                    : 'text-[#6B2B12] hover:bg-[#FFF6DF]'
                }`}
              >
                {occ.shortLabel}
              </button>
            ))}
          </div>

          {/* Upcoming Date-Wise Cards */}
          {filteredUpcomingItems.length === 0 ? (
            <div className="mt-6 rounded-2xl bg-[#FFFDF7] border border-[#E5BE67]/75 p-8 text-center">
              <p className="text-base font-bold text-[#6B2B12]">
                No suitable Muhurat found for the selected filters.
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C4433]">
                Try exploring the full 2026–2027 schedule in the Muhurat Finder above.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUpcomingItems.slice(0, 12).map((item) => (
                <article
                  key={`upcoming-${item.id}`}
                  className="rounded-xl bg-[#FFFDF7] border border-[#E5BE67]/80 p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-[#D98A12] transition-colors"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#85420E]">
                      {item.occasionLabel} · {item.hinduVaar}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-[#6B2B12]">
                      {item.civilDateFormatted}
                    </h3>
                    <p className="mt-2 text-sm font-bold text-[#3A281E] tabular-nums flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#85420E] shrink-0" aria-hidden="true" />
                      <span>
                        {item.muhuratStartFormatted} – {item.muhuratEndFormatted}
                      </span>
                    </p>
                    <p className="mt-2 text-xs text-[#4A3728]">
                      {item.paksha} {item.tithi} · {item.nakshatra} Nakshatra
                    </p>
                    <p className="mt-1 text-[11px] text-[#6B5748] tabular-nums">
                      Sunrise {item.sunriseFormatted} · Sunset {item.sunsetFormatted}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E5BE67]/45 flex items-center justify-between gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => setDetailItem(item)}
                      className="text-xs font-bold text-[#6B2B12] hover:text-[#85420E] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleExportMuhuratPdf(item)}
                        disabled={exportingPdfId === item.id}
                        className="text-xs font-semibold text-[#6B2B12] hover:text-[#85420E] inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{exportingPdfId === item.id ? 'Exporting…' : 'Export PDF'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleViewPanchangForDate(item.date)}
                        className="text-xs font-medium text-[#85420E] hover:underline cursor-pointer"
                      >
                        Panchang
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* SECTIONS 6, 7, 8, 9, 11, 12 */}
        <ShubhMuhuratEducationSection
          selectedCity={activeCity}
          onExploreOccasionInFinder={handleExploreOccasionInFinder}
          onNavigateServiceSlug={(slug) => handleNavigateServiceSlug(slug)}
          onTalkToAstrologer={() => openConsultationDirectory('chat')}
        />
      </div>

      {/* SECTION 10: DETAILED MUHURAT VIEW MODAL */}
      <ShubhMuhuratDetailModal
        item={detailItem}
        location={report.location}
        onClose={() => setDetailItem(null)}
        onViewPanchang={handleViewPanchangForDate}
        onShare={handleShareMuhurat}
        onExportPdf={handleExportMuhuratPdf}
        isExportingPdf={Boolean(detailItem && exportingPdfId === detailItem.id)}
        onTalkToAstrologer={() => openConsultationDirectory('chat')}
      />
    </div>
  );
};
