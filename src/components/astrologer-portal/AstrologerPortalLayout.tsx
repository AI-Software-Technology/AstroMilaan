import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AstrologerRoute } from '../../types';
import { ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface AstrologerPortalLayoutProps {
  children: React.ReactNode;
  activeRoute: AstrologerRoute;
}

export const AstrologerPortalLayout: React.FC<AstrologerPortalLayoutProps> = ({
  children,
  activeRoute
}) => {
  const {
    currentAstrologer,
    isAstrologerOnline,
    toggleAstrologerAvailability,
    navigateAstrologer,
    exitAstrologerPortal,
    astrologerLogout,
    unreadAstrologerNotificationsCount,
    consultations,
    activeConsultationSession
  } = useApp();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const pendingRequestsCount = consultations.filter(c => c.status === 'requested').length;
  const activeConsultationsCount = consultations.filter(c => c.status === 'in_progress').length;

  const navItems: { label: string; route: AstrologerRoute; icon: string; badge?: number | string }[] = [
    { label: 'Dashboard', route: '/astrologer/dashboard', icon: '✦' },
    { 
      label: 'Consultation Requests', 
      route: '/astrologer/requests', 
      icon: '📥', 
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined 
    },
    { 
      label: 'My Consultations', 
      route: '/astrologer/consultations', 
      icon: '📅',
      badge: activeConsultationsCount > 0 ? 'Active' : undefined
    },
    { label: 'Astrologer Chats', route: '/astrologer/chats', icon: '💬' },
    { label: 'Live Sessions', route: '/astrologer/live-sessions', icon: '📡' },
    { label: 'Availability & Schedule', route: '/astrologer/schedule', icon: '⏰' },
    { label: 'My Profile', route: '/astrologer/profile', icon: '👤' },
    { label: 'Earnings & Reports', route: '/astrologer/earnings', icon: '📊' },
    { 
      label: 'Notifications', 
      route: '/astrologer/notifications', 
      icon: '🔔', 
      badge: unreadAstrologerNotificationsCount > 0 ? unreadAstrologerNotificationsCount : undefined 
    },
    { label: 'Account & Settings', route: '/astrologer/settings', icon: '⚙️' },
  ];

  const handleNavClick = (route: AstrologerRoute) => {
    navigateAstrologer(route);
    setIsMobileMenuOpen(false);
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#29252A] flex flex-col font-sans selection:bg-[#FFF6DF] selection:text-[#85420E]">
      
      {/* Astrologer Top Application Bar */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9] border-b border-[#FFE5A3] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Left: Mobile Toggle & Brand */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-neutral-600 hover:text-neutral-900 rounded-lg hover:bg-[#FFF6DF] transition-colors cursor-pointer"
              aria-label="Toggle navigation drawer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>

            <button
              onClick={() => handleNavClick('/astrologer/dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-hidden"
            >
              <img
                src={ASSETS.astrologyLogo}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
                }}
                alt="Astrology Logo"
                className="h-9 w-auto object-contain"
              />
              <div className="hidden sm:block border-l border-amber-300 pl-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#85420E] block leading-none">
                  Astrologer Portal
                </span>
                <span className="text-[10px] text-neutral-500 font-medium">Practitioner Suite</span>
              </div>
            </button>
          </div>

          {/* Center: Active Session Alert Ticker (if any) */}
          {activeConsultationSession && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium animate-pulse">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
              <span>Live Consultation in Progress</span>
              <span className="font-mono font-bold">{formatTimer(activeConsultationSession.secondsElapsed)}</span>
              <button
                onClick={() => handleNavClick('/astrologer/consultations')}
                className="underline hover:text-rose-900 cursor-pointer ml-1"
              >
                View Session →
              </button>
            </div>
          )}

          {/* Right: Availability Toggle, Notifications, Profile & Exit */}
          <div className="flex items-center gap-3">
            
            {/* Quick Online Status Toggle */}
            <button
              onClick={toggleAstrologerAvailability}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                isAstrologerOnline
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-neutral-100 text-neutral-600 border-neutral-300 hover:bg-neutral-200'
              }`}
              title="Click to toggle client instant consultation availability"
            >
              <span className={`w-2 h-2 rounded-full ${isAstrologerOnline ? 'bg-emerald-500' : 'bg-neutral-400'}`} />
              <span className="hidden sm:inline">{isAstrologerOnline ? 'Accepting Inquiries' : 'Away / Offline'}</span>
              <span className="sm:hidden">{isAstrologerOnline ? 'Online' : 'Away'}</span>
            </button>

            {/* Notifications Button */}
            <button
              onClick={() => handleNavClick('/astrologer/notifications')}
              className="relative p-2 text-neutral-600 hover:text-[#85420E] rounded-lg hover:bg-[#FFF6DF] transition-colors cursor-pointer"
              aria-label="View Astrologer Notifications"
              title="Notifications"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {unreadAstrologerNotificationsCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#E90058] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadAstrologerNotificationsCount}
                </span>
              )}
            </button>

            {/* Practitioner Mini Avatar */}
            <button
              onClick={() => handleNavClick('/astrologer/profile')}
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-[#FFF6DF] transition-colors cursor-pointer text-left"
              title="View & Edit Profile"
            >
              <ImageWithFallback
                src={currentAstrologer.photoUrl || ASSETS.astrologerPortraitVedic}
                alt={`Portrait of ${currentAstrologer.name}`}
                fallbackTitle={currentAstrologer.name}
                className="w-8 h-8 rounded-full object-cover border border-[#FFC43D] shrink-0"
              />
              <div className="hidden lg:block leading-tight">
                <p className="text-xs font-semibold text-neutral-900 truncate max-w-[120px]">{currentAstrologer.name}</p>
                <p className="text-[10px] text-amber-700">★ {currentAstrologer.rating || 4.9}</p>
              </div>
            </button>

            {/* Return to Customer Platform */}
            <button
              onClick={exitAstrologerPortal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 border border-neutral-200 transition-colors cursor-pointer"
              title="Return to Customer Website"
            >
              <span>Customer Website</span>
              <span className="text-neutral-400">↗</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Body with Sidebar + Content */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-24 bg-white rounded-2xl border border-amber-200/80 p-3 shadow-xs space-y-1">
            
            {/* Practitioner Status Card */}
            <div className="p-3 mb-2 rounded-xl bg-[#FFF6DF]/60 border border-[#FFC43D]/40 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#85420E]">Practitioner Account</span>
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Approved
                </span>
              </div>
              <p className="text-[11px] text-neutral-600 truncate">{currentAstrologer.title}</p>
              <div className="pt-1 flex items-center justify-between text-[11px] text-neutral-500 border-t border-amber-200/60">
                <span>Total Consults:</span>
                <strong className="text-neutral-900">{currentAstrologer.consultationsCount || 5200}+</strong>
              </div>
            </div>

            {/* Navigation links */}
            <nav className="space-y-0.5">
              {navItems.map(item => {
                const isActive = activeRoute === item.route;
                return (
                  <button
                    key={item.route}
                    onClick={() => handleNavClick(item.route)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer text-left ${
                      isActive
                        ? 'bg-[#FFC43D] text-[#29252A] font-semibold shadow-2xs'
                        : 'text-neutral-700 hover:bg-[#FFF6DF]/70 hover:text-[#85420E]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm shrink-0">{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                    {item.badge !== undefined && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        isActive 
                          ? 'bg-neutral-900 text-white' 
                          : typeof item.badge === 'string'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-[#E90058] text-white'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Quick Logout Button */}
            <div className="pt-3 mt-3 border-t border-neutral-100">
              <button
                onClick={astrologerLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer text-left"
              >
                <span>🚪</span>
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Navigation Drawer / Modal */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div 
              className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-72 bg-white p-4 shadow-xl flex flex-col justify-between z-10 animate-in slide-in-from-left duration-200">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <img
                      src={ASSETS.astrologyLogo}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
                      }}
                      alt="Logo"
                      className="h-7 w-auto object-contain"
                    />
                    <span className="font-serif font-bold text-sm text-[#85420E]">Astrologer Portal</span>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <nav className="space-y-1">
                  {navItems.map(item => {
                    const isActive = activeRoute === item.route;
                    return (
                      <button
                        key={item.route}
                        onClick={() => handleNavClick(item.route)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                          isActive
                            ? 'bg-[#FFC43D] text-[#29252A] font-semibold'
                            : 'text-neutral-700 hover:bg-amber-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span>{item.icon}</span>
                          <span>{item.label}</span>
                        </div>
                        {item.badge !== undefined && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#E90058] text-white">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-neutral-100 space-y-2">
                <button
                  onClick={exitAstrologerPortal}
                  className="w-full py-2 px-3 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Customer Website</span>
                  <span>↗</span>
                </button>
                <button
                  onClick={astrologerLogout}
                  className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>

      {/* Minimal Portal Footer */}
      <footer className="mt-auto border-t border-[#FFE5A3] bg-[#FFFDF9] py-6 text-xs text-neutral-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Astrologer Practitioner Portal · Demo Environment</p>
          <div className="flex items-center gap-4 text-[11px]">
            <button onClick={() => handleNavClick('/astrologer/settings')} className="hover:text-[#85420E] transition-colors cursor-pointer">
              Scholar Help & Guidelines
            </button>
            <span aria-hidden="true">·</span>
            <span className="hover:text-[#85420E]">Practitioner Terms</span>
            <span aria-hidden="true">·</span>
            <button onClick={exitAstrologerPortal} className="text-[#85420E] hover:underline font-medium cursor-pointer">
              Return to Customer Website
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
};
