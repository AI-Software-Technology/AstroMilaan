import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  KundliReport,
  BirthDetails,
  SHODASHVARGA_DEFS,
  computeSookshmasForPratyantar,
  PratyantarPeriod,
  SookshmaPeriod,
} from '../../utils/kundliEngine';
import { KundliChartSvg } from './KundliChartSvg';
import { AshtakvargaChartSvg } from './AshtakvargaChartSvg';
import {
  buildMoonChart,
  buildTransitChart,
  buildKpBhavChalitChart,
  buildAshtakvargaCharts,
} from '../../utils/kundli/chartHelpers';
import {
  Calendar,
  Clock,
  MapPin,
  Globe,
  User,
  Sparkles,
  ChevronRight,
  ChevronDown,
  Download,
  RotateCcw,
  BookOpen,
  PhoneCall,
  Star,
  CheckCircle2,
  Award,
  Compass,
  AlertTriangle,
  Info,
  ShieldCheck,
} from 'lucide-react';

interface CityOption {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  source?: string;
}

const DEFAULT_CITIES: CityOption[] = [
  { name: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6139, lng: 77.2090, timezoneId: 'Asia/Kolkata' },
  { name: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.0760, lng: 72.8777, timezoneId: 'Asia/Kolkata' },
  { name: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946, timezoneId: 'Asia/Kolkata' },
  { name: 'Kolkata', state: 'West Bengal', country: 'India', lat: 22.5726, lng: 88.3639, timezoneId: 'Asia/Kolkata' },
  { name: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.0827, lng: 80.2707, timezoneId: 'Asia/Kolkata' },
  { name: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.3850, lng: 78.4867, timezoneId: 'Asia/Kolkata' },
  { name: 'London', state: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, timezoneId: 'Europe/London' },
  { name: 'New York', state: 'New York', country: 'United States', lat: 40.7128, lng: -74.0060, timezoneId: 'America/New_York' },
  { name: 'Dubai', state: 'Dubai', country: 'United Arab Emirates', lat: 25.2048, lng: 55.2708, timezoneId: 'Asia/Dubai' },
];

const FAQ_ITEMS = [
  {
    q: 'How can I generate a Free Kundli online?',
    a: 'Enter your full name, gender, date of birth, exact birth time, and birthplace in the form above. Our astronomical server resolves your historical IANA timezone and calculates your Lahiri Vedic chart, KP Placidus cusps, D1–D60 divisions, Ashtakvarga, Shadbala, and Dashas.',
  },
  {
    q: 'Is exact birth time important for Janam Kundli?',
    a: 'Yes. Exact birth time determines your Ascendant (Lagna), 12 house boundaries, KP Placidus cusps, Bhav Chalit, Shadbala, and precise Dasha balance. If you do not know your birth time, enable the "I don\'t know exact time" option and the engine will honestly withhold time-dependent house calculations rather than fabricating them.',
  },
  {
    q: 'What astronomical ephemeris powers ASTRO MILAAN Free Kundli?',
    a: 'Planetary positions, velocities, retrograde states, and sunrise/sunset are calculated server-side using astronomy-engine (MIT license) implementing VSOP87 planetary theory, ELP-2000 lunar coordinates, and IAU 2000B nutation, paired with separate Lahiri (Chitrapaksha) and Krishnamurti (KP) Ayanamshas.',
  },
  {
    q: 'Can I download my Kundli as a real PDF report?',
    a: 'Yes. Clicking "Download PDF" generates and downloads a multi-page binary PDF file directly from the exact same canonical calculation object displayed across the six on-screen report tabs.',
  },
  {
    q: 'Are my personal birth details stored or shared?',
    a: 'No. Guest birth details are processed strictly to compute your report and PDF in memory and are not saved to our customer database or shared with third parties.',
  },
];

export const FreeKundliView: React.FC = () => {
  const { openConsultationDirectory, showToast } = useApp();

  const [formData, setFormData] = useState<BirthDetails>({
    fullName: '',
    gender: 'male',
    dob: '1995-04-15',
    tob: '10:30',
    timeUnknown: false,
    place: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.6139,
    lng: 77.2090,
    timezoneId: 'Asia/Kolkata',
    timezone: 5.5,
    language: 'en',
  });

  const [citySearch, setCitySearch] = useState('New Delhi');
  const [cityOptions, setCityOptions] = useState<CityOption[]>(DEFAULT_CITIES);
  const [isSearchingCity, setIsSearchingCity] = useState(false);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [report, setReport] = useState<KundliReport | null>(null);

  // Exact 6 Tabs in Required Order
  const [activeTab, setActiveTab] = useState<
    'basic' | 'kp' | 'ashtakvarga' | 'charts' | 'dasha' | 'report'
  >('basic');

  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [selectedDivCode, setSelectedDivCode] = useState<string>('ALL');
  const [dashaSystem, setDashaSystem] = useState<'vimshottari' | 'yogini'>('vimshottari');
  const [expandedMd, setExpandedMd] = useState<string | null>(null);
  const [expandedAd, setExpandedAd] = useState<string | null>(null);
  const [expandedPd, setExpandedPd] = useState<string | null>(null);
  const [expandedYogini, setExpandedYogini] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const cityBoxRef = useRef<HTMLDivElement>(null);

  // Phase 17: SEO, Canonical URL, OpenGraph, and JSON-LD (WebApplication + FAQPage matching visible page content)
  useEffect(() => {
    const prevTitle = document.title;
    const seoTitle = 'Free Janam Kundli Online (Vedic & KP) – ASTRO MILAAN';
    const seoDesc =
      'Generate your accurate Free Janam Kundli online using real VSOP87 astronomical ephemeris. Explore Lahiri Vedic charts, D1–D60 divisions, KP cusps, Ashtakvarga, Shadbala, Vimshottari & Yogini Dashas, and downloadable PDF reports.';

    document.title = seoTitle;

    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    upsertMeta('name', 'description', seoDesc);
    upsertMeta('property', 'og:title', seoTitle);
    upsertMeta('property', 'og:description', seoDesc);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'ASTRO MILAAN');
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', seoTitle);
    upsertMeta('name', 'twitter:description', seoDesc);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const ldScript = document.createElement('script');
    ldScript.type = 'application/ld+json';
    ldScript.id = 'astro-milaan-free-kundli-jsonld';
    ldScript.textContent = JSON.stringify([
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'ASTRO MILAAN Free Janam Kundli & KP Calculator',
        url: canonicalUrl,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'All',
        description: seoDesc,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQ_ITEMS.map(item => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ]);
    document.head.appendChild(ldScript);

    return () => {
      document.title = prevTitle;
      const existing = document.getElementById('astro-milaan-free-kundli-jsonld');
      if (existing) existing.remove();
    };
  }, []);

  // Close city dropdown when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (cityBoxRef.current && !cityBoxRef.current.contains(e.target as Node)) {
        setShowCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced backend geocoding search via /api/kundli/cities
  useEffect(() => {
    const q = citySearch.trim();
    const timer = setTimeout(async () => {
      setIsSearchingCity(true);
      try {
        const resp = await fetch(`/api/kundli/cities?q=${encodeURIComponent(q)}`);
        if (resp.ok) {
          const data = (await resp.json()) as { cities: CityOption[] };
          if (Array.isArray(data.cities) && data.cities.length > 0) {
            setCityOptions(data.cities);
          } else {
            setCityOptions([]);
          }
        }
      } catch {
        const filtered = DEFAULT_CITIES.filter(
          c =>
            c.name.toLowerCase().includes(q.toLowerCase()) ||
            c.country.toLowerCase().includes(q.toLowerCase())
        );
        setCityOptions(filtered);
      } finally {
        setIsSearchingCity(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [citySearch]);

  const handleCitySelect = (c: CityOption) => {
    setFormData(prev => ({
      ...prev,
      place: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    }));
    setCitySearch(`${c.name}${c.state ? `, ${c.state}` : ''}, ${c.country}`);
    setShowCityDropdown(false);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.fullName.trim()) {
      setFormError('Please enter your full name.');
      showToast('Please enter full name', 'error');
      return;
    }
    if (!formData.dob) {
      setFormError('Please select a valid date of birth.');
      return;
    }
    if (!formData.timeUnknown && !formData.tob) {
      setFormError('Please enter time of birth or enable "I don\'t know exact time".');
      return;
    }

    setIsCalculating(true);
    try {
      const resp = await fetch('/api/kundli/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await resp.json();
      if (!resp.ok) {
        const msg = data?.error || 'Failed to calculate Janam Kundli.';
        setFormError(msg);
        showToast(msg, 'error');
        return;
      }
      const generated = data.report as KundliReport;
      setReport(generated);
      setActiveTab('basic');
      setExpandedMd(generated.currentMahadasha);
      const curMd = generated.mahadashas.find(m => m.isCurrent);
      const curAd = curMd?.antardashas.find(a => a.isCurrent);
      const curPd = curAd?.pratyantars.find(p => p.isCurrent);
      if (curMd && curAd) {
        setExpandedAd(`${curMd.planet}-${curAd.planet}`);
        if (curPd) {
          setExpandedPd(`${curMd.planet}-${curAd.planet}-${curPd.planet}`);
        }
      }
      const curYogIdx = generated.yoginiDashas.findIndex(y => y.isCurrent);
      setExpandedYogini(curYogIdx >= 0 ? curYogIdx : null);
      showToast('Janam Kundli calculated via real astronomical ephemeris!', 'success');
    } catch {
      setFormError('Network error while connecting to the Kundli calculation server.');
      showToast('Unable to reach calculation server', 'error');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleReset = () => {
    setReport(null);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadPdf = async () => {
    if (!report) return;
    setIsDownloadingPdf(true);
    try {
      const payload = {
        ...report.birthDetails,
        tob: report.birthDetails.timeUnknown ? '12:00' : report.birthDetails.tob,
        transitDate: report.metadata.transitDateUsed,
        chartStyle,
      };
      const resp = await fetch('/api/kundli/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        showToast(errData.error || 'Could not generate PDF report.', 'error');
        return;
      }

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = report.birthDetails.fullName.replace(/[^A-Za-z0-9_-]+/g, '_') || 'Kundli';
      a.href = url;
      a.download = `AstroMilaan_${safeName}_Kundli_${report.birthDetails.dob}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Official Kundli PDF downloaded!', 'success');
    } catch {
      showToast('Failed to download PDF report.', 'error');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const getSookshmas = (pd: PratyantarPeriod): SookshmaPeriod[] => {
    if (pd.sookshmas && pd.sookshmas.length > 0) return pd.sookshmas;
    const startMs = new Date(`${pd.startIso}T00:00:00Z`).getTime();
    const endMs = new Date(`${pd.endIso}T00:00:00Z`).getTime();
    return computeSookshmasForPratyantar(pd.planet, startMs, endMs, Date.now());
  };

  const displayedDivCharts =
    selectedDivCode === 'ALL'
      ? SHODASHVARGA_DEFS
      : SHODASHVARGA_DEFS.filter(d => d.code === selectedDivCode);

  const isHi = report?.details.language === 'hi';
  const moonPos = report?.planetaryPositions.find(p => p.name === 'Moon');
  const sunPos = report?.planetaryPositions.find(p => p.name === 'Sun');
  const moonChart = report ? buildMoonChart(report) : null;
  const transitChart = report ? buildTransitChart(report) : null;
  const kpBhavChart = report ? buildKpBhavChalitChart(report) : null;
  const ashtakvargaCharts = report ? buildAshtakvargaCharts(report) : null;
  const activeMd = report?.mahadashas.find(m => m.isCurrent) ?? null;
  const activeAd = activeMd?.antardashas.find(a => a.isCurrent) ?? null;
  const activePd = activeAd?.pratyantars.find(p => p.isCurrent) ?? null;
  const activeSookshma = activePd ? (getSookshmas(activePd).find(s => s.isCurrent) ?? null) : null;
  const activeYogini = report?.yoginiDashas.find(y => y.isCurrent) ?? null;
  const activeYoginiAd = activeYogini?.antardashas.find(ya => ya.isCurrent) ?? null;

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#6B2B12] pb-16">
      {/* 1. Hero Header Banner */}
      <header className="bg-gradient-to-b from-[#FFFDF7] via-[#FFF6DF] to-[#FCEEC5] border-b border-[#E9C77C] py-10 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#FFC43D_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="max-w-4xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFDF7] border border-[#FFC43D] shadow-xs mb-4">
            <Sparkles className="w-4 h-4 text-[#D98A12]" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#85420E]">
              VSOP87 Astronomical Vedic &amp; KP Ephemeris Engine
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#6B2B12] tracking-tight mb-4">
            Free Janam Kundli Online – अपनी वैदिक जन्मपत्री बनाएं
          </h1>

          <p className="text-sm sm:text-base text-[#6B5748] max-w-2xl mx-auto leading-relaxed">
            Generate your personalized Vedic birth chart using real geocentric planetary calculations, historical IANA timezones, Lahiri &amp; KP Ayanamshas, D1–D60 divisional charts, Ashtakvarga, Shadbala, and Vimshottari &amp; Yogini Dashas.
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* MAIN CONTENT AREA */}
        <div className="lg:col-span-8 space-y-8">
          {/* GENERATOR FORM OR REPORT PREVIEW */}
          {!report ? (
            <section className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-lg" aria-label="Birth Details Form">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#F5DFB5]">
                <div className="w-10 h-10 rounded-full bg-[#FFF6DF] border border-[#FFC43D] flex items-center justify-center text-[#D98A12]">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#6B2B12]">Enter Your Birth Details</h2>
                  <p className="text-xs text-[#6B5748]">
                    Server-computed Lahiri Vedic &amp; KP Placidus Janam Kundli with Downloadable PDF
                  </p>
                </div>
              </div>

              {formError && (
                <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleGenerate} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Full Name */}
                  <div>
                    <label htmlFor="kundli-fullname" className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        id="kundli-fullname"
                        type="text"
                        required
                        placeholder="e.g. Aarav Sharma"
                        value={formData.fullName}
                        onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium placeholder-[#6B5748]/50 text-sm"
                      />
                    </div>
                  </div>

                  {/* Gender */}
                  <div>
                    <label htmlFor="kundli-gender" className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Gender
                    </label>
                    <select
                      id="kundli-gender"
                      value={formData.gender || 'male'}
                      onChange={e => setFormData({ ...formData, gender: e.target.value as 'male' | 'female' | 'other' })}
                      className="w-full px-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label htmlFor="kundli-dob" className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        id="kundli-dob"
                        type="date"
                        required
                        min="1800-01-01"
                        max="2200-12-31"
                        value={formData.dob}
                        onChange={e => setFormData({ ...formData, dob: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm"
                      />
                    </div>
                  </div>

                  {/* Time of Birth */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label htmlFor="kundli-tob" className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12]">
                        Time of Birth
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-[#85420E] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.timeUnknown}
                          onChange={e => setFormData({ ...formData, timeUnknown: e.target.checked })}
                          className="rounded text-[#FFC43D] focus:ring-[#FFC43D]"
                        />
                        <span>I don&apos;t know exact time</span>
                      </label>
                    </div>
                    <div className="relative">
                      <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        id="kundli-tob"
                        type="time"
                        disabled={formData.timeUnknown}
                        value={formData.tob}
                        onChange={e => setFormData({ ...formData, tob: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm disabled:opacity-50"
                      />
                    </div>
                    {formData.timeUnknown && (
                      <p className="text-[11px] text-[#85420E] mt-1.5">
                        Ascendant, houses, KP cusps, and time-sensitive calculations will be marked unavailable rather than fabricated.
                      </p>
                    )}
                  </div>

                  {/* Place of Birth City Geocoding Search */}
                  <div className="sm:col-span-2 relative" ref={cityBoxRef}>
                    <label htmlFor="kundli-city" className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Place of Birth (City Search with Historical Timezone)
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        id="kundli-city"
                        type="text"
                        required
                        placeholder="Search any city worldwide (e.g. Varanasi, Mumbai, New York, London)"
                        value={citySearch}
                        onChange={e => {
                          setCitySearch(e.target.value);
                          setShowCityDropdown(true);
                        }}
                        onFocus={() => setShowCityDropdown(true)}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm"
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#6B5748]">
                      <span>Selected: <strong className="text-[#6B2B12]">{formData.place}{formData.country ? `, ${formData.country}` : ''}</strong></span>
                      <span>Lat/Lng: <strong className="font-mono text-[#6B2B12]">{formData.lat.toFixed(4)}°, {formData.lng.toFixed(4)}°</strong></span>
                      <span>IANA Timezone: <strong className="font-mono text-[#6B2B12]">{formData.timezoneId || 'Auto'}</strong></span>
                    </div>

                    {showCityDropdown && (
                      <ul className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-[#FFFDF7] border border-[#E9C77C] rounded-2xl shadow-lg">
                        {isSearchingCity && (
                          <li className="px-4 py-2.5 text-xs text-[#6B5748]">Searching cities &amp; resolving timezones...</li>
                        )}
                        {!isSearchingCity && cityOptions.length === 0 && (
                          <li className="px-4 py-2.5 text-xs text-[#6B5748]">No matching cities found. Try a broader city name.</li>
                        )}
                        {cityOptions.map((c, idx) => (
                          <li
                            key={`${c.name}-${c.lat}-${idx}`}
                            onClick={() => handleCitySelect(c)}
                            className="px-4 py-2.5 hover:bg-[#FFF6DF] cursor-pointer text-sm font-medium flex justify-between items-center border-b border-[#F5DFB5]/40 last:border-0"
                          >
                            <div>
                              <span className="text-[#6B2B12] font-semibold">{c.name}</span>
                              {c.state && <span className="text-[#6B5748]">, {c.state}</span>}
                              <span className="text-xs text-[#6B5748] block">{c.country}</span>
                            </div>
                            <div className="text-right text-[10px] font-mono text-[#85420E]">
                              <div>{c.timezoneId}</div>
                              <div>{c.lat.toFixed(2)}°, {c.lng.toFixed(2)}°</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Language */}
                  <div>
                    <label htmlFor="kundli-language" className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Report Language
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <select
                        id="kundli-language"
                        value={formData.language}
                        onChange={e => setFormData({ ...formData, language: e.target.value as 'en' | 'hi' })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm"
                      >
                        <option value="en">English (with Hindi Terms)</option>
                        <option value="hi">Hindi Labels Priority (हिंदी)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={isCalculating}
                    className="w-full sm:w-auto px-8 py-4 rounded-full text-white font-bold text-base tracking-wide shadow-lg hover:shadow-xl active:scale-[0.99] transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-70"
                    style={{
                      background: 'linear-gradient(90deg, #D98A12 0%, #FFC43D 50%, #EAA51A 100%)',
                      textShadow: '0 1px 2px rgba(107, 43, 18, 0.3)',
                    }}
                  >
                    {isCalculating ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Computing Astronomical Ephemeris...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <span>Generate Kundli</span>
                        <ChevronRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            /* REPORT PREVIEW WITH 6 EXACT TABS */
            <div className="space-y-6">
              {/* Unknown Time Honesty Banner */}
              {report.unknownTimeLimitations.isTimeUnknown && (
                <div className="bg-amber-50 border-2 border-amber-400 rounded-3xl p-5 text-amber-950 shadow-xs">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="space-y-2 text-xs sm:text-sm">
                      <h3 className="font-bold text-amber-900">Unknown Birth Time Mode — Limitations Applied</h3>
                      <p>{report.unknownTimeLimitations.explanation}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {report.unknownTimeLimitations.unavailableFeatures.map((feat, i) => (
                          <span key={i} className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[11px] font-medium">
                            Withheld: {feat}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Report Header Card */}
              <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-xs font-bold text-[#85420E]">
                      {isHi ? 'वैदिक एवं केपी जन्मपत्री रिपोर्ट' : 'Vedic & KP Canonical Report'}
                    </span>
                    <span className="text-xs text-[#6B5748] font-mono">
                      {report.timeInfo.ianaTimezone} ({report.timeInfo.utcOffsetFormatted}{report.timeInfo.isDst ? ' DST' : ''})
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#6B2B12]">
                    {isHi ? `${report.details.fullName} की जन्म कुंडली` : `${report.details.fullName}'s Birth Chart`}
                  </h2>
                  <p className="text-xs text-[#6B5748] mt-0.5">
                    {report.details.dob} | {report.details.timeUnknown ? 'Time Unknown' : report.details.tob} | {report.details.place}
                    {report.details.country ? `, ${report.details.country}` : ''} ({report.details.lat.toFixed(2)}°N, {report.details.lng.toFixed(2)}°E)
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap print:hidden">
                  <button
                    onClick={handleDownloadPdf}
                    disabled={isDownloadingPdf}
                    className="px-4 py-2 rounded-xl bg-[#6B2B12] text-white text-xs font-bold flex items-center gap-2 hover:bg-[#85420E] transition shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isDownloadingPdf ? 'Exporting PDF...' : (isHi ? 'पीडीएफ एक्सपोर्ट (Export PDF)' : 'Export PDF')}</span>
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-4 py-2 rounded-xl bg-neutral-200 text-neutral-800 text-xs font-bold flex items-center gap-2 hover:bg-neutral-300 transition shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{isHi ? 'नई कुंडली' : 'New Kundli'}</span>
                  </button>
                </div>
              </div>

              {/* 6 Exact Tabs Navigation */}
              <nav aria-label="Kundli Report Sections" className="bg-[#FFFDF7] rounded-2xl p-2 border border-[#E9C77C] flex overflow-x-auto gap-2 no-scrollbar shadow-xs print:hidden">
                {[
                  { id: 'basic', label: isHi ? '1. बेसिक कुंडली (Basic)' : '1. Basic Kundli' },
                  { id: 'kp', label: isHi ? '2. केपी (KP)' : '2. KP' },
                  { id: 'ashtakvarga', label: isHi ? '3. अष्टकवर्ग (Ashtakvarga)' : '3. Ashtakvarga' },
                  { id: 'charts', label: isHi ? '4. वर्ग कुंडली (Charts)' : '4. Charts' },
                  { id: 'dasha', label: isHi ? '5. दशा (Dasha)' : '5. Dasha' },
                  { id: 'report', label: isHi ? '6. रिपोर्ट (Free Report)' : '6. Free Report' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-[#FFC43D] text-[#6B2B12] shadow-sm'
                        : 'text-[#6B5748] hover:bg-[#FFF6DF] hover:text-[#6B2B12]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>

              {/* TAB 1: BASIC KUNDLI */}
              {activeTab === 'basic' && (
                <div className="space-y-6">
                  {/* Astronomical Settings & Precision Strip */}
                  <div className="bg-[#FFFDF7] rounded-2xl p-4 border border-[#E9C77C] text-xs text-[#6B5748] grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-[#85420E]">Lahiri Ayanamsha</span>
                      <span className="font-mono font-bold text-[#6B2B12]">{report.metadata.lahiriAyanamshaDeg.toFixed(4)}°</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-[#85420E]">Julian Day (UT)</span>
                      <span className="font-mono font-bold text-[#6B2B12]">{report.metadata.julianDay.toFixed(4)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-[#85420E]">Vedic House System</span>
                      <span className="font-bold text-[#6B2B12]">{report.metadata.vedicHouseSystem}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-[#85420E]">Node Convention</span>
                      <span className="font-bold text-[#6B2B12]">Mean Node</span>
                    </div>
                  </div>

                  {/* Birth, Panchang & Avakhada Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4 flex items-center gap-2">
                        <Award className="w-5 h-5 text-[#D98A12]" />
                        <span>{isHi ? 'पंचांग विवरण (Panchang)' : 'Panchang Details'}</span>
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'तिथि (Tithi)' : 'Tithi'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">{report.panchang.tithi}</span>
                        </div>
                        <div className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'योग (Nitya Yoga)' : 'Yoga (Nitya Yoga)'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">{report.panchang.yoga}</span>
                        </div>
                        <div className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'करण (Karana)' : 'Karana'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">{report.panchang.karana}</span>
                        </div>
                        <div className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'नक्षत्र एवं चरण' : 'Nakshatra & Pada'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {report.panchang.nakshatra} (Pada {report.panchang.pada})
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'नक्षत्र स्वामी' : 'Nakshatra Lord'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">{report.panchang.nakshatraLord}</span>
                        </div>
                        <div className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'वैदिक वार (Vaara)' : 'Vedic Vaara (Day & Lord)'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {report.panchang.vaara} ({report.panchang.vaaraLord})
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'सूर्योदय (Sunrise)' : 'Sunrise'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">{report.panchang.sunrise}</span>
                        </div>
                        <div className="flex justify-between gap-2 py-1.5">
                          <span className="text-[#6B5748]">{isHi ? 'सूर्यास्त (Sunset)' : 'Sunset'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">{report.panchang.sunset}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4 flex items-center gap-2">
                        <Compass className="w-5 h-5 text-[#D98A12]" />
                        <span>{isHi ? 'अवखड़ा चक्र एवं लग्न (Avakhada)' : 'Avakhada Chakra & Core Identity'}</span>
                      </h3>
                      <div className="space-y-1.5 text-sm">
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'लग्न एवं स्वामी' : 'Lagna & Lagna Lord'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {report.ascendant.available
                              ? isHi
                                ? `${report.ascendant.hindiSign} (${report.ascendant.sign}) ${report.ascendant.degree} • ${report.ascendant.lord}`
                                : `${report.ascendant.sign} ${report.ascendant.degree} • Lord: ${report.ascendant.lord}`
                              : (isHi ? 'अनुपलब्ध (Unavailable)' : 'Unavailable (Time Unknown)')}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'चंद्र राशि एवं स्वामी' : 'Moon Sign & Sign Lord'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {isHi && moonPos
                              ? `${moonPos.hindiSign} (${report.moonSign}) • ${report.avakhada.rashiLord}`
                              : `${report.moonSign} • Lord: ${report.avakhada.rashiLord}`}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">{isHi ? 'सूर्य राशि' : 'Sun Sign (Sidereal)'}</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {isHi && sunPos ? `${sunPos.hindiSign} (${report.sunSign})` : report.sunSign}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Varna / Vashya</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {report.avakhada.varna} / {report.avakhada.vashya}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Yoni / Gana</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {report.avakhada.yoni} / {report.avakhada.gana}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Nadi / Tatva</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {report.avakhada.nadi} / {report.avakhada.tatva}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Paya / Yunja</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            {report.avakhada.paya} / {report.avakhada.yunja}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 py-1">
                          <span className="text-[#6B5748]">Charan / Name Alphabet</span>
                          <span className="font-bold text-[#6B2B12] text-right">
                            Pada {report.avakhada.charan} • &ldquo;{report.avakhada.nameAlphabet}&rdquo;
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Lagna (D1), Navamsa (D9) & Moon Chart inside Basic Kundli */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <div className="flex justify-between items-center flex-wrap gap-3 mb-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12]">
                          Lagna (D1), Navamsa (D9) &amp; Moon (Chandra) Charts
                        </h3>
                        <p className="text-xs text-[#6B5748]">
                          Rendered directly from your canonical sidereal planetary longitudes.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#FFF6DF] p-1 rounded-xl border border-[#E9C77C]">
                        <button
                          onClick={() => setChartStyle('north')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${chartStyle === 'north' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                        >
                          North Indian
                        </button>
                        <button
                          onClick={() => setChartStyle('south')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${chartStyle === 'south' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                        >
                          South Indian
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="text-center">
                        <h4 className="font-serif font-bold text-sm text-[#6B2B12] mb-2">D1 — Lagna / Rashi Chart</h4>
                        <KundliChartSvg chart={report.divisionalChartDetails.D1} style={chartStyle} compact />
                      </div>
                      <div className="text-center">
                        <h4 className="font-serif font-bold text-sm text-[#6B2B12] mb-2">D9 — Navamsa Chart</h4>
                        <KundliChartSvg chart={report.divisionalChartDetails.D9} style={chartStyle} compact />
                      </div>
                      {moonChart && (
                        <div className="text-center">
                          <h4 className="font-serif font-bold text-sm text-[#6B2B12] mb-2">Moon Chart (Chandra)</h4>
                          <KundliChartSvg chart={moonChart} style={chartStyle} compact />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Natal Planetary Positions Table */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">Natal Planetary Positions (Lahiri Sidereal)</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                            <th className="p-2.5 font-bold">Planet</th>
                            <th className="p-2.5 font-bold">Sign</th>
                            <th className="p-2.5 font-bold">Degree</th>
                            <th className="p-2.5 font-bold">Nakshatra</th>
                            <th className="p-2.5 font-bold">Lord</th>
                            <th className="p-2.5 font-bold text-center">House</th>
                            <th className="p-2.5 font-bold">Dignity</th>
                            <th className="p-2.5 font-bold">Motion</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748]">
                          {report.planetaryPositions.map((p, i) => (
                            <tr key={i} className="hover:bg-[#FFF6DF]/40">
                              <td className="p-2.5 font-bold text-[#6B2B12] whitespace-nowrap">
                                {isHi ? (
                                  <>
                                    {p.hindiName} <span className="text-[11px] font-normal">({p.name})</span>
                                  </>
                                ) : (
                                  <>
                                    {p.name} <span className="text-[11px] font-normal">({p.hindiName})</span>
                                  </>
                                )}
                              </td>
                              <td className="p-2.5 font-medium text-[#6B2B12]">
                                {isHi ? `${p.hindiSign} (${p.sign})` : p.sign}
                              </td>
                              <td className="p-2.5 font-mono">{p.degree}</td>
                              <td className="p-2.5 whitespace-nowrap">
                                {p.nakshatra} <span className="text-[11px]">(P{p.pada})</span>
                              </td>
                              <td className="p-2.5">{p.nakshatraLord}</td>
                              <td className="p-2.5 font-bold text-center">{p.house !== null ? p.house : '—'}</td>
                              <td className="p-2.5 font-medium">{p.dignity}</td>
                              <td className="p-2.5 whitespace-nowrap">
                                {p.isRetrograde ? (
                                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                    Retro (R)
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 font-medium text-xs">Direct</span>
                                )}
                                {p.isCombust && (
                                  <span className="ml-1 px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-bold">
                                    Combust
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Current Planetary Transits (Gochar) */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <div className="flex justify-between items-start flex-wrap gap-3 mb-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-1">
                          Planetary Transits (Gochar on {report.metadata.transitDateUsed})
                        </h3>
                        <p className="text-xs text-[#6B5748]">
                          Real-time sidereal transit longitudes plotted against your birth chart.
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                      {transitChart && (
                        <div className="md:col-span-5 text-center">
                          <h4 className="font-serif font-bold text-sm text-[#6B2B12] mb-2">
                            Transit Chart (Gochar)
                          </h4>
                          <KundliChartSvg chart={transitChart} style={chartStyle} compact />
                          <p className="text-[11px] text-[#6B5748] mt-1.5">{transitChart.subtitle}</p>
                        </div>
                      )}
                      <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        {report.transitPositions.map((tp, i) => (
                          <div key={i} className="p-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]/70">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-[#6B2B12]">
                                {isHi ? `${tp.hindiName} (${tp.name})` : tp.name}
                              </span>
                              {tp.isRetrograde && <span className="text-[10px] font-bold text-amber-800">(R)</span>}
                            </div>
                            <div className="text-[#6B2B12] font-medium mt-0.5">
                              {isHi ? `${tp.hindiSign} (${tp.sign})` : tp.sign} {tp.degree}
                            </div>
                            <div className="text-[11px] text-[#6B5748]">
                              {tp.nakshatra}{tp.house !== null ? ` • Natal H${tp.house}` : ''}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Shadbala & Bhavbala */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm space-y-6">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-1">Shadbala (Six-Fold Planetary Strength)</h3>
                      <p className="text-xs text-[#6B5748]">
                        Calculated in BPHS Virupas (Shashtiamshas) and Rupas (1 Rupa = 60 Virupas). Strength Ratio ≥ 1.00× meets classical minimum required strength.
                      </p>
                    </div>

                    {report.shadbala.length > 0 ? (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                                <th className="p-2 font-bold whitespace-nowrap">Planet</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Sthaana Bala</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Kaala Bala</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Dig Bala</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Cheshta Bala</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Naisargika</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Drik Bala</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Total Shadbala</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Rupas</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Required</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Ratio</th>
                                <th className="p-2 font-bold text-center whitespace-nowrap">Rank</th>
                                <th className="p-2 font-bold text-right whitespace-nowrap">Ishta Phala</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748] font-mono">
                              {report.shadbala.map((s, idx) => (
                                <tr key={idx} className="hover:bg-[#FFF6DF]/40">
                                  <td className="p-2 font-sans font-bold text-[#6B2B12]">{s.planet}</td>
                                  <td className="p-2 text-right">{s.sthaanaBala.toFixed(1)}</td>
                                  <td className="p-2 text-right">{s.kaalaBala.toFixed(1)}</td>
                                  <td className="p-2 text-right">{s.digBala.toFixed(1)}</td>
                                  <td className="p-2 text-right">{s.cheshtaBala.toFixed(1)}</td>
                                  <td className="p-2 text-right">{s.naisargikaBala.toFixed(1)}</td>
                                  <td className="p-2 text-right">{s.drikBala.toFixed(1)}</td>
                                  <td className="p-2 text-right font-bold text-[#6B2B12]">{s.totalShadbala.toFixed(1)}</td>
                                  <td className="p-2 text-right font-bold text-[#6B2B12]">{s.rupas.toFixed(2)}</td>
                                  <td className="p-2 text-right">{s.requiredRupas.toFixed(1)}</td>
                                  <td className={`p-2 text-right font-bold ${s.ratio >= 1 ? 'text-emerald-700' : 'text-amber-700'}`}>
                                    {s.ratio.toFixed(2)}×
                                  </td>
                                  <td className="p-2 text-center font-bold text-[#6B2B12]">#{s.ranking}</td>
                                  <td className="p-2 text-right">{s.ishtaPhala.toFixed(1)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div>
                          <h4 className="font-serif text-base font-bold text-[#6B2B12] mb-3">Bhavbala (12-House Strength)</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                                  <th className="p-2 font-bold">House</th>
                                  <th className="p-2 font-bold">Sign (Lord)</th>
                                  <th className="p-2 font-bold text-right">Bhavadhipati</th>
                                  <th className="p-2 font-bold text-right">Bhava Dig</th>
                                  <th className="p-2 font-bold text-right">Drishti</th>
                                  <th className="p-2 font-bold text-right">Total Virupas</th>
                                  <th className="p-2 font-bold text-right">Rupas</th>
                                  <th className="p-2 font-bold text-right">Ratio</th>
                                  <th className="p-2 font-bold text-center">Rank</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748] font-mono">
                                {report.bavbala.map((b, idx) => (
                                  <tr key={idx} className="hover:bg-[#FFF6DF]/40">
                                    <td className="p-2 font-sans font-bold text-[#6B2B12]">House {b.house}</td>
                                    <td className="p-2 font-sans">{b.sign} ({b.lord})</td>
                                    <td className="p-2 text-right">{b.bhavadhipatiBala.toFixed(1)}</td>
                                    <td className="p-2 text-right">{b.bhavaDigBala.toFixed(1)}</td>
                                    <td className="p-2 text-right">{b.bhavaDrishtiBala.toFixed(1)}</td>
                                    <td className="p-2 text-right font-bold text-[#6B2B12]">{b.totalVirupas.toFixed(1)}</td>
                                    <td className="p-2 text-right font-bold text-[#6B2B12]">{b.bhavaBalaRupas.toFixed(2)}</td>
                                    <td className="p-2 text-right">{b.ratio.toFixed(2)}x</td>
                                    <td className="p-2 text-center font-bold text-[#6B2B12]">#{b.ranking}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        {report.strengthUnavailableReason || 'Shadbala and Bhavbala require an exact birth time.'}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: KP ASTROLOGY */}
              {activeTab === 'kp' && (
                <div className="space-y-6">
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-1">KP Ruling Planets</h3>
                    <p className="text-xs text-[#6B5748] mb-4">
                      Separate KP Ayanamsha ({report.metadata.kpAyanamshaDeg.toFixed(4)}°) • {report.metadata.kpHouseSystem}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs sm:text-sm">
                      {[
                        ['Asc Sign Lord', report.kpRulingPlanets.ascSignLord],
                        ['Asc Star Lord', report.kpRulingPlanets.ascStarLord],
                        ['Asc Sub Lord', report.kpRulingPlanets.ascSubLord],
                        ['Day (Vaara) Lord', report.kpRulingPlanets.dayLord],
                        ['Moon Sign Lord', report.kpRulingPlanets.moonSignLord],
                        ['Moon Star Lord', report.kpRulingPlanets.moonStarLord],
                        ['Moon Sub Lord', report.kpRulingPlanets.moonSubLord],
                      ].map(([label, val], idx) => (
                        <div key={idx} className="p-3 bg-[#FFF6DF] rounded-xl border border-[#E9C77C]">
                          <span className="block text-[11px] text-[#6B5748] font-medium">{label}</span>
                          <span className="font-bold text-[#6B2B12] text-sm">{val}</span>
                        </div>
                      ))}
                    </div>
                    {report.kpUnavailableReason && (
                      <p className="mt-3 text-xs text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200">
                        {report.kpUnavailableReason}
                      </p>
                    )}
                  </div>

                  {/* KP Planets */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">KP Planetary Positions &amp; Sub-Lords</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                            <th className="p-2.5 font-bold">Planet</th>
                            <th className="p-2.5 font-bold text-center">Bhav</th>
                            <th className="p-2.5 font-bold">KP Sign</th>
                            <th className="p-2.5 font-bold">Degree</th>
                            <th className="p-2.5 font-bold">Sign Lord</th>
                            <th className="p-2.5 font-bold">Star (Lord)</th>
                            <th className="p-2.5 font-bold">Sub Lord</th>
                            <th className="p-2.5 font-bold">Sub-Sub</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748]">
                          {report.kpPlanets.map((kp, i) => (
                            <tr key={i} className="hover:bg-[#FFF6DF]/40">
                              <td className="p-2.5 font-bold text-[#6B2B12]">
                                {kp.planet}{kp.isRetrograde ? ' (R)' : ''}
                              </td>
                              <td className="p-2.5 font-bold text-center">{kp.cusp !== null ? kp.cusp : '—'}</td>
                              <td className="p-2.5">{kp.sign}</td>
                              <td className="p-2.5 font-mono text-xs">{kp.degree}</td>
                              <td className="p-2.5">{kp.signLord}</td>
                              <td className="p-2.5">{kp.star} ({kp.starLord})</td>
                              <td className="p-2.5 font-bold text-[#6B2B12]">{kp.subLord}</td>
                              <td className="p-2.5">{kp.subSubLord}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 12 KP Placidus House Cusps & Bhav Chalit */}
                  {report.kpCusps.length === 12 && (
                    <>
                      <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">12 KP Placidus House Cusps</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs sm:text-sm">
                            <thead>
                              <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                                <th className="p-2.5 font-bold">Cusp</th>
                                <th className="p-2.5 font-bold">Sign</th>
                                <th className="p-2.5 font-bold">Degree</th>
                                <th className="p-2.5 font-bold">Sign Lord</th>
                                <th className="p-2.5 font-bold">Star (Lord)</th>
                                <th className="p-2.5 font-bold">Sub Lord</th>
                                <th className="p-2.5 font-bold">Sub-Sub</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748]">
                              {report.kpCusps.map(c => (
                                <tr key={c.cuspNumber} className="hover:bg-[#FFF6DF]/40">
                                  <td className="p-2.5 font-bold text-[#6B2B12]">Cusp {c.cuspNumber}</td>
                                  <td className="p-2.5">{c.sign}</td>
                                  <td className="p-2.5 font-mono text-xs">{c.degree}</td>
                                  <td className="p-2.5">{c.signLord}</td>
                                  <td className="p-2.5">{c.star} ({c.starLord})</td>
                                  <td className="p-2.5 font-bold text-[#6B2B12]">{c.subLord}</td>
                                  <td className="p-2.5">{c.subSubLord}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Graphical KP Bhav Chalit Chart */}
                      {kpBhavChart && (
                        <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                          <div className="flex justify-between items-center flex-wrap gap-3 mb-4">
                            <div>
                              <h3 className="font-serif text-lg font-bold text-[#6B2B12]">KP Bhav Chalit Chart</h3>
                              <p className="text-xs text-[#6B5748]">{kpBhavChart.subtitle}</p>
                            </div>
                            <div className="flex items-center gap-1.5 bg-[#FFF6DF] p-1 rounded-xl border border-[#E9C77C]">
                              <button
                                onClick={() => setChartStyle('north')}
                                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${chartStyle === 'north' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                              >
                                North Indian
                              </button>
                              <button
                                onClick={() => setChartStyle('south')}
                                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${chartStyle === 'south' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                              >
                                South Indian
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            <div className="md:col-span-5 text-center">
                              <KundliChartSvg chart={kpBhavChart} style={chartStyle} />
                              <p className="text-[11px] text-[#6B5748] mt-2">
                                Placidus unequal cusps (North Indian shows exact cusp sign numbers; South Indian marks shifted Bhavs as [B#]).
                              </p>
                            </div>
                            <div className="md:col-span-7 space-y-1.5 text-xs">
                              {report.bhavChalit.map(row => (
                                <div key={row.house} className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                                  <span className="font-bold text-[#6B2B12]">
                                    Bhav {row.house} <span className="font-normal text-[#6B5748]">({row.cuspSign} {row.cuspDegree})</span>
                                  </span>
                                  <span className="font-medium text-[#6B2B12]">
                                    {row.planets.length > 0 ? row.planets.join(', ') : '—'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-3">KP House Significators (Levels A–D)</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                          {report.kpSignificators.map(sig => (
                            <div key={sig.house} className="flex justify-between gap-2 py-1.5 border-b border-[#F5DFB5]/60">
                              <span className="font-bold text-[#6B2B12] shrink-0">House {sig.house}</span>
                              <span className="text-right text-[#6B5748]">{sig.allSignificators.join(', ')}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 3: ASHTAKVARGA (GRAPHICAL SAV + 7 BAV CHARTS + MATRIX TABLE) */}
              {activeTab === 'ashtakvarga' && ashtakvargaCharts && (
                <div className="space-y-6">
                  {/* Sarvashtakavarga Graphical Chart + 12-House Grid */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <div className="flex justify-between items-center flex-wrap gap-3 mb-2">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12]">
                          {isHi ? 'सर्वाष्टकवर्ग (Sarvashtakavarga — SAV)' : 'Sarvashtakavarga (SAV) — 12-House Bindu Chart'}
                        </h3>
                        <p className="text-xs text-[#6B5748]">{report.ashtakvargaMeta.convention}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-xs font-bold text-[#6B2B12]">
                          Total SAV = {report.savTotal} Bindus
                        </span>
                        <div className="flex items-center gap-1 bg-[#FFF6DF] p-1 rounded-xl border border-[#E9C77C]">
                          <button
                            onClick={() => setChartStyle('north')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${chartStyle === 'north' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                          >
                            North Indian
                          </button>
                          <button
                            onClick={() => setChartStyle('south')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${chartStyle === 'south' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                          >
                            South Indian
                          </button>
                        </div>
                      </div>
                    </div>

                    {report.ashtakvargaMeta.note && (
                      <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 p-3 rounded-xl mb-4">
                        {report.ashtakvargaMeta.note}
                      </p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center mt-4">
                      <div className="md:col-span-5 text-center">
                        <AshtakvargaChartSvg dataset={ashtakvargaCharts.sav} style={chartStyle} />
                        <p className="text-[11px] text-[#6B5748] mt-2">
                          <span className="font-bold text-emerald-800">Green ≥ 28 Strong</span> •{' '}
                          <span className="font-bold text-[#6B2B12]">25–27 Average</span> •{' '}
                          <span className="font-bold text-amber-700">&lt; 25 Moderate</span>
                        </p>
                      </div>
                      <div className="md:col-span-7 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(idx => {
                          const bindus = report.savBindus[idx] ?? 0;
                          const labelPrefix = report.ashtakvargaMeta.includesLagna ? `House ${idx}` : `Sign ${idx}`;
                          return (
                            <div key={idx} className="p-3 rounded-2xl bg-[#FFF6DF] border border-[#E9C77C] text-center">
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6B5748]">{labelPrefix}</span>
                              <span className="font-serif text-xl font-bold text-[#6B2B12] mt-0.5 block">{bindus}</span>
                              <span className={`text-[10px] font-bold ${bindus >= 28 ? 'text-emerald-800' : bindus >= 25 ? 'text-[#85420E]' : 'text-amber-700'}`}>
                                {bindus >= 28 ? 'Strong' : bindus >= 25 ? 'Average' : 'Moderate'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Separate Graphical BAV Charts for All 7 Classical Planets */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <div className="mb-4">
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12]">
                        Bhinna Ashtakavarga (BAV) — Individual Planetary Charts
                      </h3>
                      <p className="text-xs text-[#6B5748]">
                        12-house bindu distribution for Sun, Moon, Mars, Mercury, Jupiter, Venus, and Saturn (Green ≥ 5 strong • 4 average • &lt; 4 moderate).
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {ashtakvargaCharts.bavList.map(bav => (
                        <div key={bav.id} className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] text-center">
                          <div className="flex justify-between items-center gap-2 mb-2">
                            <h4 className="font-serif text-sm font-bold text-[#6B2B12] text-left">
                              {isHi && bav.hindiTitle ? bav.hindiTitle : bav.title.replace(' — Bhinna Ashtakavarga (BAV)', ' BAV')}
                            </h4>
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[10px] font-bold text-[#6B2B12] shrink-0">
                              Σ {bav.total}
                            </span>
                          </div>
                          <AshtakvargaChartSvg dataset={bav} style={chartStyle} compact />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Readable SAV & BAV Matrix Table */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">
                      Ashtakvarga Summary Table (BAV &amp; SAV Bindus)
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                            <th className="p-2.5 font-bold">Planet</th>
                            {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                              <th key={h} className="p-2 text-center font-bold">
                                {report.ashtakvargaMeta.includesLagna ? `H${h}` : `S${h}`}
                              </th>
                            ))}
                            <th className="p-2.5 text-center font-bold">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748]">
                          {Object.entries(report.bavBindus).map(([planet, houses], i) => (
                            <tr key={i} className="hover:bg-[#FFF6DF]/40">
                              <td className="p-2.5 font-bold text-[#6B2B12]">{planet}</td>
                              {Array.from({ length: 12 }, (_, idx) => idx + 1).map(h => (
                                <td key={h} className="p-2 text-center font-mono font-medium text-[#6B2B12]">
                                  {houses[h] ?? 0}
                                </td>
                              ))}
                              <td className="p-2.5 text-center font-mono font-bold text-[#85420E]">
                                {report.bavTotals[planet] ?? 0}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-[#FFF6DF] font-bold text-[#6B2B12] border-t-2 border-[#E9C77C]">
                            <td className="p-2.5">SAV Sum</td>
                            {Array.from({ length: 12 }, (_, idx) => idx + 1).map(h => (
                              <td key={h} className="p-2 text-center font-mono">{report.savBindus[h] ?? 0}</td>
                            ))}
                            <td className="p-2.5 text-center font-mono">{report.savTotal}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: CHARTS (SPECIAL CHARTS + ALL 16 SHODASHVARGA D1 TO D60) */}
              {activeTab === 'charts' && (
                <div className="space-y-6">
                  {/* Chart Style Header & Special Charts (Moon, Transit, KP Bhav Chalit) */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm space-y-5">
                    <div className="flex justify-between items-center flex-wrap gap-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12]">
                          Complete Graphical Kundli Charts
                        </h3>
                        <p className="text-xs text-[#6B5748]">
                          Moon Chart, Transit (Gochar), KP Bhav Chalit, and all 16 Parashari Shodashvarga Divisional Charts (D1–D60).
                        </p>
                      </div>
                      <div className="flex items-center gap-2 bg-[#FFF6DF] p-1 rounded-xl border border-[#E9C77C]">
                        <button
                          onClick={() => setChartStyle('north')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartStyle === 'north' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                        >
                          North Indian
                        </button>
                        <button
                          onClick={() => setChartStyle('south')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartStyle === 'south' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                        >
                          South Indian
                        </button>
                      </div>
                    </div>

                    {/* Special Reference Charts: Moon, Transit, KP Bhav Chalit */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-[#F5DFB5]">
                      {moonChart && (
                        <div className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] text-center">
                          <h4 className="font-serif text-sm font-bold text-[#6B2B12]">{moonChart.name}</h4>
                          <p className="text-[11px] text-[#6B5748] mb-2">{moonChart.subtitle}</p>
                          <KundliChartSvg chart={moonChart} style={chartStyle} compact />
                        </div>
                      )}
                      {transitChart && (
                        <div className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] text-center">
                          <h4 className="font-serif text-sm font-bold text-[#6B2B12]">{transitChart.name}</h4>
                          <p className="text-[11px] text-[#6B5748] mb-2">{transitChart.subtitle}</p>
                          <KundliChartSvg chart={transitChart} style={chartStyle} compact />
                        </div>
                      )}
                      <div className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] text-center flex flex-col justify-between">
                        <div>
                          <h4 className="font-serif text-sm font-bold text-[#6B2B12]">KP Bhav Chalit Chart</h4>
                          <p className="text-[11px] text-[#6B5748] mb-2">
                            {kpBhavChart ? kpBhavChart.subtitle : 'Requires exact birth time for Placidus cusps'}
                          </p>
                        </div>
                        {kpBhavChart ? (
                          <KundliChartSvg chart={kpBhavChart} style={chartStyle} compact />
                        ) : (
                          <div className="my-auto p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                            {report.kpUnavailableReason || 'KP Bhav Chalit unavailable without exact birth time.'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Filter chips for all 16 Shodashvarga Divisional Charts */}
                    <div className="pt-2 border-t border-[#F5DFB5]">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#85420E] mb-2">
                        16 Shodashvarga Divisional Charts (D1 – D60)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => setSelectedDivCode('ALL')}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer border ${
                            selectedDivCode === 'ALL'
                              ? 'bg-[#6B2B12] text-white border-[#6B2B12]'
                              : 'bg-[#FFF6DF] text-[#6B2B12] border-[#E9C77C]'
                          }`}
                        >
                          All 16 Charts
                        </button>
                        {SHODASHVARGA_DEFS.map(def => (
                          <button
                            key={def.code}
                            onClick={() => setSelectedDivCode(def.code)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer border ${
                              selectedDivCode === def.code
                                ? 'bg-[#FFC43D] text-[#6B2B12] border-[#D98A12]'
                                : 'bg-[#FFFCF5] text-[#6B5748] border-[#E9C77C]'
                            }`}
                          >
                            {def.code}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {displayedDivCharts.map(def => {
                      const entry = report.divisionalChartDetails[def.code];
                      if (!entry) return null;
                      return (
                        <div key={def.code} className="bg-[#FFFDF7] rounded-3xl p-5 border border-[#E9C77C] shadow-sm text-center">
                          <h4 className="font-serif text-base font-bold text-[#6B2B12]">
                            {def.code} — {def.name}
                          </h4>
                          <p className="text-[11px] text-[#6B5748] mb-3">{def.purpose}</p>
                          <KundliChartSvg chart={entry} style={chartStyle} compact />
                          {entry.ascendantSign ? (
                            <p className="text-[11px] text-[#85420E] font-medium mt-2">
                              Divisional Ascendant: <strong>{entry.ascendantSign}</strong>
                            </p>
                          ) : (
                            <p className="text-[11px] text-amber-800 mt-2">
                              Divisional Ascendant unavailable (birth time unknown)
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 5: DASHA (VIMSHOTTARI 4-LEVEL & YOGINI) */}
              {activeTab === 'dasha' && (
                <div className="space-y-6">
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <div className="flex justify-between items-center flex-wrap gap-3 mb-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12]">Planetary Dasha Timelines</h3>
                        <p className="text-xs text-[#6B5748]">{report.dasha.dashaBalanceAtBirth}</p>
                      </div>
                      <div className="flex items-center gap-1.5 bg-[#FFF6DF] p-1 rounded-xl border border-[#E9C77C]">
                        <button
                          onClick={() => setDashaSystem('vimshottari')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            dashaSystem === 'vimshottari' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'
                          }`}
                        >
                          Vimshottari (120 Yrs)
                        </button>
                        <button
                          onClick={() => setDashaSystem('yogini')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            dashaSystem === 'yogini' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'
                          }`}
                        >
                          Yogini (8 Cycles)
                        </button>
                      </div>
                    </div>

                    {/* Active Period Hierarchy Summary Strip */}
                    <div className="mb-5 p-4 rounded-2xl bg-[#FFF6DF] border border-[#FFC43D] space-y-2.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#85420E]">
                        Currently Active Dasha Hierarchy (as of {report.metadata.transitDateUsed})
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#E9C77C]">
                          <span className="block text-[10px] uppercase font-bold text-[#85420E]">Mahadasha</span>
                          <span className="font-bold text-[#6B2B12]">{activeMd ? activeMd.planet : report.currentMahadasha}</span>
                          {activeMd && <span className="block text-[10px] font-mono text-[#6B5748] mt-0.5">{activeMd.startDate} – {activeMd.endDate}</span>}
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#E9C77C]">
                          <span className="block text-[10px] uppercase font-bold text-[#85420E]">Antardasha</span>
                          <span className="font-bold text-[#6B2B12]">{activeAd ? activeAd.planet : report.currentAntardasha}</span>
                          {activeAd && <span className="block text-[10px] font-mono text-[#6B5748] mt-0.5">{activeAd.startDate} – {activeAd.endDate}</span>}
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#E9C77C]">
                          <span className="block text-[10px] uppercase font-bold text-[#85420E]">Pratyantar Dasha</span>
                          <span className="font-bold text-[#6B2B12]">{activePd ? activePd.planet : '—'}</span>
                          {activePd && <span className="block text-[10px] font-mono text-[#6B5748] mt-0.5">{activePd.startDate} – {activePd.endDate}</span>}
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#E9C77C]">
                          <span className="block text-[10px] uppercase font-bold text-[#85420E]">Sookshma Dasha</span>
                          <span className="font-bold text-[#6B2B12]">{activeSookshma ? activeSookshma.planet : '—'}</span>
                          {activeSookshma && <span className="block text-[10px] font-mono text-[#6B5748] mt-0.5">{activeSookshma.startDate} – {activeSookshma.endDate}</span>}
                        </div>
                      </div>
                      {activeYogini && (
                        <div className="pt-2 border-t border-[#E9C77C]/60 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B2B12]">
                          <span>
                            <strong>Active Yogini Dasha:</strong> {activeYogini.yogini} ({activeYogini.rulingPlanet})
                            {activeYoginiAd ? ` → ${activeYoginiAd.yogini} (${activeYoginiAd.rulingPlanet}) Antardasha` : ''}
                          </span>
                          <span className="font-mono text-[11px] text-[#6B5748]">
                            {activeYoginiAd ? `${activeYoginiAd.startDate} – ${activeYoginiAd.endDate}` : `${activeYogini.startDate} – ${activeYogini.endDate}`}
                          </span>
                        </div>
                      )}
                    </div>

                    {report.dasha.approximateDueToUnknownTime && (
                      <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        <strong>Time-Sensitive Caution:</strong> {report.dasha.note}
                      </div>
                    )}

                    {dashaSystem === 'vimshottari' ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs text-[#85420E] mb-2">
                          <Info className="w-4 h-4 shrink-0" />
                          <span>Click any Mahadasha → Antardasha → Pratyantar to inspect all 4 calculated levels (including Sookshma periods).</span>
                        </div>

                        {report.mahadashas.map((md, i) => {
                          const isMdOpen = expandedMd === md.planet;
                          return (
                            <div
                              key={md.planet}
                              className={`rounded-2xl border transition-all overflow-hidden ${
                                md.isCurrent
                                  ? 'bg-[#FFF6DF] border-[#FFC43D] ring-1 ring-[#FFC43D]/40'
                                  : 'bg-[#FFFCF5] border-[#E9C77C]/60'
                              }`}
                            >
                              <button
                                onClick={() => setExpandedMd(isMdOpen ? null : md.planet)}
                                className="w-full p-4 flex justify-between items-center text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${md.isCurrent ? 'bg-[#FFC43D] text-[#6B2B12]' : 'bg-[#E9C77C]/30 text-[#6B2B12]'}`}>
                                    {i + 1}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-sm text-[#6B2B12]">
                                      {isHi
                                        ? `${md.hindiPlanet} (${md.planet}) महादशा (${md.durationYears} वर्ष)`
                                        : `${md.planet} Mahadasha (${md.durationYears} yrs)`}
                                    </h4>
                                    <span className="text-xs text-[#6B5748]">
                                      {md.startDate} to {md.endDate}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {md.isCurrent && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFC43D] text-[#6B2B12] text-[10px] font-bold uppercase">
                                      Active
                                    </span>
                                  )}
                                  <ChevronDown className={`w-4 h-4 text-[#85420E] transition-transform ${isMdOpen ? 'rotate-180' : ''}`} />
                                </div>
                              </button>

                              {isMdOpen && (
                                <div className="px-4 pb-4 space-y-2 border-t border-[#E9C77C]/40 pt-3">
                                  {md.antardashas.map(ad => {
                                    const adKey = `${md.planet}-${ad.planet}`;
                                    const isAdOpen = expandedAd === adKey;
                                    return (
                                      <div key={adKey} className="rounded-xl bg-[#FFFDF7] border border-[#E9C77C]/60 overflow-hidden">
                                        <button
                                          onClick={() => setExpandedAd(isAdOpen ? null : adKey)}
                                          className="w-full px-3.5 py-2.5 flex justify-between items-center text-xs cursor-pointer hover:bg-[#FFF6DF]/50"
                                        >
                                          <span className="font-bold text-[#6B2B12]">
                                            {md.planet} / {ad.planet} Antardasha
                                            {ad.isCurrent && (
                                              <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">Now</span>
                                            )}
                                          </span>
                                          <span className="text-[#6B5748] font-mono">
                                            {ad.startDate} – {ad.endDate}
                                          </span>
                                        </button>

                                        {isAdOpen && (
                                          <div className="px-3.5 pb-3 pt-2 border-t border-[#F5DFB5] space-y-1.5">
                                            <p className="text-[10px] uppercase font-bold text-[#85420E]">
                                              Pratyantar Dashas (Click for Sookshma)
                                            </p>
                                            {ad.pratyantars.map(pd => {
                                              const pdKey = `${adKey}-${pd.planet}`;
                                              const isPdOpen = expandedPd === pdKey;
                                              return (
                                                <div key={pdKey} className="rounded-lg bg-[#FFFCF5] border border-[#F5DFB5]">
                                                  <button
                                                    onClick={() => setExpandedPd(isPdOpen ? null : pdKey)}
                                                    className="w-full px-3 py-1.5 flex justify-between items-center text-[11px] cursor-pointer"
                                                  >
                                                    <span className="font-semibold text-[#6B2B12]">
                                                      {md.planet}/{ad.planet}/{pd.planet}
                                                      {pd.isCurrent && <span className="ml-1.5 text-emerald-700 font-bold">(Active)</span>}
                                                    </span>
                                                    <span className="font-mono text-[#6B5748]">
                                                      {pd.startDate} – {pd.endDate}
                                                    </span>
                                                  </button>
                                                  {isPdOpen && (
                                                    <div className="px-3 pb-2 pt-1 border-t border-[#F5DFB5]/80 bg-white/70">
                                                      <div className="text-[10px] font-bold text-[#85420E] mb-1">Sookshma Periods</div>
                                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px]">
                                                        {getSookshmas(pd).map((sk, sIdx) => (
                                                          <div
                                                            key={sIdx}
                                                            className={`flex justify-between px-2 py-1 rounded ${
                                                              sk.isCurrent ? 'bg-[#FFF6DF] font-bold text-[#6B2B12]' : 'text-[#6B5748]'
                                                            }`}
                                                          >
                                                            <span>{sk.planet}</span>
                                                            <span className="font-mono">{sk.startDate} – {sk.endDate}</span>
                                                          </div>
                                                        ))}
                                                      </div>
                                                    </div>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* YOGINI DASHA */
                      <div className="space-y-3">
                        <p className="text-xs text-[#6B5748]">
                          Classical 8-Yogini cycle (Mangala → Sankata, 36 years per cycle, calculated from birth Nakshatra balance). Includes Mahadasha and Antardasha periods; Yogini Pratyantar and Sookshma sub-levels are not computed by the current engine.
                        </p>
                        {report.yoginiDashas.map((y, idx) => {
                          const isOpen = expandedYogini === idx;
                          return (
                            <div
                              key={idx}
                              className={`rounded-2xl border overflow-hidden ${
                                y.isCurrent
                                  ? 'bg-[#FFF6DF] border-[#FFC43D] ring-1 ring-[#FFC43D]/40'
                                  : 'bg-[#FFFCF5] border-[#E9C77C]/60'
                              }`}
                            >
                              <button
                                onClick={() => setExpandedYogini(isOpen ? null : idx)}
                                className="w-full p-4 flex justify-between items-center text-left cursor-pointer"
                              >
                                <div>
                                  <h4 className="font-bold text-sm text-[#6B2B12]">
                                    {isHi
                                      ? `${y.hindiName} (${y.yogini}) — ${y.rulingPlanet} (${y.durationYears} वर्ष)`
                                      : `${y.yogini} (${y.hindiName}) — ${y.rulingPlanet} (${y.durationYears} yrs)`}
                                  </h4>
                                  <span className="text-xs text-[#6B5748]">
                                    {y.startDate} to {y.endDate}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {y.isCurrent && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFC43D] text-[#6B2B12] text-[10px] font-bold uppercase">
                                      Active
                                    </span>
                                  )}
                                  <ChevronDown className={`w-4 h-4 text-[#85420E] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                </div>
                              </button>
                              {isOpen && (
                                <div className="px-4 pb-3 pt-2 border-t border-[#E9C77C]/40 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                                  {y.antardashas.map((yad, aIdx) => (
                                    <div
                                      key={aIdx}
                                      className={`flex justify-between px-3 py-1.5 rounded-lg ${
                                        yad.isCurrent ? 'bg-[#FFF6DF] font-bold text-[#6B2B12]' : 'bg-[#FFFDF7] text-[#6B5748]'
                                      }`}
                                    >
                                      <span>{yad.yogini} ({yad.rulingPlanet})</span>
                                      <span className="font-mono text-[11px]">{yad.startDate} – {yad.endDate}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: FREE REPORT (ORGANIZED INTO ALL 13 READABLE SECTIONS) */}
              {activeTab === 'report' && (
                <div className="space-y-6">
                  {/* Traditional Belief vs Astronomical Calculation Distinction */}
                  <div className="p-4 rounded-2xl bg-[#FFFDF7] border border-[#E9C77C] text-xs text-[#6B5748] flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#D98A12] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#6B2B12] uppercase tracking-wider text-[10px] block mb-0.5">
                        Astronomical Data vs. Traditional Vedic Interpretation
                      </span>
                      <p>{report.freeReport.disclaimer}</p>
                    </div>
                  </div>

                  {/* SECTIONS 1–9: LIFE DOMAIN & ACTIVE DASHA INTERPRETATIONS */}
                  <section className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-sm space-y-6">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <h3 className="font-serif text-xl font-bold text-[#6B2B12] flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#D98A12]" />
                        <span>A. General Chart Analysis &amp; Life Interpretations</span>
                      </h3>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#FFF6DF] border border-[#E9C77C] text-[#85420E]">
                        Traditional Vedic Reading
                      </span>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#FFF6DF]/70 border border-[#E9C77C]">
                      <h4 className="font-bold text-sm text-[#6B2B12] mb-1.5">1. Ascendant Overview</h4>
                      <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed">
                        {report.freeReport.general.ascendantPredictions}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        ['2. Personality and Temperament', report.freeReport.general.personality],
                        ['3. Career and Vocation', report.freeReport.general.career],
                        ['4. Finance and Resources', report.freeReport.general.finance],
                        ['5. Marriage and Relationships', report.freeReport.general.marriageAndRelationships],
                        ['6. Education and Learning', report.freeReport.general.education],
                        ['7. Family and Domestic Life', report.freeReport.general.family],
                        ['8. General Well-being', report.freeReport.general.generalWellBeing],
                        ['9. Active Dasha Interpretation', report.freeReport.general.dashaPredictions],
                      ].map(([title, content], idx) => (
                        <div key={idx} className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                          <h4 className="font-bold text-sm text-[#6B2B12] mb-1.5">{title}</h4>
                          <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed">{content}</p>
                        </div>
                      ))}
                    </div>

                    {/* 10. Planetary Predictions */}
                    <div>
                      <h4 className="font-serif text-base font-bold text-[#6B2B12] mb-3">10. Planetary Predictions</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {report.freeReport.general.planetaryPredictions.map((pp, idx) => (
                          <div key={idx} className="p-3.5 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]/70 text-xs">
                            <div className="font-bold text-[#6B2B12]">{pp.planet}</div>
                            <div className="text-[11px] font-mono text-[#85420E] mb-1">{pp.placement}</div>
                            <p className="text-[#6B5748] leading-relaxed">{pp.interpretation}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 11. Yoga Analysis */}
                    <div>
                      <h4 className="font-serif text-base font-bold text-[#6B2B12] mb-2">11. Yoga Analysis</h4>
                      <p className="text-xs text-[#6B5748] mb-3">{report.freeReport.general.yogaCombinations}</p>
                      <div className="space-y-2.5">
                        {report.yogas.map((y, idx) => (
                          <div key={idx} className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]/80 text-xs">
                            <div className="flex justify-between items-center gap-2 mb-1">
                              <span className="font-bold text-sm text-[#6B2B12]">
                                {isHi ? `${y.hindiName} (${y.name})` : `${y.name} (${y.hindiName})`}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                  y.status === 'Present'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : y.status === 'Conditional'
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-neutral-200 text-neutral-700'
                                }`}
                              >
                                {y.status}
                              </span>
                            </div>
                            <p className="text-[#6B5748] mb-1">{y.description}</p>
                            <p className="text-[11px] text-[#85420E]">
                              <strong>Astronomical Rule:</strong> {y.detectionRule} | <strong>Checked:</strong> {y.relevantSignsOrHouses.join('; ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* 12. RUDRAKSHA AND GEMSTONE ANALYSIS */}
                  <section className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-sm space-y-6">
                    <h3 className="font-serif text-xl font-bold text-[#6B2B12]">12. Rudraksha and Gemstone Analysis</h3>

                    {/* Rudraksha Recommendation */}
                    <div className="p-5 rounded-2xl bg-[#FFF6DF]/70 border border-[#E9C77C] space-y-2 text-xs sm:text-sm">
                      <div className="flex justify-between items-center flex-wrap gap-2">
                        <h4 className="font-serif text-base font-bold text-[#6B2B12]">
                          Rudraksha Recommendation: {report.freeReport.remedies.rudraksha.mukhi}
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FFFDF7] border border-[#FFC43D] text-xs font-bold text-[#85420E]">
                          Ruling Planet: {report.freeReport.remedies.rudraksha.rulingPlanet}
                        </span>
                      </div>
                      <p className="text-[#6B5748]"><strong>Traditional Basis:</strong> {report.freeReport.remedies.rudraksha.traditionalBasis}</p>
                      <p className="text-[#6B5748]"><strong>How to Wear:</strong> {report.freeReport.remedies.rudraksha.howToWear}</p>
                      <p className="text-[#6B5748]"><strong>Mantra:</strong> <span className="font-medium text-[#6B2B12]">{report.freeReport.remedies.rudraksha.mantra}</span></p>
                      <p className="text-[#6B5748]"><strong>Precautions:</strong> {report.freeReport.remedies.rudraksha.precautions}</p>
                    </div>

                    {/* Life Stone, Lucky Gemstone, Fortune Stone */}
                    <div>
                      <h4 className="font-serif text-base font-bold text-[#6B2B12] mb-2">
                        Gemstone Analysis (Life Stone, Lucky Gemstone, Fortune Stone)
                      </h4>
                      {report.freeReport.remedies.unavailableNote && (
                        <div className="mb-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                          {report.freeReport.remedies.unavailableNote}
                        </div>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {report.freeReport.remedies.gemstones.map((g, idx) => (
                          <div key={idx} className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] space-y-2 text-xs">
                            <span className="inline-block px-2 py-0.5 rounded bg-[#FFF6DF] border border-[#FFC43D] text-[10px] font-bold text-[#85420E] uppercase">
                              {g.category}
                            </span>
                            <div className="font-serif text-base font-bold text-[#6B2B12]">
                              {isHi ? `${g.hindiName} (${g.gemstone})` : `${g.gemstone} (${g.hindiName})`}
                            </div>
                            <div className="text-[#85420E] font-semibold">Ruling Planet: {g.rulingPlanet}</div>
                            <p className="text-[#6B5748]"><strong>Traditional Reason:</strong> {g.traditionalReason}</p>
                            <p className="text-[#6B5748]"><strong>Wearing Method:</strong> {g.wearingMethod}</p>
                            <p className="text-[11px] text-amber-900 bg-amber-50 p-2 rounded-lg border border-amber-200/70">
                              {g.caution}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* 13. DOSHA ANALYSIS */}
                  <section className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-sm space-y-4">
                    <h3 className="font-serif text-xl font-bold text-[#6B2B12]">
                      {isHi ? '13. दोष विश्लेषण (मांगलिक, काल सर्प एवं साढ़े साती)' : '13. Dosha Analysis (Manglik, Kaal Sarp & Sade Sati)'}
                    </h3>
                    <div className="space-y-4">
                      {report.freeReport.dosha.map((d, idx) => (
                        <div key={idx} className="p-5 rounded-2xl bg-[#FFF6DF]/60 border border-[#E9C77C] space-y-2 text-xs sm:text-sm">
                          <div className="flex justify-between items-center flex-wrap gap-2">
                            <h4 className="font-bold text-base text-[#6B2B12]">
                              {isHi ? `${d.hindiName} (${d.name})` : `${d.name} (${d.hindiName})`}
                            </h4>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                d.status === 'Present'
                                  ? 'bg-amber-200 text-amber-950'
                                  : d.status === 'Conditional'
                                  ? 'bg-yellow-100 text-yellow-900'
                                  : d.status === 'Inconclusive'
                                  ? 'bg-neutral-200 text-neutral-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {d.status}
                            </span>
                          </div>
                          <p className="text-[#6B2B12]">{d.description}</p>
                          <p className="text-xs text-[#6B5748]"><strong>Astronomical Calculation Basis:</strong> {d.calculationBasis}</p>
                          <div className="text-xs text-[#6B5748]">
                            <strong>Relevant Planetary Positions:</strong>
                            <ul className="list-disc pl-5 mt-1 space-y-0.5">
                              {d.relevantPositions.map((rp, rIdx) => (
                                <li key={rIdx}>{rp}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="text-xs text-[#6B5748]">
                            <strong>Cancellation / Modulating Factors:</strong>
                            <ul className="list-disc pl-5 mt-1 space-y-0.5">
                              {d.cancellationFactors.map((cf, cIdx) => (
                                <li key={cIdx}>{cf}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Inline Consultation CTA Banner inside Report */}
                  <section className="bg-gradient-to-r from-[#FFF6DF] via-[#FCEEC5] to-[#FFF6DF] rounded-3xl p-6 border-2 border-[#FFC43D] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12]">
                        Talk to Kundli &amp; Birth Chart Experts
                      </h3>
                      <p className="text-xs sm:text-sm text-[#6B5748] mt-1">
                        Discuss your divisional charts, active Dasha periods, Yogas, and traditional remedies one-on-one with verified Vedic &amp; KP astrologers.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        openConsultationDirectory('all');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="shrink-0 px-6 py-3 rounded-full text-white font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition flex items-center gap-2 cursor-pointer"
                      style={{
                        background: 'linear-gradient(90deg, #D98A12 0%, #FFC43D 50%, #EAA51A 100%)',
                        textShadow: '0 1px 2px rgba(107, 43, 18, 0.3)',
                      }}
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>Talk to an Astrologer</span>
                    </button>
                  </section>
                </div>
              )}
            </div>
          )}

          {/* EDUCATIONAL CONTENT & FAQs */}
          <article className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-sm space-y-8 mt-12">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-xs font-bold text-[#85420E] mb-3">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Vedic Astrology Knowledge Hub</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#6B2B12]">
                Complete Guide to Janam Kundli, Lahiri Vedic &amp; KP Astrology
              </h2>
            </div>

            <div className="space-y-6 text-sm text-[#6B5748] leading-relaxed">
              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">1. What Is a Janam Kundli?</h3>
                <p>
                  A Janam Kundli (Vedic birth chart) maps the exact astronomical longitudes of the Sun, Moon, five classical planets, and the lunar nodes (Rahu and Ketu) at the precise minute and geographic coordinates of your birth. Using the sidereal zodiac corrected by the Lahiri (Chitrapaksha) Ayanamsha, traditional Jyotish examines planetary houses, Nakshatras, divisional charts (Vargas), and cyclical Dashas.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">2. Vedic (Lahiri) vs Krishnamurti Paddhati (KP) Methodology</h3>
                <p>
                  ASTRO MILAAN separates classical Parashari Vedic calculations from KP astrology. Our Vedic module uses Lahiri Ayanamsha with Whole Sign (Rashi) houses, while our KP module applies the Krishnamurti Ayanamsha with Placidus semi-arc house cusps, proportional Vimshottari Sub-Lords and Sub-Sub-Lords, Bhav Chalit placements, and 4-level house significators.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">3. North Indian vs South Indian Chart Styles</h3>
                <p>
                  North Indian diamond charts fix the twelve houses in place while zodiac sign numbers rotate from your Ascendant; South Indian charts keep the twelve signs fixed clockwise from Aries while marking the Ascendant sign with a diagonal line. Both formats display identical astronomical placements.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">4. Frequently Asked Questions (FAQs)</h3>
                <div className="space-y-3 pt-2">
                  {FAQ_ITEMS.map((faq, idx) => (
                    <div key={idx} className="border border-[#E9C77C]/60 rounded-2xl overflow-hidden bg-[#FFFCF5]">
                      <button
                        onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                        className="w-full px-5 py-3.5 text-left font-bold text-sm text-[#6B2B12] flex justify-between items-center cursor-pointer hover:bg-[#FFF6DF]/50"
                      >
                        <span>{faq.q}</span>
                        <ChevronRight className={`w-4 h-4 transition-transform ${openFaq === idx ? 'rotate-90 text-[#D98A12]' : ''}`} />
                      </button>
                      {openFaq === idx && (
                        <div className="px-5 pb-4 text-xs sm:text-sm text-[#6B5748] border-t border-[#E9C77C]/40 pt-3">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </article>
        </div>

        {/* SIDE PANEL: ASTROLOGER CONSULTATION CTA */}
        <aside className="lg:col-span-4 space-y-6 print:hidden">
          <div className="bg-gradient-to-br from-[#FFF6DF] to-[#FCEEC5] rounded-3xl p-6 sm:p-8 border-2 border-[#FFC43D] shadow-lg sticky top-24">
            <div className="w-12 h-12 rounded-full bg-[#FFC43D]/30 border border-[#FFC43D] flex items-center justify-center text-[#85420E] mb-4 shadow-xs">
              <Star className="w-6 h-6 fill-[#FFC43D] text-[#85420E]" />
            </div>

            <h3 className="font-serif text-xl font-bold text-[#6B2B12] mb-3">
              Talk to Kundli &amp; Birth Chart Experts
            </h3>

            <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed mb-6">
              Get personalized guidance from experienced astrology experts to understand your birth chart, planetary placements, Dasha periods, and important life questions.
            </p>

            <button
              onClick={() => {
                openConsultationDirectory('all');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full py-4 rounded-full text-white font-bold text-sm tracking-wide shadow-lg hover:shadow-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              style={{
                background: 'linear-gradient(90deg, #D98A12 0%, #FFC43D 50%, #EAA51A 100%)',
                textShadow: '0 1px 2px rgba(107, 43, 18, 0.3)',
              }}
            >
              <PhoneCall className="w-4 h-4" />
              <span>Talk to an Astrologer</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="mt-6 pt-6 border-t border-[#E9C77C]/60 space-y-3">
              <div className="flex items-center gap-2.5 text-xs text-[#6B5748]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Verified Vedic Scholars &amp; KP Specialists</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-[#6B5748]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>100% Confidential &amp; Private Sessions</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-[#6B5748]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>2-Minute Free Trial on First Chat</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
