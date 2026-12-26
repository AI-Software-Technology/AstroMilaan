import crypto from 'node:crypto';
import {
  AstrologerModel,
  AstrologerReviewModel,
  AstrologyCustomerModel,
  ConsultationBillingPolicyModel,
  ConsultationInitiationLockModel,
  ConsultationModel,
  CustomerUserModel,
  type IAstrologer,
  type IAstrologerReview,
  type IConsultationBillingPolicy,
  type ICustomerUser,
  type IRechargePackageConfig,
} from '../db/models';
import type {
  AstrologerFullProfileResponse,
  AstrologerModeAvailability,
  AstrologerRatingBreakdown,
  ConsultationBillingPolicy,
  ConsultationMode,
  RechargePackagePreview,
  WalletEligibilityResult,
} from '../../src/types';

export const DEFAULT_BILLING_POLICY_ID = 'default_astrology_billing_policy';

export const DEFAULT_RECHARGE_PACKAGE_CONFIGS: IRechargePackageConfig[] = [
  { id: 'pkg_125', base_amount: 125, bonus_percent: 100, validity_days: null, label: 'Starter Bonus', is_popular: false, is_active: true, sort_order: 1 },
  { id: 'pkg_200', base_amount: 200, bonus_percent: 50, validity_days: null, label: 'Quick Top-Up', is_popular: false, is_active: true, sort_order: 2 },
  { id: 'pkg_500', base_amount: 500, bonus_percent: 20, validity_days: null, label: 'Most Popular', is_popular: true, is_active: true, sort_order: 3 },
  { id: 'pkg_1000', base_amount: 1000, bonus_percent: 20, validity_days: null, label: 'Value Pack', is_popular: false, is_active: true, sort_order: 4 },
  { id: 'pkg_2000', base_amount: 2000, bonus_percent: 25, validity_days: null, label: 'Super Saver', is_popular: true, is_active: true, sort_order: 5 },
  { id: 'pkg_3000', base_amount: 3000, bonus_percent: 25, validity_days: null, label: 'Guidance Plus', is_popular: false, is_active: true, sort_order: 6 },
  { id: 'pkg_4000', base_amount: 4000, bonus_percent: 25, validity_days: null, label: 'Family Pack', is_popular: false, is_active: true, sort_order: 7 },
  { id: 'pkg_8000', base_amount: 8000, bonus_percent: 25, validity_days: null, label: 'Royal Credit', is_popular: false, is_active: true, sort_order: 8 },
];

export const DEFAULT_BILLING_POLICY_DOC: IConsultationBillingPolicy = {
  id: DEFAULT_BILLING_POLICY_ID,
  minimum_starting_minutes: 1,
  minimum_flat_floor_inr: 0,
  allow_free_trial_without_wallet: true,
  recharge_packages: DEFAULT_RECHARGE_PACKAGE_CONFIGS,
  updated_at: new Date().toISOString(),
  updated_by: 'system',
};

export function toRechargePackagePreview(pkg: IRechargePackageConfig): RechargePackagePreview {
  const baseAmount = Math.max(1, Math.round(Number(pkg.base_amount) || 0));
  const bonusPercent = Math.max(0, Number(pkg.bonus_percent) || 0);
  const bonusAmount = Math.round((baseAmount * bonusPercent) / 100);
  return {
    id: pkg.id,
    baseAmount,
    bonusPercent,
    bonusAmount,
    totalCredit: baseAmount + bonusAmount,
    validityDays: pkg.validity_days ?? null,
    label: pkg.label ?? null,
    isPopular: Boolean(pkg.is_popular),
    isActive: pkg.is_active !== false,
    sortOrder: Number(pkg.sort_order) || 0,
  };
}

export function normalizeBillingPolicy(doc?: IConsultationBillingPolicy | null): ConsultationBillingPolicy {
  const source = doc || DEFAULT_BILLING_POLICY_DOC;
  const rawPackages =
    Array.isArray(source.recharge_packages) && source.recharge_packages.length > 0
      ? source.recharge_packages
      : DEFAULT_RECHARGE_PACKAGE_CONFIGS;

  return {
    id: source.id || DEFAULT_BILLING_POLICY_ID,
    minimumStartingMinutes: Math.max(1, Math.min(60, Math.round(Number(source.minimum_starting_minutes) || 1))),
    minimumFlatFloorInr: Math.max(0, Math.round(Number(source.minimum_flat_floor_inr) || 0)),
    allowFreeTrialWithoutWallet: source.allow_free_trial_without_wallet !== false,
    rechargePackages: rawPackages
      .map(toRechargePackagePreview)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.baseAmount - b.baseAmount),
    updatedAt: source.updated_at || new Date().toISOString(),
  };
}

export function computeRequiredMinimumBalance(
  ratePerMinute: number,
  policy: Pick<ConsultationBillingPolicy, 'minimumStartingMinutes' | 'minimumFlatFloorInr'>
): number {
  const safeRate = Math.max(0, Number(ratePerMinute) || 0);
  const minutesMultiplier = Math.max(1, Math.round(Number(policy.minimumStartingMinutes) || 1));
  const flatFloor = Math.max(0, Number(policy.minimumFlatFloorInr) || 0);
  return Math.max(Math.ceil(safeRate * minutesMultiplier), Math.ceil(flatFloor));
}

export function resolveAstrologerAvailabilityStatus(astrologer: Pick<IAstrologer, 'availability_status' | 'is_online'>): 'online' | 'busy' | 'offline' {
  if (astrologer.availability_status === 'online' || astrologer.availability_status === 'busy' || astrologer.availability_status === 'offline') {
    return astrologer.availability_status;
  }
  return astrologer.is_online ? 'online' : 'offline';
}

export function resolveAstrologerModeAvailability(
  astrologer: Pick<IAstrologer, 'availability_status' | 'is_online' | 'mode_availability'>
): AstrologerModeAvailability {
  const status = resolveAstrologerAvailabilityStatus(astrologer);
  const isAvailableNow = status === 'online';
  const defaultWait = status === 'online' ? 0 : status === 'busy' ? 12 : 0;

  if (astrologer.mode_availability) {
    return {
      chat: {
        enabled: isAvailableNow && Boolean(astrologer.mode_availability.chat?.enabled ?? true),
        waitMinutes: Number(astrologer.mode_availability.chat?.wait_minutes ?? defaultWait),
      },
      audio: {
        enabled: isAvailableNow && Boolean(astrologer.mode_availability.audio?.enabled ?? true),
        waitMinutes: Number(astrologer.mode_availability.audio?.wait_minutes ?? defaultWait),
      },
      video: {
        enabled: isAvailableNow && Boolean(astrologer.mode_availability.video?.enabled ?? true),
        waitMinutes: Number(astrologer.mode_availability.video?.wait_minutes ?? defaultWait),
      },
    };
  }

  return {
    chat: { enabled: isAvailableNow, waitMinutes: defaultWait },
    audio: { enabled: isAvailableNow, waitMinutes: defaultWait },
    video: { enabled: isAvailableNow, waitMinutes: defaultWait },
  };
}

export function resolveAstrologerModeRate(
  astrologer: Pick<IAstrologer, 'chat_rate_per_min' | 'audio_rate_per_min' | 'video_rate_per_min'>,
  mode: ConsultationMode
): number | null {
  let rawRate: number | undefined | null;
  if (mode === 'chat') {
    rawRate = astrologer.chat_rate_per_min;
  } else if (mode === 'audio') {
    rawRate = astrologer.audio_rate_per_min;
  } else if (mode === 'video') {
    rawRate = astrologer.video_rate_per_min;
  }

  if (rawRate === undefined || rawRate === null || !Number.isFinite(Number(rawRate)) || Number(rawRate) <= 0) {
    return null;
  }
  return Number(rawRate);
}

export interface WalletEligibilityRepository {
  findCustomerById: (customerId: string) => Promise<ICustomerUser | null>;
  findAstrologerById: (astrologerId: string) => Promise<IAstrologer | null>;
  getBillingPolicy: () => Promise<IConsultationBillingPolicy | null>;
  hasActiveConsultation: (customerId: string) => Promise<boolean>;
  acquireInitiationLock: (customerId: string, astrologerId: string, mode: ConsultationMode, requestId: string) => Promise<boolean>;
  releaseInitiationLock: (customerId: string, requestId: string) => Promise<void>;
}

// Process-level atomic guard with TTL expiry & requestId ownership complementing DB unique lock
export const INITIATION_LOCK_TTL_MS = 10_000;
const inFlightCustomerRequests = new Map<string, { requestId: string; expiresAt: number }>();

export function acquireInMemoryInitiationLock(
  customerId: string,
  requestId: string,
  nowMs: number = Date.now(),
  ttlMs: number = INITIATION_LOCK_TTL_MS
): boolean {
  const existing = inFlightCustomerRequests.get(customerId);
  if (existing) {
    if (existing.expiresAt > nowMs) {
      return false;
    }
    // Stale lock expired — evict so it can never permanently block a customer
    inFlightCustomerRequests.delete(customerId);
  }
  inFlightCustomerRequests.set(customerId, { requestId, expiresAt: nowMs + ttlMs });
  return true;
}

export function releaseInMemoryInitiationLock(customerId: string, requestId: string): void {
  const existing = inFlightCustomerRequests.get(customerId);
  if (existing && existing.requestId === requestId) {
    inFlightCustomerRequests.delete(customerId);
  }
}

export function getInMemoryInitiationLock(customerId: string): { requestId: string; expiresAt: number } | undefined {
  return inFlightCustomerRequests.get(customerId);
}

export const mongoWalletEligibilityRepository: WalletEligibilityRepository = {
  async findCustomerById(customerId: string) {
    if (customerId.startsWith('astro_cust_')) {
      const astroDoc = await AstrologyCustomerModel.findOne({ customer_id: customerId }).select('-_id').lean();
      if (!astroDoc) return null;
      return {
        id: astroDoc.customer_id,
        full_name: astroDoc.full_name,
        email: astroDoc.email,
        phone: astroDoc.mobile_number,
        mobile: astroDoc.mobile_number,
        role: 'CUSTOMER',
        account_status: astroDoc.account_status === 'active' ? 'active' : 'suspended',
        is_reported: 0,
        membership_tier: 'Standard',
        calling_minutes: 0,
        wallet_balance: Math.max(0, Number(astroDoc.wallet_balance) || 0),
        created_at: astroDoc.created_at,
        updated_at: astroDoc.updated_at,
      };
    }
    return CustomerUserModel.findOne({ id: customerId }).select('-_id').lean();
  },
  async findAstrologerById(astrologerId: string) {
    return AstrologerModel.findOne({ id: astrologerId, status: 'approved', visibility: 'visible' })
      .select('-_id')
      .lean();
  },
  async getBillingPolicy() {
    return ConsultationBillingPolicyModel.findOne({ id: DEFAULT_BILLING_POLICY_ID }).select('-_id').lean();
  },
  async hasActiveConsultation(customerId: string) {
    const active = await ConsultationModel.findOne({
      customer_id: customerId,
      status: 'in_progress',
    })
      .select('id')
      .lean();
    return Boolean(active);
  },
  async acquireInitiationLock(customerId: string, astrologerId: string, mode: ConsultationMode, requestId: string) {
    const nowMs = Date.now();
    if (!acquireInMemoryInitiationLock(customerId, requestId, nowMs, INITIATION_LOCK_TTL_MS)) {
      return false;
    }
    try {
      const now = new Date(nowMs);
      // Clear stale expired DB lock before creating a new short-lived initiation lock
      await ConsultationInitiationLockModel.deleteMany({
        customer_id: customerId,
        expires_at_date: { $lte: now },
      });
      await ConsultationInitiationLockModel.create({
        customer_id: customerId,
        astrologer_id: astrologerId,
        mode,
        request_id: requestId,
        created_at: now.toISOString(),
        expires_at_date: new Date(nowMs + INITIATION_LOCK_TTL_MS),
      });
      return true;
    } catch (err: any) {
      releaseInMemoryInitiationLock(customerId, requestId);
      if (err && (err.code === 11000 || String(err.message || '').includes('duplicate'))) {
        return false;
      }
      throw err;
    }
  },
  async releaseInitiationLock(customerId: string, requestId: string) {
    releaseInMemoryInitiationLock(customerId, requestId);
    await ConsultationInitiationLockModel.deleteOne({ customer_id: customerId, request_id: requestId }).catch(
      () => undefined
    );
  },
};

export interface CheckEligibilityInput {
  authenticatedCustomerId: string;
  requestedCustomerId?: string;
  astrologerId: string;
  mode: string;
}

export interface CheckEligibilityOutcome {
  httpStatus: number;
  body: WalletEligibilityResult;
}

/**
 * Authoritative server-side wallet & consultation eligibility check (Phase 1).
 * Strict Phase 1 guarantees:
 *  - Never trusts frontend wallet balance or customer identity
 *  - Never deducts consultation charges or credits wallet/bonus balances
 *  - Prevents duplicate concurrent initiation requests via atomic lock
 */
export async function checkConsultationWalletEligibility(
  input: CheckEligibilityInput,
  repo: WalletEligibilityRepository = mongoWalletEligibilityRepository
): Promise<CheckEligibilityOutcome> {
  // 1. Prevent cross-user wallet tampering
  if (input.requestedCustomerId && input.requestedCustomerId !== input.authenticatedCustomerId) {
    return {
      httpStatus: 403,
      body: {
        eligible: false,
        reason: 'FORBIDDEN',
        message: 'You are not authorized to check wallet eligibility for another account.',
        astrologerId: input.astrologerId || '',
        astrologerName: '',
        astrologerStatus: 'offline',
        mode: 'chat',
        ratePerMinute: null,
        currentBalance: 0,
        requiredMinimumBalance: 0,
        shortfallAmount: 0,
        minimumStartingMinutes: 0,
        minimumFlatFloorInr: 0,
      },
    };
  }

  // 2. Validate consultation mode
  if (!['chat', 'audio', 'video'].includes(input.mode)) {
    return {
      httpStatus: 400,
      body: {
        eligible: false,
        reason: 'INVALID_MODE',
        message: 'Invalid consultation mode. Choose chat, audio, or video.',
        astrologerId: input.astrologerId || '',
        astrologerName: '',
        astrologerStatus: 'offline',
        mode: 'chat',
        ratePerMinute: null,
        currentBalance: 0,
        requiredMinimumBalance: 0,
        shortfallAmount: 0,
        minimumStartingMinutes: 0,
        minimumFlatFloorInr: 0,
      },
    };
  }
  const mode = input.mode as ConsultationMode;

  const requestId = `elig_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  // 3. Acquire atomic initiation lock to prevent duplicate requests / race conditions
  const lockAcquired = await repo.acquireInitiationLock(
    input.authenticatedCustomerId,
    input.astrologerId,
    mode,
    requestId
  );

  if (!lockAcquired) {
    return {
      httpStatus: 409,
      body: {
        eligible: false,
        reason: 'DUPLICATE_REQUEST',
        message: 'A consultation initiation request is already in progress for your account. Please wait a moment.',
        astrologerId: input.astrologerId,
        astrologerName: '',
        astrologerStatus: 'online',
        mode,
        ratePerMinute: null,
        currentBalance: 0,
        requiredMinimumBalance: 0,
        shortfallAmount: 0,
        minimumStartingMinutes: 0,
        minimumFlatFloorInr: 0,
      },
    };
  }

  try {
    // 4. Load authoritative customer, astrologer, and Admin billing policy from DB
    const [customer, astrologer, policyDoc, hasActiveSession] = await Promise.all([
      repo.findCustomerById(input.authenticatedCustomerId),
      repo.findAstrologerById(input.astrologerId),
      repo.getBillingPolicy(),
      repo.hasActiveConsultation(input.authenticatedCustomerId),
    ]);

    const policy = normalizeBillingPolicy(policyDoc);

    if (!customer || customer.account_status !== 'active') {
      return {
        httpStatus: 401,
        body: {
          eligible: false,
          reason: 'UNAUTHORIZED',
          message: 'Active customer account is required to verify wallet eligibility.',
          astrologerId: input.astrologerId,
          astrologerName: '',
          astrologerStatus: 'offline',
          mode,
          ratePerMinute: null,
          currentBalance: 0,
          requiredMinimumBalance: 0,
          shortfallAmount: 0,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
        },
      };
    }

    const currentBalance = Math.max(0, Number(customer.wallet_balance) || 0);

    if (!astrologer) {
      return {
        httpStatus: 404,
        body: {
          eligible: false,
          reason: 'ASTROLOGER_NOT_FOUND',
          message: 'The selected astrologer is currently unavailable.',
          astrologerId: input.astrologerId,
          astrologerName: '',
          astrologerStatus: 'offline',
          mode,
          ratePerMinute: null,
          currentBalance,
          requiredMinimumBalance: 0,
          shortfallAmount: 0,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
        },
      };
    }

    const astrologerStatus = resolveAstrologerAvailabilityStatus(astrologer);
    const modeAvailability = resolveAstrologerModeAvailability(astrologer);
    const ratePerMinute = resolveAstrologerModeRate(astrologer, mode);

    // 5. Check astrologer availability BEFORE opening any paid session
    if (astrologerStatus === 'offline') {
      return {
        httpStatus: 409,
        body: {
          eligible: false,
          reason: 'ASTROLOGER_OFFLINE',
          message: `${astrologer.name} is currently offline. Please schedule a slot or choose an online astrologer.`,
          astrologerId: astrologer.id,
          astrologerName: astrologer.name,
          astrologerStatus,
          mode,
          ratePerMinute,
          currentBalance,
          requiredMinimumBalance: ratePerMinute ? computeRequiredMinimumBalance(ratePerMinute, policy) : 0,
          shortfallAmount: 0,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
        },
      };
    }

    if (astrologerStatus === 'busy') {
      const waitMins = modeAvailability[mode].waitMinutes;
      return {
        httpStatus: 409,
        body: {
          eligible: false,
          reason: 'ASTROLOGER_BUSY',
          message:
            waitMins > 0
              ? `${astrologer.name} is currently busy in another consultation (approx. ${waitMins} min wait).`
              : `${astrologer.name} is currently busy in another consultation.`,
          astrologerId: astrologer.id,
          astrologerName: astrologer.name,
          astrologerStatus,
          mode,
          ratePerMinute,
          currentBalance,
          requiredMinimumBalance: ratePerMinute ? computeRequiredMinimumBalance(ratePerMinute, policy) : 0,
          shortfallAmount: 0,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
        },
      };
    }

    if (!modeAvailability[mode].enabled) {
      return {
        httpStatus: 409,
        body: {
          eligible: false,
          reason: 'MODE_UNAVAILABLE',
          message: `${astrologer.name} is not currently accepting ${mode} consultations.`,
          astrologerId: astrologer.id,
          astrologerName: astrologer.name,
          astrologerStatus,
          mode,
          ratePerMinute,
          currentBalance,
          requiredMinimumBalance: ratePerMinute ? computeRequiredMinimumBalance(ratePerMinute, policy) : 0,
          shortfallAmount: 0,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
        },
      };
    }

    // 6. Validate rate exists for selected mode
    if (ratePerMinute === null) {
      return {
        httpStatus: 422,
        body: {
          eligible: false,
          reason: 'RATE_NOT_CONFIGURED',
          message: `${mode.charAt(0).toUpperCase() + mode.slice(1)} consultation pricing is not configured for ${astrologer.name}.`,
          astrologerId: astrologer.id,
          astrologerName: astrologer.name,
          astrologerStatus,
          mode,
          ratePerMinute: null,
          currentBalance,
          requiredMinimumBalance: 0,
          shortfallAmount: 0,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
        },
      };
    }

    // 7. Verify customer is not already in an incompatible active consultation
    const requiredMinimumBalance = computeRequiredMinimumBalance(ratePerMinute, policy);
    if (hasActiveSession) {
      return {
        httpStatus: 409,
        body: {
          eligible: false,
          reason: 'ACTIVE_SESSION_EXISTS',
          message: 'You already have an active consultation in progress. Please conclude it before starting another.',
          astrologerId: astrologer.id,
          astrologerName: astrologer.name,
          astrologerStatus,
          mode,
          ratePerMinute,
          currentBalance,
          requiredMinimumBalance,
          shortfallAmount: 0,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
        },
      };
    }

    // 8. Authoritative balance comparison against Admin-configured minimum starting balance
    const activePackages = policy.rechargePackages.filter((pkg) => pkg.isActive);
    if (currentBalance < requiredMinimumBalance) {
      const shortfallAmount = Math.max(0, Math.ceil(requiredMinimumBalance - currentBalance));
      return {
        httpStatus: 200,
        body: {
          eligible: false,
          reason: 'INSUFFICIENT_BALANCE',
          message: `Your current wallet balance is ₹${currentBalance}. Add money to start your consultation with this astrologer.`,
          requestId,
          astrologerId: astrologer.id,
          astrologerName: astrologer.name,
          astrologerStatus,
          mode,
          ratePerMinute,
          currentBalance,
          requiredMinimumBalance,
          shortfallAmount,
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
          rechargePackages: activePackages,
        },
      };
    }

    // 9. Eligible — zero wallet deduction in Phase 1
    return {
      httpStatus: 200,
      body: {
        eligible: true,
        message: `Wallet balance verified. You are eligible to start a ${mode} consultation with ${astrologer.name}.`,
        requestId,
        astrologerId: astrologer.id,
        astrologerName: astrologer.name,
        astrologerStatus,
        mode,
        ratePerMinute,
        currentBalance,
        requiredMinimumBalance,
        shortfallAmount: 0,
        minimumStartingMinutes: policy.minimumStartingMinutes,
        minimumFlatFloorInr: policy.minimumFlatFloorInr,
      },
    };
  } finally {
    await repo.releaseInitiationLock(input.authenticatedCustomerId, requestId);
  }
}

export function buildReviewBreakdown(reviews: Pick<IAstrologerReview, 'rating'>[]): {
  averageRating: number;
  totalVerifiedReviews: number;
  breakdown: AstrologerRatingBreakdown;
} {
  const breakdown: AstrologerRatingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (!reviews.length) {
    return { averageRating: 0, totalVerifiedReviews: 0, breakdown };
  }
  let sum = 0;
  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))) as 1 | 2 | 3 | 4 | 5;
    breakdown[star] += 1;
    sum += star;
  }
  return {
    averageRating: Number((sum / reviews.length).toFixed(2)),
    totalVerifiedReviews: reviews.length,
    breakdown,
  };
}

export async function getAstrologerFullProfile(
  astrologerId: string,
  options: { sort?: 'helpful' | 'latest' | 'highest'; page?: number; limit?: number } = {}
): Promise<AstrologerFullProfileResponse | null> {
  const sort = options.sort && ['helpful', 'latest', 'highest'].includes(options.sort) ? options.sort : 'helpful';
  const page = Math.max(1, Math.round(Number(options.page) || 1));
  const limit = Math.min(20, Math.max(1, Math.round(Number(options.limit) || 5)));

  const [astrologer, allReviewRatings, policyDoc] = await Promise.all([
    AstrologerModel.findOne({ id: astrologerId, status: 'approved', visibility: 'visible' })
      .select('-_id')
      .lean(),
    AstrologerReviewModel.find({ astrologer_id: astrologerId }).select('rating -_id').lean(),
    ConsultationBillingPolicyModel.findOne({ id: DEFAULT_BILLING_POLICY_ID }).select('-_id').lean(),
  ]);

  if (!astrologer) return null;

  const sortOrder: Record<string, 1 | -1> =
    sort === 'latest'
      ? { created_at: -1 }
      : sort === 'highest'
        ? { rating: -1, created_at: -1 }
        : { helpful_count: -1, created_at: -1 };

  const paginatedRawReviews = await AstrologerReviewModel.find({ astrologer_id: astrologerId })
    .sort(sortOrder)
    .skip((page - 1) * limit)
    .limit(limit)
    .select('-_id')
    .lean();

  const reviewsSummary = buildReviewBreakdown(allReviewRatings);
  const policy = normalizeBillingPolicy(policyDoc);
  const availabilityStatus = resolveAstrologerAvailabilityStatus(astrologer);
  const modeAvailability = resolveAstrologerModeAvailability(astrologer);

  const audioRate =
    astrologer.audio_rate_per_min !== undefined && astrologer.audio_rate_per_min !== null
      ? Number(astrologer.audio_rate_per_min)
      : undefined;

  return {
    astrologer: {
      id: astrologer.id,
      name: astrologer.name,
      title: astrologer.title,
      photoUrl: astrologer.photo_url,
      expertise: Array.isArray(astrologer.specialties) ? astrologer.specialties : [],
      languages: Array.isArray(astrologer.languages) ? astrologer.languages : [],
      experienceYears: Number(astrologer.experience_years) || 0,
      rating: reviewsSummary.totalVerifiedReviews > 0 ? reviewsSummary.averageRating : Number(astrologer.rating) || 0,
      reviewsCount:
        reviewsSummary.totalVerifiedReviews > 0
          ? reviewsSummary.totalVerifiedReviews
          : Number(astrologer.reviews_count) || 0,
      consultationsCount: Number(astrologer.consultations_count) || 0,
      totalConsultationMinutes: Number(astrologer.total_consultation_minutes) || 0,
      isOnline: availabilityStatus === 'online',
      availabilityStatus,
      modeAvailability,
      avgConnectionSeconds: Number(astrologer.avg_connection_seconds) || 45,
      isCelebrity: Boolean(astrologer.is_celebrity),
      verificationBadge: astrologer.verification_badge || 'Verified Astrologer',
      qualifications: Array.isArray(astrologer.qualifications) ? astrologer.qualifications : [],
      chatRatePerMinute: Number(astrologer.chat_rate_per_min),
      audioRatePerMinute: audioRate,
      videoRatePerMinute: Number(astrologer.video_rate_per_min),
      bio: astrologer.bio,
      availableSlots: Array.isArray(astrologer.available_slots) ? astrologer.available_slots : [],
      packages: Array.isArray(astrologer.packages) ? (astrologer.packages as any) : [],
      specialtyTag: astrologer.verification_badge || astrologer.specialties?.[0] || 'Vedic Scholar',
    },
    reviewsSummary,
    reviews: paginatedRawReviews.map((r) => ({
      id: r.id,
      astrologerId: r.astrologer_id,
      customerId: r.customer_id,
      customerName: r.customer_name,
      consultationMode: r.consultation_mode,
      rating: r.rating,
      content: r.content,
      astrologerReply: r.astrologer_reply ?? null,
      astrologerReplyAt: r.astrologer_reply_at ?? null,
      helpfulCount: Number(r.helpful_count) || 0,
      isVerified: Boolean(r.is_verified),
      createdAt: r.created_at,
    })),
    pagination: {
      page,
      limit,
      total: reviewsSummary.totalVerifiedReviews,
      hasMore: page * limit < reviewsSummary.totalVerifiedReviews,
      sort,
    },
    billingPolicySummary: {
      minimumStartingMinutes: policy.minimumStartingMinutes,
      minimumFlatFloorInr: policy.minimumFlatFloorInr,
      allowFreeTrialWithoutWallet: policy.allowFreeTrialWithoutWallet,
    },
  };
}
