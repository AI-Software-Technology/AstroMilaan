/**
 * ASTRO MILAAN — Dedicated Astrologer Authentication & Session Middleware
 *
 * STRICT ISOLATION:
 * - Uses its own dedicated HttpOnly cookie: `astrologer_session`.
 * - Completely isolated from:
 *     * Admin Panel (`admin_session`)
 *     * Astrology Customer (`astro_customer_session`)
 *     * Matrimonial Customer (`customer_session`)
 * - Tokens are opaque CSPRNG strings; ONLY SHA-256 hashes are stored in `astrologer_sessions`.
 * - Enforces CSRF validation (`Origin`/`Host` or `X-Requested-With`) on state-changing routes.
 * - Enforces `must_change_password`: blocks normal portal APIs until temporary password is changed.
 */
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  AstrologerAccountModel,
  AstrologerModel,
  AstrologerSessionModel,
  type IAstrologer,
  type IAstrologerAccount,
} from '../db/models';
import { hashSha256 } from '../services/astrologerSecurity';

export const ASTROLOGER_SESSION_COOKIE_NAME = 'astrologer_session';
export const ASTROLOGER_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
export const ASTROLOGER_REMEMBER_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AuthenticatedAstrologerRequest extends Request {
  astrologerAccount?: IAstrologerAccount;
  astrologerProfile?: IAstrologer | null;
  astrologerSessionToken?: string;
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return false;
}

export function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function extractAstrologerSessionCookie(req: Request): string | null {
  return parseCookieValue(req.headers.cookie, ASTROLOGER_SESSION_COOKIE_NAME);
}

export function setAstrologerSessionCookie(
  req: Request,
  res: Response,
  token: string,
  maxAgeMs: number = ASTROLOGER_SESSION_TTL_MS
): void {
  const secure = isHttpsRequest(req) || process.env.NODE_ENV === 'production';
  const maxAgeSec = Math.floor(maxAgeMs / 1000);
  const parts = [
    `${ASTROLOGER_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export function clearAstrologerSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req) || process.env.NODE_ENV === 'production';
  const parts = [
    `${ASTROLOGER_SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export function validateAstrologerCsrf(req: Request): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;

  const customHeader = String(req.headers['x-requested-with'] || '').trim().toLowerCase();
  if (customHeader === 'astromilaan' || customHeader === 'xmlhttprequest') {
    return true;
  }

  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const targetHost = String(host).split(',')[0].trim().toLowerCase();
      return originHost === targetHost;
    } catch {
      return false;
    }
  }
  return false;
}

export async function createAstrologerSession(params: {
  account: IAstrologerAccount;
  rememberMe?: boolean;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSha256(token);
  const ttl = params.rememberMe ? ASTROLOGER_REMEMBER_TTL_MS : ASTROLOGER_SESSION_TTL_MS;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttl);

  await AstrologerSessionModel.create({
    token_hash: tokenHash,
    account_id: params.account.id,
    login_id: params.account.login_id,
    astrologer_id: params.account.astrologer_id,
    created_at: now.toISOString(),
    expires_at: expiresAt,
    last_used_at: now.toISOString(),
    revoked_at: null,
    user_agent: params.userAgent ? String(params.userAgent).slice(0, 240) : null,
    ip_address: params.ipAddress ? String(params.ipAddress).slice(0, 80) : null,
  });

  return { token, expiresAt };
}

export async function revokeAstrologerSession(token: string): Promise<void> {
  const tokenHash = hashSha256(token);
  await AstrologerSessionModel.updateOne(
    { token_hash: tokenHash, revoked_at: null },
    { $set: { revoked_at: new Date().toISOString() } }
  );
}

export async function revokeAllAstrologerSessionsForAccount(accountId: string): Promise<void> {
  await AstrologerSessionModel.updateMany(
    { account_id: accountId, revoked_at: null },
    { $set: { revoked_at: new Date().toISOString() } }
  );
}

export function serializeSafeAstrologerAccount(
  account: IAstrologerAccount,
  profile: IAstrologer | null | undefined
) {
  return {
    accountId: account.id,
    loginId: account.login_id,
    astrologerId: account.astrologer_id,
    email: account.email,
    accountStatus: account.account_status,
    mustChangePassword: Boolean(account.must_change_password),
    lastLoginAt: account.last_login_at ?? null,
    approvedAt: account.approved_at,
    profile: profile
      ? {
          id: profile.id,
          name: profile.name,
          title: profile.title,
          photoUrl: profile.photo_url,
          experienceYears: Number(profile.experience_years) || 0,
          rating: Number(profile.rating) || 0,
          reviewsCount: Number(profile.reviews_count) || 0,
          consultationsCount: Number(profile.consultations_count) || 0,
          totalConsultationMinutes: Number(profile.total_consultation_minutes) || 0,
          specialties: Array.isArray(profile.specialties) ? profile.specialties : [],
          languages: Array.isArray(profile.languages) ? profile.languages : [],
          qualifications: Array.isArray(profile.qualifications) ? profile.qualifications : [],
          chatRatePerMinute: Number(profile.chat_rate_per_min) || 0,
          audioRatePerMinute: Number(profile.audio_rate_per_min ?? profile.chat_rate_per_min) || 0,
          videoRatePerMinute: Number(profile.video_rate_per_min) || 0,
          bio: profile.bio,
          isOnline: Boolean(profile.is_online),
          availabilityStatus: profile.availability_status || (profile.is_online ? 'online' : 'offline'),
          status: profile.status,
          visibility: profile.visibility,
          verificationBadge: profile.verification_badge,
          availableSlots: Array.isArray(profile.available_slots) ? profile.available_slots : [],
        }
      : null,
  };
}

export async function requireAstrologerAuth(
  req: AuthenticatedAstrologerRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!validateAstrologerCsrf(req)) {
    res.status(403).json({ error: 'Invalid request origin.', code: 'CSRF_BLOCKED' });
    return;
  }

  const token = extractAstrologerSessionCookie(req);
  if (!token) {
    res.status(401).json({ error: 'Astrologer authentication required.', code: 'AUTH_REQUIRED' });
    return;
  }

  try {
    const tokenHash = hashSha256(token);
    const session = await AstrologerSessionModel.findOne({ token_hash: tokenHash }).lean();
    if (!session || session.revoked_at || new Date(session.expires_at).getTime() <= Date.now()) {
      clearAstrologerSessionCookie(req, res);
      res.status(401).json({ error: 'Astrologer session expired or invalid.', code: 'SESSION_EXPIRED' });
      return;
    }

    const account = await AstrologerAccountModel.findOne({ id: session.account_id }).lean();
    if (!account) {
      clearAstrologerSessionCookie(req, res);
      res.status(401).json({ error: 'Astrologer account not found.', code: 'AUTH_REQUIRED' });
      return;
    }

    if (account.account_status !== 'ACTIVE') {
      clearAstrologerSessionCookie(req, res);
      res.status(403).json({
        error:
          account.account_status === 'SUSPENDED'
            ? 'Your astrologer account has been suspended. Contact Admin support.'
            : 'Your astrologer account is disabled.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const profile = await AstrologerModel.findOne({ id: account.astrologer_id }).lean();
    if (!profile || profile.status === 'suspended' || profile.status === 'rejected') {
      clearAstrologerSessionCookie(req, res);
      res.status(403).json({ error: 'Your astrologer profile is not currently active.', code: 'PROFILE_INACTIVE' });
      return;
    }

    void AstrologerSessionModel.updateOne(
      { token_hash: tokenHash },
      { $set: { last_used_at: new Date().toISOString() } }
    ).catch(() => {});

    req.astrologerAccount = account;
    req.astrologerProfile = profile;
    req.astrologerSessionToken = token;
    next();
  } catch {
    res.status(500).json({ error: 'Unable to validate astrologer session.' });
  }
}

export function requireAstrologerPasswordChanged(
  req: AuthenticatedAstrologerRequest,
  res: Response,
  next: NextFunction
): void {
  if (req.astrologerAccount?.must_change_password) {
    res.status(403).json({
      error: 'You must change your temporary password before accessing the Astrologer Portal.',
      code: 'MUST_CHANGE_PASSWORD',
    });
    return;
  }
  next();
}
