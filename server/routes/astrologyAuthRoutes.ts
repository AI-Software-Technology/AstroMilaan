/**
 * ASTRO MILAAN — Dedicated Astrology Customer Authentication Routes (`/api/astrology/auth`)
 *
 * Strictly isolated from Matrimonial (`customer_session`), Astrologer Portal, and Admin (`admin_session`).
 * Endpoints:
 *   POST /api/astrology/auth/register
 *   POST /api/astrology/auth/verify-otp
 *   POST /api/astrology/auth/resend-otp
 *   POST /api/astrology/auth/login
 *   GET  /api/astrology/auth/me
 *   POST /api/astrology/auth/logout
 *   POST /api/astrology/auth/forgot-password
 *   POST /api/astrology/auth/reset-password
 */
import { Router, type Request, type Response } from 'express';
import {
  clearAstrologySessionCookie,
  createAstrologyCustomerAuthMiddleware,
  extractAstrologySessionCookie,
  hashAstrologySessionToken,
  setAstrologySessionCookie,
  verifyAstrologyCookieCsrf,
  type AuthenticatedAstrologyCustomerRequest,
} from '../auth/astrologyCustomerAuth';
import {
  forgotAstrologyPassword,
  loginAstrologyCustomer,
  mongoAstrologyCustomerAuthStore,
  registerAstrologyCustomer,
  resendAstrologyOtp,
  resetAstrologyPassword,
  verifyAstrologyOtp,
  type AstrologyCustomerAuthStore,
} from '../services/astrologyCustomerAuthService';
import {
  defaultAstrologyOtpDeliveryProvider,
  type AstrologyOtpDeliveryProvider,
} from '../services/astrologyOtpDelivery';
import { SlidingWindowRateLimiter } from '../services/rateLimitService';
import { recordAstrologyCustomerActivity } from '../services/astrologyActivityService';

export interface AstrologyAuthRouterDeps {
  store?: AstrologyCustomerAuthStore;
  otpDeliveryProvider?: AstrologyOtpDeliveryProvider;
  rateLimiter?: SlidingWindowRateLimiter;
  getNow?: () => Date;
}

const defaultAstrologyAuthRateLimiter = new SlidingWindowRateLimiter();

function getClientIp(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return String(ip).trim();
}

export function createAstrologyAuthRouter(deps: AstrologyAuthRouterDeps = {}): Router {
  const router = Router();
  const store = deps.store || mongoAstrologyCustomerAuthStore;
  const otpDeliveryProvider = deps.otpDeliveryProvider || defaultAstrologyOtpDeliveryProvider;
  const limiter = deps.rateLimiter || defaultAstrologyAuthRateLimiter;
  const getNow = deps.getNow || (() => new Date());

  const requireAstrologyAuth = createAstrologyCustomerAuthMiddleware(
    {
      findActiveSessionByTokenHash: (tokenHash, now) => store.findActiveSessionByTokenHash(tokenHash, now),
      findCustomerById: (customerId) => store.findCustomerById(customerId),
      touchSessionActivity: (sessionId, now) => store.touchSessionActivity(sessionId, now),
    },
    getNow
  );

  // Disable caching on all auth responses
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // --------------------------------------------------------------------------
  // POST /api/astrology/auth/register
  // --------------------------------------------------------------------------
  router.post('/register', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const nowMs = getNow().getTime();
      const ipLimit = limiter.checkAndConsume(`astro_auth:register:ip:${ip}`, 12, 15 * 60 * 1000, nowMs);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many registration attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const outcome = await registerAstrologyCustomer((req.body || {}) as Record<string, unknown>, {
        store,
        otpDeliveryProvider,
        getNow,
      });

      if (outcome.httpStatus === 201) {
        const customerObj = (outcome.body as Record<string, unknown>)?.customer as
          | Record<string, unknown>
          | undefined;
        const createdCustomerId =
          typeof customerObj?.customer_id === 'string'
            ? customerObj.customer_id
            : typeof (outcome.body as Record<string, unknown>)?.customerId === 'string'
              ? String((outcome.body as Record<string, unknown>).customerId)
              : '';
        if (createdCustomerId) {
          void recordAstrologyCustomerActivity({
            customerId: createdCustomerId,
            eventType: 'customer_registered',
            title: 'Registered Astrology Customer account',
            description:
              typeof customerObj?.full_name === 'string'
                ? `Account created for ${customerObj.full_name}.`
                : 'Account created on Astro Milaan.',
            referenceType: 'customer',
            referenceId: createdCustomerId,
            actorRole: 'customer',
            createdAt: getNow().toISOString(),
          });
        }
      }

      res.status(outcome.httpStatus).json(outcome.body);
    } catch {
      res.status(500).json({ error: 'Unable to complete registration right now. Please try again.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/astrology/auth/verify-otp
  // --------------------------------------------------------------------------
  router.post('/verify-otp', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const nowMs = getNow().getTime();
      const ipLimit = limiter.checkAndConsume(`astro_auth:verify_otp:ip:${ip}`, 25, 15 * 60 * 1000, nowMs);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many OTP verification attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const outcome = await verifyAstrologyOtp((req.body || {}) as Record<string, unknown>, {
        store,
        otpDeliveryProvider,
        getNow,
      });

      res.status(outcome.httpStatus).json(outcome.body);
    } catch {
      res.status(500).json({ error: 'Unable to verify OTP right now. Please try again.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/astrology/auth/resend-otp
  // --------------------------------------------------------------------------
  router.post('/resend-otp', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const nowMs = getNow().getTime();
      const ipLimit = limiter.checkAndConsume(`astro_auth:resend_otp:ip:${ip}`, 15, 15 * 60 * 1000, nowMs);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many OTP resend requests. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const outcome = await resendAstrologyOtp((req.body || {}) as Record<string, unknown>, {
        store,
        otpDeliveryProvider,
        getNow,
      });

      res.status(outcome.httpStatus).json(outcome.body);
    } catch {
      res.status(500).json({ error: 'Unable to resend OTP right now. Please try again.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/astrology/auth/login
  // --------------------------------------------------------------------------
  router.post('/login', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const nowMs = getNow().getTime();
      const ipLimit = limiter.checkAndConsume(`astro_auth:login:ip:${ip}`, 20, 15 * 60 * 1000, nowMs);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many login attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const rawId = String(
        req.body?.identifier || req.body?.email || req.body?.mobile_number || req.body?.mobile || ''
      )
        .trim()
        .toLowerCase();
      if (rawId) {
        const acctLimit = limiter.checkAndConsume(`astro_auth:login:id:${rawId}`, 8, 5 * 60 * 1000, nowMs);
        if (!acctLimit.allowed) {
          res.status(429).json({
            error: `Too many login attempts for this account. Please wait ${acctLimit.retryAfterSeconds} seconds.`,
            code: 'RATE_LIMITED',
          });
          return;
        }
      }

      const outcome = await loginAstrologyCustomer(
        (req.body || {}) as Record<string, unknown>,
        {
          userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
          ipAddress: ip,
        },
        { store, otpDeliveryProvider, getNow }
      );

      if (outcome.httpStatus === 200 && outcome.sessionToken) {
        if (rawId) {
          limiter.resetKey(`astro_auth:login:id:${rawId}`);
        }
        setAstrologySessionCookie(req, res, outcome.sessionToken);
      }

      res.status(outcome.httpStatus).json(outcome.body);
    } catch {
      res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/astrology/auth/me
  // --------------------------------------------------------------------------
  router.get(
    '/me',
    requireAstrologyAuth,
    (req: AuthenticatedAstrologyCustomerRequest, res: Response): void => {
      res.json({
        authenticated: true,
        customer: req.astrologyCustomer,
      });
    }
  );

  // --------------------------------------------------------------------------
  // POST /api/astrology/auth/logout
  // --------------------------------------------------------------------------
  router.post('/logout', async (req: Request, res: Response): Promise<void> => {
    try {
      const rawToken = extractAstrologySessionCookie(req);
      if (rawToken && !verifyAstrologyCookieCsrf(req)) {
        res.status(403).json({
          error: 'Forbidden: Cross-site logout request rejected.',
          code: 'CSRF_VERIFICATION_FAILED',
        });
        return;
      }

      if (rawToken) {
        const tokenHash = hashAstrologySessionToken(rawToken);
        await store.revokeSessionByTokenHash(tokenHash, getNow());
      }

      clearAstrologySessionCookie(req, res);
      res.json({
        success: true,
        authenticated: false,
        message: 'Signed out of Astrology Customer account.',
      });
    } catch {
      res.status(500).json({ error: 'Unable to sign out right now.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/astrology/auth/forgot-password
  // --------------------------------------------------------------------------
  router.post('/forgot-password', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const nowMs = getNow().getTime();
      const ipLimit = limiter.checkAndConsume(`astro_auth:forgot_pwd:ip:${ip}`, 10, 15 * 60 * 1000, nowMs);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many password reset requests. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const outcome = await forgotAstrologyPassword((req.body || {}) as Record<string, unknown>, {
        store,
        otpDeliveryProvider,
        getNow,
      });

      res.status(outcome.httpStatus).json(outcome.body);
    } catch {
      res.status(500).json({ error: 'Unable to process password reset request right now.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/astrology/auth/reset-password
  // --------------------------------------------------------------------------
  router.post('/reset-password', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const nowMs = getNow().getTime();
      const ipLimit = limiter.checkAndConsume(`astro_auth:reset_pwd:ip:${ip}`, 15, 15 * 60 * 1000, nowMs);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many password reset attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const outcome = await resetAstrologyPassword((req.body || {}) as Record<string, unknown>, {
        store,
        otpDeliveryProvider,
        getNow,
      });

      if (outcome.httpStatus === 200) {
        clearAstrologySessionCookie(req, res);
      }

      res.status(outcome.httpStatus).json(outcome.body);
    } catch {
      res.status(500).json({ error: 'Unable to reset password right now. Please try again.' });
    }
  });

  return router;
}

export const astrologyAuthRouter = createAstrologyAuthRouter();
