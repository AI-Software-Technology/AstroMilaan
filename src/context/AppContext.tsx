import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  NavigationTab, 
  AccountSubTab, 
  AstroAccountSubTab,
  MatrimonialProfile, 
  Product, 
  CartItem, 
  Order, 
  CustomerUser, 
  CallLog,
  CallingPackage,
  ConnectionMembership,
  Astrologer,
  ConsultationRecord,
  LiveStreamSession,
  AstrologyPackage,
  PartnerConversation,
  PartnerChatMessage,
  AstrologerConversation,
  AstrologerChatMessage,
  ReelItem,
  SuccessStory,
  UserRole,
  AstrologerUser,
  AstrologerRoute,
  AstrologerNotification,
  AstrologerEarningRecord,
  AstrologerApprovalStatus,
  AstroSubPageItem,
  ConsultationModeFilter,
  HoroscopePeriod,
  HoroscopeDayVariant,
  ZodiacSignSlug,
  HoroscopeRouteState,
  ConsultationMode,
  WalletEligibilityResult,
} from '../types';
import { 
  INITIAL_PROFILES, 
  INITIAL_PRODUCTS, 
  INITIAL_USER, 
  INITIAL_CALL_LOGS,
  INITIAL_ASTROLOGERS,
  INITIAL_LIVE_SESSIONS,
  INITIAL_CONSULTATIONS,
  ASTROLOGY_PACKAGES,
  INITIAL_MATRIMONIAL_CONVERSATIONS,
  INITIAL_ASTROLOGER_CONVERSATIONS,
  INITIAL_MATRIMONIAL_REELS,
  INITIAL_ASTROLOGY_REELS,
  DEMO_SUCCESS_STORIES,
  INITIAL_ORDERS,
  INITIAL_ASTRO_ORDERS,
  INITIAL_ASTROLOGER_USER,
  DEMO_PENDING_APPLICANT,
  INITIAL_ASTROLOGER_NOTIFICATIONS,
  INITIAL_ASTROLOGER_EARNINGS,
  ASSETS
} from '../data/mockData';
import { getAstroSubPageBySlug } from '../data/astrologyNavData';
import { isValidZodiacSign } from '../data/horoscopeData';
import {
  CompatibilityRouteState,
  DEFAULT_COMPATIBILITY_ROUTE,
  parseCompatibilityPath,
} from '../data/zodiacCompatibilityData';
import {
  TarotRouteState,
  DEFAULT_TAROT_ROUTE,
  parseTarotPath,
} from '../data/tarotCardData';
import {
  PartnerBirthInput,
  VedicCompatibilityInsightsReport,
} from '../utils/vedicCompatibilityInsights';
import { apiService, SafeCustomerProfile } from '../services/apiService';

const DEFAULT_HOROSCOPE_ROUTE: HoroscopeRouteState = {
  isActive: false,
  viewMode: 'reading',
  period: 'daily',
  dayVariant: 'today',
  sign: 'aries',
  offset: 0
};

export function parseHoroscopeUrlState(pathname: string, search = ''): HoroscopeRouteState {
  if (!pathname.startsWith('/astrology/horoscope')) {
    return DEFAULT_HOROSCOPE_ROUTE;
  }

  const segments = pathname
    .replace(/^\/astrology\/horoscope\/?/, '')
    .split('/')
    .filter(Boolean);

  const params = new URLSearchParams(search);
  const dayParam = params.get('day');
  const offsetParam = params.get('offset');
  const parsedOffset = offsetParam !== null && !Number.isNaN(Number(offsetParam)) ? Number(offsetParam) : 0;

  let viewMode: 'reading' | 'signs' = 'reading';
  let period: HoroscopePeriod = 'daily';
  let dayVariant: HoroscopeDayVariant = 'today';
  let sign: ZodiacSignSlug = 'aries';
  let offset = parsedOffset;

  const seg0 = segments[0]?.toLowerCase();
  const seg1 = segments[1]?.toLowerCase();

  if (seg0 === 'signs') {
    viewMode = 'signs';
    const signParam = params.get('sign')?.toLowerCase();
    if (isValidZodiacSign(signParam)) {
      sign = signParam;
    }
  } else if (seg0 === 'tomorrow' || seg0 === 'tomorrows-horoscope') {
    period = 'daily';
    dayVariant = 'tomorrow';
    offset = offsetParam !== null ? parsedOffset : 1;
    if (isValidZodiacSign(seg1)) {
      sign = seg1;
    }
  } else if (seg0 === 'yesterday' || seg0 === 'yesterdays-horoscope') {
    period = 'daily';
    dayVariant = 'yesterday';
    offset = offsetParam !== null ? parsedOffset : -1;
    if (isValidZodiacSign(seg1)) {
      sign = seg1;
    }
  } else if (seg0 === 'daily' || seg0 === 'weekly' || seg0 === 'monthly' || seg0 === 'yearly') {
    period = seg0;
    if (isValidZodiacSign(seg1)) {
      sign = seg1;
    }
  } else if (isValidZodiacSign(seg0)) {
    sign = seg0;
  }

  if (period === 'daily' && seg0 !== 'tomorrow' && seg0 !== 'yesterday') {
    if (dayParam === 'tomorrow') {
      dayVariant = 'tomorrow';
      if (offsetParam === null) offset = 1;
    } else if (dayParam === 'yesterday') {
      dayVariant = 'yesterday';
      if (offsetParam === null) offset = -1;
    } else if (offset === 1) {
      dayVariant = 'tomorrow';
    } else if (offset === -1) {
      dayVariant = 'yesterday';
    } else {
      dayVariant = 'today';
    }
  }

  const dateParam = params.get('date') || undefined;

  return {
    isActive: true,
    viewMode,
    period,
    dayVariant,
    sign,
    offset,
    ...(dateParam ? { dateParam } : {})
  };
}

export function buildHoroscopeUrl(state: HoroscopeRouteState): string {
  if (state.viewMode === 'signs') {
    const query = state.sign !== 'aries' ? `?sign=${state.sign}` : '';
    return `/astrology/horoscope/signs${query}`;
  }

  const params = new URLSearchParams();
  let basePath = `/astrology/horoscope/${state.period}/${state.sign}`;

  if (state.period === 'daily') {
    if (state.dayVariant === 'tomorrow') {
      basePath = `/astrology/horoscope/tomorrow/${state.sign}`;
      if (state.offset !== 1 && state.offset !== 0) {
        params.set('offset', String(state.offset));
      }
    } else if (state.dayVariant === 'yesterday') {
      basePath = `/astrology/horoscope/yesterday/${state.sign}`;
      if (state.offset !== -1 && state.offset !== 0) {
        params.set('offset', String(state.offset));
      }
    } else if (state.offset !== 0) {
      params.set('offset', String(state.offset));
    }
    if (state.dateParam) {
      params.set('date', state.dateParam);
    }
  } else if (state.offset !== 0) {
    params.set('offset', String(state.offset));
  }

  const qs = params.toString();
  return `${basePath}${qs ? `?${qs}` : ''}`;
}

export function parseAstroServiceUrl(pathname: string): AstroSubPageItem | null {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  if (normalized === '/astrology/kundli-matching' || normalized === '/kundli-matching') {
    return getAstroSubPageBySlug('kundli-matching') || null;
  }
  if (normalized === '/astrology/free-kundli' || normalized === '/free-kundli') {
    return getAstroSubPageBySlug('free-kundli') || null;
  }
  if (!normalized.startsWith('/astrology/services/')) {
    return null;
  }
  const slug = normalized.replace(/^\/astrology\/services\/?/, '').split('/')[0]?.toLowerCase();
  if (!slug) return null;
  return getAstroSubPageBySlug(slug) || null;
}

const PUBLIC_TAB_TO_URL: Partial<Record<NavigationTab, string>> = {
  landing: '/',
  matrimonial: '/matrimonial',
  astrology: '/astrology',
  astro_home: '/astrology',
  astrologers: '/astrology/astrologers',
  live_sessions: '/astrology/live',
  astro_store: '/astrology/store',
  gifts: '/gifts',
  games: '/astrology/games',
  astrology_chats: '/astrology/chats',
  my_consultations: '/astrology/my-consultations',
  astro_account: '/astrology/account',
};

function parseDirectPublicTabFromUrl(pathname: string): NavigationTab | null {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (/^\/(astrology\/)?astrologers\/[^/]+$/.test(normalized)) {
    return 'astrologers';
  }
  switch (normalized) {
    case '/astrology':
    case '/astrology/login':
    case '/astrology/signup':
    case '/register':
    case '/login':
    case '/dashboard':
      return 'astro_home';
    case '/astrology/account':
    case '/astrology/dashboard':
      return 'astro_account';
    case '/astrology/my-consultations':
      return 'my_consultations';
    case '/astrology/chats':
      return 'astrology_chats';
    case '/matrimonial':
      return 'matrimonial';
    case '/astrology/astrologers':
    case '/astrologers':
    case '/chat-with-astrologer':
      return 'astrologers';
    case '/astrology/live':
      return 'live_sessions';
    case '/astrology/store':
      return 'astro_store';
    case '/gifts':
      return 'gifts';
    default:
      return null;
  }
}

export function parseAstrologerProfileIdFromUrl(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, '');
  const match = normalized.match(/^\/(?:astrology\/)?astrologers\/([^/]+)$/i);
  return match ? decodeURIComponent(match[1]) : null;
}

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface PartnerCallState {
  isOpen: boolean;
  profile: MatrimonialProfile;
  callType: 'audio' | 'video';
  isTrial: boolean;
  secondsLeft: number; // 120s trial
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeakerOn: boolean;
  isFacingFront: boolean;
  status: 'ringing' | 'connected' | 'trial_ended';
}

export interface AstroTrialSessionState {
  isOpen: boolean;
  astrologer: Astrologer;
  type: 'chat' | 'audio' | 'video';
  secondsLeft: number;
  isTrialExpired: boolean;
  status: 'connecting' | 'active' | 'ended';
  activePackage?: AstrologyPackage;
  isPaidWalletVerified?: boolean;
}

interface AppContextType {
  // Navigation
  currentTab: NavigationTab;
  setCurrentTab: (tab: NavigationTab) => void;
  accountSubTab: AccountSubTab;
  setAccountSubTab: (subTab: AccountSubTab) => void;
  astroAccountSubTab: AstroAccountSubTab;
  setAstroAccountSubTab: (subTab: AstroAccountSubTab) => void;
  goToAstrology: () => void;
  backToMatrimonial: () => void;
  activeAstroSubPage: AstroSubPageItem | null;
  openAstroSubPage: (item: AstroSubPageItem) => void;
  clearAstroSubPage: () => void;
  horoscopeRoute: HoroscopeRouteState;
  navigateHoroscope: (
    updates: Partial<HoroscopeRouteState>,
    options?: { preserveScroll?: boolean; replaceHistory?: boolean }
  ) => void;
  closeHoroscopeView: () => void;
  compatibilityRoute: CompatibilityRouteState;
  navigateCompatibility: (path: string, options?: { replaceHistory?: boolean }) => void;
  tarotRoute: TarotRouteState;
  navigateTarot: (path: string, options?: { replaceHistory?: boolean }) => void;
  compatibilityVedicInsights: VedicCompatibilityInsightsReport | null;
  compatibilityVedicInputs: { person1: PartnerBirthInput; person2: PartnerBirthInput } | null;
  setCompatibilityVedicSession: (
    insights: VedicCompatibilityInsightsReport,
    inputs: { person1: PartnerBirthInput; person2: PartnerBirthInput }
  ) => void;
  clearCompatibilityVedicSession: () => void;
  consultationModeFilter: ConsultationModeFilter;
  setConsultationModeFilter: (mode: ConsultationModeFilter) => void;
  openConsultationDirectory: (mode: ConsultationModeFilter) => void;
  initiateAstrologerConsultation: (astrologer: Astrologer | null, mode: 'chat' | 'call') => void;

  // Games Navigation
  activeGameSlug: string | null;
  openGame: (slug: string) => void;
  closeGame: () => void;

  // User
  user: CustomerUser;
  updateUser: (updates: Partial<CustomerUser>) => void;
  submitVerification: (country: string, docType: string) => void;
  upgradeMembership: (membership: ConnectionMembership) => void;
  rechargeCallingPackage: (pkg: CallingPackage) => void;
  addWalletFunds: (amount: number) => void;

  // Authentication & Role
  isAuthenticated: boolean;
  hasServerCustomerSession: boolean;
  isCustomerSessionHydrating: boolean;
  hydrateAuthenticatedCustomer: (profile: SafeCustomerProfile) => void;
  login: (credentials: { email: string; password?: string; role?: UserRole }) => boolean;
  signup: (data: { fullName: string; email: string; phone: string; role?: UserRole; password?: string; city?: string }) => boolean;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'signup';
  authModalRedirectTab?: NavigationTab;
  openAuthModal: (mode?: 'login' | 'signup', redirectTab?: NavigationTab) => void;
  closeAuthModal: () => void;
  isProfileModalOpen: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;

  // Matrimonial Profiles
  profiles: MatrimonialProfile[];
  selectedProfile: MatrimonialProfile | null;
  setSelectedProfile: (p: MatrimonialProfile | null) => void;
  toggleShortlist: (id: string) => void;
  sendConnectionRequest: (id: string) => void;
  withdrawConnectionRequest: (id: string) => void;
  acceptConnectionRequest: (id: string) => void;
  declineConnectionRequest: (id: string) => void;

  // Modals for Matrimonial
  isEditProfileOpen: boolean;
  setIsEditProfileOpen: (open: boolean) => void;
  isVerificationModalOpen: boolean;
  setIsVerificationModalOpen: (open: boolean) => void;
  isMembershipModalOpen: boolean;
  setIsMembershipModalOpen: (open: boolean) => void;
  isCallingPackageModalOpen: boolean;
  setIsCallingPackageModalOpen: (open: boolean) => void;

  // Partner Chat & Calling (Matrimonial)
  partnerChatProfile: MatrimonialProfile | null;
  openPartnerChat: (p: MatrimonialProfile) => void;
  closePartnerChat: () => void;
  partnerCall: PartnerCallState | null;
  startPartnerCall: (profile: MatrimonialProfile, type: 'audio' | 'video') => void;
  endPartnerCall: () => void;
  toggleMute: () => void;
  toggleCamera: () => void;
  toggleSpeaker: () => void;
  toggleCameraFlip: () => void;
  fastForwardPartnerTrial: () => void;
  incomingCallProfile: MatrimonialProfile | null;
  simulateIncomingCall: (profile: MatrimonialProfile) => void;
  acceptIncomingCall: () => void;
  declineIncomingCall: () => void;
  callLogs: CallLog[];

  // Dedicated Matrimonial Chat Panel
  matrimonialConversations: PartnerConversation[];
  activePartnerConversationId: string | null;
  setActivePartnerConversationId: (id: string | null) => void;
  sendPartnerMessage: (conversationId: string, text: string) => void;
  markPartnerConversationRead: (conversationId: string) => void;
  openMatrimonialChatView: (profile: MatrimonialProfile) => void;
  totalMatrimonialUnread: number;

  // Gifts Store & Cart (Matrimonial)
  products: Product[];
  selectedProduct: Product | null;
  setSelectedProduct: (p: Product | null) => void;
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, option?: string, note?: string, giftWrap?: boolean) => void;
  updateCartItemQty: (itemId: string, qty: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  cartTotal: number;
  cartItemCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  orders: Order[];
  placeOrder: (shippingInfo: { recipientName: string; address: string; phone: string }) => Order;

  // ---------------- ASTROLOGY SPECIFIC STATE ----------------
  astrologers: Astrologer[];
  selectedAstrologer: Astrologer | null;
  setSelectedAstrologer: (astro: Astrologer | null) => void;
  
  // Booking Modal
  bookSessionModal: { isOpen: boolean; astrologer: Astrologer | null; defaultType?: 'chat' | 'video' };
  openBookSessionModal: (astrologer: Astrologer, defaultType?: 'chat' | 'video') => void;
  closeBookSessionModal: () => void;
  confirmSessionBooking: (booking: {
    astrologerId: string;
    type: 'chat' | 'video';
    date: string;
    timeSlot: string;
    packageId?: string;
    durationMinutes: number;
    fee: number;
    birthDetails: { name: string; dob: string; time: string; place: string; topic: string };
  }) => ConsultationRecord;
  consultations: ConsultationRecord[];

  // 2-Minute Free Trial & Paid Wallet-Gated Consultations
  astroTrialSession: AstroTrialSessionState | null;
  startAstroTrial: (astrologer: Astrologer, type: ConsultationMode) => void;
  startPaidConsultation: (astrologer: Astrologer, mode: ConsultationMode) => Promise<boolean>;
  endAstroTrial: () => void;
  fastForwardAstroTrial: () => void;
  continuePaidAstroSession: (pkg: AstrologyPackage) => void;
  lowWalletEligibility: WalletEligibilityResult | null;
  closeLowWalletModal: () => void;
  isCheckingWalletEligibility: boolean;
  lastConsultationError: string | null;
  clearConsultationError: () => void;

  // Dedicated Astrologer Chat Panel
  astrologerConversations: AstrologerConversation[];
  activeAstrologerConversationId: string | null;
  setActiveAstrologerConversationId: (id: string | null) => void;
  sendAstrologerMessage: (conversationId: string, text: string) => void;
  markAstrologerConversationRead: (conversationId: string) => void;
  fastForwardAstroChatTrial: (conversationId: string) => void;
  extendAstroChatPackage: (conversationId: string, pkg: AstrologyPackage) => void;
  openAstrologerChatView: (astrologer: Astrologer, consultationType?: string) => void;
  totalAstrologyUnread: number;

  // Live Sessions
  liveSessions: LiveStreamSession[];
  activeLiveRoom: LiveStreamSession | null;
  openLiveRoom: (session: LiveStreamSession) => void;
  closeLiveRoom: () => void;
  sendLiveChatMessage: (text: string) => void;

  // Astrology Store & Cart
  astroCart: CartItem[];
  addToAstroCart: (product: Product, quantity?: number, option?: string, note?: string) => void;
  updateAstroCartItemQty: (itemId: string, qty: number) => void;
  removeFromAstroCart: (itemId: string) => void;
  clearAstroCart: () => void;
  astroCartTotal: number;
  astroCartItemCount: number;
  isAstroCartOpen: boolean;
  setIsAstroCartOpen: (open: boolean) => void;
  isAstroCheckoutOpen: boolean;
  setIsAstroCheckoutOpen: (open: boolean) => void;
  astroOrders: Order[];
  placeAstroOrder: (shippingInfo: { recipientName: string; address: string; phone: string; deliveryAddressId?: string }) => Order;

  // Astrologer Workspace (Simulation)
  isAstrologerOnline: boolean;
  toggleAstrologerOnline: () => void;
  incomingConsultationRequest: { astrologer: Astrologer; clientName: string; type: 'chat' | 'video'; topic: string } | null;
  simulateIncomingConsultation: () => void;
  acceptIncomingConsultation: () => void;
  declineIncomingConsultation: () => void;

  // Astrologer Portal Dedicated Application
  astrologerRoute: AstrologerRoute | null;
  navigateAstrologer: (route: AstrologerRoute) => void;
  exitAstrologerPortal: () => void;
  currentAstrologer: AstrologerUser;
  updateAstrologerProfile: (updates: Partial<AstrologerUser>) => void;
  isAstrologerAuthenticated: boolean;
  astrologerLogin: (email: string, password?: string) => { success: boolean; error?: string; status?: AstrologerApprovalStatus };
  astrologerSignupApply: (data: {
    name: string;
    email: string;
    phone: string;
    title: string;
    experienceYears: number;
    expertise: string[];
    languages: string[];
    chatRatePerMinute: number;
    videoRatePerMinute: number;
    bio: string;
    idProofType?: string;
    qualificationProof?: string;
  }) => { success: boolean; error?: string };
  astrologerLogout: () => void;
  simulateApproveAstrologer: (id?: string) => void;

  acceptConsultationRequest: (consultationId: string) => void;
  declineConsultationRequest: (consultationId: string, reason?: string) => void;
  startConsultationSession: (consultationId: string) => void;
  completeConsultationSession: (consultationId: string, summaryNotes?: string, remedies?: string[]) => void;
  activeConsultationSession: { consultationId: string; secondsElapsed: number; timerRunning: boolean } | null;

  toggleAstrologerAvailability: () => void;
  addScheduleSlot: (slot: string) => boolean;
  removeScheduleSlot: (slot: string) => void;

  isLiveBroadcasting: boolean;
  startLiveBroadcast: (topic?: string) => void;
  endLiveBroadcast: () => void;

  astrologerNotifications: AstrologerNotification[];
  markAstrologerNotificationRead: (id: string) => void;
  markAllAstrologerNotificationsRead: () => void;
  unreadAstrologerNotificationsCount: number;

  astrologerEarnings: AstrologerEarningRecord[];
  requestAstrologerPayout: (amount: number) => boolean;

  // Reels & Stories
  activeReel: ReelItem | null;
  openReel: (reel: ReelItem) => void;
  closeReel: () => void;
  matrimonialReels: ReelItem[];
  astrologyReels: ReelItem[];
  successStories: SuccessStory[];

  // Toasts
  toasts: Toast[];
  showToast: (message: string, type?: Toast['type']) => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialHoroscopeFromUrl =
    typeof window !== 'undefined'
      ? parseHoroscopeUrlState(window.location.pathname, window.location.search)
      : DEFAULT_HOROSCOPE_ROUTE;

  const initialAstroServiceFromUrl =
    typeof window !== 'undefined'
      ? parseAstroServiceUrl(window.location.pathname)
      : null;

  const initialGamesFromUrl =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/astrology/games');

  const initialGameSlugFromUrl =
    typeof window !== 'undefined' && window.location.pathname === '/astrology/games/love-compatibility'
      ? 'love-compatibility'
      : null;

  const initialCompatibilityFromUrl =
    typeof window !== 'undefined'
      ? parseCompatibilityPath(window.location.pathname)
      : DEFAULT_COMPATIBILITY_ROUTE;

  const initialTarotFromUrl =
    typeof window !== 'undefined'
      ? parseTarotPath(window.location.pathname)
      : DEFAULT_TAROT_ROUTE;

  const initialDirectTabFromUrl =
    typeof window !== 'undefined' ? parseDirectPublicTabFromUrl(window.location.pathname) : null;

  // Navigation: Resolves initial tab directly from canonical URL path, defaulting to 'landing'
  const [currentTab, setCurrentTabState] = useState<NavigationTab>(() =>
    initialGamesFromUrl
      ? 'games'
      : initialTarotFromUrl.isActive ||
          initialCompatibilityFromUrl.isActive ||
          initialHoroscopeFromUrl.isActive ||
          initialAstroServiceFromUrl
        ? 'astro_home'
        : initialDirectTabFromUrl ?? 'landing'
  );
  const [activeGameSlug, setActiveGameSlug] = useState<string | null>(() => initialGameSlugFromUrl);
  const [accountSubTab, setAccountSubTab] = useState<AccountSubTab>('profile');
  const [astroAccountSubTab, setAstroAccountSubTab] = useState<AstroAccountSubTab>('consultations');
  const [activeAstroSubPage, setActiveAstroSubPage] = useState<AstroSubPageItem | null>(
    () =>
      initialTarotFromUrl.isActive || initialCompatibilityFromUrl.isActive
        ? null
        : initialAstroServiceFromUrl
  );
  const [horoscopeRoute, setHoroscopeRoute] = useState<HoroscopeRouteState>(initialHoroscopeFromUrl);
  const [compatibilityRoute, setCompatibilityRoute] = useState<CompatibilityRouteState>(
    initialCompatibilityFromUrl
  );
  const [tarotRoute, setTarotRoute] = useState<TarotRouteState>(initialTarotFromUrl);
  const [compatibilityVedicInsights, setCompatibilityVedicInsights] =
    useState<VedicCompatibilityInsightsReport | null>(null);
  const [compatibilityVedicInputs, setCompatibilityVedicInputs] = useState<{
    person1: PartnerBirthInput;
    person2: PartnerBirthInput;
  } | null>(null);
  const [consultationModeFilter, setConsultationModeFilter] = useState<ConsultationModeFilter>('all');

  const [pendingAstroAction, setPendingAstroAction] = useState<{
    astrologer: Astrologer | null;
    mode: 'chat' | 'call';
  } | null>(null);

  const clearAstroServiceUrlIfNeeded = () => {
    if (
      typeof window !== 'undefined' &&
      (window.location.pathname.startsWith('/astrology/horoscope') ||
        window.location.pathname.startsWith('/astrology/services/') ||
        window.location.pathname.startsWith('/astrology/games') ||
        window.location.pathname === '/compatibility' ||
        window.location.pathname.startsWith('/compatibility/') ||
        window.location.pathname === '/tarot' ||
        window.location.pathname.startsWith('/tarot/'))
    ) {
      window.history.pushState({}, '', '/astrology');
    }
  };

  const setCurrentTab = (tab: NavigationTab) => {
    setSelectedAstrologerState(null);
    setActiveAstroSubPage(null);
    setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
    setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
    setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
    setActiveGameSlug(null);
    if (typeof window !== 'undefined') {
      const targetUrl = PUBLIC_TAB_TO_URL[tab];
      if (targetUrl) {
        if (window.location.pathname !== targetUrl) {
          window.history.pushState({}, '', targetUrl);
        }
      } else {
        clearAstroServiceUrlIfNeeded();
      }
    }
    setCurrentTabState(tab);
  };

  const navigateCompatibility = (path: string, options?: { replaceHistory?: boolean }) => {
    const parsed = parseCompatibilityPath(path);
    const targetUrl = parsed.isActive ? parsed.rawPath : '/compatibility';
    setActiveAstroSubPage(null);
    setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
    setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
    setActiveGameSlug(null);
    setCompatibilityRoute(parsed.isActive ? parsed : { ...DEFAULT_COMPATIBILITY_ROUTE, isActive: true });
    setCurrentTabState('astro_home');
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== targetUrl) {
        if (options?.replaceHistory) {
          window.history.replaceState({ compatibilityPath: targetUrl }, '', targetUrl);
        } else {
          window.history.pushState({ compatibilityPath: targetUrl }, '', targetUrl);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateTarot = (path: string, options?: { replaceHistory?: boolean }) => {
    const [pathOnly, queryPart] = path.split('?');
    const parsed = parseTarotPath(pathOnly);
    const baseTargetUrl = parsed.isActive ? parsed.rawPath : '/tarot';
    const targetUrl = queryPart ? `${baseTargetUrl}?${queryPart}` : baseTargetUrl;
    if (typeof window !== 'undefined') {
      if (window.location.pathname + window.location.search !== targetUrl) {
        if (options?.replaceHistory) {
          window.history.replaceState({ tarotPath: targetUrl }, '', targetUrl);
        } else {
          window.history.pushState({ tarotPath: targetUrl }, '', targetUrl);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setActiveAstroSubPage(null);
    setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
    setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
    setActiveGameSlug(null);
    setTarotRoute(parsed.isActive ? parsed : { ...DEFAULT_TAROT_ROUTE, isActive: true });
    setCurrentTabState('astro_home');
  };

  const setCompatibilityVedicSession = (
    insights: VedicCompatibilityInsightsReport,
    inputs: { person1: PartnerBirthInput; person2: PartnerBirthInput }
  ) => {
    setCompatibilityVedicInsights(insights);
    setCompatibilityVedicInputs(inputs);
  };

  const clearCompatibilityVedicSession = () => {
    setCompatibilityVedicInsights(null);
    setCompatibilityVedicInputs(null);
  };

  const openGame = (slug: string) => {
    setActiveAstroSubPage(null);
    setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
    setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
    setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
    setActiveGameSlug(slug);
    setCurrentTabState('games');
    if (typeof window !== 'undefined') {
      const targetUrl = `/astrology/games/${slug}`;
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ gameSlug: slug }, '', targetUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const closeGame = () => {
    setActiveGameSlug(null);
    setCurrentTabState('games');
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== '/astrology/games') {
        window.history.pushState({}, '', '/astrology/games');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateHoroscope = (
    updates: Partial<HoroscopeRouteState>,
    options?: { preserveScroll?: boolean; replaceHistory?: boolean }
  ) => {
    setActiveAstroSubPage(null);
    setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
    setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
    setCurrentTabState('astro_home');
    setHoroscopeRoute(prev => {
      const next: HoroscopeRouteState = {
        ...prev,
        ...updates,
        isActive: updates.isActive !== undefined ? updates.isActive : true
      };
      if (typeof window !== 'undefined' && next.isActive) {
        const targetUrl = buildHoroscopeUrl(next);
        if (window.location.pathname + window.location.search !== targetUrl) {
          if (options?.replaceHistory) {
            window.history.replaceState(next, '', targetUrl);
          } else {
            window.history.pushState(next, '', targetUrl);
          }
        }
        if (!options?.preserveScroll) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
      return next;
    });
  };

  const closeHoroscopeView = () => {
    setHoroscopeRoute(prev => ({ ...prev, isActive: false }));
    clearAstroServiceUrlIfNeeded();
  };

  const openAstroSubPage = (item: AstroSubPageItem) => {
    if (item.slug === 'compatibility') {
      navigateCompatibility('/compatibility');
      return;
    }

    if (item.slug === 'tarot') {
      navigateTarot('/tarot');
      return;
    }

    if (item.category === 'Horoscope') {
      const slugMap: Record<string, Partial<HoroscopeRouteState>> = {
        'daily-horoscope': { viewMode: 'reading', period: 'daily', dayVariant: 'today', offset: 0 },
        'tomorrows-horoscope': { viewMode: 'reading', period: 'daily', dayVariant: 'tomorrow', offset: 1 },
        'yesterdays-horoscope': { viewMode: 'reading', period: 'daily', dayVariant: 'yesterday', offset: -1 },
        'weekly-horoscope': { viewMode: 'reading', period: 'weekly', dayVariant: 'today', offset: 0 },
        'monthly-horoscope': { viewMode: 'reading', period: 'monthly', dayVariant: 'today', offset: 0 },
        'yearly-horoscope': { viewMode: 'reading', period: 'yearly', dayVariant: 'today', offset: 0 }
      };
      const targetState = slugMap[item.slug] || { viewMode: 'reading', period: 'daily', dayVariant: 'today', offset: 0 };
      navigateHoroscope({ ...targetState, isActive: true });
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
    setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
    setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
    setActiveAstroSubPage(item);
    setCurrentTabState('astro_home');
    if (typeof window !== 'undefined') {
      const targetServiceUrl = `/astrology/services/${item.slug}`;
      if (window.location.pathname !== targetServiceUrl) {
        window.history.pushState({ astroSubPageSlug: item.slug }, '', targetServiceUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const clearAstroSubPage = () => {
    setActiveAstroSubPage(null);
    setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
    setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
    clearAstroServiceUrlIfNeeded();
  };

  const openConsultationDirectory = (mode: ConsultationModeFilter) => {
    setActiveAstroSubPage(null);
    setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
    setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
    setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
    clearAstroServiceUrlIfNeeded();
    setConsultationModeFilter(mode);
    setCurrentTabState('astrologers');
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== '/astrology/astrologers') {
        window.history.pushState({}, '', '/astrology/astrologers');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Astrologer Portal Route & Dedicated Application State (strictly /astrologer or /astrologer/*, NEVER /astrologers/*)
  const [astrologerRoute, setAstrologerRoute] = useState<AstrologerRoute | null>(() => {
    if (
      typeof window !== 'undefined' &&
      (window.location.pathname === '/astrologer' || window.location.pathname.startsWith('/astrologer/'))
    ) {
      const p = window.location.pathname as AstrologerRoute;
      return p || '/astrologer/dashboard';
    }
    return null;
  });

  // Helper to read localStorage while automatically migrating any stale '/src/assets/images/' paths to '/images/'
  function loadStored<T>(key: string, fallback: T): T {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return fallback;
      const sanitized = saved.replace(/\/src\/assets\/images\//g, '/images/');
      return JSON.parse(sanitized) as T;
    } catch {
      return fallback;
    }
  }

  const [currentAstrologer, setCurrentAstrologer] = useState<AstrologerUser>(() =>
    loadStored('app_astrologer_user', INITIAL_ASTROLOGER_USER)
  );

  const [isAstrologerAuthenticated, setIsAstrologerAuthenticated] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('app_astrologer_auth_state');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const [astrologerNotifications, setAstrologerNotifications] = useState<AstrologerNotification[]>(() =>
    loadStored('app_astrologer_notifications', INITIAL_ASTROLOGER_NOTIFICATIONS)
  );

  const [astrologerEarnings, setAstrologerEarnings] = useState<AstrologerEarningRecord[]>(() =>
    loadStored('app_astrologer_earnings', INITIAL_ASTROLOGER_EARNINGS)
  );

  const [isLiveBroadcasting, setIsLiveBroadcasting] = useState<boolean>(false);
  const [activeConsultationSession, setActiveConsultationSession] = useState<{
    consultationId: string;
    secondsElapsed: number;
    timerRunning: boolean;
  } | null>(null);

  // User & Authentication State
  const [user, setUser] = useState<CustomerUser>(() =>
    loadStored('app_user_unified', INITIAL_USER)
  );

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('app_auth_state');
      return saved !== null ? saved === 'true' : true; // default logged in for friendly demo
    } catch {
      return true;
    }
  });
  const [hasServerCustomerSession, setHasServerCustomerSession] = useState<boolean>(false);
  const [isCustomerSessionHydrating, setIsCustomerSessionHydrating] = useState<boolean>(true);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [authModalRedirectTab, setAuthModalRedirectTab] = useState<NavigationTab | undefined>(undefined);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const openProfileModal = () => {
    setIsProfileModalOpen(true);
  };

  const closeProfileModal = () => {
    setIsProfileModalOpen(false);
  };

  // If a user directly opens /login, /register, or /dashboard, keep them on /astrology and open the popup cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const normalized = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    if (normalized === '/register') {
      window.history.replaceState({}, '', '/astrology');
      setAuthModalMode('signup');
      setIsAuthModalOpen(true);
    } else if (normalized === '/login') {
      window.history.replaceState({}, '', '/astrology');
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
    } else if (normalized === '/dashboard') {
      window.history.replaceState({}, '', '/astrology');
      setIsProfileModalOpen(true);
    }
  }, []);

  const hydrateAuthenticatedCustomer = (profile: SafeCustomerProfile) => {
    setUser((prev) => ({
      ...prev,
      id: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone || profile.mobile,
      mobile: profile.mobile,
      mobileVerified: profile.mobileVerified,
      emailVerified: profile.emailVerified,
      profileCompleted: profile.profileCompleted,
      profileCompletionPercent: profile.profileCompletionPercent,
      accountStatus: profile.accountStatus,
      registrationSource: profile.registrationSource,
      walletBalance: profile.walletBalance,
      profilePhotoUrl: profile.profilePhotoUrl ?? null,
      avatarUrl: profile.profilePhotoUrl || prev.avatarUrl,
      gender: profile.gender ?? null,
      dateOfBirth: profile.dateOfBirth ?? null,
      timeOfBirth: profile.timeOfBirth ?? null,
      placeOfBirth: profile.placeOfBirth ?? null,
      birthCountry: profile.birthCountry ?? null,
      birthState: profile.birthState ?? null,
      birthCity: profile.birthCity ?? null,
      state: profile.state ?? null,
      city: profile.city || prev.city,
      currentLocation: profile.currentLocation ?? null,
      maritalStatus: profile.maritalStatus ?? null,
      occupation: profile.occupation ?? prev.occupation,
      birthCoordinates: profile.birthCoordinates,
      birthDetails:
        profile.dateOfBirth || profile.placeOfBirth || profile.birthCoordinates?.moonSignRashi
          ? {
              dob: profile.dateOfBirth || '',
              time: profile.timeOfBirth || '',
              place: profile.placeOfBirth || profile.birthCity || '',
              rashi: profile.birthCoordinates?.moonSignRashi || 'Pending',
              nakshatra: profile.birthCoordinates?.nakshatra || 'Pending',
            }
          : undefined,
      createdAt: profile.createdAt,
      lastLoginAt: profile.lastLoginAt,
      role: 'member',
    }));
    setIsAuthenticated(true);
    setHasServerCustomerSession(true);
    setIsCustomerSessionHydrating(false);
    setLowWalletEligibility(null);
    setLastConsultationError(null);
    try {
      localStorage.setItem('app_auth_state', 'true');
    } catch {}

    if (pendingAstroAction) {
      const action = pendingAstroAction;
      setPendingAstroAction(null);
      if (action.astrologer) {
        setBookSessionModal({
          isOpen: true,
          astrologer: action.astrologer,
          defaultType: action.mode === 'chat' ? 'chat' : 'video',
        });
      } else {
        openConsultationDirectory(action.mode);
      }
      return;
    }

    if (authModalRedirectTab) {
      setCurrentTab(authModalRedirectTab);
      setAuthModalRedirectTab(undefined);
    }
  };

  // Hydrate server-verified HttpOnly cookie Customer session on page load / refresh
  useEffect(() => {
    let active = true;
    async function hydrateSession() {
      try {
        const res = await apiService.getCustomerAccountMe();
        if (!active) return;
        if (res?.customer) {
          hydrateAuthenticatedCustomer(res.customer);
        } else {
          setHasServerCustomerSession(false);
        }
      } catch {
        if (!active) return;
        setHasServerCustomerSession(false);
      } finally {
        if (active) {
          setIsCustomerSessionHydrating(false);
        }
      }
    }
    hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  // Profiles State (Matrimonial)
  const [profiles, setProfiles] = useState<MatrimonialProfile[]>(() =>
    loadStored('app_profiles_matrimonial', INITIAL_PROFILES)
  );

  // Astrologers State (Astrology) - ensure all 15 featured astrologers are present
  const [astrologers, setAstrologers] = useState<Astrologer[]>(() => {
    const stored = loadStored('app_astrologers_data', INITIAL_ASTROLOGERS);
    return Array.isArray(stored) && stored.length >= INITIAL_ASTROLOGERS.length ? stored : INITIAL_ASTROLOGERS;
  });

  // Consultations State (Astrology)
  const [consultations, setConsultations] = useState<ConsultationRecord[]>(() =>
    loadStored('app_consultations_astrology', INITIAL_CONSULTATIONS)
  );

  // Live Streams State (Astrology)
  const [liveSessions, setLiveSessions] = useState<LiveStreamSession[]>(() =>
    loadStored('app_live_streams', INITIAL_LIVE_SESSIONS)
  );

  // Products State - initialized with static defaults and updated from live database backend
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);

  // Sync Products & Astrologers from backend database
  useEffect(() => {
    let isMounted = true;
    async function loadBackendData() {
      try {
        const [giftsRes, astroRes] = await Promise.all([
          apiService.getProducts('gifts').catch(() => null),
          apiService.getProducts('astrology').catch(() => null)
        ]);
        if (!isMounted) return;
        const allFetched: Product[] = [];
        if (giftsRes && giftsRes.length > 0) allFetched.push(...giftsRes);
        if (astroRes && astroRes.length > 0) allFetched.push(...astroRes);
        if (allFetched.length > 0) {
          setProducts(allFetched);
        }
      } catch (err) {
        console.warn('Backend products fetch fallback:', err);
      }

      try {
        const astroList = await apiService.getAstrologers().catch(() => null);
        if (isMounted && astroList && astroList.length > 0) {
          setAstrologers(astroList);
        }
      } catch (err) {
        console.warn('Backend astrologers fetch fallback:', err);
      }
    }

    loadBackendData();
    return () => { isMounted = false; };
  }, []);

  // Selected entities & modals
  const [selectedProfile, setSelectedProfile] = useState<MatrimonialProfile | null>(null);
  const [selectedAstrologer, setSelectedAstrologerState] = useState<Astrologer | null>(() => {
    if (typeof window === 'undefined') return null;
    const urlId = parseAstrologerProfileIdFromUrl(window.location.pathname);
    if (!urlId) return null;
    return INITIAL_ASTROLOGERS.find((a) => a.id === urlId) || null;
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [lowWalletEligibility, setLowWalletEligibility] = useState<WalletEligibilityResult | null>(null);
  const [isCheckingWalletEligibility, setIsCheckingWalletEligibility] = useState(false);
  const [lastConsultationError, setLastConsultationError] = useState<string | null>(null);
  const eligibilityCheckInFlightRef = React.useRef(false);
  const customerAuthSyncPromiseRef = React.useRef<Promise<void> | null>(null);

  const setSelectedAstrologer = (astro: Astrologer | null) => {
    setSelectedAstrologerState(astro);
    setLastConsultationError(null);
    if (typeof window !== 'undefined') {
      if (astro) {
        const targetUrl = `/astrologers/${encodeURIComponent(astro.id)}`;
        if (window.location.pathname !== targetUrl) {
          window.history.pushState({ astrologerProfileId: astro.id }, '', targetUrl);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (/^\/(?:astrology\/)?astrologers\/[^/]+$/i.test(window.location.pathname)) {
        window.history.pushState({}, '', '/astrology/astrologers');
      }
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleProfilePopstate = () => {
      const urlId = parseAstrologerProfileIdFromUrl(window.location.pathname);
      if (urlId) {
        const found = astrologers.find((a) => a.id === urlId) || INITIAL_ASTROLOGERS.find((a) => a.id === urlId) || null;
        setSelectedAstrologerState(found);
      } else {
        setSelectedAstrologerState(null);
      }
      const directTab = parseDirectPublicTabFromUrl(window.location.pathname);
      if (directTab) {
        setCurrentTabState(directTab);
      }
    };
    window.addEventListener('popstate', handleProfilePopstate);
    return () => window.removeEventListener('popstate', handleProfilePopstate);
  }, [astrologers]);

  const closeLowWalletModal = () => setLowWalletEligibility(null);
  const clearConsultationError = () => setLastConsultationError(null);

  // Matrimonial Modals
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [isMembershipModalOpen, setIsMembershipModalOpen] = useState(false);
  const [isCallingPackageModalOpen, setIsCallingPackageModalOpen] = useState(false);

  // Matrimonial Partner Chat & Call
  const [partnerChatProfile, setPartnerChatProfile] = useState<MatrimonialProfile | null>(null);
  const [partnerCall, setPartnerCall] = useState<PartnerCallState | null>(null);
  const [incomingCallProfile, setIncomingCallProfile] = useState<MatrimonialProfile | null>(null);
  const [callLogs, setCallLogs] = useState<CallLog[]>(INITIAL_CALL_LOGS);

  // Matrimonial Gifts Cart & Orders
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>(() =>
    loadStored('app_orders_matrimonial', INITIAL_ORDERS)
  );

  // Astrology Specific Modals
  const [bookSessionModal, setBookSessionModal] = useState<{
    isOpen: boolean;
    astrologer: Astrologer | null;
    defaultType?: 'chat' | 'video';
  }>({ isOpen: false, astrologer: null });

  const [astroTrialSession, setAstroTrialSession] = useState<AstroTrialSessionState | null>(null);
  const [activeLiveRoom, setActiveLiveRoom] = useState<LiveStreamSession | null>(null);

  // Astrology Store Cart & Orders
  const [astroCart, setAstroCart] = useState<CartItem[]>([]);
  const [isAstroCartOpen, setIsAstroCartOpen] = useState(false);
  const [isAstroCheckoutOpen, setIsAstroCheckoutOpen] = useState(false);
  const [astroOrders, setAstroOrders] = useState<Order[]>(() =>
    loadStored('app_orders_astrology', INITIAL_ASTRO_ORDERS)
  );

  // Dedicated Matrimonial Chat Panel State
  const [matrimonialConversations, setMatrimonialConversations] = useState<PartnerConversation[]>(() =>
    loadStored('app_matrimonial_conversations', INITIAL_MATRIMONIAL_CONVERSATIONS)
  );

  const [activePartnerConversationId, setActivePartnerConversationId] = useState<string | null>(() => {
    return INITIAL_MATRIMONIAL_CONVERSATIONS[0]?.id || null;
  });

  // Dedicated Astrologer Chat Panel State
  const [astrologerConversations, setAstrologerConversations] = useState<AstrologerConversation[]>(() =>
    loadStored('app_astrologer_conversations', INITIAL_ASTROLOGER_CONVERSATIONS)
  );

  const [activeAstrologerConversationId, setActiveAstrologerConversationId] = useState<string | null>(() => {
    return INITIAL_ASTROLOGER_CONVERSATIONS[0]?.id || null;
  });

  const totalMatrimonialUnread = matrimonialConversations.reduce((acc, conv) => acc + (conv.unreadCount || 0), 0);
  const totalAstrologyUnread = astrologerConversations.reduce((acc, conv) => acc + (conv.unreadCount || 0), 0);

  // Astrologer Workspace State
  const [isAstrologerOnline, setIsAstrologerOnline] = useState(true);
  const [incomingConsultationRequest, setIncomingConsultationRequest] = useState<{
    astrologer: Astrologer;
    clientName: string;
    type: 'chat' | 'video';
    topic: string;
  } | null>(null);

  // Reels & Stories State
  const [activeReel, setActiveReel] = useState<ReelItem | null>(null);
  const openReel = (reel: ReelItem) => setActiveReel(reel);
  const closeReel = () => setActiveReel(null);
  const matrimonialReels = INITIAL_MATRIMONIAL_REELS;
  const astrologyReels = INITIAL_ASTROLOGY_REELS;
  const successStories = DEMO_SUCCESS_STORIES;

  // Notifications
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Persistence side effects
  useEffect(() => {
    try {
      localStorage.setItem('app_user_unified', JSON.stringify(user));
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem('app_profiles_matrimonial', JSON.stringify(profiles));
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }, [profiles]);

  useEffect(() => {
    try {
      localStorage.setItem('app_consultations_astrology', JSON.stringify(consultations));
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }, [consultations]);

  useEffect(() => {
    try {
      localStorage.setItem('app_matrimonial_conversations', JSON.stringify(matrimonialConversations));
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }, [matrimonialConversations]);

  useEffect(() => {
    try {
      localStorage.setItem('app_astrologer_conversations', JSON.stringify(astrologerConversations));
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }, [astrologerConversations]);

  useEffect(() => {
    try {
      localStorage.setItem('app_orders_matrimonial', JSON.stringify(orders));
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('app_orders_astrology', JSON.stringify(astroOrders));
    } catch (e) {
      console.warn('Storage error:', e);
    }
  }, [astroOrders]);

  // Astrologer chat trial countdown timer loop
  useEffect(() => {
    const interval = setInterval(() => {
      setAstrologerConversations(prev => {
        let hasActive = false;
        const next = prev.map(conv => {
          if (conv.sessionStatus === 'trial_active' && typeof conv.secondsLeft === 'number' && conv.secondsLeft > 0) {
            hasActive = true;
            const remaining = conv.secondsLeft - 1;
            return {
              ...conv,
              secondsLeft: remaining,
              sessionStatus: remaining <= 0 ? ('trial_expired' as const) : ('trial_active' as const)
            };
          }
          return conv;
        });
        return hasActive ? next : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);



  // Toast Helpers
  const showToast = (message: string, type: Toast['type'] = 'info') => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Section Switching
  const goToAstrology = () => {
    setCurrentTab('astrology');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Switched to Astrology section. Account state preserved.', 'info');
  };

  const backToMatrimonial = () => {
    setCurrentTab('matrimonial');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Returned to Matrimonial section. Account state preserved.', 'info');
  };

  const updateUser = (updates: Partial<CustomerUser>) => {
    setUser(prev => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem('app_user_unified', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Authentication & Roles Handlers
  const openAuthModal = (mode: 'login' | 'signup' = 'login', redirectTab?: NavigationTab) => {
    setAuthModalMode(mode);
    setAuthModalRedirectTab(redirectTab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const login = (credentials: { email: string; password?: string; role?: UserRole }) => {
    const role = credentials.role || 'member';
    let targetUser: CustomerUser = { ...user, role, email: credentials.email };
    if (role === 'astrologer') {
      targetUser = {
        ...targetUser,
        fullName: 'Acharya Vidyadhar',
        role: 'astrologer',
        occupation: 'Senior Vedic Astrologer & Jyotish Acharya',
        avatarUrl: '/images/astrologer_portrait_vedic_1792255854757.jpg'
      };
    } else if (role === 'admin') {
      targetUser = {
        ...targetUser,
        fullName: 'Admin Supervisor',
        role: 'admin',
        occupation: 'Platform Administrator'
      };
    } else {
      targetUser = {
        ...targetUser,
        fullName: targetUser.fullName || 'Arjun Mehra',
        role: 'member'
      };
    }

    setUser(targetUser);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('app_auth_state', 'true');
      localStorage.setItem('app_user_unified', JSON.stringify(targetUser));
    } catch {}

    // Sync real server-side customer session token & authoritative wallet balance
    if (role === 'member' && credentials.password) {
      const syncPromise = apiService
        .customerLogin(credentials.email, credentials.password)
        .then((res) => {
          setUser((prev) => {
            const synced: CustomerUser = {
              ...prev,
              id: res.customer.id,
              fullName: res.customer.fullName,
              email: res.customer.email,
              phone: res.customer.phone,
              walletBalance: res.customer.walletBalance,
            };
            try {
              localStorage.setItem('app_user_unified', JSON.stringify(synced));
            } catch {}
            return synced;
          });
          setHasServerCustomerSession(true);
          setLowWalletEligibility(null);
          setLastConsultationError(null);
        })
        .catch(() => {
          // If backend and dev sandbox are both unreachable, eligibility check will fail closed
        })
        .finally(() => {
          if (customerAuthSyncPromiseRef.current === syncPromise) {
            customerAuthSyncPromiseRef.current = null;
          }
        });
      customerAuthSyncPromiseRef.current = syncPromise;
    }

    showToast(`Signed in as ${targetUser.email}. Syncing wallet balance...`, 'success');
    setIsAuthModalOpen(false);

    if (pendingAstroAction) {
      const action = pendingAstroAction;
      setPendingAstroAction(null);
      if (action.astrologer) {
        setBookSessionModal({
          isOpen: true,
          astrologer: action.astrologer,
          defaultType: action.mode === 'chat' ? 'chat' : 'video'
        });
      } else {
        openConsultationDirectory(action.mode);
      }
      return true;
    }

    if (authModalRedirectTab) {
      setCurrentTab(authModalRedirectTab);
      setAuthModalRedirectTab(undefined);
    }
    return true;
  };

  const signup = (data: { fullName: string; email: string; phone: string; role?: UserRole; password?: string; city?: string }) => {
    const role = data.role || 'member';
    const newUser: CustomerUser = {
      ...INITIAL_USER,
      id: `usr_${Date.now()}`,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      city: data.city || 'Mumbai, Maharashtra',
      role,
      occupation: role === 'astrologer' ? 'Certified Astrologer' : 'Independent Professional'
    };

    setUser(newUser);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('app_auth_state', 'true');
      localStorage.setItem('app_user_unified', JSON.stringify(newUser));
    } catch {}

    if (role === 'member' && data.password) {
      void apiService
        .customerRegister({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          city: data.city,
          password: data.password,
        })
        .then((res) => {
          setUser((prev) => ({
            ...prev,
            id: res.customer.id,
            walletBalance: res.customer.walletBalance,
          }));
        })
        .catch(() => {
          // Graceful fallback when Atlas is unreachable
        });
    }

    showToast(`Welcome to the platform, ${newUser.fullName}! Demo account registered.`, 'success');
    setIsAuthModalOpen(false);

    if (pendingAstroAction) {
      const action = pendingAstroAction;
      setPendingAstroAction(null);
      if (action.astrologer) {
        setBookSessionModal({
          isOpen: true,
          astrologer: action.astrologer,
          defaultType: action.mode === 'chat' ? 'chat' : 'video'
        });
      } else {
        openConsultationDirectory(action.mode);
      }
      return true;
    }

    if (authModalRedirectTab) {
      setCurrentTab(authModalRedirectTab);
      setAuthModalRedirectTab(undefined);
    }
    return true;
  };

  const logout = () => {
    const isCurrentlyInAstrology =
      currentTab === 'astrology' ||
      currentTab === 'astro_home' ||
      currentTab === 'astrologers' ||
      currentTab === 'astrology_chats' ||
      currentTab === 'live_sessions' ||
      currentTab === 'astro_store' ||
      currentTab === 'my_consultations' ||
      currentTab === 'astro_account' ||
      currentTab === 'games';
    const isProtectedAstroTab =
      currentTab === 'astrology_chats' ||
      currentTab === 'my_consultations' ||
      currentTab === 'astro_account';

    setIsProfileModalOpen(false);
    setLowWalletEligibility(null);
    setLastConsultationError(null);
    closePartnerChat();
    endPartnerCall();
    endAstroTrial();
    setIsCartOpen(false);
    setIsAstroCartOpen(false);

    // Immediately reflect logged-out UI state without waiting for network latency
    setIsAuthenticated(false);
    setHasServerCustomerSession(false);
    try {
      localStorage.setItem('app_auth_state', 'false');
    } catch {}

    void Promise.allSettled([
      apiService.logoutCustomerAccount(),
      apiService.customerLogout(),
    ]).finally(() => {
      if (!isCurrentlyInAstrology) {
        setCurrentTab('landing');
      } else if (isProtectedAstroTab) {
        setCurrentTab('astro_home');
      }
      showToast('You have been logged out safely.', 'info');
    });
  };

  const switchRole = (newRole: UserRole) => {
    let updated = { ...user, role: newRole };
    if (newRole === 'astrologer') {
      updated = {
        ...updated,
        fullName: 'Acharya Vidyadhar',
        role: 'astrologer',
        occupation: 'Senior Vedic Astrologer & Jyotish Acharya',
        avatarUrl: '/images/astrologer_portrait_vedic_1792255854757.jpg'
      };
      showToast('Switched to Astrologer role. Astrologer Workspace unlocked.', 'success');
    } else if (newRole === 'admin') {
      updated = {
        ...updated,
        fullName: 'Admin Supervisor',
        role: 'admin',
        occupation: 'Platform Administrator'
      };
      showToast('Switched to Admin role.', 'info');
    } else {
      updated = {
        ...updated,
        fullName: 'Arjun Mehra',
        role: 'member',
        occupation: 'Senior Technology Architect',
        avatarUrl: INITIAL_USER.avatarUrl
      };
      showToast('Switched to Member role.', 'info');
    }
    setUser(updated);
    try {
      localStorage.setItem('app_user_unified', JSON.stringify(updated));
    } catch {}
  };

  const submitVerification = (country: string, docType: string) => {
    updateUser({
      identityVerification: {
        status: 'pending_review',
        submittedAt: new Date().toISOString().split('T')[0],
        documentType: `${docType} (Demo Simulation)`,
        issuingCountry: country,
        notes: 'Under review by verification team (Demo mode). No real identity checks are performed.'
      }
    });
    showToast(`Verification documents for ${country} submitted for review!`, 'success');
  };

  const upgradeMembership = (membership: ConnectionMembership) => {
    updateUser({
      connectionMembership: {
        ...membership,
        requestsUsed: 0
      }
    });
    showToast(`Upgraded to ${membership.tier} membership successfully!`, 'success');
    setIsMembershipModalOpen(false);
  };

  const rechargeCallingPackage = (pkg: CallingPackage) => {
    updateUser({
      partnerCallingMinutesRemaining: user.partnerCallingMinutesRemaining + pkg.minutes
    });
    showToast(`Added ${pkg.minutes} calling minutes to your balance!`, 'success');
    setIsCallingPackageModalOpen(false);
  };

  const addWalletFunds = (amount: number) => {
    updateUser({
      walletBalance: user.walletBalance + amount
    });
    showToast(`Added ₹${amount.toLocaleString()} to your Demo Wallet!`, 'success');
  };

  // ---------------- MATRIMONIAL PROFILES ----------------
  const toggleShortlist = (id: string) => {
    setProfiles(prev => prev.map(p => {
      if (p.id === id) {
        const next = !p.isShortlisted;
        showToast(next ? `Added ${p.name} to Shortlist` : `Removed ${p.name} from Shortlist`, 'info');
        return { ...p, isShortlisted: next };
      }
      return p;
    }));
  };

  const sendConnectionRequest = (id: string) => {
    const remaining = user.connectionMembership.requestAllowance - user.connectionMembership.requestsUsed;
    if (remaining <= 0) {
      showToast('Connection request allowance reached. Please upgrade your membership.', 'warning');
      setIsMembershipModalOpen(true);
      return;
    }

    setProfiles(prev => prev.map(p => {
      if (p.id === id) {
        showToast(`Connection request sent to ${p.name}!`, 'success');
        return { ...p, connectionStatus: 'request_sent' as const };
      }
      return p;
    }));

    updateUser({
      connectionMembership: {
        ...user.connectionMembership,
        requestsUsed: user.connectionMembership.requestsUsed + 1
      }
    });
  };

  const withdrawConnectionRequest = (id: string) => {
    setProfiles(prev => prev.map(p => {
      if (p.id === id) {
        showToast(`Withdrew connection request sent to ${p.name}.`, 'info');
        return { ...p, connectionStatus: 'none' as const };
      }
      return p;
    }));
  };

  const acceptConnectionRequest = (id: string) => {
    let acceptedProfile: MatrimonialProfile | undefined;
    setProfiles(prev => prev.map(p => {
      if (p.id === id) {
        acceptedProfile = { ...p, connectionStatus: 'accepted' as const };
        showToast(`Connected with ${p.name}! Communication features unlocked.`, 'success');
        return acceptedProfile;
      }
      return p;
    }));

    if (acceptedProfile) {
      const target = acceptedProfile;
      setMatrimonialConversations(prev => {
        if (prev.some(c => c.profileId === id)) return prev;
        const newConv: PartnerConversation = {
          id: `pconv_${id}`,
          profileId: id,
          profile: target,
          unreadCount: 1,
          lastMessage: `Hello Arjun! Delighted to connect with you.`,
          lastMessageTime: 'Just now',
          messages: [
            {
              id: `pm_init_${Date.now()}`,
              sender: 'partner',
              text: `Hello Arjun! It is delightful to connect with you. I really liked your profile and look forward to communicating.`,
              timestamp: 'Just now'
            }
          ]
        };
        return [newConv, ...prev];
      });
    }
  };

  const declineConnectionRequest = (id: string) => {
    setProfiles(prev => prev.map(p => {
      if (p.id === id) {
        showToast(`Declined request from ${p.name}.`, 'info');
        return { ...p, connectionStatus: 'declined' as const };
      }
      return p;
    }));
  };

  // ---------------- PARTNER CHAT & CALL (MATRIMONIAL) ----------------
  const openPartnerChat = (p: MatrimonialProfile) => {
    setPartnerChatProfile(p);
  };

  const closePartnerChat = () => {
    setPartnerChatProfile(null);
  };

  const startPartnerCall = (profile: MatrimonialProfile, type: 'audio' | 'video') => {
    setPartnerCall({
      isOpen: true,
      profile,
      callType: type,
      isTrial: true,
      secondsLeft: 120, // 2-min free trial
      isMuted: false,
      isCameraOff: false,
      isSpeakerOn: true,
      isFacingFront: true,
      status: 'ringing'
    });

    setTimeout(() => {
      setPartnerCall(prev => prev ? { ...prev, status: 'connected' } : null);
    }, 1200);
  };

  const endPartnerCall = () => {
    if (partnerCall && partnerCall.status === 'connected') {
      const duration = 120 - partnerCall.secondsLeft;
      const newLog: CallLog = {
        id: 'call_' + Date.now(),
        profileId: partnerCall.profile.id,
        profileName: partnerCall.profile.name,
        profilePhoto: partnerCall.profile.photoUrl,
        callType: partnerCall.callType,
        direction: 'outgoing',
        durationSeconds: Math.max(duration, 15),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: 'Today'
      };
      setCallLogs(prev => [newLog, ...prev]);
    }
    setPartnerCall(null);
    showToast('Call ended', 'info');
  };

  const toggleMute = () => {
    setPartnerCall(prev => prev ? { ...prev, isMuted: !prev.isMuted } : null);
  };

  const toggleCamera = () => {
    setPartnerCall(prev => prev ? { ...prev, isCameraOff: !prev.isCameraOff } : null);
  };

  const toggleSpeaker = () => {
    setPartnerCall(prev => prev ? { ...prev, isSpeakerOn: !prev.isSpeakerOn } : null);
  };

  const toggleCameraFlip = () => {
    setPartnerCall(prev => prev ? { ...prev, isFacingFront: !prev.isFacingFront } : null);
  };

  const fastForwardPartnerTrial = () => {
    setPartnerCall(prev => prev ? { ...prev, secondsLeft: 5 } : null);
    showToast('Fast-forwarded trial to final 5 seconds for testing.', 'info');
  };

  const simulateIncomingCall = (profile: MatrimonialProfile) => {
    setIncomingCallProfile(profile);
  };

  const acceptIncomingCall = () => {
    if (!incomingCallProfile) return;
    const prof = incomingCallProfile;
    setIncomingCallProfile(null);
    startPartnerCall(prof, 'video');
  };

  const declineIncomingCall = () => {
    setIncomingCallProfile(null);
    showToast('Call declined', 'info');
  };

  // Timer loop for Matrimonial partner call trial
  useEffect(() => {
    if (!partnerCall || partnerCall.status !== 'connected') return;
    if (partnerCall.secondsLeft <= 0) return;

    const interval = setInterval(() => {
      setPartnerCall(prev => {
        if (!prev) return null;
        if (prev.secondsLeft <= 1) {
          return { ...prev, secondsLeft: 0, status: 'trial_ended' };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [partnerCall?.status, partnerCall?.secondsLeft]);

  // ---------------- DEDICATED MATRIMONIAL CHATS PANEL ----------------
  const sendPartnerMessage = (conversationId: string, text: string) => {
    if (!text.trim()) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: PartnerChatMessage = {
      id: `pm_${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: nowTime
    };

    setMatrimonialConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        return {
          ...conv,
          lastMessage: text.trim(),
          lastMessageTime: nowTime,
          messages: [...conv.messages, userMsg]
        };
      }
      return conv;
    }));

    // Simulate courteous and authentic partner reply
    setTimeout(() => {
      const partnerReplies = [
        "Thank you for sharing that! I really appreciate how open and genuine your perspective is.",
        "That sounds wonderful. I feel our values and thoughts on this align quite nicely.",
        "I'd love to chat more about this! Shall we plan a brief video call over the weekend?",
        "That is such an interesting thought! My family and I were actually discussing something very similar recently.",
        "Delighted to hear this from you. How was the rest of your day today?"
      ];
      const replyText = partnerReplies[Math.floor(Math.random() * partnerReplies.length)];
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      setMatrimonialConversations(prev => prev.map(conv => {
        if (conv.id === conversationId) {
          const repMsg: PartnerChatMessage = {
            id: `pm_rep_${Date.now()}`,
            sender: 'partner',
            text: replyText,
            timestamp: replyTime
          };
          return {
            ...conv,
            lastMessage: replyText,
            lastMessageTime: replyTime,
            messages: [...conv.messages, repMsg]
          };
        }
        return conv;
      }));
    }, 1400);
  };

  const markPartnerConversationRead = (conversationId: string) => {
    setMatrimonialConversations(prev => prev.map(c => {
      if (c.id === conversationId && c.unreadCount > 0) {
        return { ...c, unreadCount: 0 };
      }
      return c;
    }));
  };

  const openMatrimonialChatView = (profile: MatrimonialProfile) => {
    const convId = `pconv_${profile.id}`;
    setMatrimonialConversations(prev => {
      if (prev.some(c => c.profileId === profile.id)) return prev;
      const newConv: PartnerConversation = {
        id: convId,
        profileId: profile.id,
        profile,
        unreadCount: 0,
        lastMessage: 'Conversation started',
        lastMessageTime: 'Just now',
        messages: [
          {
            id: `pm_init_${Date.now()}`,
            sender: 'partner',
            text: `Hi Arjun! Delighted to connect with you. Looking forward to our conversation.`,
            timestamp: 'Just now'
          }
        ]
      };
      return [newConv, ...prev];
    });
    setActivePartnerConversationId(convId);
    setCurrentTab('matrimonial_chats');
  };

  // ---------------- MATRIMONIAL GIFTS CART ----------------
  const addToCart = (product: Product, quantity = 1, option?: string, note?: string, giftWrap = false) => {
    setCart(prev => {
      const existingIdx = prev.findIndex(item => item.product.id === product.id && item.selectedOption === option);
      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx].quantity += quantity;
        return copy;
      }
      return [...prev, {
        id: 'cart_' + Date.now() + Math.random().toString().slice(2, 6),
        product,
        quantity,
        selectedOption: option || product.options?.[0],
        customizationNote: note,
        giftWrap
      }];
    });
    showToast(`Added "${product.name}" to Gifts Cart`, 'success');
  };

  const updateCartItemQty = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart(prev => prev.map(item => item.id === itemId ? { ...item, quantity: qty } : item));
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => prev.filter(item => item.id !== itemId));
    showToast('Item removed from cart', 'info');
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const cartItemCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const placeOrder = (shippingInfo: { recipientName: string; address: string; phone: string }): Order => {
    const shippingFee = cartTotal > 2000 ? 0 : 150;
    const tax = Math.round(cartTotal * 0.05);
    const newOrder: Order = {
      id: 'ORD-GIFT-' + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      storeType: 'gifts',
      items: [...cart],
      subtotal: cartTotal,
      shippingFee,
      tax,
      totalAmount: cartTotal + shippingFee + tax,
      status: 'Processing',
      trackingNumber: 'TRK-IN-' + Math.floor(10000000 + Math.random() * 90000000),
      recipientName: shippingInfo.recipientName,
      deliveryAddress: shippingInfo.address,
      estimatedDeliveryDate: 'In 3-4 Business Days'
    };

    setOrders(prev => [newOrder, ...prev]);
    clearCart();
    setIsCheckoutOpen(false);
    showToast(`Order #${newOrder.id} confirmed successfully!`, 'success');

    // Asynchronously sync with backend database orders table
    apiService.createOrder({
      storeType: 'gifts',
      items: newOrder.items.map(i => ({
        productId: i.product.id,
        quantity: i.quantity,
        price: i.product.price,
        name: i.product.name,
        selectedOption: i.selectedOption
      })),
      deliveryAddress: shippingInfo.address,
      customerPhone: shippingInfo.phone,
      customerName: shippingInfo.recipientName,
      customerEmail: user.email
    }).then((dbOrder: Order) => {
      // Replace with database-persisted order ID if assigned
      if (dbOrder && dbOrder.id) {
        setOrders(curr => curr.map(o => o.id === newOrder.id ? { ...o, id: dbOrder.id } : o));
      }
    }).catch((err: unknown) => {
      console.warn('Backend order persistence note:', err);
    });

    return newOrder;
  };

  // =========================================================================
  // ----------------------- ASTROLOGY FEATURES & LOGIC -----------------------
  // =========================================================================

  // Astrologer Consultation Booking
  const openBookSessionModal = (astrologer: Astrologer, defaultType: 'chat' | 'video' = 'video') => {
    setBookSessionModal({ isOpen: true, astrologer, defaultType });
  };

  const closeBookSessionModal = () => {
    setBookSessionModal({ isOpen: false, astrologer: null });
  };

  const initiateAstrologerConsultation = (astrologer: Astrologer | null, mode: 'chat' | 'call') => {
    if (!isAuthenticated) {
      setPendingAstroAction({ astrologer, mode });
      openAuthModal('login');
      showToast(
        astrologer
          ? `Please sign in to start your ${mode === 'chat' ? 'Chat' : 'Call'} consultation with ${astrologer.name}.`
          : `Please sign in to connect with a Vedic astrologer via ${mode === 'chat' ? 'Chat' : 'Call'}.`,
        'info'
      );
      return;
    }

    if (astrologer) {
      openBookSessionModal(astrologer, mode === 'chat' ? 'chat' : 'video');
    } else {
      openConsultationDirectory(mode);
    }
  };

  const confirmSessionBooking = (booking: {
    astrologerId: string;
    type: 'chat' | 'video';
    date: string;
    timeSlot: string;
    packageId?: string;
    durationMinutes: number;
    fee: number;
    birthDetails: { name: string; dob: string; time: string; place: string; topic: string };
  }): ConsultationRecord => {
    const astro = astrologers.find(a => a.id === booking.astrologerId) || astrologers[0];
    const newRecord: ConsultationRecord = {
      id: 'cons_' + Date.now(),
      astrologerId: astro.id,
      astrologerName: astro.name,
      astrologerPhoto: astro.photoUrl,
      astrologerTitle: astro.title,
      type: booking.type,
      scheduledDate: booking.date,
      scheduledTimeSlot: booking.timeSlot,
      durationMinutes: booking.durationMinutes,
      status: 'requested',
      fee: booking.fee,
      birthDetails: booking.birthDetails,
      clientEmail: user.email,
      clientPhone: user.phone
    };

    setConsultations(prev => [newRecord, ...prev]);

    // Persist authenticated customer consultation strictly under req.customer.id
    if (hasServerCustomerSession) {
      apiService
        .createCustomerConsultation({
          astrologerId: astro.id,
          astrologerName: astro.name,
          astrologerPhoto: astro.photoUrl,
          astrologerTitle: astro.title,
          type: booking.type,
          scheduledDate: booking.date,
          scheduledTimeSlot: booking.timeSlot,
          durationMinutes: booking.durationMinutes,
          fee: booking.fee,
          birthDetails: booking.birthDetails,
        })
        .then((res) => {
          if (res?.consultation?.id) {
            setConsultations((curr) =>
              curr.map((item) => (item.id === newRecord.id ? { ...item, id: res.consultation.id } : item))
            );
          }
        })
        .catch((err) => {
          console.warn('Customer consultation backend sync note:', err);
        });
    }

    // Create notification for astrologer portal
    const newNotif: AstrologerNotification = {
      id: 'anotif_' + Date.now(),
      type: 'request',
      title: 'New Consultation Request Received',
      message: `${booking.birthDetails.name} requested a ${booking.durationMinutes}-min ${booking.type === 'video' ? 'Video Call' : 'Private Chat'} for ${booking.date} (${booking.timeSlot}).`,
      timestamp: 'Just now',
      read: false,
      actionRoute: '/astrologer/requests'
    };
    setAstrologerNotifications(prev => [newNotif, ...prev]);

    closeBookSessionModal();
    showToast(`Consultation request sent to ${astro.name} for ${booking.date} (${booking.timeSlot})!`, 'success');
    return newRecord;
  };

  // 2-Minute Free Trial Consultations (Complimentary Demo — clearly separated from paid wallet flow)
  const startAstroTrial = (astrologer: Astrologer, type: ConsultationMode) => {
    const status = astrologer.availabilityStatus || (astrologer.isOnline ? 'online' : 'offline');
    if (status !== 'online') {
      showToast(`${astrologer.name} is currently ${status}. Please schedule a consultation slot instead.`, 'warning');
      return;
    }
    setAstroTrialSession({
      isOpen: true,
      astrologer,
      type,
      secondsLeft: 120, // 2-min simulated free trial
      isTrialExpired: false,
      status: 'connecting',
      isPaidWalletVerified: false,
    });

    setTimeout(() => {
      setAstroTrialSession(prev => prev ? { ...prev, status: 'active' } : null);
    }, 1000);

    showToast(`Starting 2-minute complimentary free ${type} trial with ${astrologer.name}.`, 'info');
  };

  // Server-Authoritative Paid Consultation Initiation (Phase 1 Wallet Eligibility Gate)
  const startPaidConsultation = async (
    astrologer: Astrologer,
    mode: ConsultationMode
  ): Promise<boolean> => {
    setLastConsultationError(null);

    if (!isAuthenticated) {
      openAuthModal('login');
      showToast(`Please sign in to start a ${mode} consultation with ${astrologer.name}.`, 'info');
      return false;
    }

    const localStatus = astrologer.availabilityStatus || (astrologer.isOnline ? 'online' : 'offline');
    if (localStatus !== 'online') {
      const msg =
        localStatus === 'busy'
          ? `${astrologer.name} is currently busy in another consultation. Please try again shortly or book a slot.`
          : `${astrologer.name} is currently offline. Please schedule a consultation slot instead.`;
      setLastConsultationError(msg);
      showToast(msg, 'warning');
      return false;
    }

    if (eligibilityCheckInFlightRef.current) {
      showToast('Verifying your wallet eligibility. Please wait a moment...', 'info');
      return false;
    }

    eligibilityCheckInFlightRef.current = true;
    setIsCheckingWalletEligibility(true);
    try {
      if (customerAuthSyncPromiseRef.current) {
        await customerAuthSyncPromiseRef.current;
      }
      const result = await apiService.checkConsultationWalletEligibility({
        astrologerId: astrologer.id,
        mode,
      });

      // Keep UI balance display in sync with authoritative backend balance (zero mutation)
      if (Number.isFinite(result.currentBalance)) {
        setUser((prev) =>
          prev.walletBalance === result.currentBalance
            ? prev
            : { ...prev, walletBalance: result.currentBalance }
        );
      }

      if (!result.eligible) {
        if (result.reason === 'INSUFFICIENT_BALANCE') {
          setLowWalletEligibility(result);
          return false;
        }
        const reasonMsg = result.message || 'Unable to start consultation right now.';
        setLastConsultationError(reasonMsg);
        showToast(reasonMsg, 'warning');
        return false;
      }

      // Eligible — proceed to existing consultation flow without deducting charges in Phase 1
      setLowWalletEligibility(null);
      setAstroTrialSession({
        isOpen: true,
        astrologer,
        type: mode,
        secondsLeft: Math.max(60, result.minimumStartingMinutes * 60),
        isTrialExpired: false,
        status: 'connecting',
        isPaidWalletVerified: true,
      });

      setTimeout(() => {
        setAstroTrialSession((prev) => (prev ? { ...prev, status: 'active' } : null));
      }, 900);

      showToast(
        `Wallet verified (₹${result.currentBalance.toLocaleString('en-IN')}). Connecting ${mode} consultation with ${astrologer.name}...`,
        'success'
      );
      return true;
    } catch (err: any) {
      const status: number | undefined = err?.status;
      const payload = err?.payload;

      if (status === 401) {
        openAuthModal('login');
        const msg = 'Please sign in to verify your wallet balance before starting a paid consultation.';
        setLastConsultationError(msg);
        showToast(msg, 'warning');
        return false;
      }

      if (payload && payload.reason === 'INSUFFICIENT_BALANCE') {
        setLowWalletEligibility(payload as WalletEligibilityResult);
        return false;
      }

      if (status === 409 || status === 422 || status === 404 || status === 403) {
        const msg = payload?.message || err?.message || 'Unable to start consultation right now.';
        setLastConsultationError(msg);
        showToast(msg, 'warning');
        return false;
      }

      // Fail closed: NEVER silently bypass wallet verification when API fails or DB is unavailable
      const fallbackMsg =
        'Unable to verify wallet eligibility with the server right now. Please retry shortly.';
      setLastConsultationError(fallbackMsg);
      showToast(fallbackMsg, 'error');
      return false;
    } finally {
      eligibilityCheckInFlightRef.current = false;
      setIsCheckingWalletEligibility(false);
    }
  };

  const endAstroTrial = () => {
    if (astroTrialSession) {
      showToast('Astrology consultation session ended.', 'info');
    }
    setAstroTrialSession(null);
  };

  const fastForwardAstroTrial = () => {
    setAstroTrialSession(prev => prev ? { ...prev, secondsLeft: 5 } : null);
    showToast('Fast-forwarded trial to final 5 seconds to test package reminder.', 'info');
  };

  const continuePaidAstroSession = (pkg: AstrologyPackage) => {
    setAstroTrialSession(prev => prev ? {
      ...prev,
      secondsLeft: pkg.durationMinutes * 60,
      isTrialExpired: false,
      activePackage: pkg
    } : null);
    showToast(`Activated ${pkg.name} (${pkg.durationMinutes} mins) demo package!`, 'success');
  };

  // Timer loop for Astrology 2-minute trial
  useEffect(() => {
    if (!astroTrialSession || astroTrialSession.status !== 'active') return;
    if (astroTrialSession.secondsLeft <= 0) return;

    const interval = setInterval(() => {
      setAstroTrialSession(prev => {
        if (!prev) return null;
        if (prev.secondsLeft <= 1) {
          return { ...prev, secondsLeft: 0, isTrialExpired: true };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [astroTrialSession?.status, astroTrialSession?.secondsLeft]);

  // ---------------- DEDICATED ASTROLOGER CHATS PANEL ----------------
  const sendAstrologerMessage = (conversationId: string, text: string) => {
    if (!text.trim()) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: AstrologerChatMessage = {
      id: `am_${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: nowTime
    };

    setAstrologerConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        return {
          ...conv,
          lastMessage: text.trim(),
          lastMessageTime: nowTime,
          messages: [...conv.messages, userMsg]
        };
      }
      return conv;
    }));

    // Simulate authentic astrologer counsel
    setTimeout(() => {
      const astroReplies = [
        {
          text: "Examining your transit chart, the benefic aspect of Jupiter upon the 9th house indicates auspicious expansion in your creative and life direction.",
          isRemedy: false
        },
        {
          text: "In your natal birth chart (Janma Kundli), Mercury and Venus form a harmonious placement. To strengthen communicative focus and clarity, morning Surya Arghya and reciting the Gayatri Mantra are helpful.",
          isRemedy: true
        },
        {
          text: "The current Saturn transit through Aquarius suggests patience and discipline over quick resolutions. Keep your commitments steady over the next two quarters.",
          isRemedy: false
        },
        {
          text: "Your Moon sign indicates deep intuitive sensitivity. For emotional calm during busy phases, offering fresh water to a tulsi plant in the morning brings peace.",
          isRemedy: true
        }
      ];
      const selected = astroReplies[Math.floor(Math.random() * astroReplies.length)];
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      setAstrologerConversations(prev => prev.map(conv => {
        if (conv.id === conversationId) {
          const repMsg: AstrologerChatMessage = {
            id: `am_rep_${Date.now()}`,
            sender: 'astrologer',
            text: selected.text,
            timestamp: replyTime,
            isRemedy: selected.isRemedy
          };
          return {
            ...conv,
            lastMessage: selected.text,
            lastMessageTime: replyTime,
            messages: [...conv.messages, repMsg]
          };
        }
        return conv;
      }));
    }, 1500);
  };

  const markAstrologerConversationRead = (conversationId: string) => {
    setAstrologerConversations(prev => prev.map(c => {
      if (c.id === conversationId && c.unreadCount > 0) {
        return { ...c, unreadCount: 0 };
      }
      return c;
    }));
  };

  const fastForwardAstroChatTrial = (conversationId: string) => {
    setAstrologerConversations(prev => prev.map(c => {
      if (c.id === conversationId) {
        return {
          ...c,
          secondsLeft: 5,
          sessionStatus: 'trial_active'
        };
      }
      return c;
    }));
    showToast('Fast-forwarded astrologer consultation trial to 5 seconds!', 'info');
  };

  const extendAstroChatPackage = (conversationId: string, pkg: AstrologyPackage) => {
    setAstrologerConversations(prev => prev.map(c => {
      if (c.id === conversationId) {
        return {
          ...c,
          sessionStatus: 'paid_active',
          secondsLeft: pkg.durationMinutes * 60,
          activePackageName: `${pkg.name} (${pkg.durationMinutes} mins)`
        };
      }
      return c;
    }));
    showToast(`Extended consultation with ${pkg.name}!`, 'success');
  };

  const openAstrologerChatView = (astrologer: Astrologer, consultationType?: string) => {
    const convId = `aconv_${astrologer.id}`;
    const typeLabel = consultationType || 'Vedic Kundli & Planetary Consultation';
    setAstrologerConversations(prev => {
      if (prev.some(c => c.astrologerId === astrologer.id)) return prev;
      const newConv: AstrologerConversation = {
        id: convId,
        astrologerId: astrologer.id,
        astrologer,
        consultationType: typeLabel,
        sessionStatus: 'trial_active',
        secondsLeft: 120,
        unreadCount: 0,
        lastMessage: `Namaste Arjun! Welcome to our private consultation session.`,
        lastMessageTime: 'Just now',
        messages: [
          {
            id: `am_init_${Date.now()}`,
            sender: 'astrologer',
            text: `Namaste Arjun! I am ${astrologer.name}. Welcome to our private consultation session. Please share your birth details or primary question.`,
            timestamp: 'Just now'
          }
        ]
      };
      return [newConv, ...prev];
    });
    setActiveAstrologerConversationId(convId);
    setCurrentTab('astrology_chats');
  };

  // Live Streams
  const openLiveRoom = (session: LiveStreamSession) => {
    setActiveLiveRoom(session);
  };

  const closeLiveRoom = () => {
    setActiveLiveRoom(null);
  };

  const sendLiveChatMessage = (text: string) => {
    if (!activeLiveRoom || !text.trim()) return;
    const newMsg = {
      id: 'msg_' + Date.now(),
      user: user.fullName,
      text: text.trim(),
      time: 'Just now',
      badge: 'Viewer'
    };
    setActiveLiveRoom(prev => prev ? {
      ...prev,
      chatMessages: [...prev.chatMessages, newMsg]
    } : null);
  };

  // Astrology Store Cart & Checkout
  const addToAstroCart = (product: Product, quantity = 1, option?: string, note?: string) => {
    setAstroCart(prev => {
      const existingIdx = prev.findIndex(item => item.product.id === product.id && item.selectedOption === option);
      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx].quantity += quantity;
        return copy;
      }
      return [...prev, {
        id: 'astro_cart_' + Date.now() + Math.random().toString().slice(2, 6),
        product,
        quantity,
        selectedOption: option || product.options?.[0],
        customizationNote: note
      }];
    });
    showToast(`Added "${product.name}" to Astrology Cart`, 'success');
  };

  const updateAstroCartItemQty = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromAstroCart(itemId);
      return;
    }
    setAstroCart(prev => prev.map(item => item.id === itemId ? { ...item, quantity: qty } : item));
  };

  const removeFromAstroCart = (itemId: string) => {
    setAstroCart(prev => prev.filter(item => item.id !== itemId));
    showToast('Item removed from astrology cart', 'info');
  };

  const clearAstroCart = () => setAstroCart([]);

  const astroCartTotal = astroCart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const astroCartItemCount = astroCart.reduce((acc, item) => acc + item.quantity, 0);

  const placeAstroOrder = (shippingInfo: { recipientName: string; address: string; phone: string; deliveryAddressId?: string }): Order => {
    const shippingFee = astroCartTotal > 2500 ? 0 : 200;
    const tax = Math.round(astroCartTotal * 0.03); // 3% GST on gemstones/metals
    const newOrder: Order = {
      id: 'ORD-ASTRO-' + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      storeType: 'astrology',
      items: [...astroCart],
      subtotal: astroCartTotal,
      shippingFee,
      tax,
      totalAmount: astroCartTotal + shippingFee + tax,
      status: 'Processing',
      trackingNumber: 'AM-TRK-' + Math.floor(10000000 + Math.random() * 90000000),
      recipientName: shippingInfo.recipientName,
      deliveryAddress: shippingInfo.address,
      estimatedDeliveryDate: 'In 4-5 Business Days (Includes Vedic Energization)'
    };

    setAstroOrders(prev => [newOrder, ...prev]);
    clearAstroCart();
    setIsAstroCheckoutOpen(false);
    showToast(`Order #${newOrder.id} placed! Energization protocol initiated.`, 'success');

    // Sync with authenticated customer order API when logged in, otherwise fallback to public store route
    if (hasServerCustomerSession) {
      apiService
        .createCustomerOrder({
          storeType: 'astrology',
          deliveryAddressId: shippingInfo.deliveryAddressId,
          recipientName: shippingInfo.recipientName,
          recipientPhone: shippingInfo.phone,
          deliveryAddress: shippingInfo.address,
          items: newOrder.items.map((i) => ({
            id: i.id,
            productId: i.product.id,
            quantity: i.quantity,
            selectedOption: i.selectedOption,
            product: {
              id: i.product.id,
              name: i.product.name,
              category: i.product.category,
              price: i.product.price,
              photoUrl: i.product.photoUrl,
            },
          })),
        })
        .then((res) => {
          if (res?.order?.id) {
            setAstroOrders((curr) =>
              curr.map((o) =>
                o.id === newOrder.id
                  ? { ...o, id: res.order.id, trackingNumber: res.order.trackingNumber }
                  : o
              )
            );
          }
        })
        .catch((err: unknown) => {
          console.warn('Authenticated customer astrology order persistence note:', err);
        });
    } else {
      apiService
        .createOrder({
          storeType: 'astrology',
          items: newOrder.items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
            price: i.product.price,
            name: i.product.name,
            selectedOption: i.selectedOption,
          })),
          deliveryAddress: shippingInfo.address,
          customerPhone: shippingInfo.phone,
          customerName: shippingInfo.recipientName,
          customerEmail: user.email,
        })
        .then((dbOrder: Order) => {
          if (dbOrder && dbOrder.id) {
            setAstroOrders((curr) => curr.map((o) => (o.id === newOrder.id ? { ...o, id: dbOrder.id } : o)));
          }
        })
        .catch((err: unknown) => {
          console.warn('Backend astrology order persistence note:', err);
        });
    }

    return newOrder;
  };

  // Astrologer Workspace Simulation
  const toggleAstrologerOnline = () => {
    setIsAstrologerOnline(prev => !prev);
    showToast(`Consultation availability set to ${!isAstrologerOnline ? 'Online' : 'Offline'}`, 'info');
  };

  const simulateIncomingConsultation = () => {
    const targetAstro = astrologers[0];
    setIncomingConsultationRequest({
      astrologer: targetAstro,
      clientName: 'Sunita Rao',
      type: 'video',
      topic: 'Career transit and promotion timing inquiry'
    });
  };

  const acceptIncomingConsultation = () => {
    if (!incomingConsultationRequest) return;
    const { astrologer, type } = incomingConsultationRequest;
    setIncomingConsultationRequest(null);
    startAstroTrial(astrologer, type);
    showToast('Accepted incoming consultation request from client.', 'success');
  };

  const declineIncomingConsultation = () => {
    setIncomingConsultationRequest(null);
    showToast('Declined incoming consultation request.', 'info');
  };

  // =========================================================================
  // ----------------- ASTROLOGER PORTAL IMPLEMENTATION ----------------------
  // =========================================================================

  // Navigation handlers
  const navigateAstrologer = (route: AstrologerRoute) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', route);
    }
    setAstrologerRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitAstrologerPortal = () => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
    setAstrologerRoute(null);
    setCurrentTab('astro_home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sync astrologer user & state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('app_astrologer_user', JSON.stringify(currentAstrologer));
    } catch {}
  }, [currentAstrologer]);

  useEffect(() => {
    try {
      localStorage.setItem('app_astrologer_auth_state', isAstrologerAuthenticated ? 'true' : 'false');
    } catch {}
  }, [isAstrologerAuthenticated]);

  useEffect(() => {
    try {
      localStorage.setItem('app_astrologer_notifications', JSON.stringify(astrologerNotifications));
    } catch {}
  }, [astrologerNotifications]);

  useEffect(() => {
    try {
      localStorage.setItem('app_astrologer_earnings', JSON.stringify(astrologerEarnings));
    } catch {}
  }, [astrologerEarnings]);

  // Session timer ticker
  useEffect(() => {
    let interval: any = null;
    if (activeConsultationSession && activeConsultationSession.timerRunning) {
      interval = setInterval(() => {
        setActiveConsultationSession(prev => prev ? { ...prev, secondsElapsed: prev.secondsElapsed + 1 } : null);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeConsultationSession?.timerRunning]);

  // Popstate listener for URL synchronization (Astrologer Portal, Horoscope & Astrology Service routes)
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/astrologer' || path.startsWith('/astrologer/')) {
        setAstrologerRoute(path as AstrologerRoute);
        return;
      }
      setAstrologerRoute(null);

      if (path === '/astrology/games/love-compatibility') {
        setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
        setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
        setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
        setActiveAstroSubPage(null);
        setActiveGameSlug('love-compatibility');
        setCurrentTabState('games');
        return;
      }

      if (path.startsWith('/astrology/games')) {
        setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
        setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
        setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));
        setActiveAstroSubPage(null);
        setActiveGameSlug(null);
        setCurrentTabState('games');
        return;
      }

      setActiveGameSlug(null);

      const parsedTarot = parseTarotPath(path);
      if (parsedTarot.isActive) {
        setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
        setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));
        setActiveAstroSubPage(null);
        setTarotRoute(parsedTarot);
        setCurrentTabState('astro_home');
        return;
      }
      setTarotRoute(prev => (prev.isActive ? DEFAULT_TAROT_ROUTE : prev));

      const parsedCompat = parseCompatibilityPath(path);
      if (parsedCompat.isActive) {
        setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
        setActiveAstroSubPage(null);
        setCompatibilityRoute(parsedCompat);
        setCurrentTabState('astro_home');
        return;
      }
      setCompatibilityRoute(prev => (prev.isActive ? DEFAULT_COMPATIBILITY_ROUTE : prev));

      if (path.startsWith('/astrology/horoscope')) {
        const parsedHoro = parseHoroscopeUrlState(path, window.location.search);
        setHoroscopeRoute(parsedHoro);
        setActiveAstroSubPage(null);
        setCurrentTabState('astro_home');
        return;
      }

      const parsedService = parseAstroServiceUrl(path);
      if (parsedService) {
        if (parsedService.slug === 'compatibility') {
          setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
          setActiveAstroSubPage(null);
          setCompatibilityRoute({ ...DEFAULT_COMPATIBILITY_ROUTE, isActive: true });
          setCurrentTabState('astro_home');
          return;
        }
        if (parsedService.slug === 'tarot') {
          setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
          setActiveAstroSubPage(null);
          setTarotRoute({ ...DEFAULT_TAROT_ROUTE, isActive: true });
          setCurrentTabState('astro_home');
          return;
        }
        setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
        setActiveAstroSubPage(parsedService);
        setCurrentTabState('astro_home');
        return;
      }

      const directTab = parseDirectPublicTabFromUrl(path);
      setHoroscopeRoute(prev => (prev.isActive ? { ...prev, isActive: false } : prev));
      setActiveAstroSubPage(null);
      if (directTab) {
        setCurrentTabState(directTab);
      } else if (path === '/' || path === '') {
        setCurrentTabState('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Astrologer Login
  const astrologerLogin = (email: string, _password?: string) => {
    const normalized = email.trim().toLowerCase();
    if (normalized === 'dr.kavita@astro.example' || normalized.includes('pending')) {
      setCurrentAstrologer(DEMO_PENDING_APPLICANT);
      setIsAstrologerAuthenticated(true);
      navigateAstrologer('/astrologer/dashboard');
      showToast('Logged in as Applicant (Pending Review demo profile).', 'info');
      return { success: true, status: 'pending_review' as AstrologerApprovalStatus };
    }

    // Default approved demo astrologer
    setCurrentAstrologer(INITIAL_ASTROLOGER_USER);
    setIsAstrologerAuthenticated(true);
    navigateAstrologer('/astrologer/dashboard');
    showToast('Welcome back, Acharya Vidyadhar! Astrologer Portal active.', 'success');
    return { success: true, status: 'approved' as AstrologerApprovalStatus };
  };

  // Astrologer Application / Onboarding
  const astrologerSignupApply = (data: {
    name: string;
    email: string;
    phone: string;
    title: string;
    experienceYears: number;
    expertise: string[];
    languages: string[];
    chatRatePerMinute: number;
    videoRatePerMinute: number;
    bio: string;
    idProofType?: string;
    qualificationProof?: string;
  }) => {
    const newApplicant: AstrologerUser = {
      id: 'astro_app_' + Date.now(),
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      title: data.title.trim() || 'Vedic Practitioner',
      photoUrl: ASSETS.astrologerPortraitVedic,
      expertise: data.expertise.length > 0 ? data.expertise : ['Vedic Kundli'],
      languages: data.languages.length > 0 ? data.languages : ['English', 'Hindi'],
      experienceYears: data.experienceYears || 5,
      chatRatePerMinute: data.chatRatePerMinute || 35,
      videoRatePerMinute: data.videoRatePerMinute || 50,
      bio: data.bio.trim() || 'Dedicated astrological researcher and practitioner.',
      isOnline: false,
      availableSlots: ['Tomorrow 11:00 AM', 'Tomorrow 4:00 PM'],
      status: 'pending_review',
      rating: 0,
      reviewsCount: 0,
      consultationsCount: 0,
      specialtyTag: 'Applicant',
      appliedDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      idProofType: data.idProofType || 'Aadhaar / National ID',
      qualificationProof: data.qualificationProof || 'Certificate of Jyotish'
    };

    setCurrentAstrologer(newApplicant);
    setIsAstrologerAuthenticated(true);
    navigateAstrologer('/astrologer/dashboard');
    showToast('Application submitted! Your profile is pending administrative review.', 'info');
    return { success: true };
  };

  const simulateApproveAstrologer = (_id?: string) => {
    setCurrentAstrologer(prev => ({
      ...prev,
      status: 'approved',
      approvedDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    }));
    showToast('Demo Action: Astrologer application approved! Full portal unlocked.', 'success');
  };

  const astrologerLogout = () => {
    setIsAstrologerAuthenticated(false);
    navigateAstrologer('/astrologer/login');
    showToast('Signed out of Astrologer Portal safely.', 'info');
  };

  // Consultation Requests Management
  const acceptConsultationRequest = (consultationId: string) => {
    let acceptedRecord: ConsultationRecord | undefined;
    setConsultations(prev => prev.map(c => {
      if (c.id === consultationId) {
        acceptedRecord = {
          ...c,
          status: 'scheduled',
          acceptedAt: new Date().toISOString()
        };
        return acceptedRecord;
      }
      return c;
    }));

    if (acceptedRecord) {
      // Ensure Astrologer Conversation exists
      const targetAstro = astrologers.find(a => a.id === acceptedRecord!.astrologerId) || astrologers[0];
      const convId = `aconv_${targetAstro.id}`;
      setAstrologerConversations(prev => {
        if (prev.some(c => c.id === convId)) return prev;
        const newConv: AstrologerConversation = {
          id: convId,
          astrologerId: targetAstro.id,
          astrologer: targetAstro,
          consultationType: `${acceptedRecord!.durationMinutes}-min ${acceptedRecord!.type} consultation`,
          sessionStatus: 'scheduled',
          secondsLeft: acceptedRecord!.durationMinutes * 60,
          unreadCount: 0,
          lastMessage: `Session confirmed for ${acceptedRecord!.scheduledDate} at ${acceptedRecord!.scheduledTimeSlot}`,
          lastMessageTime: 'Just now',
          messages: [
            {
              id: 'm_init_astro_' + Date.now(),
              sender: 'astrologer',
              text: `Namaste! I have accepted your ${acceptedRecord!.durationMinutes}-minute ${acceptedRecord!.type} consultation scheduled for ${acceptedRecord!.scheduledDate} (${acceptedRecord!.scheduledTimeSlot}). Looking forward to examining your chart details.`,
              timestamp: 'Just now'
            }
          ]
        };
        return [newConv, ...prev];
      });

      // Add Notification
      const notif: AstrologerNotification = {
        id: 'anotif_' + Date.now(),
        type: 'consultation',
        title: 'Consultation Scheduled',
        message: `Session with ${acceptedRecord.birthDetails?.name || 'Client'} confirmed for ${acceptedRecord.scheduledDate}.`,
        timestamp: 'Just now',
        read: false,
        actionRoute: '/astrologer/consultations'
      };
      setAstrologerNotifications(prev => [notif, ...prev]);

      showToast(`Accepted consultation request from ${acceptedRecord.birthDetails?.name || 'Client'}!`, 'success');
    }
  };

  const declineConsultationRequest = (consultationId: string, reason?: string) => {
    let declinedFee = 0;
    setConsultations(prev => prev.map(c => {
      if (c.id === consultationId) {
        declinedFee = c.fee;
        return {
          ...c,
          status: 'declined',
          declinedReason: reason || 'Practitioner slot conflict. Fee automatically credited back to demo wallet.'
        };
      }
      return c;
    }));

    // Refund customer wallet if fee was paid
    if (declinedFee > 0) {
      setUser(prev => ({ ...prev, walletBalance: prev.walletBalance + declinedFee }));
    }

    showToast('Consultation request declined. Client notified and refunded.', 'info');
  };

  // Start & Complete Consultation Sessions
  const startConsultationSession = (consultationId: string) => {
    setConsultations(prev => prev.map(c => c.id === consultationId ? { ...c, status: 'in_progress' } : c));
    setActiveConsultationSession({
      consultationId,
      secondsElapsed: 0,
      timerRunning: true
    });
    showToast('Consultation session started! Real-time session timer is active.', 'info');
  };

  const completeConsultationSession = (consultationId: string, summaryNotes?: string, remedies?: string[]) => {
    let completedFee = 1200;
    let clientName = 'Client';
    let consultType: ConsultationMode = 'video';
    let durationMins = 30;

    setConsultations(prev => prev.map(c => {
      if (c.id === consultationId) {
        completedFee = c.fee;
        clientName = c.birthDetails?.name || c.astrologerName;
        consultType = c.type;
        durationMins = c.durationMinutes;
        return {
          ...c,
          status: 'completed',
          summaryNotes: summaryNotes || 'Detailed natal transit discussion completed. Astrological remedies shared with client.',
          remediesRecommended: remedies || ['Chant Gayatri Mantra at sunrise', 'Wear light yellow or cream attire on Thursdays'],
          completedAt: new Date().toISOString()
        };
      }
      return c;
    }));

    setActiveConsultationSession(null);

    // Record earnings (85% practitioner split, 15% platform fee)
    const practitionerSplit = Math.round(completedFee * 0.85);
    const platformCommission = completedFee - practitionerSplit;
    const newEarning: AstrologerEarningRecord = {
      id: 'earn_' + Date.now(),
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      consultationId,
      clientName,
      type: consultType,
      durationMinutes: durationMins,
      grossFee: completedFee,
      practitionerSplit,
      platformCommission,
      payoutStatus: 'available'
    };
    setAstrologerEarnings(prev => [newEarning, ...prev]);

    showToast(`Consultation completed! ₹${practitionerSplit.toLocaleString()} added to your practitioner balance.`, 'success');
  };

  // Availability & Schedule
  const toggleAstrologerAvailability = () => {
    const nextOnline = !currentAstrologer.isOnline;
    setCurrentAstrologer(prev => ({ ...prev, isOnline: nextOnline }));
    setAstrologers(prev => prev.map(a => a.id === currentAstrologer.id ? { ...a, isOnline: nextOnline } : a));
    showToast(`Practitioner status set to: ${nextOnline ? 'Online (Accepting Instant Queries)' : 'Offline / Away'}`, 'info');
  };

  const addScheduleSlot = (slot: string): boolean => {
    const trimmed = slot.trim();
    if (!trimmed) return false;
    if (currentAstrologer.availableSlots.includes(trimmed)) {
      showToast('This time slot already exists in your schedule.', 'error');
      return false;
    }

    const updatedSlots = [...currentAstrologer.availableSlots, trimmed];
    setCurrentAstrologer(prev => ({ ...prev, availableSlots: updatedSlots }));
    setAstrologers(prev => prev.map(a => a.id === currentAstrologer.id ? { ...a, availableSlots: updatedSlots } : a));
    showToast(`Time slot "${trimmed}" added to customer-facing schedule!`, 'success');
    return true;
  };

  const removeScheduleSlot = (slot: string) => {
    const updatedSlots = currentAstrologer.availableSlots.filter(s => s !== slot);
    setCurrentAstrologer(prev => ({ ...prev, availableSlots: updatedSlots }));
    setAstrologers(prev => prev.map(a => a.id === currentAstrologer.id ? { ...a, availableSlots: updatedSlots } : a));
    showToast(`Time slot "${slot}" removed.`, 'info');
  };

  // Profile Updates
  const updateAstrologerProfile = (updates: Partial<AstrologerUser>) => {
    setCurrentAstrologer(prev => {
      const updated = { ...prev, ...updates };
      // Sync matching entry in customer astrologers directory
      setAstrologers(astroList => astroList.map(a => {
        if (a.id === prev.id) {
          return {
            ...a,
            name: updated.name,
            title: updated.title,
            bio: updated.bio,
            photoUrl: updated.photoUrl,
            chatRatePerMinute: updated.chatRatePerMinute,
            videoRatePerMinute: updated.videoRatePerMinute,
            expertise: updated.expertise,
            languages: updated.languages,
            experienceYears: updated.experienceYears
          };
        }
        return a;
      }));
      return updated;
    });
    showToast('Practitioner profile updated and synced with customer directory!', 'success');
  };

  // Live Broadcast Simulation
  const startLiveBroadcast = (topic?: string) => {
    setIsLiveBroadcasting(true);
    showToast(`Live broadcast started on: "${topic || 'Vedic Transit & Community Q&A'}"`, 'info');
  };

  const endLiveBroadcast = () => {
    setIsLiveBroadcasting(false);
    showToast('Live broadcast ended.', 'info');
  };

  // Notifications
  const markAstrologerNotificationRead = (id: string) => {
    setAstrologerNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllAstrologerNotificationsRead = () => {
    setAstrologerNotifications(prev => prev.map(n => ({ ...n, read: true })));
    showToast('All notifications marked as read.', 'info');
  };

  const unreadAstrologerNotificationsCount = astrologerNotifications.filter(n => !n.read).length;

  // Earnings & Payout Request
  const requestAstrologerPayout = (amount: number): boolean => {
    setAstrologerEarnings(prev => prev.map(e => e.payoutStatus === 'available' ? { ...e, payoutStatus: 'pending' } : e));
    showToast(`Simulated NEFT payout request of ₹${amount.toLocaleString()} submitted for bank processing.`, 'success');
    return true;
  };

  return (
    <AppContext.Provider
      value={{
        // Navigation
        currentTab,
        setCurrentTab,
        accountSubTab,
        setAccountSubTab,
        astroAccountSubTab,
        setAstroAccountSubTab,
        goToAstrology,
        backToMatrimonial,
        activeAstroSubPage,
        openAstroSubPage,
        clearAstroSubPage,
        horoscopeRoute,
        navigateHoroscope,
        closeHoroscopeView,
        compatibilityRoute,
        navigateCompatibility,
        tarotRoute,
        navigateTarot,
        compatibilityVedicInsights,
        compatibilityVedicInputs,
        setCompatibilityVedicSession,
        clearCompatibilityVedicSession,
        consultationModeFilter,
        setConsultationModeFilter,
        openConsultationDirectory,
        initiateAstrologerConsultation,

        // Games Navigation
        activeGameSlug,
        openGame,
        closeGame,

        // User & Auth
        user,
        updateUser,
        submitVerification,
        upgradeMembership,
        rechargeCallingPackage,
        addWalletFunds,
        isAuthenticated,
        hasServerCustomerSession,
        isCustomerSessionHydrating,
        hydrateAuthenticatedCustomer,
        login,
        signup,
        logout,
        switchRole,
        isAuthModalOpen,
        authModalMode,
        authModalRedirectTab,
        openAuthModal,
        closeAuthModal,
        isProfileModalOpen,
        openProfileModal,
        closeProfileModal,

        // Matrimonial Profiles
        profiles,
        selectedProfile,
        setSelectedProfile,
        toggleShortlist,
        sendConnectionRequest,
        withdrawConnectionRequest,
        acceptConnectionRequest,
        declineConnectionRequest,

        // Matrimonial Modals
        isEditProfileOpen,
        setIsEditProfileOpen,
        isVerificationModalOpen,
        setIsVerificationModalOpen,
        isMembershipModalOpen,
        setIsMembershipModalOpen,
        isCallingPackageModalOpen,
        setIsCallingPackageModalOpen,

        // Partner Chat & Call
        partnerChatProfile,
        openPartnerChat,
        closePartnerChat,
        partnerCall,
        startPartnerCall,
        endPartnerCall,
        toggleMute,
        toggleCamera,
        toggleSpeaker,
        toggleCameraFlip,
        fastForwardPartnerTrial,
        incomingCallProfile,
        simulateIncomingCall,
        acceptIncomingCall,
        declineIncomingCall,
        callLogs,

        // Dedicated Matrimonial Chat Panel
        matrimonialConversations,
        activePartnerConversationId,
        setActivePartnerConversationId,
        sendPartnerMessage,
        markPartnerConversationRead,
        openMatrimonialChatView,
        totalMatrimonialUnread,

        // Gifts Store & Cart
        products,
        selectedProduct,
        setSelectedProduct,
        cart,
        addToCart,
        updateCartItemQty,
        removeFromCart,
        clearCart,
        cartTotal,
        cartItemCount,
        isCartOpen,
        setIsCartOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
        orders,
        placeOrder,

        // Astrology Features
        astrologers,
        selectedAstrologer,
        setSelectedAstrologer,
        bookSessionModal,
        openBookSessionModal,
        closeBookSessionModal,
        confirmSessionBooking,
        consultations,

        astroTrialSession,
        startAstroTrial,
        startPaidConsultation,
        endAstroTrial,
        fastForwardAstroTrial,
        continuePaidAstroSession,
        lowWalletEligibility,
        closeLowWalletModal,
        isCheckingWalletEligibility,
        lastConsultationError,
        clearConsultationError,

        // Dedicated Astrologer Chat Panel
        astrologerConversations,
        activeAstrologerConversationId,
        setActiveAstrologerConversationId,
        sendAstrologerMessage,
        markAstrologerConversationRead,
        fastForwardAstroChatTrial,
        extendAstroChatPackage,
        openAstrologerChatView,
        totalAstrologyUnread,

        liveSessions,
        activeLiveRoom,
        openLiveRoom,
        closeLiveRoom,
        sendLiveChatMessage,

        astroCart,
        addToAstroCart,
        updateAstroCartItemQty,
        removeFromAstroCart,
        clearAstroCart,
        astroCartTotal,
        astroCartItemCount,
        isAstroCartOpen,
        setIsAstroCartOpen,
        isAstroCheckoutOpen,
        setIsAstroCheckoutOpen,
        astroOrders,
        placeAstroOrder,

        isAstrologerOnline,
        toggleAstrologerOnline,
        incomingConsultationRequest,
        simulateIncomingConsultation,
        acceptIncomingConsultation,
        declineIncomingConsultation,

        // Astrologer Portal Dedicated Application
        astrologerRoute,
        navigateAstrologer,
        exitAstrologerPortal,
        currentAstrologer,
        updateAstrologerProfile,
        isAstrologerAuthenticated,
        astrologerLogin,
        astrologerSignupApply,
        astrologerLogout,
        simulateApproveAstrologer,

        acceptConsultationRequest,
        declineConsultationRequest,
        startConsultationSession,
        completeConsultationSession,
        activeConsultationSession,

        toggleAstrologerAvailability,
        addScheduleSlot,
        removeScheduleSlot,

        isLiveBroadcasting,
        startLiveBroadcast,
        endLiveBroadcast,

        astrologerNotifications,
        markAstrologerNotificationRead,
        markAllAstrologerNotificationsRead,
        unreadAstrologerNotificationsCount,

        astrologerEarnings,
        requestAstrologerPayout,

        // Reels & Stories
        activeReel,
        openReel,
        closeReel,
        matrimonialReels,
        astrologyReels,
        successStories,

        toasts,
        showToast,
        removeToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
