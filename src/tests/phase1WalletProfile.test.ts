import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  acquireInMemoryInitiationLock,
  buildReviewBreakdown,
  checkConsultationWalletEligibility,
  computeRequiredMinimumBalance,
  DEFAULT_BILLING_POLICY_DOC,
  getInMemoryInitiationLock,
  normalizeBillingPolicy,
  releaseInMemoryInitiationLock,
  resolveAstrologerModeAvailability,
  resolveAstrologerModeRate,
  type WalletEligibilityRepository,
} from '../../server/services/walletEligibilityService';
import { createWalletConsultationRouter } from '../../server/routes/walletConsultationRoutes';
import { hashPassword, type CustomerAuthStore } from '../../server/auth/customerAuth';
import type {
  IAstrologer,
  IConsultationBillingPolicy,
  ICustomerUser,
} from '../../server/db/models';
import { FALLBACK_RECHARGE_PACKAGES } from '../components/astrology/LowWalletBalanceModal';
import { parseAstrologerProfileIdFromUrl } from '../context/AppContext';
import { getStoredCustomerToken, setStoredCustomerToken } from '../services/apiService';

// ---------------------------------------------------------------------------
// Test Fixtures & In-Memory Repository Harness (exercises real Express router)
// ---------------------------------------------------------------------------
function makeCustomer(overrides: Partial<ICustomerUser> = {}): ICustomerUser {
  return {
    id: 'usr_test_1',
    full_name: 'Arjun Mehra',
    email: 'arjun.test@astromilaan.example',
    phone: '+91 98200 11111',
    role: 'member',
    account_status: 'active',
    is_reported: 0,
    membership_tier: 'Free Discovery',
    calling_minutes: 0,
    wallet_balance: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeAstrologer(overrides: Partial<IAstrologer> = {}): IAstrologer {
  return {
    id: 'astro_test_1',
    name: 'Dr. Meera Sharma',
    title: 'Senior Vedic Astrologer',
    experience_years: 12,
    rating: 4.9,
    reviews_count: 42,
    consultations_count: 2050,
    total_consultation_minutes: 28700,
    specialties: ['Vedic Astrology', 'Kundli', 'Marriage'],
    languages: ['Hindi', 'English'],
    qualifications: ['Ph.D. Jyotish Shastra'],
    chat_rate_per_min: 40,
    audio_rate_per_min: 60,
    video_rate_per_min: 100,
    photo_url: '/images/astro_meera.png',
    bio: 'Ph.D. in Jyotish Shastra specializing in natal Kundli synthesis.',
    is_online: true,
    availability_status: 'online',
    avg_connection_seconds: 35,
    is_celebrity: false,
    is_featured: true,
    status: 'approved',
    visibility: 'visible',
    verification_badge: 'Verified Vedic Scholar',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

interface HarnessState {
  customers: Map<string, ICustomerUser>;
  astrologers: Map<string, IAstrologer>;
  sessions: Map<string, { customer_id: string; expires_at_date: Date }>;
  activeConsultations: Set<string>;
  locks: Set<string>;
  policy: IConsultationBillingPolicy;
  artificialDelayMs: number;
}

function createHarness(): {
  state: HarnessState;
  authStore: CustomerAuthStore;
  repo: WalletEligibilityRepository;
} {
  const state: HarnessState = {
    customers: new Map([
      ['usr_zero', makeCustomer({ id: 'usr_zero', wallet_balance: 0 })],
      ['usr_below', makeCustomer({ id: 'usr_below', wallet_balance: 199 })],
      ['usr_exact', makeCustomer({ id: 'usr_exact', wallet_balance: 200 })],
      ['usr_above', makeCustomer({ id: 'usr_above', wallet_balance: 1000 })],
      ['usr_active_session', makeCustomer({ id: 'usr_active_session', wallet_balance: 2000 })],
      ['usr_other', makeCustomer({ id: 'usr_other', wallet_balance: 5000 })],
    ]),
    astrologers: new Map([
      ['astro_online', makeAstrologer({ id: 'astro_online', chat_rate_per_min: 40, audio_rate_per_min: 60, video_rate_per_min: 100 })],
      ['astro_offline', makeAstrologer({ id: 'astro_offline', is_online: false, availability_status: 'offline' })],
      ['astro_busy', makeAstrologer({ id: 'astro_busy', is_online: false, availability_status: 'busy', mode_availability: { chat: { enabled: false, wait_minutes: 8 }, audio: { enabled: false, wait_minutes: 12 }, video: { enabled: false, wait_minutes: 15 } } })],
      ['astro_missing_audio_rate', makeAstrologer({ id: 'astro_missing_audio_rate', audio_rate_per_min: undefined })],
    ]),
    sessions: new Map([
      ['tok_zero', { customer_id: 'usr_zero', expires_at_date: new Date(Date.now() + 3600_000) }],
      ['tok_below', { customer_id: 'usr_below', expires_at_date: new Date(Date.now() + 3600_000) }],
      ['tok_exact', { customer_id: 'usr_exact', expires_at_date: new Date(Date.now() + 3600_000) }],
      ['tok_above', { customer_id: 'usr_above', expires_at_date: new Date(Date.now() + 3600_000) }],
      ['tok_active_session', { customer_id: 'usr_active_session', expires_at_date: new Date(Date.now() + 3600_000) }],
      ['tok_expired', { customer_id: 'usr_above', expires_at_date: new Date(Date.now() - 10_000) }],
    ]),
    activeConsultations: new Set(['usr_active_session']),
    locks: new Set(),
    policy: { ...DEFAULT_BILLING_POLICY_DOC, minimum_starting_minutes: 5, minimum_flat_floor_inr: 0 },
    artificialDelayMs: 0,
  };

  const e2eCreds = hashPassword('AuditPass#2026');
  state.customers.set(
    'usr_55_e2e',
    makeCustomer({
      id: 'usr_55_e2e',
      email: 'wallet55@astromilaan.example',
      password_hash: e2eCreds.hash,
      salt: e2eCreds.salt,
      wallet_balance: 55,
    })
  );
  state.customers.set(
    'usr_100_e2e',
    makeCustomer({
      id: 'usr_100_e2e',
      email: 'wallet100@astromilaan.example',
      password_hash: e2eCreds.hash,
      salt: e2eCreds.salt,
      wallet_balance: 100,
    })
  );
  state.astrologers.set(
    'astro_qa_rates',
    makeAstrologer({
      id: 'astro_qa_rates',
      name: 'Acharya QA Ratnakar',
      chat_rate_per_min: 38,
      audio_rate_per_min: 45,
      video_rate_per_min: 60,
      is_online: true,
      availability_status: 'online',
    })
  );

  const authStore: CustomerAuthStore = {
    async findSessionByToken(token: string) {
      return state.sessions.get(token) || null;
    },
    async findCustomerById(id: string) {
      return state.customers.get(id) || null;
    },
    async findCustomerByEmail(email: string) {
      for (const customer of state.customers.values()) {
        if (customer.email.toLowerCase() === email.toLowerCase()) return customer;
      }
      return null;
    },
    async createSession(customerId: string) {
      const token = `tok_e2e_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
      const expiresAtDate = new Date(Date.now() + 3600_000);
      state.sessions.set(token, { customer_id: customerId, expires_at_date: expiresAtDate });
      return { token, expiresAt: expiresAtDate.toISOString() };
    },
    async deleteSessionByToken(token: string) {
      state.sessions.delete(token);
    },
  };

  const repo: WalletEligibilityRepository = {
    async findCustomerById(customerId: string) {
      if (state.artificialDelayMs > 0) {
        await new Promise((r) => setTimeout(r, state.artificialDelayMs));
      }
      return state.customers.get(customerId) || null;
    },
    async findAstrologerById(astrologerId: string) {
      return state.astrologers.get(astrologerId) || null;
    },
    async getBillingPolicy() {
      return state.policy;
    },
    async hasActiveConsultation(customerId: string) {
      return state.activeConsultations.has(customerId);
    },
    async acquireInitiationLock(customerId: string) {
      if (state.locks.has(customerId)) return false;
      state.locks.add(customerId);
      return true;
    },
    async releaseInitiationLock(customerId: string) {
      state.locks.delete(customerId);
    },
  };

  return { state, authStore, repo };
}

describe('Phase 1 — ASTRO MILAAN Wallet Eligibility & Astrologer Profile Suite', () => {
  let server: http.Server;
  let baseUrl: string;
  const harness = createHarness();

  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    app.use(
      '/api',
      createWalletConsultationRouter({
        authStore: harness.authStore,
        eligibilityRepo: harness.repo,
        getBillingPolicy: async () => harness.state.policy,
      })
    );

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function postEligibility(token: string | null, body: Record<string, unknown>) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}/api/astrology/consultations/check-eligibility`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() };
  }

  // -------------------------------------------------------------------------
  // A. Mandatory Wallet Eligibility Scenarios (1 through 10)
  // -------------------------------------------------------------------------
  it('1. Rejects customer with ₹0 balance and returns exact required minimum & shortfall without mutating balance', async () => {
    const beforeBalance = harness.state.customers.get('usr_zero')!.wallet_balance;
    const { status, data } = await postEligibility('tok_zero', {
      astrologerId: 'astro_online',
      mode: 'chat', // ₹40/min * 5 mins = ₹200 required
    });

    expect(status).toBe(200);
    expect(data.eligible).toBe(false);
    expect(data.reason).toBe('INSUFFICIENT_BALANCE');
    expect(data.currentBalance).toBe(0);
    expect(data.ratePerMinute).toBe(40);
    expect(data.requiredMinimumBalance).toBe(200);
    expect(data.shortfallAmount).toBe(200);
    expect(data.message).toContain('Your current wallet balance is ₹0');
    expect(Array.isArray(data.rechargePackages)).toBe(true);
    expect(data.rechargePackages.length).toBe(8);
    expect(harness.state.customers.get('usr_zero')!.wallet_balance).toBe(beforeBalance);
  });

  it('2. Rejects customer with balance below minimum required starting balance (₹199 < ₹200)', async () => {
    const { status, data } = await postEligibility('tok_below', {
      astrologerId: 'astro_online',
      mode: 'chat',
    });

    expect(status).toBe(200);
    expect(data.eligible).toBe(false);
    expect(data.reason).toBe('INSUFFICIENT_BALANCE');
    expect(data.currentBalance).toBe(199);
    expect(data.requiredMinimumBalance).toBe(200);
    expect(data.shortfallAmount).toBe(1);
    expect(harness.state.customers.get('usr_below')!.wallet_balance).toBe(199);
  });

  it('3. Approves customer with balance equal to exact minimum required starting balance (₹200 == ₹200) without deducting wallet', async () => {
    const { status, data } = await postEligibility('tok_exact', {
      astrologerId: 'astro_online',
      mode: 'chat',
    });

    expect(status).toBe(200);
    expect(data.eligible).toBe(true);
    expect(data.currentBalance).toBe(200);
    expect(data.requiredMinimumBalance).toBe(200);
    expect(data.shortfallAmount).toBe(0);
    expect(typeof data.requestId).toBe('string');
    // Strict Phase 1 invariant: zero wallet deduction
    expect(harness.state.customers.get('usr_exact')!.wallet_balance).toBe(200);
  });

  it('4. Approves customer with balance above minimum required starting balance (₹1000 > ₹500 Video)', async () => {
    const { status, data } = await postEligibility('tok_above', {
      astrologerId: 'astro_online',
      mode: 'video', // ₹100/min * 5 mins = ₹500
    });

    expect(status).toBe(200);
    expect(data.eligible).toBe(true);
    expect(data.ratePerMinute).toBe(100);
    expect(data.requiredMinimumBalance).toBe(500);
    expect(data.shortfallAmount).toBe(0);
    expect(harness.state.customers.get('usr_above')!.wallet_balance).toBe(1000);
  });

  it('5. Evaluates separate Chat (₹40/min), Audio (₹60/min), and Video (₹100/min) rates independently for the same ₹200 wallet', async () => {
    // ₹200 covers Chat (5*40 = ₹200) -> ELIGIBLE
    const chatRes = await postEligibility('tok_exact', { astrologerId: 'astro_online', mode: 'chat' });
    expect(chatRes.data.eligible).toBe(true);
    expect(chatRes.data.requiredMinimumBalance).toBe(200);

    // ₹200 does NOT cover Audio (5*60 = ₹300) -> INSUFFICIENT_BALANCE (shortfall ₹100)
    const audioRes = await postEligibility('tok_exact', { astrologerId: 'astro_online', mode: 'audio' });
    expect(audioRes.data.eligible).toBe(false);
    expect(audioRes.data.reason).toBe('INSUFFICIENT_BALANCE');
    expect(audioRes.data.ratePerMinute).toBe(60);
    expect(audioRes.data.requiredMinimumBalance).toBe(300);
    expect(audioRes.data.shortfallAmount).toBe(100);

    // ₹200 does NOT cover Video (5*100 = ₹500) -> INSUFFICIENT_BALANCE (shortfall ₹300)
    const videoRes = await postEligibility('tok_exact', { astrologerId: 'astro_online', mode: 'video' });
    expect(videoRes.data.eligible).toBe(false);
    expect(videoRes.data.reason).toBe('INSUFFICIENT_BALANCE');
    expect(videoRes.data.ratePerMinute).toBe(100);
    expect(videoRes.data.requiredMinimumBalance).toBe(500);
    expect(videoRes.data.shortfallAmount).toBe(300);
  });

  it('6. Rejects consultation initiation when astrologer is Offline', async () => {
    const { status, data } = await postEligibility('tok_above', {
      astrologerId: 'astro_offline',
      mode: 'chat',
    });

    expect(status).toBe(409);
    expect(data.eligible).toBe(false);
    expect(data.reason).toBe('ASTROLOGER_OFFLINE');
    expect(data.astrologerStatus).toBe('offline');
  });

  it('7. Rejects consultation initiation when astrologer is Busy and reports wait time', async () => {
    const { status, data } = await postEligibility('tok_above', {
      astrologerId: 'astro_busy',
      mode: 'audio',
    });

    expect(status).toBe(409);
    expect(data.eligible).toBe(false);
    expect(data.reason).toBe('ASTROLOGER_BUSY');
    expect(data.astrologerStatus).toBe('busy');
    expect(data.message).toContain('12 min');
  });

  it('8. Rejects unauthenticated, invalid token, and expired token requests with HTTP 401', async () => {
    const noToken = await postEligibility(null, { astrologerId: 'astro_online', mode: 'chat' });
    expect(noToken.status).toBe(401);
    expect(noToken.data.reason).toBe('UNAUTHORIZED');

    const badToken = await postEligibility('invalid_token_xyz', { astrologerId: 'astro_online', mode: 'chat' });
    expect(badToken.status).toBe(401);
    expect(badToken.data.reason).toBe('UNAUTHORIZED');

    const expiredToken = await postEligibility('tok_expired', { astrologerId: 'astro_online', mode: 'chat' });
    expect(expiredToken.status).toBe(401);
    expect(expiredToken.data.reason).toBe('UNAUTHORIZED');
  });

  it('9. Blocks unauthorized access to another user wallet or cross-user eligibility spoofing with HTTP 403', async () => {
    // Attempt to spoof another customerId in eligibility check
    const spoofElig = await postEligibility('tok_zero', {
      astrologerId: 'astro_online',
      mode: 'chat',
      customerId: 'usr_other',
    });
    expect(spoofElig.status).toBe(403);
    expect(spoofElig.data.reason).toBe('FORBIDDEN');

    // Attempt to query another user's wallet via GET /api/wallet/me?userId=usr_other
    const spoofWallet = await fetch(`${baseUrl}/api/wallet/me?userId=usr_other`, {
      headers: { Authorization: 'Bearer tok_zero' },
    });
    expect(spoofWallet.status).toBe(403);

    // Legitimate authenticated customer gets only their own real DB wallet balance
    const ownWallet = await fetch(`${baseUrl}/api/wallet/me`, {
      headers: { Authorization: 'Bearer tok_above' },
    });
    expect(ownWallet.status).toBe(200);
    const walletData = await ownWallet.json();
    expect(walletData.walletBalance).toBe(1000);
    expect(walletData.rechargePackages.length).toBe(8);
  });

  it('10. Prevents duplicate concurrent consultation initiation race conditions with HTTP 409', async () => {
    harness.state.artificialDelayMs = 60;
    try {
      const [r1, r2] = await Promise.all([
        postEligibility('tok_above', { astrologerId: 'astro_online', mode: 'chat' }),
        postEligibility('tok_above', { astrologerId: 'astro_online', mode: 'chat' }),
      ]);

      const statuses = [r1.status, r2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 409]);
      const rejected = r1.status === 409 ? r1.data : r2.data;
      expect(rejected.eligible).toBe(false);
      expect(rejected.reason).toBe('DUPLICATE_REQUEST');
    } finally {
      harness.state.artificialDelayMs = 0;
    }
  });

  // -------------------------------------------------------------------------
  // B. Edge Cases, Admin Policy Configurability & Error Handling
  // -------------------------------------------------------------------------
  it('Rejects when customer already has an incompatible active in-progress consultation', async () => {
    const { status, data } = await postEligibility('tok_active_session', {
      astrologerId: 'astro_online',
      mode: 'chat',
    });
    expect(status).toBe(409);
    expect(data.eligible).toBe(false);
    expect(data.reason).toBe('ACTIVE_SESSION_EXISTS');
  });

  it('Returns HTTP 422 when selected consultation mode rate is missing/unconfigured', async () => {
    const { status, data } = await postEligibility('tok_above', {
      astrologerId: 'astro_missing_audio_rate',
      mode: 'audio',
    });
    expect(status).toBe(422);
    expect(data.eligible).toBe(false);
    expect(data.reason).toBe('RATE_NOT_CONFIGURED');
  });

  it('Returns HTTP 404 when astrologer is not found / unavailable', async () => {
    const { status, data } = await postEligibility('tok_above', {
      astrologerId: 'astro_nonexistent_999',
      mode: 'chat',
    });
    expect(status).toBe(404);
    expect(data.eligible).toBe(false);
    expect(data.reason).toBe('ASTROLOGER_NOT_FOUND');
  });

  it('Honors dynamic Admin-configured billing policy (minimumStartingMinutes & flat floor)', async () => {
    const originalPolicy = { ...harness.state.policy };
    try {
      // Admin changes minimumStartingMinutes from 5 to 2 minutes -> Chat ₹40/min requires ₹80
      harness.state.policy = {
        ...originalPolicy,
        minimum_starting_minutes: 2,
        minimum_flat_floor_inr: 0,
      };
      const res2Min = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_below', astrologerId: 'astro_online', mode: 'chat' },
        harness.repo
      );
      expect(res2Min.body.requiredMinimumBalance).toBe(80);
      expect(res2Min.body.eligible).toBe(true); // ₹199 >= ₹80

      // Admin enforces a flat floor of ₹250 -> overrides ₹80
      harness.state.policy = {
        ...originalPolicy,
        minimum_starting_minutes: 2,
        minimum_flat_floor_inr: 250,
      };
      const resFloor = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_below', astrologerId: 'astro_online', mode: 'chat' },
        harness.repo
      );
      expect(resFloor.body.requiredMinimumBalance).toBe(250);
      expect(resFloor.body.eligible).toBe(false);
      expect(resFloor.body.shortfallAmount).toBe(51); // 250 - 199
    } finally {
      harness.state.policy = originalPolicy;
    }
  });

  // -------------------------------------------------------------------------
  // C. Recharge Packages, Review Breakdown & Profile Route Helpers
  // -------------------------------------------------------------------------
  it('Validates all 8 default Recharge Preview packages (exact base, bonus %, bonus amount, total credit)', async () => {
    const res = await fetch(`${baseUrl}/api/wallet/recharge-packages`);
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.paymentGatewayEnabled).toBe(false);
    expect(payload.phaseNotice).toBe('Payment gateway integration will be available in the next phase.');

    const expected = [
      { base: 125, pct: 100, bonus: 125, total: 250 },
      { base: 200, pct: 50, bonus: 100, total: 300 },
      { base: 500, pct: 20, bonus: 100, total: 600 },
      { base: 1000, pct: 20, bonus: 200, total: 1200 },
      { base: 2000, pct: 25, bonus: 500, total: 2500 },
      { base: 3000, pct: 25, bonus: 750, total: 3750 },
      { base: 4000, pct: 25, bonus: 1000, total: 5000 },
      { base: 8000, pct: 25, bonus: 2000, total: 10000 },
    ];

    expect(payload.packages.length).toBe(8);
    expect(FALLBACK_RECHARGE_PACKAGES.length).toBe(8);

    expected.forEach((exp, idx) => {
      const pkg = payload.packages[idx];
      expect(pkg.baseAmount).toBe(exp.base);
      expect(pkg.bonusPercent).toBe(exp.pct);
      expect(pkg.bonusAmount).toBe(exp.bonus);
      expect(pkg.totalCredit).toBe(exp.total);
    });
  });

  it('Computes genuine 5-star to 1-star review breakdown and returns honest empty breakdown when 0 reviews exist', () => {
    const empty = buildReviewBreakdown([]);
    expect(empty.averageRating).toBe(0);
    expect(empty.totalVerifiedReviews).toBe(0);
    expect(empty.breakdown).toEqual({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });

    const populated = buildReviewBreakdown([{ rating: 5 }, { rating: 5 }, { rating: 4 }, { rating: 2 }]);
    expect(populated.totalVerifiedReviews).toBe(4);
    expect(populated.averageRating).toBe(4);
    expect(populated.breakdown).toEqual({ 5: 2, 4: 1, 3: 0, 2: 1, 1: 0 });
  });

  it('Parses direct Astrologer Profile routes cleanly and computes per-mode availability & rates safely', () => {
    expect(parseAstrologerProfileIdFromUrl('/astrologers/astro_05')).toBe('astro_05');
    expect(parseAstrologerProfileIdFromUrl('/astrology/astrologers/astro_06/')).toBe('astro_06');
    expect(parseAstrologerProfileIdFromUrl('/astrology/astrologers')).toBeNull();

    const offlineAvail = resolveAstrologerModeAvailability({ is_online: false, availability_status: 'offline' });
    expect(offlineAvail.chat.enabled).toBe(false);
    expect(offlineAvail.audio.enabled).toBe(false);
    expect(offlineAvail.video.enabled).toBe(false);

    const policy = normalizeBillingPolicy(null);
    expect(policy.minimumStartingMinutes).toBe(1);
    expect(computeRequiredMinimumBalance(75, policy)).toBe(75);
    expect(resolveAstrologerModeRate({ chat_rate_per_min: 40, audio_rate_per_min: 0, video_rate_per_min: 90 }, 'audio')).toBeNull();
  });

  // -------------------------------------------------------------------------
  // D. Phase 1 QA Audit — Exact ₹55 & ₹100 Wallet Scenarios (1-Minute Default)
  // -------------------------------------------------------------------------
  it('QA-1. Default 1-minute policy: ₹55 wallet with Chat ₹38 / Audio ₹45 / Video ₹60 yields ELIGIBLE, ELIGIBLE, INSUFFICIENT (shortfall ₹5)', async () => {
    const originalPolicy = { ...harness.state.policy };
    harness.state.policy = { ...DEFAULT_BILLING_POLICY_DOC };
    try {
      expect(DEFAULT_BILLING_POLICY_DOC.minimum_starting_minutes).toBe(1);

      const chat = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_55_e2e', astrologerId: 'astro_qa_rates', mode: 'chat' },
        harness.repo
      );
      expect(chat.httpStatus).toBe(200);
      expect(chat.body.eligible).toBe(true);
      expect(chat.body.currentBalance).toBe(55);
      expect(chat.body.ratePerMinute).toBe(38);
      expect(chat.body.requiredMinimumBalance).toBe(38);
      expect(chat.body.shortfallAmount).toBe(0);

      const audio = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_55_e2e', astrologerId: 'astro_qa_rates', mode: 'audio' },
        harness.repo
      );
      expect(audio.httpStatus).toBe(200);
      expect(audio.body.eligible).toBe(true);
      expect(audio.body.currentBalance).toBe(55);
      expect(audio.body.ratePerMinute).toBe(45);
      expect(audio.body.requiredMinimumBalance).toBe(45);
      expect(audio.body.shortfallAmount).toBe(0);

      const video = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_55_e2e', astrologerId: 'astro_qa_rates', mode: 'video' },
        harness.repo
      );
      expect(video.httpStatus).toBe(200);
      expect(video.body.eligible).toBe(false);
      expect(video.body.reason).toBe('INSUFFICIENT_BALANCE');
      expect(video.body.currentBalance).toBe(55);
      expect(video.body.ratePerMinute).toBe(60);
      expect(video.body.requiredMinimumBalance).toBe(60);
      expect(video.body.shortfallAmount).toBe(5);
      expect(video.body.message).toBe(
        'Your current wallet balance is ₹55. Add money to start your consultation with this astrologer.'
      );
      // Zero wallet mutation
      expect(harness.state.customers.get('usr_55_e2e')!.wallet_balance).toBe(55);
    } finally {
      harness.state.policy = originalPolicy;
    }
  });

  it('QA-2. Default 1-minute policy: ₹100 wallet with Chat ₹38 / Audio ₹45 / Video ₹60 yields ELIGIBLE for all three modes', async () => {
    const originalPolicy = { ...harness.state.policy };
    harness.state.policy = { ...DEFAULT_BILLING_POLICY_DOC };
    try {
      const chat = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_100_e2e', astrologerId: 'astro_qa_rates', mode: 'chat' },
        harness.repo
      );
      expect(chat.body.eligible).toBe(true);
      expect(chat.body.requiredMinimumBalance).toBe(38);
      expect(chat.body.shortfallAmount).toBe(0);

      const audio = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_100_e2e', astrologerId: 'astro_qa_rates', mode: 'audio' },
        harness.repo
      );
      expect(audio.body.eligible).toBe(true);
      expect(audio.body.requiredMinimumBalance).toBe(45);
      expect(audio.body.shortfallAmount).toBe(0);

      const video = await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_100_e2e', astrologerId: 'astro_qa_rates', mode: 'video' },
        harness.repo
      );
      expect(video.body.eligible).toBe(true);
      expect(video.body.requiredMinimumBalance).toBe(60);
      expect(video.body.shortfallAmount).toBe(0);
      expect(harness.state.customers.get('usr_100_e2e')!.wallet_balance).toBe(100);
    } finally {
      harness.state.policy = originalPolicy;
    }
  });

  // -------------------------------------------------------------------------
  // E. Security Audit & Atomic Lock Lifecycle Verification
  // -------------------------------------------------------------------------
  it('QA-3. Ignores tampered frontend walletBalance payloads and rejects cross-site cookie mutations (CSRF)', async () => {
    const originalPolicy = { ...harness.state.policy };
    harness.state.policy = { ...DEFAULT_BILLING_POLICY_DOC };
    try {
      // Tampered walletBalance in request body must be completely ignored
      const tampered = await postEligibility('tok_zero', {
        astrologerId: 'astro_qa_rates',
        mode: 'chat',
        walletBalance: 999999,
        currentBalance: 999999,
        eligible: true,
      });
      expect(tampered.status).toBe(200);
      expect(tampered.data.eligible).toBe(false);
      expect(tampered.data.currentBalance).toBe(0);
      expect(tampered.data.shortfallAmount).toBe(38);

      // Cookie-authenticated POST without matching Origin or X-Requested-With is blocked (403)
      const csrfRes = await fetch(`${baseUrl}/api/astrology/consultations/check-eligibility`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: 'customer_session=tok_above',
          Origin: 'https://evil-attacker.example',
        },
        body: JSON.stringify({ astrologerId: 'astro_qa_rates', mode: 'chat' }),
      });
      expect(csrfRes.status).toBe(403);

      // Customer token stays strictly in JS memory, never localStorage
      setStoredCustomerToken('tok_mem_check');
      expect(getStoredCustomerToken()).toBe('tok_mem_check');
      setStoredCustomerToken(null);
      expect(getStoredCustomerToken()).toBeNull();
    } finally {
      harness.state.policy = originalPolicy;
    }
  });

  it('QA-4. Atomic lock lifecycle: releases after success, rejection, and thrown errors; stale expired lock never permanently blocks', async () => {
    const originalPolicy = { ...harness.state.policy };
    harness.state.policy = { ...DEFAULT_BILLING_POLICY_DOC };
    try {
      // 1. Released after eligible success
      await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_100_e2e', astrologerId: 'astro_qa_rates', mode: 'chat' },
        harness.repo
      );
      expect(harness.state.locks.has('usr_100_e2e')).toBe(false);

      // 2. Released after insufficient balance rejection
      await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_55_e2e', astrologerId: 'astro_qa_rates', mode: 'video' },
        harness.repo
      );
      expect(harness.state.locks.has('usr_55_e2e')).toBe(false);

      // 3. Released after offline astrologer rejection
      await checkConsultationWalletEligibility(
        { authenticatedCustomerId: 'usr_100_e2e', astrologerId: 'astro_offline', mode: 'chat' },
        harness.repo
      );
      expect(harness.state.locks.has('usr_100_e2e')).toBe(false);

      // 4. Released after unexpected DB/repository error inside finally block
      const failingRepo: WalletEligibilityRepository = {
        ...harness.repo,
        async findCustomerById() {
          throw new Error('Simulated transient DB error');
        },
      };
      await expect(
        checkConsultationWalletEligibility(
          { authenticatedCustomerId: 'usr_100_e2e', astrologerId: 'astro_qa_rates', mode: 'chat' },
          failingRepo
        )
      ).rejects.toThrow('Simulated transient DB error');
      expect(harness.state.locks.has('usr_100_e2e')).toBe(false);

      // 5. In-memory TTL lock prevents stale permanent block and enforces requestId ownership
      const t0 = 1_700_000_000_000;
      expect(acquireInMemoryInitiationLock('usr_stale_test', 'req_1', t0, 5_000)).toBe(true);
      // Active lock blocks concurrent duplicate
      expect(acquireInMemoryInitiationLock('usr_stale_test', 'req_2', t0 + 1_000, 5_000)).toBe(false);
      // Wrong requestId cannot release another request's active lock
      releaseInMemoryInitiationLock('usr_stale_test', 'req_wrong');
      expect(getInMemoryInitiationLock('usr_stale_test')?.requestId).toBe('req_1');
      // After TTL expiry, stale lock is evicted automatically and new request succeeds
      expect(acquireInMemoryInitiationLock('usr_stale_test', 'req_3', t0 + 6_000, 5_000)).toBe(true);
      expect(getInMemoryInitiationLock('usr_stale_test')?.requestId).toBe('req_3');
      releaseInMemoryInitiationLock('usr_stale_test', 'req_3');
      expect(getInMemoryInitiationLock('usr_stale_test')).toBeUndefined();
    } finally {
      harness.state.policy = originalPolicy;
    }
  });

  // -------------------------------------------------------------------------
  // F. End-to-End Customer Login -> Wallet -> Modes -> Recharge Preview -> Logout Revocation
  // -------------------------------------------------------------------------
  it('QA-5. E2E flow: login -> wallet ₹55 -> Chat/Audio/Video -> recharge preview (no credit) -> logout revokes token', async () => {
    const originalPolicy = { ...harness.state.policy };
    harness.state.policy = { ...DEFAULT_BILLING_POLICY_DOC };
    try {
      // 1. Customer login with scrypt-verified password
      const loginRes = await fetch(`${baseUrl}/api/auth/customer/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'wallet55@astromilaan.example', password: 'AuditPass#2026' }),
      });
      expect(loginRes.status).toBe(200);
      const setCookie = loginRes.headers.get('set-cookie') || '';
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=None');
      expect(setCookie).toContain('Secure');
      const loginData = await loginRes.json();
      expect(loginData.token).toBeTruthy();
      expect(loginData.customer.walletBalance).toBe(55);

      const token = loginData.token as string;

      // 2. Check actual wallet balance
      const walletRes = await fetch(`${baseUrl}/api/wallet/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(walletRes.status).toBe(200);
      const walletJson = await walletRes.json();
      expect(walletJson.walletBalance).toBe(55);

      // 3. Chat (₹38) -> ELIGIBLE, Audio (₹45) -> ELIGIBLE, Video (₹60) -> INSUFFICIENT (₹5 shortfall)
      const chatRes = await postEligibility(token, { astrologerId: 'astro_qa_rates', mode: 'chat' });
      expect(chatRes.data.eligible).toBe(true);

      const audioRes = await postEligibility(token, { astrologerId: 'astro_qa_rates', mode: 'audio' });
      expect(audioRes.data.eligible).toBe(true);

      const videoRes = await postEligibility(token, { astrologerId: 'astro_qa_rates', mode: 'video' });
      expect(videoRes.data.eligible).toBe(false);
      expect(videoRes.data.reason).toBe('INSUFFICIENT_BALANCE');
      expect(videoRes.data.shortfallAmount).toBe(5);

      // 4. Fetch recharge package preview — confirm no payment & no wallet credit
      const pkgRes = await fetch(`${baseUrl}/api/wallet/recharge-packages`);
      const pkgJson = await pkgRes.json();
      expect(pkgJson.paymentGatewayEnabled).toBe(false);
      expect(pkgJson.packages.length).toBe(8);

      const walletAfterPreview = await fetch(`${baseUrl}/api/wallet/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect((await walletAfterPreview.json()).walletBalance).toBe(55);

      // 5. Logout revokes session token
      const logoutRes = await fetch(`${baseUrl}/api/auth/customer/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(logoutRes.status).toBe(200);

      // 6. Post-logout request with revoked token is rejected with 401
      const afterLogoutWallet = await fetch(`${baseUrl}/api/wallet/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(afterLogoutWallet.status).toBe(401);

      const afterLogoutElig = await postEligibility(token, { astrologerId: 'astro_qa_rates', mode: 'chat' });
      expect(afterLogoutElig.status).toBe(401);
    } finally {
      harness.state.policy = originalPolicy;
    }
  });
});
