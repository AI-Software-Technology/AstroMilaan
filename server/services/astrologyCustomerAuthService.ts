/**
 * ASTRO MILAAN — Dedicated Astrology Customer Authentication Service
 *
 * Implements completely isolated Astrology Customer identity management:
 * - Collections: `astrology_customers`, `astrology_customer_sessions`, `astrology_customer_otps`
 * - Password security: salted scrypt + timingSafeEqual (reusing approved platform hashing)
 * - OTP security: salted scrypt hash, 5-min expiry, max 5 attempts, 60s resend cooldown,
 *   max 5 sends / 15 min, single-use atomic consumption, NEVER returned in API responses/logs
 * - Verification Policy: Single Primary Channel Verification (mobile OR email, default mobile).
 *   Account transitions from `pending_verification` -> `active` only after real server-side
 *   OTP verification; unverified accounts are rejected on login & protected routes.
 * - Registration Failure Recovery:
 *   1. Pre-flight check verifies the target OTP delivery channel is configured BEFORE writing
 *      an orphaned customer record (returns 503 OTP_PROVIDER_NOT_CONFIGURED cleanly).
 *   2. If an unexpected delivery error occurs after record insertion, rolls back the newly
 *      created pending record & OTP so customers are never trapped in a duplicate dead end.
 *   3. Reclaims stale unverified `pending_verification` records older than 24h (anti-squatting).
 *   4. Active or fresh duplicate registrations return a uniform 409 REGISTRATION_CONFLICT
 *      without revealing whether email or mobile matched, and never overwrite pending passwords.
 *   5. Existing `pending_verification` accounts can securely resume verification via `/resend-otp`.
 */
import crypto from 'node:crypto';
import {
  AstrologyCustomerModel,
  AstrologyCustomerOtpModel,
  AstrologyCustomerSessionModel,
  type AstrologyOtpChannel,
  type AstrologyOtpPurpose,
  type IAstrologyCustomer,
  type IAstrologyCustomerOtp,
  type IAstrologyCustomerSession,
} from '../db/models';
import { hashPassword, verifyPassword } from '../auth/adminAuth';
import {
  ASTROLOGY_SESSION_TTL_MS,
  generateAstrologySessionId,
  generateAstrologySessionToken,
  hashAstrologySessionToken,
  isAstrologyCustomerVerified,
  serializeSafeAstrologyCustomer,
  type SafeAstrologyCustomer,
} from '../auth/astrologyCustomerAuth';
import {
  generateSixDigitOtp,
  hashOtp,
  normalizeEmail,
  normalizeFullName,
  normalizeIndianMobile,
  normalizeOtpCode,
  validatePasswordStrength,
  verifyOtpHash,
  withRegistrationConcurrencyGuard,
} from './customerAccountService';
import {
  defaultAstrologyOtpDeliveryProvider,
  isProductionEnvironment,
  type AstrologyOtpDeliveryProvider,
  type OtpDeliveryResult,
} from './astrologyOtpDelivery';
import {
  sendCustomerWelcomeEmail,
  sendPasswordChangedEmail,
} from './astrologerEmailService';
import { smtpEmailService } from './smtpEmailService';

export const ASTRO_OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const ASTRO_OTP_MAX_ATTEMPTS = 5;
export const ASTRO_OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const ASTRO_OTP_RESEND_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const ASTRO_OTP_MAX_SENDS_PER_WINDOW = 5;
export const STALE_PENDING_ACCOUNT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Dummy hash/salt computed once at module load for constant-time login mitigation when account does not exist
const DUMMY_PASSWORD_CRED = hashPassword('AstroMilaan_DummyTimingMitigation_2026!');

export interface LocalDevOtpNotice {
  mode: 'local_development';
  channel: AstrologyOtpChannel;
  channelLabel: string;
  code: string;
  expiresInSeconds: number;
  warning: string;
}

/**
 * Strictly non-production helper: NEVER returns an OTP in production (`NODE_ENV=production`)
 * or when using a real delivery provider.
 */
function buildLocalDevOtpNotice(
  delivery: OtpDeliveryResult,
  channel: AstrologyOtpChannel
): LocalDevOtpNotice | undefined {
  if (isProductionEnvironment(process.env)) return undefined;
  if (!delivery.isLocalDevMode || !delivery.localDevOtp) return undefined;
  return {
    mode: 'local_development',
    channel,
    channelLabel:
      channel === 'email'
        ? 'Email OTP (Local Development Mode)'
        : 'Mobile SMS OTP (Local Development Mode)',
    code: delivery.localDevOtp,
    expiresInSeconds: Math.floor(ASTRO_OTP_TTL_MS / 1000),
    warning:
      'Local development preview only — enter this 6-digit code below to verify through the backend. Automatically disabled in production.',
  };
}

export interface AstrologyAuthServiceResult<T = Record<string, unknown>> {
  httpStatus: number;
  body: T;
  sessionToken?: string;
}

export interface AstrologyCustomerAuthStore {
  findCustomerById: (customerId: string) => Promise<IAstrologyCustomer | null>;
  findCustomerByEmail: (email: string) => Promise<IAstrologyCustomer | null>;
  findCustomerByMobile: (mobile: string) => Promise<IAstrologyCustomer | null>;
  createCustomer: (doc: IAstrologyCustomer) => Promise<IAstrologyCustomer>;
  deleteCustomerById: (customerId: string) => Promise<void>;
  updateCustomerVerification: (
    customerId: string,
    patch: Partial<Pick<IAstrologyCustomer, 'email_verified' | 'mobile_verified' | 'account_status' | 'updated_at'>>
  ) => Promise<IAstrologyCustomer | null>;
  updateCustomerLastLogin: (customerId: string, isoNow: string) => Promise<void>;
  updateCustomerPassword: (
    customerId: string,
    passwordHash: string,
    passwordSalt: string,
    isoNow: string
  ) => Promise<void>;

  // Session operations (token_hash ONLY)
  createSession: (session: IAstrologyCustomerSession) => Promise<void>;
  findActiveSessionByTokenHash: (tokenHash: string, now: Date) => Promise<IAstrologyCustomerSession | null>;
  touchSessionActivity: (sessionId: string, now: Date) => Promise<void>;
  revokeSessionByTokenHash: (tokenHash: string, revokedAt: Date) => Promise<boolean>;
  revokeAllSessionsForCustomer: (customerId: string, revokedAt: Date) => Promise<number>;

  // OTP operations
  createOtp: (otp: IAstrologyCustomerOtp) => Promise<void>;
  deleteOtpById: (otpId: string) => Promise<void>;
  deleteOtpsForCustomer: (customerId: string) => Promise<void>;
  findLatestActiveOtp: (
    destination: string,
    purpose: AstrologyOtpPurpose
  ) => Promise<IAstrologyCustomerOtp | null>;
  findLatestOtpForDestination: (
    destination: string,
    purpose: AstrologyOtpPurpose
  ) => Promise<IAstrologyCustomerOtp | null>;
  countRecentOtps: (destination: string, purpose: AstrologyOtpPurpose, since: Date) => Promise<number>;
  incrementOtpAttempts: (otpId: string) => Promise<number>;
  markOtpVerified: (otpId: string, verifiedAt: Date) => Promise<boolean>;
  invalidateActiveOtps: (destination: string, purpose: AstrologyOtpPurpose, invalidatedAt: Date) => Promise<void>;
}

export const mongoAstrologyCustomerAuthStore: AstrologyCustomerAuthStore = {
  async findCustomerById(customerId: string) {
    return AstrologyCustomerModel.findOne({ customer_id: customerId }).select('-_id').lean();
  },

  async findCustomerByEmail(email: string) {
    return AstrologyCustomerModel.findOne({ email: email.toLowerCase() }).select('-_id').lean();
  },

  async findCustomerByMobile(mobile: string) {
    return AstrologyCustomerModel.findOne({ mobile_number: mobile }).select('-_id').lean();
  },

  async createCustomer(doc: IAstrologyCustomer) {
    const created = await AstrologyCustomerModel.create(doc);
    const plain = created.toObject();
    delete (plain as unknown as Record<string, unknown>)._id;
    return plain;
  },

  async deleteCustomerById(customerId: string) {
    await AstrologyCustomerModel.deleteOne({ customer_id: customerId });
  },

  async updateCustomerVerification(customerId, patch) {
    return AstrologyCustomerModel.findOneAndUpdate(
      { customer_id: customerId },
      { $set: patch },
      { new: true }
    )
      .select('-_id')
      .lean();
  },

  async updateCustomerLastLogin(customerId: string, isoNow: string) {
    await AstrologyCustomerModel.updateOne(
      { customer_id: customerId },
      { $set: { last_login_at: isoNow, updated_at: isoNow } }
    );
  },

  async updateCustomerPassword(customerId: string, passwordHash: string, passwordSalt: string, isoNow: string) {
    await AstrologyCustomerModel.updateOne(
      { customer_id: customerId },
      {
        $set: {
          password_hash: passwordHash,
          password_salt: passwordSalt,
          updated_at: isoNow,
        },
      }
    );
  },

  async createSession(session: IAstrologyCustomerSession) {
    await AstrologyCustomerSessionModel.create(session);
  },

  async findActiveSessionByTokenHash(tokenHash: string, now: Date) {
    return AstrologyCustomerSessionModel.findOne({
      token_hash: tokenHash,
      revoked_at: null,
      expires_at: { $gt: now },
    })
      .select('-_id')
      .lean();
  },

  async touchSessionActivity(sessionId: string, now: Date) {
    await AstrologyCustomerSessionModel.updateOne(
      { session_id: sessionId, revoked_at: null },
      { $set: { last_activity_at: now } }
    );
  },

  async revokeSessionByTokenHash(tokenHash: string, revokedAt: Date) {
    const res = await AstrologyCustomerSessionModel.updateOne(
      { token_hash: tokenHash, revoked_at: null },
      { $set: { revoked_at: revokedAt } }
    );
    return res.modifiedCount > 0;
  },

  async revokeAllSessionsForCustomer(customerId: string, revokedAt: Date) {
    const res = await AstrologyCustomerSessionModel.updateMany(
      { customer_id: customerId, revoked_at: null },
      { $set: { revoked_at: revokedAt } }
    );
    return res.modifiedCount;
  },

  async createOtp(otp: IAstrologyCustomerOtp) {
    await AstrologyCustomerOtpModel.create(otp);
  },

  async deleteOtpById(otpId: string) {
    await AstrologyCustomerOtpModel.deleteOne({ otp_id: otpId });
  },

  async deleteOtpsForCustomer(customerId: string) {
    await AstrologyCustomerOtpModel.deleteMany({ customer_id: customerId });
  },

  async findLatestActiveOtp(destination: string, purpose: AstrologyOtpPurpose) {
    return AstrologyCustomerOtpModel.findOne({
      destination,
      purpose,
      verified_at: null,
      invalidated_at: null,
    })
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();
  },

  async findLatestOtpForDestination(destination: string, purpose: AstrologyOtpPurpose) {
    return AstrologyCustomerOtpModel.findOne({
      destination,
      purpose,
    })
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();
  },

  async countRecentOtps(destination: string, purpose: AstrologyOtpPurpose, since: Date) {
    return AstrologyCustomerOtpModel.countDocuments({
      destination,
      purpose,
      created_at: { $gte: since },
    });
  },

  async incrementOtpAttempts(otpId: string) {
    const updated = await AstrologyCustomerOtpModel.findOneAndUpdate(
      { otp_id: otpId },
      { $inc: { attempts: 1 } },
      { new: true }
    )
      .select('attempts')
      .lean();
    return updated?.attempts ?? ASTRO_OTP_MAX_ATTEMPTS;
  },

  async markOtpVerified(otpId: string, verifiedAt: Date) {
    const res = await AstrologyCustomerOtpModel.updateOne(
      { otp_id: otpId, verified_at: null, invalidated_at: null },
      { $set: { verified_at: verifiedAt } }
    );
    return res.modifiedCount === 1;
  },

  async invalidateActiveOtps(destination: string, purpose: AstrologyOtpPurpose, invalidatedAt: Date) {
    await AstrologyCustomerOtpModel.updateMany(
      { destination, purpose, verified_at: null, invalidated_at: null },
      { $set: { invalidated_at: invalidatedAt } }
    );
  },
};

function normalizeLocationField(input: unknown, minLen = 2, maxLen = 80): string | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.replace(/\s+/g, ' ').trim();
  if (cleaned.length < minLen || cleaned.length > maxLen) return null;
  return cleaned;
}

function normalizeVerificationChannel(input: unknown): AstrologyOtpChannel {
  if (typeof input === 'string' && input.trim().toLowerCase() === 'email') {
    return 'email';
  }
  return 'mobile';
}

function normalizeOtpPurpose(input: unknown, fallback: AstrologyOtpPurpose): AstrologyOtpPurpose {
  if (typeof input !== 'string') return fallback;
  const val = input.trim().toLowerCase();
  if (
    val === 'registration' ||
    val === 'email_verification' ||
    val === 'mobile_verification' ||
    val === 'password_reset'
  ) {
    return val;
  }
  return fallback;
}

function resolveIdentifier(input: {
  identifier?: unknown;
  email?: unknown;
  mobile_number?: unknown;
  mobile?: unknown;
  destination?: unknown;
}): { channel: AstrologyOtpChannel; value: string } | null {
  const candidates = [
    input.identifier,
    input.destination,
    input.email,
    input.mobile_number,
    input.mobile,
  ];

  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;

    const email = normalizeEmail(trimmed);
    if (email) return { channel: 'email', value: email };

    const mobile = normalizeIndianMobile(trimmed);
    if (mobile) return { channel: 'mobile', value: mobile };
  }

  return null;
}

function maskDestination(channel: AstrologyOtpChannel, destination: string): string {
  if (channel === 'mobile') {
    return `******${destination.slice(-4)}`;
  }
  const [local, domain] = destination.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function isStaleUnverifiedPending(customer: IAstrologyCustomer, now: Date): boolean {
  if (customer.account_status !== 'pending_verification') return false;
  if (customer.email_verified || customer.mobile_verified) return false;
  const createdMs = Date.parse(customer.created_at);
  if (!Number.isFinite(createdMs)) return false;
  return now.getTime() - createdMs >= STALE_PENDING_ACCOUNT_TTL_MS;
}

export interface AstrologyAuthServiceDeps {
  store?: AstrologyCustomerAuthStore;
  otpDeliveryProvider?: AstrologyOtpDeliveryProvider;
  getNow?: () => Date;
}

// ============================================================================
// 1. Register Astrology Customer
// ============================================================================
export async function registerAstrologyCustomer(
  input: Record<string, unknown>,
  deps: AstrologyAuthServiceDeps = {}
): Promise<AstrologyAuthServiceResult> {
  const store = deps.store || mongoAstrologyCustomerAuthStore;
  const otpProvider = deps.otpDeliveryProvider || defaultAstrologyOtpDeliveryProvider;
  const now = deps.getNow ? deps.getNow() : new Date();

  const fullName = normalizeFullName(input.full_name ?? input.fullName);
  if (!fullName) {
    return {
      httpStatus: 400,
      body: { error: 'Full Name is required (2–100 characters).', code: 'INVALID_FULL_NAME' },
    };
  }

  const mobileNumber = normalizeIndianMobile(input.mobile_number ?? input.mobile);
  if (!mobileNumber) {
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

  const country = normalizeLocationField(input.country);
  if (!country) {
    return {
      httpStatus: 400,
      body: { error: 'Country is required (2–80 characters).', code: 'INVALID_COUNTRY' },
    };
  }

  const state = normalizeLocationField(input.state);
  if (!state) {
    return {
      httpStatus: 400,
      body: { error: 'State is required (2–80 characters).', code: 'INVALID_STATE' },
    };
  }

  const city = normalizeLocationField(input.city);
  if (!city) {
    return {
      httpStatus: 400,
      body: { error: 'City is required (2–80 characters).', code: 'INVALID_CITY' },
    };
  }

  const password = input.password;
  const confirmPassword = input.confirm_password ?? input.confirmPassword;
  const pwdValidation = validatePasswordStrength(password);
  if (!pwdValidation.valid) {
    return {
      httpStatus: 400,
      body: { error: pwdValidation.error, code: 'WEAK_PASSWORD' },
    };
  }

  if (typeof confirmPassword !== 'string' || confirmPassword !== password) {
    return {
      httpStatus: 400,
      body: { error: 'Password and Confirm Password must match.', code: 'PASSWORD_MISMATCH' },
    };
  }

  // Choose primary verification channel (defaults to mobile, falls back to email if explicitly selected
  // OR if mobile SMS isn't configured while email Resend IS configured).
  let channel = normalizeVerificationChannel(input.verification_channel ?? input.verificationChannel);
  if (!input.verification_channel && !input.verificationChannel) {
    if (!otpProvider.isChannelConfigured('mobile') && otpProvider.isChannelConfigured('email')) {
      channel = 'email';
    }
  }

  // Strict production guard: reject ASTROLOGY_OTP_MODE=local in production
  if (otpProvider.isLocalModeRejectedInProduction?.()) {
    return {
      httpStatus: 503,
      body: {
        error:
          'Local OTP mode is not allowed in production. Please configure a real Email or SMS OTP provider.',
        code: 'LOCAL_OTP_FORBIDDEN_IN_PRODUCTION',
        channel,
        retryable: false,
      },
    };
  }

  // Pre-flight check: avoid creating an orphaned pending account when OTP delivery is unavailable
  if (!otpProvider.isChannelConfigured(channel)) {
    return {
      httpStatus: 503,
      body: {
        error: 'Verification code delivery is currently unavailable on the server. Please try again later.',
        code: 'OTP_PROVIDER_NOT_CONFIGURED',
        channel,
        retryable: true,
      },
    };
  }

  try {
    return await withRegistrationConcurrencyGuard(
      [`astro:mobile:${mobileNumber}`, `astro:email:${email}`],
      async () => {
        const [existingEmail, existingMobile] = await Promise.all([
          store.findCustomerByEmail(email),
          store.findCustomerByMobile(mobileNumber),
        ]);

        // Reclaim stale unverified pending accounts older than 24 hours to prevent squatting
        const staleCandidates = new Map<string, IAstrologyCustomer>();
        if (existingEmail && isStaleUnverifiedPending(existingEmail, now)) {
          staleCandidates.set(existingEmail.customer_id, existingEmail);
        }
        if (existingMobile && isStaleUnverifiedPending(existingMobile, now)) {
          staleCandidates.set(existingMobile.customer_id, existingMobile);
        }

        const activeOrFreshConflict =
          (existingEmail && !staleCandidates.has(existingEmail.customer_id)) ||
          (existingMobile && !staleCandidates.has(existingMobile.customer_id));

        if (activeOrFreshConflict) {
          // Uniform anti-enumeration conflict: never reveals which field matched or whether
          // the account is active vs pending, and NEVER overwrites an existing account's password.
          return {
            httpStatus: 409,
            body: {
              error:
                'Unable to complete registration with the provided details. If you already started registration, use Resend OTP to verify your account, or sign in / reset your password.',
              code: 'REGISTRATION_CONFLICT',
              canResumeVerification: true,
            },
          };
        }

        // Clean up any stale (>24h) unverified pending records before creating fresh registration
        for (const staleId of staleCandidates.keys()) {
          await store.deleteOtpsForCustomer(staleId);
          await store.deleteCustomerById(staleId);
        }

        const { hash: passwordHash, salt: passwordSalt } = hashPassword(password as string);
        const isoNow = now.toISOString();
        const customerId = `astro_cust_${now.getTime()}_${crypto.randomBytes(4).toString('hex')}`;

        const newCustomer: IAstrologyCustomer = {
          customer_id: customerId,
          full_name: fullName,
          email,
          mobile_number: mobileNumber,
          country,
          state,
          city,
          complete_address: null,
          postal_code: null,
          profile_photo_url: null,
          gender: null,
          date_of_birth: null,
          marital_status: null,
          occupation: null,
          birth_date: null,
          birth_time: null,
          birth_country: null,
          birth_state: null,
          birth_city: null,
          birth_place: null,
          birth_latitude: null,
          birth_longitude: null,
          birth_timezone: null,
          birth_timezone_offset: null,
          moon_sign_rashi: null,
          nakshatra: null,
          ascendant_lagna: null,
          kundli_status: 'PENDING',
          kundli_calculated_at: null,
          saved_addresses: [],
          wallet_balance: 0,
          password_hash: passwordHash,
          password_salt: passwordSalt,
          account_status: 'pending_verification',
          email_verified: false,
          mobile_verified: false,
          profile_completion_status: 'incomplete',
          profile_completion_percent: 25,
          legacy_link_status: 'none',
          verified_legacy_customer_id: null,
          legacy_linked_at: null,
          created_at: isoNow,
          updated_at: isoNow,
          last_login_at: null,
        };

        const created = await store.createCustomer(newCustomer);

        // Generate and persist hashed registration OTP (NEVER exposed in response or logs)
        const destination = channel === 'email' ? email : mobileNumber;
        const otpCode = generateSixDigitOtp();
        const { hash: otpHash, salt: otpSalt } = hashOtp(otpCode);
        const otpId = `aotp_${now.getTime()}_${crypto.randomBytes(6).toString('hex')}`;
        const expiresAt = new Date(now.getTime() + ASTRO_OTP_TTL_MS);

        await store.invalidateActiveOtps(destination, 'registration', now);
        await store.createOtp({
          otp_id: otpId,
          customer_id: created.customer_id,
          destination,
          channel,
          otp_hash: otpHash,
          otp_salt: otpSalt,
          purpose: 'registration',
          expires_at: expiresAt,
          attempts: 0,
          max_attempts: ASTRO_OTP_MAX_ATTEMPTS,
          resend_count: 0,
          verified_at: null,
          invalidated_at: null,
          created_at: now,
        });

        const delivery = await otpProvider.sendOtp({
          destination,
          channel,
          otpCode,
          purpose: 'registration',
          expiresInMinutes: Math.floor(ASTRO_OTP_TTL_MS / 60_000),
          customerName: fullName,
        });

        if (!delivery.delivered) {
          // Atomic recovery rollback: remove the newly created unverified customer & OTP
          // so the customer is never stuck in a duplicate-registration dead end.
          await store.deleteOtpById(otpId);
          await store.deleteCustomerById(created.customer_id);

          if (delivery.status === 'LOCAL_MODE_REJECTED_IN_PRODUCTION') {
            return {
              httpStatus: 503,
              body: {
                error:
                  'Local OTP mode is not allowed in production. Please configure a real Email or SMS OTP provider.',
                code: 'LOCAL_OTP_FORBIDDEN_IN_PRODUCTION',
                channel,
                retryable: false,
              },
            };
          }

          if (delivery.status === 'PROVIDER_NOT_CONFIGURED') {
            return {
              httpStatus: 503,
              body: {
                error:
                  'Verification code delivery is currently unavailable on the server. Please try again later.',
                code: 'OTP_PROVIDER_NOT_CONFIGURED',
                channel,
                retryable: true,
              },
            };
          }

          return {
            httpStatus: 502,
            body: {
              error: 'Unable to deliver verification OTP right now. Please try registering again shortly.',
              code: 'OTP_DELIVERY_FAILED',
              channel,
              retryable: true,
            },
          };
        }

        const devOtp = buildLocalDevOtpNotice(delivery, channel);

        // Account is created in `pending_verification`; NO session cookie is issued yet.
        return {
          httpStatus: 201,
          body: {
            success: true,
            verificationRequired: true,
            verificationPolicy: 'single_primary_channel',
            channel,
            maskedDestination: maskDestination(channel, destination),
            expiresInSeconds: Math.floor(ASTRO_OTP_TTL_MS / 1000),
            message: devOtp
              ? `Account created. Enter the local development ${channel === 'email' ? 'Email' : 'Mobile SMS'} OTP shown below to verify your account before signing in.`
              : 'Account created. Please enter the 6-digit verification code sent to complete verification before signing in.',
            customer: serializeSafeAstrologyCustomer(created),
            ...(devOtp ? { devOtp } : {}),
          },
        };
      }
    );
  } catch (err: unknown) {
    const mongoErr = err as { code?: number | string; status?: number };
    if (mongoErr?.code === 11000 || mongoErr?.status === 409 || mongoErr?.code === 'CONCURRENT_REGISTRATION') {
      return {
        httpStatus: 409,
        body: {
          error:
            'Unable to complete registration with the provided details. If you already started registration, use Resend OTP to verify your account, or sign in / reset your password.',
          code: 'REGISTRATION_CONFLICT',
          canResumeVerification: true,
        },
      };
    }
    throw err;
  }
}

// ============================================================================
// 2. Verify OTP (Registration / Mobile / Email Verification)
// ============================================================================
export async function verifyAstrologyOtp(
  input: Record<string, unknown>,
  deps: AstrologyAuthServiceDeps = {}
): Promise<AstrologyAuthServiceResult> {
  const store = deps.store || mongoAstrologyCustomerAuthStore;
  const now = deps.getNow ? deps.getNow() : new Date();

  const resolved = resolveIdentifier(input);
  if (!resolved) {
    return {
      httpStatus: 400,
      body: {
        error: 'Please provide a valid registered mobile number or email address.',
        code: 'INVALID_DESTINATION',
      },
    };
  }

  const otpCode = normalizeOtpCode(input.otp ?? input.code);
  if (!otpCode) {
    return {
      httpStatus: 400,
      body: { error: 'Please enter a valid 6-digit verification code.', code: 'INVALID_OTP_FORMAT' },
    };
  }

  const purpose = normalizeOtpPurpose(input.purpose, 'registration');
  if (purpose === 'password_reset') {
    return {
      httpStatus: 400,
      body: {
        error: 'Password reset codes must be submitted through the reset-password endpoint.',
        code: 'INVALID_OTP_PURPOSE',
      },
    };
  }

  const latestOtp = await store.findLatestActiveOtp(resolved.value, purpose);
  if (!latestOtp || latestOtp.verified_at || latestOtp.invalidated_at) {
    return {
      httpStatus: 400,
      body: {
        error: 'Verification code is invalid, expired, or already used. Please request a new code.',
        code: 'OTP_INVALID_OR_USED',
      },
    };
  }

  if (new Date(latestOtp.expires_at).getTime() <= now.getTime()) {
    await store.invalidateActiveOtps(resolved.value, purpose, now);
    return {
      httpStatus: 400,
      body: {
        error: 'Verification code has expired. Please request a new code.',
        code: 'OTP_EXPIRED',
      },
    };
  }

  if (latestOtp.attempts >= latestOtp.max_attempts) {
    await store.invalidateActiveOtps(resolved.value, purpose, now);
    return {
      httpStatus: 429,
      body: {
        error: 'Maximum verification attempts exceeded. Please request a new verification code.',
        code: 'OTP_MAX_ATTEMPTS_EXCEEDED',
      },
    };
  }

  const matches = verifyOtpHash(otpCode, latestOtp.otp_hash, latestOtp.otp_salt);
  if (!matches) {
    const updatedAttempts = await store.incrementOtpAttempts(latestOtp.otp_id);
    if (updatedAttempts >= latestOtp.max_attempts) {
      await store.invalidateActiveOtps(resolved.value, purpose, now);
      return {
        httpStatus: 429,
        body: {
          error: 'Maximum verification attempts exceeded. Please request a new verification code.',
          code: 'OTP_MAX_ATTEMPTS_EXCEEDED',
        },
      };
    }
    const remaining = Math.max(0, latestOtp.max_attempts - updatedAttempts);
    return {
      httpStatus: 400,
      body: {
        error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        code: 'OTP_INVALID',
      },
    };
  }

  // Atomic single-use consumption prevents OTP replay/reuse
  const consumed = await store.markOtpVerified(latestOtp.otp_id, now);
  if (!consumed) {
    return {
      httpStatus: 400,
      body: {
        error: 'Verification code has already been used. Please request a new code.',
        code: 'OTP_ALREADY_USED',
      },
    };
  }

  const customer = latestOtp.customer_id
    ? await store.findCustomerById(latestOtp.customer_id)
    : resolved.channel === 'email'
      ? await store.findCustomerByEmail(resolved.value)
      : await store.findCustomerByMobile(resolved.value);

  if (!customer) {
    return {
      httpStatus: 400,
      body: { error: 'Verification could not be completed.', code: 'VERIFICATION_FAILED' },
    };
  }

  const isoNow = now.toISOString();
  const patch: Partial<Pick<IAstrologyCustomer, 'email_verified' | 'mobile_verified' | 'account_status' | 'updated_at'>> = {
    updated_at: isoNow,
  };

  // Mark ONLY the actually verified channel — NEVER auto-verify the other channel
  if (latestOtp.channel === 'mobile') {
    patch.mobile_verified = true;
  } else {
    patch.email_verified = true;
  }

  if (customer.account_status === 'pending_verification') {
    patch.account_status = 'active';
  }

  const updated = await store.updateCustomerVerification(customer.customer_id, patch);

  if (
    patch.account_status === 'active' &&
    latestOtp.channel === 'email' &&
    customer.email &&
    smtpEmailService.isConfigured()
  ) {
    void sendCustomerWelcomeEmail({
      to: customer.email,
      customerName: customer.full_name,
      idempotencyKey: `cust_welcome:${customer.customer_id}`,
    }).catch(() => {
      // Non-blocking: safe failure already logged inside smtpEmailService
    });
  }

  return {
    httpStatus: 200,
    body: {
      success: true,
      verified: true,
      channel: latestOtp.channel,
      account_status: updated?.account_status ?? 'active',
      mobile_verified: Boolean(updated?.mobile_verified),
      email_verified: Boolean(updated?.email_verified),
      message: 'Verification successful. You can now sign in to your Astrology Customer account.',
    },
  };
}

// ============================================================================
// 3. Resend OTP (Enforces Cooldown, Resend Limits, Anti-Enumeration, Recovery)
// ============================================================================
export async function resendAstrologyOtp(
  input: Record<string, unknown>,
  deps: AstrologyAuthServiceDeps = {}
): Promise<AstrologyAuthServiceResult> {
  const store = deps.store || mongoAstrologyCustomerAuthStore;
  const otpProvider = deps.otpDeliveryProvider || defaultAstrologyOtpDeliveryProvider;
  const now = deps.getNow ? deps.getNow() : new Date();

  const resolved = resolveIdentifier(input);
  if (!resolved) {
    return {
      httpStatus: 400,
      body: {
        error: 'Please enter a valid 10-digit mobile number or email address.',
        code: 'INVALID_DESTINATION',
      },
    };
  }

  const purpose = normalizeOtpPurpose(input.purpose, 'registration');
  const requestedChannel: AstrologyOtpChannel =
    input.channel === 'email' || input.channel === 'mobile'
      ? input.channel
      : resolved.channel;

  if (otpProvider.isLocalModeRejectedInProduction?.()) {
    return {
      httpStatus: 503,
      body: {
        error:
          'Local OTP mode is not allowed in production. Please configure a real Email or SMS OTP provider.',
        code: 'LOCAL_OTP_FORBIDDEN_IN_PRODUCTION',
        channel: requestedChannel,
      },
    };
  }

  if (!otpProvider.isChannelConfigured(requestedChannel)) {
    return {
      httpStatus: 503,
      body: {
        error: 'Verification code delivery is currently unavailable on the server. Please try again later.',
        code: 'OTP_PROVIDER_NOT_CONFIGURED',
        channel: requestedChannel,
      },
    };
  }

  // Enforce resend cooldown & window limits BEFORE revealing account state
  const latestAny = await store.findLatestOtpForDestination(resolved.value, purpose);
  if (latestAny) {
    const elapsedMs = now.getTime() - new Date(latestAny.created_at).getTime();
    if (elapsedMs < ASTRO_OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.max(1, Math.ceil((ASTRO_OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000));
      return {
        httpStatus: 429,
        body: {
          error: `Please wait ${waitSeconds} seconds before requesting another verification code.`,
          code: 'OTP_RESEND_COOLDOWN',
          retryAfterSeconds: waitSeconds,
        },
      };
    }
  }

  const windowStart = new Date(now.getTime() - ASTRO_OTP_RESEND_WINDOW_MS);
  const recentCount = await store.countRecentOtps(resolved.value, purpose, windowStart);
  if (recentCount >= ASTRO_OTP_MAX_SENDS_PER_WINDOW) {
    return {
      httpStatus: 429,
      body: {
        error: 'Maximum OTP resend limit reached. Please wait 15 minutes before trying again.',
        code: 'OTP_RESEND_LIMIT_EXCEEDED',
      },
    };
  }

  const customer =
    resolved.channel === 'email'
      ? await store.findCustomerByEmail(resolved.value)
      : await store.findCustomerByMobile(resolved.value);

  const uniformResponse: AstrologyAuthServiceResult = {
    httpStatus: 200,
    body: {
      success: true,
      expiresInSeconds: Math.floor(ASTRO_OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(ASTRO_OTP_RESEND_COOLDOWN_MS / 1000),
      message:
        'If an eligible Astrology Customer account exists, a verification code has been dispatched.',
    },
  };

  if (!customer) {
    return uniformResponse;
  }

  // Determine eligibility without leaking account status
  if (customer.account_status === 'suspended' || customer.account_status === 'deactivated') {
    return uniformResponse;
  }
  if (purpose === 'registration' && customer.account_status !== 'pending_verification') {
    return uniformResponse;
  }
  if (purpose === 'email_verification' && customer.email_verified) {
    return uniformResponse;
  }
  if (purpose === 'mobile_verification' && customer.mobile_verified) {
    return uniformResponse;
  }

  const actualDestination = requestedChannel === 'email' ? customer.email : customer.mobile_number;

  // Also check cooldown/window on the customer's actual target destination (if user submitted email to resend to mobile)
  if (actualDestination !== resolved.value) {
    const destLatest = await store.findLatestOtpForDestination(actualDestination, purpose);
    if (destLatest) {
      const elapsedMs = now.getTime() - new Date(destLatest.created_at).getTime();
      if (elapsedMs < ASTRO_OTP_RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.max(1, Math.ceil((ASTRO_OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000));
        return {
          httpStatus: 429,
          body: {
            error: `Please wait ${waitSeconds} seconds before requesting another verification code.`,
            code: 'OTP_RESEND_COOLDOWN',
            retryAfterSeconds: waitSeconds,
          },
        };
      }
    }
    const destCount = await store.countRecentOtps(actualDestination, purpose, windowStart);
    if (destCount >= ASTRO_OTP_MAX_SENDS_PER_WINDOW) {
      return {
        httpStatus: 429,
        body: {
          error: 'Maximum OTP resend limit reached. Please wait 15 minutes before trying again.',
          code: 'OTP_RESEND_LIMIT_EXCEEDED',
        },
      };
    }
  }

  await store.invalidateActiveOtps(actualDestination, purpose, now);

  const otpCode = generateSixDigitOtp();
  const { hash: otpHash, salt: otpSalt } = hashOtp(otpCode);
  const otpId = `aotp_${now.getTime()}_${crypto.randomBytes(6).toString('hex')}`;
  const expiresAt = new Date(now.getTime() + ASTRO_OTP_TTL_MS);

  await store.createOtp({
    otp_id: otpId,
    customer_id: customer.customer_id,
    destination: actualDestination,
    channel: requestedChannel,
    otp_hash: otpHash,
    otp_salt: otpSalt,
    purpose,
    expires_at: expiresAt,
    attempts: 0,
    max_attempts: ASTRO_OTP_MAX_ATTEMPTS,
    resend_count: recentCount,
    verified_at: null,
    invalidated_at: null,
    created_at: now,
  });

  const delivery = await otpProvider.sendOtp({
    destination: actualDestination,
    channel: requestedChannel,
    otpCode,
    purpose,
    expiresInMinutes: Math.floor(ASTRO_OTP_TTL_MS / 60_000),
    customerName: customer.full_name,
  });

  if (!delivery.delivered) {
    await store.deleteOtpById(otpId);
    if (delivery.status === 'LOCAL_MODE_REJECTED_IN_PRODUCTION') {
      return {
        httpStatus: 503,
        body: {
          error:
            'Local OTP mode is not allowed in production. Please configure a real Email or SMS OTP provider.',
          code: 'LOCAL_OTP_FORBIDDEN_IN_PRODUCTION',
        },
      };
    }
    return {
      httpStatus: delivery.status === 'PROVIDER_NOT_CONFIGURED' ? 503 : 502,
      body: {
        error: 'Unable to deliver verification code right now. Please try again shortly.',
        code: delivery.status === 'PROVIDER_NOT_CONFIGURED' ? 'OTP_PROVIDER_NOT_CONFIGURED' : 'OTP_DELIVERY_FAILED',
      },
    };
  }

  const devOtp = buildLocalDevOtpNotice(delivery, requestedChannel);
  if (devOtp) {
    return {
      httpStatus: 200,
      body: {
        ...uniformResponse.body,
        devOtp,
      },
    };
  }

  return uniformResponse;
}

// ============================================================================
// 4. Login Astrology Customer (Mobile or Email + Password -> Dedicated Session)
// ============================================================================
export async function loginAstrologyCustomer(
  input: Record<string, unknown>,
  meta: { userAgent?: string | null; ipAddress?: string | null } = {},
  deps: AstrologyAuthServiceDeps = {}
): Promise<AstrologyAuthServiceResult> {
  const store = deps.store || mongoAstrologyCustomerAuthStore;
  const now = deps.getNow ? deps.getNow() : new Date();

  const resolved = resolveIdentifier(input);
  const password = typeof input.password === 'string' ? input.password : '';

  if (!resolved || !password) {
    return {
      httpStatus: 400,
      body: {
        error: 'Valid mobile number or email and password are required.',
        code: 'MISSING_CREDENTIALS',
      },
    };
  }

  const customer =
    resolved.channel === 'email'
      ? await store.findCustomerByEmail(resolved.value)
      : await store.findCustomerByMobile(resolved.value);

  if (!customer || !customer.password_hash || !customer.password_salt) {
    // Run dummy scrypt verification to reduce timing differences
    verifyPassword(password, DUMMY_PASSWORD_CRED.hash, DUMMY_PASSWORD_CRED.salt);
    return {
      httpStatus: 401,
      body: { error: 'Invalid mobile/email or password.', code: 'INVALID_CREDENTIALS' },
    };
  }

  const passwordValid = verifyPassword(password, customer.password_hash, customer.password_salt);
  if (!passwordValid) {
    return {
      httpStatus: 401,
      body: { error: 'Invalid mobile/email or password.', code: 'INVALID_CREDENTIALS' },
    };
  }

  // Enforce verification policy AFTER confirming valid credentials
  if (customer.account_status === 'pending_verification' || !isAstrologyCustomerVerified(customer)) {
    return {
      httpStatus: 403,
      body: {
        error: 'Please verify your account with the 6-digit OTP before signing in.',
        code: 'ACCOUNT_NOT_VERIFIED',
        verificationRequired: true,
      },
    };
  }

  if (customer.account_status !== 'active') {
    return {
      httpStatus: 403,
      body: {
        error: 'Your Astrology Customer account is currently suspended or inactive.',
        code: 'ACCOUNT_INACTIVE',
      },
    };
  }

  const rawToken = generateAstrologySessionToken();
  const tokenHash = hashAstrologySessionToken(rawToken);
  const sessionId = generateAstrologySessionId();
  const expiresAt = new Date(now.getTime() + ASTROLOGY_SESSION_TTL_MS);
  const isoNow = now.toISOString();

  await store.createSession({
    session_id: sessionId,
    customer_id: customer.customer_id,
    token_hash: tokenHash,
    expires_at: expiresAt,
    created_at: now,
    last_activity_at: now,
    revoked_at: null,
    user_agent: meta.userAgent ? String(meta.userAgent).slice(0, 300) : null,
    ip_address: meta.ipAddress ? String(meta.ipAddress).slice(0, 100) : null,
  });

  await store.updateCustomerLastLogin(customer.customer_id, isoNow);

  const refreshedCustomer: IAstrologyCustomer = {
    ...customer,
    last_login_at: isoNow,
    updated_at: isoNow,
  };

  return {
    httpStatus: 200,
    sessionToken: rawToken,
    body: {
      success: true,
      authenticated: true,
      expiresAt: expiresAt.toISOString(),
      customer: serializeSafeAstrologyCustomer(refreshedCustomer),
    },
  };
}

// ============================================================================
// 5. Forgot Password (OTP-based Password Reset Request — Anti-Enumeration)
// ============================================================================
export async function forgotAstrologyPassword(
  input: Record<string, unknown>,
  deps: AstrologyAuthServiceDeps = {}
): Promise<AstrologyAuthServiceResult> {
  const store = deps.store || mongoAstrologyCustomerAuthStore;
  const otpProvider = deps.otpDeliveryProvider || defaultAstrologyOtpDeliveryProvider;
  const now = deps.getNow ? deps.getNow() : new Date();

  const resolved = resolveIdentifier(input);
  if (!resolved) {
    return {
      httpStatus: 400,
      body: {
        error: 'Please enter a valid 10-digit mobile number or email address.',
        code: 'INVALID_IDENTIFIER',
      },
    };
  }

  const channel: AstrologyOtpChannel =
    input.channel === 'email' || input.channel === 'mobile'
      ? input.channel
      : resolved.channel;

  if (otpProvider.isLocalModeRejectedInProduction?.()) {
    return {
      httpStatus: 503,
      body: {
        error:
          'Local OTP mode is not allowed in production. Please configure a real Email or SMS OTP provider.',
        code: 'LOCAL_OTP_FORBIDDEN_IN_PRODUCTION',
        channel,
      },
    };
  }

  if (!otpProvider.isChannelConfigured(channel)) {
    return {
      httpStatus: 503,
      body: {
        error: 'Password reset code delivery is currently unavailable on the server. Please try again later.',
        code: 'OTP_PROVIDER_NOT_CONFIGURED',
        channel,
      },
    };
  }

  const latestAny = await store.findLatestOtpForDestination(resolved.value, 'password_reset');
  if (latestAny) {
    const elapsedMs = now.getTime() - new Date(latestAny.created_at).getTime();
    if (elapsedMs < ASTRO_OTP_RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.max(1, Math.ceil((ASTRO_OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000));
      return {
        httpStatus: 429,
        body: {
          error: `Please wait ${waitSeconds} seconds before requesting another password reset code.`,
          code: 'OTP_RESEND_COOLDOWN',
          retryAfterSeconds: waitSeconds,
        },
      };
    }
  }

  const windowStart = new Date(now.getTime() - ASTRO_OTP_RESEND_WINDOW_MS);
  const recentCount = await store.countRecentOtps(resolved.value, 'password_reset', windowStart);
  if (recentCount >= ASTRO_OTP_MAX_SENDS_PER_WINDOW) {
    return {
      httpStatus: 429,
      body: {
        error: 'Too many password reset requests. Please wait 15 minutes before trying again.',
        code: 'OTP_RESEND_LIMIT_EXCEEDED',
      },
    };
  }

  const uniformResponse: AstrologyAuthServiceResult = {
    httpStatus: 200,
    body: {
      success: true,
      expiresInSeconds: Math.floor(ASTRO_OTP_TTL_MS / 1000),
      cooldownSeconds: Math.floor(ASTRO_OTP_RESEND_COOLDOWN_MS / 1000),
      message:
        'If an Astrology Customer account matches that mobile number or email, a 6-digit password reset code has been sent.',
    },
  };

  const customer =
    resolved.channel === 'email'
      ? await store.findCustomerByEmail(resolved.value)
      : await store.findCustomerByMobile(resolved.value);

  if (!customer || customer.account_status === 'suspended' || customer.account_status === 'deactivated') {
    return uniformResponse;
  }

  const targetDestination = channel === 'email' ? customer.email : customer.mobile_number;
  await store.invalidateActiveOtps(targetDestination, 'password_reset', now);

  const otpCode = generateSixDigitOtp();
  const { hash: otpHash, salt: otpSalt } = hashOtp(otpCode);
  const otpId = `aotp_${now.getTime()}_${crypto.randomBytes(6).toString('hex')}`;
  const expiresAt = new Date(now.getTime() + ASTRO_OTP_TTL_MS);

  await store.createOtp({
    otp_id: otpId,
    customer_id: customer.customer_id,
    destination: targetDestination,
    channel,
    otp_hash: otpHash,
    otp_salt: otpSalt,
    purpose: 'password_reset',
    expires_at: expiresAt,
    attempts: 0,
    max_attempts: ASTRO_OTP_MAX_ATTEMPTS,
    resend_count: recentCount,
    verified_at: null,
    invalidated_at: null,
    created_at: now,
  });

  const delivery = await otpProvider.sendOtp({
    destination: targetDestination,
    channel,
    otpCode,
    purpose: 'password_reset',
    expiresInMinutes: Math.floor(ASTRO_OTP_TTL_MS / 60_000),
    customerName: customer.full_name,
  });

  if (!delivery.delivered) {
    await store.deleteOtpById(otpId);
    if (delivery.status === 'LOCAL_MODE_REJECTED_IN_PRODUCTION') {
      return {
        httpStatus: 503,
        body: {
          error:
            'Local OTP mode is not allowed in production. Please configure a real Email or SMS OTP provider.',
          code: 'LOCAL_OTP_FORBIDDEN_IN_PRODUCTION',
        },
      };
    }
    return {
      httpStatus: delivery.status === 'PROVIDER_NOT_CONFIGURED' ? 503 : 502,
      body: {
        error: 'Unable to send password reset code right now. Please try again shortly.',
        code: delivery.status === 'PROVIDER_NOT_CONFIGURED' ? 'OTP_PROVIDER_NOT_CONFIGURED' : 'OTP_DELIVERY_FAILED',
      },
    };
  }

  const devOtp = buildLocalDevOtpNotice(delivery, channel);
  if (devOtp) {
    return {
      httpStatus: 200,
      body: {
        ...uniformResponse.body,
        devOtp,
      },
    };
  }

  return uniformResponse;
}

// ============================================================================
// 6. Reset Password (Verifies OTP, Updates Password, Revokes ALL Old Sessions)
// ============================================================================
export async function resetAstrologyPassword(
  input: Record<string, unknown>,
  deps: AstrologyAuthServiceDeps = {}
): Promise<AstrologyAuthServiceResult> {
  const store = deps.store || mongoAstrologyCustomerAuthStore;
  const now = deps.getNow ? deps.getNow() : new Date();

  const resolved = resolveIdentifier(input);
  if (!resolved) {
    return {
      httpStatus: 400,
      body: {
        error: 'Please enter a valid 10-digit mobile number or email address.',
        code: 'INVALID_IDENTIFIER',
      },
    };
  }

  const otpCode = normalizeOtpCode(input.otp ?? input.code);
  if (!otpCode) {
    return {
      httpStatus: 400,
      body: { error: 'Please enter a valid 6-digit password reset code.', code: 'INVALID_OTP_FORMAT' },
    };
  }

  const newPassword = input.new_password ?? input.newPassword ?? input.password;
  const confirmPassword = input.confirm_password ?? input.confirmPassword;

  const pwdCheck = validatePasswordStrength(newPassword);
  if (!pwdCheck.valid) {
    return {
      httpStatus: 400,
      body: { error: pwdCheck.error, code: 'WEAK_PASSWORD' },
    };
  }

  if (typeof confirmPassword !== 'string' || confirmPassword !== newPassword) {
    return {
      httpStatus: 400,
      body: { error: 'New Password and Confirm Password must match.', code: 'PASSWORD_MISMATCH' },
    };
  }

  const latestOtp = await store.findLatestActiveOtp(resolved.value, 'password_reset');
  if (!latestOtp || latestOtp.verified_at || latestOtp.invalidated_at) {
    return {
      httpStatus: 400,
      body: {
        error: 'Password reset code is invalid, expired, or already used.',
        code: 'OTP_INVALID_OR_USED',
      },
    };
  }

  if (new Date(latestOtp.expires_at).getTime() <= now.getTime()) {
    await store.invalidateActiveOtps(resolved.value, 'password_reset', now);
    return {
      httpStatus: 400,
      body: {
        error: 'Password reset code has expired. Please request a new code.',
        code: 'OTP_EXPIRED',
      },
    };
  }

  if (latestOtp.attempts >= latestOtp.max_attempts) {
    await store.invalidateActiveOtps(resolved.value, 'password_reset', now);
    return {
      httpStatus: 429,
      body: {
        error: 'Maximum password reset attempts exceeded. Please request a new code.',
        code: 'OTP_MAX_ATTEMPTS_EXCEEDED',
      },
    };
  }

  const matches = verifyOtpHash(otpCode, latestOtp.otp_hash, latestOtp.otp_salt);
  if (!matches) {
    const attempts = await store.incrementOtpAttempts(latestOtp.otp_id);
    if (attempts >= latestOtp.max_attempts) {
      await store.invalidateActiveOtps(resolved.value, 'password_reset', now);
      return {
        httpStatus: 429,
        body: {
          error: 'Maximum password reset attempts exceeded. Please request a new code.',
          code: 'OTP_MAX_ATTEMPTS_EXCEEDED',
        },
      };
    }
    const remaining = Math.max(0, latestOtp.max_attempts - attempts);
    return {
      httpStatus: 400,
      body: {
        error: `Invalid password reset code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        code: 'OTP_INVALID',
      },
    };
  }

  const consumed = await store.markOtpVerified(latestOtp.otp_id, now);
  if (!consumed) {
    return {
      httpStatus: 400,
      body: { error: 'Password reset code has already been used.', code: 'OTP_ALREADY_USED' },
    };
  }

  const customer = latestOtp.customer_id
    ? await store.findCustomerById(latestOtp.customer_id)
    : resolved.channel === 'email'
      ? await store.findCustomerByEmail(resolved.value)
      : await store.findCustomerByMobile(resolved.value);

  if (!customer) {
    return {
      httpStatus: 400,
      body: { error: 'Unable to reset password for this account.', code: 'RESET_FAILED' },
    };
  }

  const { hash: newHash, salt: newSalt } = hashPassword(newPassword as string);
  const isoNow = now.toISOString();
  await store.updateCustomerPassword(customer.customer_id, newHash, newSalt, isoNow);

  // Revoke ALL existing Astrology Customer sessions for this account immediately
  // (does NOT affect Matrimonial, Astrologer Portal, or Admin sessions)
  await store.revokeAllSessionsForCustomer(customer.customer_id, now);

  if (customer.email && smtpEmailService.isConfigured()) {
    void sendPasswordChangedEmail({
      to: customer.email,
      recipientName: customer.full_name,
      accountTypeLabel: 'AstroMilaan Customer',
    }).catch(() => {
      // Non-blocking: safe failure already logged inside smtpEmailService
    });
  }

  return {
    httpStatus: 200,
    body: {
      success: true,
      message: 'Your password has been reset and all previous Astrology sessions have been signed out. Please log in with your new password.',
    },
  };
}

export type { SafeAstrologyCustomer };
