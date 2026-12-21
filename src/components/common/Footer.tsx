import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { BRAND_NAME } from './Navbar';
import { ASSETS, INITIAL_ASTROLOGY_REELS } from '../../data/mockData';
import {
  HOROSCOPE_NAV_ITEMS,
  FREE_SERVICES_NAV_ITEMS,
  CALCULATORS_NAV_ITEMS,
  PANCHANG_NAV_ITEMS,
  ABOUT_ASTRO_ITEM,
  SUPPORT_POLICIES_NAV_ITEMS
} from '../../data/astrologyNavData';
import { AstroSubPageItem } from '../../types';

interface DemoAccountConfig {
  id: 'customer' | 'astrologer' | 'admin';
  sectionTitle: string;
  shortTitle: string;
  badge: string;
  configured: boolean;
  email: string;
  password: string;
  note: string;
  loginButtonLabel: string;
}

const DEMO_ACCOUNTS: DemoAccountConfig[] = [
  {
    id: 'customer',
    sectionTitle: 'Astrology Customer Demo Login',
    shortTitle: 'Astrology Customer',
    badge: 'DEMO',
    configured: true,
    email: 'arjun.mehra@example.com',
    password: 'DemoSecure123!',
    note: 'Pre-loaded with consultation minutes & sample birth chart.',
    loginButtonLabel: 'Open Customer Login'
  },
  {
    id: 'astrologer',
    sectionTitle: 'Astrologer Demo Login',
    shortTitle: 'Astrologer',
    badge: 'DEMO',
    configured: true,
    email: 'acharya.vidyadhar@astro.example',
    password: 'jyotish123',
    note: 'Verified Vedic scholar portal with live queue & earnings.',
    loginButtonLabel: 'Open Astrologer Login'
  },
  {
    id: 'admin',
    sectionTitle: 'Admin Demo Login',
    shortTitle: 'Admin',
    badge: 'DEMO',
    configured: true,
    email: 'admin@platform.com',
    password: 'Admin@SecurePass2026!',
    note: 'Platform operations, astrologer approvals & audit logs.',
    loginButtonLabel: 'Open Admin Login'
  }
];

export const Footer: React.FC = () => {
  const {
    currentTab,
    setCurrentTab,
    goToAstrology,
    backToMatrimonial,
    navigateAstrologer,
    openAuthModal,
    openAstroSubPage,
    openConsultationDirectory,
    openReel,
    setAstroAccountSubTab
  } = useApp();

  const [selectedCurrency, setSelectedCurrency] = useState('INR (₹)');
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [isDemoPopupOpen, setIsDemoPopupOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAllCalculators, setShowAllCalculators] = useState(true);
  const [collapsedMobileGroups, setCollapsedMobileGroups] = useState<Record<string, boolean>>({});
  const [matrimonialPolicyNotice, setMatrimonialPolicyNotice] = useState<string | null>(null);

  const demoPopupRef = useRef<HTMLDivElement>(null);
  const demoTriggerRef = useRef<HTMLButtonElement>(null);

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

  // Close Demo Login Details popup on Escape key or outside click
  useEffect(() => {
    if (!isDemoPopupOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDemoPopupOpen(false);
        demoTriggerRef.current?.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        demoPopupRef.current &&
        !demoPopupRef.current.contains(target) &&
        demoTriggerRef.current &&
        !demoTriggerRef.current.contains(target)
      ) {
        setIsDemoPopupOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDemoPopupOpen]);

  const toggleMobileGroup = (groupId: string) => {
    setCollapsedMobileGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }));
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey(prev => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey(prev => (prev === key ? null : prev));
      }, 2000);
    }
  };

  const navigateToAdminLogin = () => {
    window.history.pushState({}, '', '/admin/login');
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDemoTarget = (accountId: DemoAccountConfig['id']) => {
    setIsDemoPopupOpen(false);
    if (accountId === 'customer') {
      openAuthModal('login');
    } else if (accountId === 'astrologer') {
      navigateAstrologer('/astrologer/login');
    } else if (accountId === 'admin') {
      navigateToAdminLogin();
    }
  };

  const handleAstroSubPageLink = (item: AstroSubPageItem) => {
    openAstroSubPage(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAstroTabLink = (
    tab: 'astro_home' | 'astrologers' | 'live_sessions' | 'astrology_chats' | 'astro_store' | 'my_consultations' | 'astro_account'
  ) => {
    if (tab === 'my_consultations') {
      setAstroAccountSubTab('consultations');
    }
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isAstrology) {
    return (
      <footer className="relative border-t border-[#E6CFA0] bg-[#FAF6EE] text-[#29252A] transition-colors duration-300 overflow-hidden">
        {/* Subtle Decorative Corner Celestial Lines (Warm Gold/Brown only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-16 -left-16 w-64 h-64 rounded-full border border-[#D99B26]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full border border-[#D99B26]/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-16 -right-16 w-64 h-64 rounded-full border border-[#D99B26]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full border border-[#D99B26]/15"
        />

        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10 lg:pt-14 lg:pb-12">
          {/* Main Multi-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-12 gap-8 xl:gap-5 pb-10">
            
            {/* Brand & Introduction Column (3 cols on xl) */}
            <div className="xl:col-span-3 lg:pr-4 xl:border-r xl:border-[#E6CFA0]/60 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => handleAstroTabLink('astro_home')}
                  className="flex items-center gap-3 text-left group cursor-pointer focus:outline-none"
                  aria-label="ASTRO MILAAN Astrology Home"
                >
                  <img
                    src={ASSETS.astrologyLogo}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
                    }}
                    alt="ASTRO MILAAN Logo"
                    className="h-14 sm:h-16 w-auto max-h-16 object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                </button>

                <p className="text-xs sm:text-[13px] leading-relaxed text-[#4A3B2C] max-w-sm">
                  Authentic Vedic scholarship and modern astrological self-reflection. Consult certified scholars for birth chart analysis, planetary transits, and non-superstitious remedial guidance.
                </p>

                {/* Headquarters & Customer Care */}
                <div className="pt-2 border-t border-[#E6CFA0]/60 space-y-3 text-xs text-[#4A3B2C]">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-6 h-6 rounded-full bg-[#FFF3D1] border border-[#D99B26]/40 flex items-center justify-center text-[#85420E] shrink-0">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                    </span>
                    <div>
                      <p className="font-bold text-[#5C3008]">Headquarters:</p>
                      <p className="text-[#4A3B2C]">India (Mumbai) · Celestial Heights, BKC 400051</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-6 h-6 rounded-full bg-[#FFF3D1] border border-[#D99B26]/40 flex items-center justify-center text-[#85420E] shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                      </svg>
                    </span>
                    <div>
                      <p className="font-bold text-[#5C3008]">Customer Care:</p>
                      <button
                        type="button"
                        onClick={() => handleAstroSubPageLink(SUPPORT_POLICIES_NAV_ITEMS[1])}
                        className="inline-flex items-center gap-1 text-[#85420E] hover:text-[#5C3008] underline underline-offset-2 font-medium cursor-pointer"
                      >
                        <span>Contact / Support</span>
                        <span aria-hidden="true">↗</span>
                      </button>
                      <p className="text-[11px] text-[#6E5A44] mt-0.5">care@astromilaan.example</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Media & Community Channels (Functional actions — opens video reels / live sessions) */}
              <div className="pt-3 border-t border-[#E6CFA0]/60 flex flex-wrap items-center gap-3 text-xs text-[#5C3008]">
                <button
                  type="button"
                  onClick={() => {
                    if (INITIAL_ASTROLOGY_REELS.length > 0) {
                      openReel(INITIAL_ASTROLOGY_REELS[0]);
                    } else {
                      handleAstroTabLink('live_sessions');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[#85420E] font-medium transition-colors cursor-pointer"
                >
                  <span className="w-5 h-4 rounded-xs bg-[#85420E] text-[#FFFDF9] inline-flex items-center justify-center text-[9px]">▶</span>
                  <span>YouTube</span>
                </button>
                <span className="text-[#D99B26]" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() => {
                    if (INITIAL_ASTROLOGY_REELS.length > 1) {
                      openReel(INITIAL_ASTROLOGY_REELS[1]);
                    } else {
                      handleAstroTabLink('live_sessions');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[#85420E] font-medium transition-colors cursor-pointer"
                >
                  <span className="w-4 h-4 rounded-xs border border-[#85420E] text-[#85420E] inline-flex items-center justify-center text-[9px] font-bold">◎</span>
                  <span>Instagram</span>
                </button>
                <span className="text-[#D99B26]" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() => handleAstroTabLink('live_sessions')}
                  className="inline-flex items-center gap-1.5 hover:text-[#85420E] font-medium transition-colors cursor-pointer"
                >
                  <span className="w-4 h-4 rounded-full bg-[#FFF3D1] border border-[#85420E]/50 text-[#85420E] inline-flex items-center justify-center text-[9px]">🎙</span>
                  <span>Podcast</span>
                </button>
              </div>
            </div>

            {/* 7 Link Columns Area (9 cols on xl) */}
            <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-6 xl:gap-3.5">
              
              {/* COLUMN 1: HOROSCOPE (2nd footer group immediately after Brand group) */}
              <div className="xl:border-r xl:border-[#E6CFA0]/50 xl:pr-2.5">
                <button
                  type="button"
                  onClick={() => toggleMobileGroup('horoscope')}
                  aria-expanded={!collapsedMobileGroups['horoscope']}
                  className="w-full flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#E6CFA0] text-left sm:cursor-default"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#FFF3D1] border border-[#D99B26]/50 flex items-center justify-center text-[#85420E] text-xs shrink-0">
                      ☀
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C3008]">
                      Horoscope
                    </span>
                  </span>
                  <span className="sm:hidden text-[#85420E] text-xs font-bold">
                    {collapsedMobileGroups['horoscope'] ? '+' : '−'}
                  </span>
                </button>

                <ul className={`space-y-1.5 text-xs text-[#3D2E1E] ${collapsedMobileGroups['horoscope'] ? 'hidden sm:block' : 'block'}`}>
                  {HOROSCOPE_NAV_ITEMS.map((item, idx) => (
                    <li
                      key={item.slug}
                      className={idx < HOROSCOPE_NAV_ITEMS.length - 1 ? 'border-b border-[#E6CFA0]/40 pb-1.5' : 'pb-1'}
                    >
                      <button
                        type="button"
                        onClick={() => handleAstroSubPageLink(item)}
                        className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                      >
                        <span>{item.label}</span>
                        <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* COLUMN 2: FREE SERVICES */}
              <div className="xl:border-r xl:border-[#E6CFA0]/50 xl:pr-2.5">
                <button
                  type="button"
                  onClick={() => toggleMobileGroup('free_services')}
                  aria-expanded={!collapsedMobileGroups['free_services']}
                  className="w-full flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#E6CFA0] text-left sm:cursor-default"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#FFF3D1] border border-[#D99B26]/50 flex items-center justify-center text-[#85420E] text-xs shrink-0">
                      🎁
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C3008]">
                      Free Services
                    </span>
                  </span>
                  <span className="sm:hidden text-[#85420E] text-xs font-bold">
                    {collapsedMobileGroups['free_services'] ? '+' : '−'}
                  </span>
                </button>

                <ul className={`space-y-1.5 text-xs text-[#3D2E1E] ${collapsedMobileGroups['free_services'] ? 'hidden sm:block' : 'block'}`}>
                  {FREE_SERVICES_NAV_ITEMS.map((item, idx) => (
                    <li
                      key={item.slug}
                      className={idx < FREE_SERVICES_NAV_ITEMS.length - 1 ? 'border-b border-[#E6CFA0]/40 pb-1.5' : 'pb-1'}
                    >
                      <button
                        type="button"
                        onClick={() => handleAstroSubPageLink(item)}
                        className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                      >
                        <span>{item.label}</span>
                        <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* COLUMN 3: CALCULATORS (All 24 items present and clickable) */}
              <div className="xl:border-r xl:border-[#E6CFA0]/50 xl:pr-2.5">
                <button
                  type="button"
                  onClick={() => toggleMobileGroup('calculators')}
                  aria-expanded={!collapsedMobileGroups['calculators']}
                  className="w-full flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#E6CFA0] text-left sm:cursor-default"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#FFF3D1] border border-[#D99B26]/50 flex items-center justify-center text-[#85420E] text-xs shrink-0">
                      🧮
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C3008]">
                      Calculators
                    </span>
                  </span>
                  <span className="sm:hidden text-[#85420E] text-xs font-bold">
                    {collapsedMobileGroups['calculators'] ? '+' : '−'}
                  </span>
                </button>

                <div className={collapsedMobileGroups['calculators'] ? 'hidden sm:block' : 'block'}>
                  <ul
                    className={`space-y-1.5 text-xs text-[#3D2E1E] ${
                      showAllCalculators ? 'max-h-72 overflow-y-auto pr-1' : ''
                    }`}
                  >
                    {CALCULATORS_NAV_ITEMS.map((item, idx) => {
                      const isHiddenInCompact = !showAllCalculators && idx >= 10;
                      return (
                        <li
                          key={item.slug}
                          className={`${
                            idx < CALCULATORS_NAV_ITEMS.length - 1 ? 'border-b border-[#E6CFA0]/40 pb-1.5' : 'pb-1'
                          } ${isHiddenInCompact ? 'hidden' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => handleAstroSubPageLink(item)}
                            className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                          >
                            <span className="leading-snug">{item.label}</span>
                            <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform shrink-0">›</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setShowAllCalculators(prev => !prev)}
                    className="mt-2 w-full flex items-center justify-between text-[11px] font-semibold text-[#85420E] hover:text-[#5C3008] cursor-pointer pt-1 border-t border-[#E6CFA0]/50"
                  >
                    <span>{showAllCalculators ? 'Compact view (top 10)' : `All ${CALCULATORS_NAV_ITEMS.length} calculators...`}</span>
                    <span>›</span>
                  </button>
                </div>
              </div>

              {/* COLUMN 4: PANCHANG (All 10 items) */}
              <div className="xl:border-r xl:border-[#E6CFA0]/50 xl:pr-2.5">
                <button
                  type="button"
                  onClick={() => toggleMobileGroup('panchang')}
                  aria-expanded={!collapsedMobileGroups['panchang']}
                  className="w-full flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#E6CFA0] text-left sm:cursor-default"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#FFF3D1] border border-[#D99B26]/50 flex items-center justify-center text-[#85420E] text-xs shrink-0">
                      📅
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C3008]">
                      Panchang
                    </span>
                  </span>
                  <span className="sm:hidden text-[#85420E] text-xs font-bold">
                    {collapsedMobileGroups['panchang'] ? '+' : '−'}
                  </span>
                </button>

                <ul className={`space-y-1.5 text-xs text-[#3D2E1E] ${collapsedMobileGroups['panchang'] ? 'hidden sm:block' : 'block'}`}>
                  {PANCHANG_NAV_ITEMS.map((item, idx) => (
                    <li
                      key={item.slug}
                      className={idx < PANCHANG_NAV_ITEMS.length - 1 ? 'border-b border-[#E6CFA0]/40 pb-1.5' : 'pb-1'}
                    >
                      <button
                        type="button"
                        onClick={() => handleAstroSubPageLink(item)}
                        className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                      >
                        <span>{item.label}</span>
                        <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* COLUMN 5: ASTROLOGY */}
              <div className="xl:border-r xl:border-[#E6CFA0]/50 xl:pr-2.5">
                <button
                  type="button"
                  onClick={() => toggleMobileGroup('astrology')}
                  aria-expanded={!collapsedMobileGroups['astrology']}
                  className="w-full flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#E6CFA0] text-left sm:cursor-default"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#FFF3D1] border border-[#D99B26]/50 flex items-center justify-center text-[#85420E] text-xs shrink-0">
                      ✦
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5C3008]">
                      Astrology
                    </span>
                  </span>
                  <span className="sm:hidden text-[#85420E] text-xs font-bold">
                    {collapsedMobileGroups['astrology'] ? '+' : '−'}
                  </span>
                </button>

                <ul className={`space-y-1.5 text-xs text-[#3D2E1E] ${collapsedMobileGroups['astrology'] ? 'hidden sm:block' : 'block'}`}>
                  <li className="border-b border-[#E6CFA0]/40 pb-1.5">
                    <button
                      type="button"
                      onClick={() => handleAstroSubPageLink(ABOUT_ASTRO_ITEM)}
                      className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                    >
                      <span>About</span>
                      <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                    </button>
                  </li>
                  <li className="border-b border-[#E6CFA0]/40 pb-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        openConsultationDirectory('all');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                    >
                      <span>Find an Astrologer</span>
                      <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                    </button>
                  </li>
                  <li className="border-b border-[#E6CFA0]/40 pb-1.5">
                    <button
                      type="button"
                      onClick={() => handleAstroTabLink('live_sessions')}
                      className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                    >
                      <span>Live Sessions</span>
                      <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                    </button>
                  </li>
                  <li className="border-b border-[#E6CFA0]/40 pb-1.5">
                    <button
                      type="button"
                      onClick={() => handleAstroTabLink('astrology_chats')}
                      className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                    >
                      <span>Astrologer Chats</span>
                      <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                    </button>
                  </li>
                  <li className="border-b border-[#E6CFA0]/40 pb-1.5">
                    <button
                      type="button"
                      onClick={() => handleAstroTabLink('astro_store')}
                      className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                    >
                      <span>Astrology Store</span>
                      <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                    </button>
                  </li>
                  <li className="pb-1">
                    <button
                      type="button"
                      onClick={() => handleAstroTabLink('my_consultations')}
                      className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                    >
                      <span>My Consultations</span>
                      <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform">›</span>
                    </button>
                  </li>
                </ul>
              </div>

              {/* COLUMN 6: SUPPORT & POLICIES + FOR ASTROLOGERS */}
              <div className="xl:border-r xl:border-[#E6CFA0]/50 xl:pr-2.5 space-y-5">
                <div>
                  <button
                    type="button"
                    onClick={() => toggleMobileGroup('support')}
                    aria-expanded={!collapsedMobileGroups['support']}
                    className="w-full flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#E6CFA0] text-left sm:cursor-default"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-[#FFF3D1] border border-[#D99B26]/50 flex items-center justify-center text-[#85420E] text-xs shrink-0">
                        🛡
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#5C3008]">
                        Support & Policies
                      </span>
                    </span>
                    <span className="sm:hidden text-[#85420E] text-xs font-bold">
                      {collapsedMobileGroups['support'] ? '+' : '−'}
                    </span>
                  </button>

                  <ul className={`space-y-1.5 text-xs text-[#3D2E1E] ${collapsedMobileGroups['support'] ? 'hidden sm:block' : 'block'}`}>
                    {SUPPORT_POLICIES_NAV_ITEMS.map((item, idx) => (
                      <li
                        key={item.slug}
                        className={idx < SUPPORT_POLICIES_NAV_ITEMS.length - 1 ? 'border-b border-[#E6CFA0]/40 pb-1.5' : 'pb-1'}
                      >
                        <button
                          type="button"
                          onClick={() => handleAstroSubPageLink(item)}
                          className="w-full flex items-center justify-between gap-1 py-0.5 hover:text-[#85420E] transition-colors cursor-pointer text-left group"
                        >
                          <span className="leading-snug">{item.label}</span>
                          <span className="text-[#D99B26] group-hover:translate-x-0.5 transition-transform shrink-0">›</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* For Astrologers quick group inside column as well */}
                <div className="pt-2 border-t border-[#E6CFA0]/60">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#85420E] mb-2">
                    For Astrologers
                  </p>
                  <div className="space-y-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => navigateAstrologer('/astrologer/login')}
                      className="w-full flex items-center justify-between py-1 px-2 rounded-md bg-[#FFFDF9] border border-[#D99B26]/50 hover:bg-[#FFF3D1] text-[#5C3008] font-semibold transition-colors cursor-pointer"
                    >
                      <span>Astrologer Login</span>
                      <span className="text-[#85420E]">→</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateAstrologer('/astrologer/apply')}
                      className="w-full flex items-center justify-between py-1 px-2 rounded-md bg-[#FFF3D1] border border-[#D99B26]/60 hover:bg-[#FFE5A3] text-[#5C3008] font-semibold transition-colors cursor-pointer"
                    >
                      <span>Join as an Astrologer</span>
                      <span className="text-[#85420E]">+</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* COLUMN 7: SWITCH EXPERIENCE */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2.5 border-b border-[#E6CFA0]">
                  <span className="w-7 h-7 rounded-full bg-[#FFF3D1] border border-[#D99B26]/50 flex items-center justify-center text-[#85420E] text-xs shrink-0">
                    ⇄
                  </span>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C3008]">
                    Switch Experience
                  </h4>
                </div>

                <p className="text-xs text-[#4A3B2C] leading-relaxed">
                  Explore life partner matchmaking and matrimonial profiles without signing out.
                </p>

                {/* Back to Matrimonial Button — Warm Gold/Cream/Brown, ZERO pink */}
                <div>
                  <button
                    type="button"
                    onClick={backToMatrimonial}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#D99B26] bg-[#FAF0D7] hover:bg-[#FFE5A3]/70 text-xs font-bold text-[#5C3008] transition-colors cursor-pointer shadow-2xs"
                  >
                    <span className="text-[#85420E]">←</span>
                    <span>Back to Matrimonial</span>
                  </button>
                </div>

                {/* Regional Preferences */}
                <div className="pt-3 border-t border-[#E6CFA0]/60 space-y-2 text-xs">
                  <span className="text-[11px] font-semibold text-[#5C3008] block">
                    Regional Preferences
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={selectedLanguage}
                      onChange={e => setSelectedLanguage(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-md border border-[#D99B26]/50 bg-[#FFFDF9] text-[#3D2E1E] font-medium focus:outline-none focus:border-[#85420E]"
                      aria-label="Select language"
                    >
                      <option value="English">🌐 English</option>
                      <option value="Hindi">हिंदी (Hindi)</option>
                      <option value="Marathi">मराठी</option>
                      <option value="Tamil">தமிழ்</option>
                    </select>
                    <select
                      value={selectedCurrency}
                      onChange={e => setSelectedCurrency(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-md border border-[#D99B26]/50 bg-[#FFFDF9] text-[#3D2E1E] font-medium focus:outline-none focus:border-[#85420E]"
                      aria-label="Select currency"
                    >
                      <option value="INR (₹)">₹ INR (₹)</option>
                      <option value="USD ($)">$ USD ($)</option>
                      <option value="GBP (£)">£ GBP (£)</option>
                      <option value="AED (د.إ)">AED (د.إ)</option>
                    </select>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Portal & Demo Login Action Bar (Matches Attached Visual Reference) */}
          <div className="relative pt-4 pb-6 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {/* Astrology Customer Login */}
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#D99B26] bg-[#FFFDF9] hover:bg-[#FFF3D1] text-xs font-bold text-[#5C3008] transition-all cursor-pointer shadow-2xs"
            >
              <span className="w-5 h-5 rounded-full bg-[#FFF3D1] text-[#85420E] inline-flex items-center justify-center text-xs">
                👤
              </span>
              <span>Astrology Customer Login</span>
              <span className="text-[#85420E]">→</span>
            </button>

            {/* Astrologer Login */}
            <button
              type="button"
              onClick={() => navigateAstrologer('/astrologer/login')}
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#D99B26] bg-gradient-to-b from-[#FFD466] to-[#F5B82E] hover:from-[#FFC43D] hover:to-[#E5A71C] text-xs font-bold text-[#29252A] transition-all cursor-pointer shadow-2xs"
            >
              <span className="w-5 h-5 rounded-full bg-[#85420E]/15 text-[#5C3008] inline-flex items-center justify-center text-xs">
                🪐
              </span>
              <span>Astrologer Login</span>
              <span className="text-[#5C3008]">→</span>
            </button>

            {/* Join as an Astrologer */}
            <button
              type="button"
              onClick={() => navigateAstrologer('/astrologer/apply')}
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#D99B26] bg-[#FFFDF9] hover:bg-[#FFF3D1] text-xs font-bold text-[#5C3008] transition-all cursor-pointer shadow-2xs"
            >
              <span className="w-5 h-5 rounded-full bg-[#FFF3D1] text-[#85420E] inline-flex items-center justify-center text-xs font-bold">
                +
              </span>
              <span>Join as an Astrologer</span>
              <span className="text-[#85420E]">→</span>
            </button>

            {/* Admin Login */}
            <button
              type="button"
              onClick={navigateToAdminLogin}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D99B26]/80 bg-[#FFFDF9] hover:bg-[#FFF3D1] text-xs font-bold text-[#5C3008] transition-all cursor-pointer shadow-2xs"
            >
              <span className="w-5 h-5 rounded-full bg-[#FFF3D1] text-[#85420E] inline-flex items-center justify-center text-xs">
                ⚙
              </span>
              <span>Admin Login</span>
              <span className="text-[#85420E]">→</span>
            </button>

            {/* Demo Login Details Trigger Button */}
            <button
              ref={demoTriggerRef}
              type="button"
              onClick={() => setIsDemoPopupOpen(prev => !prev)}
              aria-expanded={isDemoPopupOpen}
              aria-haspopup="dialog"
              aria-controls="demo-login-details-dialog"
              className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                isDemoPopupOpen
                  ? 'border-[#85420E] bg-[#FFF3D1] text-[#5C3008]'
                  : 'border-[#D99B26] bg-[#FAF0D7] hover:bg-[#FFF3D1] text-[#5C3008]'
              }`}
            >
              <span className="w-5 h-5 rounded-md bg-[#FFFDF9] border border-[#D99B26]/50 text-[#85420E] inline-flex items-center justify-center text-xs">
                📋
              </span>
              <span>Demo Login Details</span>
              <span className="text-[#85420E]">{isDemoPopupOpen ? '↓' : '↑'}</span>
            </button>

            {/* DEMO LOGIN DETAILS POPUP / DIALOG */}
            {isDemoPopupOpen && (
              <div
                id="demo-login-details-dialog"
                ref={demoPopupRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="demo-login-dialog-title"
                className="w-full max-w-3xl mt-3 lg:mt-0 lg:absolute lg:bottom-full lg:right-0 lg:mb-3 z-50 rounded-2xl border-2 border-[#D99B26] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xl text-[#29252A]"
              >
                <div className="flex items-start justify-between gap-4 pb-3 mb-3 border-b border-[#E6CFA0]">
                  <div>
                    <h3 id="demo-login-dialog-title" className="text-sm sm:text-base font-bold text-[#5C3008]">
                      Demo Login Details
                    </h3>
                    <p className="text-xs text-[#6E5A44] mt-0.5">
                      Use these configured demo credentials to explore each platform role. Never use demo accounts for production data.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDemoPopupOpen(false)}
                    aria-label="Close Demo Login Details"
                    className="w-7 h-7 rounded-lg border border-[#E6CFA0] bg-[#FAF6EE] hover:bg-[#FFF3D1] text-[#5C3008] flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
                  >
                    ×
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {DEMO_ACCOUNTS.map((acct) => (
                    <div
                      key={acct.id}
                      className="rounded-xl border border-[#D99B26]/70 bg-[#FAF6EE] p-3.5 flex flex-col justify-between space-y-3 shadow-2xs"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="text-xs font-bold text-[#5C3008]">
                            {acct.sectionTitle}
                          </h4>
                          <span className="px-1.5 py-0.5 rounded bg-[#FFE5A3] border border-[#D99B26]/60 text-[9px] font-extrabold uppercase tracking-wider text-[#5C3008] shrink-0">
                            {acct.badge}
                          </span>
                        </div>

                        {acct.configured ? (
                          <div className="space-y-2 text-xs">
                            <div className="rounded-lg bg-[#FFFDF9] border border-[#E6CFA0] p-2">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-semibold text-[#6E5A44]">Email (Demo)</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(acct.email, `${acct.id}-email`)}
                                  className="text-[10px] font-bold text-[#85420E] hover:text-[#5C3008] underline cursor-pointer"
                                >
                                  {copiedKey === `${acct.id}-email` ? 'Copied!' : 'Copy'}
                                </button>
                              </div>
                              <p className="font-mono text-[11px] font-semibold text-[#29252A] break-all mt-0.5">
                                {acct.email}
                              </p>
                            </div>

                            <div className="rounded-lg bg-[#FFFDF9] border border-[#E6CFA0] p-2">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-semibold text-[#6E5A44]">Password (Demo)</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(acct.password, `${acct.id}-password`)}
                                  className="text-[10px] font-bold text-[#85420E] hover:text-[#5C3008] underline cursor-pointer"
                                >
                                  {copiedKey === `${acct.id}-password` ? 'Copied!' : 'Copy'}
                                </button>
                              </div>
                              <p className="font-mono text-[11px] font-semibold text-[#29252A] break-all mt-0.5">
                                {acct.password}
                              </p>
                            </div>

                            <p className="text-[11px] text-[#6E5A44] leading-snug">
                              {acct.note}
                            </p>
                          </div>
                        ) : (
                          <div className="rounded-lg bg-[#FFF3D1]/60 border border-[#D99B26]/50 p-2.5 text-xs text-[#5C3008]">
                            Demo account is not configured yet. Run database seed to initialize demo access.
                          </div>
                        )}
                      </div>

                      <div className="pt-1 flex flex-col gap-1.5">
                        {acct.configured && (
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                `Email: ${acct.email}\nPassword: ${acct.password}`,
                                `${acct.id}-both`
                              )
                            }
                            className="w-full py-1.5 px-2.5 rounded-lg border border-[#D99B26]/70 bg-[#FFFDF9] hover:bg-[#FFF3D1] text-[11px] font-bold text-[#5C3008] transition-colors cursor-pointer"
                          >
                            {copiedKey === `${acct.id}-both` ? '✓ Copied Demo Credentials' : 'Copy Both Credentials'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenDemoTarget(acct.id)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#F0B429] text-[11px] font-bold text-[#29252A] transition-colors cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                        >
                          <span>{acct.loginButtonLabel}</span>
                          <span>→</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ornamental Gold Divider with Center 4-Point Star */}
          <div className="relative flex items-center justify-center my-2" aria-hidden="true">
            <div className="w-full border-t border-[#D99B26]/50" />
            <span className="px-3 bg-[#FAF6EE] text-[#D99B26] text-sm leading-none">✦</span>
            <div className="w-full border-t border-[#D99B26]/50" />
          </div>

          {/* Bottom Copyright, Consultation Guarantees & Admin Access */}
          <div className="pt-4 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs text-[#5C3008]">
            <p className="font-medium text-center lg:text-left">
              © 2026 {BRAND_NAME}. All rights reserved.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-xs text-[#5C3008]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="text-[#85420E]">🔒</span>
                <span>Confidential Consultations</span>
              </span>
              <span className="text-[#D99B26]" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="text-[#85420E]">⚡</span>
                <span>2-Minute Free Trial</span>
              </span>
              <span className="text-[#D99B26]" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="text-[#85420E]">🛡</span>
                <span>No Automatic Recurring Charges</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={navigateToAdminLogin}
                className="inline-flex items-center gap-1 py-1 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#D99B26]/70 hover:bg-[#FFF3D1] text-[#85420E] font-semibold transition-colors cursor-pointer shadow-2xs"
              >
                <span>Admin Login</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // Pure Matrimonial Footer (Preserves Matrimonial experience separation, zero dead '#' links)
  return (
    <footer className="border-t border-rose-100 bg-white text-neutral-800 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10">
          
          {/* Brand & Introduction */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('matrimonial');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="cursor-pointer focus:outline-none"
                aria-label={`${BRAND_NAME} Matrimonial Home`}
              >
                <img
                  src={ASSETS.matrimonialLogo}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = ASSETS.matrimonialLogoRemote;
                  }}
                  alt="Matrimonial Logo"
                  className="h-14 sm:h-16 w-auto max-h-16 object-contain"
                  referrerPolicy="no-referrer"
                />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-neutral-600 max-w-sm">
              An artfully directed matrimonial matchmaking platform designed for intentional adults. Discover compatible life partners through shared cultural values, verified profiles, and respectful private conversations.
            </p>
            
            {/* Company & Contact Details */}
            <div className="text-xs text-neutral-600 space-y-1 pt-1">
              <p><strong>Corporate Office:</strong> 801 Heritage Pavilion, Senapati Bapat Marg, Mumbai 400013</p>
              <p><strong>Support Desk:</strong> support@astromilaan.example · +91 1800 123 7890</p>
              <p><strong>Assistance Hours:</strong> 24/7 Dedicated Member Trust Support</p>
            </div>

            {/* Social Media Channels */}
            <div className="flex items-center gap-3 pt-2 text-xs text-neutral-500">
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('matches');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#BB0647] transition-colors cursor-pointer"
              >
                Instagram
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('verification');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#BB0647] transition-colors cursor-pointer"
              >
                LinkedIn
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('matrimonial');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#BB0647] transition-colors cursor-pointer"
              >
                YouTube
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('matrimonial');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#BB0647] transition-colors cursor-pointer"
              >
                X (Twitter)
              </button>
            </div>
          </div>

          {/* Matrimonial Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Navigation
            </h4>
            <ul className="space-y-2 text-xs text-neutral-600">
              <li>
                <button 
                  onClick={() => { setCurrentTab('matrimonial'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  About Us
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setCurrentTab('matrimonial'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setCurrentTab('matches'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Discover Matches
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setCurrentTab('requests'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Connection Requests
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setCurrentTab('shortlist'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Shortlist
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setCurrentTab('matrimonial_chats'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Matrimonial Chats
                </button>
              </li>
              <li>
                <button 
                  onClick={() => { setCurrentTab('gifts'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Gifts Store
                </button>
              </li>
            </ul>
          </div>

          {/* Safety, Policies & FAQs */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Trust & Legal
            </h4>
            <ul className="space-y-2 text-xs text-neutral-600">
              <li>
                <button 
                  onClick={() => { setCurrentTab('verification'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Safety & Privacy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentTab('verification');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setMatrimonialPolicyNotice('Support Desk: support@astromilaan.example · +91 1800 123 7890 (24/7 Member Trust Desk)')}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Contact / Support
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentTab('verification');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Terms of Use
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentTab('verification');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentTab('verification');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#BB0647] transition-colors cursor-pointer text-left"
                >
                  Community Guidelines
                </button>
              </li>
            </ul>
            {matrimonialPolicyNotice && (
              <p className="text-[11px] text-[#BB0647] bg-rose-50 border border-rose-200 rounded-lg p-2">
                {matrimonialPolicyNotice}
              </p>
            )}
          </div>

          {/* Cross-Platform Switcher & Region Controls */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Cosmic Guidance
            </h4>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Seeking Vedic birth chart analysis, planetary transits, or advice from astrologers?
            </p>
            
            {/* THE ONLY ASTROLOGY SWITCH BUTTON INSIDE MATRIMONIAL */}
            <div>
              <button
                onClick={goToAstrology}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-neutral-300 hover:border-neutral-400 bg-neutral-50 hover:bg-neutral-100 text-xs font-medium text-neutral-800 transition-colors cursor-pointer shadow-2xs"
              >
                <span>Talk to Astrologer →</span>
              </button>
            </div>

            {/* Language, Country, Currency Selectors */}
            <div className="pt-2 space-y-2 text-xs">
              <span className="text-[11px] font-medium text-neutral-500 block">Regional Preferences</span>
              <div className="grid grid-cols-2 gap-1.5">
                <select 
                  value={selectedLanguage}
                  onChange={e => setSelectedLanguage(e.target.value)}
                  className="px-2 py-1 text-xs rounded border border-neutral-200 bg-neutral-50 text-neutral-700"
                  aria-label="Select language"
                >
                  <option value="English">English</option>
                  <option value="Hindi">हिंदी (Hindi)</option>
                  <option value="Bengali">বাংলা</option>
                  <option value="Gujarati">ગુજરાતી</option>
                  <option value="Telugu">తెలుగు</option>
                </select>
                <select 
                  value={selectedCurrency}
                  onChange={e => setSelectedCurrency(e.target.value)}
                  className="px-2 py-1 text-xs rounded border border-neutral-200 bg-neutral-50 text-neutral-700"
                  aria-label="Select currency"
                >
                  <option value="INR (₹)">INR (₹)</option>
                  <option value="USD ($)">USD ($)</option>
                  <option value="CAD ($)">CAD ($)</option>
                  <option value="GBP (£)">GBP (£)</option>
                </select>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Copyright & Guarantee */}
        <div className="mt-12 pt-6 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© 2026 {BRAND_NAME} Matrimonial. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span>Double-Opt-In Privacy</span>
            <span aria-hidden="true">·</span>
            <span>Manual Verification Checks</span>
            <span aria-hidden="true">·</span>
            <span>Zero Third-Party Tracking</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={navigateToAdminLogin}
              className="inline-flex items-center gap-1 py-1 px-2.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-[#BB0647] font-semibold transition-colors cursor-pointer shadow-2xs"
            >
              <span>Admin Login</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
