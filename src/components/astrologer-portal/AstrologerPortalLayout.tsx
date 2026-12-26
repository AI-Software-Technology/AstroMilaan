import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  CalendarDays,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Radio,
  Settings,
  Star,
  UserRound,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAstrologerLive } from './AstrologerLiveContext';
import { AstrologerRoute } from '../../types';
import { ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface AstrologerPortalLayoutProps {
  children: React.ReactNode;
  activeRoute: AstrologerRoute;
}

export const AstrologerPortalLayout: React.FC<AstrologerPortalLayoutProps> = ({
  children,
  activeRoute,
}) => {
  const {
    navigateAstrologer,
    exitAstrologerPortal,
    activeConsultationSession,
  } = useApp();
  const { account, logout, toggleOnline } = useAstrologerLive();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const profile = account?.profile;
  const displayName = profile?.name || account?.loginId || 'Astrologer';
  const displayTitle = profile?.title || 'Vedic Astrologer';
  const isOnline = Boolean(profile?.isOnline);
  const pendingRequestsCount = 0;
  const activeConsultationsCount = 0;
  const unreadAstrologerNotificationsCount = 0;

  const handleLogout = () => {
    void (async () => {
      await logout();
      navigateAstrologer('/astrologer/login');
    })();
  };

  const navItems: {
    label: string;
    route: AstrologerRoute;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
  }[] = [
    { label: 'Dashboard', route: '/astrologer/dashboard', icon: LayoutDashboard },
    {
      label: 'Consultation Requests',
      route: '/astrologer/requests',
      icon: Inbox,
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
    },
    {
      label: 'My Consultations',
      route: '/astrologer/consultations',
      icon: CalendarDays,
      badge: activeConsultationsCount > 0 ? 'Active' : undefined,
    },
    { label: 'Astrologer Chats', route: '/astrologer/chats', icon: MessageSquare },
    { label: 'Live Sessions', route: '/astrologer/live-sessions', icon: Radio },
    { label: 'Availability & Schedule', route: '/astrologer/schedule', icon: CalendarClock },
    { label: 'My Profile', route: '/astrologer/profile', icon: UserRound },
    { label: 'Earnings & Reports', route: '/astrologer/earnings', icon: BarChart3 },
    {
      label: 'Notifications',
      route: '/astrologer/notifications',
      icon: Bell,
      badge: unreadAstrologerNotificationsCount > 0 ? unreadAstrologerNotificationsCount : undefined,
    },
    { label: 'Account / Settings', route: '/astrologer/settings', icon: Settings },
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
    <div className="min-h-screen bg-[#FAF3E3] text-[#29252A] flex flex-col font-sans selection:bg-[#FFF6DF] selection:text-[#85420E]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-xs border-b border-[#E8D0A3] shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Left: Mobile Drawer Button & Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 text-[#5C3008] hover:bg-[#FFF6DF] rounded-lg transition-colors cursor-pointer"
              aria-label="Toggle portal navigation"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('/astrologer/dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26] rounded-lg"
            >
              <img
                src={ASSETS.astrologyLogo}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
                }}
                alt="AstroMilaan Logo"
                className="h-9 w-auto object-contain shrink-0"
              />
              <div className="hidden sm:block border-l border-[#E6CFA0] pl-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#85420E] block leading-none">
                  Astrologer Portal
                </span>
                <span className="text-[11px] text-[#7A5B47] font-mono">{account?.loginId || 'Verified'}</span>
              </div>
            </button>
          </div>

          {/* Active Session Preview Timer */}
          {activeConsultationSession && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-rose-600" aria-hidden="true" />
              <span>Preview Session Active</span>
              <span className="font-mono font-bold tabular-nums">
                {formatTimer(activeConsultationSession.secondsElapsed)}
              </span>
              <button
                type="button"
                onClick={() => handleNavClick('/astrologer/consultations')}
                className="underline hover:text-rose-950 cursor-pointer ml-1 whitespace-nowrap"
              >
                Open →
              </button>
            </div>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void toggleOnline()}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-white text-[#5C3008] border-[#DFC48F] hover:bg-[#FFF6DF]'
              }`}
              title="Toggle your live availability status"
            >
              <span
                className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-600' : 'bg-neutral-400'}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('/astrologer/notifications')}
              className="relative p-2 text-[#5C3008] hover:bg-[#FFF6DF] rounded-lg transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {unreadAstrologerNotificationsCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#85420E] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadAstrologerNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('/astrologer/profile')}
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-[#FFF6DF] transition-colors cursor-pointer text-left"
              title="My Profile"
            >
              <ImageWithFallback
                src={profile?.photoUrl || ASSETS.astrologerPortraitVedic}
                alt={`Portrait of ${displayName}`}
                fallbackTitle={displayName}
                className="w-8 h-8 rounded-full object-cover border border-[#D99B26] shrink-0"
              />
              <div className="hidden xl:block leading-tight">
                <p className="text-xs font-semibold text-[#3D2E1E] truncate max-w-[130px]">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#85420E] inline-flex items-center gap-1 tabular-nums">
                  <Star className="w-3 h-3 fill-[#FFC43D] text-[#D99B26]" aria-hidden="true" />
                  {profile?.rating || 'New'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={exitAstrologerPortal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#5C3008] bg-white hover:bg-[#FFF6DF] border border-[#E6CFA0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Astrology Website</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#85420E]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        {/* Desktop Sidebar — All 11 Required Nav Items */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-22 bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-3 shadow-2xs space-y-2">
            <div className="p-3 rounded-xl bg-[#FFF6DF]/80 border border-[#E6C57E] text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#5C3008] truncate">{displayName}</span>
                <span className="text-[10px] uppercase font-bold text-emerald-800 shrink-0">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-[#6B4A35] truncate">{displayTitle}</p>
            </div>

            <nav aria-label="Astrologer Portal Navigation" className="space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer text-left ${
                      isActive
                        ? 'bg-[#FFC43D] text-[#29252A] font-bold shadow-2xs'
                        : 'text-[#4A3B2C] font-medium hover:bg-[#FFF6DF] hover:text-[#5C3008]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums shrink-0 ${
                          isActive
                            ? 'bg-[#5C3008] text-[#FFFDF9]'
                            : typeof item.badge === 'string'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-[#85420E] text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer text-left mt-2 border-t border-[#EFE1C6] pt-3"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-[#29252A]/40 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-[#FFFDF9] border-r border-[#E8D0A3] p-4 shadow-xl flex flex-col justify-between z-10 overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#EFE1C6]">
                  <div className="flex items-center gap-2">
                    <img
                      src={ASSETS.astrologyLogo}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
                      }}
                      alt="AstroMilaan Logo"
                      className="h-7 w-auto object-contain"
                    />
                    <span className="font-serif font-bold text-sm text-[#5C3008]">
                      Astrologer Portal
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-[#5C3008] hover:bg-[#FFF6DF] cursor-pointer"
                    aria-label="Close navigation"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav aria-label="Mobile Astrologer Portal Navigation" className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeRoute === item.route;
                    return (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => handleNavClick(item.route)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer text-left ${
                          isActive
                            ? 'bg-[#FFC43D] text-[#29252A] font-bold'
                            : 'text-[#4A3B2C] font-medium hover:bg-[#FFF6DF]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#85420E] text-white tabular-nums">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </nav>
              </div>

              <div className="pt-4 border-t border-[#EFE1C6]">
                <button
                  type="button"
                  onClick={exitAstrologerPortal}
                  className="w-full py-2.5 px-3 rounded-xl border border-[#DFC48F] bg-white hover:bg-[#FFF6DF] text-xs font-semibold text-[#5C3008] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Back to Astrology Website</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace Column */}
        <main className="flex-1 min-w-0 space-y-5">
          {children}
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#E8D0A3] bg-[#FFFDF9] py-5 text-xs text-[#7A5B47]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} AstroMilaan Astrologer Portal</p>
          <button
            type="button"
            onClick={exitAstrologerPortal}
            className="text-[#85420E] hover:underline font-semibold cursor-pointer"
          >
            Return to Astrology Website
          </button>
        </div>
      </footer>
    </div>
  );
};
