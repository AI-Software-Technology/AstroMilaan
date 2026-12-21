import React from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { AstrologerCard } from './AstrologerCard';
import { BRAND_NAME } from '../common/Navbar';
import { FREE_SERVICES_NAV_ITEMS } from '../../data/astrologyNavData';

export const AstrologyHome: React.FC = () => {
  const { 
    astrologers, 
    setCurrentTab, 
    setSelectedAstrologer, 
    liveSessions, 
    openLiveRoom, 
    products, 
    setSelectedProduct,
    openBookSessionModal,
    startAstroTrial,
    astrologyReels,
    openReel,
    openAstroSubPage,
    navigateHoroscope
  } = useApp();

  // Filter only Astrology store products (Gemstones, bracelets, pendants - NO partner gifts)
  const astroProducts = products.filter(p => p.storeType === 'astrology');
  const activeLiveSessions = liveSessions.filter(s => s.status === 'live');

  return (
    <div className="w-full bg-[#FAF8F5]">
      {/* 1. HERO BANNER */}
      <section className="relative overflow-hidden bg-white border-b border-[#FFE5A3]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-[#FFF6DF] border border-[#FFC43D]/50 text-[#85420E] text-xs font-semibold tracking-wide">
                <span>✦ Authentic Vedic & Modern Jyotish</span>
                <span className="text-neutral-300">·</span>
                <span className="text-neutral-600 font-normal">{BRAND_NAME} Astrology</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-neutral-900 tracking-tight leading-[1.15]">
                Cosmic Guidance & Life Path Clarity from Vedic Scholars
              </h1>

              <p className="text-sm sm:text-base text-neutral-600 max-w-xl leading-relaxed">
                Consult verified astrological practitioners for birth chart mapping, planetary transit analysis, and grounded remedial guidance. Experience private encrypted consultations with 2-minute simulated free trial sessions.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setCurrentTab('astrologers');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-6 py-3.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs sm:text-sm font-semibold tracking-wide transition-colors cursor-pointer shadow-xs flex items-center gap-2"
                >
                  <span>Find an Astrologer →</span>
                </button>
                <button
                  onClick={() => {
                    navigateHoroscope({
                      isActive: true,
                      viewMode: 'reading',
                      period: 'daily',
                      dayVariant: 'today',
                      offset: 0
                    });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-6 py-3.5 rounded-lg border border-[#FFC43D] bg-[#FFF6DF] hover:bg-[#ffeec2] text-[#85420E] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Daily Horoscope ✦
                </button>
                <button
                  onClick={() => openAstroSubPage(FREE_SERVICES_NAV_ITEMS[0])}
                  className="px-6 py-3.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Free Kundli & Services
                </button>
                <button
                  onClick={() => {
                    setCurrentTab('live_sessions');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-6 py-3.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Join a Live Session
                </button>
              </div>

              {/* Trial Transparency & Ethics Reassurance */}
              <div className="pt-6 border-t border-neutral-200/80 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-neutral-700">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-700 font-bold">✓</span>
                  <span>2-Min Free Trial on First Query</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-700 font-bold">✓</span>
                  <span>Zero Automatic Renewals</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-700 font-bold">✓</span>
                  <span>Strictly Confidential</span>
                </div>
              </div>
            </div>

            {/* Right Showcase Image */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-4/3 rounded-2xl overflow-hidden shadow-xl border-2 border-[#FFF6DF] bg-amber-50">
                <ImageWithFallback
                  src={ASSETS.astrologyHero}
                  alt="Dignified astrologer in serene consultation study with armillary sphere"
                  fallbackTitle="Astrology Consultations"
                  fallbackCategory="Sacred Wisdom"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#FFC43D] tracking-wide">Acharya Vidyadhar’s Study</span>
                    <span className="bg-[#FFC43D] text-[#29252A] px-2 py-0.5 rounded text-[10px] font-bold">Verified Scholar</span>
                  </div>
                  <p className="text-[11px] text-neutral-200">
                    Quiet, contemplative sessions focusing on natal chart mapping and transit cycles.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. LIVE NOW (Homepage section heading 'Live Now', displaying live sessions) */}
      <section className="py-12 bg-white border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#85420E] mb-1">
                <span className="w-2 h-2 rounded-full bg-[#FFC43D] animate-ping" />
                <span>Live Broadcasts</span>
                <span className="text-neutral-300">·</span>
                <span className="text-neutral-500 font-normal">Interactive Community Q&A</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
                Live Now
              </h2>
            </div>
            <button
              onClick={() => {
                setCurrentTab('live_sessions');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-semibold text-neutral-700 hover:text-neutral-900 hover:underline cursor-pointer"
            >
              All Live Schedules →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {liveSessions.map(session => (
              <div 
                key={session.id}
                className="group rounded-2xl border border-neutral-200 overflow-hidden bg-[#FAF8F5] flex flex-col justify-between hover:shadow-lg transition-all duration-300"
              >
                <div className="relative aspect-16/9 bg-neutral-900 overflow-hidden">
                  <ImageWithFallback
                    src={session.streamImage}
                    alt={session.topic}
                    fallbackTitle={session.topic}
                    fallbackCategory="Live Stream"
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-transparent to-transparent" />
                  
                  {/* Status Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    {session.status === 'live' ? (
                      <span className="px-2.5 py-1 rounded bg-[#85420E] text-[#FFFDF9] text-[11px] font-bold tracking-wide flex items-center gap-1.5 shadow-xs">
                        <span className="w-2 h-2 rounded-full bg-[#FFC43D] animate-pulse" />
                        DEMO LIVE
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-neutral-900/80 text-neutral-200 text-[11px] font-medium tracking-wide">
                        {session.scheduledTime}
                      </span>
                    )}
                    {session.status === 'live' && (
                      <span className="px-2 py-1 rounded bg-neutral-900/70 text-white text-[11px]">
                        👁 {session.viewerCount} Viewers (Simulated)
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <span className="text-xs text-[#FFC43D] font-medium block">{session.astrologerName} ({session.astrologerTitle})</span>
                    <h3 className="font-serif text-base sm:text-lg font-medium leading-snug truncate">
                      {session.topic}
                    </h3>
                  </div>
                </div>

                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-neutral-600">
                    Live transit discussion with simulated interactive chat questions from audience members.
                  </p>
                  <button
                    onClick={() => openLiveRoom(session)}
                    className="px-4 py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold shrink-0 cursor-pointer shadow-2xs"
                  >
                    {session.status === 'live' ? 'Join Live Room →' : 'View Schedule'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FIND AN ASTROLOGER (Small selection with expertise, languages, demo rates, and actions) */}
      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#85420E] mb-1">
              <span>Scholarly Consultations</span>
              <span className="text-neutral-300">·</span>
              <span className="text-neutral-500 font-normal">Fictional Demo Records</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              Find an Astrologer
            </h2>
            <p className="text-xs text-neutral-600 mt-1">
              Select verified astrologers specializing in Vedic Kundli, KP System, Prashna Horary, and Gemstone Suitability.
            </p>
          </div>
          <button
            onClick={() => {
              setCurrentTab('astrologers');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-xs font-semibold text-[#85420E] hover:underline cursor-pointer flex items-center gap-1 shrink-0"
          >
            <span>View All ({astrologers.length}) Astrologers</span>
            <span>→</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {astrologers.slice(0, 3).map(astro => (
            <AstrologerCard key={astro.id} astrologer={astro} />
          ))}
        </div>
      </section>

      {/* 4. CONSULTATION CHOICES (Chat, Video, Booked Sessions, 2-Min Free Trial & Package Prompt Explained) */}
      <section className="py-14 bg-white border-y border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E]">
              Consultation Choices
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              Flexible Guidance Tailored to Your Needs
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Every first interaction includes a <strong>2-minute simulated free trial</strong> with a visible countdown. Once the trial expires, you are prompted to select an optional package—with <strong>zero automatic billing</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Option 1: Instant Text Chat */}
            <div className="bg-[#FAF8F5] rounded-2xl border border-amber-200/80 p-6 flex flex-col justify-between shadow-2xs hover:border-[#FFC43D] transition-colors">
              <div className="space-y-4">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Quick Query</span>
                <h3 className="font-serif text-xl font-medium text-neutral-900">Instant Astrologer Chat</h3>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-bold text-neutral-900">₹450</span>
                  <span className="text-xs text-neutral-500">/ 15-min session</span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Ideal for 1-2 urgent questions regarding an upcoming decision, auspicious timing (Muhurta), or gemstone recommendation.
                </p>
                <ul className="text-xs text-neutral-600 space-y-2 pt-2 border-t border-neutral-200/60">
                  <li className="flex items-center gap-2">✓ 2-Minute simulated free trial timer</li>
                  <li className="flex items-center gap-2">✓ Real-time encrypted text consultation</li>
                  <li className="flex items-center gap-2">✓ Full chat transcript preserved in account</li>
                </ul>
              </div>
              <button
                onClick={() => {
                  const astro = astrologers[0];
                  startAstroTrial(astro, 'chat');
                }}
                className="mt-6 w-full py-2.5 rounded-lg border border-[#FFC43D] bg-[#FFF6DF] hover:bg-[#ffeec2] text-[#85420E] text-xs font-semibold cursor-pointer"
              >
                Try 2-Min Free Chat (Demo)
              </button>
            </div>

            {/* Option 2: 1-on-1 Video Consultation */}
            <div className="bg-white rounded-2xl border-2 border-[#FFC43D] p-6 flex flex-col justify-between shadow-md relative">
              <span className="absolute -top-3 right-6 bg-[#FFC43D] text-[#29252A] text-[10px] font-bold px-3 py-0.5 rounded-full shadow-2xs">
                MOST POPULAR
              </span>
              <div className="space-y-4">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#85420E]">Full Birth Chart</span>
                <h3 className="font-serif text-xl font-medium text-neutral-900">Face-to-Face Video Session</h3>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-bold text-neutral-900">₹850</span>
                  <span className="text-xs text-neutral-500">/ 30-min session</span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Comprehensive 1-on-1 video call reviewing your planetary houses, current Mahadasha cycle, and divisional charts.
                </p>
                <ul className="text-xs text-neutral-600 space-y-2 pt-2 border-t border-neutral-100">
                  <li className="flex items-center gap-2">✓ 2-Minute trial preview before booking</li>
                  <li className="flex items-center gap-2">✓ Screen-sharing of digital birth chart</li>
                  <li className="flex items-center gap-2">✓ Downloadable remedies & summary note</li>
                </ul>
              </div>
              <button
                onClick={() => {
                  const astro = astrologers[0];
                  startAstroTrial(astro, 'video');
                }}
                className="mt-6 w-full py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs"
              >
                Try 2-Min Free Video (Demo)
              </button>
            </div>

            {/* Option 3: Booked Milestone Deep-Dive */}
            <div className="bg-[#FAF8F5] rounded-2xl border border-amber-200/80 p-6 flex flex-col justify-between shadow-2xs hover:border-[#FFC43D] transition-colors">
              <div className="space-y-4">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Scheduled Appointment</span>
                <h3 className="font-serif text-xl font-medium text-neutral-900">60-Min Annual Transit Map</h3>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-bold text-neutral-900">₹1,500</span>
                  <span className="text-xs text-neutral-500">/ 60-min session</span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  In-depth annual roadmap examining major planetary transits (Guru/Shani), career shifts, and personal growth milestones.
                </p>
                <ul className="text-xs text-neutral-600 space-y-2 pt-2 border-t border-neutral-200/60">
                  <li className="flex items-center gap-2">✓ Reserved schedule with Senior Scholar</li>
                  <li className="flex items-center gap-2">✓ In-depth D9 Navamsha analysis</li>
                  <li className="flex items-center gap-2">✓ Detailed remedial & lifestyle guidance</li>
                </ul>
              </div>
              <button
                onClick={() => {
                  const astro = astrologers[0];
                  openBookSessionModal(astro, 'video');
                }}
                className="mt-6 w-full py-2.5 rounded-lg border border-neutral-300 hover:bg-white text-neutral-800 text-xs font-semibold cursor-pointer"
              >
                Schedule Appointment (Demo)
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* 5. ASTROLOGY REELS / SHORT VIDEOS (Vertical 9:16 previews with modal viewer) */}
      <section className="py-14 lg:py-18 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E] block mb-1">
              Cosmic Insights in 60 Seconds (Demo)
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              Astrology Reels & Educational Videos
            </h2>
            <p className="text-xs text-neutral-600 mt-1">
              Short video insights on planetary transits, gemstone energization, and Jyotish principles. Tap to view full vertical reel.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {astrologyReels.map(reel => (
            <div 
              key={reel.id}
              onClick={() => openReel(reel)}
              className="group cursor-pointer rounded-2xl overflow-hidden border border-neutral-200/90 bg-white flex flex-col justify-between hover:shadow-lg hover:border-[#FFC43D] transition-all duration-300"
            >
              {/* 9:16 Aspect Ratio */}
              <div className="relative aspect-9/16 w-full overflow-hidden bg-neutral-900">
                <ImageWithFallback
                  src={reel.thumbnailUrl}
                  alt={reel.title}
                  fallbackTitle={reel.title}
                  fallbackCategory={reel.topic}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                
                <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">
                  {reel.duration}
                </span>

                {/* Play Button Icon */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-white/80 group-hover:bg-[#FFC43D] group-hover:text-[#29252A] text-neutral-900 flex items-center justify-center shadow-md transition-colors">
                    <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>

                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span className="text-[10px] font-semibold text-[#FFC43D] block uppercase tracking-wider">
                    {reel.topic}
                  </span>
                  <h3 className="font-serif text-sm font-medium leading-snug line-clamp-2 mt-0.5">
                    {reel.title}
                  </h3>
                  <span className="text-[10px] text-neutral-300 mt-1 block">
                    By {reel.authorName}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. ASTROLOGY STORE PREVIEW (Certified gemstones, bracelets, pendants - NO partner gifts!) */}
      <section className="py-14 bg-white border-y border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E] block mb-1">
                Authentic Remedial Items
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
                Astrology Store & Certified Gemstones
              </h2>
              <p className="text-xs text-neutral-600 mt-1">
                Government-certified untreated gemstones, energized Rudraksha malas, and gold-plated planetary yantras.
              </p>
            </div>
            <button
              onClick={() => {
                setCurrentTab('astro_store');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-semibold text-[#85420E] hover:underline cursor-pointer flex items-center gap-1 shrink-0"
            >
              <span>Explore Astrology Store ({astroProducts.length} items)</span>
              <span>→</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {astroProducts.slice(0, 3).map(prod => (
              <div 
                key={prod.id}
                onClick={() => setSelectedProduct(prod)}
                className="group rounded-2xl border border-neutral-200/80 bg-[#FAF8F5] p-4 flex flex-col justify-between hover:shadow-md hover:border-[#FFC43D] transition-all cursor-pointer"
              >
                <div>
                  <div className="relative aspect-square rounded-xl overflow-hidden mb-4 bg-white border border-neutral-100">
                    <ImageWithFallback
                      src={prod.photoUrl}
                      alt={prod.name}
                      fallbackTitle={prod.name}
                      fallbackCategory={prod.category}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {prod.isBestseller && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFC43D] text-[#29252A] shadow-xs">
                        Lab Certified
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">
                    {prod.category}
                  </span>
                  <h3 className="font-serif text-base font-medium text-neutral-900 mt-0.5 truncate">
                    {prod.name}
                  </h3>
                  <p className="text-xs text-neutral-500 line-clamp-2 mt-1">
                    {prod.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-200/80 flex items-center justify-between mt-3">
                  <div className="font-mono text-base font-bold text-neutral-900">
                    ₹{prod.price.toLocaleString()}
                  </div>
                  <span className="text-xs font-semibold text-[#85420E] group-hover:translate-x-1 transition-transform">
                    View Details →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. ABOUT THE ASTROLOGY SERVICE (Concise, configurable, ethics & no guaranteed claims) */}
      <section className="py-14 bg-[#FAF8F5] border-t border-neutral-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E]">
            About {BRAND_NAME} Astrology
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
            A Dignified Approach to Planetary Wisdom
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed text-balance">
            Our platform bridges rigorous Vedic Jyotish scholarship with modern psychological sensitivity. We view astrology not as an unalterable fate, but as a rich traditional framework for personal self-reflection, timing discernment, and inner balance.
          </p>

          <div className="p-4 rounded-xl bg-[#FFF6DF] border border-[#FFC43D]/40 text-xs text-neutral-700 max-w-2xl mx-auto mt-4 text-balance">
            <strong>Ethical Practice Mandate:</strong> Astrological consultations do not constitute medical, legal, or financial advice. We strictly prohibit fatalistic predictions, fear-based remedies, or unscientific claims of guaranteed outcomes.
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA BEFORE FOOTER */}
      <section className="py-14 lg:py-20 bg-gradient-to-br from-[#FFC43D] to-[#e6a81c] text-[#29252A]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight">
            Consult an Expert Astrologer Today
          </h2>
          <p className="text-xs sm:text-sm text-neutral-800 max-w-xl mx-auto leading-relaxed">
            Begin with a 2-minute simulated trial session. Explore birth chart transits, discuss auspicious timings, and receive thoughtful remedial insights.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => {
                setCurrentTab('astrologers');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-8 py-3.5 rounded-lg bg-[#29252A] text-white hover:bg-neutral-800 text-xs sm:text-sm font-bold tracking-wide transition-colors cursor-pointer shadow-lg"
            >
              Choose an Astrologer →
            </button>
            <button
              onClick={() => {
                setCurrentTab('live_sessions');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3.5 rounded-lg border border-neutral-800 hover:bg-amber-400 text-neutral-900 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              View Live Schedules
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
