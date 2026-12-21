import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Info,
  Loader2,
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
import { getAstroSubPageBySlug } from '../../../data/astrologyNavData';
import { DEFAULT_PANCHANG_CITY, MAJOR_PANCHANG_CITIES } from '../../../data/panchangCities';
import { ZODIAC_SIGNS as HOROSCOPE_ZODIAC_SIGNS } from '../../../data/horoscopeData';
import {
  DISAMBIGUATED_RAHU_KAAL_CITIES,
  INDIAN_STATE_REPRESENTATIVES,
  findIndianStateRepresentative,
  normalizeLocationToken,
  normalizeStateName,
} from '../../../data/rahuKaalLocations';
import {
  getLocalDateStringInZone,
  isValidIsoDate,
  shiftDateString,
} from '../../../utils/panchang/panchangEngine';
import {
  TodayVaarReport,
  calculateTodayVaar,
  evaluateLiveVaarState,
} from '../../../utils/panchang/vaarEngine';
import {
  UpcomingFestivalsResponse,
  computeUpcomingFestivals,
} from '../../../utils/panchang/festivalEngine';
import {
  RELATED_VAAR_PANCHANG_LINKS,
  VAAR_TRADITIONAL_DISCLAIMER,
} from '../../../data/todayVaarContent';
import { TodayVaarGuideSection } from './TodayVaarGuideSection';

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

const MAJOR_VAAR_CITIES_GRID: CitySearchOption[] = MAJOR_PANCHANG_CITIES.map((c) => ({
  name: c.name,
  state: c.state,
  country: c.country,
  lat: c.lat,
  lng: c.lng,
  timezoneId: c.timezoneId,
}));

function buildFetchSignature(date: string, city: CitySearchOption): string {
  return [
    date,
    normalizeLocationToken(city.name),
    normalizeStateName(city.state),
    city.lat.toFixed(4),
    city.lng.toFixed(4),
    city.timezoneId,
    city.isStateEstimate ? 'state_est' : 'exact',
  ].join('|');
}

function readInitialQueryParams(): {
  initialCity: CitySearchOption;
  initialDate: string;
  initialState: string;
  followingToday: boolean;
  needsRemoteResolve: boolean;
  rawCityParam?: string;
  rawStateParam?: string;
} {
  const fallbackDate = getLocalDateStringInZone(new Date(), DEFAULT_CITY_OPTION.timezoneId);
  if (typeof window === 'undefined') {
    return {
      initialCity: DEFAULT_CITY_OPTION,
      initialDate: fallbackDate,
      initialState: '',
      followingToday: true,
      needsRemoteResolve: false,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const cityParam = params.get('city')?.trim() || '';
  const stateParam = params.get('state')?.trim() || '';
  const dateParam = params.get('date')?.trim() || '';
  const latParam = params.get('latitude')?.trim() || params.get('lat')?.trim() || '';
  const lngParam = params.get('longitude')?.trim() || params.get('lng')?.trim() || '';
  const tzParam = params.get('timezone')?.trim() || params.get('tz')?.trim() || '';

  let resolvedCity: CitySearchOption = DEFAULT_CITY_OPTION;
  let resolvedState = '';
  let needsRemoteResolve = false;

  if (latParam && lngParam && Number.isFinite(Number(latParam)) && Number.isFinite(Number(lngParam))) {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      resolvedCity = {
        name: cityParam || `Custom (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
        state: stateParam,
        country: 'India',
        lat,
        lng,
        timezoneId: tzParam || 'Asia/Kolkata',
      };
      resolvedState = stateParam;
    }
  } else if (cityParam) {
    const normCity = normalizeLocationToken(cityParam);
    const normState = stateParam ? normalizeStateName(stateParam) : '';
    const matches = LOCAL_CITY_OPTIONS.filter((c) => {
      const nameMatch = normalizeLocationToken(c.name) === normCity;
      if (!nameMatch) return false;
      if (!normState) return true;
      const st = normalizeStateName(c.state);
      return st === normState || st.includes(normState) || normState.includes(st);
    });
    if (matches.length === 1) {
      resolvedCity = matches[0];
      const stRep = findIndianStateRepresentative(matches[0].state);
      resolvedState = stRep ? stRep.state : matches[0].state;
    } else {
      needsRemoteResolve = true;
    }
  } else if (stateParam) {
    const rep = findIndianStateRepresentative(stateParam);
    if (rep) {
      resolvedCity = {
        name: rep.representativeCity,
        state: rep.state,
        country: rep.country,
        lat: rep.lat,
        lng: rep.lng,
        timezoneId: rep.timezoneId,
        isStateEstimate: true,
        locationPrecisionNote: `State-level estimate for ${rep.state} based on ${rep.representativeCity} (${rep.lat.toFixed(4)}°N, ${rep.lng.toFixed(4)}°E). Select your exact city for local sunrise precision.`,
      };
      resolvedState = rep.state;
    } else {
      needsRemoteResolve = true;
    }
  }

  const cityToday = getLocalDateStringInZone(new Date(), resolvedCity.timezoneId);
  const validDate = isValidIsoDate(dateParam) ? dateParam : cityToday;

  return {
    initialCity: resolvedCity,
    initialDate: validDate,
    initialState: resolvedState,
    followingToday: !isValidIsoDate(dateParam) || dateParam === cityToday,
    needsRemoteResolve,
    rawCityParam: cityParam || undefined,
    rawStateParam: stateParam || undefined,
  };
}

export const TodayVaarView: React.FC = () => {
  const { openAstroSubPage, navigateHoroscope } = useApp();
  const initialRef = useRef(readInitialQueryParams());

  const [selectedCity, setSelectedCity] = useState<CitySearchOption>(initialRef.current.initialCity);
  const [selectedDate, setSelectedDate] = useState<string>(initialRef.current.initialDate);
  const [isFollowingToday, setIsFollowingToday] = useState<boolean>(initialRef.current.followingToday);

  // Selector form state
  const [selectedState, setSelectedState] = useState<string>(initialRef.current.initialState);
  const [cityQuery, setCityQuery] = useState<string>(
    initialRef.current.rawCityParam
      ? initialRef.current.rawCityParam
      : [initialRef.current.initialCity.name, initialRef.current.initialCity.state, initialRef.current.initialCity.country]
          .filter(Boolean)
          .join(', ')
  );
  const [draftCity, setDraftCity] = useState<CitySearchOption | null>(
    initialRef.current.needsRemoteResolve ? null : initialRef.current.initialCity
  );
  const [draftDate, setDraftDate] = useState<string>(initialRef.current.initialDate);
  const [draftLat, setDraftLat] = useState<string>(initialRef.current.initialCity.lat.toFixed(4));
  const [draftLng, setDraftLng] = useState<string>(initialRef.current.initialCity.lng.toFixed(4));
  const [coordsEditedManually, setCoordsEditedManually] = useState<boolean>(false);

  // Autocomplete UI
  const [showCityDropdown, setShowCityDropdown] = useState<boolean>(false);
  const [citySuggestions, setCitySuggestions] = useState<CitySearchOption[]>(LOCAL_CITY_OPTIONS.slice(0, 20));
  const [isSearchingCities, setIsSearchingCities] = useState<boolean>(false);
  const cityInputContainerRef = useRef<HTMLDivElement | null>(null);

  // Hero image fallback state (Zero-Broken-Image Policy)
  const [heroImageFailed, setHeroImageFailed] = useState<boolean>(false);

  // Immediate first-paint astronomical calculation synchronized with backend GET /api/vaar
  const [baseReport, setBaseReport] = useState<TodayVaarReport>(() =>
    calculateTodayVaar({
      date: initialRef.current.initialDate,
      city: initialRef.current.initialCity.name,
      state: initialRef.current.initialCity.state,
      country: initialRef.current.initialCity.country,
      lat: initialRef.current.initialCity.lat,
      lng: initialRef.current.initialCity.lng,
      timezoneId: initialRef.current.initialCity.timezoneId,
      isStateEstimate: initialRef.current.initialCity.isStateEstimate,
      locationPrecisionNote: initialRef.current.initialCity.locationPrecisionNote,
    })
  );

  const [isLoadingVaar, setIsLoadingVaar] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Upcoming Festivals (reusing existing festival engine & GET /api/panchang/festivals)
  const [festivalWindowDays, setFestivalWindowDays] = useState<number>(90);
  const [festivalsData, setFestivalsData] = useState<UpcomingFestivalsResponse>(() =>
    computeUpcomingFestivals({
      fromDate: initialRef.current.initialDate,
      days: 90,
      limit: 12,
      city: initialRef.current.initialCity.name,
      lat: initialRef.current.initialCity.lat,
      lng: initialRef.current.initialCity.lng,
      timezoneId: initialRef.current.initialCity.timezoneId,
    })
  );
  const [isLoadingFestivals, setIsLoadingFestivals] = useState<boolean>(false);

  // Live 1-second timer for sunrise-to-sunrise countdown & automatic sunrise transition
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const vaarAbortRef = useRef<AbortController | null>(null);
  const vaarReqIdRef = useRef<number>(0);
  const festivalAbortRef = useRef<AbortController | null>(null);
  const festivalReqIdRef = useRef<number>(0);
  const lastFetchedSignatureRef = useRef<string>('');
  const boundaryRecomputeTriggeredRef = useRef<string>('');

  const report = useMemo(() => evaluateLiveVaarState(baseReport, nowMs), [baseReport, nowMs]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Automatically roll date forward at midnight or recompute at exact local sunrise boundary
  useEffect(() => {
    if (!isFollowingToday) return;
    const cityToday = getLocalDateStringInZone(new Date(nowMs), selectedCity.timezoneId);
    if (cityToday !== selectedDate) {
      setSelectedDate(cityToday);
      setDraftDate(cityToday);
      return;
    }
    if (report.liveStatus.needsRecalculation && report.activeInterval.endUtc) {
      const boundaryKey = `${report.dateInfo.date}|${report.activeInterval.endUtc}`;
      if (boundaryRecomputeTriggeredRef.current !== boundaryKey) {
        boundaryRecomputeTriggeredRef.current = boundaryKey;
        lastFetchedSignatureRef.current = '';
        void fetchTodayVaar(selectedDate, selectedCity, true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMs, isFollowingToday, selectedCity, selectedDate, report.liveStatus.needsRecalculation, report.activeInterval.endUtc]);

  // Synchronize page title while locking canonical URL strictly to /astrology/services/today-vaar
  useEffect(() => {
    const isDefaultDelhiToday =
      normalizeLocationToken(report.location.city) === 'delhi' && report.dateInfo.isTodayInLocation;
    if (isDefaultDelhiToday) {
      document.title = 'Today Vaar – Hindu Weekday, Ruling Planet and Significance | ASTRO MILAAN';
    } else {
      document.title = `Today Vaar in ${report.location.city} (${report.dateInfo.date}) – ${report.activeVaar.hindiName} | ASTRO MILAAN`;
    }
    const descMeta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (descMeta) {
      descMeta.setAttribute(
        'content',
        `Check Hindu Vaar for ${report.location.city} on ${report.dateInfo.civilDateFormatted}: ${report.activeVaar.hindiName} (${report.activeVaar.englishName}), ruled by ${report.activeVaar.rulingPlanet}, with sunrise-to-sunrise timings and Panchang details.`
      );
    }
  }, [
    report.location.city,
    report.dateInfo.date,
    report.dateInfo.isTodayInLocation,
    report.dateInfo.civilDateFormatted,
    report.activeVaar.hindiName,
    report.activeVaar.englishName,
    report.activeVaar.rulingPlanet,
  ]);

  // Close city autocomplete dropdown on outside click
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (cityInputContainerRef.current && !cityInputContainerRef.current.contains(e.target as Node)) {
        setShowCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  // Debounced city autocomplete reusing GET /api/panchang/cities (broadens across states if needed)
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
    const immediateMatches = localInState.length > 0 || !q ? localInState : filterLocal(false);
    setCitySuggestions(immediateMatches);

    const timer = window.setTimeout(async () => {
      setIsSearchingCities(true);
      try {
        const qs = new URLSearchParams();
        if (q) qs.set('q', q);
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

  // Fetch authoritative Today Vaar from GET /api/vaar with AbortController + request-ID guard
  const fetchTodayVaar = useCallback(async (date: string, cityObj: CitySearchOption, force = false) => {
    const signature = buildFetchSignature(date, cityObj);
    if (!force && signature === lastFetchedSignatureRef.current) {
      return;
    }

    vaarAbortRef.current?.abort();
    const controller = new AbortController();
    vaarAbortRef.current = controller;

    const reqId = ++vaarReqIdRef.current;
    setIsLoadingVaar(true);
    setErrorMessage(null);

    // Immediate deterministic astronomical update (< 15ms) while GET /api/vaar reconciles
    try {
      const immediate = calculateTodayVaar({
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
      setBaseReport(immediate);
    } catch {
      // Allow server validation error to surface below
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

      const resp = await fetch(`/api/vaar?${qs.toString()}`, { signal: controller.signal });
      if (controller.signal.aborted || reqId !== vaarReqIdRef.current) return;

      if (!resp.ok) {
        const errPayload = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Unable to calculate Today Vaar for this date and location.');
      }

      const data = (await resp.json()) as { vaar?: TodayVaarReport };
      if (reqId === vaarReqIdRef.current && data.vaar) {
        lastFetchedSignatureRef.current = signature;
        const hydratedReport: TodayVaarReport = cityObj.isStateEstimate
          ? {
              ...data.vaar,
              location: {
                ...data.vaar.location,
                isStateEstimate: true,
                locationPrecisionNote: cityObj.locationPrecisionNote,
              },
            }
          : data.vaar;
        setBaseReport(hydratedReport);
      }
    } catch (err) {
      if (controller.signal.aborted || reqId !== vaarReqIdRef.current) return;
      try {
        const localFallback = calculateTodayVaar({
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
        if (reqId === vaarReqIdRef.current) {
          lastFetchedSignatureRef.current = signature;
          setBaseReport(localFallback);
        }
      } catch (localErr) {
        if (reqId === vaarReqIdRef.current) {
          setErrorMessage(
            localErr instanceof Error
              ? localErr.message
              : err instanceof Error
                ? err.message
                : 'Unable to calculate Today Vaar for the requested inputs.'
          );
        }
      }
    } finally {
      if (reqId === vaarReqIdRef.current) {
        setIsLoadingVaar(false);
      }
    }
  }, []);

  // Resolve initial URL params remotely if city wasn't in local curated list
  useEffect(() => {
    if (!initialRef.current.needsRemoteResolve) return;
    const rawCity = initialRef.current.rawCityParam;
    const rawState = initialRef.current.rawStateParam;
    if (!rawCity && !rawState) return;

    const controller = new AbortController();
    const reqId = ++vaarReqIdRef.current;
    setIsLoadingVaar(true);
    setErrorMessage(null);

    const qs = new URLSearchParams();
    qs.set('date', initialRef.current.initialDate);
    if (rawCity) qs.set('city', rawCity);
    if (rawState) qs.set('state', rawState);

    void fetch(`/api/vaar?${qs.toString()}`, { signal: controller.signal })
      .then(async (resp) => {
        if (controller.signal.aborted || reqId !== vaarReqIdRef.current) return;
        const payload = (await resp.json().catch(() => ({}))) as { vaar?: TodayVaarReport; error?: string };
        if (!resp.ok || !payload.vaar) {
          setErrorMessage(payload.error || 'Unable to resolve the requested city or state.');
          return;
        }
        const loc = payload.vaar.location;
        const nextCity: CitySearchOption = {
          name: loc.city,
          state: loc.state,
          country: loc.country,
          lat: loc.lat,
          lng: loc.lng,
          timezoneId: loc.timezoneId,
          isStateEstimate: loc.isStateEstimate,
          locationPrecisionNote: loc.locationPrecisionNote,
        };
        lastFetchedSignatureRef.current = buildFetchSignature(payload.vaar.dateInfo.date, nextCity);
        setSelectedCity(nextCity);
        setDraftCity(nextCity);
        setCityQuery([nextCity.name, nextCity.state, nextCity.country].filter(Boolean).join(', '));
        setDraftLat(nextCity.lat.toFixed(4));
        setDraftLng(nextCity.lng.toFixed(4));
        setBaseReport(payload.vaar);
      })
      .catch(() => {
        if (!controller.signal.aborted && reqId === vaarReqIdRef.current) {
          setErrorMessage('Unable to resolve the requested location.');
        }
      })
      .finally(() => {
        if (reqId === vaarReqIdRef.current) {
          setIsLoadingVaar(false);
        }
      });

    return () => controller.abort();
  }, []);

  // Fetch upcoming festivals from GET /api/panchang/festivals
  const fetchFestivals = useCallback(async (date: string, cityObj: CitySearchOption, days: number) => {
    festivalAbortRef.current?.abort();
    const controller = new AbortController();
    festivalAbortRef.current = controller;

    const reqId = ++festivalReqIdRef.current;
    setIsLoadingFestivals(true);

    const limit = days >= 120 ? 18 : 12;

    try {
      const qs = new URLSearchParams({
        fromDate: date,
        days: String(days),
        limit: String(limit),
        city: cityObj.name,
        state: cityObj.state,
        country: cityObj.country,
        lat: String(cityObj.lat),
        lng: String(cityObj.lng),
        tz: cityObj.timezoneId,
      });

      const resp = await fetch(`/api/panchang/festivals?${qs.toString()}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted || reqId !== festivalReqIdRef.current) return;
      if (!resp.ok) throw new Error('Unable to load festivals');

      const data = (await resp.json()) as UpcomingFestivalsResponse;
      if (reqId === festivalReqIdRef.current && Array.isArray(data.festivals)) {
        setFestivalsData(data);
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
    if (initialRef.current.needsRemoteResolve) {
      initialRef.current.needsRemoteResolve = false;
      return;
    }
    void fetchTodayVaar(selectedDate, selectedCity);
  }, [selectedDate, selectedCity, fetchTodayVaar]);

  // Stagger festivals fetch by 120ms so GET /api/vaar returns immediately on the Node event loop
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
    const targetUrl = qs ? `/astrology/services/today-vaar?${qs}` : '/astrology/services/today-vaar';
    if (window.location.pathname === '/astrology/services/today-vaar') {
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

    const matchedState = INDIAN_STATE_REPRESENTATIVES.find(
      (s) => normalizeStateName(s.state) === normalizeStateName(exactOption.state)
    );
    setSelectedState(matchedState ? matchedState.state : '');

    setSelectedCity(exactOption);
    setSelectedDate(nextDate);
    setDraftDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);
    setShowCityDropdown(false);
    setErrorMessage(null);
    syncUrlQuery(exactOption, nextDate, nextDate === cityToday);

    if (scrollToResult) {
      scrollToSection('vaar-calculator-section');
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
      locationPrecisionNote: `State-level estimate for ${rep.state} based on ${rep.representativeCity} (${rep.lat.toFixed(4)}°N, ${rep.lng.toFixed(4)}°E). Select your exact city for local sunrise precision.`,
    };

    const nextDate = isFollowingToday
      ? getLocalDateStringInZone(new Date(), estimateLoc.timezoneId)
      : selectedDate;
    const cityToday = getLocalDateStringInZone(new Date(), estimateLoc.timezoneId);

    setDraftCity(estimateLoc);
    setCityQuery(`${rep.representativeCity}, ${rep.state}, ${rep.country}`);
    setDraftLat(rep.lat.toFixed(4));
    setDraftLng(rep.lng.toFixed(4));
    setCoordsEditedManually(false);
    setSelectedCity(estimateLoc);
    setSelectedDate(nextDate);
    setDraftDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);
    syncUrlQuery(estimateLoc, nextDate, nextDate === cityToday);
  };

  const applyDateChange = (nextDate: string) => {
    if (!isValidIsoDate(nextDate)) {
      setErrorMessage('Please enter a valid calendar date (YYYY-MM-DD between 1800 and 2200).');
      return;
    }
    const cityToday = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
    setDraftDate(nextDate);
    setSelectedDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);
    setErrorMessage(null);
    syncUrlQuery(selectedCity, nextDate, nextDate === cityToday);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowCityDropdown(false);
    setErrorMessage(null);

    const targetDate = draftDate.trim();
    if (!isValidIsoDate(targetDate)) {
      setErrorMessage('Please select a valid date between 1800 and 2200.');
      return;
    }

    // 1. Custom coordinates edited manually
    if (coordsEditedManually) {
      const parsedLat = Number(draftLat.trim());
      const parsedLng = Number(draftLng.trim());
      if (
        !Number.isFinite(parsedLat) ||
        !Number.isFinite(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        setErrorMessage('Invalid coordinates. Latitude must be between -90 and 90, and Longitude between -180 and 180.');
        return;
      }
      const customName =
        cityQuery.trim().split(',')[0]?.trim() ||
        `Custom (${parsedLat.toFixed(2)}°, ${parsedLng.toFixed(2)}°)`;
      const customCity: CitySearchOption = {
        name: customName,
        state: selectedState || '',
        country: selectedCity.country || 'India',
        lat: parsedLat,
        lng: parsedLng,
        timezoneId: selectedCity.timezoneId || 'Asia/Kolkata',
      };
      const cityToday = getLocalDateStringInZone(new Date(), customCity.timezoneId);
      setSelectedCity(customCity);
      setSelectedDate(targetDate);
      setIsFollowingToday(targetDate === cityToday);
      syncUrlQuery(customCity, targetDate, targetDate === cityToday);
      void fetchTodayVaar(targetDate, customCity, true);
      return;
    }

    // 2. Exact draftCity matches input
    const qTrim = cityQuery.trim();
    if (
      draftCity &&
      (qTrim === '' ||
        normalizeLocationToken(qTrim.split(',')[0] || '') === normalizeLocationToken(draftCity.name))
    ) {
      const cityToday = getLocalDateStringInZone(new Date(), draftCity.timezoneId);
      setSelectedCity(draftCity);
      setSelectedDate(targetDate);
      setIsFollowingToday(targetDate === cityToday);
      syncUrlQuery(draftCity, targetDate, targetDate === cityToday);
      void fetchTodayVaar(targetDate, draftCity, true);
      return;
    }

    // 3. Validate typed city strictly via GET /api/vaar (never silently fall back to Delhi)
    if (!qTrim && !selectedState) {
      setErrorMessage('Please enter a city name, choose a state, or provide valid coordinates.');
      return;
    }

    vaarAbortRef.current?.abort();
    const controller = new AbortController();
    vaarAbortRef.current = controller;
    const reqId = ++vaarReqIdRef.current;
    setIsLoadingVaar(true);

    try {
      const qs = new URLSearchParams({ date: targetDate });
      const parts = qTrim.split(',').map((p) => p.trim()).filter(Boolean);
      const cityToken = parts[0] || '';
      const stateToken = parts[1] || selectedState || '';
      if (cityToken) qs.set('city', cityToken);
      if (stateToken) qs.set('state', stateToken);

      const resp = await fetch(`/api/vaar?${qs.toString()}`, { signal: controller.signal });
      if (controller.signal.aborted || reqId !== vaarReqIdRef.current) return;

      const payload = (await resp.json().catch(() => ({}))) as { vaar?: TodayVaarReport; error?: string };
      if (!resp.ok || !payload.vaar) {
        setErrorMessage(
          payload.error ||
            'Unknown or ambiguous location. Please select a city from suggestions or specify its state.'
        );
        return;
      }

      const loc = payload.vaar.location;
      const resolvedOpt: CitySearchOption = {
        name: loc.city,
        state: loc.state,
        country: loc.country,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
        isStateEstimate: loc.isStateEstimate,
        locationPrecisionNote: loc.locationPrecisionNote,
      };
      const cityToday = getLocalDateStringInZone(new Date(), resolvedOpt.timezoneId);
      lastFetchedSignatureRef.current = buildFetchSignature(targetDate, resolvedOpt);
      setDraftCity(resolvedOpt);
      setSelectedCity(resolvedOpt);
      setCityQuery([resolvedOpt.name, resolvedOpt.state, resolvedOpt.country].filter(Boolean).join(', '));
      setDraftLat(resolvedOpt.lat.toFixed(4));
      setDraftLng(resolvedOpt.lng.toFixed(4));
      setSelectedDate(targetDate);
      setDraftDate(targetDate);
      setIsFollowingToday(targetDate === cityToday);
      setBaseReport(payload.vaar);
      syncUrlQuery(resolvedOpt, targetDate, targetDate === cityToday);
    } catch {
      if (!controller.signal.aborted && reqId === vaarReqIdRef.current) {
        setErrorMessage('Unable to validate location right now. Please select a city from suggestions.');
      }
    } finally {
      if (reqId === vaarReqIdRef.current) {
        setIsLoadingVaar(false);
      }
    }
  };

  const handleNavigateServiceSlug = (slug: string) => {
    const item = getAstroSubPageBySlug(slug);
    if (item) {
      openAstroSubPage(item);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const statusTone =
    report.liveStatus.status === 'Currently Running'
      ? 'bg-[#EAF5E4] text-[#28541D] border-[#B4D6A5]'
      : report.liveStatus.status === 'Upcoming'
        ? 'bg-[#FFF3CC] text-[#7A440B] border-[#E4BA5A]'
        : report.liveStatus.status === 'Unavailable'
          ? 'bg-[#FCEBE6] text-[#8E2A12] border-[#E5B1A3]'
          : 'bg-[#F3ECE2] text-[#6B4A32] border-[#D8C5AF]';

  // 12-row Panchang Summary table strictly matching Section 6 specification
  const panchangTableRows = useMemo(
    () => [
      {
        element: 'Tithi',
        value: `${report.panchangSummary.tithi.fullName} (until ${report.panchangSummary.tithi.endTimeFormatted})`,
      },
      {
        element: 'Vaar',
        value: `${report.activeVaar.hindiName} (${report.activeVaar.englishName}) · Lord: ${report.activeVaar.rulingPlanet}`,
      },
      {
        element: 'Nakshatra',
        value: `${report.panchangSummary.nakshatra.name} (Pada ${report.panchangSummary.nakshatra.pada}, until ${report.panchangSummary.nakshatra.endTimeFormatted})`,
      },
      {
        element: 'Yoga',
        value: `${report.panchangSummary.yoga.name} (until ${report.panchangSummary.yoga.endTimeFormatted})`,
      },
      {
        element: 'Karana',
        value: `${report.panchangSummary.karana.name} (${report.panchangSummary.karana.karanaType}, until ${report.panchangSummary.karana.endTimeFormatted})`,
      },
      {
        element: 'Paksha',
        value: report.panchangSummary.tithi.paksha,
      },
      {
        element: 'Ritu',
        value: `${report.calendarDetails.ritu} (${report.calendarDetails.rituEnglish})`,
      },
      {
        element: 'Shaka Samvat',
        value: `${report.calendarDetails.shakaSamvat} ${report.calendarDetails.samvatsaraName}`,
      },
      {
        element: 'Vikram Samvat',
        value: `${report.calendarDetails.vikramSamvat} ${report.calendarDetails.samvatsaraName}`,
      },
      {
        element: 'Ayan',
        value: report.calendarDetails.ayan,
      },
      {
        element: 'Amanta',
        value: report.calendarDetails.amantaMaas,
      },
      {
        element: 'Purnimanta',
        value: report.calendarDetails.purnimantaMaas,
      },
    ],
    [report]
  );

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3B1E0D] pb-16">
      {/* 2. HERO SECTION */}
      <section
        id="vaar-hero-section"
        aria-labelledby="today-vaar-hero-heading"
        className="border-b border-[#E8D4A2] bg-gradient-to-b from-[#FFF9EA] via-[#FFF6DF] to-[#FBEBC2]/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-stretch">
            {/* Left Content Column */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-bold tracking-[0.16em] text-[#8C5A2B]">
                DAILY VEDIC ASTROLOGY • HINDU CALENDAR
              </p>

              <h1
                id="today-vaar-hero-heading"
                className="mt-2.5 text-3xl sm:text-4xl lg:text-[2.6rem] font-serif font-bold text-[#6B2B12] leading-[1.15] text-balance"
              >
                Today Vaar – Know the Significance of Today&apos;s Day
              </h1>

              <p className="mt-4 text-base sm:text-[17px] text-[#53301A] leading-relaxed max-w-2xl">
                Discover today&apos;s Vaar, its ruling planet, traditional significance and daily
                guidance according to the ancient Hindu Panchang calendar.
              </p>

              <p className="mt-2.5 text-sm text-[#7A5433] leading-relaxed max-w-2xl">
                Select your city and date to explore the sunrise-based Hindu weekday and its
                significance.
              </p>

              {/* Live Sunrise-Based Metadata Line (clean unboxed metadata with typographic separators) */}
              <div className="mt-5 pt-4 border-t border-[#E8D4A2]/80 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#6B2B12]">
                <span className="font-semibold">
                  {report.activeVaar.planetSymbol} {report.activeVaar.hindiName} ({report.activeVaar.englishName})
                </span>
                <span aria-hidden="true" className="text-[#B8893A]">·</span>
                <span>Ruling Planet: {report.activeVaar.rulingPlanet}</span>
                <span aria-hidden="true" className="text-[#B8893A]">·</span>
                <span className="tabular-nums">{report.location.city} ({report.location.utcOffsetFormatted})</span>
              </div>

              {/* Primary & Secondary Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('vaar-calculator-section')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F4B426] text-[#3F1A0B] font-bold text-sm shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check Today&apos;s Vaar
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('vaar-seven-guide-section')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#C9973E] bg-[#FFFDF7] hover:bg-[#FFF3CF] text-[#6B2B12] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore All 7 Vaars
                </button>
              </div>
            </div>

            {/* Right Visual Column */}
            <div className="lg:col-span-5 flex items-stretch">
              <div className="w-full rounded-2xl overflow-hidden border border-[#DEC07A] bg-[#FFFDF7] shadow-md flex flex-col">
                {!heroImageFailed ? (
                  <img
                    src="/images/today_vaar_hero_banner.jpg"
                    alt="Traditional Indian Vedic Panchang manuscript with golden Surya Sun emblem and the seven planetary symbols of the Hindu week"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="w-full h-56 sm:h-64 lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full min-h-[240px] lg:h-full bg-gradient-to-br from-[#FFF4D6] via-[#F7DFA4] to-[#E6B85C] flex flex-col items-center justify-center p-6 text-center">
                    <Sun className="w-12 h-12 text-[#6B2B12] mb-2" aria-hidden="true" />
                    <p className="font-serif font-bold text-lg text-[#6B2B12]">
                      Sapta Vaar · Vedic Solar Week
                    </p>
                    <p className="text-xs text-[#5C3A22] mt-1">
                      ☉ Ravivar · ☽ Somwar · ♂ Mangalwar · ☿ Budhwar · ♃ Guruwar · ♀ Shukrawar · ♄ Shanivaar
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT STACK */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-7 space-y-8">
        {/* 4. CITY & DATE SELECTOR */}
        <section
          id="vaar-calculator-section"
          aria-labelledby="vaar-calculator-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                LOCATION &amp; DATE CALCULATOR
              </p>
              <h2
                id="vaar-calculator-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
              >
                Check Sunrise-Based Hindu Vaar by City &amp; Date
              </h2>
            </div>

            {/* Quick Date Navigation Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="vaar-prev-day-btn"
                type="button"
                onClick={() => applyDateChange(shiftDateString(selectedDate, -1))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#DEC07A] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Previous Day
              </button>
              <button
                id="vaar-today-btn"
                type="button"
                onClick={() =>
                  applyDateChange(getLocalDateStringInZone(new Date(), selectedCity.timezoneId))
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFC43D] hover:bg-[#F4B426] text-xs font-bold text-[#3F1A0B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Today
              </button>
              <button
                id="vaar-next-day-btn"
                type="button"
                onClick={() => applyDateChange(shiftDateString(selectedDate, 1))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#DEC07A] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs font-semibold text-[#6B2B12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Next Day
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* State Selector */}
              <div className="md:col-span-3 min-w-0">
                <label
                  htmlFor="vaar-state-select"
                  className="block text-xs font-semibold tracking-[0.06em] text-[#7A5433] mb-1.5"
                >
                  State / Region (India)
                </label>
                <select
                  id="vaar-state-select"
                  value={selectedState}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#3B1E0D] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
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
                  htmlFor="vaar-city-input"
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
                    id="vaar-city-input"
                    type="text"
                    value={cityQuery}
                    autoComplete="off"
                    placeholder="Search city (e.g., Delhi, Mumbai, Guwahati)..."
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
                            <div className="text-sm font-semibold text-[#6B2B12] truncate">
                              {option.name}
                            </div>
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
                  htmlFor="vaar-date-input"
                  className="block text-xs font-semibold tracking-[0.06em] text-[#7A5433] mb-1.5"
                >
                  Calendar Date
                </label>
                <div className="relative">
                  <Calendar
                    className="w-4 h-4 text-[#8C5A2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="vaar-date-input"
                    type="date"
                    min="1800-01-01"
                    max="2200-12-31"
                    value={draftDate}
                    onChange={(e) => {
                      const v = e.target.value;
                      setDraftDate(v);
                      if (isValidIsoDate(v)) {
                        applyDateChange(v);
                      }
                    }}
                    className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] pl-10 pr-3 py-2.5 text-sm font-medium text-[#3B1E0D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <div className="md:col-span-2 flex items-end">
                <button
                  id="vaar-submit-btn"
                  type="submit"
                  disabled={isLoadingVaar}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B2B12] hover:bg-[#53200B] disabled:opacity-70 text-[#FFFDF7] font-bold text-sm px-4 py-2.5 shadow-sm transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isLoadingVaar ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      Calculating
                    </>
                  ) : (
                    'Get Vaar'
                  )}
                </button>
              </div>
            </div>

            {/* Precision Coordinates & Timezone Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#F4E6C5]">
              <div>
                <label
                  htmlFor="vaar-lat-input"
                  className="block text-[11px] font-semibold text-[#8C5A2B] mb-1"
                >
                  Latitude (°N / °S)
                </label>
                <input
                  id="vaar-lat-input"
                  type="text"
                  inputMode="decimal"
                  value={draftLat}
                  onChange={(e) => {
                    setDraftLat(e.target.value);
                    setCoordsEditedManually(true);
                    setErrorMessage(null);
                  }}
                  className="w-full rounded-lg border border-[#E8D4A2] bg-[#FFF9EB] px-3 py-1.5 text-xs font-mono tabular-nums text-[#3B1E0D] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                />
              </div>

              <div>
                <label
                  htmlFor="vaar-lng-input"
                  className="block text-[11px] font-semibold text-[#8C5A2B] mb-1"
                >
                  Longitude (°E / °W)
                </label>
                <input
                  id="vaar-lng-input"
                  type="text"
                  inputMode="decimal"
                  value={draftLng}
                  onChange={(e) => {
                    setDraftLng(e.target.value);
                    setCoordsEditedManually(true);
                    setErrorMessage(null);
                  }}
                  className="w-full rounded-lg border border-[#E8D4A2] bg-[#FFF9EB] px-3 py-1.5 text-xs font-mono tabular-nums text-[#3B1E0D] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                />
              </div>

              <div className="flex flex-col justify-end">
                <div className="text-[11px] font-semibold text-[#8C5A2B] mb-1">
                  Active Location Timezone
                </div>
                <div
                  data-vaar-timezone="true"
                  className="rounded-lg border border-[#EFE0BC] bg-[#FFF9EB] px-3 py-1.5 text-xs font-mono tabular-nums text-[#5C3A22] truncate"
                >
                  {report.location.timezoneId} ({report.location.utcOffsetFormatted})
                </div>
              </div>
            </div>

            {/* Validation / Unknown City Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                data-vaar-error="true"
                className="rounded-xl border border-[#DCA08E] bg-[#FDF1EC] px-4 py-3 text-sm text-[#85250E] flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* State-Level Representative Estimate Disclaimer */}
            {report.location.isStateEstimate && (
              <div
                data-vaar-state-estimate="true"
                className="rounded-xl border border-[#E4BE64] bg-[#FFF4D1] px-4 py-3 text-xs sm:text-sm text-[#6B3B0A] flex items-start gap-2.5"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5410]" aria-hidden="true" />
                <div>
                  <strong>State-Level Representative Estimate:</strong>{' '}
                  {report.location.locationPrecisionNote ||
                    `Calculated using the state representative city (${report.location.city}) for ${report.location.state}. Select your exact city for local sunrise precision.`}
                </div>
              </div>
            )}
          </form>
        </section>

        {/* 5. TODAY'S VAAR RESULT CARD */}
        <section
          id="vaar-result-section"
          aria-labelledby="vaar-result-heading"
          data-vaar-active-day={report.activeVaar.englishName}
          data-vaar-hindi-name={report.activeVaar.hindiName}
          className="rounded-2xl border border-[#DFBE72] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
        >
          {/* Top Metadata Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[#EFE0BC]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#6E4D3B]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B2B12]">
                <MapPin className="w-3.5 h-3.5 text-[#9C5C1D]" aria-hidden="true" />
                <span data-vaar-city-display="true">
                  {[report.location.city, report.location.state, report.location.country]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span data-vaar-date-display="true" className="tabular-nums">
                {report.dateInfo.civilDateFormatted}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs tabular-nums">
                {report.location.lat.toFixed(4)}°N, {report.location.lng.toFixed(4)}°E
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span
                data-vaar-status={report.liveStatus.status}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold whitespace-nowrap ${statusTone}`}
              >
                {report.liveStatus.status}
              </span>
              {isLoadingVaar && (
                <Loader2 className="w-4 h-4 text-[#8C5A2B] animate-spin" aria-label="Updating Vaar" />
              )}
            </div>
          </div>

          {/* Pre-Sunrise Separate Display Notice (when Civil Date != Currently Running Hindu Vaar) */}
          {report.differsFromSelectedCalendarDate && (
            <div
              data-vaar-presunrise-notice="true"
              className="mt-5 rounded-xl border border-[#DFB961] bg-[#FFF5D6] p-4 flex items-start gap-3"
            >
              <Sunrise className="w-5 h-5 text-[#8A4A0F] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm text-[#5C3210] leading-relaxed">
                <p className="font-bold text-[#6B2B12]">
                  Before Local Sunrise: Previous Vedic Vaar Remains in Force
                </p>
                <p className="mt-1">
                  Selected Calendar Date: <strong>{report.dateInfo.civilWeekday} ({report.selectedDateVaar.hindiName})</strong>
                  <span aria-hidden="true"> · </span>
                  Currently Running Hindu Vaar: <strong>{report.activeVaar.hindiName} ({report.activeVaar.englishName})</strong>.{' '}
                  {report.selectedDateVaar.hindiName} begins at local sunrise ({report.selectedDateSunriseFormatted}).
                </p>
              </div>
            </div>
          )}

          {/* Polar / No-Sunrise Unavailable Notice */}
          {!report.vaarTimingAvailable && (
            <div
              data-vaar-polar-notice="true"
              className="mt-5 rounded-xl border border-[#E0A99B] bg-[#FDF1EC] p-4 flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-[#8E2A12] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm text-[#732411] leading-relaxed">
                <p className="font-bold">Sunrise-to-Sunrise Vaar Timing Unavailable</p>
                <p className="mt-1">{report.unavailableReason}</p>
              </div>
            </div>
          )}

          {/* Primary Vaar Display */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 flex items-start gap-4 sm:gap-5">
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border flex items-center justify-center text-3xl sm:text-4xl font-serif shrink-0 shadow-xs ${report.activeVaar.accentTone}`}
                aria-hidden="true"
              >
                {report.activeVaar.planetSymbol}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-[0.12em] text-[#8C5A2B]">
                  {report.isBeforeSunrise
                    ? 'CURRENTLY RUNNING HINDU VAAR (PRE-SUNRISE)'
                    : report.dateInfo.isTodayInLocation
                      ? 'TODAY’S SUNRISE-BASED HINDU VAAR'
                      : `SUNRISE-BASED HINDU VAAR FOR ${report.dateInfo.date}`}
                </p>
                <h2
                  id="vaar-result-heading"
                  data-vaar-primary-heading="true"
                  className="mt-1 text-2xl sm:text-4xl font-serif font-bold text-[#6B2B12] leading-tight"
                >
                  {report.activeVaar.englishName} · {report.activeVaar.hindiName}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#4D2E18]">
                  <strong className="text-[#6B2B12]">Ruling Planet:</strong>{' '}
                  <span data-vaar-ruling-planet="true">
                    {report.activeVaar.rulingPlanet} ({report.activeVaar.rulingPlanetSanskrit})
                  </span>
                </p>
                <p className="mt-1.5 text-sm text-[#6E4D3B] leading-relaxed">
                  <strong className="text-[#6B2B12]">Traditional Theme:</strong>{' '}
                  {report.activeVaar.traditionalThemeShort}
                </p>
              </div>
            </div>

            {/* Right Sunrise-to-Next-Sunrise Interval & Live Countdown Box */}
            <div className="lg:col-span-5 rounded-xl border border-[#E8D4A2] bg-[#FFF8E6] p-4 sm:p-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8C5A2B] uppercase tracking-[0.06em]">
                    <Sunrise className="w-3.5 h-3.5" aria-hidden="true" />
                    Vaar Begins (Sunrise)
                  </div>
                  <div
                    data-vaar-sunrise-start="true"
                    className="mt-1 text-sm sm:text-base font-bold font-mono tabular-nums text-[#6B2B12]"
                  >
                    {report.activeInterval.startFormatted}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8C5A2B] uppercase tracking-[0.06em]">
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    Vaar Ends (Next Sunrise)
                  </div>
                  <div
                    data-vaar-sunrise-end="true"
                    className="mt-1 text-sm sm:text-base font-bold font-mono tabular-nums text-[#6B2B12]"
                  >
                    {report.activeInterval.endFormatted}
                  </div>
                </div>
              </div>

              {/* Live Next-Transition Countdown */}
              <div className="pt-3 border-t border-[#E8D4A2]">
                <div className="flex items-center justify-between gap-2 text-xs text-[#7A5433]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#9C5C1D]" aria-hidden="true" />
                    {report.liveStatus.countdownLabel
                      ? `${report.liveStatus.countdownLabel} (${report.nextVaar.hindiName})`
                      : `Next Vaar: ${report.nextVaar.hindiName} (${report.nextVaar.englishName})`}
                  </span>
                  {report.activeInterval.available && (
                    <span className="font-mono tabular-nums text-[11px]">
                      Span: {report.activeInterval.durationFormatted}
                    </span>
                  )}
                </div>

                {report.liveStatus.isCurrentlyRunning && report.liveStatus.remainingFormatted ? (
                  <div className="mt-2">
                    <div
                      data-vaar-live-countdown="true"
                      aria-live="polite"
                      className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#6B2B12]"
                    >
                      {report.liveStatus.remainingFormatted}
                    </div>
                    {report.liveStatus.progressPercent !== null && (
                      <div className="mt-2 h-1.5 w-full rounded-full bg-[#EFE0BC] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#D99B1E] transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(2, report.liveStatus.progressPercent))}%` }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[#5C3A22] leading-relaxed">
                    {report.liveStatus.note}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 8. TODAY'S VAAR DETAILS (DYNAMIC HIGHLIGHT FOR SELECTED DAY) */}
        <section
          id="vaar-today-details-section"
          aria-labelledby="vaar-today-details-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                DAILY TRADITIONAL GUIDANCE
              </p>
              <h2
                id="vaar-today-details-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
              >
                Today&apos;s Vaar Details: {report.activeVaar.hindiName} ({report.activeVaar.englishName})
              </h2>
            </div>
            <div className="text-xs sm:text-sm text-[#7A5433]">
              <strong className="text-[#6B2B12]">{report.activeVaar.planetSymbol} {report.activeVaar.rulingPlanet}</strong>
              <span aria-hidden="true"> · </span>
              <span>{report.activeVaar.deityAssociation}</span>
              <span aria-hidden="true"> · </span>
              <span>Color: {report.activeVaar.traditionalColor}</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3 text-sm text-[#4D301C] leading-relaxed">
              <p>
                <strong className="text-[#6B2B12]">Traditional Significance:</strong>{' '}
                {report.activeVaar.traditionalThemes}
              </p>
              <p>{report.activeVaar.planetarySignificance}</p>
              <p>{report.activeVaar.traditionalCharacteristics}</p>
              <p className="text-xs text-[#7A5433] pt-2 border-t border-[#EFE0BC]">
                {report.activeVaar.educationalExplanation}
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E4D5B0] bg-[#FFF7E3] p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#355A27] uppercase tracking-[0.06em] mb-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Traditional Activities (What to Do)
                </div>
                <ul className="space-y-2 text-sm text-[#432917] leading-relaxed list-disc pl-4">
                  {report.activeVaar.whatToDo.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#EBCFC3] bg-[#FDF3EE] p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#8A3217] uppercase tracking-[0.06em] mb-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Points of Caution (What Not to Do)
                </div>
                <ul className="space-y-2 text-sm text-[#432917] leading-relaxed list-disc pl-4">
                  {report.activeVaar.whatNotToDo.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <p className="mt-5 pt-3.5 border-t border-[#EFE0BC] text-xs text-[#7A5433] leading-relaxed">
            {VAAR_TRADITIONAL_DISCLAIMER}
          </p>
        </section>

        {/* 6. COMPLETE TODAY PANCHANG SUMMARY */}
        <section
          id="vaar-panchang-summary"
          aria-labelledby="vaar-panchang-summary-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                FIVE LIMBS &amp; HINDU CALENDAR
              </p>
              <h2
                id="vaar-panchang-summary-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
              >
                Complete Today Panchang Summary for {report.location.city}
              </h2>
            </div>

            <a
              href="/astrology/services/today-panchang"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateServiceSlug('today-panchang');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F4B426] text-[#3F1A0B] font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0"
            >
              View Complete Today&apos;s Panchang
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          {/* Astronomical Sun & Moon Timings */}
          <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF8E6] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8C5A2B]">
                <Sunrise className="w-4 h-4" aria-hidden="true" />
                Sunrise
              </div>
              <div
                data-vaar-sunrise-time="true"
                className="mt-1 text-base sm:text-lg font-bold font-mono tabular-nums text-[#6B2B12]"
              >
                {report.sunMoonTimings.sunriseFormatted}
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF8E6] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8C5A2B]">
                <Sunset className="w-4 h-4" aria-hidden="true" />
                Sunset
              </div>
              <div
                data-vaar-sunset-time="true"
                className="mt-1 text-base sm:text-lg font-bold font-mono tabular-nums text-[#6B2B12]"
              >
                {report.sunMoonTimings.sunsetFormatted}
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF8E6] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8C5A2B]">
                <Moon className="w-4 h-4" aria-hidden="true" />
                Moonrise
              </div>
              <div
                data-vaar-moonrise-time="true"
                className="mt-1 text-base sm:text-lg font-bold font-mono tabular-nums text-[#6B2B12]"
              >
                {report.sunMoonTimings.moonriseFormatted}
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF8E6] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8C5A2B]">
                <Compass className="w-4 h-4" aria-hidden="true" />
                Moonset
              </div>
              <div
                data-vaar-moonset-time="true"
                className="mt-1 text-base sm:text-lg font-bold font-mono tabular-nums text-[#6B2B12]"
              >
                {report.sunMoonTimings.moonsetFormatted}
              </div>
            </div>
          </div>

          {/* 12-Element Panchang Summary Table */}
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E8D4A2] text-xs font-bold text-[#8C5A2B] uppercase tracking-[0.06em]">
                  <th scope="col" className="py-2.5 pr-4 w-44">
                    Panchang Element
                  </th>
                  <th scope="col" className="py-2.5">
                    Calculated Information ({report.dateInfo.ayanamshaName})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4E6C5]">
                {panchangTableRows.map((row) => (
                  <tr key={row.element} className="hover:bg-[#FFF6DF]/45 transition-colors">
                    <th scope="row" className="py-2.5 pr-4 font-semibold text-[#6B2B12] whitespace-nowrap">
                      {row.element}
                    </th>
                    <td className="py-2.5 text-[#3B1E0D] tabular-nums">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 7 & 13. COMPLETE GUIDE TO ALL 7 VAARS + 10 FAQs */}
        <TodayVaarGuideSection activeWeekdayIndex={report.activeVaar.weekdayIndex} />

        {/* 9. RELATED PANCHANG PAGES */}
        <section
          id="vaar-related-panchang"
          aria-labelledby="vaar-related-panchang-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              RELATED VEDIC ALMANAC SERVICES
            </p>
            <h2
              id="vaar-related-panchang-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Explore Related Panchang Pages
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {RELATED_VAAR_PANCHANG_LINKS.map((item) => (
              <a
                key={item.slug}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavigateServiceSlug(item.slug);
                }}
                className="group rounded-xl border border-[#E8D4A2] bg-[#FFF8E6]/65 hover:bg-[#FFEDBE]/75 p-4 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif font-bold text-base text-[#6B2B12] group-hover:text-[#9A4B10]">
                      {item.label}
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-[#8C5A2B] shrink-0 group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-[#6E4D3B] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* 10. TODAY AND UPCOMING FESTIVALS */}
        <section
          id="vaar-festivals-section"
          aria-labelledby="vaar-festivals-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                AUTOMATIC LUNAR &amp; SOLAR OBSERVANCES
              </p>
              <h2
                id="vaar-festivals-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
              >
                Today &amp; Upcoming Hindu Festivals ({report.location.city})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#E8D4A2] bg-[#FFF6DF] p-0.5">
                {[30, 90, 120].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setFestivalWindowDays(days)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      festivalWindowDays === days
                        ? 'bg-[#6B2B12] text-[#FFFDF7]'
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
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#85420E] hover:underline whitespace-nowrap"
              >
                View All Upcoming Festivals
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {isLoadingFestivals && festivalsData.festivals.length === 0 ? (
            <div className="py-6 text-sm text-[#7A5433]">Calculating upcoming Hindu festivals...</div>
          ) : festivalsData.festivals.length === 0 ? (
            <div className="py-6 text-sm text-[#7A5433]">
              No major pan-Indian observances fall inside this window. Try expanding to Next 120d.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#E8D4A2] text-xs font-bold text-[#8C5A2B] uppercase tracking-[0.06em]">
                    <th scope="col" className="py-2.5 pr-4">Festival / Vrat</th>
                    <th scope="col" className="py-2.5 pr-4">Date &amp; Weekday</th>
                    <th scope="col" className="py-2.5 pr-4">Tithi &amp; Paksha</th>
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
        </section>

        {/* 11. PANCHANG & TODAY VAAR IN MAJOR CITIES */}
        <section
          id="vaar-major-cities-section"
          aria-labelledby="vaar-major-cities-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              CITY-WISE SUNRISE &amp; VAAR TIMINGS
            </p>
            <h2
              id="vaar-major-cities-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Panchang &amp; Today Vaar in Major Cities
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#7A5433]">
              Select any city below to recalculate local sunrise, next sunrise, Vaar countdown, and
              Panchang timings immediately.
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {MAJOR_VAAR_CITIES_GRID.map((city) => {
              const isActive =
                normalizeLocationToken(report.location.city) === normalizeLocationToken(city.name) &&
                normalizeStateName(report.location.state) === normalizeStateName(city.state);
              const href = `/astrology/services/today-vaar?city=${encodeURIComponent(city.name)}&state=${encodeURIComponent(city.state)}`;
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

        {/* 12. TODAY HOROSCOPE FOR ALL 12 ZODIAC SIGNS */}
        <section
          id="vaar-horoscopes-section"
          aria-labelledby="vaar-horoscopes-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              DAILY RASHIFAL &amp; ZODIAC GUIDANCE
            </p>
            <h2
              id="vaar-horoscopes-heading"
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
                className="rounded-xl border border-[#E8D4A2] bg-[#FFF8E6]/65 hover:bg-[#FFEDBE] px-3 py-2.5 transition-colors flex items-center gap-2 text-left"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#9C5C1D] shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-[#6B2B12] truncate">
                  {sign.name} Horoscope Today
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
