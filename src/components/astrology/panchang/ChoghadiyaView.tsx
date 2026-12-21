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
import { PANCHANG_NAV_ITEMS } from '../../../data/astrologyNavData';
import { ZODIAC_SIGNS as HOROSCOPE_ZODIAC_SIGNS } from '../../../data/horoscopeData';
import { CHOGHADIYA_LEGEND } from '../../../data/choghadiyaContent';
import {
  getLocalDateStringInZone,
  isValidIsoDate,
  shiftDateString,
} from '../../../utils/panchang/panchangEngine';
import {
  ChoghadiyaClassification,
  ChoghadiyaPeriod,
  ChoghadiyaReport,
  calculateChoghadiya,
  evaluateLiveChoghadiyaState,
} from '../../../utils/panchang/choghadiyaEngine';
import {
  UpcomingFestivalsResponse,
  computeUpcomingFestivals,
} from '../../../utils/panchang/festivalEngine';
import { ChoghadiyaEducationSection } from './ChoghadiyaEducationSection';

interface CitySearchOption {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
}

const RELATED_PANCHANG_SLUGS = [
  'today-panchang',
  'tomorrow-panchang',
  'tithi',
  'vaar',
  'rahu-kaal',
  'hora',
  'karana',
] as const;

function getClassificationStyles(classification: ChoghadiyaClassification): {
  badge: string;
  cardBorder: string;
  cardBg: string;
  accentText: string;
} {
  switch (classification) {
    case 'Good':
      return {
        badge: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
        cardBorder: 'border-emerald-200',
        cardBg: 'bg-emerald-50/60',
        accentText: 'text-emerald-900',
      };
    case 'Neutral':
      return {
        badge: 'bg-sky-50 text-sky-900 border border-sky-200',
        cardBorder: 'border-sky-200',
        cardBg: 'bg-sky-50/60',
        accentText: 'text-sky-900',
      };
    case 'Bad':
      return {
        badge: 'bg-amber-50 text-amber-900 border border-amber-200',
        cardBorder: 'border-amber-200',
        cardBg: 'bg-amber-50/60',
        accentText: 'text-amber-900',
      };
    case 'Evil':
      return {
        badge: 'bg-rose-50 text-rose-900 border border-rose-200',
        cardBorder: 'border-rose-200',
        cardBg: 'bg-rose-50/60',
        accentText: 'text-rose-900',
      };
  }
}

function splitFormattedTime(formatted: string): { time: string; dateSuffix: string | null } {
  const idx = formatted.indexOf(',');
  if (idx === -1) return { time: formatted, dateSuffix: null };
  return {
    time: formatted.slice(0, idx).trim(),
    dateSuffix: formatted.slice(idx + 1).trim(),
  };
}

interface ChoghadiyaTableProps {
  id: string;
  headingId: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  periods: ChoghadiyaPeriod[];
  available: boolean;
  unavailableReason?: string;
  spanTotalFormatted: string;
  periodLengthFormatted: string;
  isNight?: boolean;
  nextDateShort?: string;
}

const ChoghadiyaTableCard: React.FC<ChoghadiyaTableProps> = ({
  id,
  headingId,
  eyebrow,
  title,
  subtitle,
  icon,
  periods,
  available,
  unavailableReason,
  spanTotalFormatted,
  periodLengthFormatted,
  isNight = false,
  nextDateShort,
}) => {
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 sm:p-6 shadow-sm scroll-mt-24 flex flex-col"
    >
      <div className="pb-4 border-b border-[#EFE0BC]">
        <p className="text-xs font-semibold tracking-[0.12em] text-[#8C5A2B]">{eyebrow}</p>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
          <h2
            id={headingId}
            className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] flex items-center gap-2"
          >
            {icon}
            {title}
          </h2>
          {available && (
            <span className="text-xs text-[#7A5433] tabular-nums">
              Total: <strong className="text-[#6B2B12]">{spanTotalFormatted}</strong> · Slot:{' '}
              <strong className="text-[#6B2B12]">{periodLengthFormatted}</strong>
            </span>
          )}
        </div>
        <p className="text-xs sm:text-sm text-[#7A5433] mt-1">{subtitle}</p>
      </div>

      {!available || periods.length === 0 ? (
        <div className="mt-4 rounded-xl border border-[#E9C97E] bg-[#FFF6DF]/70 p-4 text-sm text-[#6B2B12]">
          <p className="font-semibold">Timings Unavailable for This Coordinate</p>
          <p className="text-xs sm:text-sm text-[#6E4D3B] mt-1">
            {unavailableReason ||
              'Local sunrise or sunset does not occur on this date (polar day or polar night).'}
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E8D4A2]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFF6DF] border-b border-[#E8D4A2] text-[11px] font-semibold tracking-[0.06em] text-[#7A5433]">
                <th scope="col" className="py-2.5 px-2 sm:px-3 w-8 text-center">
                  #
                </th>
                <th scope="col" className="py-2.5 px-2 sm:px-3">
                  Name
                </th>
                <th scope="col" className="py-2.5 px-1.5 sm:px-3">
                  Type
                </th>
                <th scope="col" className="py-2.5 px-2 sm:px-3 text-right">
                  Start
                </th>
                <th scope="col" className="py-2.5 px-2 sm:px-3 text-right">
                  End
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E2BE] text-xs sm:text-sm">
              {periods.map((period) => {
                const styles = getClassificationStyles(period.classification);
                const startParts = splitFormattedTime(period.startTimeFormatted);
                const endParts = splitFormattedTime(period.endTimeFormatted);

                return (
                  <tr
                    key={`${period.span}-${period.index}`}
                    data-active-period={period.isActive ? 'true' : 'false'}
                    className={
                      period.isActive
                        ? 'bg-[#FFF3CC] ring-1 ring-inset ring-[#D99B16]'
                        : period.status === 'Completed'
                          ? 'bg-[#FFFDF7] text-[#6E4D3B]/90 hover:bg-[#FFFBF0]'
                          : 'bg-[#FFFDF7] hover:bg-[#FFFBF0]'
                    }
                  >
                    <td className="py-2.5 px-2 sm:px-3 text-center font-semibold tabular-nums text-[#7A5433]">
                      {period.index}
                    </td>
                    <td className="py-2.5 px-2 sm:px-3">
                      <div className="font-bold text-[#6B2B12] leading-tight">{period.displayName}</div>
                      <div className="text-[11px] text-[#7A5433] mt-0.5 flex flex-wrap items-center gap-x-1.5">
                        <span>{period.rulingPlanet}</span>
                        {period.isActive && (
                          <span className="font-bold text-[#8A4700]">· Currently Running</span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-1.5 sm:px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-semibold ${styles.badge}`}
                      >
                        {period.classification}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 sm:px-3 text-right tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#3B1E0D]">{startParts.time}</div>
                      {startParts.dateSuffix && (
                        <div className="text-[10px] sm:text-[11px] font-medium text-[#8C5A2B]">
                          {startParts.dateSuffix}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2 sm:px-3 text-right tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#3B1E0D]">{endParts.time}</div>
                      {endParts.dateSuffix && (
                        <div className="text-[10px] sm:text-[11px] font-medium text-[#8C5A2B]">
                          {endParts.dateSuffix}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isNight && available && nextDateShort && (
        <p className="mt-3 text-[11px] sm:text-xs text-[#7A5433] leading-relaxed">
          Night Choghadiya runs continuously from local Sunset until the following morning&apos;s Sunrise (
          <span className="font-semibold text-[#6B2B12]">{nextDateShort}</span>). Periods ending or occurring after
          12:00 AM display the next calendar date.
        </p>
      )}
    </section>
  );
};

export const ChoghadiyaView: React.FC = () => {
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
  const [citySuggestions, setCitySuggestions] = useState<CitySearchOption[]>(MAJOR_PANCHANG_CITIES);
  const [showCityDropdown, setShowCityDropdown] = useState<boolean>(false);
  const [isSearchingCities, setIsSearchingCities] = useState<boolean>(false);

  // Immediate first-paint astronomical calculation synced with backend /api/choghadiya
  const [baseReport, setBaseReport] = useState<ChoghadiyaReport>(() =>
    calculateChoghadiya({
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

  const [isLoadingChoghadiya, setIsLoadingChoghadiya] = useState<boolean>(false);
  const [isLoadingFestivals, setIsLoadingFestivals] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());

  const cityInputContainerRef = useRef<HTMLDivElement>(null);
  const choghadiyaReqIdRef = useRef<number>(0);
  const festivalReqIdRef = useRef<number>(0);

  // 1-second live clock ticker for automatic active period switching, countdown, and calendar day rollover
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Automatic new calendar day detection in the selected city's timezone (zero manual reload required)
  useEffect(() => {
    if (!isFollowingToday) return;
    const currentLocalDate = getLocalDateStringInZone(new Date(liveNowMs), selectedCity.timezoneId);
    if (currentLocalDate !== selectedDate) {
      setSelectedDate(currentLocalDate);
      setDraftDate(currentLocalDate);
    }
  }, [liveNowMs, isFollowingToday, selectedCity.timezoneId, selectedDate]);

  // Live-evaluated Choghadiya report updated automatically every second without page reload
  const report = useMemo(() => evaluateLiveChoghadiyaState(baseReport, liveNowMs), [baseReport, liveNowMs]);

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

  // Debounced city search against existing GET /api/panchang/cities?q=...
  useEffect(() => {
    if (!showCityDropdown) return;
    const trimmed = cityQuery.trim();
    const formattedSelected = draftCity
      ? [draftCity.name, draftCity.state, draftCity.country].filter(Boolean).join(', ')
      : '';
    const queryTerm = trimmed === formattedSelected ? '' : trimmed;

    if (!queryTerm) {
      setCitySuggestions(MAJOR_PANCHANG_CITIES);
      return;
    }

    const localMatches = MAJOR_PANCHANG_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(queryTerm.toLowerCase()) ||
        c.state.toLowerCase().includes(queryTerm.toLowerCase())
    );
    setCitySuggestions(localMatches);

    const timer = window.setTimeout(async () => {
      setIsSearchingCities(true);
      try {
        const resp = await fetch(`/api/panchang/cities?q=${encodeURIComponent(queryTerm)}`);
        if (resp.ok) {
          const data = (await resp.json()) as { cities?: CitySearchOption[] };
          if (Array.isArray(data.cities)) {
            setCitySuggestions(data.cities);
          }
        }
      } catch {
        // Keep local matches quietly
      } finally {
        setIsSearchingCities(false);
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [cityQuery, showCityDropdown, draftCity]);

  const fetchChoghadiya = useCallback(async (date: string, cityObj: CitySearchOption) => {
    const reqId = ++choghadiyaReqIdRef.current;
    setIsLoadingChoghadiya(true);
    setErrorMessage(null);
    try {
      const qs = new URLSearchParams({
        date,
        city: cityObj.name,
        state: cityObj.state || '',
        country: cityObj.country || '',
        lat: String(cityObj.lat),
        lng: String(cityObj.lng),
        tz: cityObj.timezoneId,
      });
      const resp = await fetch(`/api/choghadiya?${qs.toString()}`);
      if (!resp.ok) {
        const errPayload = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Unable to calculate Choghadiya for this date and location.');
      }
      const data = (await resp.json()) as { choghadiya?: ChoghadiyaReport };
      if (reqId === choghadiyaReqIdRef.current && data.choghadiya) {
        setBaseReport(data.choghadiya);
      }
    } catch (err) {
      if (reqId !== choghadiyaReqIdRef.current) return;
      try {
        const localFallback = calculateChoghadiya({
          date,
          city: cityObj.name,
          state: cityObj.state,
          country: cityObj.country,
          lat: cityObj.lat,
          lng: cityObj.lng,
          timezoneId: cityObj.timezoneId,
        });
        if (reqId === choghadiyaReqIdRef.current) {
          setBaseReport(localFallback);
        }
      } catch (localErr) {
        if (reqId === choghadiyaReqIdRef.current) {
          setErrorMessage(
            localErr instanceof Error
              ? localErr.message
              : err instanceof Error
                ? err.message
                : 'Unable to calculate Choghadiya for the selected inputs.'
          );
        }
      }
    } finally {
      if (reqId === choghadiyaReqIdRef.current) {
        setIsLoadingChoghadiya(false);
      }
    }
  }, []);

  const fetchFestivals = useCallback(async (date: string, cityObj: CitySearchOption, days: number) => {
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
      const resp = await fetch(`/api/panchang/festivals?${qs.toString()}`);
      if (resp.ok) {
        const data = (await resp.json()) as UpcomingFestivalsResponse;
        if (reqId === festivalReqIdRef.current && Array.isArray(data.festivals)) {
          setFestivalsData(data);
        }
      }
    } catch {
      if (reqId === festivalReqIdRef.current) {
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
      }
    } finally {
      if (reqId === festivalReqIdRef.current) {
        setIsLoadingFestivals(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchChoghadiya(selectedDate, selectedCity);
  }, [selectedDate, selectedCity, fetchChoghadiya]);

  useEffect(() => {
    void fetchFestivals(selectedDate, selectedCity, festivalWindowDays);
  }, [selectedDate, selectedCity, festivalWindowDays, fetchFestivals]);

  const scrollToSection = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectCitySuggestion = (option: CitySearchOption) => {
    setDraftCity(option);
    setCityQuery([option.name, option.state, option.country].filter(Boolean).join(', '));
    setShowCityDropdown(false);
    setErrorMessage(null);
  };

  const handleApplyChoghadiya = async (e: React.FormEvent) => {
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
      setErrorMessage('Please enter or select a city to calculate Choghadiya.');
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
        setIsFollowingToday(trimmedDate === cityToday);
        setSelectedCity(draftCity);
        setSelectedDate(trimmedDate);
        return;
      }
    }

    // Otherwise validate the typed city via the API (never silently substitute Delhi!)
    setIsLoadingChoghadiya(true);
    try {
      const qs = new URLSearchParams({
        date: trimmedDate,
        city: trimmedQuery,
      });
      const resp = await fetch(`/api/choghadiya?${qs.toString()}`);
      if (!resp.ok) {
        const payload = (await resp.json().catch(() => ({}))) as { error?: string };
        setErrorMessage(
          payload.error ||
            `Could not locate "${trimmedQuery}". Please select a valid city from the suggestions dropdown.`
        );
        return;
      }
      const data = (await resp.json()) as { choghadiya?: ChoghadiyaReport };
      if (data.choghadiya) {
        const resolvedLoc: CitySearchOption = {
          name: data.choghadiya.location.city,
          state: data.choghadiya.location.state,
          country: data.choghadiya.location.country,
          lat: data.choghadiya.location.lat,
          lng: data.choghadiya.location.lng,
          timezoneId: data.choghadiya.location.timezoneId,
        };
        const cityToday = getLocalDateStringInZone(new Date(), resolvedLoc.timezoneId);
        setDraftCity(resolvedLoc);
        setCityQuery([resolvedLoc.name, resolvedLoc.state, resolvedLoc.country].filter(Boolean).join(', '));
        setSelectedCity(resolvedLoc);
        setSelectedDate(trimmedDate);
        setIsFollowingToday(trimmedDate === cityToday);
        setBaseReport(data.choghadiya);
      }
    } catch {
      setErrorMessage(
        `Unable to verify "${trimmedQuery}". Please choose a city from the autocomplete suggestions.`
      );
    } finally {
      setIsLoadingChoghadiya(false);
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
    };
    const nextDate = isFollowingToday
      ? getLocalDateStringInZone(new Date(), city.timezoneId)
      : selectedDate;
    setDraftCity(nextCity);
    setCityQuery(`${city.name}, ${city.state}, ${city.country}`);
    setSelectedCity(nextCity);
    setSelectedDate(nextDate);
    setDraftDate(nextDate);
    setErrorMessage(null);
    scrollToSection('choghadiya-controls-section');
  };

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

  const activePeriod = report.currentChoghadiya.period;
  const activeStyles = activePeriod ? getClassificationStyles(activePeriod.classification) : null;

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#3B1E0D] pb-16">
      {/* 1. PREMIUM EDITORIAL HERO SECTION */}
      <section
        aria-labelledby="choghadiya-hero-heading"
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
                Choghadiya
              </span>
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Editorial Copy + Guidance Note + CTAs */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8B5A19]">
              DAILY VEDIC ASTROLOGY • AUSPICIOUS TIMINGS
            </p>

            <h1
              id="choghadiya-hero-heading"
              className="text-4xl sm:text-5xl font-serif font-bold text-[#6B2B12] leading-[1.1] [text-wrap:balance]"
            >
              Today Choghadiya – Find Your Auspicious Time
            </h1>

            <p className="text-base text-[#5C4030] leading-relaxed max-w-xl">
              Discover the most favourable time of the day for new beginnings, important decisions, travel and daily
              activities through the ancient wisdom of Vedic Choghadiya.
            </p>

            <div className="rounded-xl bg-[#FFFDF7] border border-[#E9C97E] px-4 py-3 text-xs sm:text-sm text-[#6E4D3B] leading-relaxed max-w-xl">
              <strong className="text-[#6B2B12]">Vedic Timing Guidance:</strong> Explore auspicious and inauspicious
              time periods based on your selected city and date.
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#choghadiya-day-section"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('choghadiya-day-section');
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                Explore Day Choghadiya
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="#choghadiya-night-section"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('choghadiya-night-section');
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFFDF7] hover:bg-[#FFEDBE] border border-[#D9B15F] text-[#6B2B12] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
                View Night Choghadiya
              </a>
            </div>
          </div>

          {/* Right Column: Original Celestial Choghadiya Artwork */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E5C170] bg-[#FFFDF7] shadow-sm">
              {!heroImgFailed ? (
                <img
                  src="/images/choghadiya_hero_banner.jpg"
                  alt="Antique Indian Vedic Panchangam almanac with a golden celestial Choghadiya dial, Sun, crescent Moon, and zodiac mandala engraving on warm parchment"
                  className="w-full aspect-[16/10] object-cover block"
                  loading="eager"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                />
              ) : (
                <div className="w-full aspect-[16/10] bg-gradient-to-br from-[#FFFDF7] via-[#FFF6DF] to-[#F6E2B3] flex flex-col items-center justify-center p-8 text-center">
                  <Clock className="w-12 h-12 text-[#B47A1E] mb-3" aria-hidden="true" />
                  <p className="font-serif text-xl font-bold text-[#6B2B12]">Vedic Choghadiya Celestial Clock</p>
                  <p className="text-xs text-[#7A5433] mt-1">Amrit · Shubh · Labh · Chal · Udveg · Kaal · Rog</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. LOCATION & DATE CALCULATOR BAR */}
      <section
        id="choghadiya-controls-section"
        aria-labelledby="choghadiya-controls-heading"
        className="border-y border-[#E8D4A2] bg-gradient-to-b from-[#FFFDF7] to-[#FFF6DF] py-7 sm:py-8 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                AUTOMATIC SUNRISE-BASED CHOGHADIYA CALCULATOR
              </p>
              <h2
                id="choghadiya-controls-heading"
                className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12] mt-1 tracking-tight"
              >
                Choghadiya for {report.location.city}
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

            {/* Day Navigation Controls */}
            <div className="flex flex-wrap items-center gap-2">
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

          {/* Interactive City & Date Form */}
          <form
            onSubmit={handleApplyChoghadiya}
            className="mt-6 rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end"
          >
            <div className="md:col-span-5 relative" ref={cityInputContainerRef}>
              <label
                htmlFor="choghadiya-city-input"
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
                  id="choghadiya-city-input"
                  type="text"
                  value={cityQuery}
                  autoComplete="off"
                  placeholder="Search city (e.g., Delhi, Mumbai, Varanasi, London)..."
                  onFocus={() => setShowCityDropdown(true)}
                  onChange={(e) => {
                    setCityQuery(e.target.value);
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
                        key={`${option.name}-${option.lat}-${option.lng}`}
                        type="button"
                        role="option"
                        aria-selected={Boolean(
                          draftCity && draftCity.name === option.name && draftCity.lat === option.lat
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

            <div className="md:col-span-4">
              <label
                htmlFor="choghadiya-date-input"
                className="block text-xs font-semibold tracking-[0.08em] text-[#7A5433] mb-1.5"
              >
                Select Date
              </label>
              <input
                id="choghadiya-date-input"
                type="date"
                min="1800-01-01"
                max="2200-12-31"
                value={draftDate}
                onChange={(e) => {
                  setDraftDate(e.target.value);
                  setErrorMessage(null);
                }}
                required
                className="w-full rounded-xl border border-[#D9B15F] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#3B1E0D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={isLoadingChoghadiya}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] disabled:opacity-60 text-[#3F1A0B] font-bold text-sm px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
              >
                {isLoadingChoghadiya ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Calculating...
                  </>
                ) : (
                  'Get Choghadiya'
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
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* 3. CURRENT CHOGHADIYA PROMINENT CARD */}
        <section
          id="choghadiya-current-section"
          aria-labelledby="current-choghadiya-heading"
          className="rounded-2xl border border-[#D9B15F] bg-gradient-to-br from-[#FFFDF7] via-[#FFF9EA] to-[#FFF2CC]/70 p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E8D4A2]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                LIVE LOCATION TIME · {report.location.city.toUpperCase()} ({report.location.timezoneId})
              </p>
              <h2
                id="current-choghadiya-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Clock className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                Current Choghadiya
              </h2>
            </div>

            <div className="text-xs sm:text-sm text-[#6E4D3B] tabular-nums">
              Local Clock in {report.location.city}:{' '}
              <strong className="text-[#6B2B12]">{report.currentChoghadiya.referenceLocalFormatted}</strong>
            </div>
          </div>

          {report.currentChoghadiya.isLive && activePeriod && activeStyles ? (
            <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-3xl sm:text-4xl font-serif font-bold text-[#6B2B12]">
                    {activePeriod.displayName}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs sm:text-sm font-bold ${activeStyles.badge}`}
                  >
                    {activePeriod.classification}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#5C3A1E]">
                  Ruling Planet: <strong className="text-[#6B2B12]">{activePeriod.rulingPlanet}</strong> (
                  {activePeriod.sanskritPlanet}) · Status:{' '}
                  <strong className="text-[#8A4700]">{report.currentChoghadiya.status}</strong>
                </p>
                <p className="text-xs text-[#7A5433] leading-relaxed">{report.currentChoghadiya.note}</p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                  <p className="text-xs font-semibold text-[#8C5A2B]">Start Time</p>
                  <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1 tabular-nums">
                    {activePeriod.startTimeFormatted}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-3.5">
                  <p className="text-xs font-semibold text-[#8C5A2B]">End Time</p>
                  <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1 tabular-nums">
                    {activePeriod.endTimeFormatted}
                  </p>
                </div>

                <div className="rounded-xl border border-[#D9B15F] bg-[#FFF6DF] p-3.5">
                  <p className="text-xs font-semibold text-[#8C5A2B]">Remaining Time</p>
                  <p className="text-base sm:text-lg font-bold text-[#6B2B12] mt-1 tabular-nums">
                    {report.currentChoghadiya.remainingFormatted}
                  </p>
                  {report.currentChoghadiya.nextPeriod && (
                    <p className="text-[11px] text-[#7A5433] mt-0.5 truncate">
                      Next: {report.currentChoghadiya.nextPeriod.displayName} (
                      {report.currentChoghadiya.nextPeriod.classification})
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-[#B47A1E] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm sm:text-base font-bold text-[#6B2B12]">
                    Status: {report.currentChoghadiya.status} (No Live Active Period)
                  </p>
                  <p className="text-xs sm:text-sm text-[#5C3A1E] mt-1 leading-relaxed">
                    {report.currentChoghadiya.note}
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
        <section aria-labelledby="sun-moon-timings-heading">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="sun-moon-timings-heading" className="text-lg sm:text-xl font-serif font-bold text-[#6B2B12]">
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
              <p className="text-[11px] text-[#7A5433] mt-1">Starts Day Choghadiya</p>
            </div>

            <div className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[#8C5A2B]">
                <span>Sunset</span>
                <Sunset className="w-4 h-4 text-[#C26D1F]" aria-hidden="true" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#6B2B12] mt-2 tabular-nums">
                {report.sunMoonTimings.sunsetFormatted}
              </p>
              <p className="text-[11px] text-[#7A5433] mt-1">Starts Night Choghadiya</p>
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

        {/* 5 & 6. DAY & NIGHT CHOGHADIYA TABLES */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <ChoghadiyaTableCard
            id="choghadiya-day-section"
            headingId="day-choghadiya-heading"
            eyebrow={`DAYTIME · ${report.dateInfo.civilWeekday.toUpperCase()} SEQUENCE`}
            title="Day Choghadiya"
            subtitle={`Eight equal daytime intervals from Sunrise (${report.sunMoonTimings.sunriseFormatted}) to Sunset (${report.sunMoonTimings.sunsetFormatted}).`}
            icon={<Sun className="w-5 h-5 text-[#D99B16] shrink-0" aria-hidden="true" />}
            periods={report.dayChoghadiya}
            available={report.durations.dayAvailable}
            unavailableReason={report.durations.dayUnavailableReason}
            spanTotalFormatted={report.durations.dayTotalFormatted}
            periodLengthFormatted={report.durations.dayPeriodFormatted}
          />

          <ChoghadiyaTableCard
            id="choghadiya-night-section"
            headingId="night-choghadiya-heading"
            eyebrow={`NIGHTTIME · ${report.dateInfo.civilWeekday.toUpperCase()} NIGHT SEQUENCE`}
            title="Night Choghadiya"
            subtitle={`Eight equal nighttime intervals from Sunset (${report.sunMoonTimings.sunsetFormatted}) to next Sunrise (${report.sunMoonTimings.nextSunriseFormatted}).`}
            icon={<Moon className="w-5 h-5 text-[#8C5A2B] shrink-0" aria-hidden="true" />}
            periods={report.nightChoghadiya}
            available={report.durations.nightAvailable}
            unavailableReason={report.durations.nightUnavailableReason}
            spanTotalFormatted={report.durations.nightTotalFormatted}
            periodLengthFormatted={report.durations.nightPeriodFormatted}
            isNight={true}
            nextDateShort={report.dateInfo.nextDateFormattedShort}
          />
        </div>

        {/* 7. CHOGHADIYA LEGEND */}
        <section
          id="choghadiya-legend-section"
          aria-labelledby="choghadiya-legend-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              CLASSIFICATION KEY · READ AT A GLANCE
            </p>
            <h2 id="choghadiya-legend-heading" className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5">
              Choghadiya Classification Legend
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CHOGHADIYA_LEGEND.map((item) => {
              const styles = getClassificationStyles(item.classification);
              return (
                <div
                  key={item.classification}
                  className={`rounded-xl border p-4 ${styles.cardBorder} ${styles.cardBg}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${styles.badge}`}>
                      {item.classification}
                    </span>
                    <span className={`text-xs font-semibold ${styles.accentText}`}>{item.members}</span>
                  </div>
                  <h3 className={`text-sm font-bold mt-2.5 ${styles.accentText}`}>{item.label}</h3>
                  <p className="text-xs text-[#4E311E] mt-1.5 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. RELATED PANCHANG PAGES */}
        <section
          id="choghadiya-related-section"
          aria-labelledby="related-panchang-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              COMPLETE VEDIC ALMANAC SUITE
            </p>
            <h2
              id="related-panchang-heading"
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

        {/* 9. TODAY & UPCOMING FESTIVALS (REUSING EXISTING FESTIVAL ENGINE / API) */}
        <section
          id="choghadiya-festivals-section"
          aria-labelledby="choghadiya-festivals-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-[#EFE0BC]">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
                AUTOMATICALLY CALCULATED FROM LUNAR TITHIS &amp; SOLAR SANKRANTIS
              </p>
              <h2
                id="choghadiya-festivals-heading"
                className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2"
              >
                <Star className="w-5 h-5 text-[#B47A1E] shrink-0" aria-hidden="true" />
                Today &amp; Upcoming Festivals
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
              {relatedPanchangItems[0] && (
                <a
                  href="/astrology/services/today-panchang"
                  onClick={(e) => {
                    e.preventDefault();
                    openAstroSubPage(relatedPanchangItems[0]);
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

        {/* 10. EDUCATIONAL CONTENT & FAQs */}
        <ChoghadiyaEducationSection />

        {/* 11. MAJOR CITIES (ALL 24 INDIAN CITIES) */}
        <section
          id="choghadiya-cities-section"
          aria-labelledby="choghadiya-major-cities-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              LOCATION-SPECIFIC SUNRISE &amp; CHOGHADIYA RECALCULATION
            </p>
            <h2
              id="choghadiya-major-cities-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5"
            >
              Choghadiya in Major Cities
            </h2>
            <p className="text-xs sm:text-sm text-[#7A5433] mt-1">
              Select any Indian city below to dynamically recalculate Sunrise, Sunset, Day Choghadiya, Night
              Choghadiya, and live active timings for its exact geographic coordinates.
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
          id="choghadiya-horoscopes-section"
          aria-labelledby="choghadiya-horoscopes-heading"
          className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
        >
          <div className="pb-4 border-b border-[#EFE0BC]">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8C5A2B]">
              DAILY RASHIFAL &amp; ZODIAC GUIDANCE
            </p>
            <h2
              id="choghadiya-horoscopes-heading"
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
    </div>
  );
};
