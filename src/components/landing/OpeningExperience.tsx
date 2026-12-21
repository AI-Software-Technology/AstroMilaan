import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS, resolveAssetUrl } from '../../data/mockData';
import {
  Heart,
  Users,
  ShieldCheck,
  MessageSquare,
  Moon,
  Star,
  Video,
  Flower2,
  ArrowRight,
} from 'lucide-react';

/**
 * Decorative 4-pointed celestial star SVG
 */
const FourPointStar: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#FFC43D',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z"
      fill={color}
    />
  </svg>
);

/**
 * Decorative Lotus Blossom SVG used on the logo divider, zodiac wheel, and Coming Soon banner
 */
const LotusOrnament: React.FC<{ className?: string }> = ({ className = 'w-10 h-6' }) => (
  <svg viewBox="0 0 64 40" fill="none" className={className} aria-hidden="true">
    {/* Outer lower petals */}
    <path
      d="M8 28C14 22 22 22 32 30C20 33 11 32 8 28Z"
      fill="#F48FB1"
    />
    <path
      d="M56 28C50 22 42 22 32 30C44 33 53 32 56 28Z"
      fill="#F48FB1"
    />
    {/* Mid petals */}
    <path
      d="M14 19C20 14 27 17 32 29C22 28 16 24 14 19Z"
      fill="#EC407A"
    />
    <path
      d="M50 19C44 14 37 17 32 29C42 28 48 24 50 19Z"
      fill="#EC407A"
    />
    {/* Center primary petal */}
    <path
      d="M32 5C37 13 39 21 32 30C25 21 27 13 32 5Z"
      fill="#E90058"
    />
    {/* Golden stamen glow */}
    <circle cx="32" cy="24" r="3" fill="#FFC43D" />
  </svg>
);

/**
 * Hanging Golden Celestial Chime Ornament SVG (matches left & right top hanging ornaments in reference)
 */
const HangingCelestialOrnament: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 60 220" fill="none" className={className} aria-hidden="true">
    <line x1="30" y1="0" x2="30" y2="195" stroke="#D99B26" strokeWidth="1.2" strokeDasharray="2 2" />
    <circle cx="30" cy="28" r="3.5" fill="#FFC43D" stroke="#85420E" strokeWidth="0.8" />
    <path d="M30 45L38 57L30 69L22 57L30 45Z" stroke="#D99B26" strokeWidth="1.3" fill="#FFF6DF" />
    <circle cx="30" cy="57" r="2.5" fill="#D99B26" />
    <path
      d="M18 95C24 88 36 88 42 95C36 102 24 102 18 95Z"
      stroke="#D99B26"
      strokeWidth="1.2"
      fill="#FFF6DF"
    />
    <circle cx="30" cy="122" r="9" stroke="#D99B26" strokeWidth="1.3" fill="#FFF6DF" />
    <path d="M30 113L32.5 119.5L39 122L32.5 124.5L30 131L27.5 124.5L21 122L27.5 119.5L30 113Z" fill="#D99B26" />
    <path d="M30 148L36 160L30 172L24 160L30 148Z" fill="#FFC43D" stroke="#85420E" strokeWidth="0.8" />
    <circle cx="30" cy="195" r="3" fill="#E90058" />
  </svg>
);

/**
 * Floating Soft Blush Petal SVG
 */
const FloatingPetal: React.FC<{ className?: string; rotate?: number }> = ({
  className = 'w-6 h-6',
  rotate = 0,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    style={{ transform: `rotate(${rotate}deg)` }}
    aria-hidden="true"
  >
    <path
      d="M6 26C4 16 12 6 26 6C26 18 16 28 6 26Z"
      fill="url(#petalGrad)"
      opacity="0.75"
    />
    <defs>
      <linearGradient id="petalGrad" x1="6" y1="6" x2="26" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FCE5ED" />
        <stop offset="55%" stopColor="#F48FB1" />
        <stop offset="100%" stopColor="#E90058" />
      </linearGradient>
    </defs>
  </svg>
);

export const OpeningExperience: React.FC = () => {
  const { setCurrentTab, goToAstrology } = useApp();
  const [emblemError, setEmblemError] = useState(false);
  const [wheelError, setWheelError] = useState(false);
  const [coupleError, setCoupleError] = useState(false);
  const [astroPortraitError, setAstroPortraitError] = useState(false);

  const handleExploreMatrimonial = () => {
    setCurrentTab('matrimonial');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreAstrology = () => {
    goToAstrology();
  };

  return (
    <section
      aria-label="Astro Milaan — Matrimonial & Astrology Welcome Hero"
      className="relative w-full min-h-screen overflow-hidden select-none bg-[#FAF5F0] flex flex-col justify-between py-6 sm:py-8 lg:py-10 px-4 sm:px-6 lg:px-10 xl:px-14"
    >
      {/* =====================================================================
          1. AMBIENT LAYERED BACKGROUND (Blush-Pink Left, Warm-Gold Right, Stars & Petals)
         ===================================================================== */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Soft Blush-Pink Left Wash */}
        <div
          className="absolute -top-24 -left-24 w-[62%] h-[115%] rounded-full opacity-85 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 32% 45%, #FCE5ED 0%, #FDEFF4 52%, rgba(250, 245, 240, 0) 80%)',
          }}
        />
        {/* Soft Warm-Gold Right Wash */}
        <div
          className="absolute -top-24 -right-24 w-[62%] h-[115%] rounded-full opacity-90 blur-3xl"
          style={{
            background:
              'radial-gradient(circle at 68% 45%, #FFF6DF 0%, #FDF2D0 52%, rgba(250, 245, 240, 0) 80%)',
          }}
        />
        {/* Center Warm Ivory Glow */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[55%] h-full opacity-90 blur-2xl"
          style={{
            background:
              'radial-gradient(ellipse at 50% 42%, #FFFDF9 0%, #FAF5F0 65%, rgba(250, 245, 240, 0) 100%)',
          }}
        />

        {/* Delicate Wavy Silk Background Curves */}
        <svg
          viewBox="0 0 1600 900"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-45"
        >
          <path
            d="M0 130C260 60 440 210 680 150C920 90 1180 10 1600 110V900H0V130Z"
            fill="url(#silkWave1)"
          />
          <path
            d="M0 780C340 690 590 850 860 760C1130 670 1350 740 1600 680V900H0V780Z"
            fill="url(#silkWave2)"
          />
          <defs>
            <linearGradient id="silkWave1" x1="0" y1="0" x2="1600" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FCE5ED" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#FFFDF9" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#FFF6DF" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="silkWave2" x1="0" y1="900" x2="1600" y2="900" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8BBD0" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#FFFDF9" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#FFE082" stopOpacity="0.35" />
            </linearGradient>
          </defs>
        </svg>

        {/* Subtle Celestial Kundli / Astrological Chart Watermarks in Background */}
        <svg
          viewBox="0 0 200 200"
          fill="none"
          className="hidden lg:block absolute top-28 left-[27%] w-44 h-44 text-[#BB0647] opacity-[0.06]"
        >
          <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="65" stroke="currentColor" strokeWidth="1" />
          <rect x="28" y="28" width="144" height="144" stroke="currentColor" strokeWidth="1" />
          <line x1="28" y1="28" x2="172" y2="172" stroke="currentColor" strokeWidth="1" />
          <line x1="172" y1="28" x2="28" y2="172" stroke="currentColor" strokeWidth="1" />
          <polygon points="100,10 190,100 100,190 10,100" stroke="currentColor" strokeWidth="1" />
        </svg>

        <svg
          viewBox="0 0 200 200"
          fill="none"
          className="hidden lg:block absolute top-24 right-[26%] w-48 h-48 text-[#85420E] opacity-[0.08]"
        >
          <circle cx="100" cy="100" r="92" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="68" stroke="currentColor" strokeWidth="1" />
          <circle cx="100" cy="100" r="32" stroke="currentColor" strokeWidth="1" />
          <line x1="100" y1="8" x2="100" y2="192" stroke="currentColor" strokeWidth="1" />
          <line x1="8" y1="100" x2="192" y2="100" stroke="currentColor" strokeWidth="1" />
          <line x1="35" y1="35" x2="165" y2="165" stroke="currentColor" strokeWidth="1" />
          <line x1="165" y1="35" x2="35" y2="165" stroke="currentColor" strokeWidth="1" />
        </svg>

        {/* Hanging Golden Celestial Ornaments (Left-Center & Right-Center) */}
        <HangingCelestialOrnament className="hidden lg:block absolute top-0 left-[29.5%] w-11 h-48 opacity-75" />
        <HangingCelestialOrnament className="hidden lg:block absolute -top-4 right-[25.5%] w-12 h-52 opacity-80" />

        {/* Floating Rose Petals & Twinkling Stars */}
        <FloatingPetal className="hidden sm:block absolute top-14 right-[21%] w-8 h-8" rotate={-25} />
        <FloatingPetal className="hidden sm:block absolute top-[24%] left-[23%] w-6 h-6" rotate={35} />
        <FloatingPetal className="hidden sm:block absolute bottom-12 left-[18%] w-7 h-7" rotate={15} />
        <FloatingPetal className="hidden sm:block absolute bottom-16 right-[23%] w-7 h-7" rotate={-40} />
        <FourPointStar className="absolute top-16 left-[18%] w-3.5 h-3.5 opacity-60" color="#E90058" />
        <FourPointStar className="absolute top-28 right-[19%] w-4 h-4 opacity-75" color="#FFC43D" />
        <FourPointStar className="absolute bottom-24 left-[33%] w-4 h-4 opacity-70" color="#D99B26" />
        <FourPointStar className="absolute bottom-28 right-[31%] w-4 h-4 opacity-75" color="#D99B26" />
      </div>

      {/* =====================================================================
          2. MAIN HERO CONTAINER
         ===================================================================== */}
      <div className="relative z-10 max-w-[1440px] mx-auto w-full flex-1 flex flex-col justify-between">
        
        {/* -------------------------------------------------------------------
            CENTER BRAND HEADER: ASTRO MILAAN LOGO & TAGLINE
           ------------------------------------------------------------------- */}
        <div className="flex flex-col items-center text-center pt-1 pb-4 lg:pb-2">
          {/* Heart Couple Emblem */}
          <div className="relative mb-1 flex items-center justify-center">
            {!emblemError ? (
              <img
                src={resolveAssetUrl(ASSETS.astroMilaanEmblem)}
                alt="Astro Milaan Heart & Stars Couple Emblem"
                onError={() => setEmblemError(true)}
                className="h-20 sm:h-24 lg:h-26 w-auto object-contain drop-shadow-xs"
              />
            ) : (
              <div className="w-24 h-20 rounded-full bg-gradient-to-r from-[#FCE5ED] to-[#FFF6DF] border-2 border-[#FFC43D] flex items-center justify-center shadow-sm">
                <Heart className="w-10 h-10 text-[#E90058] fill-[#E90058]" />
              </div>
            )}
          </div>

          {/* ASTRO MILAAN Display Wordmark */}
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-wide leading-none flex items-center justify-center gap-2.5 sm:gap-3.5">
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: 'linear-gradient(180deg, #F5B726 0%, #D98A12 65%, #9A5B06 100%)',
              }}
            >
              ASTRO
            </span>
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: 'linear-gradient(180deg, #E90058 0%, #C8004B 65%, #9B053A 100%)',
              }}
            >
              MILAAN
            </span>
          </h1>

          {/* Lotus Ornament Divider Line */}
          <div className="flex items-center justify-center gap-2 w-60 sm:w-80 my-1">
            <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#D99B26]/60 to-[#E90058]/60" />
            <LotusOrnament className="w-7 h-4 shrink-0" />
            <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#D99B26]/60 to-[#E90058]/60" />
          </div>

          {/* Tagline */}
          <p className="text-[10px] sm:text-xs lg:text-[13px] font-semibold uppercase tracking-[0.22em] text-[#29252A]/85">
            WHERE STARS CREATE LIFELONG BONDS
          </p>
        </div>

        {/* -------------------------------------------------------------------
            THREE-ZONE HERO STAGE (Left Matrimonial · Center Zodiac Wheel · Right Astrology)
           ------------------------------------------------------------------- */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-4 items-center my-auto py-2">
          
          {/* =================================================================
              LEFT SIDE: MATRIMONIAL PANEL + BRIDE & GROOM PORTRAIT
             ================================================================= */}
          <div className="lg:col-span-4 relative z-20 order-1">
            <div
              className="relative rounded-[32px] p-6 sm:p-8 lg:p-7 xl:p-8 border border-white/85 backdrop-blur-md transition-all duration-300 overflow-visible"
              style={{
                background:
                  'linear-gradient(145deg, rgba(252, 229, 237, 0.88) 0%, rgba(255, 245, 248, 0.82) 55%, rgba(252, 229, 237, 0.72) 100%)',
                boxShadow:
                  '0 20px 50px rgba(187, 6, 71, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
              }}
            >
              {/* Top Pill Row: Circular Heart Icon + MATRIMONIAL Label */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-full bg-[#FCE5ED] border-2 border-white shadow-xs flex items-center justify-center shrink-0">
                  <Heart className="w-5 h-5 text-[#E90058] fill-[#E90058]" />
                </div>
                <div className="px-4 py-1.5 rounded-full bg-[#FCE5ED]/90 border border-[#E90058]/15 shadow-2xs">
                  <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-[#BB0647] whitespace-nowrap">
                    MATRIMONIAL
                  </span>
                </div>
              </div>

              {/* Content + Couple Portrait Layout */}
              <div className="grid grid-cols-1 sm:grid-cols-12 lg:grid-cols-12 gap-4 items-center">
                {/* Text & Feature Rows Column */}
                <div className="sm:col-span-7 lg:col-span-7 xl:col-span-7 space-y-5 z-10">
                  {/* Heading & Supporting Text */}
                  <div className="space-y-2">
                    <h2 className="font-serif text-3xl sm:text-4xl xl:text-[42px] font-bold leading-[1.08] tracking-tight">
                      <span className="block text-[#29252A]">Find Your</span>
                      <span className="block text-[#E90058]">Life Partner</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#29252A]/80 font-medium leading-snug max-w-[230px]">
                      Trusted Matches for a Happier Tomorrow
                    </p>
                  </div>

                  {/* Four Feature Rows */}
                  <ul className="space-y-3" aria-label="Matrimonial Key Features">
                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-white/90 border border-[#E90058]/20 shadow-2xs flex items-center justify-center text-[#E90058] shrink-0">
                        <Users className="w-4 h-4 fill-[#E90058]/15" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Verified Profiles
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-white/90 border border-[#E90058]/20 shadow-2xs flex items-center justify-center text-[#E90058] shrink-0">
                        <Heart className="w-4 h-4 fill-[#E90058]" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Smart Matching
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-white/90 border border-[#E90058]/20 shadow-2xs flex items-center justify-center text-[#E90058] shrink-0">
                        <ShieldCheck className="w-4 h-4 fill-[#E90058]/15" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Safe &amp; Secure
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-white/90 border border-[#E90058]/20 shadow-2xs flex items-center justify-center text-[#E90058] shrink-0">
                        <MessageSquare className="w-4 h-4 fill-[#E90058]/15" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Chat &amp; Video Call
                      </span>
                    </li>
                  </ul>
                </div>

                {/* Bride & Groom Arched Portrait (Overlaps inner right edge toward Zodiac Wheel on Desktop) */}
                <div className="sm:col-span-5 lg:col-span-5 flex justify-center sm:justify-end relative">
                  <div className="relative w-44 sm:w-48 lg:w-52 xl:w-56 lg:-mr-14 xl:-mr-18 lg:mt-4">
                    {/* Soft Golden & Blush Arch Aura */}
                    <div
                      className="absolute -inset-1.5 rounded-full opacity-75 blur-xs pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(160deg, rgba(233,0,88,0.28) 0%, rgba(255,196,61,0.45) 100%)',
                      }}
                    />
                    <div className="relative rounded-full overflow-hidden border-2 border-white/90 shadow-lg bg-[#FCE5ED]/40 aspect-[245/380]">
                      <img
                        src={resolveAssetUrl(
                          coupleError ? ASSETS.matrimonialStory : ASSETS.landingCouplePortrait
                        )}
                        alt="Indian bride and groom smiling together in traditional wedding attire"
                        onError={() => setCoupleError(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Prominent Explore Matrimonial Button */}
              <div className="mt-6 relative z-20">
                <button
                  type="button"
                  onClick={handleExploreMatrimonial}
                  className="w-full sm:w-auto min-w-[220px] py-3.5 px-7 rounded-full text-white text-sm sm:text-[15px] font-semibold tracking-wide shadow-lg hover:shadow-xl active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2.5 group cursor-pointer whitespace-nowrap"
                  style={{
                    background: 'linear-gradient(90deg, #BB0647 0%, #E90058 55%, #F01868 100%)',
                    boxShadow: '0 10px 25px rgba(233, 0, 88, 0.32)',
                  }}
                >
                  <span>Explore Matrimonial</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>

          {/* =================================================================
              CENTER: DETAILED GOLD-AND-PINK ZODIAC WHEEL & COMING SOON BANNER
             ================================================================= */}
          <div className="lg:col-span-4 relative z-30 order-2 flex flex-col items-center justify-center">
            {/* Zodiac Wheel Container */}
            <div className="relative w-72 h-72 sm:w-96 sm:h-96 lg:w-[410px] lg:h-[410px] xl:w-[450px] xl:h-[450px] flex items-center justify-center">
              {/* Outer Celestial Golden Glow */}
              <div
                className="absolute -inset-4 rounded-full blur-xl opacity-70 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255, 196, 61, 0.45) 0%, rgba(233, 0, 88, 0.22) 60%, rgba(250, 245, 240, 0) 80%)',
                }}
              />

              {/* Outer Precision Golden Ring SVG Frame */}
              <svg
                viewBox="0 0 500 500"
                fill="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="250"
                  cy="250"
                  r="246"
                  stroke="url(#wheelGoldRim)"
                  strokeWidth="3"
                />
                <circle
                  cx="250"
                  cy="250"
                  r="240"
                  stroke="#D99B26"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <defs>
                  <linearGradient id="wheelGoldRim" x1="0" y1="0" x2="500" y2="500" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFC43D" />
                    <stop offset="50%" stopColor="#D98A12" />
                    <stop offset="100%" stopColor="#85420E" />
                  </linearGradient>
                </defs>
              </svg>

              {/* High-Resolution Gold & Pink Zodiac Wheel Artwork */}
              {!wheelError ? (
                <img
                  src={resolveAssetUrl(ASSETS.astroMilaanZodiacWheel)}
                  alt="Detailed Gold and Pink Astro Milaan Zodiac Wheel featuring all 12 signs, planetary spheres, and radiant sun"
                  onError={() => setWheelError(true)}
                  className="relative z-10 w-[96%] h-[96%] object-contain rounded-full drop-shadow-xl"
                />
              ) : (
                /* Built-in SVG Zodiac Wheel Fallback if image ever fails to load */
                <div
                  role="img"
                  aria-label="Gold and Pink Zodiac Wheel"
                  className="relative z-10 w-[94%] h-[94%] rounded-full border-4 border-[#FFC43D] bg-gradient-to-br from-[#FFF6DF] via-[#FCE5ED] to-[#BB0647] flex items-center justify-center shadow-xl"
                >
                  <div className="w-2/3 h-2/3 rounded-full border-2 border-[#FFC43D] bg-[#85420E]/90 flex flex-col items-center justify-center text-center p-4">
                    <span className="text-3xl text-[#FFC43D]">☉</span>
                    <span className="font-serif text-sm font-bold text-[#FFF6DF] tracking-widest uppercase mt-1">
                      Astro Milaan
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Decorative "COMING SOON" Ornate Banner Below the Zodiac Wheel */}
            <div className="relative mt-3 sm:mt-4 flex flex-col items-center justify-center">
              {/* Top Lotus Crest on Banner */}
              <div className="-mb-2.5 relative z-20">
                <LotusOrnament className="w-9 h-5" />
              </div>

              <div className="relative flex items-center justify-center">
                {/* Left Golden Scrollwork Filigree */}
                <svg
                  viewBox="0 0 90 40"
                  fill="none"
                  className="hidden sm:block w-16 lg:w-20 h-9 -mr-1 text-[#D99B26]"
                  aria-hidden="true"
                >
                  <line x1="0" y1="20" x2="55" y2="20" stroke="currentColor" strokeWidth="1.2" />
                  <path
                    d="M55 20C62 10 74 10 78 20C74 30 62 30 55 20Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    fill="#FFF6DF"
                  />
                  <circle cx="67" cy="20" r="2.5" fill="#E90058" />
                  <path
                    d="M72 12C78 6 86 8 88 15"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M72 28C78 34 86 32 88 25"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Ornate Double-Bordered Plaque */}
                <div
                  className="relative px-7 sm:px-10 py-2 sm:py-2.5 rounded-2xl border-2 border-[#D99B26] bg-gradient-to-r from-[#FFFDF9] via-[#FFF6DF]/90 to-[#FFFDF9] shadow-md"
                  style={{
                    boxShadow:
                      '0 8px 24px rgba(133, 66, 14, 0.12), inset 0 0 0 3px rgba(255, 196, 61, 0.25)',
                  }}
                >
                  <span className="font-serif text-xl sm:text-2xl lg:text-[28px] font-bold tracking-[0.08em] uppercase whitespace-nowrap flex items-center gap-2.5">
                    <span
                      className="bg-clip-text text-transparent"
                      style={{
                        backgroundImage: 'linear-gradient(180deg, #F5B726 0%, #D98A12 70%, #85420E 100%)',
                      }}
                    >
                      COMING
                    </span>
                    <span
                      className="bg-clip-text text-transparent"
                      style={{
                        backgroundImage: 'linear-gradient(180deg, #E90058 0%, #BB0647 100%)',
                      }}
                    >
                      SOON
                    </span>
                  </span>
                </div>

                {/* Right Golden Scrollwork Filigree */}
                <svg
                  viewBox="0 0 90 40"
                  fill="none"
                  className="hidden sm:block w-16 lg:w-20 h-9 -ml-1 text-[#D99B26] scale-x-[-1]"
                  aria-hidden="true"
                >
                  <line x1="0" y1="20" x2="55" y2="20" stroke="currentColor" strokeWidth="1.2" />
                  <path
                    d="M55 20C62 10 74 10 78 20C74 30 62 30 55 20Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    fill="#FFF6DF"
                  />
                  <circle cx="67" cy="20" r="2.5" fill="#E90058" />
                  <path
                    d="M72 12C78 6 86 8 88 15"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M72 28C78 34 86 32 88 25"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              {/* Bottom Lotus Crest on Banner */}
              <div className="-mt-2 relative z-20">
                <LotusOrnament className="w-8 h-4" />
              </div>
            </div>
          </div>

          {/* =================================================================
              RIGHT SIDE: ASTROLOGY PANEL + ASTROLOGER PORTRAIT
             ================================================================= */}
          <div className="lg:col-span-4 relative z-20 order-3">
            <div
              className="relative rounded-[32px] p-6 sm:p-8 lg:p-7 xl:p-8 border border-[#FFC43D]/45 backdrop-blur-md transition-all duration-300 overflow-visible"
              style={{
                background:
                  'linear-gradient(215deg, rgba(255, 246, 223, 0.92) 0%, rgba(255, 252, 242, 0.86) 55%, rgba(255, 246, 223, 0.76) 100%)',
                boxShadow:
                  '0 20px 50px rgba(133, 66, 14, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
              }}
            >
              {/* Top Pill Row: Moon Icon + ASTROLOGY Label (Right-aligned on desktop like screenshot) */}
              <div className="flex items-center justify-start lg:justify-end gap-3 mb-5">
                <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#FFF6DF] border border-[#FFC43D]/60 shadow-2xs">
                  <span className="w-6 h-6 rounded-full bg-[#FFC43D]/30 flex items-center justify-center text-[#85420E]">
                    <Moon className="w-3.5 h-3.5 fill-[#D98A12] text-[#85420E]" />
                  </span>
                  <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-[#85420E] whitespace-nowrap">
                    ASTROLOGY
                  </span>
                </div>
              </div>

              {/* Astrologer Portrait + Content Layout */}
              <div className="grid grid-cols-1 sm:grid-cols-12 lg:grid-cols-12 gap-4 items-center">
                {/* Astrologer Consultation Portrait (Overlaps inner left edge toward Zodiac Wheel on Desktop) */}
                <div className="sm:col-span-5 lg:col-span-5 flex justify-center sm:justify-start order-2 sm:order-1 relative">
                  <div className="relative w-44 sm:w-48 lg:w-52 xl:w-56 lg:-ml-14 xl:-ml-18 lg:mt-4">
                    {/* Soft Golden Celestial Ring Aura */}
                    <div
                      className="absolute -inset-1.5 rounded-full opacity-80 blur-xs pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(145deg, rgba(255,196,61,0.55) 0%, rgba(233,0,88,0.22) 100%)',
                      }}
                    />
                    <div className="relative rounded-full overflow-hidden border-2 border-[#FFC43D]/80 shadow-lg bg-[#FFF6DF]/50 aspect-[245/380]">
                      <img
                        src="https://i.ibb.co/yBgXjnwm/Cosmic-Chakra-Astrology-Sanctuary-Photoroom.png"
                        alt="Cosmic Chakra Astrology Sanctuary"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* Text & Feature Rows Column */}
                <div className="sm:col-span-7 lg:col-span-7 xl:col-span-7 space-y-5 order-1 sm:order-2 z-10">
                  {/* Heading & Supporting Text */}
                  <div className="space-y-2 lg:text-right">
                    <h2 className="font-serif text-3xl sm:text-4xl xl:text-[40px] font-bold leading-[1.08] tracking-tight">
                      <span className="block text-[#29252A]">Guidance</span>
                      <span className="block text-[#D98A12]">for a Brighter</span>
                      <span className="block text-[#D98A12]">Tomorrow</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#29252A]/80 font-medium leading-snug lg:ml-auto max-w-[260px]">
                      Connect with Expert Astrologers for Life’s Important Decisions
                    </p>
                  </div>

                  {/* Four Feature Rows */}
                  <ul className="space-y-3" aria-label="Astrology Key Features">
                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-[#FFFDF7] border border-[#FFC43D]/60 shadow-2xs flex items-center justify-center text-[#D98A12] shrink-0">
                        <Star className="w-4 h-4 fill-[#FFC43D] text-[#D98A12]" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Chat with Astrologers
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-[#FFFDF7] border border-[#FFC43D]/60 shadow-2xs flex items-center justify-center text-[#D98A12] shrink-0">
                        <Video className="w-4 h-4 fill-[#FFC43D] text-[#D98A12]" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Voice &amp; Video Call
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-[#FFFDF7] border border-[#FFC43D]/60 shadow-2xs flex items-center justify-center text-[#D98A12] shrink-0">
                        <Users className="w-4 h-4 fill-[#FFC43D] text-[#D98A12]" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Live Sessions
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-[#FFFDF7] border border-[#FFC43D]/60 shadow-2xs flex items-center justify-center text-[#D98A12] shrink-0">
                        <Flower2 className="w-4 h-4 fill-[#FFC43D] text-[#D98A12]" />
                      </span>
                      <span className="text-xs sm:text-[13.5px] font-medium text-[#29252A] whitespace-nowrap">
                        Remedies &amp; Products
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Prominent Explore Astrology Button */}
              <div className="mt-6 flex justify-start sm:justify-end relative z-20">
                <button
                  type="button"
                  onClick={handleExploreAstrology}
                  className="w-full sm:w-auto min-w-[220px] py-3.5 px-7 rounded-full text-white text-sm sm:text-[15px] font-semibold tracking-wide shadow-lg hover:shadow-xl active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2.5 group cursor-pointer whitespace-nowrap"
                  style={{
                    background: 'linear-gradient(90deg, #E59819 0%, #F5B022 50%, #FFC43D 100%)',
                    boxShadow: '0 10px 25px rgba(217, 138, 18, 0.30)',
                    textShadow: '0 1px 2px rgba(133, 66, 14, 0.35)',
                  }}
                >
                  <span>Explore Astrology</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
