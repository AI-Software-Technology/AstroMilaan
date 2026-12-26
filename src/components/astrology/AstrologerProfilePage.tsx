import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Crown,
  Gift,
  GraduationCap,
  Info,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Star,
  Target,
  ThumbsUp,
  UserRound,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import type {
  Astrologer,
  AstrologerFullProfileResponse,
  AstrologerReview,
  ConsultationMode,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../services/apiService';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface AstrologerProfilePageProps {
  astrologer: Astrologer;
  onBack: () => void;
}

type ReviewSortOption = 'helpful' | 'latest' | 'highest';

interface GiftCatalogItem {
  id: string;
  name: string;
  price: number;
  bgTint: string;
}

const ASTRO_GIFTS: GiftCatalogItem[] = [
  { id: 'gift_flowers', name: 'Flowers', price: 51, bgTint: 'bg-[#FFF5F5]' },
  { id: 'gift_pooja_thali', name: 'Pooja Thali', price: 51, bgTint: 'bg-[#FFF8EB]' },
  { id: 'gift_heart', name: 'Heart', price: 51, bgTint: 'bg-[#FFF2F2]' },
  { id: 'gift_sweets', name: 'Sweets', price: 101, bgTint: 'bg-[#FFF9E6]' },
  { id: 'gift_magician', name: 'Magician', price: 101, bgTint: 'bg-[#F7F3FF]' },
  { id: 'gift_chocolates', name: 'Chocolates', price: 101, bgTint: 'bg-[#FAF3EC]' },
  { id: 'gift_crown', name: 'Crown', price: 501, bgTint: 'bg-[#FFF9E6]' },
  { id: 'gift_dakshina', name: 'Dakshina', price: 2100, bgTint: 'bg-[#FFF7E2]' },
  { id: 'gift_ganesha', name: 'Ganesha', price: 5100, bgTint: 'bg-[#FFF6E5]' },
];

const AVATAR_COLORS = [
  'bg-[#6D7AE0]',
  'bg-[#E65C7B]',
  'bg-[#5B8DEF]',
  'bg-[#D97706]',
  'bg-[#0D9488]',
  'bg-[#8B5CF6]',
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_COLORS.length;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatRelativeTime(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    const diffMs = Date.now() - d.getTime();
    if (diffMs < 0) {
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    const days = Math.floor(diffMs / 86_400_000);
    if (days < 1) return 'Today';
    if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
    const weeks = Math.floor(days / 7);
    if (days < 30) return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
    const years = Math.floor(months / 12);
    return `${years} year${years === 1 ? '' : 's'} ago`;
  } catch {
    return isoDate;
  }
}

function formatCompactCount(val?: number): string {
  if (!val || val <= 0) return '0';
  if (val >= 1000) {
    const k = val / 1000;
    return `${k >= 10 ? Math.round(k) : Number(k.toFixed(1))}k+`;
  }
  return `${val.toLocaleString('en-IN')}+`;
}

/** Crisp warm custom SVG artwork for each of the 9 gift offerings */
const GiftIllustration: React.FC<{ id: string }> = ({ id }) => {
  switch (id) {
    case 'gift_flowers':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path d="M24 27v14" stroke="#2E7D32" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M24 35c-5-1-8-4-9-8 4 0 7 2 9 5m0 3c5-1 8-4 9-8-4 0-7 2-9 5" fill="#4CAF50" />
          <circle cx="17" cy="18" r="6" fill="#F472B6" />
          <circle cx="31" cy="18" r="6" fill="#FB7185" />
          <circle cx="24" cy="13" r="6.5" fill="#EF4444" />
          <circle cx="24" cy="21" r="6" fill="#F97316" />
          <circle cx="24" cy="17.5" r="3" fill="#FDE047" />
        </svg>
      );
    case 'gift_pooja_thali':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <ellipse cx="24" cy="31" rx="18" ry="8" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
          <ellipse cx="24" cy="30" rx="14.5" ry="5.5" fill="#FDE68A" />
          <path d="M20 29c0 3 8 3 8 0l2-4H18l2 4z" fill="#DC2626" />
          <path d="M24 14c2.8 4 3 7.5 0 9.5-3-2-2.8-5.5 0-9.5z" fill="#F97316" />
          <path d="M24 17c1.4 2.2 1.5 4.2 0 5.5-1.5-1.3-1.4-3.3 0-5.5z" fill="#FEF08A" />
          <circle cx="15" cy="29" r="2.2" fill="#EF4444" />
          <circle cx="33" cy="29" r="2.2" fill="#EC4899" />
          <circle cx="30" cy="32" r="1.8" fill="#F97316" />
        </svg>
      );
    case 'gift_heart':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <defs>
            <linearGradient id="amHeartGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="55%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#9F1239" />
            </linearGradient>
          </defs>
          <path
            d="M24 40S9 30.6 9 19.2C9 13.7 13.3 9.5 18.6 9.5c3.1 0 5.4 1.6 5.4 3.4 0-1.8 2.3-3.4 5.4-3.4 5.3 0 9.6 4.2 9.6 9.7C39 30.6 24 40 24 40z"
            fill="url(#amHeartGrad)"
          />
          <path d="M15 16.5c1-2.2 3-3.4 5-3.2" stroke="#FFE4E6" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'gift_sweets':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <ellipse cx="24" cy="34" rx="17" ry="6" fill="#D97706" />
          <ellipse cx="24" cy="33" rx="14.5" ry="4.5" fill="#FEF3C7" />
          <circle cx="17" cy="28" r="5.5" fill="#F59E0B" />
          <circle cx="31" cy="28" r="5.5" fill="#F59E0B" />
          <circle cx="24" cy="29.5" r="5.5" fill="#FBBF24" />
          <circle cx="20.5" cy="21.5" r="5.2" fill="#F59E0B" />
          <circle cx="27.5" cy="21.5" r="5.2" fill="#FB923C" />
          <circle cx="24" cy="17.5" r="4.8" fill="#FBBF24" />
          <circle cx="24" cy="16" r="1.2" fill="#16A34A" />
        </svg>
      );
    case 'gift_magician':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <ellipse cx="24" cy="34" rx="16" ry="4.5" fill="#1F2937" />
          <path d="M14 33l2.2-17h15.6L34 33H14z" fill="#374151" />
          <path d="M14.7 28h18.6l-.5 3.6H15.2L14.7 28z" fill="#C026D3" />
          <ellipse cx="24" cy="16" rx="7.8" ry="2.2" fill="#4B5563" />
          <path d="M35 12l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1 1-2.4z" fill="#FBBF24" />
          <circle cx="12" cy="15" r="1.5" fill="#A855F7" />
        </svg>
      );
    case 'gift_chocolates':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <rect x="10" y="13" width="28" height="22" rx="4" fill="#6B2B12" />
          <rect x="13" y="16" width="6.5" height="7" rx="1.2" fill="#8C3E1E" />
          <rect x="20.8" y="16" width="6.5" height="7" rx="1.2" fill="#9A4826" />
          <rect x="28.6" y="16" width="6.5" height="7" rx="1.2" fill="#8C3E1E" />
          <rect x="13" y="25" width="6.5" height="7" rx="1.2" fill="#9A4826" />
          <rect x="20.8" y="25" width="6.5" height="7" rx="1.2" fill="#8C3E1E" />
          <rect x="28.6" y="25" width="6.5" height="7" rx="1.2" fill="#9A4826" />
          <path d="M10 27l10 8H14a4 4 0 0 1-4-4v-4z" fill="#F59E0B" />
        </svg>
      );
    case 'gift_crown':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path
            d="M8 33L11 16l8.5 8L24 13l4.5 11L37 16l3 17H8z"
            fill="#FBBF24"
            stroke="#B45309"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="9" y="33" width="30" height="4.5" rx="2" fill="#D97706" />
          <circle cx="11" cy="14.5" r="2.2" fill="#FDE047" />
          <circle cx="24" cy="11.5" r="2.5" fill="#FDE047" />
          <circle cx="37" cy="14.5" r="2.2" fill="#FDE047" />
          <circle cx="24" cy="28" r="2.2" fill="#DC2626" />
          <circle cx="16.5" cy="29" r="1.7" fill="#2563EB" />
          <circle cx="31.5" cy="29" r="1.7" fill="#16A34A" />
        </svg>
      );
    case 'gift_dakshina':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <path
            d="M17 16c-5 5-7 11-7 16 0 5.5 5 8.5 14 8.5s14-3 14-8.5c0-5-2-11-7-16H17z"
            fill="#F59E0B"
            stroke="#B45309"
            strokeWidth="1.5"
          />
          <path d="M18 11l3 5h6l3-5-6 1.5L18 11z" fill="#D97706" />
          <rect x="17" y="15" width="14" height="3" rx="1.5" fill="#92400E" />
          <text x="24" y="32" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFDF7">
            ₹
          </text>
        </svg>
      );
    case 'gift_ganesha':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />
          <path d="M18 14l6-5 6 5H18z" fill="#D97706" />
          <circle cx="14.5" cy="22" r="4.5" fill="#F59E0B" />
          <circle cx="33.5" cy="22" r="4.5" fill="#F59E0B" />
          <circle cx="24" cy="22.5" r="7" fill="#FBBF24" />
          <path d="M24 23v8c0 2.5 2.5 3.5 4.2 2" stroke="#B45309" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M15 35c2.5-3.5 5.5-5 9-5s6.5 1.5 9 5" fill="#EA580C" />
          <circle cx="24" cy="18.5" r="1.2" fill="#DC2626" />
        </svg>
      );
  }
};

/** Pastel-tinted custom visual cards for Areas of Expertise matching the reference */
function getExpertiseStyle(area: string): {
  bg: string;
  border: string;
  svg: React.ReactNode;
} {
  const lower = area.toLowerCase();
  if (lower.includes('vedic') || lower.includes('kundli') || lower.includes('horoscope')) {
    return {
      bg: 'bg-[#FFF7E8]',
      border: 'border-[#F4D9A6]',
      svg: (
        <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
          <path d="M22 10c4 5 5 11 0 18-5-7-4-13 0-18z" fill="#F59E0B" opacity="0.9" />
          <path d="M13 15c5 2 8 6 9 13-6-1-10-5-9-13z" fill="#FB923C" opacity="0.85" />
          <path d="M31 15c-5 2-8 6-9 13 6-1 10-5 9-13z" fill="#FB923C" opacity="0.85" />
          <path d="M9 24c5-1 9 1 13 5-5 2-10 1-13-5z" fill="#FDBA74" />
          <path d="M35 24c-5-1-9 1-13 5 5 2 10 1 13-5z" fill="#FDBA74" />
          <path d="M13 32h18" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    };
  }
  if (lower.includes('numerolog') || lower.includes('loshu') || lower.includes('kp')) {
    return {
      bg: 'bg-[#F6F0FF]',
      border: 'border-[#E0D2FA]',
      svg: (
        <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
          <rect x="8" y="10" width="14" height="19" rx="2.5" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="1.4" />
          <rect x="20" y="15" width="15" height="19" rx="2.5" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="1.4" />
          <text x="15" y="23" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5B21B6">3</text>
          <text x="27.5" y="28" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#6D28D9">9</text>
        </svg>
      ),
    };
  }
  if (lower.includes('face') || lower.includes('palm') || lower.includes('psychic') || lower.includes('life')) {
    return {
      bg: 'bg-[#EFF7FF]',
      border: 'border-[#CFE3FA]',
      svg: (
        <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
          <circle cx="22" cy="22" r="12" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
          <circle cx="18" cy="20" r="1.4" fill="#1D4ED8" />
          <circle cx="26" cy="20" r="1.4" fill="#1D4ED8" />
          <path d="M18 26.5c1.5 1.8 6.5 1.8 8 0" stroke="#1D4ED8" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <circle cx="22" cy="15.5" r="1.2" fill="#F59E0B" />
        </svg>
      ),
    };
  }
  if (lower.includes('remed') || lower.includes('vastu') || lower.includes('pooja') || lower.includes('gem')) {
    return {
      bg: 'bg-[#FFF1F3]',
      border: 'border-[#F7CFD7]',
      svg: (
        <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
          <path d="M11 27c2 6 20 6 22 0H11z" fill="#E11D48" />
          <path d="M22 11c3.5 4.5 3.5 8.5 0 11.5-3.5-3-3.5-7 0-11.5z" fill="#F97316" />
          <path d="M22 15c1.6 2.2 1.6 4.4 0 6-1.6-1.6-1.6-3.8 0-6z" fill="#FEF08A" />
        </svg>
      ),
    };
  }
  if (lower.includes('love') || lower.includes('marriage') || lower.includes('relation')) {
    return {
      bg: 'bg-[#FFF1F5]',
      border: 'border-[#F8CEDC]',
      svg: (
        <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
          <path
            d="M22 34S10 26.5 10 18.2c0-4 3.1-7.2 7-7.2 2.2 0 4 1.1 5 2.7 1-1.6 2.8-2.7 5-2.7 3.9 0 7 3.2 7 7.2C34 26.5 22 34 22 34z"
            fill="#EC4899"
          />
        </svg>
      ),
    };
  }
  if (lower.includes('career') || lower.includes('business') || lower.includes('finance')) {
    return {
      bg: 'bg-[#F0FDF4]',
      border: 'border-[#CBEFD8]',
      svg: (
        <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
          <rect x="10" y="16" width="24" height="17" rx="3" fill="#BBF7D0" stroke="#15803D" strokeWidth="1.5" />
          <path d="M17 16v-3a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3" stroke="#15803D" strokeWidth="1.5" fill="none" />
          <path d="M10 23h24" stroke="#15803D" strokeWidth="1.4" />
        </svg>
      ),
    };
  }
  // Predictions / Tarot / Spiritual default crystal orb
  return {
    bg: 'bg-[#F5F2FF]',
    border: 'border-[#DFD5FA]',
    svg: (
      <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
        <circle cx="22" cy="19.5" r="10" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="1.5" />
        <path d="M17 16c1.5-2 3.5-3 5.5-2.8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M15 31h14l-2-3.5H17L15 31z" fill="#7C3AED" />
        <rect x="13" y="31" width="18" height="2.6" rx="1.3" fill="#5B21B6" />
      </svg>
    ),
  };
}

export const AstrologerProfilePage: React.FC<AstrologerProfilePageProps> = ({
  astrologer: baseAstrologer,
  onBack,
}) => {
  const {
    startPaidConsultation,
    startAstroTrial,
    openBookSessionModal,
    openAuthModal,
    isCheckingWalletEligibility,
    lastConsultationError,
    clearConsultationError,
    user,
    isAuthenticated,
  } = useApp();

  const [profileData, setProfileData] = useState<AstrologerFullProfileResponse | null>(null);
  const [reviews, setReviews] = useState<AstrologerReview[]>([]);
  const [reviewSort, setReviewSort] = useState<ReviewSortOption>('helpful');
  const [reviewPage, setReviewPage] = useState(1);
  const [hasMoreReviews, setHasMoreReviews] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isLoadingMoreReviews, setIsLoadingMoreReviews] = useState(false);
  const [profileFetchNotice, setProfileFetchNotice] = useState<string | null>(null);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [activeCheckingMode, setActiveCheckingMode] = useState<ConsultationMode | null>(null);

  // Send Gift preview state (Phase 1 — zero wallet deduction / zero payment execution)
  const [selectedGiftId, setSelectedGiftId] = useState<string>(ASTRO_GIFTS[0].id);
  const [giftNotice, setGiftNotice] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  const [showGiftInfoTip, setShowGiftInfoTip] = useState(false);

  // Load real full profile + reviews from backend API
  useEffect(() => {
    let active = true;
    setIsLoadingProfile(true);
    setProfileFetchNotice(null);
    setReviewPage(1);
    clearConsultationError();
    setGiftNotice(null);

    apiService
      .getAstrologerFullProfile(baseAstrologer.id, { sort: reviewSort, page: 1, limit: 5 })
      .then((res) => {
        if (!active) return;
        setProfileData(res);
        setReviews(res.reviews);
        setHasMoreReviews(res.pagination.hasMore);
      })
      .catch(() => {
        if (!active) return;
        setProfileData(null);
        setReviews([]);
        setHasMoreReviews(false);
        setProfileFetchNotice(
          'Live review archive is temporarily unavailable while the database reconnects. Verified astrologer details below remain accurate.'
        );
      })
      .finally(() => {
        if (active) setIsLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [baseAstrologer.id, reviewSort]);

  const handleLoadMoreReviews = async () => {
    if (!hasMoreReviews || isLoadingMoreReviews) return;
    const nextPage = reviewPage + 1;
    setIsLoadingMoreReviews(true);
    try {
      const res = await apiService.getAstrologerFullProfile(baseAstrologer.id, {
        sort: reviewSort,
        page: nextPage,
        limit: 5,
      });
      setReviews((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        const uniqueNext = res.reviews.filter((r) => !seen.has(r.id));
        return [...prev, ...uniqueNext];
      });
      setReviewPage(nextPage);
      setHasMoreReviews(res.pagination.hasMore);
    } catch {
      setHasMoreReviews(false);
    } finally {
      setIsLoadingMoreReviews(false);
    }
  };

  const astrologer: Astrologer = profileData?.astrologer || baseAstrologer;

  const availabilityStatus: 'online' | 'busy' | 'offline' =
    astrologer.availabilityStatus || (astrologer.isOnline ? 'online' : 'offline');
  const isOnline = availabilityStatus === 'online';
  const isBusy = availabilityStatus === 'busy';

  const chatRate = astrologer.chatRatePerMinute;
  const audioRate =
    astrologer.audioRatePerMinute !== undefined
      ? astrologer.audioRatePerMinute
      : Math.round((astrologer.chatRatePerMinute + astrologer.videoRatePerMinute) / 2);
  const videoRate = astrologer.videoRatePerMinute;

  const modeAvailability = useMemo(() => {
    if (astrologer.modeAvailability) return astrologer.modeAvailability;
    const wait = isBusy ? 12 : 0;
    return {
      chat: { enabled: isOnline, waitMinutes: wait },
      audio: { enabled: isOnline, waitMinutes: wait },
      video: { enabled: isOnline, waitMinutes: wait },
    };
  }, [astrologer.modeAvailability, isOnline, isBusy]);

  const billingSummary = profileData?.billingPolicySummary || {
    minimumStartingMinutes: 1,
    minimumFlatFloorInr: 0,
    allowFreeTrialWithoutWallet: true,
  };

  const reviewsSummary = profileData?.reviewsSummary || {
    averageRating: astrologer.rating || 0,
    totalVerifiedReviews: reviews.length,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  };

  const expertiseList = astrologer.expertise || [];
  const languagesList = astrologer.languages || [];
  const qualificationsList = astrologer.qualifications || [];
  const avgConnectionSecs = astrologer.avgConnectionSeconds ?? 40;
  const displayedWalletBalance = Math.max(0, Number(user.walletBalance) || 0);
  const totalMinutes =
    astrologer.totalConsultationMinutes ??
    (astrologer.consultationsCount > 0 ? astrologer.consultationsCount * 14 : 0);

  const shouldTruncateBio = (astrologer.bio || '').length > 260;
  const displayedBio =
    shouldTruncateBio && !bioExpanded
      ? `${astrologer.bio.slice(0, 260).trimEnd()}...`
      : astrologer.bio;

  // Build up to 5 expertise cards from real expertise (appending Remedies / Predictions only if astrologer has < 3 tags is avoided — strictly use astrologer's real expertise list!)
  const expertiseCards = useMemo(() => {
    return expertiseList.map((area) => ({
      name: area,
      style: getExpertiseStyle(area),
    }));
  }, [expertiseList]);

  const handleConsultationClick = async (mode: ConsultationMode) => {
    if (!modeAvailability[mode].enabled) return;
    setActiveCheckingMode(mode);
    try {
      await startPaidConsultation(astrologer, mode);
    } finally {
      setActiveCheckingMode(null);
    }
  };

  const handleSendGiftClick = () => {
    const gift = ASTRO_GIFTS.find((g) => g.id === selectedGiftId) || ASTRO_GIFTS[0];
    if (!isAuthenticated) {
      openAuthModal('login');
      setGiftNotice({
        tone: 'info',
        text: `Please sign in to send ${gift.name} (₹${gift.price.toLocaleString('en-IN')}) to ${astrologer.name}.`,
      });
      return;
    }
    if (displayedWalletBalance < gift.price) {
      setGiftNotice({
        tone: 'warning',
        text: `Your current wallet balance is ₹${displayedWalletBalance.toLocaleString('en-IN')}. ${gift.name} requires ₹${gift.price.toLocaleString('en-IN')}. Payment gateway & gifting will be enabled in the next phase.`,
      });
      return;
    }
    // Strict Phase 1 rule: ZERO wallet deduction and ZERO fake payment
    setGiftNotice({
      tone: 'info',
      text: `${gift.name} (₹${gift.price.toLocaleString('en-IN')}) selected. Gift sending & payment gateway integration will be available in the next phase — no amount was deducted from your wallet.`,
    });
  };

  const selectedGift = ASTRO_GIFTS.find((g) => g.id === selectedGiftId) || ASTRO_GIFTS[0];

  return (
    <div className="min-h-screen bg-[#FFF6DF] text-[#4E2F1E] pb-24 lg:pb-12">
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 space-y-5">
        {/* Top Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-[#7A5B47]">
          <button
            type="button"
            onClick={onBack}
            className="hover:text-[#6B2B12] transition-colors cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#B89A72]" aria-hidden="true" />
          <button
            type="button"
            onClick={onBack}
            className="hover:text-[#6B2B12] transition-colors cursor-pointer"
          >
            Astrologers
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#B89A72]" aria-hidden="true" />
          <span className="font-semibold text-[#6B2B12] truncate">{astrologer.name}</span>
        </nav>

        {/* Server Consultation Error Banner (if any) */}
        {lastConsultationError && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-[#FFFDF7] px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-[#6B2B12] shadow-xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{lastConsultationError}</span>
            </div>
            <button
              type="button"
              onClick={clearConsultationError}
              className="text-xs font-semibold text-[#85420E] hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main 2-Column Dashboard Layout matching Reference */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
          {/* ==================== LEFT COLUMN ==================== */}
          <div className="space-y-5 min-w-0">
            {/* SECTION A: HERO PROFILE HEADER CARD (Golden Celestial Zodiac Glow) */}
            <section
              aria-label="Astrologer Profile Header"
              className="relative overflow-hidden rounded-2xl border border-[#E8D0A3] bg-gradient-to-br from-[#FBF0D9] via-[#FFF6DF] to-[#F6DFB0] p-5 sm:p-6 shadow-xs"
            >
              {/* Subtle Decorative Golden Zodiac Wheel SVG in Top-Right Background */}
              <svg
                viewBox="0 0 260 260"
                className="pointer-events-none select-none absolute -top-10 -right-10 w-64 h-64 opacity-25 text-[#C98A2B]"
                aria-hidden="true"
              >
                <circle cx="130" cy="130" r="118" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="130" cy="130" r="96" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 4" />
                <circle cx="130" cy="130" r="64" fill="none" stroke="currentColor" strokeWidth="1.2" />
                {Array.from({ length: 12 }).map((_, idx) => {
                  const angle = (idx * 30 * Math.PI) / 180;
                  const x1 = 130 + 64 * Math.cos(angle);
                  const y1 = 130 + 64 * Math.sin(angle);
                  const x2 = 130 + 118 * Math.cos(angle);
                  const y2 = 130 + 118 * Math.sin(angle);
                  return (
                    <line
                      key={idx}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                  );
                })}
              </svg>

              <div className="relative flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start">
                {/* Circular Portrait with Radiant Golden Aura & Bottom Status Pill */}
                <div className="relative shrink-0 flex flex-col items-center">
                  <div className="relative p-1.5 rounded-full bg-gradient-to-tr from-[#D99B26] via-[#FFC43D] to-[#FDE68A] shadow-md">
                    <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full overflow-hidden border-[3px] border-[#FFFDF7] bg-[#FFF6DF]">
                      <ImageWithFallback
                        src={astrologer.photoUrl}
                        alt={astrologer.name}
                        fallbackTitle={astrologer.name}
                        fallbackCategory="Astrologer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Live Status Pill anchored on bottom edge of circle */}
                  <span
                    className={`-mt-3.5 relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold shadow-sm border ${
                      isOnline
                        ? 'bg-[#16A34A] text-white border-[#FFFDF7]'
                        : isBusy
                          ? 'bg-[#D97706] text-white border-[#FFFDF7]'
                          : 'bg-[#64748B] text-white border-[#FFFDF7]'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-white/95" aria-hidden="true" />
                    {isOnline ? 'Online' : isBusy ? 'Busy' : 'Offline'}
                  </span>
                </div>

                {/* Right Identity, Expertise, Mode Pricing Mini-Cards & 4-Col Stats Strip */}
                <div className="flex-1 min-w-0 w-full space-y-3.5 text-center sm:text-left">
                  {/* Name + Verified Blue Tick + Celebrity Badge */}
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#5C220D] tracking-tight">
                      {astrologer.name}
                    </h1>
                    {astrologer.isDemoProfile ? (
                      <span
                        title="Development & Preview Demo Profile"
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFDF7] border border-[#D99B26] text-[#6B2B12] text-[11px] font-bold shadow-2xs"
                      >
                        <span>Demo Profile</span>
                      </span>
                    ) : (
                      <span
                        title={astrologer.verificationBadge || 'Verified Astrologer'}
                        className="inline-flex items-center justify-center"
                      >
                        <BadgeCheck
                          className="w-6 h-6 text-[#2563EB] fill-[#2563EB] [&>path:last-child]:stroke-white"
                          aria-label={astrologer.verificationBadge || 'Verified Astrologer'}
                        />
                      </span>
                    )}
                    {astrologer.isCelebrity === true && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFC43D] border border-[#E0A422] text-[#3B180A] text-xs font-bold shadow-2xs">
                        <Crown className="w-3.5 h-3.5 text-[#6B2B12]" aria-hidden="true" />
                        <span>Celebrity</span>
                      </span>
                    )}
                  </div>

                  {astrologer.title && (
                    <p className="text-xs sm:text-sm font-semibold text-[#85420E]">
                      {astrologer.title}
                    </p>
                  )}

                  {/* Expertise & Languages Lines */}
                  <div className="space-y-1.5 text-xs sm:text-sm text-[#4E2F1E]">
                    {expertiseList.length > 0 && (
                      <p className="flex items-start justify-center sm:justify-start gap-2">
                        <Briefcase className="w-4 h-4 mt-0.5 text-[#85420E] shrink-0" aria-hidden="true" />
                        <span>
                          <strong className="font-semibold text-[#5C220D]">Expertise:</strong>{' '}
                          {expertiseList.join(' · ')}
                        </span>
                      </p>
                    )}
                    {languagesList.length > 0 && (
                      <p className="flex items-start justify-center sm:justify-start gap-2">
                        <MessageCircle className="w-4 h-4 mt-0.5 text-[#85420E] shrink-0" aria-hidden="true" />
                        <span>
                          <strong className="font-semibold text-[#5C220D]">Speaks:</strong>{' '}
                          {languagesList.join(', ')}
                        </span>
                      </p>
                    )}
                  </div>

                  {/* 3 Compact Per-Mode Rate Cards (Chat / Audio Call / Video Call) */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-2.5 pt-0.5">
                    {(
                      [
                        { mode: 'chat' as const, label: 'Chat', rate: chatRate, icon: MessageCircle },
                        { mode: 'audio' as const, label: 'Audio Call', rate: audioRate, icon: Phone },
                        { mode: 'video' as const, label: 'Video Call', rate: videoRate, icon: Video },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const enabled = modeAvailability[item.mode].enabled;
                      return (
                        <button
                          key={item.mode}
                          type="button"
                          disabled={!enabled || isCheckingWalletEligibility}
                          onClick={() => handleConsultationClick(item.mode)}
                          className={`rounded-xl bg-[#FFFDF7]/95 border border-[#E8D5B3] px-2 sm:px-3.5 py-2.5 flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2.5 text-center sm:text-left shadow-2xs transition-all ${
                            enabled
                              ? 'hover:border-[#6B2B12] hover:bg-[#FFFDF7] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]'
                              : 'opacity-75 cursor-not-allowed'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-[#FFF6DF] border border-[#EBD2A0] flex items-center justify-center text-[#85420E] shrink-0">
                            <Icon className="w-4 h-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[11px] sm:text-xs font-semibold text-[#5C220D] whitespace-nowrap">
                              {item.label}
                            </span>
                            <span className="block text-xs sm:text-sm font-bold text-[#6B2B12] tabular-nums whitespace-nowrap">
                              {item.rate && item.rate > 0 ? `₹${item.rate}/min` : 'N/A'}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 4-Column Stats Strip */}
                  <div className="rounded-xl bg-[#FFFDF7]/95 border border-[#E8D5B3] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EFE1C6] shadow-2xs">
                    <div className="px-3 py-2.5 flex items-center gap-2.5">
                      <Briefcase className="w-4 h-4 text-[#85420E] shrink-0" aria-hidden="true" />
                      <div className="text-left min-w-0">
                        <span className="block text-sm font-bold text-[#3B180A] tabular-nums leading-tight">
                          {astrologer.experienceYears} yrs
                        </span>
                        <span className="block text-[11px] text-[#7A5B47]">Experience</span>
                      </div>
                    </div>

                    <div className="px-3 py-2.5 flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-[#85420E] shrink-0" aria-hidden="true" />
                      <div className="text-left min-w-0">
                        <span className="block text-sm font-bold text-[#3B180A] tabular-nums leading-tight">
                          {formatCompactCount(astrologer.consultationsCount)}
                        </span>
                        <span className="block text-[11px] text-[#7A5B47]">Consultations</span>
                      </div>
                    </div>

                    <div className="px-3 py-2.5 flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-[#85420E] shrink-0" aria-hidden="true" />
                      <div className="text-left min-w-0">
                        <span className="block text-sm font-bold text-[#3B180A] tabular-nums leading-tight">
                          {totalMinutes > 0 ? formatCompactCount(totalMinutes) : '—'}
                        </span>
                        <span className="block text-[11px] text-[#7A5B47]">Minutes</span>
                      </div>
                    </div>

                    <div className="px-3 py-2.5 flex items-center gap-2.5">
                      <Star className="w-4 h-4 text-[#D99B16] fill-[#FFC43D] shrink-0" aria-hidden="true" />
                      <div className="text-left min-w-0">
                        <span className="block text-sm font-bold text-[#3B180A] tabular-nums leading-tight">
                          {(astrologer.rating || 0).toFixed(1)}
                        </span>
                        <span className="block text-[11px] text-[#7A5B47]">Rating</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION B & C: ABOUT + AREAS OF EXPERTISE UNIFIED CARD */}
            <section
              aria-label="About Astrologer and Areas of Expertise"
              className="rounded-2xl bg-[#FFFDF7] border border-[#E8D5B3] p-5 sm:p-6 shadow-xs space-y-6"
            >
              {/* About Astrologer */}
              <div className="space-y-3">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[#6B2B12] flex items-center gap-2">
                  <UserRound className="w-5 h-5 text-[#85420E]" aria-hidden="true" />
                  <span>About {astrologer.name}</span>
                </h2>
                <p className="text-sm text-[#4E2F1E] leading-relaxed">{displayedBio}</p>

                {qualificationsList.length > 0 && (bioExpanded || !shouldTruncateBio) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[#6B4A35]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#6B2B12]">
                      <GraduationCap className="w-4 h-4 text-[#85420E]" aria-hidden="true" />
                      Qualifications:
                    </span>
                    <span>{qualificationsList.join(' · ')}</span>
                  </div>
                )}

                {shouldTruncateBio && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#6B2B12] hover:text-[#85420E] cursor-pointer transition-colors"
                  >
                    <span>{bioExpanded ? 'Read less' : 'Read more'}</span>
                    {bioExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              <hr className="border-[#EFE1C6]" />

              {/* Areas of Expertise — Illustrated Pastel Cards */}
              <div className="space-y-3.5">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[#6B2B12] flex items-center gap-2">
                  <Target className="w-5 h-5 text-[#85420E]" aria-hidden="true" />
                  <span>Areas of Expertise</span>
                </h2>

                {expertiseCards.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {expertiseCards.map((item) => (
                      <div
                        key={item.name}
                        className={`rounded-xl border ${item.style.border} ${item.style.bg} p-3.5 flex flex-col items-center justify-center text-center gap-2 transition-transform hover:-translate-y-0.5`}
                      >
                        <div className="w-11 h-11 rounded-xl bg-white/80 flex items-center justify-center shadow-2xs">
                          {item.style.svg}
                        </div>
                        <span className="text-xs font-bold text-[#3B180A] leading-snug">
                          {item.name}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#7A5B47]">Specializations will appear here once updated.</p>
                )}
              </div>
            </section>

            {/* SECTION D: REVIEWS & RATINGS */}
            <section
              aria-label="Verified Reviews and Ratings"
              className="rounded-2xl bg-[#FFFDF7] border border-[#E8D5B3] p-5 sm:p-6 shadow-xs space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[#6B2B12] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#D99B16]" aria-hidden="true" />
                  <span>Reviews &amp; Ratings</span>
                </h2>
              </div>

              {/* Rating Summary Box + 5-Star to 1-Star Breakdown Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-[175px_minmax(0,1fr)] gap-5 items-center">
                {/* Left Big Rating Card */}
                <div className="rounded-xl bg-[#FFF6DF]/60 border border-[#EFE1C6] p-5 flex flex-col items-center justify-center text-center">
                  <div className="flex items-center gap-1.5">
                    <span className="text-3xl sm:text-4xl font-bold text-[#3B180A] tabular-nums">
                      {(reviewsSummary.totalVerifiedReviews > 0
                        ? reviewsSummary.averageRating
                        : astrologer.rating || 0
                      ).toFixed(1)}
                    </span>
                    <Star className="w-6 h-6 text-[#D99B16] fill-[#FFC43D]" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-medium text-[#6B4A35] mt-1 tabular-nums">
                    {reviewsSummary.totalVerifiedReviews > 0
                      ? `${reviewsSummary.totalVerifiedReviews.toLocaleString('en-IN')} ${
                          astrologer.isDemoProfile ? 'demo review' : 'verified review'
                        }${reviewsSummary.totalVerifiedReviews === 1 ? '' : 's'}`
                      : astrologer.consultationsCount > 0
                        ? `${astrologer.consultationsCount.toLocaleString('en-IN')} consultations`
                        : '0 reviews yet'}
                  </p>
                </div>

                {/* Right 5★ to 1★ Bars */}
                <div className="space-y-2">
                  {([5, 4, 3, 2, 1] as const).map((star) => {
                    const count = reviewsSummary.breakdown[star] || 0;
                    const total = reviewsSummary.totalVerifiedReviews;
                    const exactPct = total > 0 ? (count / total) * 100 : 0;
                    const roundedPct = Math.round(exactPct);
                    const pctLabel =
                      total === 0 ? '0%' : count > 0 && exactPct < 1 ? '<1%' : `${roundedPct}%`;

                    return (
                      <div key={star} className="flex items-center gap-3 text-xs">
                        <span className="w-8 flex items-center justify-end gap-1 font-semibold text-[#4E2F1E] tabular-nums shrink-0">
                          {star}
                          <Star className="w-3 h-3 text-[#D99B16] fill-[#FFC43D]" aria-hidden="true" />
                        </span>
                        <div className="flex-1 h-2.5 rounded-full bg-[#F3E9D4] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#FFC43D] transition-all duration-300"
                            style={{ width: `${Math.min(100, exactPct)}%` }}
                          />
                        </div>
                        <span className="w-10 text-right font-semibold text-[#6B4A35] tabular-nums shrink-0">
                          {pctLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sort Controls */}
              <div className="flex items-center justify-end gap-2.5 pt-1 border-t border-[#EFE1C6]">
                <label htmlFor="astro-review-sort" className="text-xs font-semibold text-[#6B4A35]">
                  Sort by:
                </label>
                <select
                  id="astro-review-sort"
                  value={reviewSort}
                  onChange={(e) => setReviewSort(e.target.value as ReviewSortOption)}
                  className="px-3 py-1.5 rounded-lg border border-[#DFC9A1] bg-[#FFFDF7] text-xs font-semibold text-[#3B180A] cursor-pointer focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                >
                  <option value="helpful">Most helpful</option>
                  <option value="latest">Latest</option>
                  <option value="highest">Highest rated</option>
                </select>
              </div>

              {profileFetchNotice && (
                <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#E8D5B3] px-4 py-3 text-xs text-[#6B4A35] flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{profileFetchNotice}</span>
                </div>
              )}

              {/* Reviews List */}
              {isLoadingProfile ? (
                <div className="space-y-3">
                  {[1, 2].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="rounded-xl border border-[#EFE1C6] bg-[#FFF6DF]/35 p-4 animate-pulse space-y-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#EFE1C6]" />
                        <div className="space-y-1.5">
                          <div className="h-3 w-28 rounded bg-[#EFE1C6]" />
                          <div className="h-2.5 w-20 rounded bg-[#EFE1C6]" />
                        </div>
                      </div>
                      <div className="h-3 w-full rounded bg-[#EFE1C6]" />
                    </div>
                  ))}
                </div>
              ) : reviews.length > 0 ? (
                <div className="space-y-3">
                  {reviews.map((rev) => {
                    const initial = (rev.customerName || 'C').trim().charAt(0).toUpperCase();
                    const avatarColor = getAvatarColor(rev.customerName || 'C');
                    return (
                      <article
                        key={rev.id}
                        className="rounded-xl border border-[#EFE1C6] bg-[#FFFDF7] p-4 shadow-2xs space-y-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-10 h-10 rounded-full ${avatarColor} text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs`}
                            aria-hidden="true"
                          >
                            {initial}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <h3 className="text-sm font-bold text-[#3B180A]">
                                  {rev.customerName}
                                </h3>
                                <div
                                  className="inline-flex items-center gap-0.5"
                                  aria-label={`${rev.rating} out of 5 stars`}
                                >
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-3.5 h-3.5 ${
                                        s <= rev.rating
                                          ? 'text-[#D99B16] fill-[#FFC43D]'
                                          : 'text-[#E2D3B5]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  ))}
                                </div>
                              </div>
                              {rev.helpfulCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-[#7A5B47] tabular-nums">
                                  <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                                  {rev.helpfulCount}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#8A6D57] mt-0.5">
                              {formatRelativeTime(rev.createdAt)}
                              {astrologer.isDemoProfile
                                ? ' · Demo Review'
                                : rev.isVerified
                                  ? ' · Verified Consultation'
                                  : ''}
                            </p>
                            <p className="text-xs sm:text-sm text-[#4E2F1E] leading-relaxed mt-2">
                              {rev.content}
                            </p>

                            {rev.astrologerReply && (
                              <div className="mt-3 rounded-lg bg-[#FFF6DF]/70 border border-[#EFE1C6] px-3.5 py-2.5 text-xs">
                                <span className="font-bold text-[#6B2B12] block">
                                  Reply from {astrologer.name}
                                </span>
                                <p className="text-[#523A2B] mt-0.5 leading-relaxed">
                                  {rev.astrologerReply}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {hasMoreReviews && (
                    <div className="pt-2 flex justify-center">
                      <button
                        type="button"
                        disabled={isLoadingMoreReviews}
                        onClick={handleLoadMoreReviews}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FFFDF7] border border-[#DFC9A1] hover:bg-[#FFF6DF] text-xs font-bold text-[#6B2B12] shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <span>{isLoadingMoreReviews ? 'Loading reviews...' : 'View more reviews'}</span>
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#DFC9A1] bg-[#FFF6DF]/35 p-6 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-[#6B2B12]">
                    No verified reviews published yet
                  </p>
                  <p className="text-xs text-[#7A5B47]">
                    Verified customer reviews appear here automatically after completed consultations with {astrologer.name}.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* ==================== RIGHT STICKY SIDEBAR ==================== */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            {/* WIDGET 1: CONSULT WITH {NAME} */}
            <div className="rounded-2xl bg-[#FFFDF7] border border-[#E8D5B3] p-5 shadow-md space-y-4">
              <div className="space-y-2">
                <h2 className="font-serif text-xl font-bold text-[#6B2B12]">
                  Consult with {astrologer.name}
                </h2>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#523A2B]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
                    <span>{astrologer.isDemoProfile ? 'Demo Profile' : 'Verified Astrologer'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#6B4A35] tabular-nums">
                    <Zap className="w-3.5 h-3.5 text-[#D97706] fill-[#FFC43D] shrink-0" aria-hidden="true" />
                    <span>Avg. connect under {avgConnectionSecs}s</span>
                  </span>
                </div>
              </div>

              {/* 3 Stacked Interactive Consultation Action Rows */}
              <div className="space-y-2.5">
                {/* 1. Chat now (Featured Dark Brown Primary Row) */}
                {(() => {
                  const chatAvail = modeAvailability.chat;
                  const isChecking = isCheckingWalletEligibility && activeCheckingMode === 'chat';
                  return (
                    <button
                      type="button"
                      disabled={!chatAvail.enabled || isCheckingWalletEligibility}
                      onClick={() => handleConsultationClick('chat')}
                      className={`w-full rounded-xl px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        chatAvail.enabled
                          ? 'bg-gradient-to-r from-[#6B2B12] to-[#4A1C0A] hover:from-[#5C240E] hover:to-[#3E1608] text-[#FFFDF7] shadow-sm cursor-pointer'
                          : 'bg-[#F5EFE2] border border-[#E6D6B8] text-[#7A5B47] cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                            chatAvail.enabled
                              ? 'bg-[#FFC43D]/20 text-[#FFC43D]'
                              : 'bg-[#EFE1C6] text-[#8A6D57]'
                          }`}
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-bold leading-tight">
                            {isChecking ? 'Checking wallet...' : 'Chat now'}
                          </span>
                          {!chatAvail.enabled && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C22B1E] mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C22B1E]" />
                              {isBusy ? 'Currently busy' : 'Currently offline'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <span className="block text-sm font-bold leading-tight">
                            ₹{chatRate}/min
                          </span>
                          <span
                            className={`block text-[11px] ${
                              chatAvail.enabled ? 'text-[#F6DFB0]' : 'text-[#8A6D57]'
                            }`}
                          >
                            {chatAvail.enabled
                              ? chatAvail.waitMinutes > 0
                                ? `wait ~ ${chatAvail.waitMinutes}m`
                                : 'Available now'
                              : `Min ₹${chatRate * billingSummary.minimumStartingMinutes}`}
                          </span>
                        </div>
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            chatAvail.enabled
                              ? 'bg-[#FFC43D] text-[#3B180A]'
                              : 'bg-[#E6D6B8] text-[#7A5B47]'
                          }`}
                        >
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })()}

                {/* 2. Call now (Audio Call Row) */}
                {(() => {
                  const audioAvail = modeAvailability.audio;
                  const isChecking = isCheckingWalletEligibility && activeCheckingMode === 'audio';
                  return (
                    <button
                      type="button"
                      disabled={!audioAvail.enabled || isCheckingWalletEligibility}
                      onClick={() => handleConsultationClick('audio')}
                      className={`w-full rounded-xl px-4 py-3.5 border flex items-center justify-between gap-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        audioAvail.enabled
                          ? 'bg-[#FFFDF7] hover:bg-[#FFF6DF] border-[#E8D5B3] text-[#3B180A] cursor-pointer shadow-2xs'
                          : 'bg-[#FAF5EA] border-[#E6D6B8] text-[#7A5B47] cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-[#FFF6DF] border border-[#EBD2A0] text-[#85420E] flex items-center justify-center shrink-0">
                          <Phone className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-[#3B180A] leading-tight">
                            {isChecking ? 'Checking wallet...' : 'Call now'}
                          </span>
                          {!audioAvail.enabled && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C22B1E] mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C22B1E]" />
                              {isBusy ? 'Currently busy' : 'Currently offline'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <span className="block text-sm font-bold text-[#3B180A] leading-tight">
                            ₹{audioRate}/min
                          </span>
                          <span className="block text-[11px] text-[#7A5B47]">
                            {audioAvail.enabled
                              ? audioAvail.waitMinutes > 0
                                ? `wait ~ ${audioAvail.waitMinutes}m`
                                : 'Available now'
                              : `Min ₹${audioRate * billingSummary.minimumStartingMinutes}`}
                          </span>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-[#F5EFE2] text-[#6B2B12] flex items-center justify-center shrink-0">
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })()}

                {/* 3. Video call Row */}
                {(() => {
                  const videoAvail = modeAvailability.video;
                  const isChecking = isCheckingWalletEligibility && activeCheckingMode === 'video';
                  return (
                    <button
                      type="button"
                      disabled={!videoAvail.enabled || isCheckingWalletEligibility}
                      onClick={() => handleConsultationClick('video')}
                      className={`w-full rounded-xl px-4 py-3.5 border flex items-center justify-between gap-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        videoAvail.enabled
                          ? 'bg-[#FFFDF7] hover:bg-[#FFF6DF] border-[#E8D5B3] text-[#3B180A] cursor-pointer shadow-2xs'
                          : 'bg-[#FAF5EA] border-[#E6D6B8] text-[#7A5B47] cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-[#FFF6DF] border border-[#EBD2A0] text-[#85420E] flex items-center justify-center shrink-0">
                          <Video className="w-4 h-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-[#3B180A] leading-tight">
                            {isChecking ? 'Checking wallet...' : 'Video call'}
                          </span>
                          {!videoAvail.enabled && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C22B1E] mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C22B1E]" />
                              {isBusy ? 'Currently busy' : 'Currently offline'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <span className="block text-sm font-bold text-[#3B180A] leading-tight">
                            ₹{videoRate}/min
                          </span>
                          <span className="block text-[11px] text-[#7A5B47]">
                            {videoAvail.enabled
                              ? videoAvail.waitMinutes > 0
                                ? `wait ~ ${videoAvail.waitMinutes}m`
                                : 'Available now'
                              : `Min ₹${videoRate * billingSummary.minimumStartingMinutes}`}
                          </span>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-[#F5EFE2] text-[#6B2B12] flex items-center justify-center shrink-0">
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })()}
              </div>

              {/* Preserved Scheduled Session & Complimentary 2-Min Free Trial Actions */}
              <div className="pt-3 border-t border-[#EFE1C6] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openBookSessionModal(astrologer, 'video')}
                  className="px-3 py-2 rounded-xl border border-[#DFC9A1] bg-[#FFF6DF]/70 hover:bg-[#FFF0C2] text-[#6B2B12] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Book Slot</span>
                </button>
                {billingSummary.allowFreeTrialWithoutWallet && isOnline ? (
                  <button
                    type="button"
                    onClick={() => startAstroTrial(astrologer, 'chat')}
                    className="px-3 py-2 rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] hover:bg-[#FFF6DF] text-[#6B2B12] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D99B16] shrink-0" aria-hidden="true" />
                    <span>2-Min Free Trial</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openBookSessionModal(astrologer, 'chat')}
                    className="px-3 py-2 rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] hover:bg-[#FFF6DF] text-[#6B2B12] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Book Chat</span>
                  </button>
                )}
              </div>
            </div>

            {/* WIDGET 2: SEND GIFT TO {NAME} (Exact 9-Gift Grid from Reference) */}
            <div className="rounded-2xl bg-[#FFFDF7] border border-[#E8D5B3] p-5 shadow-md space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Gift className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                  <h2 className="font-serif text-base font-bold text-[#6B2B12] truncate">
                    Send Gift to {astrologer.name.split(' ').slice(-1)[0]}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowGiftInfoTip((v) => !v)}
                    aria-label="About astrologer gifts"
                    className="text-[#8A6D57] hover:text-[#6B2B12] cursor-pointer shrink-0"
                  >
                    <Info className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-[#FFF6DF] border border-[#E5BE67] text-[11px] font-bold text-[#6B2B12] tabular-nums shrink-0">
                  Balance: ₹{displayedWalletBalance.toLocaleString('en-IN')}
                </span>
              </div>

              {showGiftInfoTip && (
                <p className="text-[11px] text-[#6B4A35] bg-[#FFF6DF]/70 border border-[#EFE1C6] rounded-lg px-3 py-2 leading-relaxed">
                  Appreciate {astrologer.name} with a traditional token of gratitude. Live gift transfers will activate alongside the payment gateway in the next phase.
                </p>
              )}

              {/* 4-Column Gift Grid (9 Gifts matching reference) */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {ASTRO_GIFTS.map((gift) => {
                  const isSelected = selectedGiftId === gift.id;
                  return (
                    <button
                      key={gift.id}
                      type="button"
                      onClick={() => {
                        setSelectedGiftId(gift.id);
                        setGiftNotice(null);
                      }}
                      aria-pressed={isSelected}
                      className={`rounded-xl px-1.5 py-2 flex flex-col items-center justify-center text-center border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                        isSelected
                          ? 'border-[#6B2B12] bg-[#FFF6DF] ring-2 ring-[#FFC43D]/70 shadow-2xs'
                          : `border-[#EFE1C6] ${gift.bgTint} hover:border-[#D9A74E]`
                      }`}
                    >
                      <GiftIllustration id={gift.id} />
                      <span className="mt-1 text-[10px] font-bold text-[#3B180A] leading-tight whitespace-nowrap">
                        {gift.name}
                      </span>
                      <span className="text-[10px] font-semibold text-[#85420E] tabular-nums">
                        ₹ {gift.price.toLocaleString('en-IN')}
                      </span>
                    </button>
                  );
                })}
              </div>

              {giftNotice && (
                <div
                  role="status"
                  className={`rounded-xl px-3 py-2.5 text-[11.5px] leading-relaxed border ${
                    giftNotice.tone === 'warning'
                      ? 'bg-[#FFF5F5] border-rose-200 text-rose-800'
                      : 'bg-[#FFF6DF] border-[#E5BE67] text-[#6B2B12]'
                  }`}
                >
                  {giftNotice.text}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#6B4A35] tabular-nums">
                  Selected: <strong className="text-[#6B2B12]">{selectedGift.name}</strong> (₹
                  {selectedGift.price.toLocaleString('en-IN')})
                </span>
                <button
                  type="button"
                  onClick={handleSendGiftClick}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-xs font-bold shadow-xs cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Send Gift</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Compact Non-Overlapping Mobile Sticky Bottom Consultation Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFDF7]/95 backdrop-blur-xs border-t border-[#E5BE67] px-3 py-2.5 shadow-lg">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-xs font-bold text-[#6B2B12] truncate">
              {astrologer.name}
            </span>
            <span className="block text-[11px] text-[#6B4A35] tabular-nums">
              Chat ₹{chatRate}/m · Call ₹{audioRate}/m
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!modeAvailability.chat.enabled || isCheckingWalletEligibility}
              onClick={() => handleConsultationClick('chat')}
              className="px-3.5 py-2 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] disabled:opacity-50 text-[#FFFDF7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Chat</span>
            </button>
            <button
              type="button"
              disabled={!modeAvailability.audio.enabled || isCheckingWalletEligibility}
              onClick={() => handleConsultationClick('audio')}
              className="px-3 py-2 rounded-xl bg-[#FFF6DF] border border-[#E5BE67] disabled:opacity-50 text-[#6B2B12] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Call</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
