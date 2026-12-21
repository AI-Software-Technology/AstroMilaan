import { Router, Request, Response } from 'express';
import { asCleanString } from '../db/database';
import { AdminUserModel } from '../db/models';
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
  AuthenticatedAdminRequest,
} from '../auth/adminAuth';

export const adminAuthRouter = Router();

// POST /api/admin/auth/login
adminAuthRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawEmail = asCleanString(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawEmail || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const email = rawEmail.toLowerCase();
    const rateCheck = checkLoginRateLimit(email);
    if (!rateCheck.allowed) {
      res.status(429).json({
        error: `Too many failed login attempts. Please wait ${rateCheck.waitSeconds} seconds before trying again.`,
      });
      return;
    }

    const admin = await AdminUserModel.findOne({ email }).select('-_id').lean();

    if (!admin) {
      recordFailedLoginAttempt(email);
      res.status(401).json({ error: 'Invalid admin credentials' });
      return;
    }

    if (admin.status !== 'active') {
      res.status(403).json({ error: 'Admin account has been suspended. Please contact Super Admin.' });
      return;
    }

    const isMatch = verifyPassword(password, admin.password_hash, admin.salt);
    if (!isMatch) {
      recordFailedLoginAttempt(email);
      res.status(401).json({ error: 'Invalid admin credentials' });
      return;
    }

    recordSuccessfulLogin(email);
    const { token, expiresAt } = await createAdminSession(admin.id);

    await logAdminAction(admin.id, admin.email, 'LOGIN', 'admin_user', admin.id, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });

    const isProd = process.env.NODE_ENV === 'production';
    const cookieFlags = [
      `admin_session=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${24 * 60 * 60}`,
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
        status: admin.status,
      },
    });
  } catch (error) {
    console.error('Admin login failed:', error);
    res.status(500).json({ error: 'Failed to authenticate admin' });
  }
});

// GET /api/admin/auth/me
adminAuthRouter.get('/me', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  res.json({ admin: req.admin });
});

// POST /api/admin/auth/logout
adminAuthRouter.post('/logout', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (typeof req.headers['x-admin-token'] === 'string') {
      token = req.headers['x-admin-token'].trim();
    } else if (req.headers.cookie) {
      const cookies = req.headers.cookie.split(';').map(c => c.trim());
      const match = cookies.find(c => c.startsWith('admin_session='));
      if (match) {
        token = decodeURIComponent(match.substring('admin_session='.length));
      }
    }

    if (token) {
      await deleteAdminSession(token);
    }

    if (req.admin) {
      await logAdminAction(req.admin.id, req.admin.email, 'LOGOUT', 'admin_user', req.admin.id);
    }

    res.setHeader(
      'Set-Cookie',
      'admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT'
    );

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    console.error('Admin logout failed:', error);
    res.status(500).json({ error: 'Failed to complete logout' });
  }
});

// POST /api/admin/auth/setup-demo (For development environment initial admin access if needed)
adminAuthRouter.post('/setup-demo', async (req: Request, res: Response): Promise<void> => {
  try {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ error: 'Demo setup is disabled in production' });
      return;
    }

    const email = (asCleanString(req.body?.email) || 'admin@platform.com').toLowerCase();
    const temporaryPassword =
      typeof req.body?.password === 'string' && req.body.password.length > 0
        ? req.body.password
        : 'Admin@SecurePass2026!';
    const name = asCleanString(req.body?.name) || 'Platform Super Admin';

    const existing = await AdminUserModel.findOne({ email }).select('id').lean();
    const { hash, salt } = hashPassword(temporaryPassword);
    const now = new Date().toISOString();

    if (existing) {
      await AdminUserModel.updateOne(
        { id: existing.id },
        {
          $set: {
            password_hash: hash,
            salt,
            role: 'super_admin',
            status: 'active',
            updated_at: now,
          },
        }
      );
      res.json({ success: true, message: 'Admin credentials rotated', email, temporaryPassword });
      return;
    }

    const id = `admin_${Date.now()}`;
    await AdminUserModel.create({
      id,
      email,
      name,
      password_hash: hash,
      salt,
      role: 'super_admin',
      status: 'active',
      created_at: now,
      updated_at: now,
      last_login_at: null,
    });

    res.json({ success: true, message: 'Super Admin created successfully', email, temporaryPassword });
  } catch (error) {
    console.error('Admin demo setup failed:', error);
    res.status(500).json({ error: 'Failed to initialize demo admin account' });
  }
});
