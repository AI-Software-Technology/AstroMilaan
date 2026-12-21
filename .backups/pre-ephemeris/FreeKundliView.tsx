import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  calculateKundli,
  KundliReport,
  BirthDetails
} from '../../utils/kundliEngine';
import {
  Calendar,
  Clock,
  MapPin,
  Globe,
  User,
  Sparkles,
  ChevronRight,
  Download,
  Printer,
  RotateCcw,
  BookOpen,
  HelpCircle,
  PhoneCall,
  Star,
  CheckCircle2,
  Award,
  Compass
} from 'lucide-react';

const CITIES = [
  { name: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6139, lng: 77.2090, tz: 5.5 },
  { name: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.0760, lng: 72.8777, tz: 5.5 },
  { name: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946, tz: 5.5 },
  { name: 'Kolkata', state: 'West Bengal', country: 'India', lat: 22.5726, lng: 88.3639, tz: 5.5 },
  { name: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.0827, lng: 80.2707, tz: 5.5 },
  { name: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.3850, lng: 78.4867, tz: 5.5 },
  { name: 'Ahmedabad', state: 'Gujarat', country: 'India', lat: 23.0225, lng: 72.5714, tz: 5.5 },
  { name: 'London', state: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, tz: 0.0 },
  { name: 'New York', state: 'New York', country: 'United States', lat: 40.7128, lng: -74.0060, tz: -5.0 },
  { name: 'Dubai', state: 'Dubai', country: 'United Arab Emirates', lat: 25.2048, lng: 55.2708, tz: 4.0 },
];

export const FreeKundliView: React.FC = () => {
  const { openConsultationDirectory, showToast } = useApp();

  const [formData, setFormData] = useState<BirthDetails>({
    fullName: '',
    dob: '1995-04-15',
    tob: '10:30',
    timeUnknown: false,
    place: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.6139,
    lng: 77.2090,
    timezone: 5.5,
    language: 'en'
  });

  const [citySearch, setCitySearch] = useState('New Delhi');
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [report, setReport] = useState<KundliReport | null>(null);

  // Exact 6 Tabs in Order
  const [activeTab, setActiveTab] = useState<
    'basic' | 'kp' | 'ashtakvarga' | 'charts' | 'dasha' | 'report'
  >('basic');

  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const filteredCities = CITIES.filter(c =>
    c.name.toLowerCase().includes(citySearch.toLowerCase()) ||
    c.country.toLowerCase().includes(citySearch.toLowerCase())
  );

  const handleCitySelect = (c: typeof CITIES[0]) => {
    setFormData(prev => ({
      ...prev,
      place: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezone: c.tz
    }));
    setCitySearch(c.name);
    setShowCityDropdown(false);
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim()) {
      showToast('Please enter full name', 'error');
      return;
    }
    setIsCalculating(true);
    setTimeout(() => {
      const res = calculateKundli(formData);
      setReport(res);
      setIsCalculating(false);
      showToast('Janam Kundli successfully calculated!', 'success');
    }, 700);
  };

  const handleReset = () => {
    setReport(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    showToast('Generating official PDF report... Download started.', 'success');
    setTimeout(() => {
      window.print();
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#6B2B12] pb-16">
      {/* 1. Hero Header Banner */}
      <div className="bg-gradient-to-b from-[#FFFDF7] via-[#FFF6DF] to-[#FCEEC5] border-b border-[#E9C77C] py-10 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#FFC43D_1px,transparent_1px)] [background-size:16px_16px]" />
        
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFDF7] border border-[#FFC43D] shadow-xs mb-4">
            <Sparkles className="w-4 h-4 text-[#D98A12]" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#85420E]">
              Vedic Astrology Calculation Engine
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#6B2B12] tracking-tight mb-4">
            Free Janam Kundli Online – अपनी वैदिक जन्मपत्री बनाएं
          </h1>

          <p className="text-sm sm:text-base text-[#6B5748] max-w-2xl mx-auto leading-relaxed">
            Generate your personalized Vedic birth chart using your date, exact time, and place of birth. Explore planetary positions, houses, Nakshatras, Dasha periods, Yogas, Doshas, and detailed astrological insights.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* MAIN CONTENT AREA */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* GENERATOR FORM OR REPORT PREVIEW */}
          {!report ? (
            <div className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-lg">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#F5DFB5]">
                <div className="w-10 h-10 rounded-full bg-[#FFF6DF] border border-[#FFC43D] flex items-center justify-center text-[#D98A12]">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#6B2B12]">Enter Your Birth Details</h2>
                  <p className="text-xs text-[#6B5748]">Instant Lahiri Ayanamsha Janam Kundli & D1/D9 Report</p>
                </div>
              </div>

              <form onSubmit={handleGenerate} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Aarav Sharma"
                        value={formData.fullName}
                        onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium placeholder-[#6B5748]/50 text-sm"
                      />
                    </div>
                  </div>

                  {/* Language */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Report Language
                    </label>
                    <div className="relative">
                      <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <select
                        value={formData.language}
                        onChange={e => setFormData({ ...formData, language: e.target.value as 'en' | 'hi' })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm"
                      >
                        <option value="en">English</option>
                        <option value="hi">Hindi (हिंदी)</option>
                      </select>
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Date of Birth
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        type="date"
                        required
                        value={formData.dob}
                        onChange={e => setFormData({ ...formData, dob: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm"
                      />
                    </div>
                  </div>

                  {/* Time of Birth */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12]">
                        Time of Birth
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-[#85420E] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.timeUnknown}
                          onChange={e => setFormData({ ...formData, timeUnknown: e.target.checked })}
                          className="rounded text-[#FFC43D] focus:ring-[#FFC43D]"
                        />
                        <span>I don't know exact time</span>
                      </label>
                    </div>
                    <div className="relative">
                      <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        type="time"
                        disabled={formData.timeUnknown}
                        value={formData.tob}
                        onChange={e => setFormData({ ...formData, tob: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {/* Place of Birth City Autocomplete */}
                  <div className="sm:col-span-2 relative">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#6B2B12] mb-2">
                      Place of Birth (City)
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#85420E]" />
                      <input
                        type="text"
                        required
                        placeholder="Search city (e.g. Mumbai, New Delhi)"
                        value={citySearch}
                        onChange={e => {
                          setCitySearch(e.target.value);
                          setShowCityDropdown(true);
                        }}
                        onFocus={() => setShowCityDropdown(true)}
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-[#6B2B12] font-medium text-sm"
                      />
                    </div>

                    {showCityDropdown && filteredCities.length > 0 && (
                      <ul className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-[#FFFDF7] border border-[#E9C77C] rounded-2xl shadow-lg">
                        {filteredCities.map((c, idx) => (
                          <li
                            key={idx}
                            onClick={() => handleCitySelect(c)}
                            className="px-4 py-2.5 hover:bg-[#FFF6DF] cursor-pointer text-sm font-medium flex justify-between items-center border-b border-[#F5DFB5]/40 last:border-0"
                          >
                            <span>{c.name}, {c.state}</span>
                            <span className="text-xs text-[#6B5748]">{c.country}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={isCalculating}
                    className="w-full sm:w-auto px-8 py-4 rounded-full text-white font-bold text-base tracking-wide shadow-lg hover:shadow-xl active:scale-[0.99] transition-all flex items-center justify-center gap-3 cursor-pointer"
                    style={{
                      background: 'linear-gradient(90deg, #D98A12 0%, #FFC43D 50%, #EAA51A 100%)',
                      textShadow: '0 1px 2px rgba(107, 43, 18, 0.3)'
                    }}
                  >
                    {isCalculating ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Calculating Vedic Chart...</span>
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
            </div>
          ) : (
            /* REPORT PREVIEW WITH 6 EXACT TABS */
            <div className="space-y-6">
              {/* Report Header Card */}
              <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-md flex flex-col sm:flex-row justify-between items-center gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-xs font-bold text-[#85420E]">
                      Vedic Janam Kundli
                    </span>
                    <span className="text-xs text-[#6B5748]">Generated: {new Date(report.generatedAt).toLocaleDateString()}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-bold text-[#6B2B12]">{report.details.fullName}'s Birth Chart</h2>
                  <p className="text-xs text-[#6B5748] mt-0.5">
                    {report.details.dob} | {report.details.tob} | {report.details.place} ({report.details.country})
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    onClick={handleDownloadPdf}
                    className="px-4 py-2 rounded-xl bg-[#6B2B12] text-white text-xs font-bold flex items-center gap-2 hover:bg-[#85420E] transition shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    onClick={handlePrint}
                    className="px-4 py-2 rounded-xl bg-[#FFF6DF] border border-[#FFC43D] text-[#6B2B12] text-xs font-bold flex items-center gap-2 hover:bg-[#FCEEC5] transition shadow-xs cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print</span>
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-4 py-2 rounded-xl bg-neutral-200 text-neutral-800 text-xs font-bold flex items-center gap-2 hover:bg-neutral-300 transition shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>New Kundli</span>
                  </button>
                </div>
              </div>

              {/* 6 Exact Tabs Navigation */}
              <div className="bg-[#FFFDF7] rounded-2xl p-2 border border-[#E9C77C] flex overflow-x-auto gap-2 no-scrollbar shadow-xs">
                {[
                  { id: 'basic', label: '1. Basic Kundli' },
                  { id: 'kp', label: '2. KP' },
                  { id: 'ashtakvarga', label: '3. Ashtakvarga' },
                  { id: 'charts', label: '4. Charts' },
                  { id: 'dasha', label: '5. Dasha' },
                  { id: 'report', label: '6. Free Report' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-[#FFC43D] text-[#6B2B12] shadow-sm'
                        : 'text-[#6B5748] hover:bg-[#FFF6DF] hover:text-[#6B2B12]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: BASIC KUNDLI */}
              {activeTab === 'basic' && (
                <div className="space-y-6">
                  {/* Birth & Panchang Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4 flex items-center gap-2">
                        <Award className="w-5 h-5 text-[#D98A12]" />
                        <span>Birth & Panchang Details</span>
                      </h3>
                      <div className="space-y-2.5 text-sm">
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Tithi</span>
                          <span className="font-bold text-[#6B2B12]">{report.panchang.tithi}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Nakshatra</span>
                          <span className="font-bold text-[#6B2B12]">{report.panchang.nakshatra} (Pada {report.panchang.pada})</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Nakshatra Lord</span>
                          <span className="font-bold text-[#6B2B12]">{report.panchang.nakshatraLord}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Yoga</span>
                          <span className="font-bold text-[#6B2B12]">{report.panchang.yoga}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Karana</span>
                          <span className="font-bold text-[#6B2B12]">{report.panchang.karana}</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#6B5748]">Sunrise / Sunset</span>
                          <span className="font-bold text-[#6B2B12]">{report.panchang.sunrise} / {report.panchang.sunset}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4 flex items-center gap-2">
                        <Compass className="w-5 h-5 text-[#D98A12]" />
                        <span>Avakhada & Core Overview</span>
                      </h3>
                      <div className="space-y-2.5 text-sm">
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Ascendant (Lagna)</span>
                          <span className="font-bold text-[#6B2B12]">{report.ascendant.sign} ({report.ascendant.lord})</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Moon Sign (Rashi)</span>
                          <span className="font-bold text-[#6B2B12]">{report.moonSign}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Varna / Gana</span>
                          <span className="font-bold text-[#6B2B12]">{report.avakhada.varna} / {report.avakhada.gana}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Yoni / Nadi</span>
                          <span className="font-bold text-[#6B2B12]">{report.avakhada.yoni} / {report.avakhada.nadi}</span>
                        </div>
                        <div className="flex justify-between py-1.5 border-b border-[#F5DFB5]/60">
                          <span className="text-[#6B5748]">Tatva (Element)</span>
                          <span className="font-bold text-[#6B2B12]">{report.avakhada.tatva}</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#6B5748]">Name Initial</span>
                          <span className="font-bold text-[#6B2B12]">{report.avakhada.nameAlphabet}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Planetary Positions Table */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">Planetary Positions Table</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                            <th className="p-3 font-bold">Planet</th>
                            <th className="p-3 font-bold">Sign</th>
                            <th className="p-3 font-bold">Sign Lord</th>
                            <th className="p-3 font-bold">Nakshatra</th>
                            <th className="p-3 font-bold">Lord</th>
                            <th className="p-3 font-bold">Degree</th>
                            <th className="p-3 font-bold">House</th>
                            <th className="p-3 font-bold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748]">
                          {report.planetaryPositions.map((p, i) => (
                            <tr key={i} className="hover:bg-[#FFF6DF]/40">
                              <td className="p-3 font-bold text-[#6B2B12]">{p.name} ({p.hindiName})</td>
                              <td className="p-3 font-medium text-[#6B2B12]">{p.sign}</td>
                              <td className="p-3">{p.signLord}</td>
                              <td className="p-3">{p.nakshatra}</td>
                              <td className="p-3">{p.nakshatraLord}</td>
                              <td className="p-3 font-mono">{p.degree}</td>
                              <td className="p-3 font-bold text-center">{p.house}</td>
                              <td className="p-3">
                                {p.isRetrograde ? (
                                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">Retro (R)</span>
                                ) : (
                                  <span className="text-emerald-700 font-medium">Direct</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: KP ASTROLOGY */}
              {activeTab === 'kp' && (
                <div className="space-y-6">
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-2">KP Ruling Planets</h3>
                    <p className="text-xs text-[#6B5748] mb-4">Calculated using Placidus house cusp system and KP Ayanamsha.</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
                      <div className="p-3 bg-[#FFF6DF] rounded-xl border border-[#E9C77C]">
                        <span className="block text-[#6B5748] font-medium">Ascendant Sign Lord</span>
                        <span className="font-bold text-[#6B2B12] text-base">{report.kpRulingPlanets.ascSignLord}</span>
                      </div>
                      <div className="p-3 bg-[#FFF6DF] rounded-xl border border-[#E9C77C]">
                        <span className="block text-[#6B5748] font-medium">Ascendant Star Lord</span>
                        <span className="font-bold text-[#6B2B12] text-base">{report.kpRulingPlanets.ascStarLord}</span>
                      </div>
                      <div className="p-3 bg-[#FFF6DF] rounded-xl border border-[#E9C77C]">
                        <span className="block text-[#6B5748] font-medium">Moon Sign Lord</span>
                        <span className="font-bold text-[#6B2B12] text-base">{report.kpRulingPlanets.moonSignLord}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">KP Planet Significators Table</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                            <th className="p-3 font-bold">Planet</th>
                            <th className="p-3 font-bold">House</th>
                            <th className="p-3 font-bold">Sign</th>
                            <th className="p-3 font-bold">Sign Lord</th>
                            <th className="p-3 font-bold">Star (Nakshatra)</th>
                            <th className="p-3 font-bold">Star Lord</th>
                            <th className="p-3 font-bold">Sub Lord</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748]">
                          {report.kpPlanets.map((kp, i) => (
                            <tr key={i} className="hover:bg-[#FFF6DF]/40">
                              <td className="p-3 font-bold text-[#6B2B12]">{kp.planet}</td>
                              <td className="p-3 font-bold text-center">{kp.cusp}</td>
                              <td className="p-3">{kp.sign}</td>
                              <td className="p-3">{kp.signLord}</td>
                              <td className="p-3">{kp.star}</td>
                              <td className="p-3">{kp.starLord}</td>
                              <td className="p-3 font-medium text-[#6B2B12]">{kp.subLord}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ASHTAKVARGA */}
              {activeTab === 'ashtakvarga' && (
                <div className="space-y-6">
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-2">Sarvashtakavarga (SAV) Bindus</h3>
                    <p className="text-xs text-[#6B5748] mb-4">Total favorable bindus contributed across all 12 houses (Threshold: 28+ is strong).</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                      {Object.entries(report.savBindus).map(([house, bindus]) => (
                        <div key={house} className="p-4 rounded-2xl bg-[#FFF6DF] border border-[#E9C77C] text-center">
                          <span className="block text-xs font-bold uppercase tracking-wider text-[#6B5748]">House {house}</span>
                          <span className="font-serif text-2xl font-bold text-[#6B2B12] mt-1 block">{bindus}</span>
                          <span className="text-[10px] text-emerald-800 font-medium">{bindus >= 28 ? 'Strong' : 'Moderate'}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">Bhinnashtakavarga (BAV) Summary</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#FFF6DF] text-[#6B2B12] border-b border-[#E9C77C]">
                            <th className="p-3 font-bold">Planet</th>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => (
                              <th key={h} className="p-2 text-center font-bold">H{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F5DFB5]/60 text-[#6B5748]">
                          {Object.entries(report.bavBindus).map(([planet, houses], i) => (
                            <tr key={i} className="hover:bg-[#FFF6DF]/40">
                              <td className="p-3 font-bold text-[#6B2B12]">{planet}</td>
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => (
                                <td key={h} className="p-2 text-center font-mono font-medium text-[#6B2B12]">
                                  {houses[h] || 4}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: CHARTS */}
              {activeTab === 'charts' && (
                <div className="space-y-6">
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm flex justify-between items-center flex-wrap gap-4">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#6B2B12]">Vedic Birth Charts (D1 & D9)</h3>
                      <p className="text-xs text-[#6B5748]">Dynamic North and South Indian chart representations.</p>
                    </div>
                    <div className="flex items-center gap-2 bg-[#FFF6DF] p-1 rounded-xl border border-[#E9C77C]">
                      <button
                        onClick={() => setChartStyle('north')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${chartStyle === 'north' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                      >
                        North Indian
                      </button>
                      <button
                        onClick={() => setChartStyle('south')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${chartStyle === 'south' ? 'bg-[#FFC43D] text-[#6B2B12]' : 'text-[#6B5748]'}`}
                      >
                        South Indian
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* D1 Lagna Chart */}
                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm text-center">
                      <h4 className="font-serif text-base font-bold text-[#6B2B12] mb-1">D1 — Lagna / Rashi Chart</h4>
                      <p className="text-xs text-[#6B5748] mb-4">Overall life blueprint and physical vitality</p>
                      <div className="w-full aspect-square max-w-[340px] mx-auto border-2 border-[#D98A12] bg-[#FFF6DF]/60 p-4 rounded-2xl relative flex items-center justify-center">
                        {chartStyle === 'north' ? (
                          <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 p-2 text-[11px] font-bold text-[#6B2B12]">
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center bg-white/50">
                              <span className="text-[9px] text-[#6B5748]">H12</span>
                              <span>{report.d1Chart[12]?.join(', ')}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H1</span>
                              <span className="text-[#E90058]">{report.d1Chart[1]?.join(', ')}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H2</span>
                              <span>{report.d1Chart[2]?.join(', ')}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center bg-white/50">
                              <span className="text-[9px] text-[#6B5748]">H3</span>
                              <span>{report.d1Chart[3]?.join(', ')}</span>
                            </div>
                            {/* Row 2 */}
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H11</span>
                              <span>{report.d1Chart[11]?.join(', ')}</span>
                            </div>
                            <div className="col-span-2 row-span-2 border-2 border-[#D98A12] bg-[#FFFDF7] flex flex-col items-center justify-center p-2">
                              <span className="font-serif text-xs font-bold text-[#85420E]">LAGNA</span>
                              <span className="text-[10px] text-[#6B5748] mt-1">{report.ascendant.sign}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H4</span>
                              <span>{report.d1Chart[4]?.join(', ')}</span>
                            </div>
                            {/* Row 3 */}
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H10</span>
                              <span>{report.d1Chart[10]?.join(', ')}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H5</span>
                              <span>{report.d1Chart[5]?.join(', ')}</span>
                            </div>
                            {/* Row 4 */}
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center bg-white/50">
                              <span className="text-[9px] text-[#6B5748]">H9</span>
                              <span>{report.d1Chart[9]?.join(', ')}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H8</span>
                              <span>{report.d1Chart[8]?.join(', ')}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center">
                              <span className="text-[9px] text-[#6B5748]">H7</span>
                              <span>{report.d1Chart[7]?.join(', ')}</span>
                            </div>
                            <div className="border border-[#E9C77C] p-1 flex flex-col items-center justify-center bg-white/50">
                              <span className="text-[9px] text-[#6B5748]">H6</span>
                              <span>{report.d1Chart[6]?.join(', ')}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-4 gap-2 w-full h-full text-xs font-bold text-[#6B2B12]">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => (
                              <div key={h} className="border border-[#E9C77C] p-2 bg-white/60 rounded-xl flex flex-col items-center justify-center">
                                <span className="text-[10px] text-[#6B5748]">House {h}</span>
                                <span className="mt-1">{report.d1Chart[h]?.join(', ') || '-'}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* D9 Navamsa Chart */}
                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm text-center">
                      <h4 className="font-serif text-base font-bold text-[#6B2B12] mb-1">D9 — Navamsa Chart</h4>
                      <p className="text-xs text-[#6B5748] mb-4">Marriage, inner soul purpose, and latter half of life</p>
                      <div className="w-full aspect-square max-w-[340px] mx-auto border-2 border-[#D98A12] bg-[#FFF6DF]/60 p-4 rounded-2xl relative flex items-center justify-center">
                        <div className="grid grid-cols-4 gap-2 w-full h-full text-xs font-bold text-[#6B2B12]">
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(h => (
                            <div key={h} className="border border-[#E9C77C] p-2 bg-white/60 rounded-xl flex flex-col items-center justify-center">
                              <span className="text-[10px] text-[#6B5748]">H{h}</span>
                              <span className="mt-1">{report.d9Chart[h]?.join(', ') || '-'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: DASHA */}
              {activeTab === 'dasha' && (
                <div className="space-y-6">
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#6B2B12]">Vimshottari Mahadasha Timeline</h3>
                        <p className="text-xs text-[#6B5748]">120-year planetary period cycle based on Janma Nakshatra.</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                        Current Mahadasha: {report.currentMahadasha}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {report.mahadashas.map((md, i) => (
                        <div
                          key={i}
                          className={`p-4 rounded-2xl border transition-all ${
                            md.isCurrent
                              ? 'bg-[#FFF6DF] border-[#FFC43D] shadow-sm ring-2 ring-[#FFC43D]/30'
                              : 'bg-[#FFFCF5] border-[#E9C77C]/60 hover:border-[#E9C77C]'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${md.isCurrent ? 'bg-[#FFC43D] text-[#6B2B12]' : 'bg-[#E9C77C]/30 text-[#6B2B12]'}`}>
                                {i + 1}
                              </div>
                              <div>
                                <h4 className="font-bold text-sm text-[#6B2B12]">{md.planet} Mahadasha ({md.durationYears} Years)</h4>
                                <span className="text-xs text-[#6B5748]">{md.startDate} to {md.endDate}</span>
                              </div>
                            </div>
                            {md.isCurrent && (
                              <span className="px-2.5 py-1 rounded-full bg-[#FFC43D] text-[#6B2B12] text-[10px] font-bold uppercase tracking-wider">
                                Active Now
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: FREE REPORT */}
              {activeTab === 'report' && (
                <div className="space-y-6">
                  {/* Personality & Predictions */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-sm space-y-6">
                    <h3 className="font-serif text-xl font-bold text-[#6B2B12] flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#D98A12]" />
                      <span>Comprehensive Astrological Synthesis</span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-5 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <h4 className="font-bold text-sm text-[#6B2B12] mb-2">Personality & Disposition</h4>
                        <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed">{report.predictions.personality}</p>
                      </div>
                      <div className="p-5 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <h4 className="font-bold text-sm text-[#6B2B12] mb-2">Career & Profession</h4>
                        <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed">{report.predictions.career}</p>
                      </div>
                      <div className="p-5 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <h4 className="font-bold text-sm text-[#6B2B12] mb-2">Wealth & Finances</h4>
                        <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed">{report.predictions.finance}</p>
                      </div>
                      <div className="p-5 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <h4 className="font-bold text-sm text-[#6B2B12] mb-2">Relationships & Marriage</h4>
                        <p className="text-xs sm:text-sm text-[#6B5748] leading-relaxed">{report.predictions.relationships}</p>
                      </div>
                    </div>
                  </div>

                  {/* Yogas & Doshas */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                      <h4 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">Detected Yogas</h4>
                      <div className="space-y-3">
                        {report.yogas.map((y, i) => (
                          <div key={i} className="p-4 rounded-2xl bg-[#FFF6DF] border border-[#E9C77C]">
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-bold text-sm text-[#6B2B12]">{y.name}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">Present</span>
                            </div>
                            <p className="text-xs text-[#6B5748]">{y.effect}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#FFFDF7] rounded-3xl p-6 border border-[#E9C77C] shadow-sm">
                      <h4 className="font-serif text-lg font-bold text-[#6B2B12] mb-4">Dosha Analysis</h4>
                      <div className="space-y-3">
                        {report.doshas.map((d, i) => (
                          <div key={i} className="p-4 rounded-2xl bg-[#FFF6DF] border border-[#E9C77C]">
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-bold text-sm text-[#6B2B12]">{d.name}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${d.status === 'Present' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                {d.status}
                              </span>
                            </div>
                            <p className="text-xs text-[#6B5748]">{d.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Remedies */}
                  <div className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-sm">
                    <h3 className="font-serif text-xl font-bold text-[#6B2B12] mb-4">Remedies & Recommendations</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                      <div className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <span className="block font-bold text-[#6B2B12] mb-1">Recommended Gemstone</span>
                        <span className="text-[#6B5748]">{report.remedies.gemstone}</span>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <span className="block font-bold text-[#6B2B12] mb-1">Rudraksha Recommendation</span>
                        <span className="text-[#6B5748]">{report.remedies.rudraksha}</span>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <span className="block font-bold text-[#6B2B12] mb-1">Empowering Mantra</span>
                        <span className="text-[#6B5748] font-medium">{report.remedies.mantra}</span>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#FFFCF5] border border-[#E9C77C]">
                        <span className="block font-bold text-[#6B2B12] mb-1">Charity & Service</span>
                        <span className="text-[#6B5748]">{report.remedies.charity}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EDUCATIONAL CONTENT (15 Sections & FAQs) */}
          <div className="bg-[#FFFDF7] rounded-3xl p-6 sm:p-8 border border-[#E9C77C] shadow-sm space-y-8 mt-12">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-xs font-bold text-[#85420E] mb-3">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Vedic Astrology Knowledge Hub</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#6B2B12]">
                Complete Guide to Janam Kundli & Vedic Astrology
              </h2>
            </div>

            <div className="space-y-6 text-sm text-[#6B5748] leading-relaxed">
              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">1. What Is Kundli?</h3>
                <p>
                  A Janam Kundli (Vedic birth chart) is a celestial snapshot of the exact position of the Sun, Moon, planets, and lunar nodes at the precise minute and location of your birth. In traditional Vedic astrology (Jyotish), the Kundli acts as a master map reflecting your psychological tendencies, potential life milestones, karmic patterns, and optimal timing for major undertakings.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">2. What Does Your Kundli Include?</h3>
                <p>
                  Your birth chart integrates the Ascendant (Lagna), the Moon sign (Rashi), the Navamsa (D9 chart), Vimshottari Mahadasha planetary periods, 12 houses (Bhavas), and auspicious or challenging Yogas and Doshas. Each component contributes to a nuanced, multi-dimensional reading of your life path.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">3. North Indian vs South Indian Chart Styles</h3>
                <p>
                  While both chart formats display identical planetary longitudes and house boundaries, their visual layout differs. North Indian charts fix the houses in position while signs rotate; South Indian charts fix the zodiac signs in fixed boxes while houses rotate. Both yield identical astrological interpretations.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-serif text-lg font-bold text-[#6B2B12]">4. Frequently Asked Questions (FAQs)</h3>
                <div className="space-y-3 pt-2">
                  {[
                    { q: 'How can I generate a Free Kundli online?', a: 'Simply enter your full name, birth date, exact time, and birthplace in the form above. Our calculation engine instantly computes your Lahiri Ayanamsha birth chart.' },
                    { q: 'Is exact birth time important?', a: 'Yes. Exact birth time determines your Ascendant (Lagna) and the cusp boundaries of all 12 houses. If unknown, you can select our "I don\'t know exact time" option.' },
                    { q: 'Can I download my Kundli as a PDF?', a: 'Yes! Once generated, click the "Download PDF" button to save or print your complete structured Vedic report.' },
                    { q: 'Are my birth details secure?', a: 'Absolute privacy is guaranteed. Your birth coordinates are processed securely and never resold or shared.' },
                  ].map((faq, idx) => (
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
          </div>
        </div>

        {/* SIDE PANEL: ASTROLOGER CONSULTATION CTA */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-gradient-to-br from-[#FFF6DF] to-[#FCEEC5] rounded-3xl p-6 sm:p-8 border-2 border-[#FFC43D] shadow-lg sticky top-24">
            <div className="w-12 h-12 rounded-full bg-[#FFC43D]/30 border border-[#FFC43D] flex items-center justify-center text-[#85420E] mb-4 shadow-xs">
              <Star className="w-6 h-6 fill-[#FFC43D] text-[#85420E]" />
            </div>

            <h3 className="font-serif text-xl font-bold text-[#6B2B12] mb-3">
              Talk to Kundli & birth chart experts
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
                textShadow: '0 1px 2px rgba(107, 43, 18, 0.3)'
              }}
            >
              <PhoneCall className="w-4 h-4" />
              <span>Talk to an Astrologer</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="mt-6 pt-6 border-t border-[#E9C77C]/60 space-y-3">
              <div className="flex items-center gap-2.5 text-xs text-[#6B5748]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Verified Vedic Scholars & KP Specialists</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-[#6B5748]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>100% Confidential & Private Sessions</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-[#6B5748]">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>2-Minute Free Trial on First Chat</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
