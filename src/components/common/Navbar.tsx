import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useAstrologyAuth } from '../../context/AstrologyAuthContext';
import { NavigationTab, AstroSubPageItem } from '../../types';
import { ASSETS } from '../../data/mockData';
import {
  HOROSCOPE_NAV_ITEMS,
  FREE_SERVICES_NAV_ITEMS,
  CALCULATORS_NAV_ITEMS,
  PANCHANG_NAV_ITEMS
} from '../../data/astrologyNavData';
import { ImageWithFallback } from './ImageWithFallback';

export const BRAND_NAME = "ASTRO MILAAN"; // Configurable wordmark

type AstroDropdownId = 'horoscope' | 'free_services' | 'calculators' | 'panchang' | 'consultation';

export const Navbar: React.FC = () => {
  const { 
    currentTab, 
    setCurrentTab, 
    cartItemCount, 
    setIsCartOpen,
    astroCartItemCount,
    setIsAstroCartOpen,
    goToAstrology,
    backToMatrimonial,
    user,
    totalMatrimonialUnread,
    totalAstrologyUnread,
    isAuthenticated,
    hasServerCustomerSession,
    openAuthModal,
    openProfileModal,
    logout,
    activeAstroSubPage,
    openAstroSubPage,
    horoscopeRoute,
    compatibilityRoute,
    tarotRoute,
    consultationModeFilter,
    openConsultationDirectory,
    setAstroAccountSubTab
  } = useApp();

  const {
    customer: astroCustomer,
    isAuthenticated: isAstroCustomerAuthenticated,
    openAuthModal: openAstroAuthModal,
    logout: logoutAstroCustomer,
  } = useAstrologyAuth();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [openAstroDropdown, setOpenAstroDropdown] = useState<AstroDropdownId | null>(null);
  const [mobileExpandedDropdown, setMobileExpandedDropdown] = useState<AstroDropdownId | null>(null);

  const hoverTimeoutRef = useRef<number | null>(null);
  const navContainerRef = useRef<HTMLElement | null>(null);

  // Pure Matrimonial Navigation Links (unchanged)
  const matrimonialNavLinks: { label: string; tab: NavigationTab; badge?: string }[] = [
    { label: 'Home', tab: 'matrimonial' },
    { label: 'Discover Matches', tab: 'matches' },
    { label: 'Requests', tab: 'requests' },
    { label: 'Shortlist', tab: 'shortlist' },
    { 
      label: 'Matrimonial Chats', 
      tab: 'matrimonial_chats', 
      badge: totalMatrimonialUnread > 0 ? String(totalMatrimonialUnread) : undefined 
    },
    { label: 'Gifts Store', tab: 'gifts' },
    { label: 'Verification', tab: 'verification' },
    { label: 'My Account', tab: 'account' },
  ];

  const isLanding = currentTab === 'landing';
  const isAstrology = 
    currentTab === 'astrology' ||
    currentTab === 'astro_home' ||
    currentTab === 'astrologers' ||
    currentTab === 'astrology_chats' ||
    currentTab === 'live_sessions' ||
    currentTab === 'astro_store' ||
    currentTab === 'my_consultations' ||
    currentTab === 'astro_account' ||
    currentTab === 'astrologer_workspace' ||
    currentTab === 'games';

  // Dynamic favicon and app-icon update based on active experience
  useEffect(() => {
    const activeLogoUrl = isAstrology ? ASSETS.astrologyLogo : ASSETS.matrimonialLogo;

    const favicon = document.querySelector("link[rel*='icon']") as HTMLLinkElement | null;
    if (favicon) {
      favicon.href = activeLogoUrl;
    }
    const appleTouch = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
    if (appleTouch) {
      appleTouch.href = activeLogoUrl;
    }
  }, [isAstrology]);

  // Escape-to-close and click-outside handler for dropdowns & menus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenAstroDropdown(null);
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setOpenAstroDropdown(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const clearHoverTimer = () => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const handleDropdownMouseEnter = (id: AstroDropdownId) => {
    clearHoverTimer();
    setOpenAstroDropdown(id);
  };

  const handleDropdownMouseLeave = () => {
    clearHoverTimer();
    hoverTimeoutRef.current = window.setTimeout(() => {
      setOpenAstroDropdown(null);
    }, 150);
  };

  const toggleDropdownClick = (id: AstroDropdownId) => {
    clearHoverTimer();
    setOpenAstroDropdown(prev => (prev === id ? null : id));
  };

  // Keyboard navigation helper for dropdown triggers and menu items
  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, id: AstroDropdownId) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpenAstroDropdown(id);
      requestAnimationFrame(() => {
        const menuEl = document.getElementById(`astro-menu-${id}`);
        const firstItem = menuEl?.querySelector<HTMLButtonElement>('[role="menuitem"]');
        firstItem?.focus();
      });
    } else if (e.key === 'Escape') {
      setOpenAstroDropdown(null);
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, id: AstroDropdownId) => {
    const menuEl = document.getElementById(`astro-menu-${id}`);
    if (!menuEl) return;
    const items = Array.from(menuEl.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
      items[nextIndex]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
      items[prevIndex]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpenAstroDropdown(null);
      const triggerEl = document.getElementById(`astro-trigger-${id}`);
      triggerEl?.focus();
    }
  };

  const handleSelectAstroSubPage = (item: AstroSubPageItem) => {
    openAstroSubPage(item);
    setOpenAstroDropdown(null);
    setIsMobileMenuOpen(false);
  };

  // Remove the top navigation header on the main landing page only
  if (isLanding) {
    return null;
  }

  // Active state flags for Astrology Customer navigation
  const isAstroHomeActive =
    (currentTab === 'astro_home' || currentTab === 'astrology') &&
    !activeAstroSubPage &&
    !horoscopeRoute.isActive &&
    !compatibilityRoute.isActive &&
    !tarotRoute.isActive;
  const isHoroscopeActive =
    horoscopeRoute.isActive || activeAstroSubPage?.category === 'Horoscope';
  const isFreeServicesActive =
    tarotRoute.isActive ||
    compatibilityRoute.isActive ||
    activeAstroSubPage?.category === 'Free Services';
  const isCalculatorsActive = activeAstroSubPage?.category === 'Calculators';
  const isPanchangActive = activeAstroSubPage?.category === 'Panchang';
  const isConsultationActive = currentTab === 'astrologers';
  const isGamesActive = currentTab === 'games';
  const isLiveSessionsActive = currentTab === 'live_sessions';
  const isAstrologerChatsActive = currentTab === 'astrology_chats';
  const isAstroStoreActive = currentTab === 'astro_store';
  const isAstroAccountActive = currentTab === 'astro_account' || currentTab === 'my_consultations';

  const isHoroscopeSubItemActive = (slug: string): boolean => {
    if (!horoscopeRoute.isActive) return activeAstroSubPage?.slug === slug;
    if (horoscopeRoute.viewMode === 'signs') return false;
    if (slug === 'daily-horoscope') return horoscopeRoute.period === 'daily' && horoscopeRoute.dayVariant === 'today';
    if (slug === 'tomorrows-horoscope') return horoscopeRoute.period === 'daily' && horoscopeRoute.dayVariant === 'tomorrow';
    if (slug === 'yesterdays-horoscope') return horoscopeRoute.period === 'daily' && horoscopeRoute.dayVariant === 'yesterday';
    if (slug === 'weekly-horoscope') return horoscopeRoute.period === 'weekly';
    if (slug === 'monthly-horoscope') return horoscopeRoute.period === 'monthly';
    if (slug === 'yearly-horoscope') return horoscopeRoute.period === 'yearly';
    return false;
  };

  return (
    <header className={`sticky top-0 z-40 w-full backdrop-blur-md transition-colors duration-300 border-b ${
      isAstrology 
        ? 'bg-[#FFFDF9]/95 border-[#FFE5A3]' 
        : 'bg-white/95 border-rose-100'
    }`}>
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-2">
        
        {/* Zone 1: Section Logo (Contained proportions, no distortion) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              if (isAstrology) {
                setCurrentTab('astro_home');
              } else if (!isLanding) {
                setCurrentTab('matrimonial');
              } else {
                setCurrentTab('landing');
              }
              setOpenAstroDropdown(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded-lg flex items-center"
            aria-label={isAstrology ? "Astrology Home" : "Matrimonial Home"}
          >
            {isAstrology ? (
              <img
                src={ASSETS.astrologyLogo}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
                }}
                alt="Astrology Logo"
                className="h-9 sm:h-11 w-auto max-h-11 object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <img
                src={ASSETS.matrimonialLogo}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = ASSETS.matrimonialLogoRemote;
                }}
                alt="Matrimonial Logo"
                className="h-10 sm:h-12 w-auto max-h-12 object-contain"
                referrerPolicy="no-referrer"
              />
            )}
          </button>
        </div>

        {/* Zone 2: Navigation Links (Matrimonial vs Astrology) */}
        {!isAstrology ? (
          <nav aria-label="Matrimonial Primary Navigation" className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {matrimonialNavLinks.map(link => {
              const isActive = currentTab === link.tab;
              return (
                <button
                  key={link.tab}
                  onClick={() => {
                    setCurrentTab(link.tab);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isActive 
                      ? 'text-[#BB0647] font-semibold' 
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <span>{link.label}</span>
                  {link.badge && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#E90058] text-white">
                      {link.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#E90058]" />
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          /* ASTROLOGY CUSTOMER PRIMARY NAVIGATION (9 items with dropdowns) */
          <nav
            ref={navContainerRef}
            aria-label="Astrology Primary Navigation"
            className="hidden xl:flex items-center gap-0.5 text-xs font-medium min-w-0"
          >
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => {
                setCurrentTab('astro_home');
                setOpenAstroDropdown(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isAstroHomeActive ? 'page' : undefined}
              className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                isAstroHomeActive
                  ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                  : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
              }`}
            >
              <span>Home</span>
              {isAstroHomeActive && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
              )}
            </button>

            {/* 2. Horoscope — Dropdown (6 items) */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('horoscope')}
              onMouseLeave={handleDropdownMouseLeave}
            >
              <button
                id="astro-trigger-horoscope"
                type="button"
                onClick={() => toggleDropdownClick('horoscope')}
                onKeyDown={(e) => handleTriggerKeyDown(e, 'horoscope')}
                aria-haspopup="true"
                aria-expanded={openAstroDropdown === 'horoscope'}
                aria-controls="astro-menu-horoscope"
                className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isHoroscopeActive || openAstroDropdown === 'horoscope'
                    ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                    : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Horoscope</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${openAstroDropdown === 'horoscope' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isHoroscopeActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
                )}
              </button>

              {openAstroDropdown === 'horoscope' && (
                <div
                  id="astro-menu-horoscope"
                  role="menu"
                  aria-label="Horoscope submenu"
                  onKeyDown={(e) => handleMenuKeyDown(e, 'horoscope')}
                  className="absolute left-0 top-full pt-2 w-60 z-50"
                >
                  <div className="rounded-xl bg-[#FFFDF9] border border-[#FFE5A3] shadow-xl p-2 space-y-0.5">
                    <div className="px-3 py-1.5 border-b border-[#FFE5A3]/60 mb-1 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">Horoscope</span>
                      <span className="text-[10px] text-[#85420E]/80">6 Cycles</span>
                    </div>
                    {HOROSCOPE_NAV_ITEMS.map((item) => {
                      const isItemActive = isHoroscopeSubItemActive(item.slug);
                      return (
                        <button
                          key={item.slug}
                          role="menuitem"
                          type="button"
                          onClick={() => handleSelectAstroSubPage(item)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                            isItemActive
                              ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                              : 'text-neutral-700 hover:bg-[#FFF6DF] hover:text-[#85420E]'
                          }`}
                        >
                          <span>{item.label}</span>
                          {isItemActive && <span className="text-[#85420E] font-bold">●</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Free Services — Dropdown (4 items) */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('free_services')}
              onMouseLeave={handleDropdownMouseLeave}
            >
              <button
                id="astro-trigger-free_services"
                type="button"
                onClick={() => toggleDropdownClick('free_services')}
                onKeyDown={(e) => handleTriggerKeyDown(e, 'free_services')}
                aria-haspopup="true"
                aria-expanded={openAstroDropdown === 'free_services'}
                aria-controls="astro-menu-free_services"
                className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isFreeServicesActive || openAstroDropdown === 'free_services'
                    ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                    : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Free Services</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${openAstroDropdown === 'free_services' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isFreeServicesActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
                )}
              </button>

              {openAstroDropdown === 'free_services' && (
                <div
                  id="astro-menu-free_services"
                  role="menu"
                  aria-label="Free Services submenu"
                  onKeyDown={(e) => handleMenuKeyDown(e, 'free_services')}
                  className="absolute left-0 top-full pt-2 w-60 z-50"
                >
                  <div className="rounded-xl bg-[#FFFDF9] border border-[#FFE5A3] shadow-xl p-2 space-y-0.5">
                    <div className="px-3 py-1.5 border-b border-[#FFE5A3]/60 mb-1 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">Free Services</span>
                      <span className="text-[10px] text-[#85420E]/80">4 Tools</span>
                    </div>
                    {FREE_SERVICES_NAV_ITEMS.map((item) => {
                      const isItemActive =
                        activeAstroSubPage?.slug === item.slug ||
                        (item.slug === 'compatibility' && compatibilityRoute.isActive) ||
                        (item.slug === 'tarot' && tarotRoute.isActive);
                      return (
                        <button
                          key={item.slug}
                          role="menuitem"
                          type="button"
                          onClick={() => handleSelectAstroSubPage(item)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                            isItemActive
                              ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                              : 'text-neutral-700 hover:bg-[#FFF6DF] hover:text-[#85420E]'
                          }`}
                        >
                          <span>{item.label}</span>
                          {isItemActive && <span className="text-[#85420E] font-bold">●</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Calculators — Mega-Menu Dropdown (24 items) */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('calculators')}
              onMouseLeave={handleDropdownMouseLeave}
            >
              <button
                id="astro-trigger-calculators"
                type="button"
                onClick={() => toggleDropdownClick('calculators')}
                onKeyDown={(e) => handleTriggerKeyDown(e, 'calculators')}
                aria-haspopup="true"
                aria-expanded={openAstroDropdown === 'calculators'}
                aria-controls="astro-menu-calculators"
                className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isCalculatorsActive || openAstroDropdown === 'calculators'
                    ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                    : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Calculators</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${openAstroDropdown === 'calculators' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isCalculatorsActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
                )}
              </button>

              {openAstroDropdown === 'calculators' && (
                <div
                  id="astro-menu-calculators"
                  role="menu"
                  aria-label="Calculators mega-menu"
                  onKeyDown={(e) => handleMenuKeyDown(e, 'calculators')}
                  className="fixed left-1/2 -translate-x-1/2 top-16 pt-2 w-[94vw] max-w-4xl z-50"
                >
                  <div className="rounded-2xl bg-[#FFFDF9] border border-[#FFE5A3] shadow-2xl p-4 sm:p-5">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#FFE5A3]/70">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
                          Vedic & Numerology Calculators
                        </span>
                        <p className="text-[11px] text-neutral-500">
                          Explore all 24 astrological, natal chart, and numerology calculators
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#FFF6DF] text-[#85420E] border border-[#FFC43D]/50">
                        24 Calculators
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-x-3 gap-y-1 max-h-[70vh] overflow-y-auto pr-1">
                      {CALCULATORS_NAV_ITEMS.map((item) => {
                        const isItemActive = activeAstroSubPage?.slug === item.slug;
                        return (
                          <button
                            key={item.slug}
                            role="menuitem"
                            type="button"
                            onClick={() => handleSelectAstroSubPage(item)}
                            className={`text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                              isItemActive
                                ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                                : 'text-neutral-700 hover:bg-[#FFF6DF] hover:text-[#85420E]'
                            }`}
                          >
                            <span className="truncate">{item.label}</span>
                            {isItemActive && <span className="text-[#85420E] font-bold shrink-0">●</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 5. Panchang — Dropdown (7 items in 2-column menu) */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('panchang')}
              onMouseLeave={handleDropdownMouseLeave}
            >
              <button
                id="astro-trigger-panchang"
                type="button"
                onClick={() => toggleDropdownClick('panchang')}
                onKeyDown={(e) => handleTriggerKeyDown(e, 'panchang')}
                aria-haspopup="true"
                aria-expanded={openAstroDropdown === 'panchang'}
                aria-controls="astro-menu-panchang"
                className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isPanchangActive || openAstroDropdown === 'panchang'
                    ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                    : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Panchang</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${openAstroDropdown === 'panchang' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isPanchangActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
                )}
              </button>

              {openAstroDropdown === 'panchang' && (
                <div
                  id="astro-menu-panchang"
                  role="menu"
                  aria-label="Panchang submenu"
                  onKeyDown={(e) => handleMenuKeyDown(e, 'panchang')}
                  className="absolute left-0 top-full pt-2 w-[380px] z-50"
                >
                  <div className="rounded-xl bg-[#FFFDF9] border border-[#FFE5A3] shadow-xl p-3">
                    <div className="px-2 pb-2 mb-2 border-b border-[#FFE5A3]/60 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">Daily Vedic Panchang</span>
                      <span className="text-[10px] text-[#85420E]/80">{PANCHANG_NAV_ITEMS.length} Sections</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {PANCHANG_NAV_ITEMS.map((item) => {
                        const isItemActive = activeAstroSubPage?.slug === item.slug;
                        return (
                          <button
                            key={item.slug}
                            role="menuitem"
                            type="button"
                            onClick={() => handleSelectAstroSubPage(item)}
                            className={`text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                              isItemActive
                                ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                                : 'text-neutral-700 hover:bg-[#FFF6DF] hover:text-[#85420E]'
                            }`}
                          >
                            <span className="truncate">{item.label}</span>
                            {isItemActive && <span className="text-[#85420E] font-bold shrink-0">●</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Games */}
            <button
              type="button"
              onClick={() => {
                setCurrentTab('games');
                setOpenAstroDropdown(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isGamesActive ? 'page' : undefined}
              className={`relative whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                isGamesActive
                  ? 'px-4 py-1.5 rounded-full bg-[#F1BA43] hover:bg-[#eab034] text-[#3D1A0D] font-bold text-xs xl:text-[13px] shadow-xs'
                  : 'px-2 xl:px-2.5 py-1.5 rounded-lg text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50 text-xs xl:text-[13px]'
              }`}
            >
              <span>Games</span>
            </button>

            {/* 6. Consultation — Dropdown (Chat with Astrologer, Call with Astrologer) */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter('consultation')}
              onMouseLeave={handleDropdownMouseLeave}
            >
              <button
                id="astro-trigger-consultation"
                type="button"
                onClick={() => toggleDropdownClick('consultation')}
                onKeyDown={(e) => handleTriggerKeyDown(e, 'consultation')}
                aria-haspopup="true"
                aria-expanded={openAstroDropdown === 'consultation'}
                aria-controls="astro-menu-consultation"
                className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isConsultationActive || openAstroDropdown === 'consultation'
                    ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                    : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Consultation</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${openAstroDropdown === 'consultation' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {isConsultationActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
                )}
              </button>

              {openAstroDropdown === 'consultation' && (
                <div
                  id="astro-menu-consultation"
                  role="menu"
                  aria-label="Consultation submenu"
                  onKeyDown={(e) => handleMenuKeyDown(e, 'consultation')}
                  className="absolute left-0 top-full pt-2 w-64 z-50"
                >
                  <div className="rounded-xl bg-[#FFFDF9] border border-[#FFE5A3] shadow-xl p-2 space-y-1">
                    <div className="px-3 py-1.5 border-b border-[#FFE5A3]/60 mb-1 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">Expert Consultation</span>
                      <span className="text-[10px] text-[#85420E]/80">2-Min Trial</span>
                    </div>

                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        openConsultationDirectory('chat');
                        setOpenAstroDropdown(null);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        isConsultationActive && consultationModeFilter === 'chat'
                          ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                          : 'text-neutral-700 hover:bg-[#FFF6DF] hover:text-[#85420E]'
                      }`}
                    >
                      <div>
                        <span className="block font-semibold">Chat with Astrologer</span>
                        <span className="block text-[11px] text-neutral-500 font-normal">Instant encrypted chat & booking</span>
                      </div>
                      <span className="text-[#85420E]">→</span>
                    </button>

                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        openConsultationDirectory('call');
                        setOpenAstroDropdown(null);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        isConsultationActive && consultationModeFilter === 'call'
                          ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                          : 'text-neutral-700 hover:bg-[#FFF6DF] hover:text-[#85420E]'
                      }`}
                    >
                      <div>
                        <span className="block font-semibold">Call with Astrologer</span>
                        <span className="block text-[11px] text-neutral-500 font-normal">1-on-1 voice & video consultations</span>
                      </div>
                      <span className="text-[#85420E]">→</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 7. Live Sessions */}
            <button
              type="button"
              onClick={() => {
                setCurrentTab('live_sessions');
                setOpenAstroDropdown(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isLiveSessionsActive ? 'page' : undefined}
              className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                isLiveSessionsActive
                  ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                  : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
              }`}
            >
              <span>Live Sessions</span>
              {isLiveSessionsActive && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
              )}
            </button>

            {/* 8. Astrologer Chats */}
            <button
              type="button"
              onClick={() => {
                setCurrentTab('astrology_chats');
                setOpenAstroDropdown(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isAstrologerChatsActive ? 'page' : undefined}
              className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                isAstrologerChatsActive
                  ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                  : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
              }`}
            >
              <span>Astrologer Chats</span>
              {totalAstrologyUnread > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#FFC43D] text-[#29252A]">
                  {totalAstrologyUnread}
                </span>
              )}
              {isAstrologerChatsActive && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
              )}
            </button>

            {/* 9. Store */}
            <button
              type="button"
              onClick={() => {
                setCurrentTab('astro_store');
                setOpenAstroDropdown(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isAstroStoreActive ? 'page' : undefined}
              className={`relative px-2 xl:px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                isAstroStoreActive
                  ? 'text-[#85420E] font-semibold bg-[#FFF6DF]/80'
                  : 'text-neutral-700 hover:text-[#85420E] hover:bg-[#FFF6DF]/50'
              }`}
            >
              <span>Store</span>
              {isAstroStoreActive && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC43D]" />
              )}
            </button>
          </nav>
        )}

        {/* Zone 3: Section-Switch Button + Cart + Account Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          
          {/* SECTION SWITCH BUTTON:
              Inside Matrimonial -> "Talk to Astrologer"
              Inside Astrology -> "Back to Matrimonial"
          */}
          {!isAstrology ? (
            <button
              onClick={goToAstrology}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
              title="Navigate to separate Astrology experience"
            >
              <span>Talk to Astrologer</span>
              <span className="text-neutral-400">→</span>
            </button>
          ) : (
            <button
              onClick={backToMatrimonial}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border border-[#85420E]/30 bg-[#FFF6DF] hover:bg-[#FFC43D]/30 text-[#85420E] transition-colors cursor-pointer whitespace-nowrap shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              title="Return to Matrimonial life partner discovery"
            >
              <span className="2xl:hidden">← Matrimonial</span>
              <span className="hidden 2xl:inline">← Back to Matrimonial</span>
            </button>
          )}

          {/* Cart Drawer Trigger: Gifts Cart in Matrimonial, Astrology Cart in Astrology */}
          {!isAstrology ? (
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 text-neutral-600 hover:text-[#BB0647] rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
              aria-label="Open Gifts Cart"
              title="View Gifts Cart"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {cartItemCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-[#E90058] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                  {cartItemCount}
                </span>
              )}
            </button>
          ) : (
            <button
              onClick={() => setIsAstroCartOpen(true)}
              className="relative p-2 text-neutral-700 hover:text-[#85420E] rounded-md hover:bg-[#FFF6DF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              aria-label="Open Astrology Cart"
              title="View Astrology Store Cart"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {astroCartItemCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-[#FFC43D] text-[#29252A] text-[10px] font-bold rounded-full flex items-center justify-center leading-none shadow-2xs">
                  {astroCartItemCount}
                </span>
              )}
            </button>
          )}

          {/* Astrology Website Customer Controls:
              Before login -> Login & Sign Up buttons (open Customer Auth popup in-place)
              After login  -> Wallet + Customer Profile Avatar & Name -> My Profile, My Account, Logout
          */}
          {isAstrology ? (
            !isAstroCustomerAuthenticated || !astroCustomer ? (
              <div className="flex items-center gap-1.5" data-testid="navbar-guest-auth-actions">
                <button
                  type="button"
                  onClick={() => openAstroAuthModal('login')}
                  data-testid="navbar-login-btn"
                  className="inline-flex items-center px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#85420E]/40 bg-[#FFFDF7] hover:bg-[#FFF6DF] text-[#6B2B12] text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => openAstroAuthModal('signup')}
                  data-testid="navbar-signup-btn"
                  className="inline-flex items-center px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#3B180A] border border-[#D99B26] text-[11px] sm:text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign Up
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2" data-testid="navbar-authenticated-customer">
                {/* Authoritative Astrology Customer Wallet Balance */}
                <button
                  type="button"
                  onClick={() => {
                    setAstroAccountSubTab('wallet');
                    setCurrentTab('astro_account');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  data-testid="navbar-wallet-badge"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-[#FFFDF7] border border-[#8C3B1A] text-[11px] sm:text-xs font-bold shadow-2xs transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                  title="Open My Wallet"
                >
                  <span className="hidden sm:inline">Wallet:</span>
                  <span>₹{Math.max(0, Number(astroCustomer.wallet_balance) || 0).toLocaleString('en-IN')}</span>
                </button>

                {/* Astrology Customer Avatar & 4-Section Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    aria-haspopup="true"
                    aria-expanded={isUserMenuOpen}
                    data-testid="navbar-customer-menu-btn"
                    className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border border-[#E8C067] bg-[#FFF8E6] hover:bg-[#FFF0CC] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
                    aria-label="Astrology Customer Menu"
                    title={`${astroCustomer.full_name} — Astrology Account`}
                  >
                    {astroCustomer.profile_photo_url ? (
                      <img
                        src={astroCustomer.profile_photo_url}
                        alt={astroCustomer.full_name}
                        className="w-7 h-7 rounded-full object-cover border border-[#FFC43D] shrink-0"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-[#6B2B12] text-[#FFC43D] border border-[#FFC43D] flex items-center justify-center text-[11px] font-bold shrink-0">
                        {(astroCustomer.full_name || 'AM')
                          .trim()
                          .split(/\s+/)
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </span>
                    )}
                    <span
                      data-testid="navbar-customer-name"
                      className="hidden sm:inline max-w-[110px] truncate text-xs font-bold text-[#3B180A]"
                    >
                      {astroCustomer.full_name}
                    </span>
                    <svg
                      className={`w-3.5 h-3.5 text-[#85420E] transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {isUserMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsUserMenuOpen(false)}
                      />
                      <div
                        role="menu"
                        aria-label="Astrology customer account menu"
                        data-testid="navbar-customer-dropdown"
                        className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-[#FFE5A3] shadow-xl py-3 px-3 z-50 animate-in fade-in slide-in-from-top-2 text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="pb-2.5 mb-2 border-b border-neutral-100">
                          <p className="font-bold text-[#3B180A] truncate">{astroCustomer.full_name}</p>
                          <p className="text-[11px] text-neutral-500 truncate">{astroCustomer.email}</p>
                        </div>

                        <div className="space-y-1 py-1">
                          <button
                            role="menuitem"
                            type="button"
                            data-testid="menu-my-profile-btn"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              setAstroAccountSubTab('profile');
                              setCurrentTab('astro_account');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-lg font-semibold text-[#3B180A] hover:bg-[#FFF6DF] hover:text-[#85420E] flex items-center justify-between cursor-pointer transition-colors"
                          >
                            <span>My Profile</span>
                            <span className="text-[#85420E]">→</span>
                          </button>

                          <button
                            role="menuitem"
                            type="button"
                            data-testid="menu-my-consultations-btn"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              setAstroAccountSubTab('consultations');
                              setCurrentTab('astro_account');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-lg font-semibold text-[#3B180A] hover:bg-[#FFF6DF] hover:text-[#85420E] flex items-center justify-between cursor-pointer transition-colors"
                          >
                            <span>My Consultations</span>
                            <span className="text-[#85420E]">→</span>
                          </button>

                          <button
                            role="menuitem"
                            type="button"
                            data-testid="menu-my-wallet-btn"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              setAstroAccountSubTab('wallet');
                              setCurrentTab('astro_account');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-lg font-semibold text-[#3B180A] hover:bg-[#FFF6DF] hover:text-[#85420E] flex items-center justify-between cursor-pointer transition-colors"
                          >
                            <span>My Wallet</span>
                            <span className="text-[#85420E]">→</span>
                          </button>

                          <button
                            role="menuitem"
                            type="button"
                            data-testid="menu-my-orders-btn"
                            onClick={() => {
                              setIsUserMenuOpen(false);
                              setAstroAccountSubTab('orders');
                              setCurrentTab('astro_account');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-lg font-semibold text-[#3B180A] hover:bg-[#FFF6DF] hover:text-[#85420E] flex items-center justify-between cursor-pointer transition-colors"
                          >
                            <span>Product Orders & Tracking</span>
                            <span className="text-[#85420E]">→</span>
                          </button>
                        </div>

                        <div className="pt-2 mt-2 border-t border-neutral-100">
                          <button
                            role="menuitem"
                            type="button"
                            data-testid="menu-logout-btn"
                            onClick={async () => {
                              setIsUserMenuOpen(false);
                              await logoutAstroCustomer();
                              setCurrentTab('astro_home');
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer flex items-center justify-between transition-colors text-red-700 hover:bg-red-50"
                          >
                            <span>Logout</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          ) : !isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => openAuthModal('login')}
                className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#BB0647]/40 text-[#BB0647] hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => openAuthModal('signup')}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#E90058] hover:bg-[#BB0647] text-white transition-colors cursor-pointer shadow-2xs"
              >
                Sign Up
              </button>
            </div>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                aria-haspopup="true"
                aria-expanded={isUserMenuOpen}
                className="flex items-center gap-2 p-1 rounded-full transition-all cursor-pointer hover:ring-2 hover:ring-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
                aria-label="User Account Menu"
                title={`${user.fullName} (${user.role})`}
              >
                <ImageWithFallback
                  src={user.avatarUrl}
                  alt={`Profile photo of ${user.fullName}`}
                  fallbackTitle={user.fullName}
                  className="w-8 h-8 rounded-full object-cover border border-rose-200 shrink-0"
                />
              </button>

              {isUserMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsUserMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    aria-label="Account menu"
                    className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-neutral-200 shadow-xl py-3 px-3 z-50 animate-in fade-in slide-in-from-top-2 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="pb-2.5 mb-2 border-b border-neutral-100 flex items-center justify-between">
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-neutral-900 truncate">{user.fullName}</p>
                        <p className="text-[11px] text-neutral-500 truncate">{user.email}</p>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded capitalize shrink-0 bg-rose-50 text-[#BB0647]">
                        {user.role}
                      </span>
                    </div>

                    <div className="space-y-1 py-1">
                      <button
                        role="menuitem"
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          setCurrentTab('account');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg font-semibold flex items-center justify-between cursor-pointer transition-colors text-neutral-700 hover:bg-neutral-100"
                      >
                        <span>👤 My Account Settings</span>
                        <span className="text-neutral-400">→</span>
                      </button>
                    </div>

                    <div className="pt-2 mt-2 border-t border-neutral-100 space-y-1">
                      <button
                        role="menuitem"
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer flex items-center justify-between transition-colors text-rose-600 hover:bg-rose-50"
                      >
                        <span>🚪 Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-expanded={isMobileMenuOpen}
            className={`${isAstrology ? 'xl:hidden' : 'lg:hidden'} p-2 text-neutral-600 hover:text-neutral-900 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]`}
            aria-label="Toggle mobile menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className={`${isAstrology ? 'xl:hidden' : 'lg:hidden'} border-t px-4 pt-3 pb-6 space-y-3 max-h-[calc(100vh-4.5rem)] overflow-y-auto overscroll-contain animate-in slide-in-from-top-2 ${
          isAstrology ? 'bg-[#FFFDF9] border-[#FFE5A3]' : 'bg-white border-rose-100'
        }`}>
          {/* Mobile Drawer Section Logo */}
          <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
            <img
              src={isAstrology ? ASSETS.astrologyLogo : ASSETS.matrimonialLogo}
              onError={(e) => {
                (e.target as HTMLImageElement).src = isAstrology ? ASSETS.astrologyLogoRemote : ASSETS.matrimonialLogoRemote;
              }}
              alt={isAstrology ? "Astrology Logo" : "Matrimonial Logo"}
              className="h-9 w-auto max-h-9 object-contain"
              referrerPolicy="no-referrer"
            />
            <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm ${
              isAstrology 
                ? 'bg-[#FFF6DF] text-[#85420E] border border-[#FFC43D]/50' 
                : 'bg-[#FCE5ED] text-[#BB0647]'
            }`}>
              {isAstrology ? "Astrology" : "Matrimonial"}
            </span>
          </div>

          {/* Mobile Switch button */}
          {!isAstrology ? (
            <button
              onClick={() => {
                goToAstrology();
                setIsMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-xs font-semibold border border-neutral-300 bg-neutral-50 text-neutral-800"
            >
              <span>Talk to Astrologer →</span>
            </button>
          ) : (
            <button
              onClick={() => {
                backToMatrimonial();
                setIsMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-xs font-semibold border border-[#85420E]/30 bg-[#FFF6DF] text-[#85420E]"
            >
              <span>← Back to Matrimonial</span>
            </button>
          )}

          {!isAstrology ? (
            <div className="grid grid-cols-2 gap-2 pt-2">
              {matrimonialNavLinks.map(link => {
                const isActive = currentTab === link.tab;
                return (
                  <button
                    key={link.tab}
                    onClick={() => {
                      setCurrentTab(link.tab);
                      setIsMobileMenuOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`text-left px-3 py-2 rounded-md text-xs font-medium transition-colors flex items-center justify-between ${
                      isActive 
                        ? 'bg-[#FCE5ED] text-[#BB0647] font-semibold' 
                        : 'text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <span>{link.label}</span>
                    {link.badge && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-[#E90058] text-white">
                        {link.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            /* Mobile Astrology Customer Navigation (9 Main Items + Accordion Dropdowns) */
            <div className="space-y-1.5 pt-1" role="navigation" aria-label="Astrology Mobile Navigation">
              {/* 1. Home */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('astro_home');
                  setIsMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                  isAstroHomeActive
                    ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                    : 'text-neutral-800 hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Home</span>
              </button>

              {/* 2. Horoscope Accordion (6 items) */}
              <div className="rounded-lg border border-[#FFE5A3]/70 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setMobileExpandedDropdown(prev => (prev === 'horoscope' ? null : 'horoscope'))}
                  aria-expanded={mobileExpandedDropdown === 'horoscope'}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${
                    isHoroscopeActive || mobileExpandedDropdown === 'horoscope'
                      ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                      : 'text-neutral-800 hover:bg-[#FFF6DF]/40'
                  }`}
                >
                  <span>Horoscope</span>
                  <svg className={`w-4 h-4 transition-transform ${mobileExpandedDropdown === 'horoscope' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {mobileExpandedDropdown === 'horoscope' && (
                  <div className="p-2 bg-[#FFFDF9] border-t border-[#FFE5A3]/50 space-y-1">
                    {HOROSCOPE_NAV_ITEMS.map(item => {
                      const isItemActive = isHoroscopeSubItemActive(item.slug);
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => handleSelectAstroSubPage(item)}
                          className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center justify-between ${
                            isItemActive
                              ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                              : 'text-neutral-700 hover:bg-[#FFF6DF]/60'
                          }`}
                        >
                          <span>{item.label}</span>
                          {isItemActive && <span className="text-[#85420E]">●</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Free Services Accordion */}
              <div className="rounded-lg border border-[#FFE5A3]/70 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setMobileExpandedDropdown(prev => (prev === 'free_services' ? null : 'free_services'))}
                  aria-expanded={mobileExpandedDropdown === 'free_services'}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${
                    isFreeServicesActive || mobileExpandedDropdown === 'free_services'
                      ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                      : 'text-neutral-800 hover:bg-[#FFF6DF]/40'
                  }`}
                >
                  <span>Free Services</span>
                  <svg className={`w-4 h-4 transition-transform ${mobileExpandedDropdown === 'free_services' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {mobileExpandedDropdown === 'free_services' && (
                  <div className="p-2 bg-[#FFFDF9] border-t border-[#FFE5A3]/50 space-y-1">
                    {FREE_SERVICES_NAV_ITEMS.map(item => {
                      const isItemActive =
                        activeAstroSubPage?.slug === item.slug ||
                        (item.slug === 'compatibility' && compatibilityRoute.isActive) ||
                        (item.slug === 'tarot' && tarotRoute.isActive);
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => handleSelectAstroSubPage(item)}
                          className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center justify-between ${
                            isItemActive
                              ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                              : 'text-neutral-700 hover:bg-[#FFF6DF]/60'
                          }`}
                        >
                          <span>{item.label}</span>
                          {isItemActive && <span className="text-[#85420E]">●</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 4. Calculators Accordion (24 items) */}
              <div className="rounded-lg border border-[#FFE5A3]/70 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setMobileExpandedDropdown(prev => (prev === 'calculators' ? null : 'calculators'))}
                  aria-expanded={mobileExpandedDropdown === 'calculators'}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${
                    isCalculatorsActive || mobileExpandedDropdown === 'calculators'
                      ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                      : 'text-neutral-800 hover:bg-[#FFF6DF]/40'
                  }`}
                >
                  <span>Calculators</span>
                  <svg className={`w-4 h-4 transition-transform ${mobileExpandedDropdown === 'calculators' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {mobileExpandedDropdown === 'calculators' && (
                  <div className="p-2 bg-[#FFFDF9] border-t border-[#FFE5A3]/50 space-y-1 max-h-64 overflow-y-auto">
                    {CALCULATORS_NAV_ITEMS.map(item => {
                      const isItemActive = activeAstroSubPage?.slug === item.slug;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => handleSelectAstroSubPage(item)}
                          className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center justify-between ${
                            isItemActive
                              ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                              : 'text-neutral-700 hover:bg-[#FFF6DF]/60'
                          }`}
                        >
                          <span>{item.label}</span>
                          {isItemActive && <span className="text-[#85420E]">●</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 5. Panchang Accordion (7 items) */}
              <div className="rounded-lg border border-[#FFE5A3]/70 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setMobileExpandedDropdown(prev => (prev === 'panchang' ? null : 'panchang'))}
                  aria-expanded={mobileExpandedDropdown === 'panchang'}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${
                    isPanchangActive || mobileExpandedDropdown === 'panchang'
                      ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                      : 'text-neutral-800 hover:bg-[#FFF6DF]/40'
                  }`}
                >
                  <span>Panchang</span>
                  <svg className={`w-4 h-4 transition-transform ${mobileExpandedDropdown === 'panchang' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {mobileExpandedDropdown === 'panchang' && (
                  <div className="p-2 bg-[#FFFDF9] border-t border-[#FFE5A3]/50 grid grid-cols-2 gap-1">
                    {PANCHANG_NAV_ITEMS.map(item => {
                      const isItemActive = activeAstroSubPage?.slug === item.slug;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => handleSelectAstroSubPage(item)}
                          className={`text-left px-2.5 py-2 rounded-md text-xs flex items-center justify-between ${
                            isItemActive
                              ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                              : 'text-neutral-700 hover:bg-[#FFF6DF]/60'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          {isItemActive && <span className="text-[#85420E]">●</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Games */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('games');
                  setIsMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                  isGamesActive
                    ? 'bg-[#F1BA43] text-[#3D1A0D] font-bold shadow-xs'
                    : 'text-neutral-800 hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Games</span>
                {isGamesActive && <span className="text-[#3D1A0D] font-bold">●</span>}
              </button>

              {/* 6. Consultation Accordion (Chat with Astrologer, Call with Astrologer) */}
              <div className="rounded-lg border border-[#FFE5A3]/70 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setMobileExpandedDropdown(prev => (prev === 'consultation' ? null : 'consultation'))}
                  aria-expanded={mobileExpandedDropdown === 'consultation'}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${
                    isConsultationActive || mobileExpandedDropdown === 'consultation'
                      ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                      : 'text-neutral-800 hover:bg-[#FFF6DF]/40'
                  }`}
                >
                  <span>Consultation</span>
                  <svg className={`w-4 h-4 transition-transform ${mobileExpandedDropdown === 'consultation' ? 'rotate-180 text-[#85420E]' : 'text-neutral-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {mobileExpandedDropdown === 'consultation' && (
                  <div className="p-2 bg-[#FFFDF9] border-t border-[#FFE5A3]/50 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        openConsultationDirectory('chat');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center justify-between ${
                        isConsultationActive && consultationModeFilter === 'chat'
                          ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                          : 'text-neutral-700 hover:bg-[#FFF6DF]/60'
                      }`}
                    >
                      <span>Chat with Astrologer</span>
                      <span className="text-[#85420E]">→</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        openConsultationDirectory('call');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-md text-xs flex items-center justify-between ${
                        isConsultationActive && consultationModeFilter === 'call'
                          ? 'bg-[#FFF6DF] text-[#85420E] font-semibold'
                          : 'text-neutral-700 hover:bg-[#FFF6DF]/60'
                      }`}
                    >
                      <span>Call with Astrologer</span>
                      <span className="text-[#85420E]">→</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 7. Live Sessions */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('live_sessions');
                  setIsMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                  isLiveSessionsActive
                    ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                    : 'text-neutral-800 hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Live Sessions</span>
              </button>

              {/* 8. Astrologer Chats */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('astrology_chats');
                  setIsMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                  isAstrologerChatsActive
                    ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                    : 'text-neutral-800 hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Astrologer Chats</span>
                {totalAstrologyUnread > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFC43D] text-[#29252A]">
                    {totalAstrologyUnread}
                  </span>
                )}
              </button>

              {/* 9. Store */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('astro_store');
                  setIsMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                  isAstroStoreActive
                    ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/60'
                    : 'text-neutral-800 hover:bg-[#FFF6DF]/50'
                }`}
              >
                <span>Store</span>
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-neutral-200 text-xs text-neutral-600 space-y-2.5">
            {isAstrology ? (
              !isAstroCustomerAuthenticated || !astroCustomer ? (
                <div className="space-y-2">
                  <p className="text-[11px] text-neutral-500">Astrology Customer Account</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        openAstroAuthModal('login');
                      }}
                      className="py-2 px-3 text-xs font-semibold rounded-lg border text-center cursor-pointer border-[#85420E]/40 text-[#6B2B12] bg-[#FFF6DF]"
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        openAstroAuthModal('signup');
                      }}
                      className="py-2 px-3 text-xs font-bold rounded-lg text-center cursor-pointer shadow-2xs bg-[#FFC43D] text-[#3B180A] border border-[#D99B26]"
                    >
                      Sign Up
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="truncate block">
                        Signed in as <strong>{astroCustomer.full_name}</strong>
                      </span>
                    </div>
                    <span className="font-bold text-[#6B2B12] tabular-nums shrink-0">
                      ₹{Math.max(0, Number(astroCustomer.wallet_balance) || 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setAstroAccountSubTab('profile');
                        setCurrentTab('astro_account');
                      }}
                      className="text-xs text-[#6B2B12] font-bold hover:underline cursor-pointer"
                    >
                      My Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setAstroAccountSubTab('consultations');
                        setCurrentTab('astro_account');
                      }}
                      className="text-xs text-[#85420E] font-semibold hover:underline cursor-pointer"
                    >
                      Consultations
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setAstroAccountSubTab('wallet');
                        setCurrentTab('astro_account');
                      }}
                      className="text-xs text-[#85420E] font-semibold hover:underline cursor-pointer"
                    >
                      Wallet
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setAstroAccountSubTab('orders');
                        setCurrentTab('astro_account');
                      }}
                      className="text-xs text-[#85420E] font-semibold hover:underline cursor-pointer"
                    >
                      Orders
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setIsMobileMenuOpen(false);
                        await logoutAstroCustomer();
                        setCurrentTab('astro_home');
                      }}
                      className="ml-auto text-[11px] font-bold hover:underline cursor-pointer text-red-700"
                    >
                      Logout
                    </button>
                  </div>
                </>
              )
            ) : !isAuthenticated ? (
              <div className="space-y-2">
                <p className="text-[11px] text-neutral-500">Customer Account</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      openAuthModal('login');
                    }}
                    className="py-2 px-3 text-xs font-semibold rounded-lg border text-center cursor-pointer border-[#BB0647]/40 text-[#BB0647] bg-rose-50"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      openAuthModal('signup');
                    }}
                    className="py-2 px-3 text-xs font-bold rounded-lg text-center cursor-pointer shadow-2xs bg-[#E90058] text-white"
                  >
                    Sign Up
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate">Signed in as <strong>{user.fullName}</strong></span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-[#BB0647] font-bold shrink-0">
                      {user.role}
                    </span>
                  </div>
                  <span className="font-semibold text-[#BB0647]">
                    {user.connectionMembership.requestAllowance - user.connectionMembership.requestsUsed} Left
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      logout();
                    }}
                    className="ml-auto text-[11px] font-bold hover:underline cursor-pointer text-rose-600"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
