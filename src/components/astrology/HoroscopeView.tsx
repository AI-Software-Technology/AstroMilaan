import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ZodiacSignSlug,
  HoroscopeCategoryKey,
  HoroscopeEntryRecord
} from '../../types';
import {
  ZODIAC_SIGNS,
  ZODIAC_SIGN_MAP,
  HOROSCOPE_CATEGORY_ORDER,
  HOROSCOPE_CATEGORY_LABELS,
  HOW_TO_USE_HOROSCOPE_STEPS,
  HOROSCOPE_FAQS,
  generateHoroscopeRecord,
  shiftIsoDate
} from '../../data/horoscopeData';
import { ASSETS, INITIAL_ASTROLOGERS, INITIAL_PRODUCTS } from '../../data/mockData';
import { apiService } from '../../services/apiService';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { useZodiacImage } from './useZodiacImage';

/**
 * Distinct sign icon badge styles matching the mobile screenshot's clear sign-icon colors
 * while keeping the overall page strictly within the warm cream, gold, and warm-brown brand palette.
 */
const SIGN_BADGE_COLORS: Record<ZodiacSignSlug, string> = {
  aries: 'bg-[#7C4DFF] text-white border-[#6535E8]',
  taurus: 'bg-[#6D4C41] text-white border-[#5D4037]',
  gemini: 'bg-[#D9822B] text-white border-[#BF6E1B]',
  cancer: 'bg-[#5C6BC0] text-white border-[#4957A6]',
  leo: 'bg-[#E67E22] text-white border-[#CA6510]',
  virgo: 'bg-[#4E7D5B] text-white border-[#3D6649]',
  libra: 'bg-[#7E57C2] text-white border-[#6742AB]',
  scorpio: 'bg-[#8D4A43] text-white border-[#753933]',
  sagittarius: 'bg-[#8E44AD] text-white border-[#763394]',
  capricorn: 'bg-[#546E7A] text-white border-[#435964]',
  aquarius: 'bg-[#3F7CAC] text-white border-[#31658F]',
  pisces: 'bg-[#5E548E] text-white border-[#4B4275]'
};

const CATEGORY_ICONS: Record<HoroscopeCategoryKey, React.ReactNode> = {
  overall: (
    <svg className="w-5 h-5 text-[#B86B11]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
    </svg>
  ),
  love: (
    <svg className="w-5 h-5 text-[#B86B11]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  ),
  career: (
    <svg className="w-5 h-5 text-[#B86B11]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m-6 5h20" />
    </svg>
  ),
  money: (
    <svg className="w-5 h-5 text-[#B86B11]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6" />
    </svg>
  ),
  wellbeing: (
    <svg className="w-5 h-5 text-[#B86B11]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 3C11 3 6 7.5 6 13.5c0 2.3.8 4.4 2.1 6.1L5 22l2.4-3.1c1.7 1.3 3.8 2.1 6.1 2.1 6 0 10.5-5 10.5-11C24 6.5 21 3 17 3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 19c3-4 6-7 11-10" />
    </svg>
  )
};

export const HoroscopeView: React.FC = () => {
  const {
    horoscopeRoute,
    navigateHoroscope,
    closeHoroscopeView,
    astrologers,
    setSelectedAstrologer,
    initiateAstrologerConsultation,
    openConsultationDirectory,
    products,
    setSelectedProduct,
    addToAstroCart,
    setCurrentTab
  } = useApp();

  const { viewMode, period, dayVariant, sign, offset, dateParam } = horoscopeRoute;
  const selectedSignMeta = ZODIAC_SIGN_MAP[sign] || ZODIAC_SIGNS[0];

  // Encapsulated state & reactive mapping via useZodiacImage hook
  const { imageUrl: selectedSignImageUrl } = useZodiacImage(sign);

  // Local immediate reading generated deterministically, synced with backend SQLite API
  const [readingRecord, setReadingRecord] = useState<HoroscopeEntryRecord>(() =>
    generateHoroscopeRecord({
      sign,
      period,
      offset,
      dayVariant,
      customDate: dateParam
    })
  );
  const [isLoadingReading, setIsLoadingReading] = useState<boolean>(false);
  const [readingFetchError, setReadingFetchError] = useState<string | null>(null);

  // Right-side sliding category reading drawer (starts closed; opens when any of the 5 category cards is clicked)
  const [activeDrawerCategory, setActiveDrawerCategory] = useState<HoroscopeCategoryKey | null>(null);

  // FAQ Accordion State — first question expanded by default to match the screenshot
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({
    [HOROSCOPE_FAQS[0]?.id || 'faq_sun_vs_moon']: true
  });

  // Refs for smooth navigation & carousels
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const astroCarouselRef = useRef<HTMLDivElement | null>(null);
  const prodCarouselRef = useRef<HTMLDivElement | null>(null);
  const readingCardRef = useRef<HTMLElement | null>(null);
  const allSignsSectionRef = useRef<HTMLElement | null>(null);

  const [astroPageIndex, setAstroPageIndex] = useState<number>(0);
  const [prodPageIndex, setProdPageIndex] = useState<number>(0);

  const fetchHoroscopeFromApi = (params: {
    sign: ZodiacSignSlug;
    period: typeof period;
    dayVariant: typeof dayVariant;
    offset: number;
    dateParam?: string;
  }) => {
    const immediate = generateHoroscopeRecord({
      sign: params.sign,
      period: params.period,
      offset: params.offset,
      dayVariant: params.dayVariant,
      customDate: params.dateParam
    });
    setReadingRecord(immediate);
    setIsLoadingReading(true);
    setReadingFetchError(null);

    let isMounted = true;
    apiService
      .getHoroscope({
        sign: params.sign,
        period: params.period,
        dayVariant: params.period === 'daily' ? params.dayVariant : undefined,
        offset: params.offset,
        date: params.dateParam
      })
      .then(res => {
        if (isMounted && res?.horoscope) {
          setReadingRecord(res.horoscope);
        }
      })
      .catch(() => {
        // Fallback deterministic IST engine is already active
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingReading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  };

  // Sync reading when sign, period, dayVariant, offset, or dateParam changes
  useEffect(() => {
    return fetchHoroscopeFromApi({ sign, period, dayVariant, offset, dateParam });
  }, [sign, period, dayVariant, offset, dateParam]);

  // If route is `/astrology/horoscope/signs`, scroll smoothly to the All 12 Zodiac Signs section
  useEffect(() => {
    if (viewMode === 'signs' && allSignsSectionRef.current) {
      allSignsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [viewMode]);

  const prevCategoryKey = useMemo<HoroscopeCategoryKey>(() => {
    const current = activeDrawerCategory || 'overall';
    const idx = HOROSCOPE_CATEGORY_ORDER.indexOf(current);
    const prevIdx = idx > 0 ? idx - 1 : HOROSCOPE_CATEGORY_ORDER.length - 1;
    return HOROSCOPE_CATEGORY_ORDER[prevIdx];
  }, [activeDrawerCategory]);

  const nextCategoryKey = useMemo<HoroscopeCategoryKey>(() => {
    const current = activeDrawerCategory || 'overall';
    const idx = HOROSCOPE_CATEGORY_ORDER.indexOf(current);
    const nextIdx = idx < HOROSCOPE_CATEGORY_ORDER.length - 1 ? idx + 1 : 0;
    return HOROSCOPE_CATEGORY_ORDER[nextIdx];
  }, [activeDrawerCategory]);

  // Escape & Left/Right arrow key handler for Right-Side Category Drawer
  useEffect(() => {
    if (!activeDrawerCategory) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveDrawerCategory(null);
      } else if (e.key === 'ArrowRight') {
        setActiveDrawerCategory(nextCategoryKey);
      } else if (e.key === 'ArrowLeft') {
        setActiveDrawerCategory(prevCategoryKey);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDrawerCategory, nextCategoryKey, prevCategoryKey]);

  /**
   * 15 Featured Astrologers — combines live astrologers with initial 15 scholars
   */
  const horoscopeAstrologers = useMemo(() => {
    const byId = new Map<string, (typeof INITIAL_ASTROLOGERS)[0]>();
    for (const base of INITIAL_ASTROLOGERS) {
      byId.set(base.id, base);
    }
    for (const live of astrologers) {
      const fallback = byId.get(live.id);
      if (fallback) {
        byId.set(live.id, {
          ...fallback,
          ...live,
          photoUrl: live.photoUrl || fallback.photoUrl
        });
      } else {
        byId.set(live.id, live);
      }
    }
    return Array.from(byId.values()).slice(0, 15);
  }, [astrologers]);

  /**
   * 15 Astrology Store Products — prioritizes products matching the selected sign first
   */
  const astrologyProducts = useMemo(() => {
    const baseAstro = INITIAL_PRODUCTS.filter(p => p.storeType === 'astrology');
    const byId = new Map<string, (typeof INITIAL_PRODUCTS)[0]>();

    for (const base of baseAstro) {
      byId.set(base.id, base);
    }
    for (const live of products) {
      if (live.storeType !== 'astrology') continue;
      const fallback = byId.get(live.id);
      if (fallback) {
        byId.set(live.id, {
          ...fallback,
          ...live,
          photoUrl: fallback.photoUrl || live.photoUrl,
          zodiacSigns: live.zodiacSigns || fallback.zodiacSigns
        });
      } else {
        byId.set(live.id, live);
      }
    }

    const allItems = Array.from(byId.values());
    const matchingSign = allItems.filter(p => p.zodiacSigns?.includes(sign));
    const others = allItems.filter(p => !p.zodiacSigns?.includes(sign));
    return [...matchingSign, ...others].slice(0, 15);
  }, [products, sign]);

  // Carousel scroll helpers
  const scrollCarousel = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'prev' | 'next',
    setPage: React.Dispatch<React.SetStateAction<number>>,
    maxPages: number
  ) => {
    const el = ref.current;
    if (!el) return;
    const scrollAmount = Math.max(el.clientWidth * 0.85, 280);
    const nextScrollLeft =
      direction === 'next' ? el.scrollLeft + scrollAmount : el.scrollLeft - scrollAmount;
    el.scrollTo({ left: nextScrollLeft, behavior: 'smooth' });
    setPage(prev => {
      if (direction === 'next') return Math.min(prev + 1, maxPages - 1);
      return Math.max(prev - 1, 0);
    });
  };

  const jumpCarouselToPage = (
    ref: React.RefObject<HTMLDivElement | null>,
    pageIdx: number,
    setPage: React.Dispatch<React.SetStateAction<number>>,
    maxPages: number
  ) => {
    const el = ref.current;
    if (!el) return;
    const maxScroll = Math.max(el.scrollWidth - el.clientWidth, 0);
    const targetLeft = maxPages > 1 ? (pageIdx / (maxPages - 1)) * maxScroll : 0;
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setPage(pageIdx);
  };

  const handleCarouselScrollUpdate = (
    e: React.UIEvent<HTMLDivElement>,
    setPage: React.Dispatch<React.SetStateAction<number>>,
    maxPages: number
  ) => {
    const el = e.currentTarget;
    const maxScroll = Math.max(el.scrollWidth - el.clientWidth, 1);
    const ratio = el.scrollLeft / maxScroll;
    const computedPage = Math.min(maxPages - 1, Math.max(0, Math.round(ratio * (maxPages - 1))));
    setPage(computedPage);
  };

  // Dynamic Hero Heading & Subtitle
  const pageTitle = useMemo(() => {
    if (viewMode === 'signs') return 'All 12 Zodiac Signs';
    if (period === 'daily') {
      if (dayVariant === 'yesterday' || offset === -1) return 'Yesterday’s Horoscope';
      if (dayVariant === 'tomorrow' || offset === 1) return 'Tomorrow’s Horoscope';
      return 'Daily Horoscope';
    }
    if (period === 'weekly') return 'Weekly Horoscope';
    if (period === 'monthly') return 'Monthly Horoscope';
    return 'Yearly Horoscope';
  }, [viewMode, period, dayVariant, offset]);

  const pageSubtitle = useMemo(() => {
    if (period === 'weekly') {
      return 'Discover what the stars have in store for your week ahead. Explore thoughtful Vedic and planetary transit guidance across love, career, money, and personal wellbeing.';
    }
    if (period === 'monthly') {
      return 'Discover what the stars have in store for your month ahead. Explore thoughtful Vedic and planetary transit guidance across love, career, money, and personal wellbeing.';
    }
    if (period === 'yearly') {
      return 'Discover what the stars have in store for your year ahead. Explore thoughtful Vedic and planetary transit guidance across love, career, money, and personal wellbeing.';
    }
    return 'Discover what the stars have in store for you today. Explore thoughtful Vedic and planetary transit guidance across love, career, money, and personal wellbeing.';
  }, [period]);

  // Handle custom date input selection
  const handleCustomDatePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pickedIso = e.target.value;
    if (!pickedIso) return;
    const effectiveToday = readingRecord.effectiveTodayIst;
    const yesterdayIso = shiftIsoDate(effectiveToday, -1);
    const tomorrowIso = shiftIsoDate(effectiveToday, 1);

    if (pickedIso === effectiveToday) {
      navigateHoroscope(
        { viewMode: 'reading', period: 'daily', dayVariant: 'today', offset: 0, dateParam: undefined },
        { preserveScroll: true }
      );
    } else if (pickedIso === yesterdayIso) {
      navigateHoroscope(
        { viewMode: 'reading', period: 'daily', dayVariant: 'yesterday', offset: -1, dateParam: undefined },
        { preserveScroll: true }
      );
    } else if (pickedIso === tomorrowIso) {
      navigateHoroscope(
        { viewMode: 'reading', period: 'daily', dayVariant: 'tomorrow', offset: 1, dateParam: undefined },
        { preserveScroll: true }
      );
    } else {
      navigateHoroscope(
        { viewMode: 'reading', period: 'daily', dayVariant: 'today', offset: 0, dateParam: pickedIso },
        { preserveScroll: true }
      );
    }
  };

  const astroCarouselPages = 8;
  const prodCarouselPages = 8;

  const toggleFaq = (id: string) => {
    setOpenFaqIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#3A2010] relative overflow-x-hidden">
      {/* ============================================================ */}
      {/* 2. BREADCRUMB BAR + QUICK PERIOD PILLS                       */}
      {/* ============================================================ */}
      <div className="bg-[#FFF9EB] border-b border-[#EED394]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-[#6E4720]">
            <button
              type="button"
              onClick={() => {
                closeHoroscopeView();
                setCurrentTab('astro_home');
              }}
              className="hover:text-[#85420E] font-medium cursor-pointer"
            >
              Astrology Home
            </button>
            <span aria-hidden="true" className="text-[#C89D54]">›</span>
            <button
              type="button"
              onClick={() =>
                navigateHoroscope({
                  viewMode: 'reading',
                  period: 'daily',
                  dayVariant: 'today',
                  offset: 0,
                  dateParam: undefined
                })
              }
              className="hover:text-[#85420E] font-medium cursor-pointer"
            >
              Horoscope
            </button>
            <span aria-hidden="true" className="text-[#C89D54]">›</span>
            <span className="font-bold text-[#5A2309]">
              {pageTitle} ({selectedSignMeta.name})
            </span>
          </nav>

          {/* Period Quick Switcher Pills */}
          <div className="flex items-center flex-wrap gap-1">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'yearly', label: 'Yearly' }
              ] as const
            ).map(tab => {
              const isTabActive = viewMode === 'reading' && period === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    navigateHoroscope(
                      {
                        viewMode: 'reading',
                        period: tab.id,
                        dayVariant: 'today',
                        offset: 0,
                        dateParam: undefined
                      },
                      { preserveScroll: true }
                    )
                  }
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    isTabActive
                      ? 'bg-[#FFC43D] text-[#4A1C06] shadow-2xs'
                      : 'bg-[#FFFDF8] hover:bg-[#FFF3D1] text-[#6E3B16] border border-[#EED394]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                navigateHoroscope({
                  viewMode: 'signs'
                })
              }
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                viewMode === 'signs'
                  ? 'bg-[#FFC43D] text-[#4A1C06] shadow-2xs'
                  : 'bg-[#FFFDF8] hover:bg-[#FFF3D1] text-[#6E3B16] border border-[#EED394]'
              }`}
            >
              All 12 Signs
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 sm:space-y-10">
        {/* ============================================================ */}
        {/* 3. HOROSCOPE HERO CARD                                       */}
        {/* ============================================================ */}
        <section
          aria-label="Horoscope Hero"
          className="relative rounded-3xl bg-gradient-to-br from-[#FFF9EA] via-[#FFF4D4] to-[#FCE5ED]/25 border border-[#EBC97E] p-5 sm:p-7 lg:p-8 shadow-xs overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Content */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#4A1C06] tracking-tight leading-tight">
                  {pageTitle}
                </h1>
                {(period !== 'daily' || viewMode === 'signs' || dateParam || offset < -1 || offset > 1) && (
                  <button
                    type="button"
                    onClick={() =>
                      navigateHoroscope({
                        viewMode: 'reading',
                        period: 'daily',
                        dayVariant: 'today',
                        offset: 0,
                        dateParam: undefined
                      })
                    }
                    className="text-[11px] font-bold text-[#85420E] bg-[#FFFDF8] hover:bg-[#FFC43D]/40 border border-[#D99B26] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    ← Back to Today’s Daily Horoscope
                  </button>
                )}
              </div>

              <p className="text-xs sm:text-sm text-[#5C4433] max-w-2xl leading-relaxed">
                {pageSubtitle}
              </p>

              {/* Date Navigator + Yesterday / Today / Tomorrow Controls */}
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                {period === 'daily' ? (
                  <>
                    {/* Date Stepper & Date Picker Pill */}
                    <div className="inline-flex items-center rounded-xl bg-[#FFFDF9] border border-[#E5C170] p-1 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => {
                          const nextOffset = offset - 1;
                          navigateHoroscope(
                            {
                              viewMode: 'reading',
                              period: 'daily',
                              offset: nextOffset,
                              dayVariant:
                                nextOffset === -1
                                  ? 'yesterday'
                                  : nextOffset === 0
                                  ? 'today'
                                  : nextOffset === 1
                                  ? 'tomorrow'
                                  : 'today',
                              dateParam: undefined
                            },
                            { preserveScroll: true }
                          );
                        }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7A3E10] hover:bg-[#FFF3D1] transition-colors cursor-pointer font-bold text-sm"
                        aria-label="Previous Date"
                      >
                        ‹
                      </button>

                      <div className="relative px-2.5 py-1 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            if (dateInputRef.current) {
                              if (typeof dateInputRef.current.showPicker === 'function') {
                                try {
                                  dateInputRef.current.showPicker();
                                  return;
                                } catch {
                                  // Fallback to focus/click
                                }
                              }
                              dateInputRef.current.focus();
                              dateInputRef.current.click();
                            }
                          }}
                          className="text-xs font-bold text-[#4A1C06] hover:text-[#85420E] cursor-pointer whitespace-nowrap"
                          title="Select specific date"
                        >
                          {readingRecord.displayDateLabel}
                        </button>
                        <input
                          ref={dateInputRef}
                          type="date"
                          value={readingRecord.startDate}
                          onChange={handleCustomDatePick}
                          aria-label="Pick horoscope date"
                          className="sr-only"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const nextOffset = offset + 1;
                          navigateHoroscope(
                            {
                              viewMode: 'reading',
                              period: 'daily',
                              offset: nextOffset,
                              dayVariant:
                                nextOffset === -1
                                  ? 'yesterday'
                                  : nextOffset === 0
                                  ? 'today'
                                  : nextOffset === 1
                                  ? 'tomorrow'
                                  : 'today',
                              dateParam: undefined
                            },
                            { preserveScroll: true }
                          );
                        }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7A3E10] hover:bg-[#FFF3D1] transition-colors cursor-pointer font-bold text-sm"
                        aria-label="Next Date"
                      >
                        ›
                      </button>
                    </div>

                    {/* Yesterday / Today / Tomorrow Quick Buttons */}
                    <div
                      role="group"
                      aria-label="Daily Horoscope Period Switcher"
                      className="inline-flex items-center rounded-xl bg-[#FFFDF9] border border-[#E5C170] p-1 gap-1 shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          navigateHoroscope(
                            {
                              viewMode: 'reading',
                              period: 'daily',
                              dayVariant: 'yesterday',
                              offset: -1,
                              dateParam: undefined
                            },
                            { preserveScroll: true }
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          !dateParam && (dayVariant === 'yesterday' || offset === -1)
                            ? 'bg-[#FFC43D] text-[#4A1C06] shadow-2xs'
                            : 'text-[#6E3B16] hover:bg-[#FFF6DF]'
                        }`}
                      >
                        Yesterday
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigateHoroscope(
                            {
                              viewMode: 'reading',
                              period: 'daily',
                              dayVariant: 'today',
                              offset: 0,
                              dateParam: undefined
                            },
                            { preserveScroll: true }
                          )
                        }
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          !dateParam &&
                          offset === 0 &&
                          dayVariant !== 'yesterday' &&
                          dayVariant !== 'tomorrow'
                            ? 'bg-[#FFC43D] text-[#4A1C06] shadow-2xs'
                            : 'text-[#6E3B16] hover:bg-[#FFF6DF]'
                        }`}
                      >
                        Today
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigateHoroscope(
                            {
                              viewMode: 'reading',
                              period: 'daily',
                              dayVariant: 'tomorrow',
                              offset: 1,
                              dateParam: undefined
                            },
                            { preserveScroll: true }
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          !dateParam && (dayVariant === 'tomorrow' || offset === 1)
                            ? 'bg-[#FFC43D] text-[#4A1C06] shadow-2xs'
                            : 'text-[#6E3B16] hover:bg-[#FFF6DF]'
                        }`}
                      >
                        Tomorrow
                      </button>
                    </div>
                  </>
                ) : (
                  /* Period Stepper for Weekly / Monthly / Yearly */
                  <div className="inline-flex items-center flex-wrap gap-2">
                    <div
                      role="group"
                      aria-label="Horoscope Period Window Switcher"
                      className="inline-flex items-center rounded-xl bg-[#FFFDF9] border border-[#E5C170] p-1 shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          navigateHoroscope({ viewMode: 'reading', offset: offset - 1 }, { preserveScroll: true })
                        }
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#6E260E] hover:bg-[#FFF6DF] cursor-pointer"
                      >
                        ‹ Previous
                      </button>
                      <span className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#FFC43D] text-[#4A1C06] shadow-2xs">
                        {readingRecord.displayDateLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigateHoroscope({ viewMode: 'reading', offset: offset + 1 }, { preserveScroll: true })
                        }
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#6E260E] hover:bg-[#FFF6DF] cursor-pointer"
                      >
                        Next ›
                      </button>
                    </div>

                    {offset !== 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          navigateHoroscope({ viewMode: 'reading', offset: 0 }, { preserveScroll: true })
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#FFFDF9] border border-[#E5C170] text-xs font-bold text-[#85420E] hover:bg-[#FFF6DF] cursor-pointer"
                      >
                        Current {period.charAt(0).toUpperCase() + period.slice(1)}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* IST Cycle & Rollover Caption */}
              <p className="text-[11px] font-medium text-[#7A5230] flex items-center flex-wrap gap-1.5">
                <span className="text-[#C87D16]">✦</span>
                <span>
                  Asia/Kolkata (IST) Cycle · Daily Rollover at {readingRecord.publishTimeIst} AM IST · Sample Astrological Guidance
                </span>
              </p>
            </div>

            {/* Right Celestial Sun & Moon Emblem */}
            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <div className="w-40 h-40 sm:w-48 sm:h-48 lg:w-52 lg:h-52 rounded-full bg-gradient-to-b from-[#FFFDF9] to-[#FFF1C2] border-2 border-[#E5C170] shadow-md flex items-center justify-center p-2.5 overflow-hidden">
                <img
                  src={ASSETS.horoscopeSunMoonHero}
                  alt="Celestial Golden Sun and Crescent Moon"
                  className="w-full h-full object-contain rounded-full select-none pointer-events-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 4. “SELECT YOUR ZODIAC SIGN” SELECTOR                        */}
        {/* ============================================================ */}
        <section aria-label="Select Your Zodiac Sign" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#4A1C06]">
              Select Your Zodiac Sign
            </h2>
            <button
              type="button"
              onClick={() => {
                navigateHoroscope({ viewMode: 'signs' });
                allSignsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="text-xs font-bold text-[#85420E] hover:text-[#5A2309] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All 12 Sign Profiles</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div
            role="radiogroup"
            aria-label="Zodiac Signs"
            className="grid grid-cols-6 lg:grid-cols-12 gap-2 sm:gap-2.5"
          >
            {ZODIAC_SIGNS.map(z => {
              const isSelected = z.slug === sign;
              return (
                <button
                  key={z.slug}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() =>
                    navigateHoroscope(
                      {
                        viewMode: 'reading',
                        sign: z.slug
                      },
                      { preserveScroll: true }
                    )
                  }
                  className={`group rounded-2xl p-2 sm:p-2.5 border text-center transition-all cursor-pointer flex flex-col items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85420E] ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#FFE699] to-[#FFC43D] border-[#C87D16] shadow-xs'
                      : 'bg-[#FFFDF9] hover:bg-[#FFF6DF] border-[#EED394]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center text-base sm:text-lg font-bold shadow-2xs transition-transform group-hover:scale-105 ${
                      SIGN_BADGE_COLORS[z.slug]
                    }`}
                  >
                    <span aria-hidden="true">{z.glyph}</span>
                  </div>
                  <div className="mt-1.5">
                    <span
                      className={`block text-[11px] sm:text-xs leading-tight ${
                        isSelected ? 'font-extrabold text-[#3A1505]' : 'font-bold text-[#4A1C06]'
                      }`}
                    >
                      {z.name}
                    </span>
                    <span className="block text-[9px] sm:text-[10px] text-[#7A5230] leading-tight mt-0.5">
                      {z.dateRange.replace('–', '-')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 5, 6, 7. SELECTED SIGN SUMMARY + OVERVIEW + 5 CATEGORY CARDS */}
        {/* ============================================================ */}
        <section
          ref={readingCardRef}
          aria-label={`${selectedSignMeta.name} Horoscope Reading`}
          className="rounded-3xl bg-[#FFFDF9] border border-[#EED394] p-4 sm:p-6 lg:p-7 shadow-xs"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ======================================================== */}
            {/* 5. SELECTED ZODIAC SIGN SUMMARY CARD (Left 4 cols)       */}
            {/* ======================================================== */}
            <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-[#FFF9EB] via-[#FFF5D6] to-[#FFFDF8] border border-[#E5C170] p-4 sm:p-5 flex flex-col items-center text-center">
              {/* Framed Zodiac Illustration */}
              <div className="relative w-full max-w-[210px] aspect-square rounded-2xl bg-[#FFFDF9] border border-[#EED394] p-3 flex items-center justify-center overflow-hidden shadow-2xs">
                <img
                  src={selectedSignImageUrl}
                  alt={`${selectedSignMeta.name} Zodiac Illustration`}
                  className="w-full h-full object-contain select-none"
                />
              </div>

              {/* Sanskrit Rashi & Element Pill */}
              <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FFFDF9] border border-[#E5C170] text-[11px] font-bold text-[#7A3E10]">
                <span aria-hidden="true">{selectedSignMeta.glyph}</span>
                <span>
                  {selectedSignMeta.sanskritName} • {selectedSignMeta.element} Sign
                </span>
              </span>

              {/* Sign Name & Date Range */}
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06]">
                {selectedSignMeta.name}
              </h2>
              <p className="text-xs font-medium text-[#7A5230]">
                {selectedSignMeta.dateRange}
              </p>

              {/* Trait Chips */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                {selectedSignMeta.traits.map(trait => (
                  <span
                    key={trait}
                    className="px-2.5 py-0.5 rounded-full bg-[#FFFDF9] border border-[#E5C170] text-[11px] font-semibold text-[#5A2309]"
                  >
                    {trait}
                  </span>
                ))}
              </div>

              {/* 3 Labelled Metadata Rows: Lucky Color, Lucky Number, Ruling Planet */}
              <div className="w-full mt-4 space-y-2 text-xs">
                <div className="rounded-xl bg-[#FFFDF9] border border-[#EED394] px-3.5 py-2 flex items-center justify-between">
                  <span className="text-[#7A5230] font-medium">Lucky Color</span>
                  <span className="font-bold text-[#4A1C06]">{readingRecord.luckyColor}</span>
                </div>
                <div className="rounded-xl bg-[#FFFDF9] border border-[#EED394] px-3.5 py-2 flex items-center justify-between">
                  <span className="text-[#7A5230] font-medium">Lucky Number</span>
                  <span className="font-bold text-[#4A1C06]">{readingRecord.luckyNumber}</span>
                </div>
                <div className="rounded-xl bg-[#FFFDF9] border border-[#EED394] px-3.5 py-2 flex items-center justify-between">
                  <span className="text-[#7A5230] font-medium">Ruling Planet</span>
                  <span className="font-bold text-[#4A1C06]">{selectedSignMeta.rulingPlanet}</span>
                </div>
              </div>

              <p className="mt-3 text-[10px] text-[#8C6747] italic">
                Sample astrological indicators for reflective guidance
              </p>
            </div>

            {/* ======================================================== */}
            {/* 6 & 7. SELECTED SIGN HEADING, OVERVIEW & 5 CATEGORY CARDS */}
            {/* ======================================================== */}
            <div className="lg:col-span-8 space-y-5">
              {/* 6. Selected Sign's Horoscope Heading, Date Chip & Overview */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0D89A]">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#85420E]">
                      {period === 'daily'
                        ? dayVariant === 'tomorrow' || offset === 1
                          ? 'TOMORROW’S TRANSIT FORECAST'
                          : dayVariant === 'yesterday' || offset === -1
                          ? 'YESTERDAY’S TRANSIT REFLECTION'
                          : 'TODAY’S TRANSIT FORECAST'
                        : `${period.toUpperCase()} TRANSIT FORECAST`}
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06] mt-0.5">
                      {selectedSignMeta.name} {pageTitle}
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#E5C170] text-xs font-bold text-[#5A2309]">
                    <span className="text-[#C87D16]">📅</span>
                    <span>{readingRecord.displayDateLabel}</span>
                  </span>
                </div>

                {/* Loading / Error / Retry Feedback */}
                {readingFetchError && (
                  <div className="mt-3 rounded-xl bg-[#FFF6DF] border border-[#D99B26] px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-[#5A2309]">
                    <span>{readingFetchError}</span>
                    <button
                      type="button"
                      onClick={() => fetchHoroscopeFromApi({ sign, period, dayVariant, offset, dateParam })}
                      className="px-2.5 py-1 rounded-lg bg-[#FFC43D] text-[#4A1C06] font-bold cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Overview Box */}
                <div className="mt-3.5 rounded-2xl bg-[#FFF9EB] border border-[#EED394] border-l-4 border-l-[#D48817] p-4 sm:p-5">
                  <p className="text-xs sm:text-sm text-[#3A2010] leading-relaxed">
                    {readingRecord.overview}
                  </p>
                  {isLoadingReading && (
                    <p className="text-[11px] text-[#85420E] mt-1.5 font-medium">
                      Syncing planetary transit window…
                    </p>
                  )}
                </div>
              </div>

              {/* 7. Five Category Reading Cards (2-column grid with Wellbeing on bottom-left) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A3E10]">
                    Click any category to read full detailed guidance
                  </span>
                  <span className="text-[11px] font-semibold text-[#85420E]">
                    5 Life Areas
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                  {HOROSCOPE_CATEGORY_ORDER.map(catKey => {
                    const cat = readingRecord.categories[catKey];
                    const isActiveCat = activeDrawerCategory === catKey;

                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setActiveDrawerCategory(catKey)}
                        className={`group relative text-left rounded-2xl p-3.5 sm:p-4 border transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85420E] ${
                          isActiveCat
                            ? 'bg-[#FFF6DF] border-[#C87D16] shadow-xs'
                            : 'bg-[#FFFDF9] hover:bg-[#FFF9EB] border-[#EED394] hover:border-[#D48817]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FFF2CE] border border-[#ECC671] flex items-center justify-center shrink-0">
                                {CATEGORY_ICONS[catKey]}
                              </div>
                              <h3 className="font-serif text-sm sm:text-base font-bold text-[#4A1C06]">
                                {cat.title}
                              </h3>
                            </div>

                            <span
                              className="w-6 h-6 rounded-full bg-[#FFF6DF] group-hover:bg-[#FFC43D] border border-[#E5C170] flex items-center justify-center text-xs font-bold text-[#6E260E] transition-colors shrink-0"
                              aria-hidden="true"
                            >
                              →
                            </span>
                          </div>

                          <p className="mt-2 text-[11px] sm:text-xs text-[#5C4433] leading-relaxed line-clamp-3">
                            {cat.preview}
                          </p>
                        </div>

                        <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#B86B11] group-hover:text-[#85420E]">
                          <span>Read {cat.title} reading</span>
                          <span aria-hidden="true">›</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 8. “EXPLORE MORE HOROSCOPES” CARDS                           */}
        {/* ============================================================ */}
        <section aria-label="Explore More Horoscopes" className="space-y-5 pt-1">
          <div className="text-center max-w-2xl mx-auto px-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06]">
              Explore More Horoscopes
            </h2>
            <p className="text-xs sm:text-sm text-[#5C4433] mt-1 leading-relaxed">
              Get deeper insights into your journey. Explore weekly, monthly, and yearly forecasts for{' '}
              <strong className="text-[#4A1C06]">{selectedSignMeta.name}</strong> to plan ahead with clarity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {/* Weekly Horoscope Card */}
            <div
              onClick={() => {
                navigateHoroscope({
                  viewMode: 'reading',
                  period: 'weekly',
                  offset: 0,
                  dateParam: undefined
                });
                readingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`rounded-2xl p-5 sm:p-6 text-center border transition-all cursor-pointer flex flex-col items-center justify-between ${
                period === 'weekly'
                  ? 'bg-[#FFF6DF] border-[#D48817] shadow-sm'
                  : 'bg-[#FFFDF9] border-[#EED394] hover:border-[#D48817] shadow-2xs'
              }`}
            >
              <div className="flex flex-col items-center">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF3D1] border border-[#ECC671] flex items-center justify-center text-[#B86B11] mb-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <rect x="3" y="4" width="18" height="17" rx="2" />
                    <path strokeLinecap="round" d="M16 2v4M8 2v4M3 9h18" />
                  </svg>
                </div>
                <h3 className="font-serif text-lg font-bold text-[#4A1C06]">Weekly Horoscope</h3>
                <p className="text-xs text-[#5C4433] mt-1.5 leading-relaxed">
                  A closer look at your seven-day cycle ahead across love, career, finances, and vitality.
                </p>
              </div>

              <span className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF6DF] border border-[#E5C170] text-xs font-bold text-[#6E260E]">
                <span>View Weekly Horoscope</span>
                <span aria-hidden="true">→</span>
              </span>
            </div>

            {/* Monthly Horoscope Card */}
            <div
              onClick={() => {
                navigateHoroscope({
                  viewMode: 'reading',
                  period: 'monthly',
                  offset: 0,
                  dateParam: undefined
                });
                readingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`rounded-2xl p-5 sm:p-6 text-center border transition-all cursor-pointer flex flex-col items-center justify-between ${
                period === 'monthly'
                  ? 'bg-[#FFF6DF] border-[#D48817] shadow-sm'
                  : 'bg-[#FFFDF9] border-[#EED394] hover:border-[#D48817] shadow-2xs'
              }`}
            >
              <div className="flex flex-col items-center">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF3D1] border border-[#ECC671] flex items-center justify-center text-[#B86B11] mb-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                  </svg>
                </div>
                <h3 className="font-serif text-lg font-bold text-[#4A1C06]">Monthly Horoscope</h3>
                <p className="text-xs text-[#5C4433] mt-1.5 leading-relaxed">
                  Understand the bigger picture with full solar-month planetary transit guidance for your sign.
                </p>
              </div>

              <span className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF6DF] border border-[#E5C170] text-xs font-bold text-[#6E260E]">
                <span>View Monthly Horoscope</span>
                <span aria-hidden="true">→</span>
              </span>
            </div>

            {/* Yearly Horoscope Card */}
            <div
              onClick={() => {
                navigateHoroscope({
                  viewMode: 'reading',
                  period: 'yearly',
                  offset: 0,
                  dateParam: undefined
                });
                readingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`rounded-2xl p-5 sm:p-6 text-center border transition-all cursor-pointer flex flex-col items-center justify-between ${
                period === 'yearly'
                  ? 'bg-[#FFF6DF] border-[#D48817] shadow-sm'
                  : 'bg-[#FFFDF9] border-[#EED394] hover:border-[#D48817] shadow-2xs'
              }`}
            >
              <div className="flex flex-col items-center">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF3D1] border border-[#ECC671] flex items-center justify-center text-[#B86B11] mb-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="4" />
                    <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
                  </svg>
                </div>
                <h3 className="font-serif text-lg font-bold text-[#4A1C06]">Yearly Horoscope</h3>
                <p className="text-xs text-[#5C4433] mt-1.5 leading-relaxed">
                  Plan your year with major Jupiter, Saturn, and Rahu-Ketu transit insights for {selectedSignMeta.name}.
                </p>
              </div>

              <span className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF6DF] border border-[#E5C170] text-xs font-bold text-[#6E260E]">
                <span>View Yearly Horoscope</span>
                <span aria-hidden="true">→</span>
              </span>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 9. “FEATURED ASTROLOGERS” CAROUSEL (15 ASTROLOGERS)          */}
        {/* ============================================================ */}
        <section
          aria-label="Featured Astrologers"
          className="relative rounded-3xl bg-[#FFFDF9] border border-[#EED394] p-5 sm:p-6 lg:p-7 shadow-2xs"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06]">
                Featured Astrologers
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4433] mt-0.5">
                Connect with verified Vedic scholars for 1-on-1 birth chart & transit guidance.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-[#7A5230] font-semibold">
                {horoscopeAstrologers.length} astrologers
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCarousel(astroCarouselRef, 'prev', setAstroPageIndex, astroCarouselPages)}
                  className="w-8 h-8 rounded-full bg-[#FFF9EB] hover:bg-[#FFC43D]/40 border border-[#E5C170] text-[#5A2309] flex items-center justify-center font-bold cursor-pointer"
                  aria-label="Previous Astrologers"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel(astroCarouselRef, 'next', setAstroPageIndex, astroCarouselPages)}
                  className="w-8 h-8 rounded-full bg-[#FFF9EB] hover:bg-[#FFC43D]/40 border border-[#E5C170] text-[#5A2309] flex items-center justify-center font-bold cursor-pointer"
                  aria-label="Next Astrologers"
                >
                  ›
                </button>
              </div>
              <button
                type="button"
                onClick={() => openConsultationDirectory('all')}
                className="font-bold text-[#85420E] hover:text-[#4A1C06] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View all</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          <div
            ref={astroCarouselRef}
            onScroll={e => handleCarouselScrollUpdate(e, setAstroPageIndex, astroCarouselPages)}
            className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {horoscopeAstrologers.map(astro => {
              const status = astro.availabilityStatus || (astro.isOnline ? 'online' : 'offline');
              const isBusy = status === 'busy';
              const isOffline = status === 'offline';
              const badgeLabel = isBusy ? 'Busy' : isOffline ? 'Offline' : 'Online';
              const badgeDotClass = isBusy
                ? 'bg-amber-500'
                : isOffline
                ? 'bg-neutral-400'
                : 'bg-emerald-600';
              const badgeTextClass = isBusy
                ? 'text-amber-900'
                : isOffline
                ? 'text-neutral-700'
                : 'text-emerald-900';

              return (
                <div
                  key={astro.id}
                  className="snap-start shrink-0 w-[250px] sm:w-[260px] rounded-2xl bg-[#FFFBF2] border border-[#EED394] hover:border-[#D48817] p-3.5 flex flex-col justify-between transition-all shadow-2xs"
                >
                  <div>
                    <div
                      onClick={() => setSelectedAstrologer(astro)}
                      className="relative h-40 w-full rounded-xl overflow-hidden bg-[#FFF6DF] cursor-pointer group"
                    >
                      <ImageWithFallback
                        src={astro.photoUrl}
                        alt={astro.name}
                        fallbackTitle={astro.name}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[10px] font-bold shadow-2xs ${badgeTextClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badgeDotClass}`} />
                        <span>{badgeLabel}</span>
                      </span>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-[#3A1807]/85 text-[#FFF6DF] text-[10px] font-semibold">
                        {astro.experienceYears} yrs exp
                      </span>
                    </div>

                    <div className="mt-3 space-y-1">
                      <button
                        type="button"
                        onClick={() => setSelectedAstrologer(astro)}
                        className="block text-left font-serif font-bold text-base text-[#4A1C06] hover:underline cursor-pointer truncate w-full"
                      >
                        {astro.name}
                      </button>
                      <p className="text-xs text-[#7A5230] truncate">
                        {astro.title}
                      </p>
                      <p className="text-[11px] text-[#85420E] truncate font-medium">
                        {astro.expertise.slice(0, 2).join(' • ')}
                      </p>

                      <div className="pt-1 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1">
                          <span className="text-[#D48817]">★</span>
                          <span className="font-bold text-[#4A1C06]">{astro.rating.toFixed(2)}</span>
                          <span className="text-[11px] text-[#7A5230]">({astro.reviewsCount})</span>
                        </span>
                        <span className="text-[11px] text-[#7A5230]">
                          {astro.languages.slice(0, 2).join(', ')}
                        </span>
                      </div>

                      <div className="pt-1.5 flex items-center justify-between text-xs border-t border-[#F0D89A]/70">
                        <span className="text-[#5C4433]">
                          Chat: <strong className="text-[#4A1C06]">₹{astro.chatRatePerMinute}/m</strong>
                        </span>
                        <span className="text-[#5C4433]">
                          Call: <strong className="text-[#4A1C06]">₹{astro.videoRatePerMinute}/m</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => initiateAstrologerConsultation(astro, 'chat')}
                      className="py-2 px-3 rounded-xl text-xs font-bold bg-[#FFC43D] hover:bg-[#F2B32E] text-[#4A1C06] border border-[#D48817] transition-colors cursor-pointer"
                    >
                      💬 Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => initiateAstrologerConsultation(astro, 'call')}
                      className="py-2 px-3 rounded-xl text-xs font-bold bg-[#FFFDF9] hover:bg-[#FFF3D1] text-[#5A2309] border border-[#D99B26] transition-colors cursor-pointer"
                    >
                      📞 Call
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Dots */}
          <div className="mt-4 flex items-center justify-center gap-1.5" role="tablist" aria-label="Astrologer Carousel Pages">
            {Array.from({ length: astroCarouselPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => jumpCarouselToPage(astroCarouselRef, idx, setAstroPageIndex, astroCarouselPages)}
                aria-label={`Astrologer page ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  astroPageIndex === idx ? 'w-5 bg-[#D48817]' : 'w-2 bg-[#EAD5A4] hover:bg-[#D48817]'
                }`}
              />
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 10. “RECOMMENDED PRODUCTS” CAROUSEL (15 PRODUCTS)            */}
        {/* ============================================================ */}
        <section
          aria-label="Recommended Products"
          className="relative rounded-3xl bg-[#FFFDF9] border border-[#EED394] p-5 sm:p-6 lg:p-7 shadow-2xs"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06]">
                Recommended Products
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4433] mt-0.5">
                Sacred gemstones, Rudraksha malas, bracelets, and wellness tools aligned with{' '}
                <strong className="text-[#4A1C06]">{selectedSignMeta.name}</strong>.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-[#7A5230] font-semibold">
                {astrologyProducts.length} products
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCarousel(prodCarouselRef, 'prev', setProdPageIndex, prodCarouselPages)}
                  className="w-8 h-8 rounded-full bg-[#FFF9EB] hover:bg-[#FFC43D]/40 border border-[#E5C170] text-[#5A2309] flex items-center justify-center font-bold cursor-pointer"
                  aria-label="Previous Products"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel(prodCarouselRef, 'next', setProdPageIndex, prodCarouselPages)}
                  className="w-8 h-8 rounded-full bg-[#FFF9EB] hover:bg-[#FFC43D]/40 border border-[#E5C170] text-[#5A2309] flex items-center justify-center font-bold cursor-pointer"
                  aria-label="Next Products"
                >
                  ›
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  closeHoroscopeView();
                  setCurrentTab('astro_store');
                }}
                className="font-bold text-[#85420E] hover:text-[#4A1C06] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View all</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

          <div
            ref={prodCarouselRef}
            onScroll={e => handleCarouselScrollUpdate(e, setProdPageIndex, prodCarouselPages)}
            className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth no-scrollbar [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {astrologyProducts.map(prod => {
              const isSignPrioritized = prod.zodiacSigns?.includes(sign);
              return (
                <div
                  key={prod.id}
                  onClick={() => setSelectedProduct(prod)}
                  className="snap-start shrink-0 w-[250px] sm:w-[260px] rounded-2xl bg-[#FFFBF2] border border-[#EED394] hover:border-[#D48817] p-3.5 flex flex-col justify-between transition-all cursor-pointer shadow-2xs group"
                >
                  <div>
                    <div className="relative h-40 w-full rounded-xl overflow-hidden bg-[#FFF6DF]">
                      <ImageWithFallback
                        src={prod.photoUrl}
                        alt={prod.name}
                        fallbackTitle={prod.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#5A2309] text-[10px] font-bold shadow-2xs">
                        {prod.category}
                      </span>
                      {isSignPrioritized && (
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-[#FFC43D] text-[#4A1C06] text-[10px] font-bold shadow-2xs">
                          ✦ Prioritized for {selectedSignMeta.name}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 space-y-1">
                      <h3 className="font-serif font-bold text-base text-[#4A1C06] truncate">
                        {prod.name}
                      </h3>
                      <p className="text-xs text-[#5C4433] line-clamp-2 leading-relaxed">
                        {prod.description}
                      </p>
                      <div className="pt-1 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1">
                          <span className="text-[#D48817]">★</span>
                          <span className="font-bold text-[#4A1C06]">{prod.rating}</span>
                          <span className="text-[11px] text-[#7A5230]">({prod.reviewsCount})</span>
                        </span>
                        <span className="text-sm font-bold text-[#4A1C06]">
                          ₹{prod.price.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#F0D89A]/60 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setSelectedProduct(prod);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#FFC43D] hover:bg-[#F2B32E] text-[#4A1C06] text-xs font-bold transition-colors cursor-pointer"
                    >
                      View Product
                    </button>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        addToAstroCart(prod, 1);
                      }}
                      className="py-2 px-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#FFF3D1] border border-[#D99B26] text-[#5A2309] text-xs font-bold transition-colors cursor-pointer"
                      aria-label={`Add ${prod.name} to Astrology Cart`}
                      title="Add to Astrology Cart"
                    >
                      +🛒
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Dots */}
          <div className="mt-4 flex items-center justify-center gap-1.5" role="tablist" aria-label="Product Carousel Pages">
            {Array.from({ length: prodCarouselPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => jumpCarouselToPage(prodCarouselRef, idx, setProdPageIndex, prodCarouselPages)}
                aria-label={`Product page ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  prodPageIndex === idx ? 'w-5 bg-[#D48817]' : 'w-2 bg-[#EAD5A4] hover:bg-[#D48817]'
                }`}
              />
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 11. PERSONAL ASTROLOGER-GUIDANCE BANNER                      */}
        {/* ============================================================ */}
        <section
          aria-label="Personal Astrologer Guidance"
          className="rounded-3xl bg-gradient-to-r from-[#FFF6DF] via-[#FFF9EB] to-[#FDF0C6] border border-[#E5C170] p-5 sm:p-7 lg:p-8 shadow-2xs overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#E5C170] text-[10px] font-bold uppercase tracking-wider text-[#85420E]">
                <span>✦</span>
                <span>1-ON-1 PERSONALIZED VEDIC GUIDANCE</span>
              </span>

              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06] leading-snug">
                Need Personal Guidance Beyond Your Daily Horoscope?
              </h2>

              <p className="text-xs sm:text-sm text-[#5C4433] leading-relaxed max-w-2xl">
                Connect privately with verified Vedic scholars for a complete Janam Kundli reading, Dasha timeline analysis, and practical non-superstitious remedies—starting with a 2-minute free trial.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => initiateAstrologerConsultation(null, 'chat')}
                  className="px-5 py-3 rounded-xl bg-[#FFC43D] hover:bg-[#F2B32E] border border-[#D48817] text-xs sm:text-sm font-bold text-[#4A1C06] inline-flex items-center gap-2 transition-colors cursor-pointer shadow-2xs"
                >
                  <span>💬</span>
                  <span>Chat with an Astrologer</span>
                </button>

                <button
                  type="button"
                  onClick={() => initiateAstrologerConsultation(null, 'call')}
                  className="px-5 py-3 rounded-xl bg-[#FFFDF9] hover:bg-[#FFF3D1] border border-[#85420E]/50 text-xs sm:text-sm font-bold text-[#5A2309] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>📞</span>
                  <span>Call with an Astrologer</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
              <div className="w-full max-w-[280px] rounded-2xl bg-[#FFFDF9] border border-[#EED394] p-3 flex flex-col items-center text-center shadow-2xs">
                <img
                  src={ASSETS.horoscopeTalkScholar}
                  alt="Verified Vedic Astrologer"
                  className="w-44 sm:w-48 h-auto object-contain select-none"
                />
                <p className="mt-2 text-[11px] font-bold text-[#6E3B16]">
                  Verified Jyotish Scholars • Confidential 1-on-1 Sessions
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 12. “ALL 12 ZODIAC SIGNS” CARDS                              */}
        {/* ============================================================ */}
        <section
          ref={allSignsSectionRef}
          aria-label="All 12 Zodiac Signs"
          className="space-y-5 pt-2"
        >
          <div className="text-center max-w-2xl mx-auto px-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06]">
              All 12 Zodiac Signs
            </h2>
            <p className="text-xs sm:text-sm text-[#5C4433] mt-1">
              Select any zodiac sign below to read its complete daily, weekly, monthly, or yearly horoscope.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {ZODIAC_SIGNS.map(z => {
              const isCurrentSign = z.slug === sign;
              return (
                <div
                  key={z.slug}
                  className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${
                    isCurrentSign
                      ? 'bg-[#FFF9EB] border-2 border-[#D48817] shadow-xs'
                      : 'bg-[#FFFDF9] border-[#EED394] hover:border-[#D48817] shadow-2xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center text-lg font-bold shadow-2xs ${
                          SIGN_BADGE_COLORS[z.slug]
                        }`}
                      >
                        <span aria-hidden="true">{z.glyph}</span>
                      </div>
                      {isCurrentSign && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFC43D] text-[#4A1C06] text-[10px] font-extrabold">
                          Selected
                        </span>
                      )}
                    </div>

                    <div className="mt-3">
                      <h3 className="font-serif font-bold text-base text-[#4A1C06]">
                        {z.name}{' '}
                        <span className="text-xs font-normal text-[#7A5230]">({z.sanskritName})</span>
                      </h3>
                      <p className="text-[11px] font-medium text-[#85420E] mt-0.5">
                        {z.dateRange}
                      </p>
                      <p className="text-xs text-[#5C4433] mt-2 leading-relaxed line-clamp-2">
                        {z.oneLineSummary}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigateHoroscope({
                          viewMode: 'reading',
                          sign: z.slug
                        });
                        readingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#FFC43D] hover:bg-[#F2B32E] text-[#4A1C06] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                    >
                      <span>View Horoscope</span>
                      <span aria-hidden="true">→</span>
                    </button>

                    <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-[#7A5230] pt-1 border-t border-[#F0D89A]/60">
                      <button
                        type="button"
                        onClick={() => {
                          navigateHoroscope({
                            viewMode: 'reading',
                            period: 'weekly',
                            sign: z.slug,
                            offset: 0
                          });
                          readingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="hover:text-[#4A1C06] underline cursor-pointer"
                      >
                        Weekly
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigateHoroscope({
                            viewMode: 'reading',
                            period: 'monthly',
                            sign: z.slug,
                            offset: 0
                          });
                          readingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="hover:text-[#4A1C06] underline cursor-pointer"
                      >
                        Monthly
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigateHoroscope({
                            viewMode: 'reading',
                            period: 'yearly',
                            sign: z.slug,
                            offset: 0
                          });
                          readingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="hover:text-[#4A1C06] underline cursor-pointer"
                      >
                        Yearly
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 13. “HOW TO USE YOUR HOROSCOPE” STEPS                        */}
        {/* ============================================================ */}
        <section aria-label="How to Use Your Horoscope" className="space-y-5 pt-2">
          <div className="text-center max-w-2xl mx-auto px-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06]">
              How to Use Your Horoscope
            </h2>
            <p className="text-xs sm:text-sm text-[#5C4433] mt-1">
              Four simple steps to get the most out of your daily Vedic and planetary transit guidance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {HOW_TO_USE_HOROSCOPE_STEPS.map(item => (
              <div
                key={item.step}
                className="rounded-2xl bg-[#FFFDF9] border border-[#EED394] p-4 sm:p-5 flex items-start gap-3.5 shadow-2xs"
              >
                <div className="w-9 h-9 rounded-full bg-[#FFC43D] border border-[#D48817] text-[#4A1C06] font-serif font-bold text-sm flex items-center justify-center shrink-0">
                  {item.step}
                </div>
                <div>
                  <h3 className="font-serif font-bold text-sm sm:text-base text-[#4A1C06]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#5C4433] mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 14. FREQUENTLY ASKED QUESTIONS ACCORDION                     */}
        {/* ============================================================ */}
        <section aria-label="Frequently Asked Questions" className="space-y-5 pt-2 pb-4">
          <div className="text-center max-w-2xl mx-auto px-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#4A1C06]">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-[#5C4433] mt-1">
              Clear answers about Sun vs. Moon signs, IST rollover times, and personal consultations.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-2.5">
            {HOROSCOPE_FAQS.map(faq => {
              const isOpen = Boolean(openFaqIds[faq.id]);
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl bg-[#FFFDF9] border border-[#EED394] overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(faq.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FFF9EB] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#85420E]"
                  >
                    <span className="font-serif font-bold text-sm sm:text-base text-[#4A1C06]">
                      {faq.question}
                    </span>
                    <span
                      className="w-6 h-6 rounded-full bg-[#FFF6DF] border border-[#E5C170] text-[#6E260E] flex items-center justify-center text-sm font-bold shrink-0"
                      aria-hidden="true"
                    >
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-[#5C4433] leading-relaxed border-t border-[#F0D89A]/60 bg-[#FFFBF2]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* ============================================================ */}
      {/* RIGHT-SIDE SLIDING CATEGORY READING DRAWER                   */}
      {/* ============================================================ */}
      {activeDrawerCategory && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Dimmed & Blurred Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
            onClick={() => setActiveDrawerCategory(null)}
            aria-hidden="true"
          />

          {/* Sliding Right Panel */}
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="horoscope-drawer-title"
            className="relative z-10 w-full max-w-md bg-gradient-to-b from-[#FFFDF9] via-[#FFF9EB] to-[#FFF3D1] border-l-2 border-[#E5C170] shadow-2xl h-full flex flex-col justify-between p-5 sm:p-6 overflow-y-auto"
          >
            <div className="space-y-4">
              {/* Top Header Row */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EED394]">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FFF2CE] border border-[#ECC671] flex items-center justify-center shrink-0">
                    {CATEGORY_ICONS[activeDrawerCategory]}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">
                      {selectedSignMeta.name} ({selectedSignMeta.sanskritName}) • {pageTitle}
                    </p>
                    <h3
                      id="horoscope-drawer-title"
                      className="font-serif text-xl sm:text-2xl font-bold text-[#4A1C06]"
                    >
                      {selectedSignMeta.name} {readingRecord.categories[activeDrawerCategory].title} Horoscope
                    </h3>
                    <p className="text-xs text-[#7A5230] mt-0.5">
                      {readingRecord.displayDateLabel}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveDrawerCategory(null)}
                  className="w-8 h-8 rounded-full bg-[#FFF6DF] hover:bg-[#FFC43D] border border-[#E5C170] text-[#5A2309] flex items-center justify-center text-sm font-bold transition-colors cursor-pointer shrink-0"
                  aria-label="Close category reading panel"
                >
                  ✕
                </button>
              </div>

              {/* Quick Lucky Indicators */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-[#FFFDF9] border border-[#EED394] px-3 py-2">
                  <span className="text-[10px] text-[#7A5230] block">Lucky Color</span>
                  <strong className="text-[#4A1C06]">{readingRecord.luckyColor}</strong>
                </div>
                <div className="rounded-xl bg-[#FFFDF9] border border-[#EED394] px-3 py-2">
                  <span className="text-[10px] text-[#7A5230] block">Lucky Number</span>
                  <strong className="text-[#4A1C06]">{readingRecord.luckyNumber}</strong>
                </div>
              </div>

              {/* Full Reading Paragraphs */}
              <div className="space-y-3 text-xs sm:text-sm text-[#3A2010] leading-relaxed bg-[#FFFDF9] rounded-2xl border border-[#EED394] p-4">
                {readingRecord.categories[activeDrawerCategory].fullReading.map((para, index) => (
                  <p key={index}>{para}</p>
                ))}
              </div>

              {/* Key Takeaway & Vedic Tip */}
              <div className="rounded-2xl bg-[#FFF6DF] border border-[#E5C170] p-4 space-y-2 text-xs">
                <div>
                  <span className="font-bold text-[#6E260E] uppercase tracking-wider text-[10px] block">
                    ✦ Key Takeaway
                  </span>
                  <p className="text-[#4A1C06] font-medium mt-0.5">
                    {readingRecord.categories[activeDrawerCategory].keyTakeaway}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#E5C170]/60">
                  <span className="font-bold text-[#6E260E] uppercase tracking-wider text-[10px] block">
                    Mindful Vedic Reflection
                  </span>
                  <p className="text-[#5C4433] mt-0.5">
                    {readingRecord.categories[activeDrawerCategory].vedicTip}
                  </p>
                </div>
              </div>

              {/* Consult CTA inside Drawer */}
              <div className="rounded-2xl bg-[#FFFDF9] border border-[#EED394] p-3.5 flex items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-bold text-[#4A1C06]">Want deeper personal clarity?</p>
                  <p className="text-[11px] text-[#7A5230]">Ask a verified Vedic scholar about your natal chart.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDrawerCategory(null);
                    initiateAstrologerConsultation(null, 'chat');
                  }}
                  className="px-3 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F2B32E] text-[#4A1C06] text-xs font-bold shrink-0 cursor-pointer"
                >
                  Consult →
                </button>
              </div>
            </div>

            {/* Bottom Previous & Next Category Buttons */}
            <div className="pt-4 mt-4 border-t border-[#EED394] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveDrawerCategory(prevCategoryKey)}
                className="rounded-xl bg-[#FFFDF9] hover:bg-[#FFF6DF] border border-[#D99B26] py-2.5 px-3 flex items-center justify-center gap-2 text-[#4A1C06] transition-colors cursor-pointer"
              >
                <span className="text-sm font-bold" aria-hidden="true">←</span>
                <span className="text-center leading-tight">
                  <span className="block text-xs font-bold">Previous</span>
                  <span className="block text-[10px] text-[#7A5230]">
                    ({HOROSCOPE_CATEGORY_LABELS[prevCategoryKey]})
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawerCategory(nextCategoryKey)}
                className="rounded-xl bg-[#FFC43D] hover:bg-[#F2B32E] border border-[#D48817] py-2.5 px-3 flex items-center justify-center gap-2 text-[#4A1C06] transition-colors cursor-pointer shadow-2xs"
              >
                <span className="text-center leading-tight">
                  <span className="block text-xs font-bold">Next</span>
                  <span className="block text-[10px] text-[#5A2309]">
                    ({HOROSCOPE_CATEGORY_LABELS[nextCategoryKey]})
                  </span>
                </span>
                <span className="text-sm font-bold" aria-hidden="true">→</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
