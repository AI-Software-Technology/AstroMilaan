import { Router, Request, Response } from 'express';
import { asCleanString } from '../db/database';
import {
  ConsultationBillingPolicyModel,
  CustomerUserModel,
  type IConsultationBillingPolicy,
} from '../db/models';
import {
  clearCustomerSessionCookie,
  createCustomerSession,
  deleteCustomerSession,
  hashPassword,
  requireCustomerAuth,
  setCustomerSessionCookie,
  verifyPassword,
  type AuthenticatedCustomerRequest,
  type CustomerAuthStore,
  createCustomerAuthMiddleware,
} from '../auth/customerAuth';
import {
  extractAstrologySessionCookie,
  requireAstrologyCustomerAuth,
  type AuthenticatedAstrologyCustomerRequest,
} from '../auth/astrologyCustomerAuth';
import {
  checkConsultationWalletEligibility,
  DEFAULT_BILLING_POLICY_ID,
  getAstrologerFullProfile,
  mongoWalletEligibilityRepository,
  normalizeBillingPolicy,
  type WalletEligibilityRepository,
} from '../services/walletEligibilityService';

export interface WalletConsultationRouterDeps {
  authStore?: CustomerAuthStore;
  eligibilityRepo?: WalletEligibilityRepository;
  getBillingPolicy?: () => Promise<IConsultationBillingPolicy | null>;
  getAstrologerProfile?: (
    astrologerId: string,
    options: { sort?: 'helpful' | 'latest' | 'highest'; page?: number; limit?: number }
  ) => Promise<any | null>;
  dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
}

export function createWalletConsultationRouter(deps: WalletConsultationRouterDeps = {}): Router {
  const router = Router();
  const dataSource = deps.dataSource || 'mongodb-atlas';
  const customerAuthMiddleware = deps.authStore
    ? createCustomerAuthMiddleware(deps.authStore)
    : requireCustomerAuth;
  const eligibilityRepo = deps.eligibilityRepo || mongoWalletEligibilityRepository;
  const loadBillingPolicy =
    deps.getBillingPolicy ||
    (() => ConsultationBillingPolicyModel.findOne({ id: DEFAULT_BILLING_POLICY_ID }).select('-_id').lean());
  const loadAstrologerProfile = deps.getAstrologerProfile || getAstrologerFullProfile;

  // Supports dedicated Astrology Customer cookie (`astro_customer_session`) on wallet & consultation eligibility
  // while preserving legacy customerAuthMiddleware for backward compatibility & Phase-1 tests.
  const walletEligibilityAuthMiddleware: typeof customerAuthMiddleware = async (req, res, next) => {
    if (!deps.authStore && extractAstrologySessionCookie(req)) {
      await requireAstrologyCustomerAuth(req as AuthenticatedAstrologyCustomerRequest, res, () => {
        const astro = (req as AuthenticatedAstrologyCustomerRequest).astrologyCustomer;
        if (astro) {
          req.customer = {
            id: astro.customer_id,
            fullName: astro.full_name,
            email: astro.email,
            phone: astro.mobile_number,
            mobile: astro.mobile_number,
            role: 'CUSTOMER',
            accountStatus: astro.account_status === 'active' ? 'active' : 'suspended',
            mobileVerified: astro.mobile_verified,
            emailVerified: astro.email_verified,
            profileCompleted: astro.profile_completion_status === 'complete',
            profileCompletionPercent: astro.profile_completion_percent,
            registrationSource: 'ASTROLOGY_CUSTOMER',
            walletBalance: astro.wallet_balance,
            createdAt: astro.created_at,
            updatedAt: astro.updated_at,
            lastLoginAt: astro.last_login_at,
          };
        }
        next();
      });
      return;
    }
    return customerAuthMiddleware(req, res, next);
  };

  // ================= CUSTOMER AUTHENTICATION ================= //

  // POST /api/auth/customer/login
  router.post('/auth/customer/login', async (req: Request, res: Response): Promise<void> => {
    try {
      const email = asCleanString(req.body?.email)?.toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password || password.length < 6) {
        res.status(400).json({ error: 'Valid email and password (min 6 characters) are required.' });
        return;
      }

      const customer = deps.authStore?.findCustomerByEmail
        ? await deps.authStore.findCustomerByEmail(email)
        : await CustomerUserModel.findOne({ email }).select('-_id').lean();
      if (!customer) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      if (customer.account_status !== 'active') {
        res.status(403).json({ error: 'Your customer account is currently suspended.' });
        return;
      }

      // Verify password strictly via scrypt + timingSafeEqual (or configured server env demo password if legacy seed lacks hash)
      if (customer.password_hash && customer.salt) {
        const valid = verifyPassword(password, customer.password_hash, customer.salt);
        if (!valid) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }
      } else {
        const envDemoPassword = process.env.DEMO_CUSTOMER_PASSWORD?.trim();
        if (!envDemoPassword || password !== envDemoPassword) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }
      }

      const { token, expiresAt } = deps.authStore?.createSession
        ? await deps.authStore.createSession(customer.id)
        : await createCustomerSession(customer.id);
      setCustomerSessionCookie(req, res, token);

      res.json({
        token,
        expiresAt,
        dataSource,
        customer: {
          id: customer.id,
          fullName: customer.full_name,
          email: customer.email,
          phone: customer.phone,
          role: customer.role,
          walletBalance: Math.max(0, Number(customer.wallet_balance) || 0),
        },
      });
    } catch (error) {
      console.error('[CustomerAuth] Login failed:', error);
      res.status(500).json({ error: 'Unable to complete sign-in.' });
    }
  });

  // POST /api/auth/customer/register
  router.post('/auth/customer/register', async (req: Request, res: Response): Promise<void> => {
    try {
      const fullName = asCleanString(req.body?.fullName);
      const email = asCleanString(req.body?.email)?.toLowerCase();
      const phone = asCleanString(req.body?.phone);
      const city = asCleanString(req.body?.city) || 'Mumbai';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!fullName || !email || !phone || password.length < 6) {
        res.status(400).json({ error: 'Full name, email, phone, and password (min 6 chars) are required.' });
        return;
      }

      const existing = await CustomerUserModel.findOne({ email }).select('id').lean();
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const { hash, salt } = hashPassword(password);
      const now = new Date().toISOString();
      const id = `usr_${Date.now()}`;

      await CustomerUserModel.create({
        id,
        full_name: fullName,
        email,
        phone,
        password_hash: hash,
        salt,
        city,
        role: 'CUSTOMER',
        account_status: 'active',
        mobile_verified: false,
        email_verified: false,
        profile_completed: false,
        profile_completion_percent: 0,
        registration_source: 'ASTRO_MILAAN',
        last_login_at: now,
        is_reported: 0,
        membership_tier: 'Free Discovery',
        calling_minutes: 0,
        wallet_balance: 0, // New customer wallets start at ₹0 until a real payment in Phase 2
        created_at: now,
        updated_at: now,
      });

      const { token, expiresAt } = await createCustomerSession(id);
      setCustomerSessionCookie(req, res, token);
      res.status(201).json({
        token,
        expiresAt,
        customer: {
          id,
          fullName,
          email,
          phone,
          role: 'CUSTOMER',
          walletBalance: 0,
        },
      });
    } catch (error) {
      console.error('[CustomerAuth] Register failed:', error);
      res.status(500).json({ error: 'Unable to register account.' });
    }
  });

  // POST /api/auth/customer/logout
  router.post('/auth/customer/logout', customerAuthMiddleware, async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
    try {
      if (req.customerToken) {
        if (deps.authStore?.deleteSessionByToken) {
          await deps.authStore.deleteSessionByToken(req.customerToken);
        } else {
          await deleteCustomerSession(req.customerToken);
        }
      }
      clearCustomerSessionCookie(req, res);
      res.json({ success: true });
    } catch (error) {
      console.error('[CustomerAuth] Logout failed:', error);
      res.status(500).json({ error: 'Unable to log out.' });
    }
  });

  // GET /api/auth/customer/me
  router.get('/auth/customer/me', customerAuthMiddleware, (req: AuthenticatedCustomerRequest, res: Response): void => {
    res.json({ customer: req.customer });
  });

  // ================= WALLET & RECHARGE PREVIEW (PHASE 1 — READ-ONLY) ================= //

  // GET /api/wallet/me — strictly authenticated customer's own balance + active recharge package preview
  router.get('/wallet/me', walletEligibilityAuthMiddleware, async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
    try {
      const requestedUserId = asCleanString(req.query.userId) || asCleanString(req.query.customerId);
      if (requestedUserId && requestedUserId !== req.customer!.id) {
        res.status(403).json({
          error: 'Forbidden: You cannot access another customer wallet.',
        });
        return;
      }

      const [customer, policyDoc] = await Promise.all([
        eligibilityRepo.findCustomerById(req.customer!.id),
        loadBillingPolicy(),
      ]);

      if (!customer) {
        res.status(404).json({ error: 'Customer wallet not found.' });
        return;
      }

      const policy = normalizeBillingPolicy(policyDoc);
      res.json({
        walletBalance: Math.max(0, Number(customer.wallet_balance) || 0),
        currency: 'INR',
        dataSource,
        billingPolicy: {
          minimumStartingMinutes: policy.minimumStartingMinutes,
          minimumFlatFloorInr: policy.minimumFlatFloorInr,
          allowFreeTrialWithoutWallet: policy.allowFreeTrialWithoutWallet,
        },
        rechargePackages: policy.rechargePackages.filter((pkg) => pkg.isActive),
      });
    } catch (error) {
      console.error('[Wallet] Failed to load customer wallet:', error);
      res.status(500).json({ error: 'Failed to retrieve wallet balance.' });
    }
  });

  // GET /api/wallet/recharge-packages — active Admin-configurable recharge preview packages
  router.get('/wallet/recharge-packages', async (_req: Request, res: Response): Promise<void> => {
    try {
      const policyDoc = await loadBillingPolicy();
      const policy = normalizeBillingPolicy(policyDoc);
      res.json({
        packages: policy.rechargePackages.filter((pkg) => pkg.isActive),
        paymentGatewayEnabled: false,
        phaseNotice: 'Payment gateway integration will be available in the next phase.',
      });
    } catch (error) {
      console.error('[Wallet] Failed to load recharge packages:', error);
      res.status(500).json({ error: 'Failed to load recharge packages.' });
    }
  });

  // ================= AUTHORITATIVE WALLET ELIGIBILITY CHECK ================= //

  // POST /api/astrology/consultations/check-eligibility
  router.post(
    '/astrology/consultations/check-eligibility',
    walletEligibilityAuthMiddleware,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const astrologerId = asCleanString(req.body?.astrologerId);
        const mode = asCleanString(req.body?.mode)?.toLowerCase() || '';
        const requestedCustomerId = asCleanString(req.body?.customerId);

        if (!astrologerId) {
          res.status(400).json({
            eligible: false,
            reason: 'ASTROLOGER_NOT_FOUND',
            error: 'Astrologer ID is required.',
          });
          return;
        }

        const outcome = await checkConsultationWalletEligibility(
          {
            authenticatedCustomerId: req.customer!.id,
            requestedCustomerId,
            astrologerId,
            mode,
          },
          eligibilityRepo
        );

        res.status(outcome.httpStatus).json({
          ...outcome.body,
          dataSource,
        });
      } catch (error) {
        console.error('[WalletEligibility] Check failed:', error);
        res.status(500).json({
          eligible: false,
          error: 'Unable to verify wallet eligibility right now. Please try again.',
        });
      }
    }
  );

  // ================= FULL ASTROLOGER PROFILE & VERIFIED REVIEWS ================= //

  // GET /api/astrology/astrologers/:id/profile
  router.get('/astrology/astrologers/:id/profile', async (req: Request, res: Response): Promise<void> => {
    try {
      const id = asCleanString(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Valid astrologer ID is required.' });
        return;
      }

      const sortParam = asCleanString(req.query.sort) as 'helpful' | 'latest' | 'highest' | undefined;
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 5;

      const profile = await loadAstrologerProfile(id, { sort: sortParam, page, limit });
      if (!profile) {
        res.status(404).json({ error: 'Astrologer profile not found.' });
        return;
      }

      res.json({
        ...profile,
        dataSource,
      });
    } catch (error) {
      console.error('[AstrologerProfile] Failed to load full profile:', error);
      res.status(500).json({ error: 'Failed to retrieve astrologer profile.' });
    }
  });

  return router;
}

export const walletConsultationRouter = createWalletConsultationRouter();
