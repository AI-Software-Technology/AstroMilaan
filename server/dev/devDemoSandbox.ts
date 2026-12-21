import crypto from 'node:crypto';
import { Router, Request, Response } from 'express';
import { INITIAL_ASTROLOGERS } from '../../src/data/mockData';
import type {
  AstrologerFullProfileResponse,
  AstrologerRatingBreakdown,
  AstrologerReview,
  ConsultationMode,
} from '../../src/types';
import {
  hashPassword,
  type CustomerAuthStore,
} from '../auth/customerAuth';
import type { IAstrologer, ICustomerUser } from '../db/models';
import {
  acquireInMemoryInitiationLock,
  DEFAULT_BILLING_POLICY_DOC,
  INITIATION_LOCK_TTL_MS,
  normalizeBillingPolicy,
  releaseInMemoryInitiationLock,
  resolveAstrologerAvailabilityStatus,
  resolveAstrologerModeAvailability,
  type WalletEligibilityRepository,
} from '../services/walletEligibilityService';
import { createWalletConsultationRouter } from '../routes/walletConsultationRoutes';

/**
 * DEVELOPMENT-ONLY DEMO SANDBOX
 * -----------------------------
 * Mounted ONLY at `/api/dev-demo/*` when `process.env.NODE_ENV !== 'production'`.
 *
 * Architectural guarantees:
 *  1. NEVER replaces or bypasses production MongoDB Atlas routes (`/api/astrology/*`,
 *     `/api/wallet/*`, `/api/auth/customer/*` remain strictly behind `requireDatabaseReady`).
 *  2. Executes the EXACT SAME server-side authentication (`scrypt` + Bearer/cookie sessions),
 *     server-authoritative wallet eligibility logic (`checkConsultationWalletEligibility`),
 *     and 10-second TTL atomic initiation lock used in production.
 *  3. Zero payment charges, zero wallet deductions, zero fake bonus credits (Phase 1 strict).
 *  4. Every response explicitly tags `dataSource: "dev-demo-sandbox"`.
 */

export const DEV_DEMO_PASSWORD = process.env.DEV_DEMO_PASSWORD?.trim() || 'AstroDemo@2026';

export interface DevDemoCustomerPreset {
  id: string;
  label: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  walletBalance: number;
  note: string;
}

export const DEV_DEMO_CUSTOMER_PRESETS: DevDemoCustomerPreset[] = [
  {
    id: 'demo_cust_a',
    label: 'Customer A (₹0)',
    fullName: 'Demo Customer A',
    email: 'customer.a@astromilaan.dev',
    phone: '+91 90000 00001',
    city: 'Mumbai',
    walletBalance: 0,
    note: 'Zero balance — blocks Chat, Audio & Video',
  },
  {
    id: 'demo_cust_b',
    label: 'Customer B (₹25)',
    fullName: 'Demo Customer B',
    email: 'customer.b@astromilaan.dev',
    phone: '+91 90000 00002',
    city: 'Delhi',
    walletBalance: 25,
    note: 'Exact ₹25 balance — tests ₹25/min exact-match & shortfall cases',
  },
  {
    id: 'demo_cust_c',
    label: 'Customer C (₹55)',
    fullName: 'Demo Customer C',
    email: 'customer.c@astromilaan.dev',
    phone: '+91 90000 00003',
    city: 'Pune',
    walletBalance: 55,
    note: '₹55 scenario — Chat ₹38 & Audio ₹45 eligible, Video ₹60 shortfall ₹5',
  },
  {
    id: 'demo_cust_d',
    label: 'Customer D (₹100)',
    fullName: 'Demo Customer D',
    email: 'customer.d@astromilaan.dev',
    phone: '+91 90000 00004',
    city: 'Bengaluru',
    walletBalance: 100,
    note: '₹100 scenario — Chat ₹38, Audio ₹45 & Video ₹60 all eligible',
  },
  {
    id: 'demo_cust_e',
    label: 'Customer E (₹1,000)',
    fullName: 'Demo Customer E',
    email: 'customer.e@astromilaan.dev',
    phone: '+91 90000 00005',
    city: 'Jaipur',
    walletBalance: 1000,
    note: 'High balance — eligible across all online astrologers & modes',
  },
];

function buildDemoCustomerDocs(): ICustomerUser[] {
  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(DEV_DEMO_PASSWORD);
  const presets: ICustomerUser[] = DEV_DEMO_CUSTOMER_PRESETS.map((preset) => ({
    id: preset.id,
    full_name: preset.fullName,
    email: preset.email.toLowerCase(),
    phone: preset.phone,
    avatar_url: null,
    password_hash: hash,
    salt,
    city: preset.city,
    state: 'Demo State',
    role: 'member',
    account_status: 'active',
    is_reported: 0,
    membership_tier: 'Dev Demo Tier',
    calling_minutes: 0,
    wallet_balance: preset.walletBalance,
    created_at: now,
    updated_at: now,
  }));

  // Also include default demo member Arjun Mehra (₹55 wallet) for seamless login form testing
  const arjunHash = hashPassword('DemoSecure123!');
  presets.push({
    id: 'usr_01',
    full_name: 'Arjun Mehra (Demo)',
    email: 'arjun.mehra@example.com',
    phone: '+91 98201 44521',
    avatar_url: null,
    password_hash: arjunHash.hash,
    salt: arjunHash.salt,
    city: 'Mumbai',
    state: 'Maharashtra',
    role: 'member',
    account_status: 'active',
    is_reported: 0,
    membership_tier: 'Dev Demo Tier',
    calling_minutes: 45,
    wallet_balance: 55,
    created_at: now,
    updated_at: now,
  });

  return presets;
}

function buildDemoAstrologerDocs(): IAstrologer[] {
  const now = new Date().toISOString();
  return INITIAL_ASTROLOGERS.map((a) => {
    const status = a.availabilityStatus || (a.isOnline ? 'online' : 'offline');
    const audioRate = a.audioRatePerMinute ?? Math.round((a.chatRatePerMinute + a.videoRatePerMinute) / 2);
    return {
      id: a.id,
      name: a.name,
      email: `${a.id}@dev-demo.astromilaan`,
      phone: '+91 98201 00000',
      title: a.title,
      experience_years: a.experienceYears,
      rating: a.rating,
      reviews_count: a.reviewsCount,
      consultations_count: a.consultationsCount,
      total_consultation_minutes: a.totalConsultationMinutes ?? a.consultationsCount * 14,
      specialties: a.expertise || [],
      languages: a.languages || ['Hindi', 'English'],
      qualifications: a.qualifications || ['Jyotish Acharya (Demo)', 'Vedic Astrology Practitioner'],
      chat_rate_per_min: a.chatRatePerMinute,
      audio_rate_per_min: audioRate,
      video_rate_per_min: a.videoRatePerMinute,
      photo_url: a.photoUrl,
      bio: a.bio,
      is_online: status === 'online',
      availability_status: status,
      mode_availability: {
        chat: { enabled: status === 'online', wait_minutes: status === 'busy' ? 10 : 0 },
        audio: { enabled: status === 'online', wait_minutes: status === 'busy' ? 12 : 0 },
        video: { enabled: status === 'online', wait_minutes: status === 'busy' ? 15 : 0 },
      },
      avg_connection_seconds: a.avgConnectionSeconds ?? 12,
      is_celebrity: Boolean(a.isCelebrity),
      verification_badge: a.verificationBadge || 'Demo Profile',
      available_slots: a.availableSlots || [],
      packages: (a.packages || []) as unknown as Record<string, unknown>[],
      is_featured: Boolean(a.isCelebrity),
      status: 'approved',
      visibility: 'visible',
      created_at: now,
      updated_at: now,
    };
  });
}

function buildDemoReviewsForAstrologer(astrologerId: string, astrologerName: string): AstrologerReview[] {
  const baseDate = Date.now();
  const dayMs = 86_400_000;
  return [
    {
      id: `demo_rev_${astrologerId}_1`,
      astrologerId,
      customerId: 'demo_cust_c',
      customerName: 'Pallavi (Demo)',
      consultationMode: 'chat',
      rating: 5,
      content: `${astrologerName} explained my Dasha timeline clearly and offered calm, practical guidance without any fear-mongering. Very accurate analysis.`,
      astrologerReply: 'Thank you for your kind words. Wishing you clarity and peace ahead.',
      astrologerReplyAt: new Date(baseDate - 5 * dayMs).toISOString(),
      helpfulCount: 18,
      isVerified: true,
      createdAt: new Date(baseDate - 14 * dayMs).toISOString(),
    },
    {
      id: `demo_rev_${astrologerId}_2`,
      astrologerId,
      customerId: 'demo_cust_d',
      customerName: 'Priti Tiwari (Demo)',
      consultationMode: 'audio',
      rating: 5,
      content: 'Very patient listener and clear explanation of planetary transits. Felt much more relaxed and focused after our audio session.',
      astrologerReply: null,
      astrologerReplyAt: null,
      helpfulCount: 12,
      isVerified: true,
      createdAt: new Date(baseDate - 32 * dayMs).toISOString(),
    },
    {
      id: `demo_rev_${astrologerId}_3`,
      astrologerId,
      customerId: 'demo_cust_e',
      customerName: 'Shreya (Demo)',
      consultationMode: 'video',
      rating: 4,
      content: 'Structured chart breakdown and easy-to-follow remedies. Appreciate the transparent per-minute pricing and honest timeline.',
      astrologerReply: null,
      astrologerReplyAt: null,
      helpfulCount: 9,
      isVerified: true,
      createdAt: new Date(baseDate - 61 * dayMs).toISOString(),
    },
  ];
}

export interface DevDemoSandboxContext {
  router: Router;
  customers: Map<string, ICustomerUser>;
  astrologers: Map<string, IAstrologer>;
  sessions: Map<string, { customerId: string; expiresAt: string }>;
  activeConsultationCustomerIds: Set<string>;
}

/**
 * Creates an isolated, clearly labelled development-only demo sandbox router.
 * Reuses the exact production `createWalletConsultationRouter`, `checkConsultationWalletEligibility`,
 * `createCustomerAuthMiddleware`, and TTL initiation lock logic.
 */
export function createDevDemoSandbox(options: { lockDelayMs?: number } = {}): DevDemoSandboxContext {
  const customers = new Map<string, ICustomerUser>();
  for (const c of buildDemoCustomerDocs()) {
    customers.set(c.id, c);
  }

  const astrologers = new Map<string, IAstrologer>();
  for (const a of buildDemoAstrologerDocs()) {
    astrologers.set(a.id, a);
  }

  const sessions = new Map<string, { customerId: string; expiresAt: string }>();
  const activeConsultationCustomerIds = new Set<string>();

  const authStore: CustomerAuthStore = {
    async findSessionByToken(token: string) {
      const s = sessions.get(token);
      if (!s) return null;
      return { customer_id: s.customerId, expires_at_date: new Date(s.expiresAt) };
    },
    async deleteSessionByToken(token: string) {
      sessions.delete(token);
    },
    async findCustomerById(customerId: string) {
      return customers.get(customerId) || null;
    },
    async findCustomerByEmail(email: string) {
      const normalized = email.trim().toLowerCase();
      for (const c of customers.values()) {
        if (c.email === normalized) return c;
      }
      return null;
    },
    async createSession(customerId: string) {
      const token = `devdemo_${crypto.randomBytes(24).toString('hex')}`;
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      sessions.set(token, { customerId, expiresAt });
      return { token, expiresAt };
    },
  };

  const eligibilityRepo: WalletEligibilityRepository = {
    async findCustomerById(customerId: string) {
      if (options.lockDelayMs && options.lockDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, options.lockDelayMs));
      }
      return customers.get(customerId) || null;
    },
    async findAstrologerById(astrologerId: string) {
      const found = astrologers.get(astrologerId);
      if (!found || found.status !== 'approved' || found.visibility !== 'visible') {
        return null;
      }
      return found;
    },
    async getBillingPolicy() {
      return DEFAULT_BILLING_POLICY_DOC;
    },
    async hasActiveConsultation(customerId: string) {
      return activeConsultationCustomerIds.has(customerId);
    },
    async acquireInitiationLock(customerId: string, _astrologerId: string, _mode: ConsultationMode, requestId: string) {
      return acquireInMemoryInitiationLock(`devdemo:${customerId}`, requestId, Date.now(), INITIATION_LOCK_TTL_MS);
    },
    async releaseInitiationLock(customerId: string, requestId: string) {
      releaseInMemoryInitiationLock(`devdemo:${customerId}`, requestId);
    },
  };

  const getDemoAstrologerFullProfile = async (
    astrologerId: string,
    opts: { sort?: 'helpful' | 'latest' | 'highest'; page?: number; limit?: number } = {}
  ): Promise<AstrologerFullProfileResponse | null> => {
    const doc = astrologers.get(astrologerId);
    if (!doc) return null;

    const policy = normalizeBillingPolicy(DEFAULT_BILLING_POLICY_DOC);
    const availabilityStatus = resolveAstrologerAvailabilityStatus(doc);
    const modeAvailability = resolveAstrologerModeAvailability(doc);
    const allReviews = buildDemoReviewsForAstrologer(doc.id, doc.name);
    const sort = opts.sort || 'helpful';
    const sorted = [...allReviews].sort((a, b) => {
      if (sort === 'latest') return b.createdAt.localeCompare(a.createdAt);
      if (sort === 'highest') return b.rating - a.rating || b.helpfulCount - a.helpfulCount;
      return b.helpfulCount - a.helpfulCount;
    });

    const page = Math.max(1, Math.floor(Number(opts.page) || 1));
    const limit = Math.max(1, Math.min(20, Math.floor(Number(opts.limit) || 5)));
    const paged = sorted.slice((page - 1) * limit, page * limit);

    const breakdown: AstrologerRatingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let ratingSum = 0;
    for (const r of allReviews) {
      const bucket = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      breakdown[bucket] += 1;
      ratingSum += r.rating;
    }

    return {
      astrologer: {
        id: doc.id,
        name: doc.name,
        title: doc.title,
        photoUrl: doc.photo_url || '',
        expertise: doc.specialties || [],
        languages: doc.languages || [],
        experienceYears: Number(doc.experience_years) || 0,
        rating: Number(doc.rating) || 4.8,
        reviewsCount: allReviews.length,
        consultationsCount: Number(doc.consultations_count) || 0,
        totalConsultationMinutes: Number(doc.total_consultation_minutes) || 0,
        isOnline: availabilityStatus === 'online',
        availabilityStatus,
        modeAvailability,
        avgConnectionSeconds: Number(doc.avg_connection_seconds) || 12,
        isCelebrity: Boolean(doc.is_celebrity),
        isDemoProfile: true,
        verificationBadge: 'Demo Profile',
        qualifications: doc.qualifications || [],
        chatRatePerMinute: Number(doc.chat_rate_per_min) || 0,
        audioRatePerMinute: Number(doc.audio_rate_per_min) || 0,
        videoRatePerMinute: Number(doc.video_rate_per_min) || 0,
        bio: doc.bio || '',
        availableSlots: doc.available_slots || [],
        packages: (doc.packages || []) as unknown as AstrologerFullProfileResponse['astrologer']['packages'],
        specialtyTag: doc.title || 'Vedic Astrology',
      },
      reviewsSummary: {
        averageRating: allReviews.length > 0 ? Number((ratingSum / allReviews.length).toFixed(2)) : Number(doc.rating) || 4.8,
        totalVerifiedReviews: allReviews.length,
        breakdown,
      },
      reviews: paged,
      pagination: {
        page,
        limit,
        total: allReviews.length,
        hasMore: page * limit < allReviews.length,
        sort,
      },
      billingPolicySummary: {
        minimumStartingMinutes: policy.minimumStartingMinutes,
        minimumFlatFloorInr: policy.minimumFlatFloorInr,
        allowFreeTrialWithoutWallet: policy.allowFreeTrialWithoutWallet,
      },
      dataSource: 'dev-demo-sandbox',
    };
  };

  const router = Router();

  // Public dev-demo discovery endpoint (lists clearly labelled demo customer presets & demo astrologers)
  router.get('/presets', (_req: Request, res: Response) => {
    res.json({
      dataSource: 'dev-demo-sandbox',
      notice: 'Development-only demo sandbox. Does not replace MongoDB Atlas production APIs.',
      customers: DEV_DEMO_CUSTOMER_PRESETS,
      astrologers: Array.from(astrologers.values()).map((a) => ({
        id: a.id,
        name: a.name,
        availabilityStatus: resolveAstrologerAvailabilityStatus(a),
        chatRatePerMinute: a.chat_rate_per_min,
        audioRatePerMinute: a.audio_rate_per_min,
        videoRatePerMinute: a.video_rate_per_min,
        isDemoProfile: true,
      })),
    });
  });

  // Mount the exact production wallet & customer auth router backed by the isolated dev-demo sandbox
  router.use(
    '/',
    createWalletConsultationRouter({
      authStore,
      eligibilityRepo,
      getBillingPolicy: async () => DEFAULT_BILLING_POLICY_DOC,
      getAstrologerProfile: getDemoAstrologerFullProfile,
      dataSource: 'dev-demo-sandbox',
    })
  );

  return {
    router,
    customers,
    astrologers,
    sessions,
    activeConsultationCustomerIds,
  };
}

export const devDemoSandbox = createDevDemoSandbox();
export const devDemoRouter = devDemoSandbox.router;
