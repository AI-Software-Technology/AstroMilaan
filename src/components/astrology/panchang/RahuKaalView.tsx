import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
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
  Star,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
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
import { PANCHANG_NAV_ITEMS } from '../../../data/astrologyNavData';
import { ZODIAC_SIGNS as HOROSCOPE_ZODIAC_SIGNS } from '../../../data/horoscopeData';
import {
  PanchangTimeWindow,
  getLocalDateStringInZone,
  isValidIsoDate,
  shiftDateString,
} from '../../../utils/panchang/panchangEngine';
import {
  RahuKaalLiveStatus,
  RahuKaalReport,
  calculateRahuKaal,
  evaluateLiveRahuKaalState,
} from '../../../utils/panchang/rahuKaalEngine';
import {
  UpcomingFestivalsResponse,
  computeUpcomingFestivals,
} from '../../../utils/panchang/festivalEngine';
import { RahuKaalEducationSection } from './RahuKaalEducationSection';
import { RahuKaalCompareDrawer } from './RahuKaalCompareDrawer';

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

function buildFetchSignature(date: string, cityObj: CitySearchOption): string {
  return `${date}|${cityObj.lat.toFixed(4)}|${cityObj.lng.toFixed(4)}|${cityObj.timezoneId}|${cityObj.name}|${cityObj.state}|${cityObj.isStateEstimate ? 'est' : 'city'}`;
}

const RELATED_PANCHANG_SLUGS = [
  'today-panchang',
  'tomorrow-panchang',
  'tithi',
  'vaar',
  'choghadiya',
  'hora',
  'karana',
] as const;

interface AshubhaMeta {
  key: keyof RahuKaalReport['ashubhaMuhurat'];
  divisionTag: string;
  summary: string;
  highlight?: boolean;
}

const ASHUBHA_MUHURAT_META: readonly AshubhaMeta[] = [
  {
    key: 'rahuKaal',
    divisionTag: '1/8 Daytime Slot',
    summary: 'Primary daily inauspicious interval associated with Rahu; traditionally avoided for major new beginnings.',
    highlight: true,
  },
  {
    key: 'yamaganda',
    divisionTag: '1/8 Daytime Slot',
    summary: 'Traditional daytime interval associated with Yama; often avoided when launching commercial or auspicious ventures.',
  },
  {
    key: 'gulikaKaal',
    divisionTag: '1/8 Daytime Slot',
    summary: 'Daytime segment ruled by Saturn’s son Gulika (Mandi); traditionally treated with caution in Muhurat selection.',
  },
  {
    key: 'kantakaMrityu',
    divisionTag: '1/15 Muhurta',
    summary: 'Classical daytime Ashubha Muhurta (1/15th of daytime) avoided in traditional ceremonial scheduling.',
  },
  {
    key: 'kaalvelaArdhayaam',
    divisionTag: '1/15 Muhurta',
    summary: 'Traditional daytime Muhurta (1/15th of daytime) considered unfavourable for initiating sacred rites.',
  },
  {
    key: 'yamaghanta',
    divisionTag: '1/15 Muhurta',
    summary: 'Classical 15-part daytime Muhurta interval distinct from 8-part Yamaganda; avoided for formal inaugurations.',
  },
  {
    key: 'kulikaKaal',
    divisionTag: '1/16 Kalamsha',
    summary: 'Muhurta Chintamani 16-part daytime Kalamsha window, distinct from both 8-part Gulika Kaal and 15-part Yamaghanta.',
  },
] as const;

function getLiveStatusStyles(status: RahuKaalLiveStatus): {
  badge: string;
  panel: string;
} {
  switch (status) {
    case 'Currently Running':
      return {
        badge: 'bg-rose-50 text-rose-900 border border-rose-300',
        panel: 'border-rose-300 bg-rose-50/70',
      };
    case 'Upcoming':
      return {
        badge: 'bg-amber-50 text-amber-900 border border-amber-300',
        panel: 'border-[#D9B15F] bg-[#FFF6DF]',
      };
    case 'Completed':
      return {
        badge: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
        panel: 'border-[#E8D4A2] bg-[#FFFDF7]',
      };
    case 'Unavailable':
      return {
        badge: 'bg-stone-100 text-stone-800 border border-stone-300',
        panel: 'border-[#E8D4A2] bg-[#FFFDF7]',
      };
  }
}

function formatDurationMinutes(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return 'Unavailable';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export const RahuKaalView: React.FC = () => {
  const { navigateHoroscope, openAstroSubPage, setCurrentTab } = useApp();
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  // Committed location & date (defaults to Delhi, India + Today in Delhi timezone)
  const [selectedCity, setSelectedCity] = useState<CitySearchOption>({
    name: DEFAULT_PANCHANG_CITY.name,
    state: DEFAULT_PANCHANG_CITY.state,
    country: DEFAULT_PANCHANG_CITY.country,
    lat: DEFAULT_PANCHANG_CITY.lat,
    lng: DEFAULT_PANCHANG_CITY.lng,
    timezoneId: DEFAULT_PANCHANG_CITY.timezoneId,
  });
  const [selectedState, setSelectedState] = useState<string>('');

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getLocalDateStringInZone(new Date(), DEFAULT_PANCHANG_CITY.timezoneId)
  );
  const [isFollowingToday, setIsFollowingToday] = useState<boolean>(true);

  // Draft calculator inputs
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

  // Immediate first-paint calculation synced with backend GET /api/rahu-kaal
  const [baseReport, setBaseReport] = useState<RahuKaalReport>(() =>
    calculateRahuKaal({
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

  const [isLoadingRahuKaal, setIsLoadingRahuKaal] = useState<boolean>(false);
  const [isLoadingFestivals, setIsLoadingFestivals] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());
  const [isCompareDrawerOpen, setIsCompareDrawerOpen] = useState<boolean>(false);

  const cityInputContainerRef = useRef<HTMLDivElement>(null);
  const rahuKaalReqIdRef = useRef<number>(0);
  const rahuKaalAbortRef = useRef<AbortController | null>(null);
  const lastFetchedSignatureRef = useRef<string>('');
  const festivalReqIdRef = useRef<number>(0);
  const festivalAbortRef = useRef<AbortController | null>(null);

  // 1-second live timer for automatic status switching, countdown ticking, and local midnight rollover
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Abort any in-flight requests on unmount
  useEffect(() => {
    return () => {
      rahuKaalAbortRef.current?.abort();
      festivalAbortRef.current?.abort();
    };
  }, []);

  // Automatic new calendar day detection in the selected city's timezone (never browser timezone)
  useEffect(() => {
    if (!isFollowingToday) return;
    const currentLocalDate = getLocalDateStringInZone(new Date(liveNowMs), selectedCity.timezoneId);
    if (currentLocalDate !== selectedDate) {
      setSelectedDate(currentLocalDate);
      setDraftDate(currentLocalDate);
    }
  }, [liveNowMs, isFollowingToday, selectedCity.timezoneId, selectedDate]);

  // Live-evaluated Rahu Kaal report updated automatically every second without page reload
  const report = useMemo(() => evaluateLiveRahuKaalState(baseReport, liveNowMs), [baseReport, liveNowMs]);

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

  // Debounced city autocomplete reusing GET /api/panchang/cities?q=... + local disambiguated catalog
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

    const searchQuery = selectedState && !queryTerm.includes(',') ? `${queryTerm}, ${selectedState}` : queryTerm;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingCities(true);
      try {
        const resp = await fetch(`/api/panchang/cities?q=${encodeURIComponent(searchQuery)}`, {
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
                combined.push(remote);
              }
            }
            setCitySuggestions(combined);
          }
        }
      } catch {
        // Keep local matches quietly (including intentional aborts)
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

  const fetchRahuKaal = useCallback(async (date: string, cityObj: CitySearchOption) => {
    const signature = buildFetchSignature(date, cityObj);
    if (lastFetchedSignatureRef.current === signature) {
      return;
    }

    // Cancel any older in-flight request so stale responses can never overwrite the latest selection
    rahuKaalAbortRef.current?.abort();
    const controller = new AbortController();
    rahuKaalAbortRef.current = controller;

    const reqId = ++rahuKaalReqIdRef.current;
    setIsLoadingRahuKaal(true);
    setErrorMessage(null);

    try {
      const qs = new URLSearchParams({ date });
      if (cityObj.isStateEstimate && cityObj.state) {
        qs.set('state', cityObj.state);
      } else {
        qs.set('city', cityObj.name);
        if (cityObj.state) qs.set('state', cityObj.state);
        if (cityObj.country) qs.set('country', cityObj.country);
        qs.set('lat', String(cityObj.lat));
        qs.set('lng', String(cityObj.lng));
        qs.set('tz', cityObj.timezoneId);
      }

      const resp = await fetch(`/api/rahu-kaal?${qs.toString()}`, { signal: controller.signal });
      if (!resp.ok) {
        const errPayload = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Unable to calculate Rahu Kaal for this date and location.');
      }
      const data = (await resp.json()) as { rahuKaal?: RahuKaalReport };
      if (reqId === rahuKaalReqIdRef.current && data.rahuKaal) {
        lastFetchedSignatureRef.current = signature;
        setBaseReport(data.rahuKaal);
      }
    } catch (err) {
      if (controller.signal.aborted || reqId !== rahuKaalReqIdRef.current) return;
      try {
        const localFallback = calculateRahuKaal({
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
        if (reqId === rahuKaalReqIdRef.current) {
          lastFetchedSignatureRef.current = signature;
          setBaseReport(localFallback);
        }
      } catch (localErr) {
        if (reqId === rahuKaalReqIdRef.current) {
          setErrorMessage(
            localErr instanceof Error
              ? localErr.message
              : err instanceof Error
                ? err.message
                : 'Unable to calculate Rahu Kaal for the selected inputs.'
          );
        }
      }
    } finally {
      if (reqId === rahuKaalReqIdRef.current) {
        setIsLoadingRahuKaal(false);
      }
    }
  }, []);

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
      const resp = await fetch(`/api/panchang/festivals?${qs.toString()}`, { signal: controller.signal });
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
    void fetchRahuKaal(selectedDate, selectedCity);
  }, [selectedDate, selectedCity, fetchRahuKaal]);

  useEffect(() => {
    void fetchFestivals(selectedDate, selectedCity, festivalWindowDays);
  }, [selectedDate, selectedCity, festivalWindowDays, fetchFestivals]);

  const scrollToSection = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  /**
   * Immediately commits a selected city from the autocomplete dropdown and triggers
   * a fresh location-specific calculation (never leaving the previous city's timings on screen).
   */
  const handleSelectCitySuggestion = (option: CitySearchOption) => {
    const exactOption: CitySearchOption = {
      name: option.name,
      state: option.state,
      country: option.country,
      lat: option.lat,
      lng: option.lng,
      timezoneId: option.timezoneId,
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
    // Keep an explicit State filter only if it matches the selected city; never auto-lock from "All States / Global"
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
   * Selecting a different state IMMEDIATELY replaces the previous city's coordinates
   * with that state's representative location (clearly disclosed as a state-level estimate)
   * and filters the city dropdown to cities in that state.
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
   * Immediately triggers fresh recalculation whenever the user picks a valid calendar date.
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

  const handleApplyRahuKaal = async (e: React.FormEvent) => {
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
      setErrorMessage('Please enter or select a city to calculate Rahu Kaal.');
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

    // Validate typed city strictly via GET /api/rahu-kaal with AbortController + reqId race guard
    rahuKaalAbortRef.current?.abort();
    const controller = new AbortController();
    rahuKaalAbortRef.current = controller;
    const reqId = ++rahuKaalReqIdRef.current;

    setIsLoadingRahuKaal(true);
    try {
      const qs = new URLSearchParams({
        date: trimmedDate,
        city: trimmedQuery,
      });
      if (selectedState && !trimmedQuery.includes(',')) {
        qs.set('state', selectedState);
      }

      const resp = await fetch(`/api/rahu-kaal?${qs.toString()}`, { signal: controller.signal });
      if (controller.signal.aborted || reqId !== rahuKaalReqIdRef.current) return;

      if (!resp.ok) {
        const payload = (await resp.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(
          payload.error ||
            `Could not locate "${trimmedQuery}". Please select a valid city from the suggestions dropdown.`
        );
        return;
      }
      const data = (await resp.json()) as { rahuKaal?: RahuKaalReport };
      if (reqId === rahuKaalReqIdRef.current && data.rahuKaal) {
        const resolvedLoc: CitySearchOption = {
          name: data.rahuKaal.location.city,
          state: data.rahuKaal.location.state,
          country: data.rahuKaal.location.country,
          lat: data.rahuKaal.location.lat,
          lng: data.rahuKaal.location.lng,
          timezoneId: data.rahuKaal.location.timezoneId,
          isStateEstimate: data.rahuKaal.location.isStateEstimate,
          locationPrecisionNote: data.rahuKaal.location.locationPrecisionNote,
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
        if (matchedIndianState) {
          setSelectedState(matchedIndianState.state);
        } else if (selectedState && normalizeStateName(selectedState) !== normalizeStateName(resolvedLoc.state)) {
          setSelectedState('');
        }
        setSelectedCity(resolvedLoc);
        setSelectedDate(trimmedDate);
        setIsFollowingToday(trimmedDate === cityToday);
        setBaseReport(data.rahuKaal);
      }
    } catch {
      if (controller.signal.aborted || reqId !== rahuKaalReqIdRef.current) return;
      setErrorMessage(
        `Unable to verify "${trimmedQuery}". Please choose a city from the autocomplete suggestions.`
      );
    } finally {
      if (reqId === rahuKaalReqIdRef.current) {
        setIsLoadingRahuKaal(false);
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
  };

  const handleJumpToday = () => {
    const cityToday = getLocalDateStringInZone(new Date(), selectedCity.timezoneId);
    setSelectedDate(cityToday);
    setDraftDate(cityToday);
    setIsFollowingToday(true);
  };

  const handleSelectMajorCity = (city: PanchangCity) => {
    const nextCity: CitySearchOption = {
      name: city.name,
      state: city.state,
      country: city.country,
      lat: city.lat,
      lng: city.lng,
      timezoneId: city.timezoneId,
      isStateEstimate: false,
    };
    const nextDate = isFollowingToday
      ? getLocalDateStringInZone(new Date(), city.timezoneId)
      : selectedDate;
    const matchedIndianState = INDIAN_STATE_REPRESENTATIVES.find(
      (s) => normalizeStateName(s.state) === normalizeStateName(city.state)
    );
    setDraftCity(nextCity);
    setCityQuery(`${city.name}, ${city.state}, ${city.country}`);
    setSelectedState(matchedIndianState ? matchedIndianState.state : '');
    setSelectedCity(nextCity);
    setSelectedDate(nextDate);
    setDraftDate(nextDate);
    setErrorMessage(null);
    scrollToSection('rahu-kaal-controls-section');
  };

  const relatedPanchangItems = useMemo(
    () =>
      RELATED_PANCHANG_SLUGS.map((slug) => PANCHANG_NAV_ITEMS.find((item) => item.slug === slug)).filter(
        (item): item is NonNullable<typeof item> => Boolean(item)
      ),
    []
  );

  const todayPanchangNavItem = useMemo(
    () => PANCHANG_NAV_ITEMS.find((item) => item.slug === 'today-panchang'),
    []
  );

  const locationDisplay = [report.location.city, report.location.state, report.location.country]
    .filter(Boolean)
    .join(', ');

  const liveStyles = getLiveStatusStyles(report.liveStatus.status);

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3B1E0D] pb-16">
      {/* 1. ORIGINAL EDITORIAL HERO SECTION */}
      <section
        aria-labelledby="rahu-kaal-hero-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:pt-8 sm:pb-10"
      >
        {/* Breadcrumb */}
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
                Rahu Kaal
              </span>
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column (Desktop) / First (Mobile): Copy + Guidance Note + CTAs */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8B5A19]">
              DAILY VEDIC ASTROLOGY • INAUSPICIOUS TIMINGS
            </p>

            <h1
              id="rahu-kaal-hero-heading"
              className="text-4xl sm:text-5xl font-serif font-bold text-[#6B2B12] leading-[1.1] [text-wrap:balance]"
            >
              Rahu Kaal Today – Check Today&apos;s Rahu Kaal Timing
            </h1>

            <p className="text-base text-[#5C4030] leading-relaxed max-w-xl">
              Find today&apos;s accurate Rahu Kaal timing for your city along with sunrise, sunset, inauspicious
              Muhurat timings, Abhijeet Muhurat and daily Panchang guidance.
            </p>

            <div className="rounded-xl bg-[#FFFDF7] border border-[#E9C97E] px-4 py-3 text-xs sm:text-sm text-[#6E4D3B] leading-relaxed max-w-xl">
              <strong className="text-[#6B2B12]">Vedic Timing Guidance:</strong> Rahu Kaal is a traditional Vedic
              daytime period associated with avoiding major new beginnings. Routine daily work and essential activities
              continue normally.
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#rahu-kaal-controls-section"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('rahu-kaal-controls-section');
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                Check Today&apos;s Rahu Kaal
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#rahu-kaal-ashubha-section"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('rahu-kaal-ashubha-section');
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFEDBE] border border-[#D9B15F] text-[#6B2B12] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <Clock className="w-4 h-4" aria-hidden="true" />
                View Ashubha Muhurat
              </a>
            </div>
          </div>

          {/* Right Column (Desktop) / Second (Mobile): Custom Rahu Kaal Illustration */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E5C170] bg-[#FFFDF7] shadow-sm">
              {!heroImgFailed ? (
                <img
                  src="/images/rahu_kaal_hero_banner.jpg"
                  alt="Golden vintage Vedic astronomy engraving showing an eight-part daytime sundial clock and lunar node Rahu eclipse motif on antique warm parchment"
                  className="w-full aspect-[16/10] object-cover block"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                />
              ) : (
                <div className="w-full aspect-[16/10] bg-gradient-to-br from-[#FFFDF7] via-[#FFF6DF] to-[#F6E2B3] flex flex-col items-center justify-center p-8 text-center">
                  <Clock className="w-12 h-12 text-[#B47A1E] mb-3" aria-hidden="true" />
                  <p className="font-serif text-xl font-bold text-[#6B2B12]">Vedic Rahu Kaal Solar Dial</p>
                  <p className="text-xs text-[#7A5433] mt-1">
                    Eight-Part Daytime Calculation · Sunrise to Sunset
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. LOCATION & DATE CALCULATOR BAR */}
      <section
        id="rahu-kaal-controls-section"
        aria-labelledby="rahu-kaal-controls-heading"
        className="border-y border-[#E8D4A2] bg-gradient-to-b from-[#FFFDF7] to-[#FFF6DF] py-7 sm:py-8 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                AUTOMATIC SUNRISE-BASED RAHU KAAL CALCULATOR
              </p>
              <h2
                id="rahu-kaal-controls-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 tracking-tight"
              >
                Rahu Kaal for {report.location.city}
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm text-[#5C3A1E]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B2B12]">
                  <MapPin className="w-4 h-4 text-[#B47A1E] shrink-0" aria-hidden="true" />
                  {locationDisplay}
                </span>
                <span className="text-[#C7A66B]" aria-hidden="true">
                  |
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="w-4 h-4 text-[#B47A1E] shrink-0" aria-hidden="true" />
                  {report.dateInfo.civilDateFormatted}
                </span>
                <span className="text-[#C7A66B]" aria-hidden="true">
                  |
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#7A5433] tabular-nums">
                  <Globe className="w-3.5 h-3.5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                  {report.location.timezoneId} ({report.location.utcOffsetFormatted})
                </span>
              </div>
            </div>

            {/* Day Navigation & Multi-City Compare Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="rahu-kaal-compare-trigger"
                type="button"
                onClick={() => setIsCompareDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#C98A14] bg-[#FFC43D] hover:bg-[#F5B427] text-xs sm:text-sm font-bold text-[#4A1D0B] shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                Compare Cities
              </button>
              <button
                type="button"
                onClick={() => handleShiftDay(-1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Previous Day
              </button>
              {!report.dateInfo.isTodayInLocation && (
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFF6DF] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={() => handleShiftDay(1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D9B15F] bg-[#FFFDF7] hover:bg-[#FFEDBE] text-xs sm:text-sm font-semibold text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                Next Day
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive State, City & Date Form */}
          <form
            onSubmit={handleApplyRahuKaal}
            className="mt-6 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end"
          >
            <div className="md:col-span-3 min-w-0">
              <label
                htmlFor="rahu-kaal-state-select"
                className="block text-xs font-semibold tracking-[0.08em] text-[#7A5433] mb-1.5"
              >
                State (Optional Filter)
              </label>
              <select
                id="rahu-kaal-state-select"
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
                htmlFor="rahu-kaal-city-input"
                className="block text-xs font-semibold tracking-[0.08em] text-[#7A5433] mb-1.5"
              >
                City / Location
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#8C5A2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="rahu-kaal-city-input"
                  type="text"
                  value={cityQuery}
                  autoComplete="off"
                  placeholder="Search city (e.g., Delhi, Mumbai, Chennai, Bengaluru)..."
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
                      No matching cities found. Try another valid city name.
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
                htmlFor="rahu-kaal-date-input"
                className="block text-xs font-semibold tracking-[0.08em] text-[#7A5433] mb-1.5"
              >
                Select Date
              </label>
              <input
                id="rahu-kaal-date-input"
                type="date"
                min="1800-01-01"
                max="2200-12-31"
                value={draftDate}
                onChange={(e) => handleDateInputChange(e.target.value)}
                required
                className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#3B1E0D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />
            </div>

            <div className="md:col-span-2 min-w-0">
              <button
                type="submit"
                disabled={isLoadingRahuKaal}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] disabled:opacity-60 text-[#3F1A0B] font-bold text-sm px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                {isLoadingRahuKaal ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Updating...
                  </>
                ) : (
                  'Get Rahu Kaal'
                )}
              </button>
            </div>
          </form>

          {errorMessage && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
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

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* 3. PROMINENT RAHU KAAL RESULT CARD */}
        <section
          id="rahu-kaal-result-section"
          aria-labelledby="rahu-kaal-result-heading"
          aria-busy={isLoadingRahuKaal}
          data-live-status={report.liveStatus.status}
          data-running-highlight={report.liveStatus.isCurrentlyRunning ? 'true' : 'false'}
          data-location-city={report.location.city}
          data-location-coords={`${report.location.lat.toFixed(4)},${report.location.lng.toFixed(4)}`}
          className={`rounded-2xl border p-5 sm:p-6 transition-shadow ${
            report.liveStatus.isCurrentlyRunning
              ? 'border-[#D98218] bg-gradient-to-br from-[#FFFDF7] via-[#FFF6D6] to-[#FFEBB3]/85 rahu-running-card-pulse'
              : 'border-[#D9B15F] bg-gradient-to-br from-[#FFFDF7] via-[#FFF9EA] to-[#FFF2CC]/75 shadow-sm'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E8D4A2]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                LIVE LOCATION TIME · {report.location.city.toUpperCase()} ({report.location.timezoneId})
              </p>
              <h2
                id="rahu-kaal-result-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Clock className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                {report.dateInfo.isTodayInLocation ? "Today's Rahu Kaal Timing" : `Rahu Kaal on ${report.dateInfo.civilDateFormatted}`}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-[#6E4D3B] tabular-nums">
              {isLoadingRahuKaal && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A4700]">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Recalculating for {selectedCity.name}...
                </span>
              )}
              <span>
                Local Clock in {report.location.city}:{' '}
                <strong className="text-[#6B2B12]">{report.liveStatus.referenceLocalFormatted}</strong>
              </span>
              {report.liveStatus.isCurrentlyRunning && report.liveStatus.remainingFormatted ? (
                <span
                  role="status"
                  aria-live="polite"
                  data-running-countdown-badge="true"
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-bold bg-amber-100 text-[#7C2D12] border border-[#D98218] shadow-xs tabular-nums"
                >
                  <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                    <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#B45309]" />
                  </span>
                  <span>Currently Running · Ends in {report.liveStatus.remainingFormatted}</span>
                </span>
              ) : (
                <span className={`px-3 py-1 rounded-lg text-xs font-bold ${liveStyles.badge}`}>
                  {report.liveStatus.status}
                </span>
              )}
            </div>
          </div>

          {report.rahuKaal.available ? (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="text-3xl sm:text-4xl font-serif font-bold text-[#6B2B12] tabular-nums leading-tight">
                    {report.rahuKaal.startTimeFormatted} – {report.rahuKaal.endTimeFormatted}
                  </div>
                  <p className="text-xs sm:text-sm text-[#5C3A1E]">
                    Slot: <strong className="text-[#6B2B12]">{report.rahuKaal.slotOrdinal} of 8 daytime segments</strong>{' '}
                    ({report.dateInfo.civilWeekday} · {report.dateInfo.hinduVaar})
                  </p>
                  <p className="text-sm font-semibold text-[#8A4700]">
                    Avoid starting new work during this period.
                  </p>
                  <p className="text-xs text-[#6E4D3B] leading-relaxed">{report.liveStatus.note}</p>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                    <p className="text-xs font-semibold text-[#8C5A2B]">Start Time</p>
                    <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1 tabular-nums">
                      {report.rahuKaal.startTimeFormatted}
                    </p>
                    <p className="text-[11px] text-[#7A5433] mt-0.5">Local {report.location.timezoneId}</p>
                  </div>

                  <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                    <p className="text-xs font-semibold text-[#8C5A2B]">End Time</p>
                    <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1 tabular-nums">
                      {report.rahuKaal.endTimeFormatted}
                    </p>
                    <p className="text-[11px] text-[#7A5433] mt-0.5">
                      Duration: <strong className="text-[#6B2B12]">{report.rahuKaal.durationFormatted}</strong>
                    </p>
                  </div>

                  <div className={`rounded-xl border p-3.5 ${liveStyles.panel}`}>
                    <p className="text-xs font-semibold text-[#8C5A2B]">
                      {report.liveStatus.countdownLabel ?? 'Status'}
                    </p>
                    <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1 tabular-nums">
                      {report.liveStatus.remainingFormatted ?? report.liveStatus.status}
                    </p>
                    <p className="text-[11px] text-[#7A5433] mt-0.5 tabular-nums">
                      Daylight: {report.rahuKaal.dayDurationFormatted}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E8D4A2] bg-[#FFFDF7]/90 px-4 py-3 text-xs text-[#6E4D3B]">
                <p className="leading-relaxed">
                  <strong className="text-[#6B2B12]">Traditional Context:</strong> Rahu Kaal is a traditional Vedic
                  astrological belief for timing optional new beginnings. Ordinary daily tasks, ongoing work, and
                  essential or medical needs continue normally.
                </p>
                {!report.dateInfo.isTodayInLocation && (
                  <button
                    type="button"
                    onClick={handleJumpToday}
                    className="px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    Return to Today
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-[#B47A1E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm sm:text-base font-bold text-[#6B2B12]">
                    Rahu Kaal Unavailable for This Date &amp; Coordinate
                  </p>
                  <p className="text-xs sm:text-sm text-[#5C3A1E] mt-1 leading-relaxed">
                    {report.rahuKaal.unavailableReason ||
                      'Local sunrise or sunset does not occur at this latitude on the selected date.'}
                  </p>
                </div>
              </div>
              {!report.dateInfo.isTodayInLocation && (
                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Return to Today
                </button>
              )}
            </div>
          )}
        </section>

        {/* 4. SUNRISE, SUNSET, MOONRISE & MOONSET (4 INFO CARDS) */}
        <section aria-labelledby="rahu-sun-moon-heading">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="rahu-sun-moon-heading" className="text-lg sm:text-xl font-serif font-bold text-[#6B2B12]">
              Sunrise, Sunset, Moonrise &amp; Moonset ({report.location.city})
            </h2>
            <span className="text-xs text-[#7A5433] tabular-nums">
              Lat {report.location.lat.toFixed(4)}° · Lng {report.location.lng.toFixed(4)}°
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[#8C5A2B]">
                <span>Sunrise</span>
                <Sunrise className="w-4 h-4 text-[#D99B16]" aria-hidden="true" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-2 tabular-nums">
                {report.sunMoonTimings.sunriseFormatted}
              </p>
              <p className="text-[11px] text-[#7A5433] mt-1">Anchors 8-part daytime</p>
            </div>

            <div className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[#8C5A2B]">
                <span>Sunset</span>
                <Sunset className="w-4 h-4 text-[#C26D1F]" aria-hidden="true" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-2 tabular-nums">
                {report.sunMoonTimings.sunsetFormatted}
              </p>
              <p className="text-[11px] text-[#7A5433] mt-1">Closes daytime span</p>
            </div>

            <div className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[#8C5A2B]">
                <span>Moonrise</span>
                <Moon className="w-4 h-4 text-[#8C5A2B]" aria-hidden="true" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-2 tabular-nums">
                {report.sunMoonTimings.moonriseFormatted}
              </p>
              <p className="text-[11px] text-[#7A5433] mt-1">
                {report.sunMoonTimings.moonriseUtc ? 'Local lunar rise' : 'Skips this civil date'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[#8C5A2B]">
                <span>Moonset</span>
                <Moon className="w-4 h-4 text-[#7A5433]" aria-hidden="true" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-2 tabular-nums">
                {report.sunMoonTimings.moonsetFormatted}
              </p>
              <p className="text-[11px] text-[#7A5433] mt-1">
                {report.sunMoonTimings.moonsetUtc ? 'Local lunar set' : 'Skips this civil date'}
              </p>
            </div>
          </div>

          {(report.sunMoonTimings.sunUnavailableReason || report.sunMoonTimings.moonUnavailableNote) && (
            <p className="mt-2.5 text-xs text-[#7A5433]">
              {report.sunMoonTimings.sunUnavailableReason || report.sunMoonTimings.moonUnavailableNote}
            </p>
          )}
        </section>

        {/* 5. TODAY'S PANCHANG COMPACT SUMMARY */}
        <section
          id="rahu-kaal-panchang-summary"
          aria-labelledby="rahu-panchang-summary-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                FIVE LIMBS OF VEDIC TIME · {report.location.city.toUpperCase()}
              </p>
              <h2
                id="rahu-panchang-summary-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Sun className="w-5 h-5 text-[#D99B16] shrink-0" aria-hidden="true" />
                Today&apos;s Panchang Summary
              </h2>
            </div>

            {todayPanchangNavItem && (
              <a
                href="/astrology/services/today-panchang"
                onClick={(e) => {
                  e.preventDefault();
                  openAstroSubPage(todayPanchangNavItem);
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6B2B12] hover:underline whitespace-nowrap"
              >
                View Complete Today Panchang
                <ArrowRight className="w-4 h-4 text-[#B47A1E]" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF9EA]/65 p-4">
              <p className="text-xs font-semibold text-[#8C5A2B]">Tithi</p>
              <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1">{report.panchangSummary.tithi.name}</p>
              <p className="text-xs text-[#6E4D3B] mt-1 tabular-nums">
                Ends {report.panchangSummary.tithi.endTimeFormatted}
                {report.panchangSummary.tithi.nextName ? ` · Next: ${report.panchangSummary.tithi.nextName}` : ''}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF9EA]/65 p-4">
              <p className="text-xs font-semibold text-[#8C5A2B]">Vaar (Weekday)</p>
              <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1">
                {report.panchangSummary.vaar.hinduVaar}
              </p>
              <p className="text-xs text-[#6E4D3B] mt-1">
                {report.panchangSummary.vaar.civilWeekday} · Lord: {report.panchangSummary.vaar.lord}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF9EA]/65 p-4">
              <p className="text-xs font-semibold text-[#8C5A2B]">Nakshatra</p>
              <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1">
                {report.panchangSummary.nakshatra.name} (Pada {report.panchangSummary.nakshatra.pada})
              </p>
              <p className="text-xs text-[#6E4D3B] mt-1 tabular-nums">
                Ends {report.panchangSummary.nakshatra.endTimeFormatted}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF9EA]/65 p-4">
              <p className="text-xs font-semibold text-[#8C5A2B]">Yoga</p>
              <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1">{report.panchangSummary.yoga.name}</p>
              <p className="text-xs text-[#6E4D3B] mt-1 tabular-nums">
                Ends {report.panchangSummary.yoga.endTimeFormatted}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF9EA]/65 p-4">
              <p className="text-xs font-semibold text-[#8C5A2B]">Karana</p>
              <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1">
                {report.panchangSummary.karana.name} ({report.panchangSummary.karana.karanaType})
              </p>
              <p className="text-xs text-[#6E4D3B] mt-1 tabular-nums">
                Ends {report.panchangSummary.karana.endTimeFormatted}
              </p>
            </div>

            <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF9EA]/65 p-4">
              <p className="text-xs font-semibold text-[#8C5A2B]">Paksha (Lunar Fortnight)</p>
              <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1">{report.panchangSummary.paksha}</p>
              <p className="text-xs text-[#6E4D3B] mt-1">
                {report.panchangSummary.paksha === 'Shukla Paksha' ? 'Waxing Moon fortnight' : 'Waning Moon fortnight'}
              </p>
            </div>
          </div>
        </section>

        {/* 6. INAUSPICIOUS TIMINGS – ASHUBHA MUHURAT (ALL 7 CATEGORIES) */}
        <section
          id="rahu-kaal-ashubha-section"
          aria-labelledby="rahu-ashubha-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm scroll-mt-24"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              SEVEN CLASSICAL DAYTIME WINDOWS · SUNRISE TO SUNSET
            </p>
            <h2
              id="rahu-ashubha-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
            >
              <AlertTriangle className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
              Inauspicious Timings – Ashubha Muhurat
            </h2>
            <p className="text-xs sm:text-sm text-[#7A5433] mt-1">
              All seven daytime Ashubha Muhurat windows computed automatically for {report.location.city} on{' '}
              {report.dateInfo.civilDateFormatted}.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ASHUBHA_MUHURAT_META.map((meta) => {
              const win: PanchangTimeWindow = report.ashubhaMuhurat[meta.key];
              const isRunningRahuCard = meta.key === 'rahuKaal' && report.liveStatus.isCurrentlyRunning;
              return (
                <article
                  key={meta.key}
                  data-ashubha-key={meta.key}
                  data-running-highlight={isRunningRahuCard ? 'true' : 'false'}
                  className={`rounded-xl border p-4 sm:p-5 flex flex-col justify-between transition-shadow ${
                    isRunningRahuCard
                      ? 'border-[#D98218] bg-gradient-to-br from-[#FFFDF7] via-[#FFF6D6] to-[#FFEBB3]/85 rahu-running-card-pulse'
                      : meta.highlight
                        ? 'border-[#D99B16] bg-[#FFF6DF]/90'
                        : 'border-[#E8D4A2] bg-[#FFFDF7]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base sm:text-lg font-serif font-bold text-[#6B2B12] leading-snug">
                        {win.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 whitespace-nowrap shrink-0">
                        {meta.divisionTag}
                      </span>
                    </div>

                    {isRunningRahuCard && report.liveStatus.remainingFormatted && (
                      <div
                        data-ashubha-running-countdown="true"
                        aria-live="polite"
                        className="mt-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 text-[#7C2D12] border border-[#D98218] tabular-nums"
                      >
                        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                          <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#B45309]" />
                        </span>
                        <span>LIVE · {report.liveStatus.remainingFormatted} remaining</span>
                      </div>
                    )}

                    {win.available ? (
                      <div className="mt-3 rounded-lg border border-[#EFE0BC] bg-[#FFFDF7] px-3 py-2.5 flex items-baseline justify-between gap-2">
                        <span className="text-sm sm:text-base font-bold text-[#3B1E0D] tabular-nums">
                          {win.startTimeFormatted} – {win.endTimeFormatted}
                        </span>
                        <span className="text-xs font-semibold text-[#8C5A2B] tabular-nums shrink-0">
                          {formatDurationMinutes(win.durationMinutes)}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-700">
                        {win.statusNote || 'Unavailable on this date.'}
                      </div>
                    )}

                    <p className="text-xs text-[#5C3A1E] mt-2.5 leading-relaxed">{meta.summary}</p>
                  </div>

                  <p className="text-[11px] text-[#7A5433] mt-3 pt-2.5 border-t border-[#EFE0BC] leading-relaxed">
                    {win.basisNote}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* 7. ABHIJEET MUHURAT DEDICATED CARD */}
        <section
          id="rahu-kaal-abhijeet-section"
          aria-labelledby="rahu-abhijeet-heading"
          className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-[#FFFDF7] via-emerald-50/40 to-[#FFF9EA] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8D4A2]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                MIDDAY AUSPICIOUS WINDOW · SHUBHA MUHURAT
              </p>
              <h2
                id="rahu-abhijeet-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Sparkles className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                Abhijeet Muhurat
              </h2>
            </div>

            <span
              className={`self-start sm:self-center px-3 py-1 rounded-lg text-xs font-bold ${
                report.abhijeetMuhurat.available
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-amber-50 text-amber-900 border border-amber-200'
              }`}
            >
              {report.abhijeetMuhurat.available
                ? 'Available Today'
                : report.dateInfo.civilWeekdayIndex === 3
                  ? 'Traditionally Avoided on Wednesdays'
                  : 'Unavailable'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5">
              {report.abhijeetMuhurat.available ? (
                <div>
                  <p className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] tabular-nums">
                    {report.abhijeetMuhurat.startTimeFormatted} – {report.abhijeetMuhurat.endTimeFormatted}
                  </p>
                  <p className="text-xs sm:text-sm text-[#5C3A1E] mt-1 tabular-nums">
                    Duration:{' '}
                    <strong className="text-[#6B2B12]">
                      {formatDurationMinutes(report.abhijeetMuhurat.durationMinutes)}
                    </strong>{' '}
                    (8th of 15 daytime Muhurtas centered on local solar noon)
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                  <p className="text-sm font-bold text-[#6B2B12]">
                    {report.dateInfo.civilWeekdayIndex === 3
                      ? 'No Abhijeet Muhurat Observed on Wednesdays'
                      : 'Abhijeet Muhurat Unavailable'}
                  </p>
                  <p className="text-xs text-[#5C3A1E] mt-1 leading-relaxed">
                    {report.abhijeetMuhurat.statusNote ||
                      'Classical North Indian Muhurat tradition avoids Abhijeet Muhurat on Wednesdays, or local sunrise/sunset is unavailable.'}
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 text-xs sm:text-sm text-[#4E311E] leading-relaxed space-y-2">
              <p>
                <strong className="text-[#6B2B12]">Abhijeet Muhurat</strong> is the 8th of the 15 equal daytime
                Muhurtas, spanning the midday zenith around local solar noon. In classical Vedic Muhurat tradition, it
                is widely regarded as an auspicious midday window for initiating constructive work when no major
                conflicting Dosha applies.
              </p>
              <p className="text-xs text-[#7A5433]">{report.abhijeetMuhurat.basisNote}</p>
            </div>
          </div>
        </section>

        {/* 8. RELATED PANCHANG PAGES (7 WORKING ROUTES) */}
        <section
          id="rahu-kaal-related-section"
          aria-labelledby="rahu-related-panchang-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              COMPLETE VEDIC ALMANAC SUITE
            </p>
            <h2
              id="rahu-related-panchang-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
            >
              <Compass className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
              Related Panchang Pages
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {relatedPanchangItems.map((item) => (
              <a
                key={item.slug}
                href={`/astrology/services/${item.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  openAstroSubPage(item);
                }}
                className="rounded-xl border border-[#E8D4A2] bg-[#FFF6DF]/55 hover:bg-[#FFEDBE] p-4 transition-colors flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm sm:text-base font-bold text-[#6B2B12] group-hover:underline">
                      {item.label}
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-[#B47A1E] shrink-0 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-[#6E4D3B] mt-1.5 line-clamp-2 leading-relaxed">{item.subtitle}</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* 9. UPCOMING FESTIVALS (REUSING FESTIVAL ENGINE & API) */}
        <section
          id="rahu-kaal-festivals-section"
          aria-labelledby="rahu-festivals-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                AUTOMATICALLY CALCULATED FROM LUNAR TITHIS &amp; SOLAR SANKRANTIS
              </p>
              <h2
                id="rahu-festivals-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Star className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                Upcoming Festivals
              </h2>
              <p className="text-xs text-[#7A5433] mt-1">{festivalsData.regionalConvention}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-xl border border-[#D9B15F] bg-[#FFF6DF] p-1">
                {[30, 65, 120].map((windowVal) => (
                  <button
                    key={windowVal}
                    type="button"
                    onClick={() => setFestivalWindowDays(windowVal)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      festivalWindowDays === windowVal
                        ? 'bg-[#FFC43D] text-[#4A1D0B]'
                        : 'text-[#6B2B12] hover:bg-[#FFEDBE]/60'
                    }`}
                  >
                    Next {windowVal} Days
                  </button>
                ))}
              </div>
              {todayPanchangNavItem && (
                <a
                  href="/astrology/services/today-panchang"
                  onClick={(e) => {
                    e.preventDefault();
                    openAstroSubPage(todayPanchangNavItem);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B2B12] hover:underline whitespace-nowrap"
                >
                  Open Full Panchang Calendar
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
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
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-[#FFF6DF] border-b border-[#E8D4A2] text-[11px] font-semibold tracking-[0.08em] text-[#7A5433]">
                    <th scope="col" className="py-3 px-3.5">
                      Festival / Vrat
                    </th>
                    <th scope="col" className="py-3 px-3.5">
                      Date
                    </th>
                    <th scope="col" className="py-3 px-3.5">
                      Paksha &amp; Tithi
                    </th>
                    <th scope="col" className="py-3 px-3.5">
                      Religion / Category
                    </th>
                    <th scope="col" className="py-3 px-3.5 text-right">
                      Days Remaining
                    </th>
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
                      <td className="py-3 px-3.5 whitespace-nowrap text-xs font-semibold text-[#6B2B12]">
                        Hindu · {fest.category}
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

        {/* 10. EDUCATIONAL SECTIONS, WEEKDAY TABLE, AVOIDANCE CARDS & 12 FAQs */}
        <RahuKaalEducationSection
          activeWeekdayIndex={report.dateInfo.civilWeekdayIndex}
          activeWeekdayName={report.dateInfo.civilWeekday}
          isTodayInLocation={report.dateInfo.isTodayInLocation}
        />

        {/* 11. MAJOR INDIAN CITIES (ALL 24 CITIES) */}
        <section
          id="rahu-kaal-cities-section"
          aria-labelledby="rahu-major-cities-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              LOCATION-SPECIFIC SUNRISE &amp; RAHU KAAL RECALCULATION
            </p>
            <h2
              id="rahu-major-cities-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Rahu Kaal in Major Indian Cities
            </h2>
            <p className="text-xs sm:text-sm text-[#7A5433] mt-1">
              Select any Indian city below to dynamically recalculate Sunrise, Sunset, Rahu Kaal, all 7 Ashubha Muhurat
              timings, Abhijeet Muhurat, and Panchang summary for its exact geographic coordinates.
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

        {/* 12. TODAY HOROSCOPE – ALL 12 ZODIAC SIGNS */}
        <section
          id="rahu-kaal-horoscopes-section"
          aria-labelledby="rahu-horoscopes-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              DAILY RASHIFAL &amp; ZODIAC GUIDANCE
            </p>
            <h2
              id="rahu-horoscopes-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Today Horoscope – All 12 Zodiac Signs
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

      {/* Multi-City Quick Comparison Drawer */}
      <RahuKaalCompareDrawer
        isOpen={isCompareDrawerOpen}
        onClose={() => setIsCompareDrawerOpen(false)}
        selectedDate={selectedDate}
        activeCity={selectedCity}
        liveNowMs={liveNowMs}
        isTodayInActiveCity={report.dateInfo.isTodayInLocation}
        onSelectCity={(city) => {
          handleSelectCitySuggestion(city);
          setIsCompareDrawerOpen(false);
        }}
        onShiftDay={handleShiftDay}
        onJumpToday={handleJumpToday}
      />
    </div>
  );
};
