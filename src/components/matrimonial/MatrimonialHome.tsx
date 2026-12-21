import React from 'react';
import { useApp } from '../../context/AppContext';
import { MatchCard } from './MatchCard';
import { ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { BRAND_NAME } from '../common/Navbar';

export const MatrimonialHome: React.FC = () => {
  const { 
    profiles, 
    user, 
    setIsEditProfileOpen, 
    setIsVerificationModalOpen, 
    setCurrentTab,
    matrimonialReels,
    openReel,
    successStories,
    products,
    setSelectedProduct
  } = useApp();

  // Limit profile teaser to 3 curated profiles (NO full search or filter controls on Home)
  const previewProfiles = profiles.slice(0, 3);

  // Filter only partner gifts for the Gifts Store preview
  const giftProducts = products.filter(p => p.storeType === 'gifts').slice(0, 3);

  const navigateToMatches = () => {
    setCurrentTab('matches');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full bg-[#FAF9F8]">
      
      {/* 1. HERO BANNER: Left text & CTAs, Right high-quality couple image */}
      <section className="relative overflow-hidden bg-white border-b border-rose-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left: Short welcoming headline, supporting text, and clear buttons */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#BB0647] tracking-wider uppercase">
                <span>{BRAND_NAME} Matrimonial</span>
                <span aria-hidden="true">·</span>
                <span>Welcome back, {user.fullName.split(' ')[0]}</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-neutral-900 tracking-tight leading-[1.15]">
                Find Your Life Partner with Intentional Values
              </h1>

              <p className="text-sm sm:text-base text-neutral-600 max-w-xl leading-relaxed">
                A thoughtful, dignified matchmaking space for verified adults seeking long-term companionship. Discover shared cultural affinities, double-opt-in connection requests, and encrypted 2-minute trial calls.
              </p>

              {/* Action Buttons: Stack nicely on mobile */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <button
                  onClick={() => setIsEditProfileOpen(true)}
                  className="px-7 py-3.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs sm:text-sm font-semibold tracking-wide transition-colors cursor-pointer shadow-xs text-center"
                >
                  Create Your Profile →
                </button>
                <button
                  onClick={navigateToMatches}
                  className="px-7 py-3.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer text-center"
                >
                  Explore Matches
                </button>
              </div>

              {/* Quick Trust Highlights */}
              <div className="pt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-500">
                <span className="flex items-center gap-1.5 text-neutral-700">
                  <span className="text-[#BB0647] font-bold">✓</span>
                  Verified Adult Profiles
                </span>
                <span aria-hidden="true" className="text-neutral-300">·</span>
                <span className="flex items-center gap-1.5 text-neutral-700">
                  <span className="text-[#BB0647] font-bold">✓</span>
                  Double-Opt-In Contact Protection
                </span>
                <span aria-hidden="true" className="text-neutral-300">·</span>
                <span className="flex items-center gap-1.5 text-neutral-700">
                  <span className="text-[#BB0647] font-bold">✓</span>
                  2-Minute Trial Calls
                </span>
              </div>
            </div>

            {/* Right: Attractive, high-quality partner/couple image */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-4/3 sm:aspect-16/11 rounded-2xl overflow-hidden shadow-xl border-2 border-rose-100 bg-[#FCE5ED]/30">
                <ImageWithFallback
                  src={ASSETS.matrimonialHero}
                  alt="Two fictional adults sharing a warm, joyful conversation in a modern botanical conservatory"
                  fallbackTitle="Matrimonial Matchmaking"
                  fallbackCategory="Life Partner Search"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-rose-200 tracking-wide">Intentional Companionship</span>
                    <span className="bg-[#E90058] text-white px-2 py-0.5 rounded text-[10px] font-bold">Verified Members</span>
                  </div>
                  <p className="text-[11px] text-neutral-200">
                    Thoughtful life partner discovery grounded in mutual respect and cultural resonance.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. SHORT TRUST & PRIVACY STRIP */}
      <section className="border-b border-rose-100/80 bg-[#FFFDFE] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-neutral-700">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#BB0647] flex items-center justify-center shrink-0 font-bold">
                🔒
              </div>
              <div>
                <strong className="text-neutral-900 block font-medium">Double-Opt-In Privacy</strong>
                <p className="text-neutral-500 mt-0.5 leading-relaxed">
                  Personal phone numbers and contact details remain masked until both adults mutually accept a connection request.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#BB0647] flex items-center justify-center shrink-0 font-bold">
                ✓
              </div>
              <div>
                <strong className="text-neutral-900 block font-medium">Identity Verification Architecture</strong>
                <p className="text-neutral-500 mt-0.5 leading-relaxed">
                  Profiles undergo document inspection and liveness checks (demonstrated safely in our interactive verification flow).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#BB0647] flex items-center justify-center shrink-0 font-bold">
                🛡
              </div>
              <div>
                <strong className="text-neutral-900 block font-medium">Immediate Block & Report Controls</strong>
                <p className="text-neutral-500 mt-0.5 leading-relaxed">
                  Respectful conduct is strictly enforced. Any profile or conversation can be immediately muted, blocked, or reported 24/7.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS IN A FEW CLEAR STEPS */}
      <section className="bg-white border-b border-rose-100 py-14 lg:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Respectful Discovery Journey
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              How the Connection Process Works
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              We uphold complete dignity at every touchpoint. A connection is established only after mutual consent.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            <div className="bg-[#FAF9F8] rounded-xl border border-neutral-200/80 p-5 space-y-2">
              <span className="w-7 h-7 rounded-full bg-[#FCE5ED] text-[#BB0647] flex items-center justify-center font-bold text-xs">
                1
              </span>
              <h3 className="font-serif text-base font-semibold text-neutral-900">
                Create Your Profile
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Add genuine lifestyle habits, education, family values, and partner preferences.
              </p>
            </div>

            <div className="bg-[#FAF9F8] rounded-xl border border-neutral-200/80 p-5 space-y-2">
              <span className="w-7 h-7 rounded-full bg-[#FCE5ED] text-[#BB0647] flex items-center justify-center font-bold text-xs">
                2
              </span>
              <h3 className="font-serif text-base font-semibold text-neutral-900">
                Explore Matches
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Browse curated adult profiles with verified background badges and compatibility insights.
              </p>
            </div>

            <div className="bg-[#FAF9F8] rounded-xl border border-neutral-200/80 p-5 space-y-2">
              <span className="w-7 h-7 rounded-full bg-[#FCE5ED] text-[#BB0647] flex items-center justify-center font-bold text-xs">
                3
              </span>
              <h3 className="font-serif text-base font-semibold text-neutral-900">
                Send Request
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Express interest respectfully. Your private contact details remain protected and hidden.
              </p>
            </div>

            <div className="bg-[#FAF9F8] rounded-xl border border-neutral-200/80 p-5 space-y-2">
              <span className="w-7 h-7 rounded-full bg-[#FCE5ED] text-[#BB0647] flex items-center justify-center font-bold text-xs">
                4
              </span>
              <h3 className="font-serif text-base font-semibold text-neutral-900">
                Recipient Accepts
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Both individuals must independently agree before any private contact channels open.
              </p>
            </div>

            <div className="bg-[#FAF9F8] rounded-xl border border-[#BB0647]/30 bg-[#FCE5ED]/30 p-5 space-y-2">
              <span className="w-7 h-7 rounded-full bg-[#E90058] text-white flex items-center justify-center font-bold text-xs">
                5
              </span>
              <h3 className="font-serif text-base font-semibold text-[#BB0647]">
                Connect & Converse
              </h3>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Enjoy encrypted Matrimonial Chats and 2-minute trial audio/video calls in a secure environment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. REELS / SHORT VIDEOS PREVIEW SECTION */}
      <section className="py-14 lg:py-18 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647] block mb-1">
              Short Video Perspectives (Demo)
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              Relationship Guidance & Profile Insights
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Bite-sized advice from relationship counselors, matchmakers, and modern couples. Tap to view full vertical reel.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {matrimonialReels.map(reel => (
            <div 
              key={reel.id}
              onClick={() => openReel(reel)}
              className="group cursor-pointer rounded-2xl overflow-hidden border border-neutral-200/90 bg-white flex flex-col justify-between hover:shadow-lg hover:border-rose-300 transition-all duration-300"
            >
              {/* 9:16 Thumbnail Container */}
              <div className="relative aspect-9/16 w-full overflow-hidden bg-neutral-900">
                <ImageWithFallback
                  src={reel.thumbnailUrl}
                  alt={reel.title}
                  fallbackTitle={reel.title}
                  fallbackCategory={reel.topic}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                
                {/* Duration Badge */}
                <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">
                  {reel.duration}
                </span>

                {/* Play Button Icon */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-white/80 group-hover:bg-[#E90058] group-hover:text-white text-neutral-900 flex items-center justify-center shadow-md transition-colors">
                    <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>

                {/* Text Info Overlay */}
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span className="text-[10px] font-semibold text-rose-300 block uppercase tracking-wider">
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

      {/* 5. SUCCESS STORIES */}
      <section className="bg-white border-y border-rose-100 py-14 lg:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Sample Matchmaking Journeys
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              Celebrated Partnerships
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500">
              Every story below is an <strong>Illustrative Demo Story</strong> created for prototype demonstration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {successStories.map(story => (
              <div 
                key={story.id}
                className="rounded-2xl border border-rose-200/80 bg-[#FAF9F8] p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-center shadow-2xs"
              >
                <div className="w-full sm:w-44 aspect-square rounded-xl overflow-hidden shrink-0 border border-rose-100 bg-white">
                  <ImageWithFallback
                    src={story.image}
                    alt={story.coupleNames}
                    fallbackTitle={story.coupleNames}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#BB0647]">{story.coupleNames}</span>
                    <span className="text-neutral-300">·</span>
                    <span className="text-xs text-neutral-500">{story.location}</span>
                  </div>

                  <p className="font-serif text-base italic text-neutral-800 leading-snug">
                    "{story.storyQuote}"
                  </p>

                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {story.fullStory}
                  </p>

                  <div className="pt-1 flex items-center justify-between text-[11px] text-neutral-400">
                    <span>{story.milestoneDate}</span>
                    <span className="text-[#BB0647] font-medium">Illustrative Demo Story</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. SMALL CLEARLY LABELLED PROFILE TEASER (Limit to 3 preview cards, with a prominent button to open Discover Matches; NO search or filter controls) */}
      <section className="py-14 lg:py-18 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#BB0647] mb-1">
              <span>Member Profiles Teaser</span>
              <span aria-hidden="true">·</span>
              <span className="text-neutral-500 font-normal">Sample Preview</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              Suggested Connections Preview
            </h2>
            <p className="text-xs text-neutral-500 mt-1 max-w-xl">
              A brief preview of curated adult profiles. To access full search, comprehensive preference filters, and all verified matches, open the dedicated Discover Matches page.
            </p>
          </div>

          <button
            onClick={navigateToMatches}
            className="px-5 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            Explore All Matches ({profiles.length}) →
          </button>
        </div>

        {/* Small 3-card preview grid only */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {previewProfiles.map(profile => (
            <MatchCard key={profile.id} profile={profile} />
          ))}
        </div>

        {/* Bottom Navigation Callout */}
        <div className="mt-8 pt-6 border-t border-neutral-200/80 text-center">
          <button
            onClick={navigateToMatches}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#BB0647] hover:underline cursor-pointer"
          >
            <span>Looking for specific locations, diets, or professions? Browse our full Discover Matches directory</span>
            <span>→</span>
          </button>
        </div>
      </section>

      {/* 7. GIFTS STORE PREVIEW */}
      <section className="bg-white border-y border-rose-100 py-14 lg:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647] block mb-1">
                Partner Gifts Collection
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
                Celebrate Milestone Conversations
              </h2>
              <p className="text-xs text-neutral-600 mt-1">
                Surprise connected partners with hand-crafted bouquets, Belgian chocolate hampers, and keepsake jewelry.
              </p>
            </div>
            <button
              onClick={() => {
                setCurrentTab('gifts');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-semibold text-[#BB0647] hover:underline cursor-pointer flex items-center gap-1 shrink-0"
            >
              <span>Explore All Gifts ({products.filter(p => p.storeType === 'gifts').length} items)</span>
              <span>→</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {giftProducts.map(prod => (
              <div 
                key={prod.id}
                onClick={() => setSelectedProduct(prod)}
                className="group rounded-2xl border border-neutral-200/80 bg-[#FAF9F8] p-4 flex flex-col justify-between hover:shadow-md hover:border-rose-300 transition-all cursor-pointer"
              >
                <div>
                  <div className="relative aspect-square rounded-xl overflow-hidden mb-3 bg-white border border-neutral-100">
                    <ImageWithFallback
                      src={prod.photoUrl}
                      alt={prod.name}
                      fallbackTitle={prod.name}
                      fallbackCategory={prod.category}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {prod.isBestseller && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-bold bg-[#E90058] text-white shadow-2xs">
                        Bestseller
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#BB0647]">
                    {prod.category}
                  </span>
                  <h3 className="font-serif text-sm font-medium text-neutral-900 mt-0.5 truncate">
                    {prod.name}
                  </h3>
                  <p className="text-xs text-neutral-500 line-clamp-2 mt-1">
                    {prod.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-200/80 flex items-center justify-between mt-3">
                  <div className="font-mono text-sm font-bold text-neutral-900">
                    ₹{prod.price.toLocaleString()}
                  </div>
                  <span className="text-xs font-semibold text-[#BB0647] group-hover:translate-x-1 transition-transform">
                    View Gift →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. SAFETY AND PRIVACY SECTION */}
      <section className="py-14 lg:py-18 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          
          <div className="space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Safety Constitution
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 leading-snug">
              Transparent Identity Verification & Privacy (Demo Mode)
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Intentional matchmaking requires genuine accountability. Our platform models an end-to-end verification journey where adults verify official identification and undergo selfie liveness checks without risking privacy.
            </p>
            
            <div className="space-y-3 pt-2 text-xs text-neutral-700">
              <div className="flex items-start gap-2.5">
                <span className="text-[#BB0647] font-bold">✓</span>
                <div>
                  <strong>India Document Flow:</strong> Simulation of official Aadhaar verification with user consent and masked identifiers.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="text-[#BB0647] font-bold">✓</span>
                <div>
                  <strong>International Flow:</strong> Supports Passport, National ID, or Driving License format inspection.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="text-[#BB0647] font-bold">✓</span>
                <div>
                  <strong>Simulated Safety Invariant:</strong> No real Aadhaar or passport numbers are collected or stored in this demo prototype.
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setIsVerificationModalOpen(true)}
                className="px-5 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Explore Verification Demo →
              </button>
            </div>
          </div>

          {/* Privacy Architecture Visual Card */}
          <div className="rounded-2xl border border-rose-200/80 bg-white p-6 sm:p-8 space-y-4 shadow-2xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Data Protection Protocol
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-medium text-neutral-900">
              How Your Privacy Is Safeguarded
            </h3>
            
            <ul className="space-y-3 text-xs text-neutral-600">
              <li className="p-3 bg-[#FAF9F8] rounded-lg border border-neutral-200/60 flex items-start gap-2.5">
                <span className="text-rose-500 font-bold">•</span>
                <span><strong>Zero Unsolicited Contact:</strong> Only users you mutually approve may send messages or initiate call trials.</span>
              </li>
              <li className="p-3 bg-[#FAF9F8] rounded-lg border border-neutral-200/60 flex items-start gap-2.5">
                <span className="text-rose-500 font-bold">•</span>
                <span><strong>Encrypted 2-Minute Calling:</strong> Test demeanor and conversational comfort without revealing private SIM numbers.</span>
              </li>
              <li className="p-3 bg-[#FAF9F8] rounded-lg border border-neutral-200/60 flex items-start gap-2.5">
                <span className="text-rose-500 font-bold">•</span>
                <span><strong>Full Visibility Control:</strong> Hide your profile from general discovery anytime from your Account dashboard.</span>
              </li>
            </ul>
          </div>

        </div>
      </section>

      {/* 9. SHORT ABOUT US SECTION */}
      <section className="bg-white border-t border-rose-100 py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            About {BRAND_NAME}
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
            Fostering Intentional Partnerships for the Modern Era
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed text-balance">
            {BRAND_NAME} was conceived as a tranquil, respectful alternative to rushed superficial dating apps. By harmonizing cultural traditions, transparent lifestyle preferences, and genuine identity safeguards, we empower adults to find meaningful life companions with confidence.
          </p>
          <div className="flex justify-center gap-6 text-xs text-neutral-500 pt-2">
            <span>Founded on Respect</span>
            <span aria-hidden="true">·</span>
            <span>Family-Inclusive Invariants</span>
            <span aria-hidden="true">·</span>
            <span>Double-Opt-In Security</span>
          </div>
        </div>
      </section>

      {/* 10. FINAL "CREATE YOUR PROFILE" CALL TO ACTION */}
      <section className="py-14 lg:py-20 bg-gradient-to-br from-[#E90058] to-[#BB0647] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight">
            Begin Your Life-Partner Discovery Today
          </h2>
          <p className="text-xs sm:text-sm text-rose-100 max-w-xl mx-auto leading-relaxed">
            Create your personalized profile in less than three minutes and explore curated adult matches with verified credentials.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => setIsEditProfileOpen(true)}
              className="px-8 py-3.5 rounded-lg bg-white text-[#BB0647] hover:bg-rose-50 text-xs sm:text-sm font-bold tracking-wide transition-colors cursor-pointer shadow-lg"
            >
              Create Your Profile Now →
            </button>
            <button
              onClick={navigateToMatches}
              className="px-6 py-3.5 rounded-lg border border-white/40 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Explore Matches
            </button>
          </div>
        </div>
      </section>

    </div>
  );
};
