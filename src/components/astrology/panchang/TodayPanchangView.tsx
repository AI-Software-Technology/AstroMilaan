import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  AlertTriangle,
  ShieldCheck,
  Star,
  Globe,
  Info,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { KundliChartSvg } from '../KundliChartSvg';
import {
  DEFAULT_PANCHANG_CITY,
  MAJOR_PANCHANG_CITIES,
  PanchangCity,
} from '../../../data/panchangCities';
import {
  DISAMBIGUATED_RAHU_KAAL_CITIES,
  INDIAN_STATE_REPRESENTATIVES,
  findIndianStateRepresentative,
  normalizeLocationToken,
  normalizeStateName,
} from '../../../data/rahuKaalLocations';
import { ZODIAC_SIGNS as HOROSCOPE_ZODIAC_SIGNS } from '../../../data/horoscopeData';
import {
  PanchangReport,
  PanchangTimeWindow,
  calculateTodayPanchang,
  formatDurationMs,
  getLocalDateStringInZone,
  isValidIsoDate,
  shiftDateString,
} from '../../../utils/panchang/panchangEngine';
import {
  UpcomingFestivalsResponse,
  computeUpcomingFestivals,
} from '../../../utils/panchang/festivalEngine';
import { VedicClockSection } from './VedicClockSection';
import { PanchangEducationSection } from './PanchangEducationSection';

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
  const pushUnique = (opt: CitySearchOption) => {
    const key = `${normalizeLocationToken(opt.name)}|${normalizeStateName(opt.state)}|${normalizeLocationToken(opt.country)}`;
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(opt);
  };
  for (const c of MAJOR_PANCHANG_CITIES) {
    pushUnique({
      name: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    });
  }
  for (const c of DISAMBIGUATED_RAHU_KAAL_CITIES) {
    pushUnique({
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

function buildPanchangFetchSignature(date: string, cityObj: CitySearchOption): string {
  return [
    date,
    cityObj.name,
    cityObj.state,
    cityObj.country,
    cityObj.lat.toFixed(4),
    cityObj.lng.toFixed(4),
    cityObj.timezoneId,
    cityObj.isStateEstimate ? 'est' : 'exact',
  ].join('|');
}

export const TodayPanchangView: React.FC = () => {
  const { navigateHoroscope, setCurrentTab } = useApp();
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  // Active committed selection
  const [selectedCity, setSelectedCity] = useState<CitySearchOption>({
    name: DEFAULT_PANCHANG_CITY.name,
    state: DEFAULT_PANCHANG_CITY.state,
    country: DEFAULT_PANCHANG_CITY.country,
    lat: DEFAULT_PANCHANG_CITY.lat,
    lng: DEFAULT_PANCHANG_CITY.lng,
    timezoneId: DEFAULT_PANCHANG_CITY.timezoneId,
  });

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getLocalDateStringInZone(new Date(), DEFAULT_PANCHANG_CITY.timezoneId)
  );
  const [isFollowingToday, setIsFollowingToday] = useState<boolean>(true);
  const [selectedState, setSelectedState] = useState<string>('');

  // Draft form controls (synchronized immediately on city/state/date selection)
  const [draftDate, setDraftDate] = useState<string>(() =>
    getLocalDateStringInZone(new Date(), DEFAULT_PANCHANG_CITY.timezoneId)
  );
  const [draftCity, setDraftCity] = useState<CitySearchOption | null>({
    name: DEFAULT_PANCHANG_CITY.name,
    state: DEFAULT_PANCHANG_CITY.state,
    country: DEFAULT_PANCHANG_CITY.country,
    lat: DEFAULT_PANCHANG_CITY.lat,
    lng: DEFAULT_PANCHANG_CITY.lng,
    timezoneId: DEFAULT_PANCHANG_CITY.timezoneId,
  });
  const [cityQuery, setCityQuery] = useState<string>(
    `${DEFAULT_PANCHANG_CITY.name}, ${DEFAULT_PANCHANG_CITY.state}, ${DEFAULT_PANCHANG_CITY.country}`
  );
  const [citySuggestions, setCitySuggestions] = useState<CitySearchOption[]>(() => [...LOCAL_CITY_OPTIONS.slice(0, 24)]);
  const [showCityDropdown, setShowCityDropdown] = useState<boolean>(false);
  const [isSearchingCities, setIsSearchingCities] = useState<boolean>(false);

  // Instant initial client calculation so first paint is immediate with zero layout jump,
  // followed by live sync with the cached backend API (/api/panchang & /api/panchang/festivals).
  const [report, setReport] = useState<PanchangReport>(() =>
    calculateTodayPanchang({
      date: getLocalDateStringInZone(new Date(), DEFAULT_PANCHANG_CITY.timezoneId),
      city: DEFAULT_PANCHANG_CITY.name,
      state: DEFAULT_PANCHANG_CITY.state,
      country: DEFAULT_PANCHANG_CITY.country,
      lat: DEFAULT_PANCHANG_CITY.lat,
      lng: DEFAULT_PANCHANG_CITY.lng,
      timezoneId: DEFAULT_PANCHANG_CITY.timezoneId,
    })
  );

  const [festivalWindowDays, setFestivalWindowDays] = useState<number>(65);
  const [festivalsData, setFestivalsData] = useState<UpcomingFestivalsResponse>(() =>
    computeUpcomingFestivals({
      fromDate: getLocalDateStringInZone(new Date(), DEFAULT_PANCHANG_CITY.timezoneId),
      days: 65,
      limit: 12,
      city: DEFAULT_PANCHANG_CITY.name,
      lat: DEFAULT_PANCHANG_CITY.lat,
      lng: DEFAULT_PANCHANG_CITY.lng,
      timezoneId: DEFAULT_PANCHANG_CITY.timezoneId,
    })
  );

  const [isLoadingPanchang, setIsLoadingPanchang] = useState<boolean>(false);
  const [isLoadingFestivals, setIsLoadingFestivals] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());

  const cityInputContainerRef = useRef<HTMLDivElement>(null);
  const panchangReqIdRef = useRef<number>(0);
  const panchangAbortRef = useRef<AbortController | null>(null);
  const lastFetchedSignatureRef = useRef<string>('');
  const festivalReqIdRef = useRef<number>(0);
  const festivalAbortRef = useRef<AbortController | null>(null);

  // Abort any in-flight requests on unmount
  useEffect(() => {
    return () => {
      panchangAbortRef.current?.abort();
      festivalAbortRef.current?.abort();
    };
  }, []);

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

  // Debounced state-aware city search against GET /api/panchang/cities?q=...&state=...
  useEffect(() => {
    if (!showCityDropdown) return;
    const trimmed = cityQuery.trim();
    const formattedSelected = draftCity
      ? [draftCity.name, draftCity.state, draftCity.country].filter(Boolean).join(', ')
      : '';
    const queryTerm = trimmed === formattedSelected ? '' : trimmed;
    const stateNorm = selectedState ? normalizeStateName(selectedState) : '';

    const filterByStateIfNeeded = (list: readonly CitySearchOption[]): CitySearchOption[] => {
      if (!stateNorm) return [...list];
      return list.filter((c) => normalizeStateName(c.state) === stateNorm);
    };

    if (!queryTerm) {
      const stateFiltered = filterByStateIfNeeded(LOCAL_CITY_OPTIONS);
      setCitySuggestions(stateFiltered.length > 0 ? stateFiltered : [...LOCAL_CITY_OPTIONS.slice(0, 24)]);
      return;
    }

    const lowerQuery = queryTerm.toLowerCase();
    const localMatches = filterByStateIfNeeded(LOCAL_CITY_OPTIONS).filter(
      (c) =>
        c.name.toLowerCase().includes(lowerQuery) ||
        c.state.toLowerCase().includes(lowerQuery) ||
        `${c.name}, ${c.state}`.toLowerCase().includes(lowerQuery)
    );
    setCitySuggestions(localMatches);

    const qs = new URLSearchParams({ q: queryTerm });
    if (selectedState && !queryTerm.includes(',')) {
      qs.set('state', selectedState);
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingCities(true);
      try {
        const resp = await fetch(`/api/panchang/cities?${qs.toString()}`, {
          signal: controller.signal,
        });
        if (resp.ok) {
          const data = (await resp.json()) as { cities?: CitySearchOption[] };
          if (Array.isArray(data.cities)) {
            const combined: CitySearchOption[] = [...localMatches];
            const seen = new Set(
              combined.map((c) => `${normalizeLocationToken(c.name)}|${normalizeStateName(c.state)}|${c.lat.toFixed(2)}`)
            );
            for (const remote of data.cities) {
              if (stateNorm && remote.state && normalizeStateName(remote.state) !== stateNorm) {
                continue;
              }
              const key = `${normalizeLocationToken(remote.name)}|${normalizeStateName(remote.state)}|${remote.lat.toFixed(2)}`;
              if (!seen.has(key)) {
                seen.add(key);
                combined.push({
                  name: remote.name,
                  state: remote.state,
                  country: remote.country,
                  lat: remote.lat,
                  lng: remote.lng,
                  timezoneId: remote.timezoneId,
                });
              }
            }
            setCitySuggestions(combined.slice(0, 18));
          }
        }
      } catch {
        // Keep local curated & disambiguated matches silently
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingCities(false);
        }
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery, showCityDropdown, draftCity, selectedState]);

  // Fetch Panchang from backend API whenever selectedDate or selectedCity changes (with AbortController + reqId)
  const fetchPanchang = useCallback(async (date: string, cityObj: CitySearchOption, forceRefresh = false) => {
    const signature = buildPanchangFetchSignature(date, cityObj);
    if (!forceRefresh && lastFetchedSignatureRef.current === signature) {
      return;
    }

    panchangAbortRef.current?.abort();
    const controller = new AbortController();
    panchangAbortRef.current = controller;

    const reqId = ++panchangReqIdRef.current;
    setIsLoadingPanchang(true);
    setErrorMessage(null);
    try {
      const qs = new URLSearchParams({
        date,
        tz: cityObj.timezoneId,
      });
      if (cityObj.isStateEstimate && cityObj.state) {
        qs.set('state', cityObj.state);
      } else {
        qs.set('city', cityObj.name);
        if (cityObj.state) qs.set('state', cityObj.state);
        if (cityObj.country) qs.set('country', cityObj.country);
        qs.set('lat', String(cityObj.lat));
        qs.set('lng', String(cityObj.lng));
      }

      const resp = await fetch(`/api/panchang?${qs.toString()}`, { signal: controller.signal });
      if (controller.signal.aborted || reqId !== panchangReqIdRef.current) return;

      if (!resp.ok) {
        const errPayload = (await resp.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(errPayload.error || 'Unable to load Panchang for the selected location.');
        return;
      }
      const data = (await resp.json()) as { panchang?: PanchangReport };
      if (reqId === panchangReqIdRef.current && data.panchang) {
        lastFetchedSignatureRef.current = signature;
        setReport(data.panchang);
      }
    } catch (err) {
      if (controller.signal.aborted || reqId !== panchangReqIdRef.current) return;
      // Network failure fallback using exact selected city coordinates (never falls back to Delhi)
      try {
        const fallback = calculateTodayPanchang({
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
        if (reqId === panchangReqIdRef.current) {
          lastFetchedSignatureRef.current = signature;
          setReport(fallback);
        }
      } catch (localErr) {
        if (reqId === panchangReqIdRef.current) {
          setErrorMessage(
            localErr instanceof Error
              ? localErr.message
              : err instanceof Error
                ? err.message
                : 'Unable to calculate Panchang for the selected date and location.'
          );
        }
      }
    } finally {
      if (reqId === panchangReqIdRef.current) {
        setIsLoadingPanchang(false);
      }
    }
  }, []);

  // Fetch upcoming festivals from backend API (with AbortController + reqId)
  const fetchFestivals = useCallback(
    async (date: string, cityObj: CitySearchOption, days: number) => {
      festivalAbortRef.current?.abort();
      const controller = new AbortController();
      festivalAbortRef.current = controller;

      const reqId = ++festivalReqIdRef.current;
      setIsLoadingFestivals(true);
      const limit = days >= 120 ? 60 : days >= 65 ? 30 : 18;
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
        const resp = await fetch(`/api/panchang/festivals?${qs.toString()}`, { signal: controller.signal });
        if (controller.signal.aborted || reqId !== festivalReqIdRef.current) return;
        if (resp.ok) {
          const data = (await resp.json()) as UpcomingFestivalsResponse;
          if (reqId === festivalReqIdRef.current && data && Array.isArray(data.festivals)) {
            setFestivalsData(data);
            return;
          }
        }
        throw new Error('Fallback to local festival calculation');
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
    },
    []
  );

  useEffect(() => {
    void fetchPanchang(selectedDate, selectedCity);
  }, [selectedDate, selectedCity, fetchPanchang]);

  useEffect(() => {
    void fetchFestivals(selectedDate, selectedCity, festivalWindowDays);
  }, [selectedDate, selectedCity, festivalWindowDays, fetchFestivals]);

  // Live remaining-duration ticker for Today's date (re-fetches automatically if any Panchang or sunrise boundary passes)
  useEffect(() => {
    if (!report.dateInfo.isTodayInLocation) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setLiveNowMs(now);

      if (isFollowingToday) {
        const currentCityDate = getLocalDateStringInZone(new Date(now), selectedCity.timezoneId);
        if (currentCityDate !== selectedDate) {
          setSelectedDate(currentCityDate);
          setDraftDate(currentCityDate);
          return;
        }
      }

      const boundaryTimes = [
        Date.parse(report.panchangElements.tithi.endUtc),
        Date.parse(report.panchangElements.nakshatra.endUtc),
        Date.parse(report.panchangElements.nakshatra.padaEndUtc),
        Date.parse(report.panchangElements.yoga.endUtc),
        Date.parse(report.panchangElements.karana.endUtc),
        Date.parse(report.signs.moonSignEndUtc),
        Date.parse(report.signs.sunSignEndUtc),
      ].filter((ms) => Number.isFinite(ms));

      const nextBoundary = boundaryTimes.length > 0 ? Math.min(...boundaryTimes) : Number.POSITIVE_INFINITY;
      const sunrisePassed =
        report.sunMoonTimings.sunriseUtc !== null &&
        Date.parse(report.dateInfo.referenceUtc) < Date.parse(report.sunMoonTimings.sunriseUtc) &&
        now >= Date.parse(report.sunMoonTimings.sunriseUtc) + 1500;

      if (sunrisePassed || (Number.isFinite(nextBoundary) && now >= nextBoundary + 1500)) {
        void fetchPanchang(selectedDate, selectedCity, true);
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [report, selectedDate, selectedCity, isFollowingToday, fetchPanchang]);

  /**
   * Immediately commits a selected city from the autocomplete dropdown and triggers
   * a fresh location-specific Panchang calculation (never leaving stale Delhi timings on screen).
   */
  const handleSelectCitySuggestion = (city: CitySearchOption) => {
    const exactOption: CitySearchOption = {
      name: city.name,
      state: city.state,
      country: city.country,
      lat: city.lat,
      lng: city.lng,
      timezoneId: city.timezoneId,
      isStateEstimate: false,
    };
    const nextDate = isFollowingToday
      ? getLocalDateStringInZone(new Date(), exactOption.timezoneId)
      : isValidIsoDate(draftDate.trim())
        ? draftDate.trim()
        : selectedDate;
    const cityToday = getLocalDateStringInZone(new Date(), exactOption.timezoneId);

    setDraftCity(exactOption);
    setCityQuery([exactOption.name, exactOption.state, exactOption.country].filter(Boolean).join(', '));
    // Keep explicit State filter only if it matches the selected city; never auto-lock from "All States / Global"
    if (selectedState && normalizeStateName(selectedState) !== normalizeStateName(exactOption.state)) {
      setSelectedState('');
    }
    setSelectedCity(exactOption);
    setSelectedDate(nextDate);
    setDraftDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);
    setShowCityDropdown(false);
    setErrorMessage(null);
  };

  /**
   * Selecting a state IMMEDIATELY clears prior city coordinates, switches to that state's
   * explicitly disclosed representative location, and filters city autocomplete suggestions.
   */
  const handleStateChange = (nextStateValue: string) => {
    setSelectedState(nextStateValue);
    setErrorMessage(null);
    setShowCityDropdown(false);

    if (!nextStateValue) {
      return;
    }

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
      locationPrecisionNote: `State-level estimate for ${rep.state} based on ${rep.representativeCity} (${rep.lat.toFixed(4)}°N, ${rep.lng.toFixed(4)}°E). Select your exact city for minute-accurate timings.`,
    };
    const nextDate = isFollowingToday
      ? getLocalDateStringInZone(new Date(), estimateLoc.timezoneId)
      : isValidIsoDate(draftDate.trim())
        ? draftDate.trim()
        : selectedDate;
    const cityToday = getLocalDateStringInZone(new Date(), estimateLoc.timezoneId);

    setDraftCity(estimateLoc);
    setCityQuery(`${estimateLoc.name}, ${estimateLoc.state}, ${estimateLoc.country}`);
    setSelectedCity(estimateLoc);
    setSelectedDate(nextDate);
    setDraftDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);
  };

  /**
   * Immediately recalculates Panchang whenever the user selects a valid calendar date.
   */
  const handleDateInputChange = (nextVal: string) => {
    setDraftDate(nextVal);
    setErrorMessage(null);
    const trimmed = nextVal.trim();
    if (isValidIsoDate(trimmed)) {
      const cityToday = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
      setSelectedDate(trimmed);
      setIsFollowingToday(trimmed === cityToday);
    }
  };

  const handleApplyPanchang = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowCityDropdown(false);
    setErrorMessage(null);

    const trimmedDate = draftDate.trim();
    if (!isValidIsoDate(trimmedDate)) {
      setErrorMessage('Please enter a valid calendar date between 1800 and 2200.');
      return;
    }

    const trimmedQuery = cityQuery.trim();
    if (!trimmedQuery) {
      if (selectedState) {
        handleStateChange(selectedState);
        return;
      }
      setErrorMessage('Please enter or select a city to calculate Today Panchang.');
      return;
    }

    // If user selected a city from suggestions and didn't alter the text, commit directly
    if (draftCity) {
      const formattedDraft = [draftCity.name, draftCity.state, draftCity.country].filter(Boolean).join(', ');
      if (
        trimmedQuery.toLowerCase() === formattedDraft.toLowerCase() ||
        trimmedQuery.toLowerCase() === draftCity.name.toLowerCase()
      ) {
        const cityToday = getLocalDateStringInZone(new Date(), draftCity.timezoneId);
        lastFetchedSignatureRef.current = ''; // Force fresh server validation on explicit submit
        setIsFollowingToday(trimmedDate === cityToday);
        setSelectedCity({ ...draftCity });
        setSelectedDate(trimmedDate);
        return;
      }
    }

    // Validate typed city strictly via GET /api/panchang with AbortController + reqId race guard
    panchangAbortRef.current?.abort();
    const controller = new AbortController();
    panchangAbortRef.current = controller;
    const reqId = ++panchangReqIdRef.current;

    setIsLoadingPanchang(true);
    try {
      const qs = new URLSearchParams({
        date: trimmedDate,
        city: trimmedQuery,
      });
      if (selectedState && !trimmedQuery.includes(',')) {
        qs.set('state', selectedState);
      }

      const resp = await fetch(`/api/panchang?${qs.toString()}`, { signal: controller.signal });
      if (controller.signal.aborted || reqId !== panchangReqIdRef.current) return;

      if (!resp.ok) {
        const payload = (await resp.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(
          payload.error ||
            `Could not locate "${trimmedQuery}". Please select a valid city from the suggestions dropdown.`
        );
        return;
      }

      const data = (await resp.json()) as { panchang?: PanchangReport };
      if (reqId === panchangReqIdRef.current && data.panchang) {
        const resolvedLoc: CitySearchOption = {
          name: data.panchang.location.city,
          state: data.panchang.location.state,
          country: data.panchang.location.country,
          lat: data.panchang.location.lat,
          lng: data.panchang.location.lng,
          timezoneId: data.panchang.location.timezoneId,
          isStateEstimate: data.panchang.location.isStateEstimate,
          locationPrecisionNote: data.panchang.location.locationPrecisionNote,
        };
        const cityToday = getLocalDateStringInZone(new Date(), resolvedLoc.timezoneId);
        const matchedIndianState = resolvedLoc.isStateEstimate
          ? INDIAN_STATE_REPRESENTATIVES.find(
              (s) => normalizeStateName(s.state) === normalizeStateName(resolvedLoc.state)
            )
          : undefined;
        lastFetchedSignatureRef.current = buildPanchangFetchSignature(trimmedDate, resolvedLoc);
        setDraftCity(resolvedLoc);
        setCityQuery([resolvedLoc.name, resolvedLoc.state, resolvedLoc.country].filter(Boolean).join(', '));
        if (matchedIndianState) {
          setSelectedState(matchedIndianState.state);
        } else if (selectedState && normalizeStateName(selectedState) !== normalizeStateName(resolvedLoc.state)) {
          setSelectedState('');
        }
        setSelectedCity(resolvedLoc);
        setSelectedDate(trimmedDate);
        setIsFollowingToday(trimmedDate === cityToday);
        setReport(data.panchang);
      }
    } catch {
      if (controller.signal.aborted || reqId !== panchangReqIdRef.current) return;
      setErrorMessage(
        `Unable to verify "${trimmedQuery}". Please choose a city from the autocomplete suggestions.`
      );
    } finally {
      if (reqId === panchangReqIdRef.current) {
        setIsLoadingPanchang(false);
      }
    }
  };

  const handleShiftDay = (delta: number) => {
    const nextDate = shiftDateString(selectedDate, delta);
    if (!isValidIsoDate(nextDate)) return;
    const cityToday = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
    setDraftDate(nextDate);
    setSelectedDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);
  };

  const handleJumpToday = () => {
    const todayInCity = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
    setDraftDate(todayInCity);
    setSelectedDate(todayInCity);
    setIsFollowingToday(true);
  };

  const handleSelectMajorCity = (city: PanchangCity) => {
    const option: CitySearchOption = {
      name: city.name,
      state: city.state,
      country: city.country,
      lat: city.lat,
      lng: city.lng,
      timezoneId: city.timezoneId,
      isStateEstimate: false,
    };
    const nextDate = isFollowingToday
      ? getLocalDateStringInZone(new Date(), option.timezoneId)
      : selectedDate;
    const cityToday = getLocalDateStringInZone(new Date(), option.timezoneId);

    setDraftCity(option);
    setSelectedCity(option);
    setCityQuery([city.name, city.state, city.country].filter(Boolean).join(', '));
    if (selectedState && normalizeStateName(selectedState) !== normalizeStateName(option.state)) {
      setSelectedState('');
    }
    setShowCityDropdown(false);
    setErrorMessage(null);
    setDraftDate(nextDate);
    setSelectedDate(nextDate);
    setIsFollowingToday(nextDate === cityToday);

    const controlsEl = document.getElementById('panchang-controls-section');
    if (controlsEl) {
      controlsEl.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const computeLiveRemaining = useCallback(
    (endUtc: string, fallbackFormatted: string) => {
      if (!report.dateInfo.isTodayInLocation) return fallbackFormatted;
      const rem = Math.max(0, Date.parse(endUtc) - liveNowMs);
      return formatDurationMs(rem);
    },
    [report.dateInfo.isTodayInLocation, liveNowMs]
  );

  const inauspiciousList: PanchangTimeWindow[] = useMemo(
    () => [
      report.inauspiciousTimings.kantakaMrityu,
      report.inauspiciousTimings.rahuKaal,
      report.inauspiciousTimings.kaalvelaArdhayaam,
      report.inauspiciousTimings.yamaghanta,
      report.inauspiciousTimings.yamaganda,
      report.inauspiciousTimings.gulikaKaal,
    ],
    [report.inauspiciousTimings]
  );

  const locationDisplay = [report.location.city, report.location.state, report.location.country]
    .filter(Boolean)
    .join(', ');

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3B1E0D] pb-16">
      {/* Editorial Split Hero (inspired by Tarot Card Reading hero hierarchy) */}
      <section aria-labelledby="panchang-hero-heading" className="bg-[#FFF6DF] pt-8 pb-10 sm:pt-10 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#7A543E]">
              <li className="flex items-center gap-1.5">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentTab('astro_home');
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
                  Today Panchang
                </span>
              </li>
            </ol>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Text, Note Card, CTAs */}
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8B5A19]">
                DAILY VEDIC ASTROLOGY • PANCHANGAM
              </p>

              <h1
                id="panchang-hero-heading"
                className="text-4xl sm:text-5xl font-serif font-bold text-[#6B2B12] leading-[1.1] [text-wrap:balance]"
              >
                Discover Today&apos;s Panchang
              </h1>

              <p className="text-base text-[#5C4030] leading-relaxed max-w-xl">
                Align your day with the wisdom of Vedic astrology. Explore Tithi, Nakshatra, Yoga,
                Karana and auspicious timings calculated for your location.
              </p>

              <div className="rounded-xl bg-[#FFFDF7] border border-[#E9C97E] px-4 py-3 text-xs sm:text-sm text-[#6E4D3B] leading-relaxed max-w-xl">
                <strong className="text-[#6B2B12]">Vedic Daily Guidance:</strong> Discover the
                traditional significance of each Panchang element and plan your day with greater
                awareness.
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#panchang-results-section"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('panchang-results-section');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
                >
                  Explore Today&apos;s Panchang
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="#panchang-muhurat-section"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('panchang-muhurat-section');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFEDBE] border border-[#D9B15F] text-[#6B2B12] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
                >
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  View Auspicious Timings
                </a>
              </div>
            </div>

            {/* Right Column: Original Vedic Almanac Hero Illustration */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-[#E5C170] bg-[#FFFDF7] shadow-sm">
                {!heroImgFailed ? (
                  <img
                    src="/images/panchang_hero_banner.jpg"
                    alt="Traditional Indian Vedic Panchangam manuscript beside a golden celestial zodiac mandala with sun, moon, and planetary motifs on antique parchment"
                    className="w-full aspect-[16/10] object-cover block"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                  />
                ) : (
                  <div className="w-full aspect-[16/10] bg-gradient-to-br from-[#FFFDF7] via-[#FFF6DF] to-[#F6E2B3] flex flex-col items-center justify-center p-8 text-center">
                    <Sun className="w-12 h-12 text-[#B47A1E] mb-3" aria-hidden="true" />
                    <p className="font-serif text-xl font-bold text-[#6B2B12]">
                      Vedic Panchangam Almanac
                    </p>
                    <p className="text-xs text-[#7A5433] mt-1">
                      Tithi · Vaar · Nakshatra · Yoga · Karana
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Existing Location & Date Controls Bar */}
      <section
        id="panchang-controls-section"
        aria-labelledby="panchang-controls-heading"
        className="border-y border-[#E8D4A2] bg-gradient-to-b from-[#FFFDF7] to-[#FFF6DF] py-7 sm:py-8 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8C5A2B]">
                Automatic Drik Ganita Almanac · {report.dateInfo.ayanamshaName}
              </p>
              <h2
                id="panchang-controls-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 tracking-tight"
              >
                Today Panchang (Panchangam)
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#5C3A1E]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B2B12]">
                  <MapPin className="w-4 h-4 text-[#B47A1E] shrink-0" />
                  {locationDisplay}
                </span>
                <span className="text-[#C7A66B]" aria-hidden="true">|</span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="w-4 h-4 text-[#B47A1E] shrink-0" />
                  {report.dateInfo.civilDateFormatted}
                </span>
                <span className="text-[#C7A66B]" aria-hidden="true">|</span>
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#7A5433] tabular-nums">
                  <Globe className="w-3.5 h-3.5 text-[#B47A1E] shrink-0" />
                  {report.location.timezoneId} ({report.location.utcOffsetFormatted})
                </span>
              </div>
            </div>

            {/* Day Navigation Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleShiftDay(-1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Day Panchang
              </button>
              {!report.dateInfo.isTodayInLocation && (
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={() => handleShiftDay(1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer"
              >
                Next Day Panchang
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive State, City & Date Control Bar */}
          <form
            onSubmit={handleApplyPanchang}
            className="mt-6 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end"
          >
            <div className="md:col-span-3 min-w-0">
              <label
                htmlFor="panchang-state-select"
                className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#7A5433] mb-1.5"
              >
                State (Optional Filter)
              </label>
              <select
                id="panchang-state-select"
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

            <div className="md:col-span-4 relative min-w-0" ref={cityInputContainerRef}>
              <label
                htmlFor="panchang-city-input"
                className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#7A5433] mb-1.5"
              >
                City / Location
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C5A2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="panchang-city-input"
                  type="text"
                  value={cityQuery}
                  autoComplete="off"
                  placeholder="Search city (e.g., Delhi, Mumbai, Varanasi, London)..."
                  onFocus={() => setShowCityDropdown(true)}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
                    setDraftCity(null);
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
                      No matching cities found. Try another city name.
                    </div>
                  ) : (
                    citySuggestions.map((option) => (
                      <button
                        key={`${option.name}-${option.state}-${option.lat}-${option.lng}`}
                        type="button"
                        role="option"
                        aria-selected={Boolean(
                          draftCity &&
                            draftCity.name === option.name &&
                            draftCity.state === option.state &&
                            draftCity.lat === option.lat
                        )}
                        onClick={() => handleSelectCitySuggestion(option)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#FFF6DF] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#6B2B12] truncate">{option.name}</div>
                          <div className="text-xs text-[#7A5433] truncate">
                            {[option.state, option.country].filter(Boolean).join(', ')}
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-[#8C5A2B] tabular-nums shrink-0">
                          {option.timezoneId}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="md:col-span-3 min-w-0">
              <label
                htmlFor="panchang-date-input"
                className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#7A5433] mb-1.5"
              >
                Select Date
              </label>
              <div className="relative">
                <input
                  id="panchang-date-input"
                  type="date"
                  min="1800-01-01"
                  max="2200-12-31"
                  value={draftDate}
                  onChange={(e) => handleDateInputChange(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#3B1E0D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                />
              </div>
            </div>

            <div className="md:col-span-2 min-w-0">
              <button
                type="submit"
                disabled={isLoadingPanchang}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC43D] hover:bg-[#F4B41A] text-[#4A1D0B] font-bold text-sm px-4 py-2.5 border border-[#E5A71E] shadow-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {isLoadingPanchang ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Get Panchang
                  </>
                )}
              </button>
            </div>
          </form>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-[#D48A6A] bg-[#FFF0E8] px-4 py-3 text-sm text-[#7A2410] flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {report.location.isStateEstimate && report.location.locationPrecisionNote && (
            <div
              role="status"
              data-state-estimate="true"
              className="mt-3 rounded-xl border border-[#D9B15F] bg-[#FFF9EA] px-4 py-3 text-xs sm:text-sm text-[#5C3A1E] flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 text-[#B47A1E] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{report.location.locationPrecisionNote}</span>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Stack */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* 1. FIVE MAIN PANCHANG ELEMENTS */}
        <section
          id="panchang-results-section"
          aria-labelledby="five-elements-heading"
          aria-busy={isLoadingPanchang}
          data-location-city={report.location.city}
          data-location-coords={`${report.location.lat.toFixed(4)},${report.location.lng.toFixed(4)}`}
          className="scroll-mt-24"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
                Panchanga · Five Sacred Limbs · {report.location.city}
              </p>
              <h2 id="five-elements-heading" className="text-2xl font-serif font-bold text-[#6B2B12] mt-0.5">
                Core Panchang Elements
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A5433] tabular-nums">
              {isLoadingPanchang && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#8A4700]">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Recalculating for {selectedCity.name}...
                </span>
              )}
              <p>
                Evaluated at <span className="font-semibold text-[#6B2B12]">{report.dateInfo.referenceLocalTimeFormatted}</span> ({report.dateInfo.referenceLabel})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Tithi */}
            <article className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5A2B]">
                  <span>1. Tithi</span>
                  <span>{report.panchangElements.tithi.paksha}</span>
                </div>
                <h3 className="text-xl font-serif font-bold text-[#6B2B12] mt-1.5">
                  {report.panchangElements.tithi.name}
                </h3>
                <dl className="mt-3 space-y-1.5 text-xs text-[#5C3A1E] border-t border-[#F0E2BE] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Starts</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.tithi.startTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Ends</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.tithi.endTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Remaining</dt>
                    <dd className="font-semibold text-[#6B2B12] tabular-nums text-right">
                      {computeLiveRemaining(
                        report.panchangElements.tithi.endUtc,
                        report.panchangElements.tithi.remainingFormatted
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#F0E2BE] text-xs text-[#7A5433]">
                Next: <span className="font-semibold text-[#6B2B12]">{report.panchangElements.tithi.nextName}</span>
                <span className="block text-[11px] text-[#8C5A2B]">{report.panchangElements.tithi.nextPaksha}</span>
              </div>
            </article>

            {/* Vaar */}
            <article className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5A2B]">
                  <span>2. Vaar</span>
                  <span>Lord: {report.panchangElements.vaar.lord}</span>
                </div>
                <h3 className="text-xl font-serif font-bold text-[#6B2B12] mt-1.5">
                  {report.panchangElements.vaar.hinduVaar}
                </h3>
                <dl className="mt-3 space-y-1.5 text-xs text-[#5C3A1E] border-t border-[#F0E2BE] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Civil Day</dt>
                    <dd className="font-semibold text-[#3B1E0D] text-right">
                      {report.panchangElements.vaar.civilWeekday}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Civil Date</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.dateInfo.date}
                    </dd>
                  </div>
                </dl>
              </div>
              <p className="mt-3 pt-2.5 border-t border-[#F0E2BE] text-[11px] text-[#7A5433] leading-relaxed">
                {report.panchangElements.vaar.conventionNote}
              </p>
            </article>

            {/* Nakshatra */}
            <article className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5A2B]">
                  <span>3. Nakshatra</span>
                  <span className="tabular-nums">Pada {report.panchangElements.nakshatra.pada}</span>
                </div>
                <h3 className="text-xl font-serif font-bold text-[#6B2B12] mt-1.5">
                  {report.panchangElements.nakshatra.name}
                </h3>
                <dl className="mt-3 space-y-1.5 text-xs text-[#5C3A1E] border-t border-[#F0E2BE] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Starts</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.nakshatra.startTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Ends</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.nakshatra.endTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Remaining</dt>
                    <dd className="font-semibold text-[#6B2B12] tabular-nums text-right">
                      {computeLiveRemaining(
                        report.panchangElements.nakshatra.endUtc,
                        report.panchangElements.nakshatra.remainingFormatted
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#F0E2BE] text-xs text-[#7A5433]">
                Next: <span className="font-semibold text-[#6B2B12]">{report.panchangElements.nakshatra.nextName}</span>
                <span className="block text-[11px] text-[#8C5A2B]">
                  Lord: {report.panchangElements.nakshatra.lord}
                </span>
              </div>
            </article>

            {/* Yoga */}
            <article className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5A2B]">
                  <span>4. Yoga</span>
                  <span className="tabular-nums">#{report.panchangElements.yoga.index}/27</span>
                </div>
                <h3 className="text-xl font-serif font-bold text-[#6B2B12] mt-1.5">
                  {report.panchangElements.yoga.name}
                </h3>
                <dl className="mt-3 space-y-1.5 text-xs text-[#5C3A1E] border-t border-[#F0E2BE] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Starts</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.yoga.startTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Ends</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.yoga.endTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Remaining</dt>
                    <dd className="font-semibold text-[#6B2B12] tabular-nums text-right">
                      {computeLiveRemaining(
                        report.panchangElements.yoga.endUtc,
                        report.panchangElements.yoga.remainingFormatted
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#F0E2BE] text-xs text-[#7A5433]">
                Next: <span className="font-semibold text-[#6B2B12]">{report.panchangElements.yoga.nextName}</span>
              </div>
            </article>

            {/* Karana */}
            <article className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5A2B]">
                  <span>5. Karana</span>
                  <span>{report.panchangElements.karana.karanaType}</span>
                </div>
                <h3 className="text-xl font-serif font-bold text-[#6B2B12] mt-1.5">
                  {report.panchangElements.karana.name}
                </h3>
                <dl className="mt-3 space-y-1.5 text-xs text-[#5C3A1E] border-t border-[#F0E2BE] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Starts</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.karana.startTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Ends</dt>
                    <dd className="font-semibold text-[#3B1E0D] tabular-nums text-right">
                      {report.panchangElements.karana.endTimeFormatted}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8C5A2B]">Remaining</dt>
                    <dd className="font-semibold text-[#6B2B12] tabular-nums text-right">
                      {computeLiveRemaining(
                        report.panchangElements.karana.endUtc,
                        report.panchangElements.karana.remainingFormatted
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#F0E2BE] text-xs text-[#7A5433]">
                Next: <span className="font-semibold text-[#6B2B12]">{report.panchangElements.karana.nextName}</span>
              </div>
            </article>
          </div>
        </section>

        {/* 2. MONTH, SAMVAT & RITU  +  SUNRISE & MOON TIMINGS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Month, Samvat & Ritu */}
          <section
            aria-labelledby="samvat-ritu-heading"
            className="lg:col-span-7 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
          >
            <div className="pb-3.5 border-b border-[#EFE0BC]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
                Hindu Lunisolar Calendar
              </p>
              <h2 id="samvat-ritu-heading" className="text-xl font-serif font-bold text-[#6B2B12] mt-0.5">
                Month, Samvat &amp; Ritu
              </h2>
            </div>

            <dl className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-3">
                <dt className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">Ritu</dt>
                <dd className="text-sm sm:text-base font-bold text-[#6B2B12] mt-1">
                  {report.calendarDetails.ritu} ({report.calendarDetails.rituEnglish})
                </dd>
              </div>
              <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-3">
                <dt className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">Shaka Samvat</dt>
                <dd className="text-sm sm:text-base font-bold text-[#6B2B12] tabular-nums mt-1">
                  {report.calendarDetails.shakaSamvat}
                </dd>
              </div>
              <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-3">
                <dt className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">Vikram Samvat</dt>
                <dd className="text-sm sm:text-base font-bold text-[#6B2B12] tabular-nums mt-1">
                  {report.calendarDetails.vikramSamvat}
                </dd>
              </div>
              <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-3">
                <dt className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">Samvat Name</dt>
                <dd className="text-sm sm:text-base font-bold text-[#6B2B12] mt-1">
                  {report.calendarDetails.samvatsaraName}
                </dd>
              </div>
              <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-3">
                <dt className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">Ayan</dt>
                <dd className="text-sm sm:text-base font-bold text-[#6B2B12] mt-1">
                  {report.calendarDetails.ayan}
                </dd>
              </div>
              <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-3">
                <dt className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">Amanta Maas</dt>
                <dd className="text-sm sm:text-base font-bold text-[#6B2B12] mt-1">
                  {report.calendarDetails.amantaMaas}
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-3 rounded-xl border border-[#E8D4A2] bg-[#FFF6DF] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <dt className="text-xs uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">
                  Purnimanta Maas (North Indian)
                </dt>
                <dd className="text-base font-bold text-[#6B2B12]">
                  {report.calendarDetails.purnimantaMaas}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-[#7A5433] leading-relaxed">
              {report.calendarDetails.calendarConventionNote}
            </p>
          </section>

          {/* Sunrise & Moon Timings */}
          <section
            aria-labelledby="sun-moon-timings-heading"
            className="lg:col-span-5 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="pb-3.5 border-b border-[#EFE0BC]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
                  Local Horizon Events
                </p>
                <h2 id="sun-moon-timings-heading" className="text-xl font-serif font-bold text-[#6B2B12] mt-0.5">
                  Sunrise &amp; Moon Timings
                </h2>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8C5A2B]">
                    <Sunrise className="w-4 h-4 text-[#B47A1E]" />
                    Sunrise
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[#6B2B12] tabular-nums mt-1.5">
                    {report.sunMoonTimings.sunriseFormatted}
                  </div>
                </div>

                <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8C5A2B]">
                    <Sunset className="w-4 h-4 text-[#B47A1E]" />
                    Sunset
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[#6B2B12] tabular-nums mt-1.5">
                    {report.sunMoonTimings.sunsetFormatted}
                  </div>
                </div>

                <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8C5A2B]">
                    <Moon className="w-4 h-4 text-[#B47A1E]" />
                    Moonrise
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[#6B2B12] tabular-nums mt-1.5">
                    {report.sunMoonTimings.moonriseFormatted}
                  </div>
                </div>

                <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8C5A2B]">
                    <Moon className="w-4 h-4 text-[#8C5A2B]" />
                    Moonset
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[#6B2B12] tabular-nums mt-1.5">
                    {report.sunMoonTimings.moonsetFormatted}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 text-xs text-[#7A5433]">
              <p className="tabular-nums">
                Coordinates: {Math.abs(report.location.lat).toFixed(4)}° {report.location.lat >= 0 ? 'N' : 'S'},{' '}
                {Math.abs(report.location.lng).toFixed(4)}° {report.location.lng >= 0 ? 'E' : 'W'} · {report.location.timezoneId}
              </p>
              {report.sunMoonTimings.sunUnavailableReason && (
                <p className="text-[#8B3112] font-medium">{report.sunMoonTimings.sunUnavailableReason}</p>
              )}
              {report.sunMoonTimings.moonUnavailableNote && (
                <p>{report.sunMoonTimings.moonUnavailableNote}</p>
              )}
            </div>
          </section>
        </div>

        {/* 3. VEDIC CLOCK */}
        <VedicClockSection
          initialClock={report.vedicClock}
          timezoneId={report.location.timezoneId}
          dateStr={report.dateInfo.date}
          isTodayInLocation={report.dateInfo.isTodayInLocation}
        />

        {/* 4. AUSPICIOUS & INAUSPICIOUS TIMINGS */}
        <div
          id="panchang-muhurat-section"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 scroll-mt-24"
        >
          {/* Auspicious Timings (Shubh Muhurat) */}
          <section
            aria-labelledby="shubh-muhurat-heading"
            className="lg:col-span-5 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
          >
            <div className="pb-3.5 border-b border-[#EFE0BC]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3E6B2C]">
                Shubh Muhurat
              </p>
              <h2 id="shubh-muhurat-heading" className="text-xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#3E6B2C] shrink-0" />
                Auspicious Timings
              </h2>
            </div>

            <div className="mt-4 space-y-3.5">
              {[report.auspiciousTimings.brahmaMuhurat, report.auspiciousTimings.abhijitMuhurat].map((win) => (
                <div
                  key={win.key}
                  className="rounded-xl border border-[#DDE5C9] bg-[#F7FAEE] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-[#2F4F1F]">{win.name}</h3>
                    {win.available && win.durationMinutes !== null && (
                      <span className="text-xs font-semibold text-[#3E6B2C] tabular-nums shrink-0">
                        {win.durationMinutes} min
                      </span>
                    )}
                  </div>
                  <div className="text-base sm:text-lg font-bold text-[#253D19] tabular-nums mt-1">
                    {win.available
                      ? `${win.startTimeFormatted} – ${win.endTimeFormatted}`
                      : 'Unavailable'}
                  </div>
                  {win.statusNote && (
                    <p className="text-xs text-[#6B3E1E] mt-1.5 leading-relaxed">{win.statusNote}</p>
                  )}
                  <p className="text-xs text-[#4D6340] mt-1.5 leading-relaxed">{win.basisNote}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Inauspicious Timings (Ashubha Muhurat) */}
          <section
            aria-labelledby="ashubha-muhurat-heading"
            className="lg:col-span-7 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
          >
            <div className="pb-3.5 border-b border-[#EFE0BC]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9A3A1E]">
                Ashubha Muhurat · Dynamically Calculated
              </p>
              <h2 id="ashubha-muhurat-heading" className="text-xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#9A3A1E] shrink-0" />
                Inauspicious Timings
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {inauspiciousList.map((win) => (
                <div
                  key={win.key}
                  className="rounded-xl border border-[#EDD3C2] bg-[#FDF5F0] p-3.5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#7A2A14]">{win.name}</h3>
                      {win.available && win.durationMinutes !== null && (
                        <span className="text-[11px] font-semibold text-[#9A3A1E] tabular-nums shrink-0">
                          {win.durationMinutes}m
                        </span>
                      )}
                    </div>
                    <div className="text-base font-bold text-[#5C1F0E] tabular-nums mt-1">
                      {win.available
                        ? `${win.startTimeFormatted} – ${win.endTimeFormatted}`
                        : 'Unavailable'}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#804835] mt-2 leading-relaxed">
                    {win.statusNote || win.basisNote}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* 5. MOON SIGN & SUN SIGN  +  CHANDRABALAM & TARABALAM */}
        <section
          aria-labelledby="chandra-tara-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm space-y-6"
        >
          <div className="pb-3.5 border-b border-[#EFE0BC] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
                Sidereal Rashi &amp; Daily Transit Strength
              </p>
              <h2 id="chandra-tara-heading" className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5">
                Moon Sign, Sun Sign, Chandrabalam &amp; Tarabalam
              </h2>
            </div>
            <p className="text-xs text-[#7A5433] tabular-nums">
              Ayanamsha: {report.dateInfo.ayanamshaValue}
            </p>
          </div>

          {/* Moon Sign & Sun Sign Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E8D4A2] bg-[#FFF6DF] p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#FFFDF7] border border-[#E8D4A2] flex items-center justify-center shrink-0">
                <Moon className="w-5 h-5 text-[#6B2B12]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5A2B]">
                  Sidereal Moon Sign (Chandra Rashi)
                </div>
                <div className="text-lg sm:text-xl font-serif font-bold text-[#6B2B12] mt-0.5">
                  {report.signs.moonSign} ({report.signs.moonSignSanskrit})
                </div>
                <p className="text-xs text-[#5C3A1E] mt-1 tabular-nums">
                  Transit until <span className="font-semibold text-[#6B2B12]">{report.signs.moonSignTransitionFormatted}</span>, then enters <span className="font-semibold text-[#6B2B12]">{report.signs.nextMoonSign}</span>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E8D4A2] bg-[#FFF6DF] p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#FFFDF7] border border-[#E8D4A2] flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5 text-[#B47A1E]" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5A2B]">
                  Sidereal Sun Sign (Surya Rashi)
                </div>
                <div className="text-lg sm:text-xl font-serif font-bold text-[#6B2B12] mt-0.5">
                  {report.signs.sunSign} ({report.signs.sunSignSanskrit})
                </div>
                <p className="text-xs text-[#5C3A1E] mt-1 tabular-nums">
                  Transit until <span className="font-semibold text-[#6B2B12]">{report.signs.sunSignTransitionFormatted}</span>, then enters <span className="font-semibold text-[#6B2B12]">{report.signs.nextSunSign}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Chandrabalam & Tarabalam */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-[#EFE0BC]">
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-serif font-bold text-[#6B2B12]">
                  Chandrabalam (Favourable Moon Signs)
                </h3>
                <span className="text-[11px] text-[#8C5A2B] tabular-nums">
                  Until {report.chandrabalam.validUntilFormatted}
                </span>
              </div>
              <p className="text-xs text-[#7A5433] mt-1 leading-relaxed">
                {report.chandrabalam.basisExplanation}
              </p>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {report.chandrabalam.favourableSigns.map((sign) => (
                  <div
                    key={sign.signIndex}
                    className="rounded-lg border border-[#E8D4A2] bg-[#FFF6DF]/70 px-3 py-2"
                  >
                    <div className="text-sm font-bold text-[#6B2B12]">{sign.name}</div>
                    <div className="text-[11px] text-[#8C5A2B]">
                      {sign.sanskritName} · {sign.houseFromMoon}th
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-serif font-bold text-[#6B2B12]">
                  Tarabalam (Favourable Birth Nakshatras)
                </h3>
                <span className="text-[11px] text-[#8C5A2B] tabular-nums">
                  Until {report.tarabalam.validUntilFormatted}
                </span>
              </div>
              <p className="text-xs text-[#7A5433] mt-1 leading-relaxed">
                {report.tarabalam.basisExplanation}
              </p>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {report.tarabalam.favourableNakshatras.map((nak) => (
                  <div
                    key={nak.nakshatraIndex}
                    className="rounded-lg border border-[#EFE0BC] bg-[#FFFDF7] px-2.5 py-2 flex items-center justify-between gap-1.5"
                  >
                    <span className="text-xs font-semibold text-[#6B2B12] truncate">{nak.name}</span>
                    <span className="text-[10px] font-semibold text-[#8C5A2B] shrink-0">
                      {nak.taraName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. PLANETARY POSITIONS TABLE & NORTH INDIAN LAGNA CHART */}
        <section
          aria-labelledby="planetary-positions-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
                Sidereal Graha Sthiti &amp; Panchang Lagna Chart
              </p>
              <h2 id="planetary-positions-heading" className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#B47A1E] shrink-0" />
                Planetary Positions &amp; North Indian Lagna Chart
              </h2>
            </div>
            <p className="text-xs text-[#7A5433] tabular-nums">
              {report.dateInfo.date} · {report.dateInfo.referenceLocalTimeFormatted} · {report.location.city}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Planetary Table */}
            <div className="xl:col-span-7 overflow-x-auto rounded-xl border border-[#E8D4A2]">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="bg-[#FFF6DF] border-b border-[#E8D4A2] text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7A5433]">
                    <th className="py-3 px-3.5">Planet</th>
                    <th className="py-3 px-3.5">Rashi</th>
                    <th className="py-3 px-3.5">Longitude</th>
                    <th className="py-3 px-3.5">Nakshatra</th>
                    <th className="py-3 px-3.5 text-center">Pada</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E2BE] text-sm">
                  {report.planetaryPositions.map((row) => (
                    <tr
                      key={row.planet}
                      className={row.planet === 'Ascendant' ? 'bg-[#FFF9EA] font-semibold' : 'hover:bg-[#FFFBF2]'}
                    >
                      <td className="py-2.5 px-3.5 font-semibold text-[#6B2B12]">
                        {row.planet}
                        {row.isRetrograde && (
                          <span className="ml-1.5 text-[11px] font-semibold text-[#9A3A1E]" title="Retrograde">
                            (R)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#3B1E0D]">
                        {row.rashi} <span className="text-xs text-[#8C5A2B]">({row.hindiRashi})</span>
                      </td>
                      <td className="py-2.5 px-3.5 tabular-nums font-medium text-[#3B1E0D]">
                        {row.longitudeInSign}
                        <span className="block text-[11px] text-[#8C5A2B]">Full: {row.longitude}</span>
                      </td>
                      <td className="py-2.5 px-3.5 text-[#3B1E0D]">{row.nakshatra}</td>
                      <td className="py-2.5 px-3.5 text-center tabular-nums font-semibold text-[#6B2B12]">
                        {row.pada}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* North Indian Lagna Chart */}
            <div className="xl:col-span-5 rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/45 p-4 flex flex-col items-center">
              <div className="w-full text-center mb-2">
                <h3 className="text-base font-serif font-bold text-[#6B2B12]">
                  North Indian Lagna Chart (Panchang Reference)
                </h3>
                <p className="text-xs text-[#7A5433] mt-0.5 tabular-nums">
                  {report.dateInfo.civilDateFormatted} · {report.dateInfo.referenceLocalTimeFormatted} ({report.dateInfo.referenceLabel})
                </p>
              </div>
              <div className="w-full max-w-[360px]">
                <KundliChartSvg
                  chart={{
                    ...report.lagnaChart,
                    centerLabel: `${report.location.city} · ${report.dateInfo.date}`,
                  }}
                  style="north"
                />
              </div>
              <p className="text-[11px] text-[#7A5433] text-center mt-2 leading-relaxed">
                This chart shows planetary placements for the selected Panchang date, location, and reference time — not a personal birth Kundli.
              </p>
              {report.lagnaNote && (
                <p className="text-[11px] text-[#8B3112] text-center mt-1.5 leading-relaxed font-medium">
                  {report.lagnaNote}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 7. UPCOMING FESTIVALS & VRATS */}
        <section
          aria-labelledby="upcoming-festivals-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
                Automatically Calculated from Lunar Tithis &amp; Solar Sankrantis
              </p>
              <h2 id="upcoming-festivals-heading" className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2">
                <Star className="w-5 h-5 text-[#B47A1E] shrink-0" />
                Upcoming Hindu Festivals &amp; Vrats
              </h2>
              <p className="text-xs text-[#7A5433] mt-1">{festivalsData.regionalConvention}</p>
            </div>

            <div className="inline-flex rounded-xl border border-[#D9B15F] bg-[#FFF6DF] p-1 self-start md:self-auto">
              {[30, 65, 120].map((windowVal) => (
                <button
                  key={windowVal}
                  type="button"
                  onClick={() => setFestivalWindowDays(windowVal)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    festivalWindowDays === windowVal
                      ? 'bg-[#FFC43D] text-[#4A1D0B]'
                      : 'text-[#6B2B12] hover:bg-[#FFEDBE]/60'
                  }`}
                >
                  Next {windowVal} Days
                </button>
              ))}
            </div>
          </div>

          {isLoadingFestivals ? (
            <div className="py-8 text-center text-sm text-[#7A5433]">Calculating upcoming festivals...</div>
          ) : festivalsData.festivals.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#7A5433]">
              No observances found in the selected window.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-[#E8D4A2]">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-[#FFF6DF] border-b border-[#E8D4A2] text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7A5433]">
                    <th className="py-3 px-3.5">Festival / Vrat</th>
                    <th className="py-3 px-3.5">Date &amp; Weekday</th>
                    <th className="py-3 px-3.5">Paksha &amp; Tithi</th>
                    <th className="py-3 px-3.5">Category</th>
                    <th className="py-3 px-3.5 text-right">Countdown</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E2BE] text-sm">
                  {festivalsData.festivals.map((fest) => (
                    <tr key={fest.id} className="hover:bg-[#FFFBF2]">
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-[#6B2B12]">{fest.name}</div>
                        <div className="text-[11px] text-[#7A5433] mt-0.5">{fest.conventionNote}</div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <div className="font-semibold text-[#3B1E0D] tabular-nums">{fest.dateFormatted}</div>
                        <div className="text-xs text-[#8C5A2B]">{fest.weekday}</div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <div className="font-medium text-[#3B1E0D]">{fest.tithi}</div>
                        <div className="text-xs text-[#8C5A2B]">
                          {fest.paksha} · {fest.lunarMonthPurnimanta}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="text-xs font-semibold text-[#6B2B12]">{fest.category}</span>
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap tabular-nums font-bold text-[#6B2B12]">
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

        {/* 8. EDUCATIONAL CONTENT */}
        <PanchangEducationSection />

        {/* 9. PANCHANG IN MAJOR CITIES (24 INDIAN CITIES) */}
        <section
          aria-labelledby="major-cities-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
              Location-Specific Sunrise &amp; Muhurat Recalculation
            </p>
            <h2 id="major-cities-heading" className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5">
              Panchang in Major Cities
            </h2>
            <p className="text-xs sm:text-sm text-[#7A5433] mt-1">
              Select any Indian city below to recalculate sunrise, sunset, moon timings, Vedic clock, Rahu Kaal, and Lagna chart for its exact coordinates.
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {MAJOR_PANCHANG_CITIES.map((city) => {
              const isActive =
                report.location.city.toLowerCase() === city.name.toLowerCase() &&
                Math.abs(report.location.lat - city.lat) < 0.05;
              return (
                <button
                  key={city.slug}
                  type="button"
                  onClick={() => handleSelectMajorCity(city)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#D99B16] bg-[#FFC43D] text-[#4A1D0B] font-bold shadow-xs'
                      : 'border-[#E8D4A2] bg-[#FFF6DF]/60 hover:bg-[#FFEDBE] text-[#6B2B12] font-semibold'
                  }`}
                >
                  <div className="text-sm truncate">{city.name}</div>
                  <div className={`text-[11px] truncate ${isActive ? 'text-[#5C2B0C]' : 'text-[#8C5A2B]'}`}>
                    {city.state}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 10. ZODIAC HOROSCOPE LINKS (12 SIGNS -> EXISTING WORKING ROUTES) */}
        <section
          aria-labelledby="zodiac-horoscopes-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
              Daily Rashifal &amp; Sign Guidance
            </p>
            <h2 id="zodiac-horoscopes-heading" className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5">
              Today&apos;s Zodiac Horoscopes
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
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#6B2B12] group-hover:underline">{sign.name}</span>
                  <span className="text-base text-[#B47A1E]" aria-hidden="true">
                    {sign.glyph}
                  </span>
                </div>
                <div className="text-[11px] text-[#8C5A2B] mt-1">{sign.sanskritName} · Daily</div>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
