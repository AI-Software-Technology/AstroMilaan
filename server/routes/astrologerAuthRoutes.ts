/**
 * ASTRO MILAAN — Dedicated Astrologer Authentication Routes (`/api/astrologer/auth`)
 *
 * Strictly isolated from Customer, Matrimonial, and Admin authentication.
 * - Accepts Astrologer Login ID (e.g. `ASTRO-000001`) OR registered email address.
 * - Enforces rate limiting and brute-force lockout protection.
 * - Generic error messages on login & forgot-password to block account enumeration.
 * - Mandatory first-login password change flow (`/change-password`).
 * - Single-use SHA-256 hashed password reset tokens with short expiry.
 */
import { Router, type Request, type Response } from 'express';
import {
  AstrologerAccountModel,
  AstrologerApplicationModel,
  AstrologerModel,
  AstrologerPasswordResetTokenModel,
} from '../db/models';
import {
  clearAstrologerSessionCookie,
  createAstrologerSession,
  requireAstrologerAuth,
  revokeAllAstrologerSessionsForAccount,
  revokeAstrologerSession,
  serializeSafeAstrologerAccount,
  setAstrologerSessionCookie,
  validateAstrologerCsrf,
  ASTROLOGER_REMEMBER_TTL_MS,
  ASTROLOGER_SESSION_TTL_MS,
  type AuthenticatedAstrologerRequest,
} from '../auth/astrologerAuth';
import {
  generateOpaqueToken,
  hashAstrologerPassword,
  hashSha256,
  normalizeEmail,
  validatePasswordStrength,
  verifyAstrologerPassword,
} from '../services/astrologerSecurity';
import { authRateLimiter } from '../services/rateLimitService';
import { recordAstrologerActivity } from '../services/astrologerService';
import {
  sendAstrologerPasswordResetEmail,
  sendPasswordChangedEmail,
} from '../services/astrologerEmailService';
import { smtpEmailService } from '../services/smtpEmailService';

export const astrologerAuthRouter = Router();

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const RESET_TOKEN_TTL_MIN = 30;

function clientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

astrologerAuthRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// POST /api/astrologer/auth/login
astrologerAuthRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  if (!validateAstrologerCsrf(req)) {
    res.status(403).json({ error: 'Invalid request origin.', code: 'CSRF_BLOCKED' });
    return;
  }

  const ip = clientIp(req);
  const ipLimit = authRateLimiter.checkAndConsume(`astro_login_ip:${ip}`, 20, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    res.status(429).json({
      error: `Too many login attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
      code: 'RATE_LIMITED',
    });
    return;
  }

  try {
    const rawIdentifier =
      typeof req.body?.loginId === 'string'
        ? req.body.loginId.trim()
        : typeof req.body?.email === 'string'
          ? req.body.email.trim()
          : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!rawIdentifier || !password) {
      res.status(400).json({ error: 'Login ID (or email) and password are required.' });
      return;
    }

    const isEmail = rawIdentifier.includes('@');
    const account = await AstrologerAccountModel.findOne(
      isEmail
        ? { email_normalized: normalizeEmail(rawIdentifier) }
        : { login_id: rawIdentifier.toUpperCase() }
    ).lean();

    if (!account) {
      // Check if an unapproved application matches so we return an honest non-sensitive status message
      if (isEmail) {
        const pendingApp = await AstrologerApplicationModel.findOne({
          email_normalized: normalizeEmail(rawIdentifier),
        })
          .sort({ submitted_at: -1 })
          .select('status -_id')
          .lean();
        if (pendingApp?.status === 'PENDING_REVIEW' || pendingApp?.status === 'UNDER_REVIEW') {
          res.status(403).json({
            error: 'Your astrologer application is still pending Admin review. Login access unlocks only after approval.',
            code: 'APPLICATION_PENDING',
          });
          return;
        }
        if (pendingApp?.status === 'REJECTED') {
          res.status(403).json({
            error: 'This application was not approved. Please check your email or submit a new application.',
            code: 'APPLICATION_REJECTED',
          });
          return;
        }
      }
      res.status(401).json({ error: 'Invalid login credentials.', code: 'INVALID_CREDENTIALS' });
      return;
    }

    if (account.locked_until && new Date(account.locked_until).getTime() > Date.now()) {
      res.status(423).json({
        error: 'Account temporarily locked due to repeated failed attempts. Please try again later.',
        code: 'ACCOUNT_LOCKED',
      });
      return;
    }

    const passwordValid = verifyAstrologerPassword(password, account.password_hash, account.password_salt);
    if (!passwordValid) {
      const nextAttempts = Number(account.failed_login_attempts || 0) + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
      await AstrologerAccountModel.updateOne(
        { id: account.id },
        {
          $set: {
            failed_login_attempts: shouldLock ? 0 : nextAttempts,
            locked_until: shouldLock ? new Date(Date.now() + LOCKOUT_MS).toISOString() : null,
            updated_at: new Date().toISOString(),
          },
        }
      );
      await recordAstrologerActivity({
        eventType: shouldLock ? 'LOGIN_LOCKED' : 'LOGIN_FAILED',
        applicationId: account.application_id,
        astrologerId: account.astrologer_id,
        accountId: account.id,
        loginId: account.login_id,
        actorRole: 'astrologer',
        summary: shouldLock
          ? `Account ${account.login_id} temporarily locked after repeated failed login attempts.`
          : `Failed login attempt for ${account.login_id}.`,
      });
      res.status(401).json({ error: 'Invalid login credentials.', code: 'INVALID_CREDENTIALS' });
      return;
    }

    if (account.account_status !== 'ACTIVE') {
      res.status(403).json({
        error:
          account.account_status === 'SUSPENDED'
            ? 'Your astrologer account is currently suspended. Contact Admin support.'
            : 'Your astrologer account has been disabled.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const now = new Date().toISOString();
    await AstrologerAccountModel.updateOne(
      { id: account.id },
      {
        $set: {
          failed_login_attempts: 0,
          locked_until: null,
          login_status: 'LOGGED_IN',
          last_login_at: now,
          updated_at: now,
        },
      }
    );

    const { token } = await createAstrologerSession({
      account,
      rememberMe,
      userAgent: req.headers['user-agent'] || null,
      ipAddress: ip,
    });
    setAstrologerSessionCookie(
      req,
      res,
      token,
      rememberMe ? ASTROLOGER_REMEMBER_TTL_MS : ASTROLOGER_SESSION_TTL_MS
    );

    const profile = await AstrologerModel.findOne({ id: account.astrologer_id }).lean();

    await recordAstrologerActivity({
      eventType: 'LOGIN_SUCCESS',
      applicationId: account.application_id,
      astrologerId: account.astrologer_id,
      accountId: account.id,
      loginId: account.login_id,
      actorRole: 'astrologer',
      actorId: account.id,
      actorEmail: account.email_normalized,
      summary: `Astrologer ${account.login_id} signed in.`,
    });

    res.json({
      success: true,
      mustChangePassword: Boolean(account.must_change_password),
      astrologer: serializeSafeAstrologerAccount({ ...account, login_status: 'LOGGED_IN', last_login_at: now }, profile),
    });
  } catch {
    res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
});

// GET /api/astrologer/auth/me
astrologerAuthRouter.get('/me', requireAstrologerAuth, (req: AuthenticatedAstrologerRequest, res: Response): void => {
  res.json({
    authenticated: true,
    astrologer: serializeSafeAstrologerAccount(req.astrologerAccount!, req.astrologerProfile),
  });
});

// POST /api/astrologer/auth/logout
astrologerAuthRouter.post('/logout', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  if (!validateAstrologerCsrf(req)) {
    res.status(403).json({ error: 'Invalid request origin.', code: 'CSRF_BLOCKED' });
    return;
  }
  try {
    const cookieHeader = req.headers.cookie || '';
    const match = cookieHeader
      .split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith('astrologer_session='));
    if (match) {
      const token = decodeURIComponent(match.slice('astrologer_session='.length));
      if (token) await revokeAstrologerSession(token);
    }
    clearAstrologerSessionCookie(req, res);
    res.json({ success: true });
  } catch {
    clearAstrologerSessionCookie(req, res);
    res.json({ success: true });
  }
});

// POST /api/astrologer/auth/change-password (works during mandatory first login AND normal settings)
astrologerAuthRouter.post(
  '/change-password',
  requireAstrologerAuth,
  async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
    try {
      const account = req.astrologerAccount!;
      const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : newPassword;

      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'Current password and new password are required.' });
        return;
      }
      if (newPassword !== confirmPassword) {
        res.status(400).json({ error: 'New password and confirmation do not match.' });
        return;
      }
      if (currentPassword === newPassword) {
        res.status(400).json({ error: 'New password must be different from your current password.' });
        return;
      }
      const strengthError = validatePasswordStrength(newPassword);
      if (strengthError) {
        res.status(400).json({ error: strengthError, code: 'WEAK_PASSWORD' });
        return;
      }

      if (!verifyAstrologerPassword(currentPassword, account.password_hash, account.password_salt)) {
        res.status(401).json({ error: 'Current password is incorrect.', code: 'INVALID_CURRENT_PASSWORD' });
        return;
      }

      const { hash, salt } = hashAstrologerPassword(newPassword);
      const now = new Date().toISOString();

      await AstrologerAccountModel.updateOne(
        { id: account.id },
        {
          $set: {
            password_hash: hash,
            password_salt: salt,
            must_change_password: false,
            password_changed_at: now,
            temp_password_issued_at: null,
            updated_at: now,
          },
        }
      );

      // Rotate session: revoke old sessions and issue a clean fresh one
      await revokeAllAstrologerSessionsForAccount(account.id);
      const { token } = await createAstrologerSession({
        account: { ...account, must_change_password: false },
        userAgent: req.headers['user-agent'] || null,
        ipAddress: clientIp(req),
      });
      setAstrologerSessionCookie(req, res, token);

      await recordAstrologerActivity({
        eventType: 'PASSWORD_CHANGED',
        applicationId: account.application_id,
        astrologerId: account.astrologer_id,
        accountId: account.id,
        loginId: account.login_id,
        actorRole: 'astrologer',
        actorId: account.id,
        actorEmail: account.email_normalized,
        summary: `Password changed for ${account.login_id}. Temporary password invalidated.`,
      });

      const profile = await AstrologerModel.findOne({ id: account.astrologer_id }).lean();
      if (smtpEmailService.isConfigured()) {
        void sendPasswordChangedEmail({
          to: account.email,
          recipientName: profile?.name || account.login_id,
          accountTypeLabel: 'Astrologer Portal',
          loginUrl: undefined,
        }).catch(() => {
          // Non-blocking: safe failure already logged inside smtpEmailService
        });
      }
      res.json({
        success: true,
        message: 'Password updated successfully.',
        astrologer: serializeSafeAstrologerAccount(
          { ...account, must_change_password: false, password_changed_at: now },
          profile
        ),
      });
    } catch {
      res.status(500).json({ error: 'Unable to update password right now.' });
    }
  }
);

// POST /api/astrologer/auth/forgot-password (always returns generic success to prevent enumeration)
astrologerAuthRouter.post('/forgot-password', async (req: Request, res: Response): Promise<void> => {
  if (!validateAstrologerCsrf(req)) {
    res.status(403).json({ error: 'Invalid request origin.', code: 'CSRF_BLOCKED' });
    return;
  }

  const ip = clientIp(req);
  const limit = authRateLimiter.checkAndConsume(`astro_forgot:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    res.status(429).json({
      error: `Too many password reset requests. Please try again in ${limit.retryAfterSeconds} seconds.`,
    });
    return;
  }

  try {
    const rawIdentifier =
      typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim()
        : typeof req.body?.email === 'string'
          ? req.body.email.trim()
          : '';

    if (!rawIdentifier) {
      res.status(400).json({ error: 'Enter your registered email address or Astrologer Login ID.' });
      return;
    }

    const isEmail = rawIdentifier.includes('@');
    const account = await AstrologerAccountModel.findOne(
      isEmail
        ? { email_normalized: normalizeEmail(rawIdentifier) }
        : { login_id: rawIdentifier.toUpperCase() }
    ).lean();

    if (account && account.account_status === 'ACTIVE') {
      const profile = await AstrologerModel.findOne({ id: account.astrologer_id }).select('name').lean();
      const rawToken = generateOpaqueToken(32);
      const tokenHash = hashSha256(rawToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_MIN * 60 * 1000);

      await AstrologerPasswordResetTokenModel.create({
        token_hash: tokenHash,
        account_id: account.id,
        login_id: account.login_id,
        email_normalized: account.email_normalized,
        created_at: now.toISOString(),
        expires_at: expiresAt,
        used_at: null,
        ip_address: ip,
      });

      const emailRes = await sendAstrologerPasswordResetEmail({
        to: account.email,
        fullName: profile?.name || account.login_id,
        loginId: account.login_id,
        resetToken: rawToken,
        expiresInMinutes: RESET_TOKEN_TTL_MIN,
      });

      await recordAstrologerActivity({
        eventType: emailRes.sent ? 'PASSWORD_RESET_REQUESTED' : 'PASSWORD_RESET_EMAIL_FAILED',
        applicationId: account.application_id,
        astrologerId: account.astrologer_id,
        accountId: account.id,
        loginId: account.login_id,
        actorRole: 'astrologer',
        summary: emailRes.sent
          ? `Password reset email sent for ${account.login_id}.`
          : `Password reset requested for ${account.login_id}, but email delivery failed (${emailRes.errorCategory || 'UNKNOWN'}).`,
      });
    }

    res.json({
      success: true,
      message:
        'If an active astrologer account matches that email or Login ID, a password reset link will be sent to the registered email address.',
    });
  } catch {
    res.status(500).json({ error: 'Unable to process password reset request right now.' });
  }
});

// POST /api/astrologer/auth/reset-password
astrologerAuthRouter.post('/reset-password', async (req: Request, res: Response): Promise<void> => {
  if (!validateAstrologerCsrf(req)) {
    res.status(403).json({ error: 'Invalid request origin.', code: 'CSRF_BLOCKED' });
    return;
  }

  try {
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : newPassword;

    if (!rawToken || !newPassword) {
      res.status(400).json({ error: 'Reset token and new password are required.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr, code: 'WEAK_PASSWORD' });
      return;
    }

    const tokenHash = hashSha256(rawToken);
    const nowIso = new Date().toISOString();
    const record = await AstrologerPasswordResetTokenModel.findOneAndUpdate(
      {
        token_hash: tokenHash,
        used_at: null,
        expires_at: { $gt: new Date() },
      },
      { $set: { used_at: nowIso } },
      { returnDocument: 'before', lean: true }
    );

    if (!record) {
      res.status(400).json({ error: 'This password reset link is invalid or has expired.', code: 'INVALID_RESET_TOKEN' });
      return;
    }

    const { hash, salt } = hashAstrologerPassword(newPassword);
    await AstrologerAccountModel.updateOne(
      { id: record.account_id },
      {
        $set: {
          password_hash: hash,
          password_salt: salt,
          must_change_password: false,
          password_changed_at: nowIso,
          failed_login_attempts: 0,
          locked_until: null,
          updated_at: nowIso,
        },
      }
    );

    await revokeAllAstrologerSessionsForAccount(record.account_id);

    await recordAstrologerActivity({
      eventType: 'PASSWORD_RESET_COMPLETED',
      accountId: record.account_id,
      loginId: record.login_id,
      actorRole: 'astrologer',
      summary: `Password reset completed via single-use token for ${record.login_id}.`,
    });

    if (smtpEmailService.isConfigured()) {
      const updatedAccount = await AstrologerAccountModel.findOne({ id: record.account_id })
        .select('email astrologer_id login_id')
        .lean();
      if (updatedAccount?.email) {
        const profile = await AstrologerModel.findOne({ id: updatedAccount.astrologer_id })
          .select('name')
          .lean();
        void sendPasswordChangedEmail({
          to: updatedAccount.email,
          recipientName: profile?.name || updatedAccount.login_id,
          accountTypeLabel: 'Astrologer Portal',
        }).catch(() => {
          // Non-blocking
        });
      }
    }

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now log in with your new password.',
    });
  } catch {
    res.status(500).json({ error: 'Unable to reset password right now.' });
  }
});
