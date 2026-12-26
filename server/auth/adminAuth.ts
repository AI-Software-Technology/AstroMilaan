import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import {
  AdminUserModel,
  AdminSessionModel,
  AdminAuditLogModel,
} from '../db/models';

export interface AdminUserRecord {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  salt: string;
  role: 'super_admin' | 'admin' | 'moderator';
  status: 'active' | 'suspended';
  created_at: string;
  last_login_at?: string | null;
}

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  try {
    const derivedHash = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(derivedHash, 'hex'), Buffer.from(hash, 'hex'));
  } catch {
    return false;
  }
}

export async function createAdminSession(adminId: string): Promise<{ token: string; expiresAt: string }> {
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = new Date().toISOString();
  const expiresAtDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const expiresAt = expiresAtDate.toISOString();

  await AdminSessionModel.create({
    token,
    admin_id: adminId,
    created_at: createdAt,
    expires_at: expiresAt,
    expires_at_date: expiresAtDate,
  });

  await AdminUserModel.updateOne(
    { id: adminId },
    { $set: { last_login_at: createdAt } }
  );

  return { token, expiresAt };
}

export async function getAdminFromToken(
  token: string
): Promise<Omit<AdminUserRecord, 'password_hash' | 'salt'> | null> {
  if (!token) return null;
  const now = new Date();
  const session = await AdminSessionModel.findOne({
    token,
    expires_at_date: { $gt: now },
  }).lean();

  if (!session) return null;

  const admin = await AdminUserModel.findOne({
    id: session.admin_id,
    status: 'active',
  }).lean();

  if (!admin) return null;

  return {
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
    status: admin.status,
    created_at: admin.created_at,
    last_login_at: admin.last_login_at ?? undefined,
  };
}

export async function deleteAdminSession(token: string): Promise<void> {
  if (!token) return;
  await AdminSessionModel.deleteOne({ token });
}

export async function logAdminAction(
  adminId: string,
  adminEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  details?: Record<string, unknown>
): Promise<void> {
  try {
    const id = `audit_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    await AdminAuditLogModel.create({
      id,
      admin_id: adminId,
      admin_email: adminEmail,
      action,
      target_type: targetType,
      target_id: targetId,
      details: details ?? null,
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to log admin action:', err);
  }
}

// In-Memory Rate Limiter for Login Protection
interface RateLimitEntry {
  attempts: number;
  blockedUntil: number;
}
const loginRateLimitMap = new Map<string, RateLimitEntry>();

export function checkLoginRateLimit(key: string): { allowed: boolean; waitSeconds?: number } {
  const now = Date.now();
  const entry = loginRateLimitMap.get(key);

  if (!entry) return { allowed: true };

  if (entry.blockedUntil > now) {
    const waitSeconds = Math.ceil((entry.blockedUntil - now) / 1000);
    return { allowed: false, waitSeconds };
  }

  if (entry.blockedUntil !== 0 && entry.blockedUntil <= now) {
    loginRateLimitMap.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordFailedLoginAttempt(key: string): void {
  const now = Date.now();
  const entry = loginRateLimitMap.get(key) || { attempts: 0, blockedUntil: 0 };
  entry.attempts += 1;

  if (entry.attempts >= 5) {
    entry.blockedUntil = now + 2 * 60 * 1000;
  }
  loginRateLimitMap.set(key, entry);
}

export function recordSuccessfulLogin(key: string): void {
  loginRateLimitMap.delete(key);
}

// Middleware
export interface AuthenticatedAdminRequest extends Request {
  admin?: Omit<AdminUserRecord, 'password_hash' | 'salt'>;
}

export function verifyAdminCookieCsrf(req: Request): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with']) return true;

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (!origin || !host) return false;
  try {
    const parsedOrigin = new URL(origin);
    const expectedHost = host.split(',')[0].trim().toLowerCase();
    return parsedOrigin.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

export async function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined;
    let source: 'header' | 'cookie' = 'header';

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (typeof req.headers['x-admin-token'] === 'string') {
      token = req.headers['x-admin-token'].trim();
    }

    if (!token && req.headers.cookie) {
      const cookies = req.headers.cookie.split(';').map(c => c.trim());
      const match = cookies.find(c => c.startsWith('admin_session='));
      if (match) {
        token = decodeURIComponent(match.substring('admin_session='.length));
        source = 'cookie';
      }
    }

    if (!token) {
      res.status(401).json({ error: 'Unauthorized: Admin authentication token required' });
      return;
    }

    if (source === 'cookie' && !verifyAdminCookieCsrf(req)) {
      res.status(403).json({ error: 'Forbidden: Cross-site cookie mutation rejected' });
      return;
    }

    const admin = await getAdminFromToken(token);
    if (!admin) {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
      return;
    }

    req.admin = admin;
    next();
  } catch (err) {
    console.error('[AdminAuth] Session verification failed:', err);
    res.status(503).json({ error: 'Database error while verifying admin session' });
  }
}

export function requireSuperAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): void {
  void requireAdminAuth(req, res, () => {
    if (req.admin?.role !== 'super_admin') {
      res.status(403).json({ error: 'Forbidden: Super Admin access required for this action' });
      return;
    }
    next();
  });
}
