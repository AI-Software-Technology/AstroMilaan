import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { db } from '../db/database';

export interface AdminUserRecord {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  salt: string;
  role: 'super_admin' | 'admin' | 'moderator';
  status: 'active' | 'suspended';
  created_at: string;
  last_login_at?: string;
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

export function createAdminSession(adminId: string): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = new Date().toISOString();
  // 24 hours validity
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const stmt = db.prepare('INSERT INTO admin_sessions (token, admin_id, created_at, expires_at) VALUES (?, ?, ?, ?)');
  stmt.run(token, adminId, createdAt, expiresAt);

  // Update last login
  const updateStmt = db.prepare('UPDATE admin_users SET last_login_at = ? WHERE id = ?');
  updateStmt.run(createdAt, adminId);

  return { token, expiresAt };
}

export function getAdminFromToken(token: string): Omit<AdminUserRecord, 'password_hash' | 'salt'> | null {
  if (!token) return null;
  const now = new Date().toISOString();
  const sessionStmt = db.prepare(`
    SELECT s.admin_id, s.expires_at, u.id, u.email, u.name, u.role, u.status, u.created_at, u.last_login_at
    FROM admin_sessions s
    JOIN admin_users u ON s.admin_id = u.id
    WHERE s.token = ? AND s.expires_at > ? AND u.status = 'active'
  `);
  const record = sessionStmt.get(token, now) as any;
  if (!record) return null;

  return {
    id: record.id,
    email: record.email,
    name: record.name,
    role: record.role,
    status: record.status,
    created_at: record.created_at,
    last_login_at: record.last_login_at,
  };
}

export function deleteAdminSession(token: string): void {
  if (!token) return;
  db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
}

export function logAdminAction(
  adminId: string,
  adminEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  details?: Record<string, any>
): void {
  try {
    const id = `audit_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const stmt = db.prepare(`
      INSERT INTO admin_audit_logs (id, admin_id, admin_email, action, target_type, target_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, adminId, adminEmail, action, targetType, targetId, details ? JSON.stringify(details) : null, new Date().toISOString());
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
    // Reset after block window passed
    loginRateLimitMap.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordFailedLoginAttempt(key: string): void {
  const now = Date.now();
  const entry = loginRateLimitMap.get(key) || { attempts: 0, blockedUntil: 0 };
  entry.attempts += 1;

  // If 5 failed attempts within window, block for 2 minutes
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

export function requireAdminAuth(req: AuthenticatedAdminRequest, res: Response, next: NextFunction): void {
  let token: string | undefined;

  // 1. Authorization: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.headers['x-admin-token']) {
    token = req.headers['x-admin-token'] as string;
  }

  // 2. Fallback to HttpOnly cookie: admin_session
  if (!token && req.headers.cookie) {
    const cookies = req.headers.cookie.split(';').map(c => c.trim());
    const match = cookies.find(c => c.startsWith('admin_session='));
    if (match) {
      token = decodeURIComponent(match.substring('admin_session='.length));
    }
  }

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Admin authentication token required' });
    return;
  }

  const admin = getAdminFromToken(token);
  if (!admin) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
    return;
  }

  req.admin = admin;
  next();
}

export function requireSuperAdmin(req: AuthenticatedAdminRequest, res: Response, next: NextFunction): void {
  requireAdminAuth(req, res, () => {
    if (req.admin?.role !== 'super_admin') {
      res.status(403).json({ error: 'Forbidden: Super Admin access required for this action' });
      return;
    }
    next();
  });
}
