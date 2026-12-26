import crypto from 'node:crypto';
import {
  CustomerOtpModel,
  CustomerSessionModel,
  CustomerUserModel,
  type ICustomerOtp,
  type ICustomerUser,
} from '../db/models';
import { escapeRegex } from '../db/database';
import { hashPassword, verifyPassword } from '../auth/adminAuth';

// ============================================================================
// Constants & Configuration
// ============================================================================
export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_MAX_VERIFY_ATTEMPTS = 5;
export const OTP_RESEND_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const OTP_MAX_SENDS_PER_WINDOW = 5;

export interface SafeCustomerBirthCoordinates {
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
}

export interface SafeCustomerRecord {
  id: string;
  fullName: string;
  mobile: string;
  phone: string;
  email: string;
  role: 'CUSTOMER';
  accountStatus: 'ACTIVE' | 'INACTIVE';
  mobileVerified: boolean;
  emailVerified: boolean;
  profileCompleted: boolean;
  profileCompletionPercent: number;
  registrationSource: string;
  walletBalance: number;
  // Milestone B Personal & Astrology Biodata (safe non-secret fields)
  profilePhotoUrl: string | null;
  gender: 'Male' | 'Female' | 'Other' | null;
  dateOfBirth: string | null;
  timeOfBirth: string | null;
  placeOfBirth: string | null;
  birthCountry: string | null;
  birthState: string | null;
  birthCity: string | null;
  state: string | null;
  city: string | null;
  currentLocation: string | null;
  maritalStatus: string | null;
  occupation: string | null;
  birthCoordinates: SafeCustomerBirthCoordinates;
  savedAddressCount: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface CustomerStatsSummary {
  totalCustomers: number;
  todayRegistrations: number;
  profileCompleted: number;
  profileIncomplete: number;
  mobileVerified: number;
  mobileUnverified: number;
}

export interface CustomerListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  registrationDate?: string;
}

export interface CustomerAccountStore {
  // Customer CRUD
  findCustomerById: (id: string) => Promise<ICustomerUser | null>;
  findCustomerByEmail: (email: string) => Promise<ICustomerUser | null>;
  findCustomerByMobile: (mobile: string) => Promise<ICustomerUser | null>;
  createCustomer: (doc: ICustomerUser) => Promise<ICustomerUser>;
  updateCustomerLastLogin: (id: string, isoTimestamp: string) => Promise<void>;
  updateCustomerStatus: (id: string, status: 'active' | 'suspended', updatedAt: string) => Promise<ICustomerUser | null>;
  listCustomers: (query: CustomerListQuery) => Promise<{ items: ICustomerUser[]; total: number; page: number; limit: number }>;
  getCustomerStats: () => Promise<CustomerStatsSummary>;

  // Session CRUD
  createSession: (customerId: string) => Promise<{ token: string; expiresAt: string }>;
  findSessionByToken: (token: string) => Promise<{ customer_id: string; expires_at_date: Date } | null>;
  deleteSessionByToken: (token: string) => Promise<void>;
  deleteAllSessionsForCustomer: (customerId: string) => Promise<void>;

  // OTP CRUD (architecture-ready for future SMS gateway)
  createOtpRecord: (record: ICustomerOtp) => Promise<void>;
  findLatestActiveOtp: (mobile: string, purpose: string) => Promise<ICustomerOtp | null>;
  countRecentOtpSends: (mobile: string, sinceDate: Date) => Promise<number>;
  incrementOtpAttempts: (otpId: string) => Promise<number>;
  markOtpConsumed: (otpId: string, consumedAt: string) => Promise<boolean>;
  invalidateActiveOtpsForMobile: (mobile: string, purpose: string, consumedAt: string) => Promise<void>;
}

// ============================================================================
// Input Normalization & Validation
// ============================================================================

/**
 * Normalizes an Indian mobile number to its 10-digit form (e.g., "+91 98765-43210" -> "9876543210").
 * Returns null if the input is not a valid 10-digit Indian mobile starting with 6-9.
 */
export function normalizeIndianMobile(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }
  return digits;
}

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim().toLowerCase();
  if (!trimmed || trimmed.length > 160) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return null;
  return trimmed;
}

export function normalizeFullName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2 || cleaned.length > 100) return null;
  return cleaned;
}

export function validatePasswordStrength(password: unknown): { valid: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password is required.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return {
      valid: false,
      error: 'Password must include at least one uppercase letter, one lowercase letter, and one number.',
    };
  }
  return { valid: true };
}

export function normalizeOtpCode(input: unknown): string | null {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  const str = String(input).trim();
  if (!/^\d{6}$/.test(str)) return null;
  return str;
}

export function isCustomerRole(role: string | undefined | null): boolean {
  const normalized = String(role || '').trim().toUpperCase();
  return normalized === 'CUSTOMER' || normalized === 'MEMBER';
}

// ============================================================================
// Safe Serializer (NEVER leaks password_hash, salt, OTP hash, or tokens)
// ============================================================================
export function serializeSafeCustomer(doc: ICustomerUser): SafeCustomerRecord {
  const normalizedMobile = normalizeIndianMobile(doc.mobile || doc.phone) || doc.phone || '';
  const accountStatus: 'ACTIVE' | 'INACTIVE' = doc.account_status === 'active' ? 'ACTIVE' : 'INACTIVE';
  const profileCompleted = Boolean(doc.profile_completed);
  const profileCompletionPercent =
    typeof doc.profile_completion_percent === 'number'
      ? Math.max(0, Math.min(100, doc.profile_completion_percent))
      : profileCompleted
        ? 100
        : 0;

  const addresses = Array.isArray(doc.saved_addresses) ? doc.saved_addresses : [];
  const defaultAddress = addresses.find((a) => a.is_default) || addresses[0];
  const effectiveState = doc.birth_state || doc.state || defaultAddress?.state || null;
  const effectiveCity = doc.birth_city || doc.city || defaultAddress?.city || null;
  const photoUrl = doc.profile_photo_url || doc.avatar_url || null;

  return {
    id: doc.id,
    fullName: doc.full_name,
    mobile: normalizedMobile,
    phone: doc.phone || normalizedMobile,
    email: doc.email,
    role: 'CUSTOMER',
    accountStatus,
    mobileVerified: Boolean(doc.mobile_verified),
    emailVerified: Boolean(doc.email_verified),
    profileCompleted,
    profileCompletionPercent,
    registrationSource: doc.registration_source || 'ASTRO_MILAAN',
    walletBalance: Math.max(0, Number(doc.wallet_balance) || 0),
    profilePhotoUrl: photoUrl,
    gender: doc.gender ?? null,
    dateOfBirth: doc.date_of_birth ?? null,
    timeOfBirth: doc.time_of_birth ?? null,
    placeOfBirth: doc.place_of_birth ?? null,
    birthCountry: doc.birth_country ?? null,
    birthState: doc.birth_state ?? doc.state ?? null,
    birthCity: doc.birth_city ?? doc.city ?? null,
    state: effectiveState,
    city: effectiveCity,
    currentLocation: doc.current_location ?? null,
    maritalStatus: doc.marital_status ?? null,
    occupation: doc.occupation ?? null,
    birthCoordinates: {
      status: doc.kundli_status === 'CALCULATED' && doc.moon_sign_rashi ? 'CALCULATED' : 'PENDING',
      latitude: typeof doc.birth_latitude === 'number' ? doc.birth_latitude : null,
      longitude: typeof doc.birth_longitude === 'number' ? doc.birth_longitude : null,
      timezone: doc.birth_timezone ?? null,
      timezoneOffset: typeof doc.birth_timezone_offset === 'number' ? doc.birth_timezone_offset : null,
      moonSignRashi: doc.moon_sign_rashi ?? null,
      moonSignSanskrit: doc.moon_sign_sanskrit ?? null,
      moonSignEnglish: doc.moon_sign_english ?? null,
      nakshatra: doc.nakshatra ?? null,
      nakshatraPada: typeof doc.nakshatra_pada === 'number' ? doc.nakshatra_pada : null,
      ascendantLagna: doc.ascendant_lagna ?? null,
      ayanamshaSystem: doc.ayanamsha_system ?? null,
      ayanamshaValueDeg: typeof doc.ayanamsha_value_deg === 'number' ? doc.ayanamsha_value_deg : null,
      calculatedAt: doc.kundli_calculated_at ?? null,
    },
    savedAddressCount: addresses.length,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
    lastLoginAt: doc.last_login_at ?? null,
  };
}

// ============================================================================
// In-flight Concurrency Guard (prevents simultaneous duplicate registrations)
// ============================================================================
const inFlightRegistrationKeys = new Set<string>();

export async function withRegistrationConcurrencyGuard<T>(
  keys: string[],
  fn: () => Promise<T>
): Promise<T> {
  for (const key of keys) {
    if (inFlightRegistrationKeys.has(key)) {
      const err = new Error('A registration request for this mobile number or email is already in progress.') as Error & {
        status?: number;
        code?: string;
      };
      err.status = 409;
      err.code = 'CONCURRENT_REGISTRATION';
      throw err;
    }
  }
  keys.forEach((k) => inFlightRegistrationKeys.add(k));
  try {
    return await fn();
  } finally {
    keys.forEach((k) => inFlightRegistrationKeys.delete(k));
  }
}

// ============================================================================
// OTP Hashing & Verification Helpers
// ============================================================================
export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(otp: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(otp, salt, 32).toString('hex');
  return { hash, salt };
}

export function verifyOtpHash(otp: string, hash: string, salt: string): boolean {
  try {
    const derived = crypto.scryptSync(otp, salt, 32).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(hash, 'hex'));
  } catch {
    return false;
  }
}

// ============================================================================
// MongoDB Atlas Store Implementation
// ============================================================================
function getUtcStartOfTodayIso(): string {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
  return start.toISOString();
}

export const mongoCustomerAccountStore: CustomerAccountStore = {
  async findCustomerById(id: string) {
    return CustomerUserModel.findOne({ id }).select('-_id').lean();
  },

  async findCustomerByEmail(email: string) {
    return CustomerUserModel.findOne({ email: email.toLowerCase() }).select('-_id').lean();
  },

  async findCustomerByMobile(mobile: string) {
    const normalized = normalizeIndianMobile(mobile);
    if (!normalized) return null;
    return CustomerUserModel.findOne({
      $or: [
        { mobile: normalized },
        { phone: normalized },
        { phone: `+91 ${normalized}` },
        { phone: `+91${normalized}` },
      ],
    })
      .select('-_id')
      .lean();
  },

  async createCustomer(doc: ICustomerUser) {
    const created = await CustomerUserModel.create(doc);
    const plain = created.toObject();
    delete (plain as any)._id;
    return plain;
  },

  async updateCustomerLastLogin(id: string, isoTimestamp: string) {
    await CustomerUserModel.updateOne(
      { id },
      { $set: { last_login_at: isoTimestamp, updated_at: isoTimestamp } }
    );
  },

  async updateCustomerStatus(id: string, status: 'active' | 'suspended', updatedAt: string) {
    const updated = await CustomerUserModel.findOneAndUpdate(
      { id },
      { $set: { account_status: status, updated_at: updatedAt } },
      { new: true }
    )
      .select('-_id')
      .lean();
    return updated;
  },

  async listCustomers(query: CustomerListQuery) {
    const page = Math.max(1, Math.floor(Number(query.page) || 1));
    const limit = Math.max(1, Math.min(100, Math.floor(Number(query.limit) || 20)));
    const filter: Record<string, unknown> = {
      role: { $in: ['CUSTOMER', 'customer', 'member', 'MEMBER'] },
    };

    if (query.search && query.search.trim()) {
      const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [
        { id: regex },
        { full_name: regex },
        { email: regex },
        { mobile: regex },
        { phone: regex },
        { state: regex },
        { birth_state: regex },
        { city: regex },
        { birth_city: regex },
      ];
    }

    if (query.status && query.status !== 'all') {
      const normalizedStatus = query.status.toLowerCase();
      if (normalizedStatus === 'active') {
        filter.account_status = 'active';
      } else if (normalizedStatus === 'inactive' || normalizedStatus === 'suspended') {
        filter.account_status = 'suspended';
      }
    }

    const createdRange: Record<string, string> = {};
    if (query.registrationDate && /^\d{4}-\d{2}-\d{2}$/.test(query.registrationDate)) {
      createdRange.$gte = `${query.registrationDate}T00:00:00.000Z`;
      createdRange.$lte = `${query.registrationDate}T23:59:59.999Z`;
    } else {
      if (query.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom)) {
        createdRange.$gte = `${query.dateFrom}T00:00:00.000Z`;
      }
      if (query.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo)) {
        createdRange.$lte = `${query.dateTo}T23:59:59.999Z`;
      }
    }
    if (Object.keys(createdRange).length > 0) {
      filter.created_at = createdRange;
    }

    const [items, total] = await Promise.all([
      CustomerUserModel.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-_id -password_hash -salt')
        .lean(),
      CustomerUserModel.countDocuments(filter),
    ]);

    return { items, total, page, limit };
  },

  async getCustomerStats(): Promise<CustomerStatsSummary> {
    const customerFilter = { role: { $in: ['CUSTOMER', 'customer', 'member', 'MEMBER'] } };
    const startOfTodayIso = getUtcStartOfTodayIso();

    const [
      totalCustomers,
      todayRegistrations,
      profileCompleted,
      mobileVerified,
    ] = await Promise.all([
      CustomerUserModel.countDocuments(customerFilter),
      CustomerUserModel.countDocuments({ ...customerFilter, created_at: { $gte: startOfTodayIso } }),
      CustomerUserModel.countDocuments({ ...customerFilter, profile_completed: true }),
      CustomerUserModel.countDocuments({ ...customerFilter, mobile_verified: true }),
    ]);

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
    const token = `cust_${crypto.randomBytes(32).toString('hex')}`;
    const createdAt = new Date().toISOString();
    const expiresAtDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const expiresAt = expiresAtDate.toISOString();

    await CustomerSessionModel.create({
      token,
      customer_id: customerId,
      created_at: createdAt,
      expires_at: expiresAt,
      expires_at_date: expiresAtDate,
    });

    return { token, expiresAt };
  },

  async findSessionByToken(token: string) {
    const session = await CustomerSessionModel.findOne({
      token,
      expires_at_date: { $gt: new Date() },
    }).lean();
    if (!session) return null;
    return { customer_id: session.customer_id, expires_at_date: session.expires_at_date };
  },

  async deleteSessionByToken(token: string) {
    if (!token) return;
    await CustomerSessionModel.deleteOne({ token });
  },

  async deleteAllSessionsForCustomer(customerId: string) {
    await CustomerSessionModel.deleteMany({ customer_id: customerId });
  },

  async createOtpRecord(record: ICustomerOtp) {
    await CustomerOtpModel.create(record);
  },

  async findLatestActiveOtp(mobile: string, purpose: string) {
    return CustomerOtpModel.findOne({
      mobile,
      purpose,
      consumed_at: null,
    })
      .sort({ created_at_date: -1 })
      .select('-_id')
      .lean();
  },

  async countRecentOtpSends(mobile: string, sinceDate: Date) {
    return CustomerOtpModel.countDocuments({
      mobile,
      created_at_date: { $gte: sinceDate },
    });
  },

  async incrementOtpAttempts(otpId: string) {
    const updated = await CustomerOtpModel.findOneAndUpdate(
      { id: otpId },
      { $inc: { attempts: 1 } },
      { new: true }
    )
      .select('attempts')
      .lean();
    return updated?.attempts ?? OTP_MAX_VERIFY_ATTEMPTS;
  },

  async markOtpConsumed(otpId: string, consumedAt: string) {
    const res = await CustomerOtpModel.updateOne(
      { id: otpId, consumed_at: null },
      { $set: { consumed_at: consumedAt } }
    );
    return res.modifiedCount === 1;
  },

  async invalidateActiveOtpsForMobile(mobile: string, purpose: string, consumedAt: string) {
    await CustomerOtpModel.updateMany(
      { mobile, purpose, consumed_at: null },
      { $set: { consumed_at: consumedAt } }
    );
  },
};

// ============================================================================
// Core Business Logic: Development OTP & Customer Registration/Login
// ============================================================================

export interface ServiceResult<T> {
  httpStatus: number;
  body: T;
}

export async function generateDevelopmentOtp(
  params: {
    mobile: unknown;
    purpose?: string;
    now?: Date;
    isProduction?: boolean;
  },
  store: CustomerAccountStore = mongoCustomerAccountStore
): Promise<ServiceResult<Record<string, unknown>>> {
  const isProd = params.isProduction ?? process.env.NODE_ENV === 'production';
  if (isProd) {
    return {
      httpStatus: 403,
      body: {
        error: 'Development OTP generation is disabled in production.',
        code: 'DEV_OTP_DISABLED_IN_PRODUCTION',
      },
    };
  }

  const normalizedMobile = normalizeIndianMobile(params.mobile);
  if (!normalizedMobile) {
    return {
      httpStatus: 400,
      body: {
        error: 'Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).',
        code: 'INVALID_MOBILE',
      },
    };
  }

  const purpose = params.purpose || 'CUSTOMER_REGISTRATION';
  const now = params.now || new Date();
  const windowStart = new Date(now.getTime() - OTP_RESEND_WINDOW_MS);

  const recentCount = await store.countRecentOtpSends(normalizedMobile, windowStart);
  if (recentCount >= OTP_MAX_SENDS_PER_WINDOW) {
    return {
      httpStatus: 429,
      body: {
        error: 'OTP resend limit reached. Please wait 15 minutes before requesting a new OTP.',
        code: 'OTP_RESEND_LIMIT_EXCEEDED',
      },
    };
  }

  // Invalidate any previously unconsumed OTPs for this mobile so only the latest OTP is valid
  await store.invalidateActiveOtpsForMobile(normalizedMobile, purpose, now.toISOString());

  const otpCode = generateSixDigitOtp();
  const { hash, salt } = hashOtp(otpCode);
  const expiresAtDate = new Date(now.getTime() + OTP_TTL_MS);
  const otpId = `otp_${now.getTime()}_${crypto.randomBytes(6).toString('hex')}`;

  await store.createOtpRecord({
    id: otpId,
    mobile: normalizedMobile,
    purpose,
    otp_hash: hash,
    otp_salt: salt,
    attempts: 0,
    max_attempts: OTP_MAX_VERIFY_ATTEMPTS,
    consumed_at: null,
    created_at: now.toISOString(),
    created_at_date: now,
    expires_at: expiresAtDate.toISOString(),
    expires_at_date: expiresAtDate,
  });

  return {
    httpStatus: 200,
    body: {
      success: true,
      mobile: normalizedMobile,
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      expiresAt: expiresAtDate.toISOString(),
      isDevelopmentOtp: true,
      devOtp: otpCode,
      message: 'Development OTP generated. Enter this 6-digit code within 5 minutes.',
    },
  };
}

export async function verifyAndConsumeOtp(
  params: {
    mobile: string;
    otp: unknown;
    purpose?: string;
    consume?: boolean;
    now?: Date;
  },
  store: CustomerAccountStore = mongoCustomerAccountStore
): Promise<{ valid: boolean; httpStatus: number; error?: string; code?: string }> {
  const normalizedOtp = normalizeOtpCode(params.otp);
  if (!normalizedOtp) {
    return {
      valid: false,
      httpStatus: 400,
      error: 'Please enter a valid 6-digit OTP.',
      code: 'INVALID_OTP_FORMAT',
    };
  }

  const purpose = params.purpose || 'CUSTOMER_REGISTRATION';
  const now = params.now || new Date();
  const latest = await store.findLatestActiveOtp(params.mobile, purpose);

  if (!latest || latest.consumed_at) {
    return {
      valid: false,
      httpStatus: 400,
      error: 'OTP is invalid, already used, or not generated. Please request a new OTP.',
      code: 'OTP_NOT_FOUND_OR_USED',
    };
  }

  if (new Date(latest.expires_at_date).getTime() <= now.getTime()) {
    await store.markOtpConsumed(latest.id, now.toISOString());
    return {
      valid: false,
      httpStatus: 400,
      error: 'OTP has expired. Please request a new 6-digit OTP.',
      code: 'OTP_EXPIRED',
    };
  }

  if (latest.attempts >= latest.max_attempts) {
    await store.markOtpConsumed(latest.id, now.toISOString());
    return {
      valid: false,
      httpStatus: 429,
      error: 'Maximum OTP verification attempts exceeded. Please request a new OTP.',
      code: 'OTP_MAX_ATTEMPTS_EXCEEDED',
    };
  }

  const matches = verifyOtpHash(normalizedOtp, latest.otp_hash, latest.otp_salt);
  if (!matches) {
    const newAttempts = await store.incrementOtpAttempts(latest.id);
    if (newAttempts >= latest.max_attempts) {
      await store.markOtpConsumed(latest.id, now.toISOString());
      return {
        valid: false,
        httpStatus: 429,
        error: 'Maximum OTP verification attempts exceeded. Please request a new OTP.',
        code: 'OTP_MAX_ATTEMPTS_EXCEEDED',
      };
    }
    const remaining = Math.max(0, latest.max_attempts - newAttempts);
    return {
      valid: false,
      httpStatus: 400,
      error: `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      code: 'OTP_INVALID',
    };
  }

  if (params.consume !== false) {
    const consumed = await store.markOtpConsumed(latest.id, now.toISOString());
    if (!consumed) {
      return {
        valid: false,
        httpStatus: 400,
        error: 'OTP has already been used. Please request a new OTP.',
        code: 'OTP_ALREADY_USED',
      };
    }
  }

  return { valid: true, httpStatus: 200 };
}

export async function registerCustomerAccount(
  input: {
    fullName: unknown;
    mobile: unknown;
    email: unknown;
    password: unknown;
    confirmPassword?: unknown;
    otp: unknown;
    now?: Date;
  },
  store: CustomerAccountStore = mongoCustomerAccountStore
): Promise<ServiceResult<Record<string, unknown>> & { sessionToken?: string }> {
  const fullName = normalizeFullName(input.fullName);
  if (!fullName) {
    return {
      httpStatus: 400,
      body: { error: 'Full Name is required (2–100 characters).', code: 'INVALID_FULL_NAME' },
    };
  }

  const mobile = normalizeIndianMobile(input.mobile);
  if (!mobile) {
    return {
      httpStatus: 400,
      body: {
        error: 'Please enter a valid 10-digit Indian mobile number.',
        code: 'INVALID_MOBILE',
      },
    };
  }

  const email = normalizeEmail(input.email);
  if (!email) {
    return {
      httpStatus: 400,
      body: { error: 'Please enter a valid email address.', code: 'INVALID_EMAIL' },
    };
  }

  const pwdCheck = validatePasswordStrength(input.password);
  if (!pwdCheck.valid) {
    return {
      httpStatus: 400,
      body: { error: pwdCheck.error, code: 'WEAK_PASSWORD' },
    };
  }

  if (input.confirmPassword !== undefined && input.confirmPassword !== input.password) {
    return {
      httpStatus: 400,
      body: { error: 'Password and Confirm Password do not match.', code: 'PASSWORD_MISMATCH' },
    };
  }

  const now = input.now || new Date();

  try {
    return await withRegistrationConcurrencyGuard([`mobile:${mobile}`, `email:${email}`], async () => {
      // Check duplicates BEFORE consuming OTP so a typo doesn't burn the OTP unnecessarily,
      // while also verifying duplicates atomically on DB unique index!
      const [existingMobile, existingEmail] = await Promise.all([
        store.findCustomerByMobile(mobile),
        store.findCustomerByEmail(email),
      ]);

      if (existingMobile) {
        return {
          httpStatus: 409,
          body: {
            error: 'An account with this mobile number is already registered.',
            code: 'DUPLICATE_MOBILE',
          },
        };
      }

      if (existingEmail) {
        return {
          httpStatus: 409,
          body: {
            error: 'An account with this email address is already registered.',
            code: 'DUPLICATE_EMAIL',
          },
        };
      }

      // Server-side OTP verification & single-use consumption
      const otpCheck = await verifyAndConsumeOtp(
        { mobile, otp: input.otp, purpose: 'CUSTOMER_REGISTRATION', consume: true, now },
        store
      );
      if (!otpCheck.valid) {
        return {
          httpStatus: otpCheck.httpStatus,
          body: { error: otpCheck.error, code: otpCheck.code },
        };
      }

      const { hash, salt } = hashPassword(input.password as string);
      const isoNow = now.toISOString();
      const customerId = `cust_${now.getTime()}_${crypto.randomBytes(3).toString('hex')}`;

      const newCustomer: ICustomerUser = {
        id: customerId,
        full_name: fullName,
        email,
        phone: mobile,
        mobile,
        password_hash: hash,
        salt,
        avatar_url: null,
        city: null,
        state: null,
        role: 'CUSTOMER',
        account_status: 'active',
        mobile_verified: true,
        email_verified: false,
        profile_completed: false,
        profile_completion_percent: 0,
        registration_source: 'ASTRO_MILAAN',
        last_login_at: isoNow,
        is_reported: 0,
        report_reason: null,
        membership_tier: 'Free Discovery',
        calling_minutes: 0,
        wallet_balance: 0,
        created_at: isoNow,
        updated_at: isoNow,
      };

      const saved = await store.createCustomer(newCustomer);
      const session = await store.createSession(saved.id);

      return {
        httpStatus: 201,
        sessionToken: session.token,
        body: {
          success: true,
          expiresAt: session.expiresAt,
          customer: serializeSafeCustomer(saved),
        },
      };
    });
  } catch (err: any) {
    if (err?.status === 409 || err?.code === 'CONCURRENT_REGISTRATION') {
      return {
        httpStatus: 409,
        body: {
          error: err.message || 'Duplicate registration detected.',
          code: err.code || 'DUPLICATE_ACCOUNT',
        },
      };
    }
    if (err?.code === 11000) {
      const keyPattern = err?.keyPattern || {};
      if (keyPattern.mobile) {
        return {
          httpStatus: 409,
          body: {
            error: 'An account with this mobile number is already registered.',
            code: 'DUPLICATE_MOBILE',
          },
        };
      }
      return {
        httpStatus: 409,
        body: {
          error: 'An account with this email address is already registered.',
          code: 'DUPLICATE_EMAIL',
        },
      };
    }
    throw err;
  }
}

export async function authenticateCustomerLogin(
  input: {
    identifier?: unknown;
    email?: unknown;
    mobile?: unknown;
    password: unknown;
    now?: Date;
  },
  store: CustomerAccountStore = mongoCustomerAccountStore
): Promise<ServiceResult<Record<string, unknown>> & { sessionToken?: string; identifierKey?: string }> {
  const rawIdentifier =
    typeof input.identifier === 'string' && input.identifier.trim()
      ? input.identifier.trim()
      : typeof input.email === 'string' && input.email.trim()
        ? input.email.trim()
        : typeof input.mobile === 'string' && input.mobile.trim()
          ? input.mobile.trim()
          : '';

  const password = typeof input.password === 'string' ? input.password : '';
  if (!rawIdentifier || !password) {
    return {
      httpStatus: 400,
      body: { error: 'Mobile number or email and password are required.', code: 'MISSING_CREDENTIALS' },
    };
  }

  const normalizedEmail = normalizeEmail(rawIdentifier);
  const normalizedMobile = normalizeIndianMobile(rawIdentifier);

  if (!normalizedEmail && !normalizedMobile) {
    return {
      httpStatus: 400,
      body: {
        error: 'Please enter a valid 10-digit Indian mobile number or email address.',
        code: 'INVALID_IDENTIFIER',
      },
    };
  }

  const identifierKey = normalizedEmail || normalizedMobile!;
  const customer = normalizedEmail
    ? await store.findCustomerByEmail(normalizedEmail)
    : await store.findCustomerByMobile(normalizedMobile!);

  if (!customer || !isCustomerRole(customer.role)) {
    return {
      httpStatus: 401,
      identifierKey,
      body: { error: 'Invalid mobile/email or password.', code: 'INVALID_CREDENTIALS' },
    };
  }

  if (customer.account_status !== 'active') {
    return {
      httpStatus: 403,
      identifierKey,
      body: {
        error: 'Your customer account is currently inactive. Please contact ASTRO MILAAN support.',
        code: 'ACCOUNT_INACTIVE',
      },
    };
  }

  if (!customer.password_hash || !customer.salt) {
    return {
      httpStatus: 401,
      identifierKey,
      body: { error: 'Invalid mobile/email or password.', code: 'INVALID_CREDENTIALS' },
    };
  }

  const valid = verifyPassword(password, customer.password_hash, customer.salt);
  if (!valid) {
    return {
      httpStatus: 401,
      identifierKey,
      body: { error: 'Invalid mobile/email or password.', code: 'INVALID_CREDENTIALS' },
    };
  }

  const now = input.now || new Date();
  const isoNow = now.toISOString();
  await store.updateCustomerLastLogin(customer.id, isoNow);
  const session = await store.createSession(customer.id);

  const refreshed: ICustomerUser = {
    ...customer,
    last_login_at: isoNow,
    updated_at: isoNow,
  };

  return {
    httpStatus: 200,
    sessionToken: session.token,
    identifierKey,
    body: {
      success: true,
      expiresAt: session.expiresAt,
      customer: serializeSafeCustomer(refreshed),
    },
  };
}
