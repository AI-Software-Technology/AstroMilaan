import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { CustomerUserModel, CustomerSessionModel, type ICustomerUser } from '../db/models';
import { hashPassword, verifyPassword } from './adminAuth';

export interface AuthenticatedCustomer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  mobile: string;
  role: string;
  accountStatus: 'active' | 'suspended';
  mobileVerified: boolean;
  emailVerified: boolean;
  profileCompleted: boolean;
  profileCompletionPercent: number;
  registrationSource: string;
  walletBalance: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface AuthenticatedCustomerRequest extends Request {
  customer?: AuthenticatedCustomer;
  customerToken?: string;
}

export interface CustomerAuthStore {
  findSessionByToken: (token: string) => Promise<{ customer_id: string; expires_at_date: Date } | null>;
  findCustomerById: (id: string) => Promise<ICustomerUser | null>;
  findCustomerByEmail?: (email: string) => Promise<ICustomerUser | null>;
  createSession?: (customerId: string) => Promise<{ token: string; expiresAt: string }>;
  deleteSessionByToken?: (token: string) => Promise<void>;
}

const defaultCustomerAuthStore: CustomerAuthStore = {
  async findSessionByToken(token: string) {
    const now = new Date();
    const session = await CustomerSessionModel.findOne({
      token,
      expires_at_date: { $gt: now },
    }).lean();
    if (!session) return null;
    return { customer_id: session.customer_id, expires_at_date: session.expires_at_date };
  },
  async findCustomerById(id: string) {
    return CustomerUserModel.findOne({ id }).select('-_id').lean();
  },
  async findCustomerByEmail(email: string) {
    return CustomerUserModel.findOne({ email }).select('-_id').lean();
  },
  async createSession(customerId: string) {
    return createCustomerSession(customerId);
  },
  async deleteSessionByToken(token: string) {
    return deleteCustomerSession(token);
  },
};

export function extractCustomerTokenWithSource(
  req: Request
): { token: string; source: 'header' | 'cookie' } | undefined {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, source: 'header' };
  }
  if (typeof req.headers['x-customer-token'] === 'string') {
    const headerToken = req.headers['x-customer-token'].trim();
    if (headerToken) return { token: headerToken, source: 'header' };
  }
  if (typeof req.headers.cookie === 'string' && req.headers.cookie.length > 0) {
    const cookies = req.headers.cookie.split(';').map((c) => c.trim());
    const match = cookies.find((c) => c.startsWith('customer_session='));
    if (match) {
      try {
        const val = decodeURIComponent(match.substring('customer_session='.length)).trim();
        if (val) return { token: val, source: 'cookie' };
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export function extractCustomerTokenFromRequest(req: Request): string | undefined {
  return extractCustomerTokenWithSource(req)?.token;
}

function verifyCookieCsrfOrigin(req: Request): boolean {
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

export async function createCustomerSession(customerId: string): Promise<{ token: string; expiresAt: string }> {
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
}

export async function deleteCustomerSession(token: string): Promise<void> {
  if (!token) return;
  await CustomerSessionModel.deleteOne({ token });
}

export function createCustomerAuthMiddleware(store: CustomerAuthStore = defaultCustomerAuthStore) {
  return async function requireCustomerAuth(
    req: AuthenticatedCustomerRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const extracted = extractCustomerTokenWithSource(req);
      if (!extracted) {
        res.status(401).json({
          eligible: false,
          reason: 'UNAUTHORIZED',
          error: 'Authentication required. Please sign in to continue.',
        });
        return;
      }

      if (extracted.source === 'cookie' && !verifyCookieCsrfOrigin(req)) {
        res.status(403).json({
          eligible: false,
          reason: 'FORBIDDEN',
          error: 'Cross-site cookie mutation rejected. Use a verified session header.',
        });
        return;
      }

      const token = extracted.token;
      const session = await store.findSessionByToken(token);
      if (!session || session.expires_at_date <= new Date()) {
        res.status(401).json({
          eligible: false,
          reason: 'UNAUTHORIZED',
          error: 'Your session is invalid or has expired. Please sign in again.',
        });
        return;
      }

      const customer = await store.findCustomerById(session.customer_id);
      if (!customer) {
        res.status(401).json({
          eligible: false,
          reason: 'UNAUTHORIZED',
          error: 'Customer account not found.',
        });
        return;
      }

      const normalizedRole = String(customer.role || '').trim().toUpperCase();
      if (normalizedRole !== 'CUSTOMER' && normalizedRole !== 'MEMBER') {
        res.status(403).json({
          eligible: false,
          reason: 'FORBIDDEN',
          error: 'Forbidden: Customer role authorization required.',
        });
        return;
      }

      if (customer.account_status !== 'active') {
        res.status(403).json({
          eligible: false,
          reason: 'FORBIDDEN',
          error: 'Your customer account is currently inactive.',
        });
        return;
      }

      req.customer = {
        id: customer.id,
        fullName: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        mobile: customer.mobile || customer.phone,
        role: 'CUSTOMER',
        accountStatus: customer.account_status,
        mobileVerified: Boolean(customer.mobile_verified),
        emailVerified: Boolean(customer.email_verified),
        profileCompleted: Boolean(customer.profile_completed),
        profileCompletionPercent:
          typeof customer.profile_completion_percent === 'number'
            ? customer.profile_completion_percent
            : customer.profile_completed
              ? 100
              : 0,
        registrationSource: customer.registration_source || 'ASTRO_MILAAN',
        walletBalance: Math.max(0, Number(customer.wallet_balance) || 0),
        createdAt: customer.created_at,
        updatedAt: customer.updated_at,
        lastLoginAt: customer.last_login_at ?? null,
      };
      req.customerToken = token;
      next();
    } catch (err) {
      console.error('[CustomerAuth] Session verification failed:', err);
      res.status(503).json({
        error: 'Unable to verify customer authentication right now. Please try again.',
      });
    }
  };
}

export function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (forwardedProto.split(',').some((p) => p.trim() === 'https')) return true;
  return process.env.NODE_ENV === 'production';
}

export function setCustomerSessionCookie(_req: Request, res: Response, token: string): void {
  res.cookie('customer_session', token, {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    partitioned: true,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearCustomerSessionCookie(_req: Request, res: Response): void {
  res.clearCookie('customer_session', {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    partitioned: true,
    path: '/',
  });
}

export const requireCustomerAuth = createCustomerAuthMiddleware();
export { hashPassword, verifyPassword };
