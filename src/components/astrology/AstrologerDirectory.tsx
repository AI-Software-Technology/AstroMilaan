import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Compass,
  Flame,
  Lock,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Astrologer } from '../../types';
import { AstrologerCard, EffectiveConsultationMode } from './AstrologerCard';
import {
  CATEGORY_ICON_THEMES,
  ConsultationCategoryIcon,
  ConsultationCategoryId,
} from './ConsultationCategoryIcon';
import { ImageWithFallback } from '../common/ImageWithFallback';
import offerGiftBoxImg from '../../assets/images/astro_offer_gift_box_1797672497957.jpg';
import whyConsultCardBg from '../../assets/images/astro_why_consult_card_bg_1797674142582.jpg';

type SortOption =
  | 'recommended'
  | 'rating'
  | 'experience'
  | 'price_low'
  | 'price_high'
  | 'consultations';

interface CategoryTile {
  id: ConsultationCategoryId;
  label: string;
  keywords: string[];
}

const CONSULTATION_CATEGORIES: CategoryTile[] = [
  { id: 'all', label: 'All', keywords: [] },
  {
    id: 'vedic',
    label: 'Vedic',
    keywords: ['vedic', 'kundli', 'dasha', 'panchang', 'nakshatra', 'jaimini', 'nadi', 'kp', 'prashna'],
  },
  {
    id: 'love',
    label: 'Love & Relationships',
    keywords: ['love', 'relationship', 'marital', 'compatibility', 'harmony'],
  },
  {
    id: 'career',
    label: 'Career & Finance',
    keywords: ['career', 'finance', 'business', 'wealth', 'property', 'd10', 'foreign'],
  },
  {
    id: 'marriage',
    label: 'Marriage',
    keywords: ['marriage', 'marital', 'kundli matching', 'mangal dosha'],
  },
  {
    id: 'health',
    label: 'Health',
    keywords: ['health', 'wellbeing', 'ayurvedic', 'mindfulness', 'chakra', 'lunar'],
  },
  {
    id: 'education',
    label: 'Education',
    keywords: ['education', 'life purpose', 'life path', 'coaching', 'soul', 'jaimini'],
  },
  {
    id: 'tarot',
    label: 'Tarot',
    keywords: ['tarot', 'intuitive', 'aura'],
  },
  {
    id: 'numerology',
    label: 'Numerology',
    keywords: ['numerology', 'lo shu', 'name correction'],
  },
  {
    id: 'vastu',
    label: 'Vastu',
    keywords: ['vastu', 'gemstone', 'remedies', 'remedial', 'muhurta'],
  },
];

function matchesCategory(astro: Astrologer, categoryId: string): boolean {
  if (categoryId === 'all') return true;
  const cat = CONSULTATION_CATEGORIES.find(c => c.id === categoryId);
  if (!cat || cat.keywords.length === 0) return true;
  const haystack = [
    astro.specialtyTag,
    astro.title,
    astro.bio,
    ...(astro.expertise || (astro as any).specialties || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return cat.keywords.some(kw => haystack.includes(kw));
}

export const AstrologerDirectory: React.FC = () => {
  const {
    astrologers,
    consultationModeFilter,
    setConsultationModeFilter,
    startAstroTrial,
    startPaidConsultation,
    setSelectedAstrologer,
  } = useApp();

  const [localVideoMode, setLocalVideoMode] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ConsultationCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExpertise, setSelectedExpertise] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'online'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [showAllTrending, setShowAllTrending] = useState(false);
  const [giftImgError, setGiftImgError] = useState(false);
  const [hourglassImgError, setHourglassImgError] = useState(false);

  const categoryRailRef = useRef<HTMLDivElement>(null);
  const resultsAnchorRef = useRef<HTMLDivElement>(null);

  // Keep local Video sub-mode aligned if consultationModeFilter changes externally (e.g. Navbar)
  useEffect(() => {
    if (consultationModeFilter !== 'call') {
      setLocalVideoMode(false);
    }
  }, [consultationModeFilter]);

  const effectiveMode: EffectiveConsultationMode =
    consultationModeFilter === 'call' && localVideoMode ? 'video' : consultationModeFilter;

  const onlineCount = useMemo(
    () => astrologers.filter(a => a.isOnline).length,
    [astrologers]
  );

  const allExpertises = useMemo(() => {
    const set = new Set<string>();
    astrologers.forEach(a =>
      (a.expertise || (a as any).specialties || []).forEach((e: string) => set.add(e))
    );
    return ['All', ...Array.from(set)];
  }, [astrologers]);

  const allLanguages = useMemo(() => {
    const set = new Set<string>();
    astrologers.forEach(a => (a.languages || []).forEach((l: string) => set.add(l)));
    return ['All', ...Array.from(set)];
  }, [astrologers]);

  // Real Trending Astrologers derived from live dataset (online & highest rated/consulted)
  const trendingAstrologers = useMemo(() => {
    return [...astrologers]
      .sort((a, b) => {
        const scoreA = (a.isOnline ? 1000 : 0) + a.rating * 100 + Math.min(a.consultationsCount, 6000) / 100;
        const scoreB = (b.isOnline ? 1000 : 0) + b.rating * 100 + Math.min(b.consultationsCount, 6000) / 100;
        return scoreB - scoreA;
      })
      .slice(0, showAllTrending ? 8 : 4);
  }, [astrologers, showAllTrending]);

  // Filtered & Sorted Astrologers
  const filteredAstrologers = useMemo(() => {
    const list = astrologers.filter(astro => {
      const expList: string[] = astro.expertise || (astro as any).specialties || [];
      const langList: string[] = astro.languages || [];

      if (!matchesCategory(astro, selectedCategory)) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (astro.name || '').toLowerCase().includes(q);
        const matchesTitle = (astro.title || '').toLowerCase().includes(q);
        const matchesTag = (astro.specialtyTag || '').toLowerCase().includes(q);
        const matchesExp = expList.some(e => e.toLowerCase().includes(q));
        if (!matchesName && !matchesTitle && !matchesTag && !matchesExp) return false;
      }

      if (selectedExpertise !== 'All' && !expList.includes(selectedExpertise)) {
        return false;
      }

      if (selectedLanguage !== 'All' && !langList.includes(selectedLanguage)) {
        return false;
      }

      if (availabilityFilter === 'online' && !astro.isOnline) {
        return false;
      }

      return true;
    });

    const sorted = [...list];
    const rateKey = effectiveMode === 'chat' ? 'chatRatePerMinute' : 'videoRatePerMinute';

    if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
    } else if (sortBy === 'experience') {
      sorted.sort((a, b) => b.experienceYears - a.experienceYears);
    } else if (sortBy === 'price_low') {
      sorted.sort((a, b) => (a[rateKey] ?? 0) - (b[rateKey] ?? 0));
    } else if (sortBy === 'price_high') {
      sorted.sort((a, b) => (b[rateKey] ?? 0) - (a[rateKey] ?? 0));
    } else if (sortBy === 'consultations') {
      sorted.sort((a, b) => b.consultationsCount - a.consultationsCount);
    } else {
      // Recommended: online first, preserving curated order
      sorted.sort((a, b) => Number(b.isOnline) - Number(a.isOnline));
    }

    return sorted;
  }, [
    astrologers,
    selectedCategory,
    searchQuery,
    selectedExpertise,
    selectedLanguage,
    availabilityFilter,
    sortBy,
    effectiveMode,
  ]);

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    selectedExpertise !== 'All' ||
    selectedLanguage !== 'All' ||
    availabilityFilter !== 'all';

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedExpertise('All');
    setSelectedLanguage('All');
    setAvailabilityFilter('all');
    setSortBy('recommended');
  };

  const handleSelectMode = (mode: EffectiveConsultationMode) => {
    if (mode === 'video') {
      setConsultationModeFilter('call');
      setLocalVideoMode(true);
    } else {
      setConsultationModeFilter(mode);
      setLocalVideoMode(false);
    }
  };

  const handleToggleOnlineFromHero = () => {
    setAvailabilityFilter(prev => (prev === 'online' ? 'all' : 'online'));
    resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStartFirstTrial = () => {
    const firstOnline = astrologers.find(a => a.isOnline) || astrologers[0];
    if (firstOnline) {
      startAstroTrial(firstOnline, effectiveMode === 'call' || effectiveMode === 'video' ? 'video' : 'chat');
    }
  };

  const scrollCategoryRail = () => {
    if (categoryRailRef.current) {
      categoryRailRef.current.scrollBy({ left: 260, behavior: 'smooth' });
    }
  };

  const heroTitle =
    effectiveMode === 'call'
      ? 'Call with Astrologer'
      : effectiveMode === 'video'
        ? 'Video Consultation with Astrologers'
        : 'Chat with Astrologer';

  const heroSubtitle =
    effectiveMode === 'call'
      ? 'Connect via 1-on-1 audio or video call with verified Astro Experts for clarity in Love, Career, Marriage, Health, and life timing.'
      : effectiveMode === 'video'
        ? 'Meet certified Vedic, KP, Tarot, and Numerology scholars face-to-face over secure video sessions with an optional 2-minute free trial.'
        : 'Get instant guidance from verified Astro Experts. Chat, Audio Call or Video Call and find clarity in Love, Career, Marriage, Health and more.';

  return (
    <div className="w-full bg-[#FFF6DF] text-[#3A281E] min-h-[calc(100vh-140px)]">
      {/* =====================================================================
          HERO BANNER (Original ASTRO MILAAN Light Cream & Custom Vedic Artwork)
         ===================================================================== */}
      <section className="relative overflow-hidden border-b border-[#EED69C] bg-[#FFF6DF] bg-[url('/images/chat-astrologer-hero-banner.png')] bg-cover bg-no-repeat bg-[60%_center] md:bg-[32%_center] lg:bg-[12%_center] xl:bg-left">
        {/* Very subtle transparent cream readability layer — keeps temple pillar, bell, zodiac wheel & open book sharp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 lg:hidden bg-gradient-to-r from-[#FFF6DF]/68 via-[#FFF6DF]/54 to-[#FFF6DF]/18"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-0 bg-[linear-gradient(90deg,rgba(255,246,223,0)_0%,rgba(255,246,223,0.16)_22%,rgba(255,246,223,0.18)_48%,rgba(255,246,223,0)_58%)]"
        />

        <div className="relative max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Hero Copy — positioned cleanly in the sunlit cream zone between the bell and zodiac wheel */}
            <div className="max-w-2xl space-y-3.5 lg:pl-48 xl:pl-60">
              <h1
                className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#6B2B12] tracking-tight leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                {heroTitle}
              </h1>

              <p className="text-sm sm:text-[15px] text-[#3A281E] leading-relaxed max-w-[460px] font-medium">
                {heroSubtitle}
              </p>

              {/* Editorial Trust Highlights */}
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5A2D18]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFDF7]/92 border border-[#EED7A1] shadow-2xs whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                  Verified Astrologers
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFDF7]/92 border border-[#EED7A1] shadow-2xs whitespace-nowrap">
                  <Zap className="w-3.5 h-3.5 text-[#D99A26]" aria-hidden="true" />
                  Instant Consultation
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFDF7]/92 border border-[#EED7A1] shadow-2xs whitespace-nowrap">
                  <Lock className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                  Private &amp; Secure
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MAIN TWO-COLUMN DIRECTORY + SIDEBAR WORKSPACE
         ===================================================================== */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
          {/* LEFT PRIMARY COLUMN (9 cols on xl) */}
          <div className="xl:col-span-9 space-y-5 min-w-0">
            {/* 1. Consultation Mode Selector + Online Now Counter */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-[13px] font-bold text-[#6B2B12] mr-0.5 whitespace-nowrap">
                  Consultation Mode:
                </span>

                {(
                  [
                    { id: 'all', label: 'All Consultations', icon: Users },
                    { id: 'chat', label: 'Chat with Astrologer', icon: MessageCircle },
                    { id: 'call', label: 'Call with Astrologer', icon: Phone },
                    { id: 'video', label: 'Video Consultation', icon: Video },
                  ] as const
                ).map(tab => {
                  const Icon = tab.icon;
                  const active = effectiveMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectMode(tab.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        active
                          ? 'bg-[#6B2B12] text-[#FFFDF7] shadow-xs border border-[#6B2B12]'
                          : 'bg-[#FFFDF7] hover:bg-[#FFF0C2] text-[#6B2B12] border border-[#E5BE67]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#FFC43D]' : 'text-[#9A5B13]'}`}
                        aria-hidden="true"
                      />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Live Availability Toggle aligned beside Consultation Mode */}
              <button
                type="button"
                onClick={handleToggleOnlineFromHero}
                aria-pressed={availabilityFilter === 'online'}
                className={`group rounded-xl px-3.5 py-1.5 shadow-xs transition-colors cursor-pointer text-left shrink-0 flex items-center gap-2.5 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  availabilityFilter === 'online'
                    ? 'bg-[#54210D] text-[#FFFDF7] border-[#FFC43D] ring-1 ring-[#FFC43D]/60'
                    : 'bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] border-[#D99A26]/55'
                }`}
                title={
                  availabilityFilter === 'online'
                    ? 'Showing online astrologers — click to show all'
                    : 'Click to filter online astrologers'
                }
              >
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold tracking-tight tabular-nums text-[#FFFDF7] whitespace-nowrap">
                      {onlineCount} Online Now
                    </span>
                  </div>
                  <span className="block text-[10px] text-[#FCEFD7]/90 whitespace-nowrap mt-0.5">
                    Available for Chat, Audio &amp; Video Call
                  </span>
                </div>
                <ChevronRight
                  className="w-3.5 h-3.5 text-[#FFC43D] group-hover:translate-x-0.5 transition-transform shrink-0"
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* 2. Category Icon Strip with Horizontal Scroll */}
            <div className="relative flex items-center gap-2">
              <div
                ref={categoryRailRef}
                className="flex items-stretch gap-2.5 overflow-x-auto pb-1 scrollbar-thin flex-1"
                role="tablist"
                aria-label="Filter astrologers by consultation category"
              >
                {CONSULTATION_CATEGORIES.map(cat => {
                  const isActive = selectedCategory === cat.id;
                  const theme = CATEGORY_ICON_THEMES[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`group min-w-[86px] max-w-[112px] px-2.5 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-all duration-200 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        isActive
                          ? 'bg-[#FFF0C2] border-[#6B2B12] ring-1 ring-[#FFC43D] text-[#6B2B12] shadow-sm'
                          : `bg-[#FFFDF7] border-[#EED7A1] ${theme.hoverBorder} hover:bg-[#FFFDF9] hover:-translate-y-0.5 hover:shadow-xs text-[#523A2B]`
                      }`}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${
                          isActive
                            ? 'bg-[#6B2B12] border-[#D99A26] shadow-xs'
                            : `${theme.badgeBg} ${theme.badgeBorder}`
                        }`}
                      >
                        <ConsultationCategoryIcon
                          categoryId={cat.id}
                          active={isActive}
                          className="w-[22px] h-[22px]"
                        />
                      </span>
                      <span
                        className={`text-[11px] leading-tight line-clamp-2 ${
                          isActive ? 'font-bold text-[#6B2B12]' : 'font-semibold text-[#523A2B]'
                        }`}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={scrollCategoryRail}
                aria-label="Scroll categories right"
                className="hidden sm:flex w-8 h-8 rounded-full bg-[#FFFDF7] hover:bg-[#FFF0C2] border border-[#E5BE67] text-[#6B2B12] items-center justify-center shadow-2xs transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* 3. Search Bar & Dropdown Filters */}
            <div
              ref={resultsAnchorRef}
              className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
            >
              {/* Search Input */}
              <div className="sm:col-span-2 lg:col-span-5 relative">
                <Search
                  className="w-4 h-4 text-[#9A5B13] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  placeholder="Search by name, expertise (e.g. Kundli, KP, Tarot)..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full h-11 pl-10 pr-9 rounded-xl border border-[#E2C88D] bg-white text-xs sm:text-[13px] text-[#3A281E] placeholder:text-[#9A8878] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] focus:border-[#D99A26]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#6B5748] hover:text-[#6B2B12] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Expertise Dropdown */}
              <div className="lg:col-span-3">
                <select
                  aria-label="Filter by specialty or system"
                  value={selectedExpertise}
                  onChange={e => setSelectedExpertise(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#E2C88D] bg-white text-xs sm:text-[13px] text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] focus:border-[#D99A26] cursor-pointer"
                >
                  {allExpertises.map(exp => (
                    <option key={exp} value={exp}>
                      {exp === 'All' ? 'All Specialties & Systems' : exp}
                    </option>
                  ))}
                </select>
              </div>

              {/* Language Dropdown */}
              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by language"
                  value={selectedLanguage}
                  onChange={e => setSelectedLanguage(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#E2C88D] bg-white text-xs sm:text-[13px] text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] focus:border-[#D99A26] cursor-pointer"
                >
                  {allLanguages.map(lang => (
                    <option key={lang} value={lang}>
                      {lang === 'All' ? 'All Languages' : lang}
                    </option>
                  ))}
                </select>
              </div>

              {/* Availability Dropdown */}
              <div className="lg:col-span-2">
                <select
                  aria-label="Filter by availability"
                  value={availabilityFilter}
                  onChange={e => setAvailabilityFilter(e.target.value as 'all' | 'online')}
                  className={`w-full h-11 px-3 rounded-xl border text-xs sm:text-[13px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFC43D] cursor-pointer ${
                    availabilityFilter === 'online'
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                      : 'bg-white border-[#E2C88D] text-[#3A281E]'
                  }`}
                >
                  <option value="all">All Status</option>
                  <option value="online">Online Now ({onlineCount})</option>
                </select>
              </div>
            </div>

            {/* 4. Results Count + Sort Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-[13px] text-[#523A2B]">
                <span className="tabular-nums">
                  Showing <strong className="text-[#6B2B12]">{filteredAstrologers.length}</strong>{' '}
                  {filteredAstrologers.some(a => a.isDemoProfile)
                    ? `astrologer${filteredAstrologers.length === 1 ? '' : 's'} (Demo Preview Profiles)`
                    : `verified ${filteredAstrologers.length === 1 ? 'astrologer' : 'astrologers'}`}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-xs font-bold text-[#9A5B13] hover:text-[#6B2B12] underline underline-offset-2 cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="astrologer-sort-select"
                  className="text-xs font-semibold text-[#6B5748] whitespace-nowrap"
                >
                  Sort by:
                </label>
                <select
                  id="astrologer-sort-select"
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as SortOption)}
                  className="h-9 px-3 rounded-lg border border-[#E2C88D] bg-[#FFFDF7] text-xs font-semibold text-[#6B2B12] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] cursor-pointer"
                >
                  <option value="recommended">Recommended</option>
                  <option value="rating">Highest Rated</option>
                  <option value="experience">Most Experienced</option>
                  <option value="consultations">Most Consultations</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* 5. Astrologer Cards Grid */}
            {filteredAstrologers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filteredAstrologers.map(astro => (
                  <AstrologerCard
                    key={astro.id}
                    astrologer={astro}
                    preferredMode={effectiveMode}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-[#FFFDF7] rounded-2xl border border-[#E5BE67] p-10 text-center max-w-md mx-auto space-y-3 shadow-xs">
                <Compass className="w-8 h-8 text-[#9A5B13] mx-auto" aria-hidden="true" />
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">
                  No astrologers match your filters
                </h3>
                <p className="text-xs text-[#6B5748] leading-relaxed">
                  Try clearing a category, language, or online filter to explore all verified ASTRO
                  MILAAN scholars.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-1 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-xs font-bold cursor-pointer shadow-xs transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR COLUMN (3 cols on xl) */}
          <aside className="xl:col-span-3 space-y-5 xl:sticky xl:top-24">
            {/* Sidebar Card 1: First Consultation Special Offer */}
            <div className="rounded-2xl bg-gradient-to-br from-[#6B2B12] via-[#5B220E] to-[#4A1A0A] border border-[#D99A26]/60 p-4 shadow-md text-[#FFFDF7] relative overflow-hidden">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#FFC43D]/45 bg-[#4A1A0A] shrink-0 shadow-xs">
                  {!giftImgError ? (
                    <img
                      src={offerGiftBoxImg}
                      alt="First consultation welcome gift"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => setGiftImgError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#5B220E]">
                      <Sparkles className="w-7 h-7 text-[#FFC43D]" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h2 className="font-serif text-base font-bold text-[#FFFDF7] leading-snug">
                    First Consultation
                    <span className="block text-[#FFC43D] text-sm font-semibold">
                      at Special Trial Offer
                    </span>
                  </h2>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-2.5">
                <div className="rounded-xl bg-[#FFC43D] text-[#4A1C0A] px-3 py-2 flex-1">
                  <span className="block text-xs font-extrabold leading-tight">
                    2-Min Free Trial Demo
                  </span>
                  <span className="block text-[10.5px] font-semibold text-[#5A260D]">
                    on your first chat or call
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleStartFirstTrial}
                  aria-label="Start your 2-minute free trial consultation"
                  className="w-10 h-10 rounded-full bg-[#FFC43D] hover:bg-[#ffcf60] text-[#4A1C0A] flex items-center justify-center shadow-sm transition-transform hover:translate-x-0.5 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Sidebar Card 2: Trending Astrologers (Real Live Data) */}
            <section
              aria-labelledby="trending-astrologers-heading"
              className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-xs overflow-hidden"
            >
              <div className="px-4 pt-4 pb-3 border-b border-[#EFE0BC] flex items-start gap-2.5">
                <Flame className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2
                    id="trending-astrologers-heading"
                    className="font-serif text-base font-bold text-[#6B2B12] leading-tight"
                  >
                    Trending Astrologers
                  </h2>
                  <p className="text-[11.5px] text-[#6B5748] mt-0.5">
                    Most consulted astrologers this week
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#F3E6C6]">
                {trendingAstrologers.map(astro => {
                  const topExp = (astro.expertise || []).slice(0, 2).join(' · ');
                  return (
                    <div
                      key={astro.id}
                      className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[#FFF6DF]/55 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedAstrologer(astro)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded-lg"
                      >
                        <div className="relative w-10 h-10 rounded-full overflow-hidden border border-[#E5BE67] bg-[#FFF6DF] shrink-0">
                          <ImageWithFallback
                            src={astro.photoUrl}
                            alt={astro.name}
                            fallbackTitle={astro.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#6B2B12] truncate">
                              {astro.name}
                            </span>
                            {astro.isOnline && (
                              <span
                                className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                                title="Online Now"
                              />
                            )}
                          </div>
                          <p className="text-[10.5px] text-[#6B5748] truncate">{topExp}</p>
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#523A2B] tabular-nums mt-0.5">
                            <span className="inline-flex items-center gap-0.5 text-[#6B2B12]">
                              <Star
                                className="w-3 h-3 fill-[#FFC43D] text-[#D99A26]"
                                aria-hidden="true"
                              />
                              {astro.rating}
                            </span>
                            <span className="text-[#D4B475]" aria-hidden="true">
                              |
                            </span>
                            <span className="text-[#6B2B12]">₹{astro.chatRatePerMinute}/min</span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!astro.isOnline}
                        onClick={() => void startPaidConsultation(astro, 'chat')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                          astro.isOnline
                            ? 'border-[#DFB658] bg-[#FFFDF7] hover:bg-[#6B2B12] hover:text-[#FFFDF7] hover:border-[#6B2B12] text-[#6B2B12] cursor-pointer'
                            : 'border-[#E2D5B8] bg-[#EFE7D5] text-[#7D6A58] cursor-not-allowed'
                        }`}
                      >
                        <MessageCircle className="w-3 h-3" aria-hidden="true" />
                        <span>{astro.isOnline ? 'Chat' : astro.availabilityStatus === 'busy' ? 'Busy' : 'Offline'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {astrologers.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllTrending(prev => !prev)}
                  className="w-full py-3 px-4 bg-[#FFF6DF]/70 hover:bg-[#FFF0C2] border-t border-[#EFE0BC] text-xs font-bold text-[#6B2B12] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>
                    {showAllTrending
                      ? 'Show Top 4 Trending Astrologers'
                      : 'View More Trending Astrologers'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                </button>
              )}
            </section>

            {/* Sidebar Card 3: Why Consult on ASTRO MILAAN? (Full-Card Custom Seamless Background) */}
            <section
              aria-labelledby="why-consult-heading"
              className="relative overflow-hidden rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-xs"
            >
              {/* Full-width bottom-anchored seamless cream, hourglass & lotus background (keeps artwork compact in lower-right) */}
              {!hourglassImgError && (
                <img
                  src={whyConsultCardBg}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setHourglassImgError(true)}
                  className="pointer-events-none select-none absolute bottom-0 right-0 w-full h-auto"
                />
              )}
              {/* Seamless top blend so the artwork merges invisibly into the card's cream surface */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,253,247,1)_0%,rgba(255,253,247,0.85)_32%,rgba(255,253,247,0)_60%)]"
              />

              <div className="relative z-10 p-4 sm:p-5 space-y-3.5">
                {/* Header with Custom Golden Shield Emblem */}
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#EFE0BC]/85">
                  <svg
                    viewBox="0 0 28 28"
                    fill="none"
                    className="w-6 h-6 shrink-0 drop-shadow-2xs"
                    aria-hidden="true"
                  >
                    <path
                      d="M14 2.5L23.5 6.2V13.6C23.5 19.3 19.4 23.6 14 25.5C8.6 23.6 4.5 19.3 4.5 13.6V6.2L14 2.5Z"
                      fill="#FFC43D"
                      stroke="#6B2B12"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M14 5.2L20.8 7.9V13.4C20.8 17.6 17.8 20.9 14 22.4C10.2 20.9 7.2 17.6 7.2 13.4V7.9L14 5.2Z"
                      fill="#FFE79E"
                      opacity="0.65"
                    />
                    <path
                      d="M14 9.5L15.1 12.2L17.8 13.2L15.1 14.2L14 16.9L12.9 14.2L10.2 13.2L12.9 12.2L14 9.5Z"
                      fill="#6B2B12"
                    />
                  </svg>
                  <h2
                    id="why-consult-heading"
                    className="font-serif text-[15px] sm:text-base font-bold text-[#6B2B12] leading-snug"
                  >
                    Why Consult on ASTRO MILAAN?
                  </h2>
                </div>

                {/* Live HTML Trust Points — right-padded cleanly clear of the bottom-right hourglass & lotus */}
                <ul className="space-y-2.5 pr-[112px] sm:pr-[124px] xl:pr-[108px] pb-3">
                  {[
                    'Verified & Experienced Astrologers',
                    'Chat, Audio & Video Consultation',
                    'Transparent Per-Minute Pricing',
                    'Private & Confidential',
                  ].map(item => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs sm:text-[12.5px] font-medium text-[#3A281E] leading-snug"
                    >
                      <span
                        className="w-5 h-5 mt-0.5 rounded-full bg-[#FFF0C2] border border-[#E5BE67] text-[#6B2B12] flex items-center justify-center shrink-0 shadow-2xs"
                        aria-hidden="true"
                      >
                        <Check className="w-3 h-3 stroke-[2.6]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};
