export type NavigationTab = 
  | 'landing' 
  // Matrimonial Tabs
  | 'matrimonial'
  | 'matches'
  | 'requests'
  | 'shortlist'
  | 'matrimonial_chats'
  | 'gifts' 
  | 'verification'
  | 'account'
  // Astrology Tabs
  | 'astrology'
  | 'astro_home'
  | 'astrologers'
  | 'astrology_chats'
  | 'live_sessions'
  | 'astro_store'
  | 'my_consultations'
  | 'astro_account'
  | 'astrologer_workspace'
  | 'games';

export type AstroNavCategory = 'Horoscope' | 'Free Services' | 'Calculators' | 'Panchang' | 'Support & Policies' | 'Astrology';

export interface AstroSubPageItem {
  slug: string;
  label: string;
  category: AstroNavCategory;
  subtitle: string;
  description: string;
}

export type ConsultationModeFilter = 'all' | 'chat' | 'call';

export type ZodiacSignSlug =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type HoroscopePeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type HoroscopeDayVariant = 'yesterday' | 'today' | 'tomorrow';

export type HoroscopeCategoryKey = 'overall' | 'love' | 'career' | 'money' | 'wellbeing';

export interface ZodiacSignMeta {
  slug: ZodiacSignSlug;
  name: string;
  sanskritName: string;
  glyph: string;
  dateRange: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  rulingPlanet: string;
  traits: string[];
  oneLineSummary: string;
  defaultLuckyColors: string[];
  defaultLuckyNumbers: number[];
  imageUrl: string;
}

export interface HoroscopeCategoryContent {
  key: HoroscopeCategoryKey;
  title: string;
  preview: string;
  fullReading: string[];
  keyTakeaway: string;
  vedicTip: string;
}

export interface HoroscopeEntryRecord {
  id: string;
  sign: ZodiacSignSlug;
  signName: string;
  period: HoroscopePeriod;
  dayVariant?: HoroscopeDayVariant;
  offset: number;
  startDate: string;
  endDate: string;
  displayDateLabel: string;
  effectiveTodayIst: string;
  publishTimeIst: string;
  luckyColor: string;
  luckyNumber: number;
  mood: string;
  cosmicHighlight: string;
  overview: string;
  categories: Record<HoroscopeCategoryKey, HoroscopeCategoryContent>;
  isSampleGuidance: true;
}

export interface HoroscopeRouteState {
  isActive: boolean;
  viewMode: 'reading' | 'signs';
  period: HoroscopePeriod;
  dayVariant: HoroscopeDayVariant;
  sign: ZodiacSignSlug;
  offset: number;
  dateParam?: string;
}

export interface ReelItem {
  id: string;
  title: string;
  category: 'matrimonial' | 'astrology';
  topic: string;
  authorName: string;
  authorRole: string;
  authorPhoto?: string;
  thumbnailUrl: string;
  duration: string;
  viewsCount: string;
  caption: string;
  ctaText: string;
  ctaTab: NavigationTab;
  tips: string[];
}

export interface SuccessStory {
  id: string;
  coupleNames: string;
  location: string;
  milestoneDate: string;
  image: string;
  storyQuote: string;
  fullStory: string;
  isIllustrativeDemo: true;
}

export type AccountSubTab = 
  | 'profile'
  | 'preferences'
  | 'verification'
  | 'connections'
  | 'calls'
  | 'memberships'
  | 'calling_packages'
  | 'orders'
  | 'wallet'
  | 'addresses'
  | 'privacy';

export type AstroAccountSubTab = 
  | 'profile'
  | 'consultations'
  | 'orders'
  | 'wallet'
  | 'addresses'
  | 'birth_chart';

export type VerificationStatus = 'draft' | 'pending_review' | 'demo_verified' | 'failed';

export interface PartnerPreferences {
  ageRange: [number, number];
  heightRange: [string, string];
  religions: string[];
  educationLevels: string[];
  occupations: string[];
  locations: string[];
  diet: string[];
  manglik: string;
}

export interface MatrimonialProfile {
  id: string;
  name: string;
  age: number;
  gender: 'female' | 'male' | 'other';
  photoUrl: string;
  gallery: string[];
  occupation: string;
  company: string;
  education: string;
  university: string;
  location: string;
  height: string;
  religion: string;
  community: string;
  motherTongue: string;
  diet: 'Vegetarian' | 'Non-Vegetarian' | 'Eggetarian' | 'Vegan';
  annualIncome: string;
  manglik: 'Non-Manglik' | 'Manglik' | 'Anshik Manglik' | 'Does not matter';
  bio: string;
  interests: string[];
  verifiedStatus: VerificationStatus;
  isShortlisted: boolean;
  connectionStatus: 'none' | 'request_sent' | 'request_received' | 'accepted' | 'declined';
  compatibilityPoints: string[];
  simulatedMatchPercent: number;
}

export interface PartnerChatMessage {
  id: string;
  sender: 'user' | 'partner';
  text: string;
  timestamp: string;
}

export interface PartnerConversation {
  id: string;
  profileId: string;
  profile: MatrimonialProfile;
  unreadCount: number;
  lastMessage: string;
  lastMessageTime: string;
  messages: PartnerChatMessage[];
}

export interface Product {
  id: string;
  storeType: 'gifts' | 'astrology';
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  photoUrl: string;
  description: string;
  rating: number;
  reviewsCount: number;
  inStock: boolean;
  isBestseller?: boolean;
  customizable?: boolean;
  customizationPlaceholder?: string;
  options?: string[];
  disclaimer?: string;
  energizationNote?: string;
  authenticityCertificate?: string;
  zodiacSigns?: ZodiacSignSlug[];
  specifications: { [key: string]: string };
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  selectedOption?: string;
  customizationNote?: string;
  giftWrap?: boolean;
}

export interface Order {
  id: string;
  date: string;
  storeType: 'gifts' | 'astrology';
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  tax: number;
  totalAmount: number;
  status: 'Processing' | 'Packed' | 'Shipped' | 'Out for Delivery' | 'Delivered';
  trackingNumber: string;
  recipientName: string;
  deliveryAddress: string;
  estimatedDeliveryDate: string;
}

export interface ConnectionMembership {
  tier: 'Free Discovery' | 'Silver Classic' | 'Gold Preferred' | 'Platinum Elite';
  price: number;
  validityMonths: number;
  requestAllowance: number;
  requestsUsed: number;
  benefits: string[];
  expiresAt: string;
}

export interface CallingPackage {
  id: string;
  name: string;
  minutes: number;
  price: number;
  validityDays: number;
  pricePerMinute: number;
  popular?: boolean;
}

export interface CallLog {
  id: string;
  profileId: string;
  profileName: string;
  profilePhoto: string;
  callType: 'audio' | 'video';
  direction: 'incoming' | 'outgoing' | 'missed';
  durationSeconds: number;
  timestamp: string;
  date: string;
}

// ----------------- ASTROLOGY TYPES -----------------

export interface AstrologyPackage {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  type: 'chat' | 'video';
  description: string;
  savings?: string;
}

export type ConsultationMode = 'chat' | 'audio' | 'video';

export interface AstrologerModeAvailabilitySlot {
  enabled: boolean;
  waitMinutes: number;
}

export interface AstrologerModeAvailability {
  chat: AstrologerModeAvailabilitySlot;
  audio: AstrologerModeAvailabilitySlot;
  video: AstrologerModeAvailabilitySlot;
}

export interface Astrologer {
  id: string;
  name: string;
  title: string;
  photoUrl: string;
  expertise: string[];
  languages: string[];
  experienceYears: number;
  rating: number;
  reviewsCount: number;
  consultationsCount: number;
  totalConsultationMinutes?: number;
  isOnline: boolean;
  availabilityStatus?: 'online' | 'busy' | 'offline';
  modeAvailability?: AstrologerModeAvailability;
  avgConnectionSeconds?: number;
  isCelebrity?: boolean;
  isDemoProfile?: boolean;
  verificationBadge?: string;
  qualifications?: string[];
  chatRatePerMinute: number;
  audioRatePerMinute?: number;
  videoRatePerMinute: number;
  bio: string;
  availableSlots: string[];
  packages: AstrologyPackage[];
  specialtyTag: string;
}

export interface AstrologerReview {
  id: string;
  astrologerId: string;
  customerId: string;
  customerName: string;
  consultationMode: ConsultationMode;
  rating: number;
  content: string;
  astrologerReply?: string | null;
  astrologerReplyAt?: string | null;
  helpfulCount: number;
  isVerified: boolean;
  createdAt: string;
}

export interface AstrologerRatingBreakdown {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
}

export interface RechargePackagePreview {
  id: string;
  baseAmount: number;
  bonusPercent: number;
  bonusAmount: number;
  totalCredit: number;
  validityDays?: number | null;
  label?: string | null;
  isPopular?: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface ConsultationBillingPolicy {
  id: string;
  minimumStartingMinutes: number;
  minimumFlatFloorInr: number;
  allowFreeTrialWithoutWallet: boolean;
  rechargePackages: RechargePackagePreview[];
  updatedAt: string;
}

export interface AstrologerFullProfileResponse {
  astrologer: Astrologer;
  reviewsSummary: {
    averageRating: number;
    totalVerifiedReviews: number;
    breakdown: AstrologerRatingBreakdown;
  };
  reviews: AstrologerReview[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
    sort: 'helpful' | 'latest' | 'highest';
  };
  billingPolicySummary: {
    minimumStartingMinutes: number;
    minimumFlatFloorInr: number;
    allowFreeTrialWithoutWallet: boolean;
  };
  dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
}

export type WalletEligibilityRejectionReason =
  | 'INSUFFICIENT_BALANCE'
  | 'ASTROLOGER_OFFLINE'
  | 'ASTROLOGER_BUSY'
  | 'MODE_UNAVAILABLE'
  | 'RATE_NOT_CONFIGURED'
  | 'ASTROLOGER_NOT_FOUND'
  | 'ACTIVE_SESSION_EXISTS'
  | 'DUPLICATE_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INVALID_MODE';

export interface WalletEligibilityResult {
  eligible: boolean;
  reason?: WalletEligibilityRejectionReason;
  message: string;
  requestId?: string;
  astrologerId: string;
  astrologerName: string;
  astrologerStatus: 'online' | 'busy' | 'offline';
  mode: ConsultationMode;
  ratePerMinute: number | null;
  currentBalance: number;
  requiredMinimumBalance: number;
  shortfallAmount: number;
  minimumStartingMinutes: number;
  minimumFlatFloorInr: number;
  rechargePackages?: RechargePackagePreview[];
  dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
}

export interface ConsultationRecord {
  id: string;
  astrologerId: string;
  astrologerName: string;
  astrologerPhoto: string;
  astrologerTitle: string;
  type: 'chat' | 'audio' | 'video';
  scheduledDate: string;
  scheduledTimeSlot: string;
  durationMinutes: number;
  status: 'requested' | 'scheduled' | 'in_progress' | 'completed' | 'declined' | 'cancelled';
  fee: number;
  birthDetails?: {
    name: string;
    dob: string;
    time: string;
    place: string;
    topic: string;
  };
  clientEmail?: string;
  clientPhone?: string;
  declinedReason?: string;
  acceptedAt?: string;
  completedAt?: string;
  summaryNotes?: string;
  remediesRecommended?: string[];
  ratingGiven?: number;
}

export type AstrologerApprovalStatus = 'approved' | 'pending_review' | 'rejected';

export interface AstrologerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  title: string;
  photoUrl: string;
  expertise: string[];
  languages: string[];
  experienceYears: number;
  bio: string;
  chatRatePerMinute: number;
  audioRatePerMinute?: number;
  videoRatePerMinute: number;
  isOnline: boolean;
  availableSlots: string[];
  status: AstrologerApprovalStatus;
  rating: number;
  reviewsCount: number;
  consultationsCount: number;
  specialtyTag: string;
  appliedDate?: string;
  approvedDate?: string;
  idProofType?: string;
  qualificationProof?: string;
  institutionName?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
}

export type AstrologerRoute = 
  | '/astrologer/login'
  | '/astrologer/apply'
  | '/astrologer/dashboard'
  | '/astrologer/requests'
  | '/astrologer/consultations'
  | '/astrologer/chats'
  | '/astrologer/live-sessions'
  | '/astrologer/schedule'
  | '/astrologer/profile'
  | '/astrologer/earnings'
  | '/astrologer/notifications'
  | '/astrologer/settings';

export interface AstrologerNotification {
  id: string;
  type: 'request' | 'consultation' | 'rating' | 'payout' | 'system';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionRoute?: AstrologerRoute;
}

export interface AstrologerEarningRecord {
  id: string;
  date: string;
  consultationId: string;
  clientName: string;
  type: ConsultationMode;
  durationMinutes: number;
  grossFee: number;
  practitionerSplit: number; // 85% practitioner share
  platformCommission: number; // 15% platform fee
  payoutStatus: 'available' | 'paid_out' | 'pending';
}

export interface LiveStreamSession {
  id: string;
  astrologerId: string;
  astrologerName: string;
  astrologerPhoto: string;
  astrologerTitle: string;
  topic: string;
  status: 'live' | 'upcoming';
  scheduledTime: string;
  viewerCount: number;
  streamImage: string;
  chatMessages: {
    id: string;
    user: string;
    text: string;
    time: string;
    badge?: string;
  }[];
}

export interface AstrologerChatMessage {
  id: string;
  sender: 'user' | 'astrologer';
  text: string;
  timestamp: string;
  isRemedy?: boolean;
}

export interface AstrologerConversation {
  id: string;
  astrologerId: string;
  astrologer: Astrologer;
  consultationType: string;
  sessionStatus: 'trial_active' | 'trial_expired' | 'paid_active' | 'completed' | 'scheduled';
  secondsLeft?: number;
  activePackageName?: string;
  unreadCount: number;
  lastMessage: string;
  lastMessageTime: string;
  messages: AstrologerChatMessage[];
}

export type UserRole = 'member' | 'astrologer' | 'admin';

export interface CustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  mobile?: string;
  mobileVerified?: boolean;
  emailVerified?: boolean;
  profileCompleted?: boolean;
  profileCompletionPercent?: number;
  accountStatus?: 'ACTIVE' | 'INACTIVE';
  registrationSource?: string;
  createdAt?: string;
  lastLoginAt?: string | null;
  avatarUrl: string;
  profilePhotoUrl?: string | null;
  gender?: 'Male' | 'Female' | 'Other' | null;
  dateOfBirth?: string | null;
  timeOfBirth?: string | null;
  placeOfBirth?: string | null;
  birthCountry?: string | null;
  birthState?: string | null;
  birthCity?: string | null;
  state?: string | null;
  currentLocation?: string | null;
  maritalStatus?: string | null;
  birthCoordinates?: {
    status: 'CALCULATED' | 'PENDING';
    latitude: number | null;
    longitude: number | null;
    timezone: string | null;
    timezoneOffset: number | null;
    moonSignRashi: string | null;
    moonSignSanskrit: string | null;
    moonSignEnglish: string | null;
    nakshatra: string | null;
    nakshatraPada: number | null;
    ascendantLagna: string | null;
    ayanamshaSystem: string | null;
    ayanamshaValueDeg: number | null;
    calculatedAt: string | null;
  };
  city: string;
  country: string;
  role: UserRole;
  occupation?: string;
  education?: string;
  bio?: string;
  
  // Matrimonial Specific
  matrimonialProfileCompletedPercent: number;
  identityVerification: {
    status: VerificationStatus;
    submittedAt?: string;
    documentType?: string;
    issuingCountry?: string;
    notes?: string;
  };
  connectionMembership: ConnectionMembership;
  partnerCallingMinutesRemaining: number;
  partnerPreferences: PartnerPreferences;
  
  // Astrology Specific
  astrologyConsultationMinutesRemaining: number;
  astrologyActivePackage?: string;
  birthDetails?: {
    dob: string;
    time: string;
    place: string;
    rashi: string;
    nakshatra: string;
  };

  // Shared
  walletBalance: number;
  savedAddresses: {
    id: string;
    name: string;
    street: string;
    city: string;
    postalCode: string;
    country: string;
    phone: string;
    isDefault: boolean;
  }[];
}
