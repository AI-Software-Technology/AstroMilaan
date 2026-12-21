import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { CustomerUserModel, CustomerSessionModel, type ICustomerUser } from '../db/models';
import { hashPassword, verifyPassword } from './adminAuth';

export interface AuthenticatedCustomer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  accountStatus: 'active' | 'suspended';
  walletBalance: number;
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

      if (customer.account_status !== 'active') {
        res.status(403).json({
          eligible: false,
          reason: 'FORBIDDEN',
          error: 'Your customer account is currently suspended.',
        });
        return;
      }

      req.customer = {
        id: customer.id,
        fullName: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
        accountStatus: customer.account_status,
        walletBalance: Math.max(0, Number(customer.wallet_balance) || 0),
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

export const requireCustomerAuth = createCustomerAuthMiddleware();
export { hashPassword, verifyPassword };
