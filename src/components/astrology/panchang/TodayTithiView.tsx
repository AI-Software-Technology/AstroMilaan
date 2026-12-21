import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Globe,
  Info,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import {
  DEFAULT_PANCHANG_CITY,
  MAJOR_PANCHANG_CITIES,
} from '../../../data/panchangCities';
import {
  DISAMBIGUATED_RAHU_KAAL_CITIES,
  INDIAN_STATE_REPRESENTATIVES,
  findIndianStateRepresentative,
  normalizeLocationToken,
  normalizeStateName,
} from '../../../data/rahuKaalLocations';
import { PANCHANG_NAV_ITEMS, getAstroSubPageBySlug } from '../../../data/astrologyNavData';
import { ZODIAC_SIGNS as HOROSCOPE_ZODIAC_SIGNS } from '../../../data/horoscopeData';
import {
  getLocalDateStringInZone,
  isValidIsoDate,
  shiftDateString,
} from '../../../utils/panchang/panchangEngine';
import {
  TodayTithiReport,
  calculateTodayTithi,
  evaluateLiveTithiState,
} from '../../../utils/panchang/tithiEngine';
import {
  UpcomingFestivalsResponse,
  computeUpcomingFestivals,
} from '../../../utils/panchang/festivalEngine';
import { TodayTithiEducationSection } from './TodayTithiEducationSection';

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

const LOCAL_CITY_OPTIONS: readonly CitySearchOption[] = (() => {
  const merged: CitySearchOption[] = [];
  const seen = new Set<string>();
  const add = (opt: CitySearchOption) => {
    const key = `${normalizeLocationToken(opt.name)}|${normalizeStateName(opt.state)}|${normalizeLocationToken(opt.country)}`;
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
  return merged;
})();

// Curated Major Cities Grid: all 24 Major Panchang Cities + key supported Indian metros
const MAJOR_TITHI_CITIES_GRID: readonly CitySearchOption[] = (() => {
  const extraNames = ['Chennai', 'Bengaluru', 'Kochi', 'Amritsar', 'Jalandhar', 'Patiala'];
  const list: CitySearchOption[] = MAJOR_PANCHANG_CITIES.map((c) => ({
    name: c.name,
    state: c.state,
    country: c.country,
    lat: c.lat,
    lng: c.lng,
    timezoneId: c.timezoneId,
  }));
  for (const name of extraNames) {
    const match = DISAMBIGUATED_RAHU_KAAL_CITIES.find(
      (c) => normalizeLocationToken(c.name) === normalizeLocationToken(name)
    );
    if (match) {
      list.push({
        name: match.name,
        state: match.state,
        country: match.country,
        lat: match.lat,
        lng: match.lng,
        timezoneId: match.timezoneId,
      });
    }
  }
  return list;
})();

const RELATED_PANCHANG_SLUGS = [
  'today-panchang',
  'tomorrow-panchang',
  'vaar',
  'choghadiya',
  'rahu-kaal',
  'hora',
  'karana',
] as const;

function buildFetchSignature(date: string, cityObj: CitySearchOption): string {
  return `${date}|${cityObj.lat.toFixed(4)}|${cityObj.lng.toFixed(4)}|${cityObj.timezoneId}|${cityObj.name}|${cityObj.state}|${cityObj.isStateEstimate ? 'est' : 'city'}`;
}

function resolveInitialCityFromUrl(): CitySearchOption {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const cityParam = params.get('city')?.trim();
    const stateParam = params.get('state')?.trim();
    if (cityParam) {
      const targetToken = normalizeLocationToken(cityParam);
      const targetState = stateParam ? normalizeStateName(stateParam) : '';
      const matched = LOCAL_CITY_OPTIONS.find((opt) => {
        const nameMatch = normalizeLocationToken(opt.name) === targetToken;
        if (!nameMatch) return false;
        if (!targetState) return true;
        return normalizeStateName(opt.state) === targetState;
      });
      if (matched) return matched;
    }
  }
  return {
    name: DEFAULT_PANCHANG_CITY.name,
    state: DEFAULT_PANCHANG_CITY.state,
    country: DEFAULT_PANCHANG_CITY.country,
    lat: DEFAULT_PANCHANG_CITY.lat,
    lng: DEFAULT_PANCHANG_CITY.lng,
    timezoneId: DEFAULT_PANCHANG_CITY.timezoneId,
    isStateEstimate: false,
  };
}

function resolveInitialDateFromUrl(initialCity: CitySearchOption): { date: string; isFollowingToday: boolean } {
  const todayInCity = getLocalDateStringInZone(new Date(), initialCity.timezoneId);
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get('date')?.trim();
    if (dateParam && isValidIsoDate(dateParam)) {
      return { date: dateParam, isFollowingToday: dateParam === todayInCity };
    }
  }
  return { date: todayInCity, isFollowingToday: true };
}

function formatCoordDisplay(lat: number, lng: number): string {
  const latStr = `${Math.abs(lat).toFixed(4)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(lng).toFixed(4)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lngStr}`;
}

export const TodayTithiView: React.FC = () => {
  const { setCurrentTab, openAstroSubPage, navigateHoroscope } = useApp();

  const initialCity = useMemo(() => resolveInitialCityFromUrl(), []);
  const initialDateInfo = useMemo(() => resolveInitialDateFromUrl(initialCity), [initialCity]);

  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Committed calculator state
  const [selectedCity, setSelectedCity] = useState<CitySearchOption>(initialCity);
  const [selectedDate, setSelectedDate] = useState<string>(initialDateInfo.date);
  const [isFollowingToday, setIsFollowingToday] = useState<boolean>(initialDateInfo.isFollowingToday);

  // Interactive form inputs
  const [selectedState, setSelectedState] = useState<string>(() => {
    const matchedState = INDIAN_STATE_REPRESENTATIVES.find(
      (s) => normalizeStateName(s.state) === normalizeStateName(initialCity.state)
    );
    return matchedState ? matchedState.state : '';
  });
  const [cityQuery, setCityQuery] = useState<string>(
    [initialCity.name, initialCity.state, initialCity.country].filter(Boolean).join(', ')
  );
  const [draftCity, setDraftCity] = useState<CitySearchOption | null>(initialCity);
  const [draftDate, setDraftDate] = useState<string>(initialDateInfo.date);
  const [draftLat, setDraftLat] = useState<string>(initialCity.lat.toFixed(4));
  const [draftLng, setDraftLng] = useState<string>(initialCity.lng.toFixed(4));
  const [coordsEditedManually, setCoordsEditedManually] = useState<boolean>(false);

  const [citySuggestions, setCitySuggestions] = useState<CitySearchOption[]>(() => [
    ...LOCAL_CITY_OPTIONS.slice(0, 24),
  ]);
  const [showCityDropdown, setShowCityDropdown] = useState<boolean>(false);
  const [isSearchingCities, setIsSearchingCities] = useState<boolean>(false);

  // Immediate first-paint astronomical calculation synchronized with backend GET /api/tithi
  const [baseReport, setBaseReport] = useState<TodayTithiReport>(() =>
    calculateTodayTithi({
      date: initialDateInfo.date,
      city: initialCity.name,
      state: initialCity.state,
      country: initialCity.country,
      lat: initialCity.lat,
      lng: initialCity.lng,
      timezoneId: initialCity.timezoneId,
    })
  );

  const [festivalWindowDays, setFestivalWindowDays] = useState<number>(65);
  const [festivalsData, setFestivalsData] = useState<UpcomingFestivalsResponse>(() =>
    computeUpcomingFestivals({
      fromDate: initialDateInfo.date,
      days: 65,
      limit: 12,
      city: initialCity.name,
      lat: initialCity.lat,
      lng: initialCity.lng,
      timezoneId: initialCity.timezoneId,
    })
  );

  const [isLoadingTithi, setIsLoadingTithi] = useState<boolean>(false);
  const [isLoadingFestivals, setIsLoadingFestivals] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());

  const cityInputContainerRef = useRef<HTMLDivElement>(null);
  const tithiReqIdRef = useRef<number>(0);
  const tithiAbortRef = useRef<AbortController | null>(null);
  const lastFetchedSignatureRef = useRef<string>('');
  const festivalReqIdRef = useRef<number>(0);
  const festivalAbortRef = useRef<AbortController | null>(null);

  // 1-second live timer for real-time Tithi countdown & automatic midnight / Tithi boundary rollover
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Abort in-flight requests on unmount
  useEffect(() => {
    return () => {
      tithiAbortRef.current?.abort();
      festivalAbortRef.current?.abort();
    };
  }, []);

  // Automatic local new-day detection in the selected city's timezone (never browser timezone)
  useEffect(() => {
    if (!isFollowingToday) return;
    const currentLocalDate = getLocalDateStringInZone(new Date(liveNowMs), selectedCity.timezoneId);
    if (currentLocalDate !== selectedDate) {
      setSelectedDate(currentLocalDate);
      setDraftDate(currentLocalDate);
    }
  }, [liveNowMs, isFollowingToday, selectedCity.timezoneId, selectedDate]);

  // Live-evaluated Today Tithi report updated every second
  const report = useMemo(() => evaluateLiveTithiState(baseReport, liveNowMs), [baseReport, liveNowMs]);

  // Update dynamic document title & meta description for selected city/date while keeping canonical locked
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isDefaultDelhiToday =
      normalizeLocationToken(report.location.city) === 'delhi' && report.dateInfo.isTodayInLocation;
    if (isDefaultDelhiToday) {
      document.title = 'Today Tithi – Hindu Tithi, Paksha and Timings | ASTRO MILAAN';
    } else {
      document.title = `Today Tithi in ${report.location.city} (${report.dateInfo.date}) – ${report.primaryTithi.fullName} | ASTRO MILAAN`;
    }
    const descMeta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (descMeta) {
      descMeta.setAttribute(
        'content',
        `Check Hindu Tithi for ${report.location.city} on ${report.dateInfo.civilDateFormatted}: ${report.primaryTithi.fullName} (${report.primaryTithi.paksha}), exact start and end timings, sunrise, sunset, and Panchang details.`
      );
    }
  }, [report.location.city, report.dateInfo.date, report.dateInfo.isTodayInLocation, report.dateInfo.civilDateFormatted, report.primaryTithi.fullName, report.primaryTithi.paksha]);

  // Close city dropdown on outside click
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (cityInputContainerRef.current && !cityInputContainerRef.current.contains(e.target as Node)) {
        setShowCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Debounced city autocomplete reusing GET /api/panchang/cities
  useEffect(() => {
    if (!showCityDropdown) return;
    const q = cityQuery.trim();
    const stateFilter = selectedState.trim();
    const controller = new AbortController();

    const filterLocal = (useStateFilter: boolean): CitySearchOption[] => {
      const normalizedState = useStateFilter && stateFilter ? normalizeStateName(stateFilter) : '';
      const qLower = q.toLowerCase();
      const qFirst = qLower.split(',')[0]?.trim() || '';
      const pool = normalizedState
        ? LOCAL_CITY_OPTIONS.filter((c) => {
            const st = normalizeStateName(c.state);
            return st === normalizedState || st.includes(normalizedState) || normalizedState.includes(st);
          })
        : [...LOCAL_CITY_OPTIONS];
      if (!qFirst) return pool.slice(0, 24);
      return pool
        .filter((c) => {
          const hay = `${c.name} ${c.state} ${c.country}`.toLowerCase();
          return hay.includes(qFirst) || c.name.toLowerCase().includes(qFirst);
        })
        .slice(0, 20);
    };

    const localInState = filterLocal(true);
    const immediateMatches =
      localInState.length > 0 || !q ? localInState : filterLocal(false);
    setCitySuggestions(immediateMatches);

    const timer = window.setTimeout(async () => {
      setIsSearchingCities(true);
      try {
        const qs = new URLSearchParams();
        if (q) qs.set('q', q);
        // Only apply state filter to remote autocomplete when searching within state or empty query
        if (stateFilter && (localInState.length > 0 || !q)) {
          qs.set('state', stateFilter);
        }
        const resp = await fetch(`/api/panchang/cities?${qs.toString()}`, {
          signal: controller.signal,
        });
        if (!resp.ok) throw new Error('City search unavailable');
        const data = (await resp.json()) as { cities?: CitySearchOption[] };
        if (Array.isArray(data.cities) && data.cities.length > 0) {
          setCitySuggestions(data.cities);
        } else if (q && stateFilter) {
          // Broaden across all states if typed city belongs to another state
          const broadResp = await fetch(`/api/panchang/cities?q=${encodeURIComponent(q)}`, {
            signal: controller.signal,
          });
          const broadData = broadResp.ok
            ? ((await broadResp.json()) as { cities?: CitySearchOption[] })
            : { cities: [] };
          if (Array.isArray(broadData.cities) && broadData.cities.length > 0) {
            setCitySuggestions(broadData.cities);
          } else {
            setCitySuggestions(filterLocal(false));
          }
        } else {
          setCitySuggestions(immediateMatches);
        }
      } catch {
        if (!controller.signal.aborted) {
          setCitySuggestions(immediateMatches);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingCities(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery, selectedState, showCityDropdown]);

  // Fetch authoritative Today Tithi from GET /api/tithi with AbortController + request-ID race guard
  const fetchTodayTithi = useCallback(async (date: string, cityObj: CitySearchOption, force = false) => {
    const signature = buildFetchSignature(date, cityObj);
    if (!force && signature === lastFetchedSignatureRef.current) {
      return;
    }

    tithiAbortRef.current?.abort();
    const controller = new AbortController();
    tithiAbortRef.current = controller;

    const reqId = ++tithiReqIdRef.current;
    setIsLoadingTithi(true);
    setErrorMessage(null);

    // Immediately compute deterministic Tithi locally (< 15ms) so coordinates, sunrise,
    // sunset, and transitions update without lag while GET /api/tithi reconciles authoritatively.
    try {
      const immediateReport = calculateTodayTithi({
        date,
        city: cityObj.name,
        state: cityObj.state,
        country: cityObj.country,
        lat: cityObj.lat,
        lng: cityObj.lng,
        timezoneId: cityObj.timezoneId,
        isStateEstimate: cityObj.isStateEstimate,
        locationPrecisionNote: cityObj.locationPrecisionNote,
      });
      setBaseReport(immediateReport);
    } catch {
      // Let backend validation surface exact error message below
    }

    try {
      const qs = new URLSearchParams({
        date,
        city: cityObj.name,
        state: cityObj.state,
        country: cityObj.country,
        latitude: String(cityObj.lat),
        longitude: String(cityObj.lng),
        timezone: cityObj.timezoneId,
      });

      const resp = await fetch(`/api/tithi?${qs.toString()}`, { signal: controller.signal });
      if (controller.signal.aborted || reqId !== tithiReqIdRef.current) return;

      if (!resp.ok) {
        const errPayload = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Unable to calculate Today Tithi for this date and location.');
      }

      const data = (await resp.json()) as { tithi?: TodayTithiReport };
      if (reqId === tithiReqIdRef.current && data.tithi) {
        lastFetchedSignatureRef.current = signature;
        const hydratedReport: TodayTithiReport = cityObj.isStateEstimate
          ? {
              ...data.tithi,
              location: {
                ...data.tithi.location,
                isStateEstimate: true,
                locationPrecisionNote: cityObj.locationPrecisionNote,
              },
            }
          : data.tithi;
        setBaseReport(hydratedReport);
      }
    } catch (err) {
      if (controller.signal.aborted || reqId !== tithiReqIdRef.current) return;
      try {
        const localFallback = calculateTodayTithi({
          date,
          city: cityObj.name,
          state: cityObj.state,
          country: cityObj.country,
          lat: cityObj.lat,
          lng: cityObj.lng,
          timezoneId: cityObj.timezoneId,
          isStateEstimate: cityObj.isStateEstimate,
          locationPrecisionNote: cityObj.locationPrecisionNote,
        });
        if (reqId === tithiReqIdRef.current) {
          lastFetchedSignatureRef.current = signature;
          setBaseReport(localFallback);
        }
      } catch (localErr) {
        if (reqId === tithiReqIdRef.current) {
          setErrorMessage(
            localErr instanceof Error
              ? localErr.message
              : err instanceof Error
                ? err.message
                : 'Unable to calculate Today Tithi for the requested inputs.'
          );
        }
      }
    } finally {
      if (reqId === tithiReqIdRef.current) {
        setIsLoadingTithi(false);
      }
    }
  }, []);

  // Re-fetch automatically if live clock crosses the active Tithi end boundary
  useEffect(() => {
    if (report.liveStatus.needsRecalculation && report.dateInfo.isTodayInLocation) {
      void fetchTodayTithi(selectedDate, selectedCity, true);
    }
  }, [report.liveStatus.needsRecalculation, report.dateInfo.isTodayInLocation, selectedDate, selectedCity, fetchTodayTithi]);

  const fetchFestivals = useCallback(async (date: string, cityObj: CitySearchOption, days: number) => {
    festivalAbortRef.current?.abort();
    const controller = new AbortController();
    festivalAbortRef.current = controller;

    const reqId = ++festivalReqIdRef.current;
    setIsLoadingFestivals(true);
    const limit = days >= 120 ? 45 : days >= 65 ? 24 : 14;
    try {
      const qs = new URLSearchParams({
        date,
        city: cityObj.name,
        lat: String(cityObj.lat),
        lng: String(cityObj.lng),
        tz: cityObj.timezoneId,
        days: String(days),
        limit: String(limit),
      });
      const resp = await fetch(`/api/panchang/festivals?${qs.toString()}`, {
        signal: controller.signal,
      });
      if (resp.ok) {
        const data = (await resp.json()) as UpcomingFestivalsResponse;
        if (reqId === festivalReqIdRef.current && Array.isArray(data.festivals)) {
          setFestivalsData(data);
        }
      }
    } catch {
      if (controller.signal.aborted || reqId !== festivalReqIdRef.current) return;
      setFestivalsData(
        computeUpcomingFestivals({
          fromDate: date,
          days,
          limit,
          city: cityObj.name,
          lat: cityObj.lat,
          lng: cityObj.lng,
          timezoneId: cityObj.timezoneId,
        })
      );
    } finally {
      if (reqId === festivalReqIdRef.current) {
        setIsLoadingFestivals(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchTodayTithi(selectedDate, selectedCity);
  }, [selectedDate, selectedCity, fetchTodayTithi]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchFestivals(selectedDate, selectedCity, festivalWindowDays);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [selectedDate, selectedCity, festivalWindowDays, fetchFestivals]);

  const scrollToSection = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const syncUrlQuery = useCallback((city: CitySearchOption, date: string, isToday: boolean) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (normalizeLocationToken(city.name) !== 'delhi') {
      params.set('city', city.name);
      if (city.state) params.set('state', city.state);
    }
    if (!isToday) {
      params.set('date', date);
    }
    const qs = params.toString();
    const targetUrl = qs ? `/astrology/services/today-tithi?${qs}` : '/astrology/services/today-tithi';
    if (window.location.pathname === '/astrology/services/today-tithi') {
      window.history.replaceState(window.history.state, '', targetUrl);
    }
  }, []);

  const commitSelectedCity = (option: CitySearchOption, scrollToResult = false) => {
    const exactOption: CitySearchOption = {
      name: option.name,
      state: option.state,
      country: option.country,
      lat: option.lat,
      lng: option.lng,
      timezoneId: option.timezoneId,
      isStateEstimate: Boolean(option.isStateEstimate),
      locationPrecisionNote: option.locationPrecisionNote,
    };

    const nextDate = isFollowingToday
      ? getLocalDateStringInZone(new Date(), exactOption.timezoneId)
      : isValidIsoDate(draftDate.trim())
        ? draftDate.trim()
        : selectedDate;
    const cityToday = getLocalDateStringInZone(new Date(), exactOption.timezoneId);

    setDraftCity(exactOption);
    setCityQuery([exactOption.name, exactOption.state, exactOption.country].filter(Boolean).join(', '));
    setDraftLat(exactOption.lat.toFixed(4));
    setDraftLng(exactOption.lng.toFixed(4));
    setCoordsEditedManually(false);

    if (selectedState && normalizeStateName(selectedState) !== normalizeStateName(exactOption.state)) {
      const matchedState = INDIAN_STATE_REPRESENTATIVES.find(
        (s) => normalizeStateName(s.state) === normalizeStateName(exactOption.state)
      );
      setSelectedState(matchedState ? matchedState.state : '');
    }

    setSelectedCity(exactOption);
    setSelectedDate(nextDate);
    setDraftDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);
    setShowCityDropdown(false);
    setErrorMessage(null);
    syncUrlQuery(exactOption, nextDate, nextDate === cityToday);

    if (scrollToResult) {
      scrollToSection('tithi-calculator-section');
    }
  };

  const handleStateChange = (nextStateValue: string) => {
    setSelectedState(nextStateValue);
    setErrorMessage(null);
    setShowCityDropdown(false);

    if (!nextStateValue) return;
    const rep = findIndianStateRepresentative(nextStateValue);
    if (!rep) return;

    const estimateLoc: CitySearchOption = {
      name: rep.representativeCity,
      state: rep.state,
      country: rep.country,
      lat: rep.lat,
      lng: rep.lng,
      timezoneId: rep.timezoneId,
      isStateEstimate: true,
      locationPrecisionNote: `State-level estimate for ${rep.state} based on ${rep.representativeCity} (${rep.lat.toFixed(4)}°N, ${rep.lng.toFixed(4)}°E). Select your exact city for minute-accurate sunrise and Udaya Tithi timings.`,
    };
    commitSelectedCity(estimateLoc, false);
  };

  const handleDateInputChange = (nextVal: string) => {
    setDraftDate(nextVal);
    setErrorMessage(null);
    const trimmed = nextVal.trim();
    if (isValidIsoDate(trimmed)) {
      const cityToday = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
      setSelectedDate(trimmed);
      setIsFollowingToday(trimmed === cityToday);
      syncUrlQuery(selectedCity, trimmed, trimmed === cityToday);
    }
  };

  const handleApplyTithi = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowCityDropdown(false);
    setErrorMessage(null);

    const trimmedDate = draftDate.trim();
    if (!isValidIsoDate(trimmedDate)) {
      setErrorMessage('Please enter a valid calendar date between 1800 and 2200 (YYYY-MM-DD).');
      return;
    }

    // If user explicitly edited Latitude / Longitude inputs, validate & query via exact coordinates
    if (coordsEditedManually) {
      const latNum = Number(draftLat.trim());
      const lngNum = Number(draftLng.trim());
      if (
        !draftLat.trim() ||
        !draftLng.trim() ||
        !Number.isFinite(latNum) ||
        !Number.isFinite(lngNum) ||
        latNum < -90 ||
        latNum > 90 ||
        lngNum < -180 ||
        lngNum > 180
      ) {
        setErrorMessage('Latitude must be between -90 and 90, and Longitude must be between -180 and 180.');
        return;
      }

      tithiAbortRef.current?.abort();
      const controller = new AbortController();
      tithiAbortRef.current = controller;
      const reqId = ++tithiReqIdRef.current;

      setIsLoadingTithi(true);
      try {
        const qs = new URLSearchParams({
          date: trimmedDate,
          latitude: String(latNum),
          longitude: String(lngNum),
        });
        if (cityQuery.trim()) {
          qs.set('city', cityQuery.trim().split(',')[0] || cityQuery.trim());
        }
        const resp = await fetch(`/api/tithi?${qs.toString()}`, { signal: controller.signal });
        if (controller.signal.aborted || reqId !== tithiReqIdRef.current) return;
        if (!resp.ok) {
          const payload = (await resp.json().catch(() => ({}))) as { error?: string };
          setErrorMessage(payload.error || 'Invalid coordinates provided.');
          return;
        }
        const data = (await resp.json()) as { tithi?: TodayTithiReport };
        if (reqId === tithiReqIdRef.current && data.tithi) {
          const resolvedLoc: CitySearchOption = {
            name: data.tithi.location.city,
            state: data.tithi.location.state,
            country: data.tithi.location.country,
            lat: data.tithi.location.lat,
            lng: data.tithi.location.lng,
            timezoneId: data.tithi.location.timezoneId,
            isStateEstimate: false,
          };
          const cityToday = getLocalDateStringInZone(new Date(), resolvedLoc.timezoneId);
          lastFetchedSignatureRef.current = buildFetchSignature(trimmedDate, resolvedLoc);
          setDraftCity(resolvedLoc);
          setSelectedCity(resolvedLoc);
          setSelectedDate(trimmedDate);
          setIsFollowingToday(trimmedDate === cityToday);
          setCoordsEditedManually(false);
          setBaseReport(data.tithi);
        }
      } catch {
        if (!controller.signal.aborted && reqId === tithiReqIdRef.current) {
          setErrorMessage('Unable to verify custom coordinates right now. Please try again.');
        }
      } finally {
        if (reqId === tithiReqIdRef.current) {
          setIsLoadingTithi(false);
        }
      }
      return;
    }

    const trimmedQuery = cityQuery.trim();
    if (!trimmedQuery) {
      if (selectedState) {
        handleStateChange(selectedState);
        return;
      }
      setErrorMessage('Please enter or select a valid city to calculate Today Tithi.');
      return;
    }

    // If a suggestion was picked and text matches unchanged, commit directly
    if (draftCity) {
      const formattedDraft = [draftCity.name, draftCity.state, draftCity.country].filter(Boolean).join(', ');
      if (
        trimmedQuery.toLowerCase() === formattedDraft.toLowerCase() ||
        trimmedQuery.toLowerCase() === draftCity.name.toLowerCase()
      ) {
        const cityToday = getLocalDateStringInZone(new Date(), draftCity.timezoneId);
        lastFetchedSignatureRef.current = '';
        setIsFollowingToday(trimmedDate === cityToday);
        setSelectedCity({ ...draftCity });
        setSelectedDate(trimmedDate);
        syncUrlQuery(draftCity, trimmedDate, trimmedDate === cityToday);
        return;
      }
    }

    // Validate typed city strictly via GET /api/tithi (never silently falls back to Delhi!)
    tithiAbortRef.current?.abort();
    const controller = new AbortController();
    tithiAbortRef.current = controller;
    const reqId = ++tithiReqIdRef.current;

    setIsLoadingTithi(true);
    try {
      const qs = new URLSearchParams({
        date: trimmedDate,
        city: trimmedQuery,
      });
      if (selectedState && !trimmedQuery.includes(',')) {
        qs.set('state', selectedState);
      }

      const resp = await fetch(`/api/tithi?${qs.toString()}`, { signal: controller.signal });
      if (controller.signal.aborted || reqId !== tithiReqIdRef.current) return;

      if (!resp.ok) {
        const payload = (await resp.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(
          payload.error ||
            `Could not locate "${trimmedQuery}". Please choose a supported city from suggestions or enter exact coordinates.`
        );
        return;
      }

      const data = (await resp.json()) as { tithi?: TodayTithiReport };
      if (reqId === tithiReqIdRef.current && data.tithi) {
        const resolvedLoc: CitySearchOption = {
          name: data.tithi.location.city,
          state: data.tithi.location.state,
          country: data.tithi.location.country,
          lat: data.tithi.location.lat,
          lng: data.tithi.location.lng,
          timezoneId: data.tithi.location.timezoneId,
          isStateEstimate: data.tithi.location.isStateEstimate,
          locationPrecisionNote: data.tithi.location.locationPrecisionNote,
        };
        const cityToday = getLocalDateStringInZone(new Date(), resolvedLoc.timezoneId);
        const matchedIndianState = resolvedLoc.isStateEstimate
          ? INDIAN_STATE_REPRESENTATIVES.find(
              (s) => normalizeStateName(s.state) === normalizeStateName(resolvedLoc.state)
            )
          : undefined;
        lastFetchedSignatureRef.current = buildFetchSignature(trimmedDate, resolvedLoc);
        setDraftCity(resolvedLoc);
        setCityQuery([resolvedLoc.name, resolvedLoc.state, resolvedLoc.country].filter(Boolean).join(', '));
        setDraftLat(resolvedLoc.lat.toFixed(4));
        setDraftLng(resolvedLoc.lng.toFixed(4));
        setCoordsEditedManually(false);
        if (matchedIndianState) {
          setSelectedState(matchedIndianState.state);
        } else if (selectedState && normalizeStateName(selectedState) !== normalizeStateName(resolvedLoc.state)) {
          setSelectedState('');
        }
        setSelectedCity(resolvedLoc);
        setSelectedDate(trimmedDate);
        setIsFollowingToday(trimmedDate === cityToday);
        setBaseReport(data.tithi);
        syncUrlQuery(resolvedLoc, trimmedDate, trimmedDate === cityToday);
      }
    } catch {
      if (controller.signal.aborted || reqId !== tithiReqIdRef.current) return;
      setErrorMessage(
        `Unable to verify "${trimmedQuery}". Please choose a city from the autocomplete suggestions.`
      );
    } finally {
      if (reqId === tithiReqIdRef.current) {
        setIsLoadingTithi(false);
      }
    }
  };

  const handleShiftDay = (deltaDays: number) => {
    const shifted = shiftDateString(selectedDate, deltaDays);
    if (!isValidIsoDate(shifted)) return;
    const cityToday = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
    setSelectedDate(shifted);
    setDraftDate(shifted);
    setIsFollowingToday(shifted === cityToday);
    syncUrlQuery(selectedCity, shifted, shifted === cityToday);
  };

  const handleJumpToday = () => {
    const cityToday = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
    setSelectedDate(cityToday);
    setDraftDate(cityToday);
    setIsFollowingToday(true);
    syncUrlQuery(selectedCity, cityToday, true);
  };

  const handleNavigateServiceSlug = useCallback(
    (slug: string) => {
      const target = getAstroSubPageBySlug(slug);
      if (target) {
        openAstroSubPage(target);
      }
    },
    [openAstroSubPage]
  );

  const relatedPanchangItems = useMemo(
    () =>
      RELATED_PANCHANG_SLUGS.map((slug) => PANCHANG_NAV_ITEMS.find((item) => item.slug === slug)).filter(
        (item): item is NonNullable<typeof item> => Boolean(item)
      ),
    []
  );

  const locationDisplay = [report.location.city, report.location.state, report.location.country]
    .filter(Boolean)
    .join(', ');

  const isShukla = report.primaryTithi.paksha === 'Shukla Paksha';

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3B1E0D] pb-16">
      {/* 1. HERO SECTION */}
      <section
        aria-labelledby="today-tithi-hero-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:pt-8 sm:pb-10"
      >
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#7A5433]">
            <li>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentTab('landing');
                }}
                className="hover:text-[#6B2B12] hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded"
              >
                Home
              </a>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronRight className="w-3.5 h-3.5 text-[#C59B4E] shrink-0" aria-hidden="true" />
              <a
                href="/astrology"
                onClick={(e) => {
                  e.preventDefault();
                  setCurrentTab('astro_home');
                }}
                className="hover:text-[#6B2B12] hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded"
              >
                Astrology
              </a>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronRight className="w-3.5 h-3.5 text-[#C59B4E] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#6B2B12]" aria-current="page">
                Today Tithi
              </span>
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8B5A19]">
              DAILY VEDIC ASTROLOGY • HINDU LUNAR CALENDAR
            </p>

            <h1
              id="today-tithi-hero-heading"
              className="text-4xl sm:text-5xl font-serif font-bold text-[#6B2B12] leading-[1.1] [text-wrap:balance]"
            >
              Today Tithi – Know Today&apos;s Hindu Tithi and Paksha
            </h1>

            <p className="text-base text-[#5C4030] leading-relaxed max-w-xl">
              Discover today&apos;s Hindu Tithi with accurate lunar calculations. Check Shukla Paksha and
              Krishna Paksha, Tithi timings, sunrise, sunset and important Panchang details for your
              selected city.
            </p>

            <div className="rounded-xl bg-[#FFFDF7] border border-[#E9C97E] px-4 py-3 text-xs sm:text-sm text-[#6E4D3B] leading-relaxed max-w-xl">
              <strong className="text-[#6B2B12]">Lunar Calendar Note:</strong> Select your city and date
              to explore accurate local Tithi information and upcoming transitions.
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#tithi-calculator-section"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('tithi-calculator-section');
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                Check Today&apos;s Tithi
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#tithi-reference-table-section"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('tithi-reference-table-section');
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFEDBE] border border-[#D9B15F] text-[#6B2B12] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
                View 30 Tithi Table
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E5C170] bg-[#FFFDF7] shadow-sm">
              {!heroImgFailed ? (
                <img
                  src="/images/today_tithi_hero_banner.jpg"
                  alt="Traditional golden Vedic Panchang manuscript illustration depicting the Sun, thirty waxing and waning lunar Tithi phases across Shukla and Krishna Paksha, and classical zodiac dial on antique cream parchment"
                  className="w-full aspect-[16/10] object-cover block"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                />
              ) : (
                <div className="w-full aspect-[16/10] bg-gradient-to-br from-[#FFFDF7] via-[#FFF6DF] to-[#F6E2B3] flex flex-col items-center justify-center p-8 text-center">
                  <Moon className="w-12 h-12 text-[#B47A1E] mb-3" aria-hidden="true" />
                  <p className="font-serif text-xl font-bold text-[#6B2B12]">
                    Vedic Lunar Tithi Calendar
                  </p>
                  <p className="text-xs text-[#7A5433] mt-1">
                    30 Lunar Days · Shukla Paksha &amp; Krishna Paksha · 12° Elongation Arc
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. TODAY TITHI CALCULATOR */}
      <section
        id="tithi-calculator-section"
        aria-labelledby="tithi-calculator-heading"
        className="border-y border-[#E8D4A2] bg-gradient-to-b from-[#FFFDF7] to-[#FFF6DF] py-7 sm:py-8 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                AUTOMATIC ASTRONOMICAL TITHI CALCULATOR
              </p>
              <h2
                id="tithi-calculator-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 tracking-tight"
              >
                Today Tithi for {report.location.city}
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-[#5C3A1E]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B2B12]">
                  <MapPin className="w-4 h-4 text-[#B47A1E] shrink-0" aria-hidden="true" />
                  {locationDisplay}
                </span>
                <span className="text-[#C7A66B]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums text-[#7A5433]">
                  <Compass className="w-3.5 h-3.5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                  {formatCoordDisplay(report.location.lat, report.location.lng)}
                </span>
                <span className="text-[#C7A66B]" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums text-[#7A5433]">
                  <Globe className="w-3.5 h-3.5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                  {report.location.timezoneId} ({report.location.utcOffsetFormatted})
                </span>
              </div>
            </div>

            {/* Day Navigation Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="tithi-prev-day-btn"
                type="button"
                onClick={() => handleShiftDay(-1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Previous Day
              </button>
              <button
                id="tithi-today-btn"
                type="button"
                onClick={handleJumpToday}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  report.dateInfo.isTodayInLocation
                    ? 'border-[#C98A14] bg-[#FFC43D]/35 text-[#4A1D0B]'
                    : 'border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-[#6B2B12]'
                }`}
              >
                Today
              </button>
              <button
                id="tithi-next-day-btn"
                type="button"
                onClick={() => handleShiftDay(1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                Next Day
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive State, City, Date, Latitude & Longitude Form */}
          <form
            onSubmit={handleApplyTithi}
            className="mt-6 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end"
          >
            {/* State Select */}
            <div className="md:col-span-3 min-w-0">
              <label
                htmlFor="tithi-state-select"
                className="block text-xs font-semibold tracking-[0.06em] text-[#7A5433] mb-1.5"
              >
                State (Optional Filter)
              </label>
              <select
                id="tithi-state-select"
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] px-3 py-2.5 text-sm font-medium text-[#3B1E0D] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              >
                <option value="">All States / Global</option>
                {INDIAN_STATE_REPRESENTATIVES.map((entry) => (
                  <option key={entry.state} value={entry.state}>
                    {entry.state}
                  </option>
                ))}
              </select>
            </div>

            {/* City Autocomplete */}
            <div className="md:col-span-4 relative min-w-0" ref={cityInputContainerRef}>
              <label
                htmlFor="tithi-city-input"
                className="block text-xs font-semibold tracking-[0.06em] text-[#7A5433] mb-1.5"
              >
                City / Location
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#8C5A2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="tithi-city-input"
                  type="text"
                  value={cityQuery}
                  autoComplete="off"
                  placeholder="Search city (e.g., Delhi, Mumbai, Kolkata, Bengaluru)..."
                  onFocus={() => setShowCityDropdown(true)}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
                    setDraftCity(null);
                    setCoordsEditedManually(false);
                    setShowCityDropdown(true);
                    setErrorMessage(null);
                  }}
                  className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] pl-10 pr-3.5 py-2.5 text-sm font-medium text-[#3B1E0D] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                />
              </div>

              {showCityDropdown && (
                <div
                  role="listbox"
                  aria-label="City suggestions"
                  className="absolute z-30 left-0 right-0 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-[#D9B15F] bg-[#FFFDF7] shadow-lg divide-y divide-[#F4E6C5]"
                >
                  {isSearchingCities && (
                    <div className="px-3.5 py-2 text-xs text-[#7A5433]">Searching locations...</div>
                  )}
                  {citySuggestions.length === 0 && !isSearchingCities ? (
                    <div className="px-3.5 py-3 text-xs text-[#7A5433]">
                      No matching cities found. Try another supported city name or enter exact latitude and longitude.
                    </div>
                  ) : (
                    citySuggestions.map((option) => (
                      <button
                        key={`${option.name}-${option.state}-${option.country}`}
                        type="button"
                        role="option"
                        aria-selected={Boolean(
                          draftCity &&
                            draftCity.name === option.name &&
                            draftCity.state === option.state &&
                            draftCity.lat === option.lat
                        )}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          commitSelectedCity(option, false);
                        }}
                        onClick={() => commitSelectedCity(option, false)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#FFF6DF] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#6B2B12] truncate">{option.name}</div>
                          <div className="text-xs text-[#7A5433] truncate">
                            {[option.state, option.country].filter(Boolean).join(', ')}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-[#8C5A2B] shrink-0">
                          {option.lat.toFixed(2)}°, {option.lng.toFixed(2)}°
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Date Picker */}
            <div className="md:col-span-3 min-w-0">
              <label
                htmlFor="tithi-date-input"
                className="block text-xs font-semibold tracking-[0.06em] text-[#7A5433] mb-1.5"
              >
                Calendar Date
              </label>
              <input
                id="tithi-date-input"
                type="date"
                value={draftDate}
                min="1800-01-01"
                max="2200-12-31"
                onChange={(e) => handleDateInputChange(e.target.value)}
                className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] px-3 py-2.5 text-sm font-medium text-[#3B1E0D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />
            </div>

            {/* Submit Button */}
            <div className="md:col-span-2">
              <button
                id="tithi-submit-btn"
                type="submit"
                disabled={isLoadingTithi}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] disabled:opacity-65 text-[#3F1A0B] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                {isLoadingTithi ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Calculating</span>
                  </>
                ) : (
                  <span>Get Tithi</span>
                )}
              </button>
            </div>

            {/* Latitude & Longitude Row */}
            <div className="md:col-span-3 min-w-0">
              <label
                htmlFor="tithi-lat-input"
                className="block text-xs font-semibold tracking-[0.06em] text-[#7A5433] mb-1"
              >
                Latitude (°)
              </label>
              <input
                id="tithi-lat-input"
                type="text"
                inputMode="decimal"
                value={draftLat}
                onChange={(e) => {
                  setDraftLat(e.target.value);
                  setCoordsEditedManually(true);
                  setErrorMessage(null);
                }}
                className="w-full rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/45 px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-[#3B1E0D] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />
            </div>
            <div className="md:col-span-3 min-w-0">
              <label
                htmlFor="tithi-lng-input"
                className="block text-xs font-semibold tracking-[0.06em] text-[#7A5433] mb-1"
              >
                Longitude (°)
              </label>
              <input
                id="tithi-lng-input"
                type="text"
                inputMode="decimal"
                value={draftLng}
                onChange={(e) => {
                  setDraftLng(e.target.value);
                  setCoordsEditedManually(true);
                  setErrorMessage(null);
                }}
                className="w-full rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/45 px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-[#3B1E0D] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />
            </div>
            <div className="md:col-span-6 text-xs text-[#7A5433] leading-relaxed pb-1">
              Coordinates update automatically whenever you choose a city or state. Edit Latitude &amp;
              Longitude directly and click <strong>Get Tithi</strong> for custom observatory coordinates.
            </div>
          </form>

          {/* Validation Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              data-tithi-error="true"
              className="mt-4 rounded-xl border border-[#DC2626]/40 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Explicit State-Level Estimate Precision Disclosure */}
          {report.location.isStateEstimate && report.location.locationPrecisionNote && (
            <div
              data-tithi-state-estimate="true"
              className="mt-4 rounded-xl border border-[#D98218]/50 bg-[#FFF4DC] px-4 py-3 text-xs sm:text-sm text-[#7C2D12] flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
              <div>
                <strong className="font-bold">State-Level Representative Estimate:</strong>{' '}
                {report.location.locationPrecisionNote}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* 3. CURRENT TITHI RESULT CARD */}
        <section
          id="tithi-result-section"
          aria-labelledby="tithi-result-heading"
          data-tithi-paksha={report.primaryTithi.pakshaShort}
          className={`rounded-2xl border-2 p-5 sm:p-7 shadow-sm transition-colors ${
            isShukla
              ? 'border-[#D99B16] bg-gradient-to-br from-[#FFFDF7] via-[#FFF9E8] to-[#FFF3CE]'
              : 'border-[#8C5A2B] bg-gradient-to-br from-[#FFFDF7] via-[#FAF3E3] to-[#F2E5C9]'
          }`}
        >
          {/* Top Kicker & Live Status Line (Clean unboxed metadata, no pill sandwiches) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E8D4A2]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#7A5433]">
              <span className="uppercase tracking-[0.12em] text-[#6B2B12]">
                {report.primaryTithiBasisLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{report.dateInfo.civilDateFormatted}</span>
              <span aria-hidden="true">·</span>
              <span>
                {report.dateInfo.civilWeekday} ({report.dateInfo.hinduVaar})
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold tabular-nums">
              <span
                data-tithi-status={report.liveStatus.status}
                className={
                  report.liveStatus.isCurrentlyRunning
                    ? 'text-[#9A3412]'
                    : report.liveStatus.status === 'Upcoming'
                      ? 'text-[#85420E]'
                      : 'text-[#6B5A47]'
                }
              >
                {report.liveStatus.isCurrentlyRunning
                  ? '● Currently Running'
                  : report.liveStatus.status === 'Upcoming'
                    ? 'Upcoming'
                    : 'Completed'}
              </span>
              {report.liveStatus.isCurrentlyRunning && report.liveStatus.remainingFormatted && (
                <>
                  <span className="text-[#C7A66B]" aria-hidden="true">
                    ·
                  </span>
                  <span data-tithi-live-countdown="true" aria-live="polite" className="text-[#6B2B12]">
                    Ends in {report.liveStatus.remainingFormatted}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Primary Tithi Focal Display */}
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-start gap-4">
                {/* Visual Shukla vs Krishna Lunar Phase Emblem */}
                <div
                  aria-hidden="true"
                  className={`shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex items-center justify-center ${
                    isShukla
                      ? 'border-[#D99B16] bg-[#FFC43D]/30 text-[#85420E]'
                      : 'border-[#8C5A2B] bg-[#6B2B12] text-[#FFC43D]'
                  }`}
                >
                  {isShukla ? <Sun className="w-7 h-7" /> : <Moon className="w-7 h-7" />}
                </div>

                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#8C5A2B]">
                    {isShukla
                      ? 'Shukla Paksha — Bright Waxing Fortnight'
                      : 'Krishna Paksha — Dark Waning Fortnight'}
                    <span className="mx-1.5 text-[#C7A66B]" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">Tithi {report.primaryTithi.tithiNumberInPaksha} of 15</span>
                  </p>
                  <h2
                    id="tithi-result-heading"
                    data-tithi-primary-name="true"
                    className="text-3xl sm:text-4xl font-serif font-bold text-[#6B2B12] mt-0.5 leading-tight"
                  >
                    {report.primaryTithi.name}
                  </h2>
                  <p className="text-sm text-[#5C3A1E] mt-1">
                    <strong>{report.primaryTithi.fullName}</strong> · Weekday:{' '}
                    <strong>{report.dateInfo.civilWeekday}</strong> ({report.dateInfo.hinduVaar}) · Local
                    Time ({report.location.city}):{' '}
                    <span className="font-mono tabular-nums font-semibold">
                      {report.liveStatus.referenceLocalFormatted}
                    </span>
                  </p>
                </div>
              </div>

              {/* 12-Degree Elongation Progress Meter */}
              <div className="pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E4D3B] mb-1.5 tabular-nums">
                  <span>
                    Lunar Elongation:{' '}
                    <strong className="font-mono text-[#3B1E0D]">
                      {report.primaryTithi.elongationDeg.toFixed(2)}°
                    </strong>{' '}
                    (Moon {report.primaryTithi.moonLongitudeDeg.toFixed(2)}° − Sun{' '}
                    {report.primaryTithi.sunLongitudeDeg.toFixed(2)}°)
                  </span>
                  <span className="font-semibold text-[#6B2B12]">
                    {report.primaryTithi.progressPercent}% elapsed in 12° arc
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#E8D4A2]/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isShukla ? 'bg-[#D99B16]' : 'bg-[#6B2B12]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(2, report.primaryTithi.progressPercent))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Key Start / End / Remaining / Next Transition Metrics */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                <div className="text-[11px] font-semibold text-[#8C5A2B]">Tithi Start Time</div>
                <div
                  data-tithi-start-time="true"
                  className="text-sm sm:text-base font-bold text-[#3B1E0D] mt-1 tabular-nums"
                >
                  {report.primaryTithi.startTimeFormatted}
                </div>
              </div>

              <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                <div className="text-[11px] font-semibold text-[#8C5A2B]">Tithi End Time</div>
                <div
                  data-tithi-end-time="true"
                  className="text-sm sm:text-base font-bold text-[#3B1E0D] mt-1 tabular-nums"
                >
                  {report.primaryTithi.endTimeFormatted}
                </div>
              </div>

              <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                <div className="text-[11px] font-semibold text-[#8C5A2B]">
                  {report.liveStatus.isCurrentlyRunning ? 'Remaining Time' : 'Total Tithi Span'}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#6B2B12] mt-1 tabular-nums">
                  {report.liveStatus.isCurrentlyRunning && report.liveStatus.remainingFormatted
                    ? report.liveStatus.remainingFormatted
                    : report.primaryTithi.durationFormatted}
                </div>
              </div>

              <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                <div className="text-[11px] font-semibold text-[#8C5A2B]">Next Tithi &amp; Transition</div>
                <div className="text-sm font-bold text-[#6B2B12] mt-1 leading-snug">
                  {report.primaryTithi.nextFullName}
                </div>
                <div className="text-xs text-[#7A5433] tabular-nums mt-0.5">
                  At {report.primaryTithi.nextTransitionFormatted}
                </div>
              </div>
            </div>
          </div>

          {/* Explicit 3-Way Distinction Bar: Current Moment vs Sunrise (Udaya) Tithi vs Selected Date */}
          <div className="mt-5 pt-4 border-t border-[#E8D4A2] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFFDF7]/90 px-4 py-3">
              <div className="text-[11px] font-bold text-[#8C5A2B] uppercase tracking-[0.08em]">
                1. Current Moment Tithi
              </div>
              {report.currentMomentTithi ? (
                <div className="mt-1 text-[#3B1E0D]">
                  <strong className="text-[#6B2B12]">{report.currentMomentTithi.fullName}</strong>{' '}
                  <span className="text-xs text-[#7A5433]">
                    (live at {report.liveStatus.referenceLocalFormatted})
                  </span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-[#7A5433]">
                  Not live — you are viewing a {report.dateInfo.isPastDate ? 'historical' : 'future'} date (
                  {report.dateInfo.date}).
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFFDF7]/90 px-4 py-3">
              <div className="text-[11px] font-bold text-[#8C5A2B] uppercase tracking-[0.08em]">
                2. Sunrise (Udaya) Tithi
              </div>
              {report.sunriseTithi ? (
                <div className="mt-1 text-[#3B1E0D]">
                  <strong data-tithi-sunrise-name="true" className="text-[#6B2B12]">
                    {report.sunriseTithi.fullName}
                  </strong>{' '}
                  <span className="text-xs text-[#7A5433]">
                    (at {report.sunMoonTimings.sunriseFormatted} sunrise)
                  </span>
                  {report.differsFromSunriseTithi && (
                    <span className="block text-[11px] font-semibold text-[#9A3412] mt-0.5">
                      Changed after sunrise today — calendar Udaya Tithi differs from current moment.
                    </span>
                  )}
                </div>
              ) : (
                <div className="mt-1 text-xs text-[#7A5433]">
                  {report.sunriseTithiUnavailableReason || 'No local sunrise on this date.'}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFFDF7]/90 px-4 py-3">
              <div className="text-[11px] font-bold text-[#8C5A2B] uppercase tracking-[0.08em]">
                3. Selected Calendar Date
              </div>
              <div className="mt-1 text-[#3B1E0D]">
                <strong className="text-[#6B2B12] tabular-nums">{report.dateInfo.date}</strong>{' '}
                <span className="text-xs text-[#7A5433]">
                  ({report.dateInfo.isTodayInLocation ? 'Today in ' + report.location.city : report.dateInfo.isPastDate ? 'Past Date' : 'Upcoming Date'})
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. TITHI START / END AND TRANSITION INFORMATION */}
        <section
          id="tithi-transitions-section"
          aria-labelledby="tithi-transitions-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                COMPLETE CIVIL-DAY TRANSITION SCHEDULE
              </p>
              <h2
                id="tithi-transitions-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Clock className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                <span>Tithi Start, End &amp; Transitions on {report.dateInfo.civilDateFormatted}</span>
              </h2>
            </div>
            <p className="text-xs text-[#7A5433]">
              All times in {report.location.timezoneId} ({report.location.utcOffsetFormatted})
            </p>
          </div>

          <div className="mt-4 divide-y divide-[#EFE0BC]">
            {report.dayTithiTimeline.map((entry) => (
              <div
                key={`${entry.index}-${entry.startUtc}`}
                data-timeline-tithi={entry.fullName}
                className={`py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                  entry.isCurrentNow ? 'bg-[#FFF6DF]/70 -mx-3 px-3 rounded-xl' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h3 className="text-base sm:text-lg font-serif font-bold text-[#6B2B12]">
                      {entry.fullName}
                    </h3>
                    <span className="text-xs text-[#8C5A2B]">· {entry.paksha}</span>
                    {entry.isUdayaTithi && (
                      <span className="text-xs font-bold text-[#85420E]">· Udaya (Sunrise) Tithi</span>
                    )}
                    {entry.isCurrentNow && (
                      <span className="text-xs font-bold text-[#9A3412]">· Active Now</span>
                    )}
                  </div>
                  <p className="text-xs text-[#6E4D3B]">{entry.transitionNote}</p>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs sm:text-sm shrink-0 tabular-nums">
                  <div>
                    <div className="text-[11px] text-[#8C5A2B]">Starts</div>
                    <div className="font-semibold text-[#3B1E0D]">{entry.startTimeFormatted}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8C5A2B]">Ends</div>
                    <div className="font-semibold text-[#3B1E0D]">{entry.endTimeFormatted}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8C5A2B]">Duration</div>
                    <div className="font-semibold text-[#6B2B12]">{entry.durationFormatted}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. TODAY'S PANCHANG SUMMARY + 6. MONTH, SAMVAT AND RITU */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 5. Today's Panchang Summary */}
          <section
            id="tithi-panchang-summary"
            aria-labelledby="tithi-panchang-summary-heading"
            className="lg:col-span-7 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
          >
            <div className="pb-4 border-b border-[#EFE0BC] flex items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                  FIVE LIMBS OF THE VEDIC ALMANAC
                </p>
                <h2
                  id="tithi-panchang-summary-heading"
                  className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
                >
                  Today&apos;s Panchang Summary
                </h2>
              </div>
              <a
                href="/astrology/services/today-panchang"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavigateServiceSlug('today-panchang');
                }}
                className="text-xs font-semibold text-[#85420E] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Full Panchang
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <tbody className="divide-y divide-[#F4E6C5]">
                  <tr>
                    <th scope="row" className="py-3 pr-4 font-semibold text-[#7A5433] w-32">
                      Tithi
                    </th>
                    <td className="py-3 text-[#3B1E0D]">
                      <strong className="text-[#6B2B12]">{report.panchangSummary.tithi.fullName}</strong>{' '}
                      <span className="text-xs text-[#7A5433] tabular-nums">
                        until {report.panchangSummary.tithi.endTimeFormatted}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-4 font-semibold text-[#7A5433]">
                      Weekday (Vaar)
                    </th>
                    <td className="py-3 text-[#3B1E0D]">
                      <strong className="text-[#6B2B12]">{report.panchangSummary.vaar.hinduVaar}</strong>{' '}
                      <span className="text-xs text-[#7A5433]">
                        ({report.panchangSummary.vaar.civilWeekday} · Lord: {report.panchangSummary.vaar.lord})
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-4 font-semibold text-[#7A5433]">
                      Nakshatra
                    </th>
                    <td className="py-3 text-[#3B1E0D]">
                      <strong className="text-[#6B2B12]">
                        {report.panchangSummary.nakshatra.name} (Pada {report.panchangSummary.nakshatra.pada})
                      </strong>{' '}
                      <span className="text-xs text-[#7A5433] tabular-nums">
                        until {report.panchangSummary.nakshatra.endTimeFormatted}
                        {report.panchangSummary.nakshatra.nextName
                          ? ` → ${report.panchangSummary.nakshatra.nextName}`
                          : ''}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-4 font-semibold text-[#7A5433]">
                      Yoga
                    </th>
                    <td className="py-3 text-[#3B1E0D]">
                      <strong className="text-[#6B2B12]">{report.panchangSummary.yoga.name}</strong>{' '}
                      <span className="text-xs text-[#7A5433] tabular-nums">
                        until {report.panchangSummary.yoga.endTimeFormatted}
                        {report.panchangSummary.yoga.nextName ? ` → ${report.panchangSummary.yoga.nextName}` : ''}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-4 font-semibold text-[#7A5433]">
                      Karana
                    </th>
                    <td className="py-3 text-[#3B1E0D]">
                      <strong className="text-[#6B2B12]">{report.panchangSummary.karana.name}</strong>{' '}
                      <span className="text-xs text-[#7A5433] tabular-nums">
                        ({report.panchangSummary.karana.karanaType}) until{' '}
                        {report.panchangSummary.karana.endTimeFormatted}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-4 font-semibold text-[#7A5433]">
                      Paksha
                    </th>
                    <td className="py-3 text-[#3B1E0D]">
                      <strong className="text-[#6B2B12]">{report.panchangSummary.paksha}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 6. Month, Samvat and Ritu */}
          <section
            id="tithi-calendar-details"
            aria-labelledby="tithi-calendar-details-heading"
            className="lg:col-span-5 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="pb-4 border-b border-[#EFE0BC]">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                  HINDU CALENDAR ERA &amp; SEASON
                </p>
                <h2
                  id="tithi-calendar-details-heading"
                  className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
                >
                  Month, Samvat &amp; Ritu
                </h2>
              </div>

              <dl className="mt-4 divide-y divide-[#F4E6C5] text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#7A5433] font-medium">Ritu (Season)</dt>
                  <dd className="font-bold text-[#6B2B12] text-right">
                    {report.calendarDetails.ritu} ({report.calendarDetails.rituEnglish})
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#7A5433] font-medium">Shaka Samvat</dt>
                  <dd className="font-bold text-[#3B1E0D] tabular-nums">
                    {report.calendarDetails.shakaSamvat}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#7A5433] font-medium">Vikram Samvat</dt>
                  <dd className="font-bold text-[#3B1E0D] tabular-nums">
                    {report.calendarDetails.vikramSamvat}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#7A5433] font-medium">Samvatsara</dt>
                  <dd className="font-bold text-[#6B2B12]">{report.calendarDetails.samvatsaraName}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#7A5433] font-medium">Ayan</dt>
                  <dd className="font-bold text-[#6B2B12]">{report.calendarDetails.ayan}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#7A5433] font-medium">Amanta Maas</dt>
                  <dd className="font-bold text-[#3B1E0D]">{report.calendarDetails.amantaMaas}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#7A5433] font-medium">Purnimanta Maas</dt>
                  <dd className="font-bold text-[#3B1E0D]">{report.calendarDetails.purnimantaMaas}</dd>
                </div>
              </dl>
            </div>

            <p className="mt-4 pt-3 border-t border-[#EFE0BC] text-xs text-[#7A5433] leading-relaxed">
              {report.calendarDetails.calendarConventionNote}
            </p>
          </section>
        </div>

        {/* 7. SUNRISE, SUNSET, MOONRISE AND MOONSET */}
        <section
          id="tithi-sun-moon-section"
          aria-labelledby="tithi-sun-moon-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                LOCAL HORIZON EPHEMERIS
              </p>
              <h2
                id="tithi-sun-moon-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
              >
                Sunrise, Sunset, Moonrise &amp; Moonset in {report.location.city}
              </h2>
            </div>
            <p className="text-xs text-[#7A5433] tabular-nums">
              {formatCoordDisplay(report.location.lat, report.location.lng)} · {report.location.timezoneId}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8C5A2B]">
                <Sunrise className="w-4 h-4 text-[#D98218]" aria-hidden="true" />
                <span>Sunrise</span>
              </div>
              <div
                data-tithi-sunrise-time="true"
                className="text-lg sm:text-xl font-bold text-[#6B2B12] mt-1.5 tabular-nums"
              >
                {report.sunMoonTimings.sunriseFormatted}
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8C5A2B]">
                <Sunset className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                <span>Sunset</span>
              </div>
              <div
                data-tithi-sunset-time="true"
                className="text-lg sm:text-xl font-bold text-[#6B2B12] mt-1.5 tabular-nums"
              >
                {report.sunMoonTimings.sunsetFormatted}
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8C5A2B]">
                <Moon className="w-4 h-4 text-[#85420E]" aria-hidden="true" />
                <span>Moonrise</span>
              </div>
              <div className="text-lg sm:text-xl font-bold text-[#6B2B12] mt-1.5 tabular-nums">
                {report.sunMoonTimings.moonriseFormatted}
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8C5A2B]">
                <Moon className="w-4 h-4 text-[#6B2B12]" aria-hidden="true" />
                <span>Moonset</span>
              </div>
              <div className="text-lg sm:text-xl font-bold text-[#6B2B12] mt-1.5 tabular-nums">
                {report.sunMoonTimings.moonsetFormatted}
              </div>
            </div>
          </div>

          {(report.sunMoonTimings.sunUnavailableReason || report.sunMoonTimings.moonUnavailableNote) && (
            <div className="mt-3 text-xs text-[#7A5433] space-y-1">
              {report.sunMoonTimings.sunUnavailableReason && (
                <p>{report.sunMoonTimings.sunUnavailableReason}</p>
              )}
              {report.sunMoonTimings.moonUnavailableNote && (
                <p>{report.sunMoonTimings.moonUnavailableNote}</p>
              )}
            </div>
          )}
        </section>

        {/* 8. RELATED PANCHANG PAGES */}
        <section
          id="tithi-related-panchang"
          aria-labelledby="tithi-related-panchang-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              PANCHANG &amp; MUHURAT NAVIGATION
            </p>
            <h2
              id="tithi-related-panchang-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Related Panchang Pages
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
            {relatedPanchangItems.map((item) => (
              <a
                key={item.slug}
                href={`/astrology/services/${item.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  openAstroSubPage(item);
                }}
                className="rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/60 hover:bg-[#FFEDBE] px-3 py-3 transition-colors flex flex-col justify-between group"
              >
                <span className="text-xs sm:text-sm font-bold text-[#6B2B12] group-hover:underline">
                  {item.label}
                </span>
                <span className="text-[11px] text-[#8C5A2B] mt-1 inline-flex items-center gap-1">
                  Explore
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* 9. TODAY AND UPCOMING FESTIVALS */}
        <section
          id="tithi-festivals-section"
          aria-labelledby="tithi-festivals-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                AUTOMATIC TITHI-BASED FESTIVAL ALMANAC
              </p>
              <h2
                id="tithi-festivals-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Sparkles className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                <span>Today &amp; Upcoming Hindu Festivals</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-[#E8D4A2] bg-[#FFF6DF] p-0.5">
                {[30, 65, 120].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setFestivalWindowDays(days)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      festivalWindowDays === days
                        ? 'bg-[#FFC43D] text-[#3F1A0B]'
                        : 'text-[#6B2B12] hover:bg-[#FFEDBE]'
                    }`}
                  >
                    Next {days}d
                  </button>
                ))}
              </div>
              <a
                href="/astrology/services/today-panchang"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavigateServiceSlug('today-panchang');
                }}
                className="text-xs font-semibold text-[#85420E] hover:underline whitespace-nowrap"
              >
                Full Almanac →
              </a>
            </div>
          </div>

          {isLoadingFestivals && festivalsData.festivals.length === 0 ? (
            <div className="py-6 text-sm text-[#7A5433]">Calculating upcoming lunar festivals...</div>
          ) : festivalsData.festivals.length === 0 ? (
            <div className="py-6 text-sm text-[#7A5433]">
              No major pan-Indian observances fall inside this window. Try expanding to Next 120d.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#E8D4A2] text-xs font-bold text-[#8C5A2B] uppercase tracking-[0.06em]">
                    <th scope="col" className="py-2.5 pr-4">Festival</th>
                    <th scope="col" className="py-2.5 pr-4">Date &amp; Weekday</th>
                    <th scope="col" className="py-2.5 pr-4">Paksha &amp; Tithi</th>
                    <th scope="col" className="py-2.5 pr-4">Category</th>
                    <th scope="col" className="py-2.5 text-right">Countdown</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4E6C5]">
                  {festivalsData.festivals.slice(0, 12).map((fest) => (
                    <tr key={`${fest.id}-${fest.date}`} className="hover:bg-[#FFF6DF]/45 transition-colors">
                      <td className="py-3 pr-4">
                        <div className="font-bold text-[#6B2B12]">{fest.name}</div>
                        <div className="text-xs text-[#7A5433] line-clamp-1">{fest.conventionNote}</div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap tabular-nums">
                        <div className="font-semibold text-[#3B1E0D]">{fest.dateFormatted}</div>
                        <div className="text-xs text-[#7A5433]">{fest.weekday}</div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="font-semibold text-[#3B1E0D]">{fest.tithi}</div>
                        <div className="text-xs text-[#7A5433]">{fest.paksha}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#6E4D3B] whitespace-nowrap">
                        {fest.category}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap font-semibold text-xs text-[#85420E] tabular-nums">
                        {fest.daysRemaining === 0
                          ? 'Today'
                          : fest.daysRemaining === 1
                            ? 'Tomorrow'
                            : `In ${fest.daysRemaining} days`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 pt-3 border-t border-[#EFE0BC] text-xs text-[#7A5433] leading-relaxed">
            <strong>Regional &amp; Sampradaya Note:</strong> Festival dates are computed dynamically from
            local sunrise Udaya Tithi and classical Vrat rules (such as Ekadashi, Pradosh, and Sankashti) for{' '}
            {report.location.city}. Regional Smarta and Vaishnava traditions may occasionally observe
            certain Vrats on adjacent dates when a Tithi spans two sunrises.
          </p>
        </section>

        {/* 10, 11, 12, 15, 16: EDUCATIONAL CONTENT, MANUAL FORMULA, 30-TITHI TABLE, RELATED TITHI PAGES & FAQs */}
        <TodayTithiEducationSection
          activeTithiNumberInPaksha={report.primaryTithi.tithiNumberInPaksha}
          activePaksha={report.primaryTithi.paksha}
          onNavigateServiceSlug={handleNavigateServiceSlug}
        />

        {/* 13. PANCHANG TODAY IN MAJOR CITIES */}
        <section
          id="tithi-major-cities-section"
          aria-labelledby="tithi-major-cities-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              LOCATION-ACCURATE HINDU TITHI ACROSS INDIA
            </p>
            <h2
              id="tithi-major-cities-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Panchang &amp; Today Tithi in Major Cities
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#7A5433]">
              Select any city below to recalculate local Sunrise, Udaya Tithi, and transitions immediately
              on this page.
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {MAJOR_TITHI_CITIES_GRID.map((city) => {
              const isActive =
                normalizeLocationToken(report.location.city) === normalizeLocationToken(city.name) &&
                normalizeStateName(report.location.state) === normalizeStateName(city.state);
              const href = `/astrology/services/today-tithi?city=${encodeURIComponent(city.name)}&state=${encodeURIComponent(city.state)}`;
              return (
                <a
                  key={`${city.name}-${city.state}`}
                  href={href}
                  data-major-city-link={city.name}
                  onClick={(e) => {
                    e.preventDefault();
                    commitSelectedCity(city, true);
                  }}
                  className={`rounded-xl border px-3 py-2.5 transition-colors text-left block ${
                    isActive
                      ? 'border-[#C98A14] bg-[#FFC43D] text-[#3F1A0B] font-bold shadow-xs'
                      : 'border-[#E8D4A2] bg-[#FFF6DF]/60 hover:bg-[#FFEDBE] text-[#6B2B12] font-semibold'
                  }`}
                >
                  <div className="text-sm truncate">{city.name}</div>
                  <div className={`text-[11px] truncate ${isActive ? 'text-[#5C2B0C]' : 'text-[#8C5A2B]'}`}>
                    {city.state}
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* 14. TODAY HOROSCOPE FOR ALL ZODIAC SIGNS */}
        <section
          id="tithi-horoscopes-section"
          aria-labelledby="tithi-horoscopes-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              DAILY RASHIFAL &amp; ZODIAC GUIDANCE
            </p>
            <h2
              id="tithi-horoscopes-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Today Horoscope for All Zodiac Signs
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {HOROSCOPE_ZODIAC_SIGNS.map((sign) => (
              <a
                key={sign.slug}
                href={`/astrology/horoscope/daily/${sign.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateHoroscope({
                    isActive: true,
                    viewMode: 'reading',
                    period: 'daily',
                    dayVariant: 'today',
                    sign: sign.slug,
                  });
                }}
                className="rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/55 hover:bg-[#FFEDBE] px-3 py-3 transition-colors flex flex-col justify-between group"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs sm:text-sm font-bold text-[#6B2B12] group-hover:underline leading-snug">
                    {sign.name} Horoscope Today
                  </span>
                  <span className="text-base text-[#B47A1E] shrink-0" aria-hidden="true">
                    {sign.glyph}
                  </span>
                </div>
                <div className="text-[11px] text-[#8C5A2B] mt-1">{sign.sanskritName}</div>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
