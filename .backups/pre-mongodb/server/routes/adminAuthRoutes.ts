import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import {
  verifyPassword,
  createAdminSession,
  deleteAdminSession,
  requireAdminAuth,
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  recordSuccessfulLogin,
  logAdminAction,
  hashPassword,
  AuthenticatedAdminRequest
} from '../auth/adminAuth';

export const adminAuthRouter = Router();

// POST /api/admin/auth/login
adminAuthRouter.post('/login', (req: Request, res: Response): void => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const rateCheck = checkLoginRateLimit(email.toLowerCase().trim());
  if (!rateCheck.allowed) {
    res.status(429).json({
      error: `Too many failed login attempts. Please wait ${rateCheck.waitSeconds} seconds before trying again.`
    });
    return;
  }

  const admin = db.prepare('SELECT * FROM admin_users WHERE email = ?').get(email.toLowerCase().trim()) as any;

  if (!admin) {
    recordFailedLoginAttempt(email.toLowerCase().trim());
    res.status(401).json({ error: 'Invalid admin credentials' });
    return;
  }

  if (admin.status !== 'active') {
    res.status(403).json({ error: 'Admin account has been suspended. Please contact Super Admin.' });
    return;
  }

  const isMatch = verifyPassword(password, admin.password_hash, admin.salt);
  if (!isMatch) {
    recordFailedLoginAttempt(email.toLowerCase().trim());
    res.status(401).json({ error: 'Invalid admin credentials' });
    return;
  }

  recordSuccessfulLogin(email.toLowerCase().trim());
  const { token, expiresAt } = createAdminSession(admin.id);

  logAdminAction(admin.id, admin.email, 'LOGIN', 'admin_user', admin.id, {
    ip: req.ip,
    userAgent: req.headers['user-agent']
  });

  // Set secure HttpOnly cookie for production session management
  const isProd = process.env.NODE_ENV === 'production';
  const cookieFlags = [
    `admin_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${24 * 60 * 60}`
  ];
  if (isProd) {
    cookieFlags.push('Secure');
  }
  res.setHeader('Set-Cookie', cookieFlags.join('; '));

  res.json({
    token,
    expiresAt,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      status: admin.status
    }
  });
});

// GET /api/admin/auth/me
adminAuthRouter.get('/me', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  res.json({ admin: req.admin });
});

// POST /api/admin/auth/logout
adminAuthRouter.post('/logout', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.headers['x-admin-token']) {
    token = req.headers['x-admin-token'] as string;
  } else if (req.headers.cookie) {
    const cookies = req.headers.cookie.split(';').map(c => c.trim());
    const match = cookies.find(c => c.startsWith('admin_session='));
    if (match) {
      token = decodeURIComponent(match.substring('admin_session='.length));
    }
  }

  if (token) {
    deleteAdminSession(token);
  }

  if (req.admin) {
    logAdminAction(req.admin.id, req.admin.email, 'LOGOUT', 'admin_user', req.admin.id);
  }

  // Clear session cookie
  res.setHeader('Set-Cookie', 'admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT');

  res.json({ success: true, message: 'Logged out successfully' });
});

// POST /api/admin/auth/setup-demo (For development environment initial admin access if needed)
adminAuthRouter.post('/setup-demo', (req: Request, res: Response): void => {
  if (process.env.NODE_ENV === 'production') {
    res.status(403).json({ error: 'Demo setup is disabled in production' });
    return;
  }

  const email = (req.body.email || 'admin@platform.com').toLowerCase().trim();
  const temporaryPassword = req.body.password || 'Admin@SecurePass2026!';
  const name = req.body.name || 'Platform Super Admin';

  const existing = db.prepare('SELECT id FROM admin_users WHERE email = ?').get(email) as any;
  const { hash, salt } = hashPassword(temporaryPassword);
  const now = new Date().toISOString();

  if (existing) {
    db.prepare(`
      UPDATE admin_users
      SET password_hash = ?, salt = ?, role = 'super_admin', status = 'active'
      WHERE id = ?
    `).run(hash, salt, existing.id);
    res.json({ success: true, message: 'Admin credentials rotated', email, temporaryPassword });
    return;
  }

  const id = `admin_${Date.now()}`;
  db.prepare(`
    INSERT INTO admin_users (id, email, name, password_hash, salt, role, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'super_admin', 'active', ?)
  `).run(id, email, name, hash, salt, now);

  res.json({ success: true, message: 'Super Admin created successfully', email, temporaryPassword });
});
