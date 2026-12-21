import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { AstroSubPageItem } from '../../types';
import {
  FREE_SERVICES_NAV_ITEMS,
  CALCULATORS_NAV_ITEMS,
  PANCHANG_NAV_ITEMS,
  SUPPORT_POLICIES_NAV_ITEMS,
  ABOUT_ASTRO_ITEM
} from '../../data/astrologyNavData';

interface AstrologyComingSoonViewProps {
  item: AstroSubPageItem;
}

const RASHI_LIST = [
  'Mesha (Aries)',
  'Vrishabha (Taurus)',
  'Mithuna (Gemini)',
  'Karka (Cancer)',
  'Simha (Leo)',
  'Kanya (Virgo)',
  'Tula (Libra)',
  'Vrishchika (Scorpio)',
  'Dhanu (Sagittarius)',
  'Makara (Capricorn)',
  'Kumbha (Aquarius)',
  'Meena (Pisces)'
];

const NAKSHATRA_LIST = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

export const AstrologyComingSoonView: React.FC<AstrologyComingSoonViewProps> = ({ item }) => {
  const { setCurrentTab, openAstroSubPage, openConsultationDirectory } = useApp();

  // Interactive Calculator / Free Service state
  const [primaryName, setPrimaryName] = useState('Arjun Mehra');
  const [secondaryName, setSecondaryName] = useState('Ananya Verma');
  const [birthDate, setBirthDate] = useState('1994-08-14');
  const [birthTime, setBirthTime] = useState('09:35');
  const [birthPlace, setBirthPlace] = useState('Mumbai, Maharashtra');
  const [customNumberInput, setCustomNumberInput] = useState('MH-01-AB-4599');
  const [hasCalculated, setHasCalculated] = useState(true);

  // Panchang state
  const [panchangCity, setPanchangCity] = useState('Mumbai, India');
  const [panchangDate, setPanchangDate] = useState('2026-05-15');

  // Support ticket state
  const [supportName, setSupportName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportTopic, setSupportTopic] = useState('Consultation & Session Support');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSubmitted, setSupportSubmitted] = useState(false);

  useEffect(() => {
    setSupportSubmitted(false);
    setHasCalculated(true);
  }, [item.slug]);

  const categorySiblings: AstroSubPageItem[] = React.useMemo(() => {
    switch (item.category) {
      case 'Free Services':
        return FREE_SERVICES_NAV_ITEMS;
      case 'Calculators':
        return CALCULATORS_NAV_ITEMS;
      case 'Panchang':
        return PANCHANG_NAV_ITEMS;
      case 'Support & Policies':
        return SUPPORT_POLICIES_NAV_ITEMS;
      case 'Astrology':
        return [ABOUT_ASTRO_ITEM, ...SUPPORT_POLICIES_NAV_ITEMS];
      default:
        return FREE_SERVICES_NAV_ITEMS;
    }
  }, [item.category]);

  // Deterministic astrological / numerological computation based on user inputs
  const computedReading = React.useMemo(() => {
    const seedStr = `${item.slug}-${primaryName}-${secondaryName}-${birthDate}-${birthTime}-${customNumberInput}`;
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) % 100000;
    }

    const dateParts = birthDate.split('-').map(Number);
    const day = dateParts[2] || 14;
    const month = dateParts[1] || 8;
    const year = dateParts[0] || 1994;

    const reduceToSingleDigit = (n: number): number => {
      let current = Math.abs(n);
      while (current > 9) {
        current = String(current)
          .split('')
          .reduce((acc, d) => acc + Number(d || 0), 0);
      }
      return current || 1;
    };

    const mulank = reduceToSingleDigit(day);
    const bhagyank = reduceToSingleDigit(day + month + year);
    const rashi = RASHI_LIST[(day + month + hash) % RASHI_LIST.length];
    const lagna = RASHI_LIST[(day + hash + 3) % RASHI_LIST.length];
    const nakshatra = NAKSHATRA_LIST[(day * month + hash) % NAKSHATRA_LIST.length];
    const compatibilityScore = 68 + (hash % 29); // 68% - 96%
    const ashtakootPoints = (21 + (hash % 13)) + 0.5; // 21.5 - 33.5 / 36

    return {
      mulank,
      bhagyank,
      rashi,
      lagna,
      nakshatra,
      compatibilityScore,
      ashtakootPoints,
      atmakaraka: ['Sun (Surya)', 'Moon (Chandra)', 'Mars (Mangal)', 'Mercury (Budh)', 'Jupiter (Guru)', 'Venus (Shukra)', 'Saturn (Shani)'][hash % 7],
      darakaraka: ['Venus (Shukra)', 'Jupiter (Guru)', 'Mercury (Budh)', 'Moon (Chandra)', 'Mars (Mangal)', 'Saturn (Shani)', 'Sun (Surya)'][(hash + 2) % 7],
      mahadasha: ['Jupiter (Guru) Mahadasha · Antardasha of Venus', 'Saturn (Shani) Mahadasha · Antardasha of Mercury', 'Venus (Shukra) Mahadasha · Antardasha of Moon', 'Mercury (Budh) Mahadasha · Antardasha of Jupiter'][hash % 4],
      doshaStatus: hash % 3 === 0 ? 'Mild Anshik placement — Balanced by Jupiter aspect' : 'Clear / No obstructive Dosha placement detected',
      ishtaDevata: ['Lord Vishnu / Sri Krishna', 'Lord Shiva', 'Goddess Lakshmi', 'Lord Ganesha', 'Surya Narayana', 'Goddess Durga'][hash % 6]
    };
  }, [item.slug, primaryName, secondaryName, birthDate, birthTime, customNumberInput]);

  const needsPartnerInput =
    item.slug.includes('love') ||
    item.slug.includes('matching') ||
    item.slug.includes('compatibility') ||
    item.slug.includes('flames') ||
    item.slug.includes('friendship');

  const needsNumberInput =
    item.slug.includes('vehicle') ||
    item.slug.includes('mobile');

  return (
    <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-10 lg:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#6E5A44]">
          <button
            type="button"
            onClick={() => {
              setCurrentTab('astro_home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-[#85420E] hover:underline font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded-xs px-1"
          >
            Home
          </button>
          <span aria-hidden="true" className="text-[#D99B26]">/</span>
          <span className="text-[#5C3008] font-medium">{item.category}</span>
          <span aria-hidden="true" className="text-[#D99B26]">/</span>
          <span className="text-[#85420E] font-bold" aria-current="page">
            {item.label}
          </span>
        </nav>

        {/* Main Header & Service Overview Card */}
        <section className="relative overflow-hidden rounded-2xl bg-[#FFFDF9] border-2 border-[#D99B26]/80 shadow-sm p-6 sm:p-10">
          {/* Decorative Warm Gold Header Strip */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#85420E] via-[#FFC43D] to-[#85420E]" />

          <div className="max-w-3xl mx-auto text-center space-y-4">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1 rounded-md bg-[#FFF6DF] border border-[#D99B26] text-[#85420E] text-xs font-bold uppercase tracking-wider">
              <span>✦ {item.category}</span>
              <span aria-hidden="true">·</span>
              <span>ASTRO MILAAN Vedic Desk</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#29252A] tracking-tight">
              {item.label}
            </h1>

            <p className="text-sm sm:text-base font-semibold text-[#85420E] max-w-2xl mx-auto">
              {item.subtitle}
            </p>

            <p className="text-xs sm:text-sm text-[#4A3B2C] leading-relaxed max-w-2xl mx-auto">
              {item.description}
            </p>

            {/* Primary Navigation & Consultation Actions */}
            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openConsultationDirectory('chat')}
                className="px-5 py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-xs"
              >
                Chat with Astrologer →
              </button>
              <button
                type="button"
                onClick={() => openConsultationDirectory('call')}
                className="px-5 py-2.5 rounded-lg bg-[#FFF6DF] hover:bg-[#ffeec2] border border-[#D99B26] text-[#85420E] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                Call with Astrologer
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('astro_home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-5 py-2.5 rounded-lg border border-[#E6CFA0] bg-[#FAF6EE] hover:bg-[#FFF6DF] text-[#5C3008] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                ← Back to Astrology Home
              </button>
            </div>
          </div>
        </section>

        {/* INTERACTIVE WORKBENCH: Free Services & Calculators */}
        {(item.category === 'Free Services' || item.category === 'Calculators') && (
          <section className="rounded-2xl bg-[#FFFDF9] border border-[#E6CFA0] p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E6CFA0]">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#29252A]">
                  Interactive {item.label} Workbench
                </h2>
                <p className="text-xs text-[#6E5A44]">
                  Enter birth or name parameters below to inspect your personalized Vedic reference summary.
                </p>
              </div>
              <span className="px-3 py-1 rounded-md bg-[#FFF6DF] border border-[#D99B26]/60 text-xs font-bold text-[#85420E] self-start sm:self-auto">
                Instant Vedic Reference
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setHasCalculated(true);
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs font-bold text-[#5C3008] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={primaryName}
                  onChange={(e) => setPrimaryName(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#29252A] focus:outline-none focus:border-[#85420E]"
                  placeholder="Enter your full name"
                />
              </div>

              {needsPartnerInput && (
                <div>
                  <label className="block text-xs font-bold text-[#5C3008] mb-1">
                    Partner / Second Person Name
                  </label>
                  <input
                    type="text"
                    value={secondaryName}
                    onChange={(e) => setSecondaryName(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#29252A] focus:outline-none focus:border-[#85420E]"
                    placeholder="Enter partner name"
                  />
                </div>
              )}

              {needsNumberInput && (
                <div>
                  <label className="block text-xs font-bold text-[#5C3008] mb-1">
                    {item.slug.includes('vehicle') ? 'Vehicle Registration Number' : 'Mobile Number'}
                  </label>
                  <input
                    type="text"
                    value={customNumberInput}
                    onChange={(e) => setCustomNumberInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#29252A] focus:outline-none focus:border-[#85420E]"
                    placeholder="e.g. MH-01-AB-4599 or +91 98201 12345"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#5C3008] mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#29252A] focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C3008] mb-1">
                  Time of Birth (24h)
                </label>
                <input
                  type="time"
                  value={birthTime}
                  onChange={(e) => setBirthTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#29252A] focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#5C3008] mb-1">
                  Place of Birth
                </label>
                <input
                  type="text"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#29252A] focus:outline-none focus:border-[#85420E]"
                  placeholder="City, State / Country"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#85420E] hover:bg-[#5C3008] text-[#FFFDF9] text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-2xs"
                >
                  Calculate {item.label} →
                </button>
              </div>
            </form>

            {hasCalculated && (
              <div className="rounded-xl bg-[#FAF6EE] border border-[#D99B26]/70 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6CFA0]">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
                      Computed Summary · {item.label}
                    </p>
                    <p className="text-xs text-[#6E5A44]">
                      Prepared for <strong>{primaryName || 'Seeker'}</strong>
                      {needsPartnerInput ? ` & ${secondaryName || 'Partner'}` : ''} ({birthDate} · {birthPlace})
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#FFFDF9] border border-[#D99B26]/50 text-xs font-bold text-[#5C3008]">
                    Sidereal Lahiri Ayanamsa
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#FFFDF9] border border-[#E6CFA0]">
                    <span className="text-[11px] text-[#6E5A44] block">Chandra Rashi (Moon Sign)</span>
                    <strong className="text-sm text-[#5C3008] mt-0.5 block">{computedReading.rashi}</strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#FFFDF9] border border-[#E6CFA0]">
                    <span className="text-[11px] text-[#6E5A44] block">Janma Nakshatra & Lagna</span>
                    <strong className="text-sm text-[#5C3008] mt-0.5 block">{computedReading.nakshatra} · {computedReading.lagna.split(' ')[0]}</strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#FFFDF9] border border-[#E6CFA0]">
                    <span className="text-[11px] text-[#6E5A44] block">
                      {needsPartnerInput ? 'Ashtakoot & Harmony Score' : 'Mulank (Psychic) & Bhagyank'}
                    </span>
                    <strong className="text-sm text-[#85420E] mt-0.5 block">
                      {needsPartnerInput
                        ? `${computedReading.ashtakootPoints} / 36 Guna (${computedReading.compatibilityScore}%)`
                        : `Mulank ${computedReading.mulank} · Destiny ${computedReading.bhagyank}`}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#FFFDF9] border border-[#E6CFA0]">
                    <span className="text-[11px] text-[#6E5A44] block">Atmakaraka & Darakaraka</span>
                    <strong className="text-sm text-[#5C3008] mt-0.5 block">
                      {computedReading.atmakaraka.split(' ')[0]} / {computedReading.darakaraka.split(' ')[0]}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#FFFDF9] border border-[#E6CFA0] space-y-1">
                    <p className="font-bold text-[#5C3008]">Active Planetary Period & Dosha Assessment</p>
                    <p className="text-[#4A3B2C]">{computedReading.mahadasha}</p>
                    <p className="text-[#6E5A44]">{computedReading.doshaStatus}</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#FFFDF9] border border-[#E6CFA0] space-y-1">
                    <p className="font-bold text-[#5C3008]">Guiding Archetype & Non-Superstitious Advisory</p>
                    <p className="text-[#4A3B2C]">Ishta Devata Resonance: <strong>{computedReading.ishtaDevata}</strong></p>
                    <p className="text-[#6E5A44]">
                      Focus on mindful communication, disciplined daily routines, and constructive self-reflection.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* INTERACTIVE PANCHANG ALMANAC */}
        {item.category === 'Panchang' && (
          <section className="rounded-2xl bg-[#FFFDF9] border border-[#E6CFA0] p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E6CFA0]">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#29252A]">
                  {item.label} — Daily Vedic Almanac
                </h2>
                <p className="text-xs text-[#6E5A44]">
                  Sunrise-anchored Tithi, Nakshatra, Yoga, Karana, Rahu Kaal, and Choghadiya timings.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={panchangCity}
                  onChange={(e) => setPanchangCity(e.target.value)}
                  aria-label="Select Panchang city"
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#5C3008] font-semibold"
                >
                  <option value="Mumbai, India">Mumbai, India (IST)</option>
                  <option value="New Delhi, India">New Delhi, India (IST)</option>
                  <option value="Varanasi, India">Varanasi, India (IST)</option>
                  <option value="Bengaluru, India">Bengaluru, India (IST)</option>
                  <option value="Ujjain, India">Ujjain, India (IST)</option>
                </select>
                <input
                  type="date"
                  value={panchangDate}
                  onChange={(e) => setPanchangDate(e.target.value)}
                  aria-label="Select Panchang date"
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#D99B26]/60 bg-[#FAF6EE] text-[#5C3008] font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E6CFA0] space-y-1">
                <span className="text-[11px] font-semibold text-[#85420E] uppercase">Tithi & Paksha</span>
                <p className="text-sm font-bold text-[#29252A]">Shukla Ekadashi</p>
                <p className="text-[#6E5A44]">Up to 08:42 PM · Followed by Dwadashi</p>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E6CFA0] space-y-1">
                <span className="text-[11px] font-semibold text-[#85420E] uppercase">Nakshatra & Yoga</span>
                <p className="text-sm font-bold text-[#29252A]">Uttara Phalguni · Siddhi Yoga</p>
                <p className="text-[#6E5A44]">Ruling Lord: Surya (Sun)</p>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E6CFA0] space-y-1">
                <span className="text-[11px] font-semibold text-[#85420E] uppercase">Karana & Vaar</span>
                <p className="text-sm font-bold text-[#29252A]">Vanija Karana · Guruvaar</p>
                <p className="text-[#6E5A44]">Sunrise 06:04 AM · Sunset 07:06 PM</p>
              </div>
              <div className="p-4 rounded-xl bg-[#FFF6DF] border border-[#D99B26] space-y-1">
                <span className="text-[11px] font-bold text-[#85420E] uppercase">Abhijit Shubh Muhurat</span>
                <p className="text-sm font-bold text-[#5C3008]">12:09 PM – 01:01 PM</p>
                <p className="text-[#6E5A44]">Rahu Kaal: 01:50 PM – 03:28 PM</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-[#FAF6EE] border border-[#E6CFA0] p-4 space-y-2">
                <h3 className="font-bold text-[#5C3008] text-sm">Day Choghadiya Windows ({panchangCity})</h3>
                <ul className="space-y-1.5 text-[#3D2E1E]">
                  <li className="flex justify-between py-1 border-b border-[#E6CFA0]/60">
                    <span><strong>Shubh (Auspicious)</strong></span>
                    <span>06:04 AM – 07:42 AM</span>
                  </li>
                  <li className="flex justify-between py-1 border-b border-[#E6CFA0]/60">
                    <span><strong>Char (Moveable / Travel)</strong></span>
                    <span>10:57 AM – 12:35 PM</span>
                  </li>
                  <li className="flex justify-between py-1 border-b border-[#E6CFA0]/60">
                    <span><strong>Labh (Gain & Learning)</strong></span>
                    <span>12:35 PM – 02:13 PM</span>
                  </li>
                  <li className="flex justify-between py-1">
                    <span><strong>Amrit (Best Spiritual Window)</strong></span>
                    <span>02:13 PM – 03:50 PM</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-[#FAF6EE] border border-[#E6CFA0] p-4 space-y-2">
                <h3 className="font-bold text-[#5C3008] text-sm">Planetary Hora Highlights</h3>
                <ul className="space-y-1.5 text-[#3D2E1E]">
                  <li className="flex justify-between py-1 border-b border-[#E6CFA0]/60">
                    <span><strong>Jupiter (Guru) Hora</strong> — Wisdom & Planning</span>
                    <span>06:04 AM – 07:09 AM</span>
                  </li>
                  <li className="flex justify-between py-1 border-b border-[#E6CFA0]/60">
                    <span><strong>Sun (Surya) Hora</strong> — Leadership & Vitality</span>
                    <span>09:19 AM – 10:24 AM</span>
                  </li>
                  <li className="flex justify-between py-1 border-b border-[#E6CFA0]/60">
                    <span><strong>Venus (Shukra) Hora</strong> — Harmony & Arts</span>
                    <span>10:24 AM – 11:29 AM</span>
                  </li>
                  <li className="flex justify-between py-1">
                    <span><strong>Mercury (Budh) Hora</strong> — Study & Commerce</span>
                    <span>11:29 AM – 12:34 PM</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* SUPPORT, POLICIES & ABOUT ASTRO MILAAN SECTION */}
        {(item.category === 'Support & Policies' || item.category === 'Astrology') && (
          <section className="rounded-2xl bg-[#FFFDF9] border border-[#E6CFA0] p-6 sm:p-8 shadow-2xs space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#29252A]">
                  {item.label} — Charter & Guidelines
                </h2>
                <div className="space-y-3 text-xs sm:text-sm text-[#4A3B2C] leading-relaxed">
                  <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E6CFA0]">
                    <h3 className="font-bold text-[#5C3008] mb-1">1. Non-Superstitious Ethical Charter</h3>
                    <p>
                      ASTRO MILAAN enforces a strict non-fear-mongering policy. Our scholars provide classical Jyotish and birth-chart guidance focused on personal agency, mindfulness, and constructive life planning.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E6CFA0]">
                    <h3 className="font-bold text-[#5C3008] mb-1">2. Strict Privacy & Birth Data Confidentiality</h3>
                    <p>
                      Your birth date, time, location, and consultation transcripts remain strictly confidential and isolated from your public matrimonial profile unless explicitly shared by you.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E6CFA0]">
                    <h3 className="font-bold text-[#5C3008] mb-1">3. Transparent Per-Minute Billing</h3>
                    <p>
                      First-time sessions include a 2-minute complimentary trial window, and there are never automatic recurring subscription charges.
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Member Support Form */}
              <div className="rounded-xl bg-[#FAF6EE] border border-[#D99B26]/60 p-5 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#5C3008]">Contact ASTRO MILAAN Support Desk</h3>
                  <p className="text-xs text-[#6E5A44] mt-0.5">
                    Headquarters: Celestial Heights, BKC, Mumbai 400051 · care@astromilaan.example
                  </p>
                </div>

                {supportSubmitted ? (
                  <div className="p-4 rounded-lg bg-[#FFF6DF] border border-[#D99B26] text-xs text-[#5C3008] space-y-2">
                    <p className="font-bold">✓ Support Request Logged</p>
                    <p>
                      Thank you, <strong>{supportName || 'Member'}</strong>. Our Vedic Care Desk has received your inquiry regarding <strong>{supportTopic}</strong> and will respond at <strong>{supportEmail || 'your registered email'}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSupportSubmitted(false)}
                      className="text-xs font-bold text-[#85420E] underline cursor-pointer"
                    >
                      Submit another inquiry
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setSupportSubmitted(true);
                    }}
                    className="space-y-3 text-xs"
                  >
                    <div>
                      <label className="block font-bold text-[#5C3008] mb-1">Your Name</label>
                      <input
                        type="text"
                        required
                        value={supportName}
                        onChange={(e) => setSupportName(e.target.value)}
                        placeholder="Arjun Mehra"
                        className="w-full px-3 py-2 rounded-lg border border-[#D99B26]/60 bg-[#FFFDF9] text-[#29252A]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#5C3008] mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={supportEmail}
                        onChange={(e) => setSupportEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3 py-2 rounded-lg border border-[#D99B26]/60 bg-[#FFFDF9] text-[#29252A]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#5C3008] mb-1">Topic</label>
                      <select
                        value={supportTopic}
                        onChange={(e) => setSupportTopic(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#D99B26]/60 bg-[#FFFDF9] text-[#29252A]"
                      >
                        <option value="Consultation & Session Support">Consultation & Session Support</option>
                        <option value="Astrology Store Order">Astrology Store Order</option>
                        <option value="Birth Chart / Kundli Question">Birth Chart / Kundli Question</option>
                        <option value="Privacy & Account Data">Privacy & Account Data</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-[#5C3008] mb-1">Message</label>
                      <textarea
                        rows={3}
                        required
                        value={supportMessage}
                        onChange={(e) => setSupportMessage(e.target.value)}
                        placeholder="Describe how our team can help..."
                        className="w-full px-3 py-2 rounded-lg border border-[#D99B26]/60 bg-[#FFFDF9] text-[#29252A]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-bold transition-colors cursor-pointer"
                    >
                      Send Message to Care Desk →
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Related Items in this Category */}
        <section className="bg-[#FFFDF9] rounded-2xl border border-[#E6CFA0] p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E6CFA0]/60 pb-3">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-medium text-[#29252A]">
                All {item.category} Tools & Sections
              </h2>
              <p className="text-xs text-[#6E5A44]">
                Switch directly to any sibling service in {item.category}.
              </p>
            </div>
            <span className="text-xs font-bold text-[#85420E]">
              {categorySiblings.length} Items in {item.category}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {categorySiblings.map(sibling => {
              const isSelected = sibling.slug === item.slug;
              return (
                <button
                  key={sibling.slug}
                  type="button"
                  onClick={() => {
                    openAstroSubPage(sibling);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`text-left px-3.5 py-2.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                    isSelected
                      ? 'bg-[#FFF6DF] text-[#85420E] font-bold border border-[#D99B26]'
                      : 'bg-[#FAF6EE] hover:bg-[#FFF6DF]/70 text-[#3D2E1E] hover:text-[#85420E] border border-[#E6CFA0]'
                  }`}
                >
                  <span className="truncate">{sibling.label}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFFDF9] text-[#85420E] shrink-0 border border-[#D99B26]/40">
                    {isSelected ? 'Active' : 'Open →'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

      </div>
    </div>
  );
};
