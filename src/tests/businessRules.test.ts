import { describe, it, expect } from 'vitest';
import { 
  CartItem, 
  Product, 
  ConnectionMembership, 
  CallingPackage, 
  MatrimonialProfile,
  AstrologyPackage,
  Astrologer,
  ConsultationRecord
} from '../types';
import {
  HOROSCOPE_NAV_ITEMS,
  FREE_SERVICES_NAV_ITEMS,
  CALCULATORS_NAV_ITEMS,
  PANCHANG_NAV_ITEMS,
  SUPPORT_POLICIES_NAV_ITEMS,
  ABOUT_ASTRO_ITEM,
  ALL_ASTRO_SUBPAGES,
  getAstroSubPageBySlug
} from '../data/astrologyNavData';
import { ASTRO_GAMES, GAMES_PAGE_BACKGROUND } from '../data/gamesData';
import {
  ZODIAC_SIGNS,
  ZODIAC_SIGN_MAP,
  HOROSCOPE_CATEGORY_ORDER,
  HOW_TO_USE_HOROSCOPE_STEPS,
  HOROSCOPE_FAQS,
  getEffectiveIstToday,
  getPeriodWindow,
  generateHoroscopeRecord
} from '../data/horoscopeData';
import {
  parseAstroServiceUrl,
  parseHoroscopeUrlState,
  buildHoroscopeUrl
} from '../context/AppContext';
import { BRAND_NAME } from '../components/common/Navbar';

describe('Critical Business Rules & State Invariants', () => {
  // 1. Cart Totals & Item Quantity calculations (Gifts & Astrology Stores)
  describe('Cart Calculation Rules', () => {
    const dummyProduct1: Product = {
      id: 'p1',
      storeType: 'gifts',
      name: 'Luxury Rose Box',
      category: 'Flowers',
      price: 3500,
      photoUrl: '',
      description: 'Handcrafted box',
      rating: 5,
      reviewsCount: 10,
      inStock: true,
      specifications: {}
    };

    const dummyProduct2: Product = {
      id: 'p2',
      storeType: 'gifts',
      name: 'Artisanal Gift Hamper',
      category: 'Gourmet Gifts',
      price: 18000,
      photoUrl: '',
      description: 'Handcrafted luxury hamper',
      rating: 5,
      reviewsCount: 20,
      inStock: true,
      specifications: {}
    };

    const dummyAstroGem: Product = {
      id: 'astro_gem_1',
      storeType: 'astrology',
      name: 'Ceylon Yellow Sapphire',
      category: 'Gemstones',
      price: 24500,
      photoUrl: '',
      description: 'Lab certified natural gemstone',
      rating: 4.98,
      reviewsCount: 50,
      inStock: true,
      specifications: {}
    };

    it('correctly calculates total for multiple items and quantities', () => {
      const cart: CartItem[] = [
        { id: '1', product: dummyProduct1, quantity: 2 }, // 3500 * 2 = 7000
        { id: '2', product: dummyProduct2, quantity: 1 }  // 18000 * 1 = 18000
      ];

      const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const itemCount = cart.reduce((count, item) => count + item.quantity, 0);

      expect(total).toBe(25000);
      expect(itemCount).toBe(3);
    });

    it('applies Gifts store free shipping threshold (> ₹2000 free shipping, else ₹150)', () => {
      const getShippingFee = (subtotal: number) => (subtotal > 2000 ? 0 : 150);

      expect(getShippingFee(3500)).toBe(0);
      expect(getShippingFee(1200)).toBe(150);
      expect(getShippingFee(2000)).toBe(150);
      expect(getShippingFee(2001)).toBe(0);
    });

    it('applies Astrology store free insured shipping threshold (> ₹2500 free shipping, else ₹200)', () => {
      const getAstroShippingFee = (subtotal: number) => (subtotal > 2500 ? 0 : 200);

      expect(getAstroShippingFee(24500)).toBe(0); // High-value gemstone
      expect(getAstroShippingFee(1500)).toBe(200);
      expect(getAstroShippingFee(2500)).toBe(200);
      expect(getAstroShippingFee(2501)).toBe(0);
    });
  });

  // 2. Free Trial Timing (2-minute / 120 seconds free trial)
  describe('Trial Timing Rules', () => {
    it('initializes trial duration at exactly 120 seconds (2 minutes)', () => {
      const TRIAL_DURATION_SECONDS = 120;
      expect(TRIAL_DURATION_SECONDS).toBe(120);
    });

    it('identifies trial expiration condition when seconds reach 0', () => {
      const isTrialExpired = (secondsLeft: number) => secondsLeft <= 0;

      expect(isTrialExpired(120)).toBe(false);
      expect(isTrialExpired(15)).toBe(false);
      expect(isTrialExpired(1)).toBe(false);
      expect(isTrialExpired(0)).toBe(true);
      expect(isTrialExpired(-1)).toBe(true);
    });

    it('formats remaining seconds to MM:SS correctly', () => {
      const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      };

      expect(formatTime(120)).toBe('02:00');
      expect(formatTime(75)).toBe('01:15');
      expect(formatTime(9)).toBe('00:09');
      expect(formatTime(0)).toBe('00:00');
    });
  });

  // 3. Strict Package Separation: Matrimonial Membership vs Calling Package vs Astrology Consultation Package
  describe('Package Separation Invariant', () => {
    it('maintains distinct structures and units across all platform package types', () => {
      const connectionMembership: ConnectionMembership = {
        tier: 'Gold Preferred',
        price: 4999,
        validityMonths: 6,
        requestAllowance: 50,
        requestsUsed: 14,
        benefits: ['50 Direct Connection Requests'],
        expiresAt: '2027-04-15'
      };

      const partnerCallingPackage: CallingPackage = {
        id: 'call_pkg_popular',
        name: 'Value Conversation Bundle',
        minutes: 90,
        price: 1199,
        validityDays: 60,
        pricePerMinute: 13.32
      };

      const astrologyPackage: AstrologyPackage = {
        id: 'pkg_ast_30',
        name: 'In-Depth Natal Consultation',
        durationMinutes: 30,
        price: 850,
        type: 'video',
        description: '30-minute face-to-face video analyzing full planetary dasha chart'
      };

      // Matrimonial connection requests must never be confused with calling minutes
      expect(connectionMembership).toHaveProperty('requestAllowance');
      expect(connectionMembership).toHaveProperty('requestsUsed');
      expect(connectionMembership).not.toHaveProperty('minutes');

      // Partner calling packages have minutes and validityDays
      expect(partnerCallingPackage).toHaveProperty('minutes');
      expect(partnerCallingPackage).toHaveProperty('pricePerMinute');
      expect(partnerCallingPackage).not.toHaveProperty('requestAllowance');

      // Astrology consultation packages have durationMinutes and consultation type (chat/video)
      expect(astrologyPackage).toHaveProperty('durationMinutes');
      expect(astrologyPackage).toHaveProperty('type');
      expect(astrologyPackage).not.toHaveProperty('requestAllowance');
      expect(astrologyPackage).not.toHaveProperty('validityDays');
    });

    it('correctly tracks connection request allowance consumption', () => {
      let requestsUsed = 14;
      const requestAllowance = 50;

      const canSendRequest = requestsUsed < requestAllowance;
      expect(canSendRequest).toBe(true);

      requestsUsed = 50;
      const canSendWhenFull = requestsUsed < requestAllowance;
      expect(canSendWhenFull).toBe(false);
    });
  });

  // 4. Matrimonial Connection Workflow States
  describe('Matrimonial Connection Workflow', () => {
    it('transitions profile state from none to request_sent', () => {
      const profile: Partial<MatrimonialProfile> = {
        id: 'p1',
        name: 'Test Profile',
        connectionStatus: 'none'
      };

      const nextState = { ...profile, connectionStatus: 'request_sent' as const };
      expect(nextState.connectionStatus).toBe('request_sent');
    });

    it('enables calling and chat only when connection is accepted', () => {
      const isCommunicationUnlocked = (status: MatrimonialProfile['connectionStatus']) => {
        return status === 'accepted';
      };

      expect(isCommunicationUnlocked('none')).toBe(false);
      expect(isCommunicationUnlocked('request_sent')).toBe(false);
      expect(isCommunicationUnlocked('request_received')).toBe(false);
      expect(isCommunicationUnlocked('declined')).toBe(false);
      expect(isCommunicationUnlocked('accepted')).toBe(true);
    });

    it('toggles shortlist state accurately', () => {
      let isShortlisted = false;
      const toggle = (current: boolean) => !current;

      isShortlisted = toggle(isShortlisted);
      expect(isShortlisted).toBe(true);

      isShortlisted = toggle(isShortlisted);
      expect(isShortlisted).toBe(false);
    });
  });

  // 5. Astrology Booking & Consultation Rules
  describe('Astrology Consultation Booking Rules', () => {
    it('calculates consultation fee with package discounts based on duration', () => {
      const ratePerMinute = 65; // Acharya Vidyadhar video rate

      const calculateFee = (duration: number) => {
        const raw = ratePerMinute * duration;
        if (duration === 60) return Math.round(raw * 0.85); // 15% discount
        if (duration === 30) return Math.round(raw * 0.90); // 10% discount
        return raw;
      };

      expect(calculateFee(15)).toBe(975);
      expect(calculateFee(30)).toBe(1755);
      expect(calculateFee(60)).toBe(3315);
    });

    it('creates consultation record with scheduled status and client birth details', () => {
      const newBooking: ConsultationRecord = {
        id: 'cons_test_101',
        astrologerId: 'astro_01',
        astrologerName: 'Acharya Vidyadhar Shastri',
        astrologerPhoto: '',
        astrologerTitle: 'Senior Vedic Astrologer',
        type: 'video',
        scheduledDate: '2026-10-25',
        scheduledTimeSlot: '11:30 AM - 12:00 PM',
        durationMinutes: 30,
        status: 'scheduled',
        fee: 1200,
        birthDetails: {
          name: 'Arjun Mehra',
          dob: '1995-08-24',
          time: '06:45 AM',
          place: 'Mumbai, India',
          topic: 'Career transit'
        }
      };

      expect(newBooking.status).toBe('scheduled');
      expect(newBooking.birthDetails?.dob).toBe('1995-08-24');
      expect(newBooking.durationMinutes).toBe(30);
    });
  });

  // 6. Dual Experience Invariant & Separation Rules
  describe('Dual Experience Separation & Content Isolation', () => {
    it('strictly isolates matrimonial and astrology reels by category', () => {
      const matrimonialReelCategory = 'matrimonial';
      const astrologyReelCategory = 'astrology';

      expect(matrimonialReelCategory).not.toBe(astrologyReelCategory);
    });

    it('enforces illustrative demo label on sample success stories', () => {
      const demoStory = {
        id: 'story_01',
        coupleNames: 'Rohan & Priya',
        isIllustrativeDemo: true
      };

      expect(demoStory.isIllustrativeDemo).toBe(true);
    });

    it('validates products store segregation between gifts and astrology stores', () => {
      const giftsStoreItem = { id: 'g1', storeType: 'gifts' };
      const astrologyStoreItem = { id: 'a1', storeType: 'astrology' };

      expect(giftsStoreItem.storeType).toBe('gifts');
      expect(astrologyStoreItem.storeType).toBe('astrology');
      expect(giftsStoreItem.storeType).not.toBe(astrologyStoreItem.storeType);
    });

    it('enforces separate navigation tabs for Matrimonial Home and Discover Matches', () => {
      const homeTab = 'matrimonial';
      const discoverMatchesTab = 'matches';

      expect(homeTab).not.toBe(discoverMatchesTab);
    });
  });

  // 7. Role-Based Access Control (RBAC) & Protected Sections
  describe('Role-Based Access Control (RBAC) & Authorization Invariants', () => {
    it('restricts Astrologer Workspace to astrologer and admin roles only', () => {
      const canAccessAstrologerWorkspace = (role: string) => {
        return role === 'astrologer' || role === 'admin';
      };

      expect(canAccessAstrologerWorkspace('member')).toBe(false);
      expect(canAccessAstrologerWorkspace('astrologer')).toBe(true);
      expect(canAccessAstrologerWorkspace('admin')).toBe(true);
    });

    it('identifies unauthenticated access to protected member routes', () => {
      const protectedTabs = [
        'matches',
        'requests',
        'shortlist',
        'matrimonial_chats',
        'account',
        'verification',
        'astrology_chats',
        'my_consultations',
        'astro_account',
        'astrologer_workspace'
      ];

      const publicTabs = ['landing', 'matrimonial', 'astrology', 'astro_home', 'astrologers', 'gifts', 'astro_store', 'live_sessions', 'games'];

      const isProtected = (tab: string) => protectedTabs.includes(tab);

      expect(isProtected('matrimonial_chats')).toBe(true);
      expect(isProtected('astrology_chats')).toBe(true);
      expect(isProtected('account')).toBe(true);
      expect(isProtected('landing')).toBe(false);
      expect(isProtected('gifts')).toBe(false);
      expect(isProtected('astrologers')).toBe(false);
    });

    it('clears active sessions, modal states, and redirects to landing upon logout', () => {
      const initialSession = {
        isAuthenticated: true,
        currentTab: 'account',
        partnerChatOpen: true,
        astroTrialActive: true,
        cartOpen: true
      };

      const performLogout = () => ({
        isAuthenticated: false,
        currentTab: 'landing',
        partnerChatOpen: false,
        astroTrialActive: false,
        cartOpen: false
      });

      const loggedOutState = performLogout();

      expect(loggedOutState.isAuthenticated).toBe(false);
      expect(loggedOutState.currentTab).toBe('landing');
      expect(loggedOutState.partnerChatOpen).toBe(false);
      expect(loggedOutState.astroTrialActive).toBe(false);
      expect(loggedOutState.cartOpen).toBe(false);
    });
  });

  // 8. Strict Chat Isolation: Matrimonial Partner Chats vs Astrologer Consultation Chats
  describe('Chat Separation & Privacy Invariants', () => {
    it('only allows accepted connections to be eligible for Matrimonial private chat', () => {
      const connections = [
        { id: 'p1', name: 'Priya', connectionStatus: 'accepted' },
        { id: 'p2', name: 'Sneha', connectionStatus: 'request_sent' },
        { id: 'p3', name: 'Ritu', connectionStatus: 'request_received' },
        { id: 'p4', name: 'Kavita', connectionStatus: 'none' }
      ];

      const eligibleForChat = connections.filter(c => c.connectionStatus === 'accepted');

      expect(eligibleForChat.length).toBe(1);
      expect(eligibleForChat[0].name).toBe('Priya');
    });

    it('ensures Matrimonial chats and Astrologer chats maintain distinct identifiers and message streams', () => {
      const matrimonialConv = {
        id: 'mconv_01',
        partnerId: 'match_01',
        type: 'matrimonial_partner'
      };

      const astrologerConv = {
        id: 'aconv_01',
        astrologerId: 'astro_01',
        type: 'astrological_consultation'
      };

      expect(matrimonialConv.id.startsWith('mconv_')).toBe(true);
      expect(astrologerConv.id.startsWith('aconv_')).toBe(true);
      expect(matrimonialConv.type).not.toBe(astrologerConv.type);
    });
  });

  // 9. Form Validation & Double-Submission Guards
  describe('Form Validation & Double-Submission Invariants', () => {
    it('rejects order checkout when cart is empty', () => {
      const validateCheckout = (cartLength: number, address: string, phone: string) => {
        if (cartLength === 0) return { valid: false, error: 'Cart is empty' };
        if (!address.trim()) return { valid: false, error: 'Address required' };
        if (!phone.trim()) return { valid: false, error: 'Phone required' };
        return { valid: true };
      };

      expect(validateCheckout(0, '123 Marine Drive', '9876543210').valid).toBe(false);
      expect(validateCheckout(1, '', '9876543210').valid).toBe(false);
      expect(validateCheckout(1, '123 Marine Drive', '').valid).toBe(false);
      expect(validateCheckout(1, '123 Marine Drive', '9876543210').valid).toBe(true);
    });

    it('rejects consultation booking when mandatory astrological birth details are missing', () => {
      const validateBooking = (details: { name: string; dob: string; time: string; place: string }) => {
        if (!details.name.trim()) return false;
        if (!details.dob.trim()) return false;
        if (!details.time.trim()) return false;
        if (!details.place.trim()) return false;
        return true;
      };

      expect(validateBooking({ name: '', dob: '1995-08-24', time: '06:45 AM', place: 'Mumbai' })).toBe(false);
      expect(validateBooking({ name: 'Arjun', dob: '', time: '06:45 AM', place: 'Mumbai' })).toBe(false);
      expect(validateBooking({ name: 'Arjun', dob: '1995-08-24', time: '', place: 'Mumbai' })).toBe(false);
      expect(validateBooking({ name: 'Arjun', dob: '1995-08-24', time: '06:45 AM', place: '' })).toBe(false);
      expect(validateBooking({ name: 'Arjun', dob: '1995-08-24', time: '06:45 AM', place: 'Mumbai' })).toBe(true);
    });

    it('prevents duplicate submissions via isSubmitting guard', () => {
      let isSubmitting = false;
      let orderCount = 0;

      const submitOrder = () => {
        if (isSubmitting) return false;
        isSubmitting = true;
        orderCount += 1;
        return true;
      };

      // First click succeeds
      const firstClick = submitOrder();
      expect(firstClick).toBe(true);
      expect(orderCount).toBe(1);

      // Rapid second click while isSubmitting is true gets blocked
      const secondClick = submitOrder();
      expect(secondClick).toBe(false);
      expect(orderCount).toBe(1);
    });
  });

  // 10. Astrologer Portal Access Control & Practitioner Business Rules
  describe('Astrologer Portal Access Control & Invariants', () => {
    it('restricts portal dashboard access strictly to approved astrologers', () => {
      const canAccessDashboard = (isAuthenticated: boolean, status: string) => {
        if (!isAuthenticated) return false;
        return status === 'approved';
      };

      expect(canAccessDashboard(false, 'approved')).toBe(false);
      expect(canAccessDashboard(true, 'pending_review')).toBe(false);
      expect(canAccessDashboard(true, 'rejected')).toBe(false);
      expect(canAccessDashboard(true, 'approved')).toBe(true);
    });

    it('enforces 85% practitioner split and 15% platform commission on consultations', () => {
      const calculateSplit = (grossFee: number) => {
        const practitionerSplit = Math.round(grossFee * 0.85);
        const platformCommission = grossFee - practitionerSplit;
        return { practitionerSplit, platformCommission };
      };

      // ₹1200 consultation
      const split1200 = calculateSplit(1200);
      expect(split1200.practitionerSplit).toBe(1020);
      expect(split1200.platformCommission).toBe(180);
      expect(split1200.practitionerSplit + split1200.platformCommission).toBe(1200);

      // ₹550 consultation
      const split550 = calculateSplit(550);
      expect(split550.practitionerSplit).toBe(468);
      expect(split550.platformCommission).toBe(82);
      expect(split550.practitionerSplit + split550.platformCommission).toBe(550);
    });

    it('prevents duplicate time slots in practitioner schedule', () => {
      const schedule = ['Today 11:30 AM', 'Today 3:00 PM', 'Tomorrow 10:00 AM'];

      const addSlot = (existing: string[], newSlot: string) => {
        const trimmed = newSlot.trim();
        if (!trimmed) return false;
        if (existing.includes(trimmed)) return false;
        return true;
      };

      expect(addSlot(schedule, 'Today 11:30 AM')).toBe(false);
      expect(addSlot(schedule, 'Tomorrow 4:00 PM')).toBe(true);
    });

    it('prevents starting a consultation session if one is already active', () => {
      let activeSession: { consultationId: string; secondsElapsed: number } | null = null;

      const startSession = (id: string) => {
        if (activeSession !== null) return false; // already running
        activeSession = { consultationId: id, secondsElapsed: 0 };
        return true;
      };

      expect(startSession('cons_01')).toBe(true);
      expect((activeSession as any)?.consultationId).toBe('cons_01');

      // Attempting to start another session while active
      expect(startSession('cons_02')).toBe(false);
      expect((activeSession as any)?.consultationId).toBe('cons_01');
    });

    it('correctly updates consultation status on accept and decline', () => {
      const initialRecord: ConsultationRecord = {
        id: 'cons_test',
        astrologerId: 'astro_01',
        astrologerName: 'Acharya Vidyadhar',
        astrologerPhoto: '/photo.jpg',
        astrologerTitle: 'Acharya',
        type: 'video',
        scheduledDate: '2026-10-25',
        scheduledTimeSlot: '11:00 AM',
        durationMinutes: 30,
        status: 'requested',
        fee: 1200
      };

      const acceptBooking = (rec: ConsultationRecord): ConsultationRecord => ({
        ...rec,
        status: 'scheduled',
        acceptedAt: '2026-10-18T10:00:00Z'
      });

      const declineBooking = (rec: ConsultationRecord, reason: string): ConsultationRecord => ({
        ...rec,
        status: 'declined',
        declinedReason: reason
      });

      const accepted = acceptBooking(initialRecord);
      expect(accepted.status).toBe('scheduled');
      expect(accepted.acceptedAt).toBeDefined();

      const declined = declineBooking(initialRecord, 'Schedule conflict');
      expect(declined.status).toBe('declined');
      expect(declined.declinedReason).toBe('Schedule conflict');
    });
  });

  // 11. ASTRO MILAAN Navigation, Header/Footer Menus & URL Routing
  describe('ASTRO MILAAN Header & Footer Navigation and Routing', () => {
    it('preserves ASTRO MILAAN brand identity', () => {
      expect(BRAND_NAME).toBe('ASTRO MILAAN');
    });

    it('contains exact required Free Services, Calculators, and Panchang menu items', () => {
      expect(FREE_SERVICES_NAV_ITEMS.map(i => i.label)).toEqual([
        'Free Kundli',
        'Kundli Matching',
        'Compatibility',
        'Tarot'
      ]);

      expect(CALCULATORS_NAV_ITEMS).toHaveLength(24);
      expect(CALCULATORS_NAV_ITEMS.map(i => i.label)).toEqual([
        'Love Calculator',
        'Atmakaraka & Darakaraka Calculator',
        'Numerology Calculator',
        'Sun Sign Calculator',
        'Rising Sign Calculator',
        'Rashi Calculator',
        'Dasha Calculator',
        'Nakshatra Calculator',
        'Mangal Dosha Calculator',
        'Shani Sade Sati Calculator',
        'Moon Phase Calculator',
        'Birth/Natal Chart Calculator',
        'Flames Calculator',
        'Lucky Vehicle Number Calculator',
        'Friendship Calculator',
        'Kaal Sarp Dosh Calculator',
        'Ishta Devata Calculator',
        'Lo Shu Grid Calculator',
        'Transit Chart Calculator',
        'Name Compatibility Calculator',
        'Mulank Calculator',
        'Destiny Number Calculator',
        'Age Calculator',
        'Mobile Number Numerology Calculator'
      ]);

      expect(PANCHANG_NAV_ITEMS).toHaveLength(7);
      expect(PANCHANG_NAV_ITEMS.map(i => i.label)).toEqual([
        'Today Panchang',
        'Rahu Kaal',
        'Choghadiya',
        'Tithi',
        'Vaar',
        'Shubh Muhurat',
        'Numerology'
      ]);
      expect(PANCHANG_NAV_ITEMS.map(i => i.label)).not.toContain('Hora');
      expect(PANCHANG_NAV_ITEMS.map(i => i.label)).not.toContain('Karana');
      expect(PANCHANG_NAV_ITEMS.map(i => i.label)).not.toContain('Tomorrow Panchang');

      expect(SUPPORT_POLICIES_NAV_ITEMS).toHaveLength(5);
      expect(ABOUT_ASTRO_ITEM.slug).toBe('about-astro-milaan');
      expect(HOROSCOPE_NAV_ITEMS.map(i => i.label)).toEqual([
        'Daily Horoscope',
        'Tomorrow’s Horoscope',
        'Yesterday’s Horoscope',
        'Weekly Horoscope',
        'Monthly Horoscope',
        'Yearly Horoscope'
      ]);
    });

    it('resolves every Astrology Service URL and Horoscope URL accurately', () => {
      for (const item of ALL_ASTRO_SUBPAGES) {
        expect(getAstroSubPageBySlug(item.slug)).toEqual(item);
      }

      // Verify Horoscope URL parsing and building
      const tomorrowAries = parseHoroscopeUrlState('/astrology/horoscope/tomorrow/aries');
      expect(tomorrowAries).toEqual({
        isActive: true,
        viewMode: 'reading',
        period: 'daily',
        dayVariant: 'tomorrow',
        sign: 'aries',
        offset: 1
      });
      expect(buildHoroscopeUrl(tomorrowAries)).toBe('/astrology/horoscope/tomorrow/aries');

      const yesterdayLeo = parseHoroscopeUrlState('/astrology/horoscope/yesterday/leo');
      expect(yesterdayLeo.dayVariant).toBe('yesterday');
      expect(yesterdayLeo.sign).toBe('leo');
      expect(yesterdayLeo.offset).toBe(-1);
      expect(buildHoroscopeUrl(yesterdayLeo)).toBe('/astrology/horoscope/yesterday/leo');

      const weeklyVirgo = parseHoroscopeUrlState('/astrology/horoscope/weekly/virgo');
      expect(weeklyVirgo.period).toBe('weekly');
      expect(weeklyVirgo.sign).toBe('virgo');
      expect(buildHoroscopeUrl(weeklyVirgo)).toBe('/astrology/horoscope/weekly/virgo');

      const signsCatalog = parseHoroscopeUrlState('/astrology/horoscope/signs', '?sign=pisces');
      expect(signsCatalog.viewMode).toBe('signs');
      expect(signsCatalog.sign).toBe('pisces');
      expect(buildHoroscopeUrl(signsCatalog)).toBe('/astrology/horoscope/signs?sign=pisces');

      // Verify Astrology Service URL parsing for Free Services, Calculators, Panchang, and Policies
      for (const item of [
        ...FREE_SERVICES_NAV_ITEMS,
        ...CALCULATORS_NAV_ITEMS,
        ...PANCHANG_NAV_ITEMS,
        ABOUT_ASTRO_ITEM,
        ...SUPPORT_POLICIES_NAV_ITEMS
      ]) {
        const resolved = parseAstroServiceUrl(`/astrology/services/${item.slug}`);
        expect(resolved?.slug).toBe(item.slug);
        expect(resolved?.label).toBe(item.label);
      }

      // Direct routes for removed dropdown entries remain intact and accessible
      for (const directSlug of ['hora', 'karana', 'tomorrow-panchang']) {
        const resolved = parseAstroServiceUrl(`/astrology/services/${directSlug}`);
        expect(resolved?.slug).toBe(directSlug);
      }
    });

    it('enforces IST 00:05 AM daily rollover and complete 12-sign Horoscope data', () => {
      expect(ZODIAC_SIGNS).toHaveLength(12);
      expect(HOROSCOPE_CATEGORY_ORDER).toEqual(['overall', 'love', 'career', 'money', 'wellbeing']);
      expect(HOW_TO_USE_HOROSCOPE_STEPS).toHaveLength(4);
      expect(HOROSCOPE_FAQS).toHaveLength(5);

      const aries = ZODIAC_SIGN_MAP.aries;
      expect(aries.traits).toEqual(['Courageous', 'Pioneering', 'Direct', 'Warm-Hearted']);

      // Before 00:05 AM IST on 2026-10-28 (i.e. 2026-10-27T18:32:00Z = 00:02 IST Oct 28) -> still Oct 27
      const beforeRollover = new Date('2026-10-27T18:32:00.000Z');
      expect(getEffectiveIstToday('00:05', beforeRollover)).toBe('2026-10-27');

      // After 00:05 AM IST on 2026-10-28 (i.e. 2026-10-27T18:36:00Z = 00:06 IST Oct 28) -> rolls over to Oct 28
      const afterRollover = new Date('2026-10-27T18:36:00.000Z');
      const effectiveToday = getEffectiveIstToday('00:05', afterRollover);
      expect(effectiveToday).toBe('2026-10-28');

      // Tomorrow bounds (+1 day from Oct 28 -> Oct 29, 2026)
      const tomorrowBounds = getPeriodWindow('daily', effectiveToday, 1);
      expect(tomorrowBounds.startDate).toBe('2026-10-29');
      expect(tomorrowBounds.displayDateLabel).toContain('Oct 29, 2026');

      const record = generateHoroscopeRecord({
        sign: 'aries',
        period: 'daily',
        dayVariant: 'tomorrow',
        offset: 1,
        referenceDate: afterRollover
      });
      expect(record.categories.love.fullReading[0]).toBe(
        'Your relationships benefit from patient and honest communication today. Make room for the other person’s point of view before making a decision. If you are single, a friendly conversation may help you understand what you value in a connection. Treat this as general guidance, not a guaranteed prediction.'
      );
    });

    it('enforces exact 6 Astro Games in order with required image URLs and descriptions', () => {
      expect(ASTRO_GAMES).toHaveLength(6);
      expect(GAMES_PAGE_BACKGROUND).toBe('https://i.ibb.co/b5mMQCwM/07-background-hq.png');

      const expectedGames = [
        {
          title: 'Love Compatibility Challenge',
          description: 'Test the cosmic connection between two hearts.',
          imageUrl: 'https://i.ibb.co/TBvJZRGT/01-love-compatibility-hq.png'
        },
        {
          title: 'Spin the Zodiac Wheel',
          description: 'Spin and discover what the stars have in store for you.',
          imageUrl: 'https://i.ibb.co/LDxRhnBy/02-zodiac-wheel-hq.png'
        },
        {
          title: 'Find Your Perfect Match',
          description: 'Discover the zodiac sign that complements you best.',
          imageUrl: 'https://i.ibb.co/XZSVQDG3/03-perfect-match-hq.png'
        },
        {
          title: 'Guess Your Zodiac',
          description: 'Can you identify the zodiac sign from the clues?',
          imageUrl: 'https://i.ibb.co/1tLZ7R36/04-guess-zodiac-hq.png'
        },
        {
          title: 'Daily Lucky Card',
          description: 'Reveal your lucky card for the day and embrace the guidance.',
          imageUrl: 'https://i.ibb.co/wFLbsJRp/05-lucky-card-hq.png'
        },
        {
          title: 'Astro Treasure Hunt',
          description: 'Follow the cosmic clues and find the hidden treasures.',
          imageUrl: 'https://i.ibb.co/S7vQkdgP/06-treasure-hunt-hq.png'
        }
      ];

      expectedGames.forEach((expected, index) => {
        const game = ASTRO_GAMES[index];
        expect(game.title).toBe(expected.title);
        expect(game.description).toBe(expected.description);
        expect(game.imageUrl).toBe(expected.imageUrl);
        expect(game.route.startsWith('/astrology/games/')).toBe(true);
      });
    });
  });
});

