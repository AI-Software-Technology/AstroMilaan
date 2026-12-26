import crypto from 'node:crypto';
import { Router, Request, Response } from 'express';
import { INITIAL_ASTROLOGERS, INITIAL_PRODUCTS } from '../../src/data/mockData';
import type {
  AstrologerFullProfileResponse,
  AstrologerRatingBreakdown,
  AstrologerReview,
  ConsultationMode,
} from '../../src/types';
import {
  hashPassword,
  isHttpsRequest,
  verifyPassword,
  type CustomerAuthStore,
} from '../auth/customerAuth';
import type { AuthenticatedAdminRequest, AdminUserRecord } from '../auth/adminAuth';
import type {
  IAstrologer,
  IConsultation,
  ICustomerOtp,
  ICustomerUser,
  IOrder,
  IWalletTransaction,
} from '../db/models';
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
import {
  normalizeIndianMobile,
  type CustomerAccountStore,
  type CustomerListQuery,
  type CustomerStatsSummary,
} from '../services/customerAccountService';
import type { CustomerPortalStore } from '../services/customerAccountPortalService';
import { SlidingWindowRateLimiter } from '../services/rateLimitService';
import { createWalletConsultationRouter } from '../routes/walletConsultationRoutes';
import { createCustomerAccountRouter } from '../routes/customerAccountRoutes';
import { createAdminCustomerRouter } from '../routes/adminCustomerRoutes';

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
  consultationsMap: Map<string, IConsultation>;
  ordersMap: Map<string, IOrder>;
  walletTransactionsMap: Map<string, IWalletTransaction>;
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
  const otps = new Map<string, ICustomerOtp>();
  const activeConsultationCustomerIds = new Set<string>();
  const sandboxRateLimiter = new SlidingWindowRateLimiter();

  // Seed a development-only Super Admin in the isolated sandbox so Admin Customer Management works
  // locally even when MongoDB Atlas IP allowlisting is pending.
  const devAdminPassword = process.env.DEV_ADMIN_PASSWORD?.trim() || 'Admin@SecurePass2026!';
  const devAdminHash = hashPassword(devAdminPassword);
  const devAdmins = new Map<string, AdminUserRecord>();
  const devAdminId = 'dev_admin_01';
  devAdmins.set(devAdminId, {
    id: devAdminId,
    email: 'admin@platform.com',
    name: 'Platform Super Admin (Dev Sandbox)',
    password_hash: devAdminHash.hash,
    salt: devAdminHash.salt,
    role: 'super_admin',
    status: 'active',
    created_at: new Date().toISOString(),
    last_login_at: null,
  });
  const devAdminSessions = new Map<string, { adminId: string; expiresAt: string }>();

  const customerAccountStore: CustomerAccountStore = {
    async findCustomerById(id: string) {
      return customers.get(id) || null;
    },
    async findCustomerByEmail(email: string) {
      const normalized = email.trim().toLowerCase();
      for (const c of customers.values()) {
        if (c.email.toLowerCase() === normalized) return c;
      }
      return null;
    },
    async findCustomerByMobile(mobile: string) {
      const normalized = normalizeIndianMobile(mobile);
      if (!normalized) return null;
      for (const c of customers.values()) {
        const cMob = normalizeIndianMobile(c.mobile || c.phone);
        if (cMob === normalized) return c;
      }
      return null;
    },
    async createCustomer(doc: ICustomerUser) {
      // Enforce unique mobile & email atomically in sandbox just like MongoDB unique indexes
      for (const existing of customers.values()) {
        if (existing.email.toLowerCase() === doc.email.toLowerCase()) {
          const dupErr: any = new Error('Duplicate email');
          dupErr.code = 11000;
          dupErr.keyPattern = { email: 1 };
          throw dupErr;
        }
        const existingMob = normalizeIndianMobile(existing.mobile || existing.phone);
        const docMob = normalizeIndianMobile(doc.mobile || doc.phone);
        if (docMob && existingMob && existingMob === docMob) {
          const dupErr: any = new Error('Duplicate mobile');
          dupErr.code = 11000;
          dupErr.keyPattern = { mobile: 1 };
          throw dupErr;
        }
      }
      customers.set(doc.id, { ...doc });
      return { ...doc };
    },
    async updateCustomerLastLogin(id: string, isoTimestamp: string) {
      const existing = customers.get(id);
      if (existing) {
        existing.last_login_at = isoTimestamp;
        existing.updated_at = isoTimestamp;
      }
    },
    async updateCustomerStatus(id: string, status: 'active' | 'suspended', updatedAt: string) {
      const existing = customers.get(id);
      if (!existing) return null;
      existing.account_status = status;
      existing.updated_at = updatedAt;
      return { ...existing };
    },
    async listCustomers(query: CustomerListQuery) {
      const page = Math.max(1, Math.floor(Number(query.page) || 1));
      const limit = Math.max(1, Math.min(100, Math.floor(Number(query.limit) || 20)));
      const searchLower = query.search?.trim().toLowerCase() || '';

      let items = Array.from(customers.values()).filter((c) => {
        const roleUpper = String(c.role || '').toUpperCase();
        return roleUpper === 'CUSTOMER' || roleUpper === 'MEMBER';
      });

      if (searchLower) {
        items = items.filter((c) => {
          const hay = [
            c.id,
            c.full_name,
            c.email,
            c.mobile || '',
            c.phone || '',
            c.state || '',
            c.birth_state || '',
            c.city || '',
            c.birth_city || '',
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(searchLower);
        });
      }

      if (query.status && query.status !== 'all') {
        const st = query.status.toLowerCase();
        if (st === 'active') items = items.filter((c) => c.account_status === 'active');
        if (st === 'inactive' || st === 'suspended') items = items.filter((c) => c.account_status === 'suspended');
      }

      if (query.registrationDate && /^\d{4}-\d{2}-\d{2}$/.test(query.registrationDate)) {
        const dayPrefix = query.registrationDate;
        items = items.filter((c) => (c.created_at || '').startsWith(dayPrefix));
      } else {
        if (query.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom)) {
          const fromIso = `${query.dateFrom}T00:00:00.000Z`;
          items = items.filter((c) => (c.created_at || '') >= fromIso);
        }
        if (query.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo)) {
          const toIso = `${query.dateTo}T23:59:59.999Z`;
          items = items.filter((c) => (c.created_at || '') <= toIso);
        }
      }

      items.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      const total = items.length;
      const paged = items.slice((page - 1) * limit, page * limit);
      return { items: paged, total, page, limit };
    },
    async getCustomerStats(): Promise<CustomerStatsSummary> {
      const now = new Date();
      const startOfTodayIso = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
      ).toISOString();
      const list = Array.from(customers.values()).filter((c) => {
        const r = String(c.role || '').toUpperCase();
        return r === 'CUSTOMER' || r === 'MEMBER';
      });
      const totalCustomers = list.length;
      const todayRegistrations = list.filter((c) => (c.created_at || '') >= startOfTodayIso).length;
      const profileCompleted = list.filter((c) => Boolean(c.profile_completed)).length;
      const mobileVerified = list.filter((c) => Boolean(c.mobile_verified)).length;

      return {
        totalCustomers,
        todayRegistrations,
        profileCompleted,
        profileIncomplete: Math.max(0, totalCustomers - profileCompleted),
        mobileVerified,
        mobileUnverified: Math.max(0, totalCustomers - mobileVerified),
      };
    },
    async createSession(customerId: string) {
      const token = `devdemo_${crypto.randomBytes(24).toString('hex')}`;
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      sessions.set(token, { customerId, expiresAt });
      return { token, expiresAt };
    },
    async findSessionByToken(token: string) {
      const s = sessions.get(token);
      if (!s) return null;
      return { customer_id: s.customerId, expires_at_date: new Date(s.expiresAt) };
    },
    async deleteSessionByToken(token: string) {
      sessions.delete(token);
    },
    async deleteAllSessionsForCustomer(customerId: string) {
      for (const [tok, sess] of sessions.entries()) {
        if (sess.customerId === customerId) {
          sessions.delete(tok);
        }
      }
    },
    async createOtpRecord(record: ICustomerOtp) {
      otps.set(record.id, { ...record });
    },
    async findLatestActiveOtp(mobile: string, purpose: string) {
      let latest: ICustomerOtp | null = null;
      for (const rec of otps.values()) {
        if (rec.mobile === mobile && rec.purpose === purpose && !rec.consumed_at) {
          if (!latest || rec.created_at_date.getTime() > latest.created_at_date.getTime()) {
            latest = rec;
          }
        }
      }
      return latest ? { ...latest } : null;
    },
    async countRecentOtpSends(mobile: string, sinceDate: Date) {
      let count = 0;
      for (const rec of otps.values()) {
        if (rec.mobile === mobile && rec.created_at_date.getTime() >= sinceDate.getTime()) {
          count += 1;
        }
      }
      return count;
    },
    async incrementOtpAttempts(otpId: string) {
      const rec = otps.get(otpId);
      if (!rec) return 5;
      rec.attempts += 1;
      return rec.attempts;
    },
    async markOtpConsumed(otpId: string, consumedAt: string) {
      const rec = otps.get(otpId);
      if (!rec || rec.consumed_at) return false;
      rec.consumed_at = consumedAt;
      return true;
    },
    async invalidateActiveOtpsForMobile(mobile: string, purpose: string, consumedAt: string) {
      for (const rec of otps.values()) {
        if (rec.mobile === mobile && rec.purpose === purpose && !rec.consumed_at) {
          rec.consumed_at = consumedAt;
        }
      }
    },
  };

  // Milestone B isolated dev-sandbox collections (never fabricate bookings/orders for new customers)
  const consultationsMap = new Map<string, IConsultation>();
  const ordersMap = new Map<string, IOrder>();
  const walletTransactionsMap = new Map<string, IWalletTransaction>();

  // Record opening seed ledger entries ONLY for pre-seeded demo presets with non-zero balance
  for (const c of customers.values()) {
    if (c.wallet_balance > 0) {
      const txId = `txn_seed_${c.id}`;
      walletTransactionsMap.set(txId, {
        id: txId,
        customer_id: c.id,
        type: 'credit',
        amount: c.wallet_balance,
        description: 'Development test preset opening wallet balance',
        status: 'completed',
        reference_id: `SEED-${c.id.toUpperCase()}`,
        created_at: c.created_at,
      });
    }
  }

  const customerPortalStore: CustomerPortalStore = {
    async updateCustomerFields(customerId: string, patch: Partial<ICustomerUser>) {
      const existing = customers.get(customerId);
      if (!existing) return null;
      const updated: ICustomerUser = { ...existing, ...patch };
      customers.set(customerId, updated);
      return { ...updated };
    },
    async listConsultationsForCustomer(customerId: string) {
      return Array.from(consultationsMap.values())
        .filter((c) => c.customer_id === customerId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((c) => ({ ...c }));
    },
    async findConsultationForCustomer(customerId: string, consultationId: string) {
      const found = consultationsMap.get(consultationId);
      if (!found || found.customer_id !== customerId) return null;
      return { ...found };
    },
    async createConsultationForCustomer(doc: IConsultation) {
      consultationsMap.set(doc.id, { ...doc });
      return { ...doc };
    },
    async findAstrologerSummaryById(astrologerId: string) {
      const a = astrologers.get(astrologerId);
      if (!a) return null;
      return { id: a.id, name: a.name, photo_url: a.photo_url, title: a.title };
    },
    async listOrdersForCustomer(customerId: string) {
      return Array.from(ordersMap.values())
        .filter((o) => o.customer_id === customerId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((o) => ({ ...o }));
    },
    async findOrderForCustomer(customerId: string, orderId: string) {
      const found = ordersMap.get(orderId);
      if (!found || found.customer_id !== customerId) return null;
      return { ...found };
    },
    async createOrderForCustomer(doc: IOrder) {
      ordersMap.set(doc.id, { ...doc });
      return { ...doc };
    },
    async findProductById(productId: string) {
      const p = INITIAL_PRODUCTS.find((item) => item.id === productId);
      if (!p) return null;
      return {
        id: p.id,
        store_type: p.storeType,
        name: p.name,
        category: p.category,
        price: p.price,
        photo_url: p.photoUrl,
      };
    },
    async listWalletTransactionsForCustomer(customerId: string) {
      return Array.from(walletTransactionsMap.values())
        .filter((tx) => tx.customer_id === customerId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((tx) => ({ ...tx }));
    },
  };

  const authStore: CustomerAuthStore = {
    findSessionByToken: (token) => customerAccountStore.findSessionByToken(token),
    deleteSessionByToken: (token) => customerAccountStore.deleteSessionByToken(token),
    findCustomerById: (id) => customerAccountStore.findCustomerById(id),
    findCustomerByEmail: (email) => customerAccountStore.findCustomerByEmail(email),
    createSession: (customerId) => customerAccountStore.createSession(customerId),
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

  // Dev-only Admin Auth Middleware for sandbox (strictly rejects customer tokens & unauthenticated callers)
  const requireDevAdminAuth = (req: AuthenticatedAdminRequest, res: Response, next: () => void): void => {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (typeof req.headers['x-admin-token'] === 'string') {
      token = req.headers['x-admin-token'].trim();
    } else if (req.headers.cookie) {
      const cookies = req.headers.cookie.split(';').map((c) => c.trim());
      const match = cookies.find((c) => c.startsWith('admin_session='));
      if (match) {
        token = decodeURIComponent(match.substring('admin_session='.length));
      }
    }

    if (!token) {
      res.status(401).json({ error: 'Unauthorized: Admin authentication token required' });
      return;
    }

    const sess = devAdminSessions.get(token);
    if (!sess || new Date(sess.expiresAt) <= new Date()) {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired admin session' });
      return;
    }

    const admin = devAdmins.get(sess.adminId);
    if (!admin || admin.status !== 'active') {
      res.status(401).json({ error: 'Unauthorized: Admin account unavailable' });
      return;
    }

    req.admin = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      status: admin.status,
      created_at: admin.created_at,
      last_login_at: admin.last_login_at ?? undefined,
    };
    next();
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

  // Dev-only Admin Auth routes for local preview when Atlas IP allowlisting is pending
  router.post('/admin/auth/setup-demo', (req: Request, res: Response) => {
    const email = (typeof req.body?.email === 'string' && req.body.email.trim() ? req.body.email.trim() : 'admin@platform.com').toLowerCase();
    const temporaryPassword =
      typeof req.body?.password === 'string' && req.body.password.length > 0
        ? req.body.password
        : devAdminPassword;
    const { hash, salt } = hashPassword(temporaryPassword);
    devAdmins.set(devAdminId, {
      id: devAdminId,
      email,
      name: 'Platform Super Admin (Dev Sandbox)',
      password_hash: hash,
      salt,
      role: 'super_admin',
      status: 'active',
      created_at: new Date().toISOString(),
      last_login_at: null,
    });
    res.json({
      success: true,
      message: 'Development sandbox admin ready',
      email,
      temporaryPassword,
      dataSource: 'dev-demo-sandbox',
    });
  });

  router.post('/admin/auth/login', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const admin = Array.from(devAdmins.values()).find((a) => a.email === email);
    if (!admin || !verifyPassword(password, admin.password_hash, admin.salt)) {
      res.status(401).json({ error: 'Invalid admin credentials' });
      return;
    }
    const token = `devadmin_${crypto.randomBytes(24).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    admin.last_login_at = new Date().toISOString();
    devAdminSessions.set(token, { adminId: admin.id, expiresAt });

    const secure = isHttpsRequest(req);
    res.cookie('admin_session', token, {
      httpOnly: true,
      sameSite: secure ? 'none' : 'lax',
      secure,
      partitioned: secure,
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.json({
      token,
      expiresAt,
      dataSource: 'dev-demo-sandbox',
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        status: admin.status,
      },
    });
  });

  router.get('/admin/auth/me', requireDevAdminAuth, (req: AuthenticatedAdminRequest, res: Response) => {
    res.json({ admin: req.admin, dataSource: 'dev-demo-sandbox' });
  });

  router.post('/admin/auth/logout', requireDevAdminAuth, (req: AuthenticatedAdminRequest, res: Response) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    if (token) devAdminSessions.delete(token);
    res.clearCookie('admin_session', { path: '/' });
    res.json({ success: true, dataSource: 'dev-demo-sandbox' });
  });

  // Mount Milestone A & B Customer Registration/Login/OTP & Account Portal router on dev-demo sandbox
  router.use(
    '/customers',
    createCustomerAccountRouter({
      store: customerAccountStore,
      portalStore: customerPortalStore,
      rateLimiter: sandboxRateLimiter,
      dataSource: 'dev-demo-sandbox',
    })
  );

  // Mount Milestone A & B Admin Customer Management router on dev-demo sandbox
  router.use(
    '/admin/customers',
    createAdminCustomerRouter({
      store: customerAccountStore,
      adminAuthMiddleware: requireDevAdminAuth,
      auditLogger: async () => undefined,
      dataSource: 'dev-demo-sandbox',
    })
  );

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
    consultationsMap,
    ordersMap,
    walletTransactionsMap,
    activeConsultationCustomerIds,
  };
}

export const devDemoSandbox = createDevDemoSandbox();
export const devDemoRouter = devDemoSandbox.router;
