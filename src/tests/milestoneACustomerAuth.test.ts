import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import express from 'express';
import http from 'http';
import crypto from 'crypto';
import type { ICustomerOtp, ICustomerUser } from '../../server/db/models';
import {
  generateDevelopmentOtp,
  normalizeIndianMobile,
  verifyAndConsumeOtp,
  type CustomerAccountStore,
  type CustomerListQuery,
  type CustomerStatsSummary,
} from '../../server/services/customerAccountService';
import { createCustomerAccountRouter } from '../../server/routes/customerAccountRoutes';
import { createAdminCustomerRouter } from '../../server/routes/adminCustomerRoutes';
import { SlidingWindowRateLimiter } from '../../server/services/rateLimitService';
import { verifyAdminCookieCsrf, type AuthenticatedAdminRequest } from '../../server/auth/adminAuth';
import { requireDatabaseReady } from '../../server/db/database';

/**
 * Isolated in-memory implementation of CustomerAccountStore for deterministic
 * unit & HTTP integration testing of all 32 Milestone A test scenarios.
 */
class TestCustomerAccountStore implements CustomerAccountStore {
  customers = new Map<string, ICustomerUser>();
  sessions = new Map<string, { customer_id: string; expires_at_date: Date }>();
  otps: ICustomerOtp[] = [];

  async findCustomerById(id: string): Promise<ICustomerUser | null> {
    const found = this.customers.get(id);
    return found ? { ...found } : null;
  }

  async findCustomerByEmail(email: string): Promise<ICustomerUser | null> {
    const target = email.trim().toLowerCase();
    for (const c of this.customers.values()) {
      if ((c.email || '').trim().toLowerCase() === target) {
        return { ...c };
      }
    }
    return null;
  }

  async findCustomerByMobile(mobile: string): Promise<ICustomerUser | null> {
    const normalized = normalizeIndianMobile(mobile);
    if (!normalized) return null;
    for (const c of this.customers.values()) {
      const cMob = normalizeIndianMobile(c.mobile || c.phone || '');
      if (cMob === normalized) {
        return { ...c };
      }
    }
    return null;
  }

  async createCustomer(doc: ICustomerUser): Promise<ICustomerUser> {
    // Enforce Mongo-equivalent unique email & unique mobile indexes
    const emailLower = doc.email.trim().toLowerCase();
    const mobileNorm = normalizeIndianMobile(doc.mobile || doc.phone || '');
    for (const existing of this.customers.values()) {
      if (existing.email.trim().toLowerCase() === emailLower) {
        const dupErr: any = new Error('Duplicate email');
        dupErr.code = 11000;
        dupErr.keyPattern = { email: 1 };
        throw dupErr;
      }
      if (mobileNorm && normalizeIndianMobile(existing.mobile || existing.phone || '') === mobileNorm) {
        const dupErr: any = new Error('Duplicate mobile');
        dupErr.code = 11000;
        dupErr.keyPattern = { mobile: 1 };
        throw dupErr;
      }
    }
    const stored = { ...doc };
    this.customers.set(stored.id, stored);
    return { ...stored };
  }

  async updateCustomerLastLogin(id: string, isoTimestamp: string): Promise<void> {
    const found = this.customers.get(id);
    if (found) {
      found.last_login_at = isoTimestamp;
      found.updated_at = isoTimestamp;
    }
  }

  async updateCustomerStatus(
    id: string,
    status: 'active' | 'suspended',
    updatedAt: string
  ): Promise<ICustomerUser | null> {
    const found = this.customers.get(id);
    if (!found) return null;
    found.account_status = status;
    found.updated_at = updatedAt;
    return { ...found };
  }

  async listCustomers(query: CustomerListQuery): Promise<{
    items: ICustomerUser[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = Math.max(1, Math.floor(Number(query.page) || 1));
    const limit = Math.max(1, Math.min(100, Math.floor(Number(query.limit) || 20)));
    let items = Array.from(this.customers.values()).filter((c) =>
      ['CUSTOMER', 'customer', 'member', 'MEMBER'].includes(String(c.role || ''))
    );

    if (query.search && query.search.trim()) {
      const q = query.search.trim().toLowerCase();
      items = items.filter((c) =>
        [c.id, c.full_name, c.email, c.mobile || '', c.phone || ''].some((v) =>
          v.toLowerCase().includes(q)
        )
      );
    }

    if (query.status && query.status !== 'all') {
      const s = query.status.toLowerCase();
      if (s === 'active') items = items.filter((c) => c.account_status === 'active');
      else if (s === 'inactive' || s === 'suspended') {
        items = items.filter((c) => c.account_status === 'suspended');
      }
    }

    if (query.registrationDate && /^\d{4}-\d{2}-\d{2}$/.test(query.registrationDate)) {
      const prefix = query.registrationDate;
      items = items.filter((c) => (c.created_at || '').startsWith(prefix));
    } else {
      if (query.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom)) {
        const gte = `${query.dateFrom}T00:00:00.000Z`;
        items = items.filter((c) => (c.created_at || '') >= gte);
      }
      if (query.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo)) {
        const lte = `${query.dateTo}T23:59:59.999Z`;
        items = items.filter((c) => (c.created_at || '') <= lte);
      }
    }

    items.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const total = items.length;
    const paged = items.slice((page - 1) * limit, page * limit).map((c) => ({ ...c }));
    return { items: paged, total, page, limit };
  }

  async getCustomerStats(): Promise<CustomerStatsSummary> {
    const all = Array.from(this.customers.values()).filter((c) =>
      ['CUSTOMER', 'customer', 'member', 'MEMBER'].includes(String(c.role || ''))
    );
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const totalCustomers = all.length;
    const todayRegistrations = all.filter((c) => (c.created_at || '').startsWith(todayPrefix)).length;
    const profileCompleted = all.filter((c) => Boolean(c.profile_completed)).length;
    const mobileVerified = all.filter((c) => Boolean(c.mobile_verified)).length;
    return {
      totalCustomers,
      todayRegistrations,
      profileCompleted,
      profileIncomplete: Math.max(0, totalCustomers - profileCompleted),
      mobileVerified,
      mobileUnverified: Math.max(0, totalCustomers - mobileVerified),
    };
  }

  async createSession(customerId: string): Promise<{ token: string; expiresAt: string }> {
    const token = `cust_${crypto.randomBytes(24).toString('hex')}`;
    const expiresAtDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    this.sessions.set(token, { customer_id: customerId, expires_at_date: expiresAtDate });
    return { token, expiresAt: expiresAtDate.toISOString() };
  }

  async findSessionByToken(token: string) {
    const s = this.sessions.get(token);
    if (!s || s.expires_at_date.getTime() <= Date.now()) return null;
    return s;
  }

  async deleteSessionByToken(token: string): Promise<void> {
    this.sessions.delete(token);
  }

  async deleteAllSessionsForCustomer(customerId: string): Promise<void> {
    for (const [tok, sess] of this.sessions.entries()) {
      if (sess.customer_id === customerId) this.sessions.delete(tok);
    }
  }

  async createOtpRecord(record: ICustomerOtp): Promise<void> {
    this.otps.push({ ...record });
  }

  async findLatestActiveOtp(mobile: string, purpose: string): Promise<ICustomerOtp | null> {
    const matches = this.otps
      .filter((o) => o.mobile === mobile && o.purpose === purpose && !o.consumed_at)
      .sort((a, b) => new Date(b.created_at_date).getTime() - new Date(a.created_at_date).getTime());
    return matches[0] ? { ...matches[0] } : null;
  }

  async countRecentOtpSends(mobile: string, sinceDate: Date): Promise<number> {
    return this.otps.filter(
      (o) => o.mobile === mobile && new Date(o.created_at_date).getTime() >= sinceDate.getTime()
    ).length;
  }

  async incrementOtpAttempts(otpId: string): Promise<number> {
    const found = this.otps.find((o) => o.id === otpId);
    if (!found) return 5;
    found.attempts += 1;
    return found.attempts;
  }

  async markOtpConsumed(otpId: string, consumedAt: string): Promise<boolean> {
    const found = this.otps.find((o) => o.id === otpId && !o.consumed_at);
    if (!found) return false;
    found.consumed_at = consumedAt;
    return true;
  }

  async invalidateActiveOtpsForMobile(
    mobile: string,
    purpose: string,
    consumedAt: string
  ): Promise<void> {
    for (const o of this.otps) {
      if (o.mobile === mobile && o.purpose === purpose && !o.consumed_at) {
        o.consumed_at = consumedAt;
      }
    }
  }
}

function extractCookiePair(setCookieHeader: string | null, cookieName: string): string | null {
  if (!setCookieHeader) return null;
  const regex = new RegExp(`${cookieName}=([^;]+)`);
  const match = setCookieHeader.match(regex);
  return match ? `${cookieName}=${match[1]}` : null;
}

describe('ASTRO MILAAN — Milestone A: Customer Registration, Login, Dev OTP & Admin Panel (32 Scenarios)', () => {
  let store: TestCustomerAccountStore;
  let limiter: SlidingWindowRateLimiter;
  let server: http.Server;
  let baseUrl: string;
  let isProdFlag = false;
  const adminToken = 'adm_test_valid_token';
  const auditLogs: any[] = [];

  beforeEach(async () => {
    store = new TestCustomerAccountStore();
    limiter = new SlidingWindowRateLimiter();
    isProdFlag = false;
    auditLogs.length = 0;

    const app = express();
    app.use(express.json());

    const customerRouter = createCustomerAccountRouter({
      store,
      rateLimiter: limiter,
      dataSource: 'dev-demo-sandbox',
      getIsProduction: () => isProdFlag,
    });

    const testAdminAuth = (
      req: AuthenticatedAdminRequest,
      res: express.Response,
      next: express.NextFunction
    ) => {
      const authHeader = req.headers.authorization || '';
      const cookieHeader = String(req.headers.cookie || '');
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
      const cookieMatch = cookieHeader.match(/(?:^|;\s*)admin_session=([^;]+)/);
      const fromCookie = !bearer && Boolean(cookieMatch);
      const token = bearer || (cookieMatch ? decodeURIComponent(cookieMatch[1]) : null);

      if (!token || token !== adminToken) {
        res.status(401).json({ error: 'Unauthorized: Missing or invalid Admin session.' });
        return;
      }
      if (fromCookie && !verifyAdminCookieCsrf(req)) {
        res.status(403).json({ error: 'CSRF check failed for cookie-authenticated admin request.' });
        return;
      }
      req.admin = {
        id: 'adm_test_1',
        email: 'admin@astromilaan.com',
        name: 'Test Super Admin',
        role: 'super_admin',
        status: 'active',
        created_at: new Date().toISOString(),
      };
      next();
    };

    const adminCustomerRouter = createAdminCustomerRouter({
      store,
      adminAuthMiddleware: testAdminAuth,
      auditLogger: async (...args: any[]) => {
        auditLogs.push(args);
      },
      dataSource: 'dev-demo-sandbox',
    });

    app.use('/api/customers', customerRouter);
    app.use('/api/admin/customers', adminCustomerRouter);
    // Production Atlas fail-closed check route
    app.use('/api/prod-atlas-guard/customers', requireDatabaseReady, customerRouter);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function sendOtp(mobile: string) {
    const res = await fetch(`${baseUrl}/api/customers/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile }),
    });
    const body = await res.json();
    return { status: res.status, body };
  }

  async function registerCustomer(payload: Record<string, unknown>) {
    const res = await fetch(`${baseUrl}/api/customers/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    return {
      status: res.status,
      body,
      setCookie: res.headers.get('set-cookie'),
    };
  }

  // ==================== REGISTRATION TESTS (1–14) ====================

  it('01. Valid customer registration with verified OTP creates account, sets HttpOnly cookie, and returns safe defaults', async () => {
    const otpRes = await sendOtp('9876543210');
    expect(otpRes.status).toBe(200);
    expect(otpRes.body.devOtp).toMatch(/^\d{6}$/);

    const reg = await registerCustomer({
      fullName: 'Ananya Sharma',
      mobile: '9876543210',
      email: 'ananya.sharma@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);
    expect(reg.body.customer).toMatchObject({
      fullName: 'Ananya Sharma',
      mobile: '9876543210',
      email: 'ananya.sharma@example.com',
      role: 'CUSTOMER',
      accountStatus: 'ACTIVE',
      mobileVerified: true,
      emailVerified: false,
      profileCompleted: false,
      profileCompletionPercent: 0,
      registrationSource: 'ASTRO_MILAAN',
      walletBalance: 0,
    });
    expect(reg.setCookie).toContain('customer_session=');
    expect(reg.setCookie).toContain('HttpOnly');
  });

  it('02. Rejects empty or too-short Full Name (< 2 chars)', async () => {
    const otpRes = await sendOtp('9876543211');
    const reg = await registerCustomer({
      fullName: 'A',
      mobile: '9876543211',
      email: 'short@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });
    expect(reg.status).toBe(400);
    expect(reg.body.code).toBe('INVALID_FULL_NAME');
  });

  it('03. Rejects invalid Indian mobile number (wrong length or starting digit < 6)', async () => {
    const badStart = await sendOtp('5123456789');
    expect(badStart.status).toBe(400);
    expect(badStart.body.code).toBe('INVALID_MOBILE');

    const reg = await registerCustomer({
      fullName: 'Rohan Verma',
      mobile: '12345',
      email: 'rohan@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: '123456',
    });
    expect(reg.status).toBe(400);
    expect(reg.body.code).toBe('INVALID_MOBILE');
  });

  it('04. Rejects invalid email format', async () => {
    const otpRes = await sendOtp('9876543212');
    const reg = await registerCustomer({
      fullName: 'Rohan Verma',
      mobile: '9876543212',
      email: 'not-an-email',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });
    expect(reg.status).toBe(400);
    expect(reg.body.code).toBe('INVALID_EMAIL');
  });

  it('05. Rejects weak password (missing uppercase, lowercase, digit, or < 8 chars)', async () => {
    const otpRes = await sendOtp('9876543213');
    const reg = await registerCustomer({
      fullName: 'Rohan Verma',
      mobile: '9876543213',
      email: 'weak@example.com',
      password: 'password',
      confirmPassword: 'password',
      otp: otpRes.body.devOtp,
    });
    expect(reg.status).toBe(400);
    expect(reg.body.code).toBe('WEAK_PASSWORD');
  });

  it('06. Rejects mismatched Password and Confirm Password', async () => {
    const otpRes = await sendOtp('9876543214');
    const reg = await registerCustomer({
      fullName: 'Rohan Verma',
      mobile: '9876543214',
      email: 'mismatch@example.com',
      password: 'Password123',
      confirmPassword: 'Password456',
      otp: otpRes.body.devOtp,
    });
    expect(reg.status).toBe(400);
    expect(reg.body.code).toBe('PASSWORD_MISMATCH');
  });

  it('07. Blocks duplicate mobile number registration with HTTP 409', async () => {
    const otp1 = await sendOtp('9876543215');
    const first = await registerCustomer({
      fullName: 'Priya Nair',
      mobile: '9876543215',
      email: 'priya1@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otp1.body.devOtp,
    });
    expect(first.status).toBe(201);

    const otp2 = await sendOtp('9876543215');
    const second = await registerCustomer({
      fullName: 'Priya Duplicate',
      mobile: '9876543215',
      email: 'priya2@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otp2.body.devOtp,
    });
    expect(second.status).toBe(409);
    expect(second.body.code).toBe('DUPLICATE_MOBILE');
  });

  it('08. Blocks duplicate email registration (case-insensitive) with HTTP 409', async () => {
    const otp1 = await sendOtp('9876543216');
    const first = await registerCustomer({
      fullName: 'Kavita Joshi',
      mobile: '9876543216',
      email: 'Kavita.Joshi@Example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otp1.body.devOtp,
    });
    expect(first.status).toBe(201);

    const otp2 = await sendOtp('9876543217');
    const second = await registerCustomer({
      fullName: 'Kavita Second',
      mobile: '9876543217',
      email: 'kavita.joshi@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otp2.body.devOtp,
    });
    expect(second.status).toBe(409);
    expect(second.body.code).toBe('DUPLICATE_EMAIL');
  });

  it('09. Rejects registration when OTP is missing', async () => {
    const reg = await registerCustomer({
      fullName: 'Vikram Singh',
      mobile: '9876543218',
      email: 'vikram@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: '',
    });
    expect(reg.status).toBe(400);
    expect(reg.body.code).toBe('INVALID_OTP_FORMAT');
  });

  it('10. Rejects registration when OTP is wrong', async () => {
    const otpRes = await sendOtp('9876543219');
    const wrongOtp = otpRes.body.devOtp === '000000' ? '111111' : '000000';
    const reg = await registerCustomer({
      fullName: 'Vikram Singh',
      mobile: '9876543219',
      email: 'vikram2@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: wrongOtp,
    });
    expect(reg.status).toBe(400);
    expect(reg.body.code).toBe('OTP_INVALID');
  });

  it('11. Rejects expired OTP after 5-minute TTL', async () => {
    const t0 = new Date('2026-12-21T10:00:00.000Z');
    const gen = await generateDevelopmentOtp(
      { mobile: '9876543220', now: t0, isProduction: false },
      store
    );
    expect(gen.httpStatus).toBe(200);
    const code = String(gen.body.devOtp);

    const tExpired = new Date(t0.getTime() + 5 * 60 * 1000 + 1000);
    const verify = await verifyAndConsumeOtp(
      { mobile: '9876543220', otp: code, consume: true, now: tExpired },
      store
    );
    expect(verify.valid).toBe(false);
    expect(verify.httpStatus).toBe(400);
    expect(verify.code).toBe('OTP_EXPIRED');
  });

  it('12. Blocks OTP reuse (single-use atomic consumption)', async () => {
    const otpRes = await sendOtp('9876543221');
    const code = otpRes.body.devOtp;

    const first = await registerCustomer({
      fullName: 'Meera Iyer',
      mobile: '9876543221',
      email: 'meera1@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: code,
    });
    expect(first.status).toBe(201);

    // Attempt to verify the exact same OTP again
    const reuseRes = await fetch(`${baseUrl}/api/customers/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876543221', otp: code }),
    });
    const reuseBody = await reuseRes.json();
    expect(reuseRes.status).toBe(400);
    expect(reuseBody.code).toBe('OTP_NOT_FOUND_OR_USED');
  });

  it('13. Stores password hashed+salted (never plaintext) and never leaks sensitive fields in response', async () => {
    const otpRes = await sendOtp('9876543222');
    const plainPw = 'SuperSecret99';
    const reg = await registerCustomer({
      fullName: 'Siddharth Rao',
      mobile: '9876543222',
      email: 'sid@example.com',
      password: plainPw,
      confirmPassword: plainPw,
      otp: otpRes.body.devOtp,
    });
    expect(reg.status).toBe(201);

    const rawRecord = await store.findCustomerByEmail('sid@example.com');
    expect(rawRecord).not.toBeNull();
    expect(rawRecord?.password_hash).toBeTruthy();
    expect(rawRecord?.salt).toBeTruthy();
    expect(rawRecord?.password_hash).not.toBe(plainPw);
    expect((rawRecord?.password_hash || '').length).toBeGreaterThan(40);
    expect((rawRecord?.salt || '').length).toBeGreaterThan(16);

    const serialized = JSON.stringify(reg.body);
    expect(serialized).not.toContain(plainPw);
    expect(serialized).not.toContain('password_hash');
    expect(serialized).not.toContain('salt');
    expect(serialized).not.toContain('otp_hash');
  });

  it('14. Concurrent duplicate registration requests allow only one creation and block duplicate with 409', async () => {
    const otpRes = await sendOtp('9876543223');
    const payload = {
      fullName: 'Concurrent User',
      mobile: '9876543223',
      email: 'concurrent@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    };

    const [r1, r2] = await Promise.all([registerCustomer(payload), registerCustomer(payload)]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);
    expect(store.customers.size).toBe(1);
  });

  // ==================== LOGIN & SESSION TESTS (15–20) ====================

  it('15. Login using Mobile Number + Password succeeds, sets HttpOnly cookie, and updates lastLoginAt', async () => {
    const otpRes = await sendOtp('9876543224');
    await registerCustomer({
      fullName: 'Devika Menon',
      mobile: '9876543224',
      email: 'devika@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    const loginRes = await fetch(`${baseUrl}/api/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543224', password: 'Password123' }),
    });
    const loginBody = await loginRes.json();
    expect(loginRes.status).toBe(200);
    expect(loginBody.customer.mobile).toBe('9876543224');
    expect(loginBody.customer.lastLoginAt).toBeTruthy();
    expect(loginRes.headers.get('set-cookie')).toContain('customer_session=');
    expect(loginRes.headers.get('set-cookie')).toContain('HttpOnly');
  });

  it('16. Login using Email + Password succeeds', async () => {
    const otpRes = await sendOtp('9876543225');
    await registerCustomer({
      fullName: 'Aarav Kulkarni',
      mobile: '9876543225',
      email: 'aarav@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    const loginRes = await fetch(`${baseUrl}/api/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'AARAV@EXAMPLE.COM', password: 'Password123' }),
    });
    const loginBody = await loginRes.json();
    expect(loginRes.status).toBe(200);
    expect(loginBody.customer.email).toBe('aarav@example.com');
  });

  it('17. Login rejects wrong password with HTTP 401', async () => {
    const otpRes = await sendOtp('9876543226');
    await registerCustomer({
      fullName: 'Nisha Gupta',
      mobile: '9876543226',
      email: 'nisha@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    const loginRes = await fetch(`${baseUrl}/api/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'nisha@example.com', password: 'WrongPassword9' }),
    });
    expect(loginRes.status).toBe(401);
  });

  it('18. Login rejects non-existent account with HTTP 401', async () => {
    const loginRes = await fetch(`${baseUrl}/api/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'nobody@example.com', password: 'Password123' }),
    });
    expect(loginRes.status).toBe(401);
  });

  it('19. Login rejects INACTIVE / deactivated account with HTTP 403', async () => {
    const otpRes = await sendOtp('9876543227');
    const reg = await registerCustomer({
      fullName: 'Inactive Tester',
      mobile: '9876543227',
      email: 'inactive@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    await store.updateCustomerStatus(reg.body.customer.id, 'suspended', new Date().toISOString());

    const loginRes = await fetch(`${baseUrl}/api/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543227', password: 'Password123' }),
    });
    const loginBody = await loginRes.json();
    expect(loginRes.status).toBe(403);
    expect(loginBody.code).toBe('ACCOUNT_INACTIVE');
  });

  it('20. Session persists via HttpOnly cookie on GET /me and is strictly revoked after POST /logout', async () => {
    const otpRes = await sendOtp('9876543228');
    const reg = await registerCustomer({
      fullName: 'Session User',
      mobile: '9876543228',
      email: 'session@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });
    const cookie = extractCookiePair(reg.setCookie, 'customer_session');
    expect(cookie).toBeTruthy();

    // Authenticated GET /me succeeds using HttpOnly cookie
    const meBefore = await fetch(`${baseUrl}/api/customers/me`, {
      headers: { Cookie: cookie! },
    });
    expect(meBefore.status).toBe(200);
    const meBody = await meBefore.json();
    expect(meBody.customer.email).toBe('session@example.com');

    // Cookie-authenticated POST /logout without CSRF header is blocked (403)
    const badCsrfLogout = await fetch(`${baseUrl}/api/customers/logout`, {
      method: 'POST',
      headers: { Cookie: cookie! },
    });
    expect(badCsrfLogout.status).toBe(403);

    // Logout with valid CSRF header revokes session server-side and clears cookie
    const logoutRes = await fetch(`${baseUrl}/api/customers/logout`, {
      method: 'POST',
      headers: {
        Cookie: cookie!,
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get('set-cookie')).toContain('Expires=Thu, 01 Jan 1970');

    // Reusing old cookie after logout fails with 401
    const meAfter = await fetch(`${baseUrl}/api/customers/me`, {
      headers: { Cookie: cookie! },
    });
    expect(meAfter.status).toBe(401);
  });

  // ==================== ADMIN PANEL & RBAC TESTS (21–28) ====================

  it('21. Unauthenticated requests to Admin Customer APIs are rejected with HTTP 401', async () => {
    const rStats = await fetch(`${baseUrl}/api/admin/customers/stats`);
    const rList = await fetch(`${baseUrl}/api/admin/customers`);
    expect(rStats.status).toBe(401);
    expect(rList.status).toBe(401);
  });

  it('22. Authenticated CUSTOMER session cannot access Admin Customer APIs (RBAC enforced)', async () => {
    const otpRes = await sendOtp('9876543229');
    const reg = await registerCustomer({
      fullName: 'Regular Customer',
      mobile: '9876543229',
      email: 'regular@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });
    const customerCookie = extractCookiePair(reg.setCookie, 'customer_session')!;

    const adminListRes = await fetch(`${baseUrl}/api/admin/customers`, {
      headers: { Cookie: customerCookie },
    });
    expect(adminListRes.status).toBe(401);
  });

  it('23. Admin GET /stats returns accurate live registration metrics', async () => {
    const statsRes = await fetch(`${baseUrl}/api/admin/customers/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(statsRes.status).toBe(200);
    const data = await statsRes.json();
    expect(data.stats).toEqual({
      totalCustomers: 0,
      todayRegistrations: 0,
      profileCompleted: 0,
      profileIncomplete: 0,
      mobileVerified: 0,
      mobileUnverified: 0,
    });
  });

  it('24. Newly registered customer immediately appears in Admin list and updates Admin stats', async () => {
    const otpRes = await sendOtp('9876543230');
    await registerCustomer({
      fullName: 'Fresh Registrant',
      mobile: '9876543230',
      email: 'fresh@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    const [statsRes, listRes] = await Promise.all([
      fetch(`${baseUrl}/api/admin/customers/stats`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
      fetch(`${baseUrl}/api/admin/customers`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
    ]);

    const statsBody = await statsRes.json();
    const listBody = await listRes.json();

    expect(statsBody.stats).toEqual({
      totalCustomers: 1,
      todayRegistrations: 1,
      profileCompleted: 0,
      profileIncomplete: 1,
      mobileVerified: 1,
      mobileUnverified: 0,
    });
    expect(listBody.customers).toHaveLength(1);
    expect(listBody.customers[0].fullName).toBe('Fresh Registrant');
    expect(listBody.customers[0].mobile).toBe('9876543230');
  });

  it('25. Admin search (name/mobile/email), status filter, registrationDate filter, and pagination work accurately', async () => {
    const users = [
      { fullName: 'Aditi Rao', mobile: '9876543231', email: 'aditi@example.com' },
      { fullName: 'Bharat Kumar', mobile: '9876543232', email: 'bharat@example.com' },
      { fullName: 'Chitra Patel', mobile: '9876543233', email: 'chitra@example.com' },
    ];
    for (const u of users) {
      const otp = await sendOtp(u.mobile);
      await registerCustomer({
        ...u,
        password: 'Password123',
        confirmPassword: 'Password123',
        otp: otp.body.devOtp,
      });
    }

    // Search by mobile
    const searchMobile = await (
      await fetch(`${baseUrl}/api/admin/customers?search=9876543232`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
    ).json();
    expect(searchMobile.customers).toHaveLength(1);
    expect(searchMobile.customers[0].fullName).toBe('Bharat Kumar');

    // Pagination page=1, limit=2
    const page1 = await (
      await fetch(`${baseUrl}/api/admin/customers?page=1&limit=2`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
    ).json();
    expect(page1.customers).toHaveLength(2);
    expect(page1.pagination.total).toBe(3);
    expect(page1.pagination.totalPages).toBe(2);
    expect(page1.pagination.hasNextPage).toBe(true);

    // Registration date filter for today
    const today = new Date().toISOString().slice(0, 10);
    const byDate = await (
      await fetch(`${baseUrl}/api/admin/customers?registrationDate=${today}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
    ).json();
    expect(byDate.customers).toHaveLength(3);
  });

  it('26. Admin GET /api/admin/customers/:id returns safe details with zero sensitive fields leaked', async () => {
    const otpRes = await sendOtp('9876543234');
    const reg = await registerCustomer({
      fullName: 'Safe Details User',
      mobile: '9876543234',
      email: 'safe@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    const detailRes = await fetch(`${baseUrl}/api/admin/customers/${reg.body.customer.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(detailRes.status).toBe(200);
    const detailBody = await detailRes.json();
    expect(detailBody.customer.fullName).toBe('Safe Details User');

    const rawJson = JSON.stringify(detailBody);
    expect(rawJson).not.toContain('password_hash');
    expect(rawJson).not.toContain('salt');
    expect(rawJson).not.toContain('otp_hash');
    expect(rawJson).not.toContain('Password123');
  });

  it('27. Admin PATCH /:id/status deactivates customer, revokes active sessions immediately, and re-activation restores login', async () => {
    const otpRes = await sendOtp('9876543235');
    const reg = await registerCustomer({
      fullName: 'Toggle User',
      mobile: '9876543235',
      email: 'toggle@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });
    const custId = reg.body.customer.id;
    const custCookie = extractCookiePair(reg.setCookie, 'customer_session')!;

    // Deactivate via Admin API
    const deactivateRes = await fetch(`${baseUrl}/api/admin/customers/${custId}/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'INACTIVE' }),
    });
    const deactivateBody = await deactivateRes.json();
    expect(deactivateRes.status).toBe(200);
    expect(deactivateBody.customer.accountStatus).toBe('INACTIVE');
    expect(auditLogs.length).toBeGreaterThanOrEqual(1);

    // Existing customer session cookie is immediately invalidated
    const meAfterDeactivate = await fetch(`${baseUrl}/api/customers/me`, {
      headers: { Cookie: custCookie },
    });
    expect(meAfterDeactivate.status).toBe(401);

    // Re-activate via Admin API
    const activateRes = await fetch(`${baseUrl}/api/admin/customers/${custId}/status`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
    expect(activateRes.status).toBe(200);

    // Login succeeds again
    const loginRes = await fetch(`${baseUrl}/api/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543235', password: 'Password123' }),
    });
    expect(loginRes.status).toBe(200);
  });

  it('28. Cookie-authenticated Admin state-changing PATCH without CSRF header/origin is rejected with HTTP 403', async () => {
    const otpRes = await sendOtp('9876543236');
    const reg = await registerCustomer({
      fullName: 'CSRF Target',
      mobile: '9876543236',
      email: 'csrf@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      otp: otpRes.body.devOtp,
    });

    const badCsrf = await fetch(`${baseUrl}/api/admin/customers/${reg.body.customer.id}/status`, {
      method: 'PATCH',
      headers: {
        Cookie: `admin_session=${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'INACTIVE' }),
    });
    expect(badCsrf.status).toBe(403);

    const goodCsrf = await fetch(`${baseUrl}/api/admin/customers/${reg.body.customer.id}/status`, {
      method: 'PATCH',
      headers: {
        Cookie: `admin_session=${adminToken}`,
        'X-Requested-With': 'XMLHttpRequest',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status: 'INACTIVE' }),
    });
    expect(goodCsrf.status).toBe(200);
  });

  // ==================== DEVELOPMENT OTP & PRODUCTION GUARD TESTS (29–32) ====================

  it('29. Development OTP stores OTP hashed+salted (never plaintext) and invalidates previous unused OTP on resend', async () => {
    const first = await sendOtp('9876543237');
    expect(first.status).toBe(200);
    const firstCode = first.body.devOtp;

    // Stored OTP is hashed, not plaintext
    expect(store.otps[0].otp_hash).not.toBe(firstCode);
    expect(store.otps[0].otp_salt.length).toBeGreaterThan(10);

    // Resend invalidates previous OTP
    const second = await sendOtp('9876543237');
    expect(second.status).toBe(200);
    expect(store.otps[0].consumed_at).toBeTruthy();

    // Latest OTP verifies cleanly
    const verifyLatest = await fetch(`${baseUrl}/api/customers/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876543237', otp: second.body.devOtp }),
    });
    expect(verifyLatest.status).toBe(200);
  });

  it('30. OTP verification enforces max 5 failed attempts and locks the OTP with HTTP 429', async () => {
    const gen = await sendOtp('9876543238');
    const wrong = gen.body.devOtp === '111111' ? '222222' : '111111';

    for (let i = 1; i <= 4; i++) {
      const attempt = await fetch(`${baseUrl}/api/customers/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: '9876543238', otp: wrong }),
      });
      expect(attempt.status).toBe(400);
    }

    const fifth = await fetch(`${baseUrl}/api/customers/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876543238', otp: wrong }),
    });
    const fifthBody = await fifth.json();
    expect(fifth.status).toBe(429);
    expect(fifthBody.code).toBe('OTP_MAX_ATTEMPTS_EXCEEDED');
  });

  it('31. OTP resend enforces max 5 sends per 15-minute window and blocks 6th request with HTTP 429', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await sendOtp('9876543239');
      expect(res.status).toBe(200);
    }
    const sixth = await sendOtp('9876543239');
    expect(sixth.status).toBe(429);
    expect(sixth.body.code).toBe('OTP_RESEND_LIMIT_EXCEEDED');
  });

  it('32. Development OTP is strictly disabled in production (HTTP 403) and production Atlas guard fails closed (HTTP 503) when DB disconnected', async () => {
    isProdFlag = true;
    const prodOtp = await sendOtp('9876543240');
    expect(prodOtp.status).toBe(403);
    expect(prodOtp.body.code).toBe('DEV_OTP_DISABLED_IN_PRODUCTION');

    // Production Atlas-guarded route fails closed with 503 when MongoDB Atlas is not connected
    const prodGuardRes = await fetch(`${baseUrl}/api/prod-atlas-guard/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: '9876543240', password: 'Password123' }),
    });
    expect(prodGuardRes.status).toBe(503);
  });

  // ==================== IDOR & CUSTOMER-ONLY ROLE ENFORCEMENT (33–34) ====================

  it('33. Prevents IDOR: Customer A cannot access Customer B profile via query params, customer routes, or admin routes', async () => {
    const otpA = await sendOtp('9876543241');
    const regA = await registerCustomer({
      fullName: 'Customer Alpha',
      mobile: '9876543241',
      email: 'alpha@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      otp: otpA.body.devOtp,
    });
    expect(regA.status).toBe(201);
    const cookieA = String(regA.setCookie || '').split(';')[0];
    expect(cookieA).toContain('customer_session=');
    const customerAId = regA.body.customer.id;

    const otpB = await sendOtp('9876543242');
    const regB = await registerCustomer({
      fullName: 'Customer Beta',
      mobile: '9876543242',
      email: 'beta@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      otp: otpB.body.devOtp,
    });
    expect(regB.status).toBe(201);
    const customerBId = regB.body.customer.id;

    // 1. Even if Customer A supplies Customer B's id in query string, /me strictly returns Customer A
    const meTampered = await fetch(`${baseUrl}/api/customers/me?id=${encodeURIComponent(customerBId)}`, {
      headers: { Cookie: cookieA },
    });
    expect(meTampered.status).toBe(200);
    const meBody = await meTampered.json();
    expect(meBody.customer.id).toBe(customerAId);
    expect(meBody.customer.email).toBe('alpha@example.com');

    // 2. Direct /api/customers/:otherId route is not exposed to customers
    const directOther = await fetch(`${baseUrl}/api/customers/${encodeURIComponent(customerBId)}`, {
      headers: { Cookie: cookieA },
    });
    expect([401, 403, 404]).toContain(directOther.status);

    // 3. Admin detail endpoint strictly blocks Customer A cookie
    const adminOther = await fetch(`${baseUrl}/api/admin/customers/${encodeURIComponent(customerBId)}`, {
      headers: { Cookie: cookieA },
    });
    expect(adminOther.status).toBe(401);
  });

  it('34. Strictly assigns CUSTOMER role on registration even if client attempts role=ASTROLOGER or ADMIN', async () => {
    const otpRes = await sendOtp('9876543243');
    const reg = await registerCustomer({
      fullName: 'Role Tamper Test',
      mobile: '9876543243',
      email: 'roletamper@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      otp: otpRes.body.devOtp,
      role: 'ASTROLOGER',
      walletBalance: 99999,
    });
    expect(reg.status).toBe(201);
    expect(reg.body.customer.role).toBe('CUSTOMER');
    expect(reg.body.customer.walletBalance).toBe(0);

    const raw = await store.findCustomerByEmail('roletamper@example.com');
    expect(raw?.role).toBe('CUSTOMER');
    expect(raw?.wallet_balance).toBe(0);
  });
});

