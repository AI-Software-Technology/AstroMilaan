/**
 * ASTRO MILAAN — Dedicated Astrology Customer Authentication & Session Middleware
 *
 * Strict isolation guarantees:
 * - Reads ONLY the dedicated HttpOnly cookie `astro_customer_session`.
 * - NEVER reads `customer_session`, `admin_session`, Bearer headers, query params, or request body IDs.
 * - Stores ONLY SHA-256 hashes of session tokens in `astrology_customer_sessions`.
 * - Enforces session expiry, revocation (`revoked_at`), active status, and OTP verification status.
 * - Cannot authenticate Matrimonial Customers, Astrologers, or Admins.
 */
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import {
  AstrologyCustomerModel,
  AstrologyCustomerSessionModel,
  type AstrologyCustomerAccountStatus,
  type AstrologyLegacyLinkStatus,
  type AstrologyProfileCompletionStatus,
  type IAstrologyCustomer,
  type IAstrologyCustomerSession,
} from '../db/models';

export const ASTROLOGY_SESSION_COOKIE_NAME = 'astro_customer_session';
export const ASTROLOGY_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface SafeAstrologyCustomer {
  customer_id: string;
  full_name: string;
  email: string;
  mobile_number: string;
  // Current Location
  country: string;
  state: string;
  city: string;
  complete_address: string | null;
  postal_code: string | null;
  // Personal Information
  profile_photo_url: string | null;
  gender: 'Male' | 'Female' | 'Other' | null;
  date_of_birth: string | null;
  marital_status: string | null;
  occupation: string | null;
  // Birth Details
  birth_date: string | null;
  birth_time: string | null;
  birth_country: string | null;
  birth_state: string | null;
  birth_city: string | null;
  birth_place: string | null;
  birth_latitude: number | null;
  birth_longitude: number | null;
  birth_timezone: string | null;
  moon_sign_rashi: string | null;
  nakshatra: string | null;
  ascendant_lagna: string | null;
  kundli_status: 'CALCULATED' | 'PENDING';
  // Wallet & Addresses
  wallet_balance: number;
  saved_address_count: number;
  // Account & Verification
  account_status: AstrologyCustomerAccountStatus;
  email_verified: boolean;
  mobile_verified: boolean;
  profile_completion_status: AstrologyProfileCompletionStatus;
  profile_completion_percent: number;
  legacy_link_status: AstrologyLegacyLinkStatus;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface AuthenticatedAstrologyCustomerRequest extends Request {
  astrologyCustomer?: SafeAstrologyCustomer;
  astrologySessionId?: string;
  astrologySessionTokenHash?: string;
}

export interface AstrologyAuthMiddlewareStore {
  findActiveSessionByTokenHash: (tokenHash: string, now: Date) => Promise<IAstrologyCustomerSession | null>;
  findCustomerById: (customerId: string) => Promise<IAstrologyCustomer | null>;
  touchSessionActivity: (sessionId: string, now: Date) => Promise<void>;
}

/**
 * Approved Verification Policy:
 * Single Primary Channel Verification — an Astrology Customer must have at least one
 * server-verified channel (`mobile_verified` OR `email_verified`) before account activation
 * and login are permitted. Both channels are never auto-marked; each flag is set only after
 * its own server-side OTP verification succeeds.
 */
export function isAstrologyCustomerVerified(customer: Pick<IAstrologyCustomer, 'mobile_verified' | 'email_verified'>): boolean {
  return Boolean(customer.mobile_verified || customer.email_verified);
}

/**
 * Safely serializes an Astrology Customer record for API responses.
 * Explicitly allowlists non-secret fields — NEVER exposes password_hash, password_salt,
 * session tokens, verified_legacy_customer_id internals, or OTP hashes.
 */
export function serializeSafeAstrologyCustomer(doc: IAstrologyCustomer): SafeAstrologyCustomer {
  return {
    customer_id: doc.customer_id,
    full_name: doc.full_name,
    email: doc.email,
    mobile_number: doc.mobile_number,
    country: doc.country,
    state: doc.state,
    city: doc.city,
    complete_address: doc.complete_address ?? null,
    postal_code: doc.postal_code ?? null,
    profile_photo_url: doc.profile_photo_url ?? null,
    gender: doc.gender ?? null,
    date_of_birth: doc.date_of_birth ?? null,
    marital_status: doc.marital_status ?? null,
    occupation: doc.occupation ?? null,
    birth_date: doc.birth_date ?? doc.date_of_birth ?? null,
    birth_time: doc.birth_time ?? null,
    birth_country: doc.birth_country ?? null,
    birth_state: doc.birth_state ?? null,
    birth_city: doc.birth_city ?? null,
    birth_place: doc.birth_place ?? null,
    birth_latitude: typeof doc.birth_latitude === 'number' ? doc.birth_latitude : null,
    birth_longitude: typeof doc.birth_longitude === 'number' ? doc.birth_longitude : null,
    birth_timezone: doc.birth_timezone ?? null,
    moon_sign_rashi: doc.moon_sign_rashi ?? null,
    nakshatra: doc.nakshatra ?? null,
    ascendant_lagna: doc.ascendant_lagna ?? null,
    kundli_status: doc.kundli_status === 'CALCULATED' && doc.moon_sign_rashi ? 'CALCULATED' : 'PENDING',
    wallet_balance: Math.max(0, Number(doc.wallet_balance) || 0),
    saved_address_count: Array.isArray(doc.saved_addresses) ? doc.saved_addresses.length : 0,
    account_status: doc.account_status,
    email_verified: Boolean(doc.email_verified),
    mobile_verified: Boolean(doc.mobile_verified),
    profile_completion_status: doc.profile_completion_status || 'incomplete',
    profile_completion_percent: Math.max(0, Math.min(100, Number(doc.profile_completion_percent) || 0)),
    legacy_link_status: doc.legacy_link_status || 'none',
    created_at: doc.created_at,
    updated_at: doc.updated_at,
    last_login_at: doc.last_login_at ?? null,
  };
}

export function generateAstrologySessionToken(): string {
  return `astro_cust_${crypto.randomBytes(32).toString('hex')}`;
}

export function generateAstrologySessionId(): string {
  return `asess_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
}

export function hashAstrologySessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

/**
 * Extracts ONLY the dedicated `astro_customer_session` cookie from the Cookie header.
 * Ignores `customer_session`, `admin_session`, Authorization headers, query params, and body fields.
 */
export function extractAstrologySessionCookie(req: Request): string | undefined {
  const cookieHeader = req.headers.cookie;
  if (typeof cookieHeader !== 'string' || cookieHeader.length === 0) {
    return undefined;
  }

  const pairs = cookieHeader.split(';');
  const prefix = `${ASTROLOGY_SESSION_COOKIE_NAME}=`;
  for (const rawPair of pairs) {
    const trimmed = rawPair.trim();
    if (trimmed.startsWith(prefix)) {
      const rawValue = trimmed.slice(prefix.length).trim();
      if (!rawValue) return undefined;
      try {
        const decoded = decodeURIComponent(rawValue).trim();
        // Enforce expected opaque token prefix & hex format
        if (/^astro_cust_[a-f0-9]{64}$/i.test(decoded)) {
          return decoded;
        }
        return undefined;
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export function isAstrologyHttpsRequest(req: Request): boolean {
  if (process.env.NODE_ENV === 'production') return true;
  if (req.secure) return true;
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return forwardedProto.split(',').some((p) => p.trim() === 'https');
}

/**
 * Verifies CSRF protection for cookie-authenticated mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`).
 * Accepts either a same-host `Origin` header matching `X-Forwarded-Host` / `Host`
 * OR an explicit custom header (`X-Requested-With`).
 */
export function verifyAstrologyCookieCsrf(req: Request): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const requestedWith = req.headers['x-requested-with'];
  if (typeof requestedWith === 'string' && requestedWith.trim().length > 0) {
    return true;
  }

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (typeof origin !== 'string' || !origin || typeof host !== 'string' || !host) {
    return false;
  }

  try {
    const parsedOrigin = new URL(origin);
    const expectedHost = host.split(',')[0].trim().toLowerCase();
    return parsedOrigin.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

export function setAstrologySessionCookie(req: Request, res: Response, rawToken: string): void {
  const isHttps = isAstrologyHttpsRequest(req);
  res.cookie(ASTROLOGY_SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    ...(isHttps ? { partitioned: true } : {}),
    path: '/',
    maxAge: ASTROLOGY_SESSION_TTL_MS,
  });
}

export function clearAstrologySessionCookie(req: Request, res: Response): void {
  const isHttps = isAstrologyHttpsRequest(req);
  res.clearCookie(ASTROLOGY_SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    ...(isHttps ? { partitioned: true } : {}),
    path: '/',
  });
}

export const defaultAstrologyAuthMiddlewareStore: AstrologyAuthMiddlewareStore = {
  async findActiveSessionByTokenHash(tokenHash: string, now: Date) {
    return AstrologyCustomerSessionModel.findOne({
      token_hash: tokenHash,
      revoked_at: null,
      expires_at: { $gt: now },
    })
      .select('-_id')
      .lean();
  },

  async findCustomerById(customerId: string) {
    return AstrologyCustomerModel.findOne({ customer_id: customerId }).select('-_id').lean();
  },

  async touchSessionActivity(sessionId: string, now: Date) {
    await AstrologyCustomerSessionModel.updateOne(
      { session_id: sessionId, revoked_at: null },
      { $set: { last_activity_at: now } }
    );
  },
};

export function createAstrologyCustomerAuthMiddleware(
  store: AstrologyAuthMiddlewareStore = defaultAstrologyAuthMiddlewareStore,
  getNow: () => Date = () => new Date()
) {
  return async function requireAstrologyCustomerAuth(
    req: AuthenticatedAstrologyCustomerRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const rawToken = extractAstrologySessionCookie(req);
      if (!rawToken) {
        res.status(401).json({
          authenticated: false,
          error: 'Astrology Customer authentication required.',
          code: 'ASTROLOGY_AUTH_REQUIRED',
        });
        return;
      }

      if (!verifyAstrologyCookieCsrf(req)) {
        res.status(403).json({
          authenticated: false,
          error: 'Forbidden: Cross-site cookie mutation rejected.',
          code: 'CSRF_VERIFICATION_FAILED',
        });
        return;
      }

      const now = getNow();
      const tokenHash = hashAstrologySessionToken(rawToken);
      const session = await store.findActiveSessionByTokenHash(tokenHash, now);

      if (!session || session.revoked_at !== null || new Date(session.expires_at).getTime() <= now.getTime()) {
        res.status(401).json({
          authenticated: false,
          error: 'Your Astrology Customer session is invalid or has expired. Please sign in again.',
          code: 'ASTROLOGY_SESSION_INVALID',
        });
        return;
      }

      const customer = await store.findCustomerById(session.customer_id);
      if (!customer) {
        res.status(401).json({
          authenticated: false,
          error: 'Astrology Customer account not found.',
          code: 'ASTROLOGY_CUSTOMER_NOT_FOUND',
        });
        return;
      }

      if (customer.account_status !== 'active' || !isAstrologyCustomerVerified(customer)) {
        res.status(403).json({
          authenticated: false,
          error: 'Your Astrology Customer account is not active or verified.',
          code: 'ASTROLOGY_ACCOUNT_INACTIVE',
        });
        return;
      }

      // Update last_activity_at best-effort without failing authenticated reads on transient write issues
      try {
        await store.touchSessionActivity(session.session_id, now);
      } catch {
        // Ignore non-critical activity timestamp update error
      }

      req.astrologyCustomer = serializeSafeAstrologyCustomer(customer);
      req.astrologySessionId = session.session_id;
      req.astrologySessionTokenHash = tokenHash;
      next();
    } catch {
      res.status(503).json({
        authenticated: false,
        error: 'Unable to verify Astrology Customer authentication right now.',
        code: 'ASTROLOGY_AUTH_UNAVAILABLE',
      });
    }
  };
}

export const requireAstrologyCustomerAuth = createAstrologyCustomerAuthMiddleware();
