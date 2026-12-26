import crypto from 'node:crypto';
import { Router, Request, Response, NextFunction } from 'express';
import {
  clearCustomerSessionCookie,
  createCustomerAuthMiddleware,
  setCustomerSessionCookie,
  type AuthenticatedCustomerRequest,
} from '../auth/customerAuth';
import {
  authenticateCustomerLogin,
  generateDevelopmentOtp,
  mongoCustomerAccountStore,
  normalizeFullName,
  normalizeIndianMobile,
  registerCustomerAccount,
  serializeSafeCustomer,
  verifyAndConsumeOtp,
  type CustomerAccountStore,
} from '../services/customerAccountService';
import {
  ALLOWED_GENDERS,
  ALLOWED_MARITAL_STATUSES,
  buildWalletSummary,
  calculateCustomerBirthChart,
  computeCustomerProfileCompletion,
  createAddressId,
  formatAddressSingleLine,
  mongoCustomerPortalStore,
  normalizeAddressesSingleDefault,
  serializeCustomerAddress,
  serializeCustomerConsultation,
  serializeCustomerOrder,
  validateCustomerAddressInput,
  validateProfilePhotoDataUrl,
  type CustomerPortalStore,
} from '../services/customerAccountPortalService';
import { authRateLimiter, SlidingWindowRateLimiter } from '../services/rateLimitService';
import type { ICustomerAddress, ICustomerUser, IOrder } from '../db/models';

export interface CustomerAccountRouterDeps {
  store?: CustomerAccountStore;
  portalStore?: CustomerPortalStore;
  rateLimiter?: SlidingWindowRateLimiter;
  dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
  getIsProduction?: () => boolean;
}

function getClientIp(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return String(ip).trim();
}

/**
 * Defense-in-depth CSRF check for cookie-authenticated customer mutations.
 * Requires either an explicit Bearer token or a custom header (`X-Requested-With`).
 */
function verifyCustomerMutationCsrf(req: Request, res: Response, next: NextFunction): void {
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  const hasXhrHeader = Boolean(req.headers['x-requested-with']);
  const isJsonContent = Boolean(req.headers['content-type']?.toLowerCase().includes('application/json'));

  if (hasBearer || hasXhrHeader || isJsonContent) {
    next();
    return;
  }

  res.status(403).json({
    error: 'Forbidden: Missing CSRF protection header.',
    code: 'CSRF_CHECK_FAILED',
  });
}

function sanitizeOptionalText(val: unknown, maxLen: number): string | null {
  if (val === undefined || val === null) return null;
  const cleaned = String(val).replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

export function createCustomerAccountRouter(deps: CustomerAccountRouterDeps = {}): Router {
  const router = Router();
  const store = deps.store || mongoCustomerAccountStore;
  const portalStore = deps.portalStore || mongoCustomerPortalStore;
  const limiter = deps.rateLimiter || authRateLimiter;
  const dataSource = deps.dataSource || 'mongodb-atlas';
  const getIsProduction = deps.getIsProduction || (() => process.env.NODE_ENV === 'production');

  const requireCustomer = createCustomerAuthMiddleware({
    findSessionByToken: (token) => store.findSessionByToken(token),
    findCustomerById: (id) => store.findCustomerById(id),
    findCustomerByEmail: (email) => store.findCustomerByEmail(email),
    createSession: (customerId) => store.createSession(customerId),
    deleteSessionByToken: (token) => store.deleteSessionByToken(token),
  });

  // --------------------------------------------------------------------------
  // POST /api/customers/otp/send  (Development-only OTP generation)
  // --------------------------------------------------------------------------
  router.post('/otp/send', async (req: Request, res: Response): Promise<void> => {
    try {
      const isProd = getIsProduction();
      if (isProd) {
        res.status(403).json({
          error: 'Development OTP generation is disabled in production.',
          code: 'DEV_OTP_DISABLED_IN_PRODUCTION',
        });
        return;
      }

      const ip = getClientIp(req);
      const ipLimit = limiter.checkAndConsume(`otp_send:ip:${ip}`, 20, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many OTP requests. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const outcome = await generateDevelopmentOtp(
        {
          mobile: req.body?.mobile,
          purpose: 'CUSTOMER_REGISTRATION',
          isProduction: isProd,
        },
        store
      );

      res.status(outcome.httpStatus).json({
        ...outcome.body,
        dataSource,
      });
    } catch (err) {
      console.error('[CustomerOTP] Send failed:', err);
      res.status(500).json({ error: 'Unable to generate OTP right now.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/customers/otp/verify
  // --------------------------------------------------------------------------
  router.post('/otp/verify', async (req: Request, res: Response): Promise<void> => {
    try {
      const mobile = normalizeIndianMobile(req.body?.mobile);
      if (!mobile) {
        res.status(400).json({
          error: 'Please enter a valid 10-digit Indian mobile number.',
          code: 'INVALID_MOBILE',
        });
        return;
      }

      const ip = getClientIp(req);
      const ipLimit = limiter.checkAndConsume(`otp_verify:ip:${ip}`, 30, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many verification attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const check = await verifyAndConsumeOtp(
        {
          mobile,
          otp: req.body?.otp,
          purpose: 'CUSTOMER_REGISTRATION',
          consume: false,
        },
        store
      );

      if (!check.valid) {
        res.status(check.httpStatus).json({ error: check.error, code: check.code });
        return;
      }

      res.json({
        success: true,
        verified: true,
        mobile,
        message: 'OTP verified. You can now create your account.',
        dataSource,
      });
    } catch (err) {
      console.error('[CustomerOTP] Verify failed:', err);
      res.status(500).json({ error: 'Unable to verify OTP right now.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/customers/register
  // --------------------------------------------------------------------------
  router.post('/register', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const ipLimit = limiter.checkAndConsume(`cust_register:ip:${ip}`, 15, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many registration attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const outcome = await registerCustomerAccount(
        {
          fullName: req.body?.fullName,
          mobile: req.body?.mobile,
          email: req.body?.email,
          password: req.body?.password,
          confirmPassword: req.body?.confirmPassword,
          otp: req.body?.otp,
        },
        store
      );

      if (outcome.httpStatus === 201 && outcome.sessionToken) {
        setCustomerSessionCookie(req, res, outcome.sessionToken);
      }

      res.status(outcome.httpStatus).json({
        ...outcome.body,
        dataSource,
      });
    } catch (err) {
      console.error('[CustomerRegister] Failed:', err);
      res.status(500).json({ error: 'Unable to complete registration. Please try again.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/customers/login  (Mobile Number OR Email + Password)
  // --------------------------------------------------------------------------
  router.post('/login', async (req: Request, res: Response): Promise<void> => {
    try {
      const ip = getClientIp(req);
      const ipLimit = limiter.checkAndConsume(`cust_login:ip:${ip}`, 25, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        res.status(429).json({
          error: `Too many login attempts. Please wait ${ipLimit.retryAfterSeconds} seconds.`,
          code: 'RATE_LIMITED',
        });
        return;
      }

      const rawId = String(req.body?.identifier || req.body?.email || req.body?.mobile || '').trim().toLowerCase();
      if (rawId) {
        const acctLimit = limiter.checkAndConsume(`cust_login:id:${rawId}`, 10, 5 * 60 * 1000);
        if (!acctLimit.allowed) {
          res.status(429).json({
            error: `Too many login attempts for this account. Please wait ${acctLimit.retryAfterSeconds} seconds.`,
            code: 'RATE_LIMITED',
          });
          return;
        }
      }

      const outcome = await authenticateCustomerLogin(
        {
          identifier: req.body?.identifier,
          email: req.body?.email,
          mobile: req.body?.mobile,
          password: req.body?.password,
        },
        store
      );

      if (outcome.httpStatus === 200 && outcome.sessionToken) {
        if (rawId) {
          limiter.resetKey(`cust_login:id:${rawId}`);
        }
        setCustomerSessionCookie(req, res, outcome.sessionToken);
      }

      res.status(outcome.httpStatus).json({
        ...outcome.body,
        dataSource,
      });
    } catch (err) {
      console.error('[CustomerLogin] Failed:', err);
      res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/customers/me  (Protected CUSTOMER route)
  // --------------------------------------------------------------------------
  router.get('/me', requireCustomer, async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
    try {
      const fresh = await store.findCustomerById(req.customer!.id);
      if (!fresh) {
        res.status(401).json({ error: 'Customer account not found.' });
        return;
      }
      const completion = computeCustomerProfileCompletion(fresh);
      const enriched: ICustomerUser = {
        ...fresh,
        profile_completion_percent: completion.percent,
        profile_completed: completion.completed,
      };
      res.json({
        customer: serializeSafeCustomer(enriched),
        profileCompletion: completion,
        dataSource,
      });
    } catch (err) {
      console.error('[CustomerMe] Failed:', err);
      res.status(500).json({ error: 'Unable to load customer profile.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/customers/logout  (Session revocation + HttpOnly cookie clear)
  // --------------------------------------------------------------------------
  router.post('/logout', requireCustomer, async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
    try {
      if (req.customerToken) {
        await store.deleteSessionByToken(req.customerToken);
      }
      clearCustomerSessionCookie(req, res);
      res.json({ success: true, message: 'Logged out successfully.', dataSource });
    } catch (err) {
      console.error('[CustomerLogout] Failed:', err);
      res.status(500).json({ error: 'Unable to log out right now.' });
    }
  });

  // ==========================================================================
  // MILESTONE B — PROTECTED CUSTOMER ACCOUNT ROUTES (strictly scoped to req.customer.id)
  // ==========================================================================

  // --------------------------------------------------------------------------
  // PATCH /api/customers/me/profile  (Update Personal & Astrology Biodata)
  // --------------------------------------------------------------------------
  router.patch(
    '/me/profile',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const body = (req.body || {}) as Record<string, unknown>;
        const patch: Partial<ICustomerUser> = {};

        if (body.fullName !== undefined) {
          const validName = normalizeFullName(body.fullName);
          if (!validName) {
            res.status(400).json({ error: 'Full Name must be between 2 and 100 characters.', code: 'INVALID_FULL_NAME' });
            return;
          }
          patch.full_name = validName;
        }

        if (body.gender !== undefined) {
          const g = String(body.gender || '').trim();
          if (g && !(ALLOWED_GENDERS as readonly string[]).includes(g)) {
            res.status(400).json({ error: 'Gender must be Male, Female, or Other.', code: 'INVALID_GENDER' });
            return;
          }
          patch.gender = g ? (g as 'Male' | 'Female' | 'Other') : null;
        }

        if (body.dateOfBirth !== undefined) {
          const dob = String(body.dateOfBirth || '').trim();
          if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
            res.status(400).json({ error: 'Date of Birth must use YYYY-MM-DD format.', code: 'INVALID_DOB' });
            return;
          }
          patch.date_of_birth = dob || null;
        }

        if (body.timeOfBirth !== undefined) {
          const tob = String(body.timeOfBirth || '').trim();
          if (tob && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(tob)) {
            res.status(400).json({ error: 'Time of Birth must use HH:MM format.', code: 'INVALID_TOB' });
            return;
          }
          patch.time_of_birth = tob || null;
        }

        if (body.placeOfBirth !== undefined) {
          patch.place_of_birth = sanitizeOptionalText(body.placeOfBirth, 140);
        }
        if (body.birthCountry !== undefined) {
          patch.birth_country = sanitizeOptionalText(body.birthCountry, 80);
        }
        if (body.birthState !== undefined) {
          const st = sanitizeOptionalText(body.birthState, 80);
          patch.birth_state = st;
          patch.state = st;
        }
        if (body.birthCity !== undefined) {
          const ct = sanitizeOptionalText(body.birthCity, 80);
          patch.birth_city = ct;
          patch.city = ct;
        }
        if (body.currentLocation !== undefined) {
          patch.current_location = sanitizeOptionalText(body.currentLocation, 140);
        }
        if (body.maritalStatus !== undefined) {
          const ms = sanitizeOptionalText(body.maritalStatus, 40);
          if (ms && !(ALLOWED_MARITAL_STATUSES as readonly string[]).includes(ms)) {
            res.status(400).json({ error: 'Invalid marital status selection.', code: 'INVALID_MARITAL_STATUS' });
            return;
          }
          patch.marital_status = ms;
        }
        if (body.occupation !== undefined) {
          patch.occupation = sanitizeOptionalText(body.occupation, 100);
        }

        // Check if any birth-chart inputs changed -> automatically recalculate astronomical chart
        const birthFieldTouched =
          body.dateOfBirth !== undefined ||
          body.timeOfBirth !== undefined ||
          body.placeOfBirth !== undefined ||
          body.birthCountry !== undefined ||
          body.birthState !== undefined ||
          body.birthCity !== undefined;

        const mergedPreview: ICustomerUser = { ...current, ...patch };

        if (birthFieldTouched) {
          const chart = await calculateCustomerBirthChart({
            fullName: mergedPreview.full_name,
            gender: mergedPreview.gender,
            dateOfBirth: mergedPreview.date_of_birth || '',
            timeOfBirth: mergedPreview.time_of_birth || '',
            placeOfBirth: mergedPreview.place_of_birth || mergedPreview.birth_city || '',
            country: mergedPreview.birth_country || 'India',
            state: mergedPreview.birth_state || '',
            city: mergedPreview.birth_city || '',
          });

          patch.birth_latitude = chart.latitude;
          patch.birth_longitude = chart.longitude;
          patch.birth_timezone = chart.timezone;
          patch.birth_timezone_offset = chart.timezoneOffset;
          patch.moon_sign_rashi = chart.moonSignRashi;
          patch.moon_sign_sanskrit = chart.moonSignSanskrit;
          patch.moon_sign_english = chart.moonSignEnglish;
          patch.nakshatra = chart.nakshatra;
          patch.nakshatra_pada = chart.nakshatraPada;
          patch.ascendant_lagna = chart.ascendantLagna;
          patch.ayanamsha_system = chart.ayanamshaSystem;
          patch.ayanamsha_value_deg = chart.ayanamshaValueDeg;
          patch.kundli_status = chart.status;
          patch.kundli_calculated_at = chart.calculatedAt;
        }

        const mergedForCompletion: ICustomerUser = { ...current, ...patch };
        const completion = computeCustomerProfileCompletion(mergedForCompletion);
        patch.profile_completion_percent = completion.percent;
        patch.profile_completed = completion.completed;
        patch.updated_at = new Date().toISOString();

        const updated = await portalStore.updateCustomerFields(customerId, patch);
        if (!updated) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        res.json({
          success: true,
          message: 'Profile updated successfully.',
          customer: serializeSafeCustomer(updated),
          profileCompletion: completion,
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerProfileUpdate] Failed:', err);
        res.status(500).json({ error: 'Unable to update customer profile right now.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // POST /api/customers/me/photo  (Validated Profile Photo Upload)
  // --------------------------------------------------------------------------
  router.post(
    '/me/photo',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const validation = validateProfilePhotoDataUrl(req.body?.photoDataUrl);
        if (!validation.valid) {
          res.status(400).json({ error: validation.error, code: validation.code });
          return;
        }

        const patch: Partial<ICustomerUser> = {
          profile_photo_url: validation.dataUrl,
          avatar_url: validation.dataUrl,
          updated_at: new Date().toISOString(),
        };
        const completion = computeCustomerProfileCompletion({ ...current, ...patch });
        patch.profile_completion_percent = completion.percent;
        patch.profile_completed = completion.completed;

        const updated = await portalStore.updateCustomerFields(customerId, patch);
        if (!updated) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        res.json({
          success: true,
          message: 'Profile photo updated successfully.',
          customer: serializeSafeCustomer(updated),
          profileCompletion: completion,
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerPhotoUpload] Failed:', err);
        res.status(500).json({ error: 'Unable to save profile photo right now.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // PUT /api/customers/me/birth-details  (Save Birth Details & Recalculate Lahiri Chart)
  // --------------------------------------------------------------------------
  router.put(
    '/me/birth-details',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const body = (req.body || {}) as Record<string, unknown>;
        const dateOfBirth = String(body.dateOfBirth || '').trim();
        const timeOfBirth = String(body.timeOfBirth || '').trim();
        const placeOfBirth = sanitizeOptionalText(body.placeOfBirth, 140) || '';
        const country = sanitizeOptionalText(body.country, 80) || '';
        const state = sanitizeOptionalText(body.state, 80) || '';
        const city = sanitizeOptionalText(body.city, 80) || '';
        const latitude = typeof body.latitude === 'number' && Number.isFinite(body.latitude) ? body.latitude : null;
        const longitude = typeof body.longitude === 'number' && Number.isFinite(body.longitude) ? body.longitude : null;
        const timezone = typeof body.timezone === 'string' && body.timezone.trim() ? body.timezone.trim() : null;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
          res.status(400).json({ error: 'Valid Date of Birth (YYYY-MM-DD) is required.', code: 'INVALID_DOB' });
          return;
        }
        if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(timeOfBirth)) {
          res.status(400).json({ error: 'Exact Time of Birth (HH:MM) is required for Vedic calculation.', code: 'INVALID_TOB' });
          return;
        }
        if (!placeOfBirth && !city) {
          res.status(400).json({ error: 'Place of Birth or City is required.', code: 'INVALID_BIRTH_PLACE' });
          return;
        }

        const effectiveCity = city || placeOfBirth.split(',')[0].trim();
        const effectivePlace = placeOfBirth || [effectiveCity, state, country].filter(Boolean).join(', ');

        const chart = await calculateCustomerBirthChart({
          fullName: current.full_name,
          gender: current.gender,
          dateOfBirth,
          timeOfBirth,
          placeOfBirth: effectivePlace,
          country: country || 'India',
          state,
          city: effectiveCity,
          latitude,
          longitude,
          timezone,
        });

        const patch: Partial<ICustomerUser> = {
          date_of_birth: dateOfBirth,
          time_of_birth: timeOfBirth,
          place_of_birth: effectivePlace,
          birth_country: country || 'India',
          birth_state: state || null,
          birth_city: effectiveCity || null,
          state: state || current.state || null,
          city: effectiveCity || current.city || null,
          birth_latitude: chart.latitude,
          birth_longitude: chart.longitude,
          birth_timezone: chart.timezone,
          birth_timezone_offset: chart.timezoneOffset,
          moon_sign_rashi: chart.moonSignRashi,
          moon_sign_sanskrit: chart.moonSignSanskrit,
          moon_sign_english: chart.moonSignEnglish,
          nakshatra: chart.nakshatra,
          nakshatra_pada: chart.nakshatraPada,
          ascendant_lagna: chart.ascendantLagna,
          ayanamsha_system: chart.ayanamshaSystem,
          ayanamsha_value_deg: chart.ayanamshaValueDeg,
          kundli_status: chart.status,
          kundli_calculated_at: chart.calculatedAt,
          updated_at: new Date().toISOString(),
        };

        const completion = computeCustomerProfileCompletion({ ...current, ...patch });
        patch.profile_completion_percent = completion.percent;
        patch.profile_completed = completion.completed;

        const updated = await portalStore.updateCustomerFields(customerId, patch);
        if (!updated) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        res.json({
          success: true,
          message:
            chart.status === 'CALCULATED'
              ? 'Birth details saved and Vedic Moon Sign (Lahiri Ayanamsha) calculated.'
              : chart.reason || 'Birth details saved. Chart calculation is pending valid location coordinates.',
          customer: serializeSafeCustomer(updated),
          birthChart: chart,
          profileCompletion: completion,
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerBirthDetails] Failed:', err);
        res.status(500).json({ error: 'Unable to save birth details right now.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/customers/me/consultations  (Strictly customer-owned consultations)
  // --------------------------------------------------------------------------
  router.get(
    '/me/consultations',
    requireCustomer,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const docs = await portalStore.listConsultationsForCustomer(req.customer!.id);
        res.json({
          consultations: docs.map(serializeCustomerConsultation),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerConsultations] List failed:', err);
        res.status(500).json({ error: 'Unable to load your consultations.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/customers/me/consultations/:id  (Single consultation detail — owner only)
  // --------------------------------------------------------------------------
  router.get(
    '/me/consultations/:id',
    requireCustomer,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const consultationId = String(req.params.id || '').trim();
        if (!consultationId) {
          res.status(400).json({ error: 'Consultation ID is required.' });
          return;
        }
        const doc = await portalStore.findConsultationForCustomer(req.customer!.id, consultationId);
        if (!doc) {
          res.status(404).json({ error: 'Consultation booking not found.' });
          return;
        }
        res.json({
          consultation: serializeCustomerConsultation(doc),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerConsultations] Detail failed:', err);
        res.status(500).json({ error: 'Unable to load consultation details.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // POST /api/customers/me/consultations  (Create consultation strictly for authenticated customer)
  // --------------------------------------------------------------------------
  router.post(
    '/me/consultations',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const body = (req.body || {}) as Record<string, unknown>;
        const astrologerId = String(body.astrologerId || '').trim();
        const rawType = String(body.type || '').trim().toLowerCase();
        const scheduledDate = String(body.scheduledDate || '').trim();
        const scheduledTimeSlot = String(body.scheduledTimeSlot || '').trim();
        const durationMinutes = Math.max(1, Math.min(180, Number(body.durationMinutes) || 15));
        const fee = Math.max(0, Number(body.fee) || 0);

        if (!astrologerId || !['chat', 'audio', 'video'].includes(rawType) || !scheduledDate || !scheduledTimeSlot) {
          res.status(400).json({ error: 'Missing required consultation booking fields.' });
          return;
        }

        const astro = await portalStore.findAstrologerSummaryById(astrologerId);
        const astroName = astro?.name || sanitizeOptionalText(body.astrologerName, 100) || 'ASTRO MILAAN Astrologer';
        const astroPhoto = astro?.photo_url || sanitizeOptionalText(body.astrologerPhoto, 300) || '';
        const astroTitle = astro?.title || sanitizeOptionalText(body.astrologerTitle, 100) || 'Vedic Astrologer';

        const now = new Date().toISOString();
        const id = `cons_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

        const created = await portalStore.createConsultationForCustomer({
          id,
          customer_id: customerId,
          customer_name: current.full_name,
          astrologer_id: astrologerId,
          astrologer_name: astroName,
          astrologer_photo: astroPhoto,
          astrologer_title: astroTitle,
          type: rawType as 'chat' | 'audio' | 'video',
          scheduled_date: scheduledDate,
          scheduled_time_slot: scheduledTimeSlot,
          duration_minutes: durationMinutes,
          status: 'requested',
          payment_status: fee > 0 ? 'Pending' : 'Free Trial',
          fee,
          birth_details: body.birthDetails && typeof body.birthDetails === 'object' ? (body.birthDetails as Record<string, unknown>) : null,
          notes: sanitizeOptionalText(body.notes, 400),
          created_at: now,
          updated_at: now,
        });

        res.status(201).json({
          success: true,
          consultation: serializeCustomerConsultation(created),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerConsultations] Create failed:', err);
        res.status(500).json({ error: 'Unable to create consultation booking.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/customers/me/orders  (Strictly customer-owned store orders)
  // --------------------------------------------------------------------------
  router.get(
    '/me/orders',
    requireCustomer,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const docs = await portalStore.listOrdersForCustomer(req.customer!.id);
        res.json({
          orders: docs.map(serializeCustomerOrder),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerOrders] List failed:', err);
        res.status(500).json({ error: 'Unable to load your product orders.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/customers/me/orders/:id  (Single order detail — owner only)
  // --------------------------------------------------------------------------
  router.get(
    '/me/orders/:id',
    requireCustomer,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const orderId = String(req.params.id || '').trim();
        if (!orderId) {
          res.status(400).json({ error: 'Order ID is required.' });
          return;
        }
        const doc = await portalStore.findOrderForCustomer(req.customer!.id, orderId);
        if (!doc) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        res.json({
          order: serializeCustomerOrder(doc),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerOrders] Detail failed:', err);
        res.status(500).json({ error: 'Unable to load order details.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // POST /api/customers/me/orders  (Create authenticated customer store order with saved address support)
  // --------------------------------------------------------------------------
  router.post(
    '/me/orders',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const body = (req.body || {}) as Record<string, unknown>;
        const rawItems = Array.isArray(body.items) ? body.items : [];
        if (rawItems.length === 0) {
          res.status(400).json({ error: 'Cannot place an order with an empty cart.' });
          return;
        }

        const storeType: 'gifts' | 'astrology' = body.storeType === 'gifts' ? 'gifts' : 'astrology';
        let recipientName = sanitizeOptionalText(body.recipientName, 100) || current.full_name;
        let recipientPhone = sanitizeOptionalText(body.recipientPhone, 30) || current.mobile || current.phone;
        let deliveryAddress = sanitizeOptionalText(body.deliveryAddress, 500) || '';
        let deliveryAddressId: string | null = null;

        // If customer selected one of their saved addresses, verify ownership strictly
        if (typeof body.deliveryAddressId === 'string' && body.deliveryAddressId.trim()) {
          const requestedAddrId = body.deliveryAddressId.trim();
          const savedList = Array.isArray(current.saved_addresses) ? current.saved_addresses : [];
          const matched = savedList.find((a) => a.id === requestedAddrId);
          if (!matched) {
            res.status(404).json({ error: 'Selected delivery address was not found in your account.' });
            return;
          }
          deliveryAddressId = matched.id;
          recipientName = matched.full_name;
          recipientPhone = matched.mobile;
          deliveryAddress = formatAddressSingleLine(matched);
        }

        if (!deliveryAddress || !recipientPhone) {
          res.status(400).json({ error: 'Delivery address and contact mobile number are required.' });
          return;
        }

        let subtotal = 0;
        const validatedItems: Record<string, unknown>[] = [];
        for (const rawItem of rawItems) {
          const item = rawItem as Record<string, unknown>;
          const qty = Math.floor(Number(item.quantity ?? 1));
          if (!Number.isInteger(qty) || qty <= 0 || qty > 50) {
            res.status(400).json({ error: 'Invalid product quantity.' });
            return;
          }

          const prodId = String((item.product as any)?.id || item.productId || '').trim();
          const dbProduct = prodId ? await portalStore.findProductById(prodId) : null;
          const unitPrice = dbProduct ? dbProduct.price : Math.max(0, Number((item.product as any)?.price ?? item.price ?? 0));
          const prodName = dbProduct ? dbProduct.name : sanitizeOptionalText((item.product as any)?.name ?? item.name, 140) || 'ASTRO MILAAN Item';
          const prodPhoto = dbProduct ? dbProduct.photo_url : sanitizeOptionalText((item.product as any)?.photoUrl ?? item.photoUrl, 300) || '';
          const prodCategory = dbProduct ? dbProduct.category : sanitizeOptionalText((item.product as any)?.category, 80) || 'Astrology Store';

          subtotal += unitPrice * qty;
          validatedItems.push({
            id: sanitizeOptionalText(item.id, 80) || `item_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
            productId: dbProduct ? dbProduct.id : prodId,
            quantity: qty,
            selectedOption: sanitizeOptionalText(item.selectedOption, 80) || undefined,
            product: {
              id: dbProduct ? dbProduct.id : prodId,
              name: prodName,
              category: prodCategory,
              price: unitPrice,
              photoUrl: prodPhoto,
              storeType,
            },
          });
        }

        const shippingFee = subtotal > (storeType === 'astrology' ? 2500 : 2000) ? 0 : storeType === 'astrology' ? 200 : 150;
        const tax = Math.round(subtotal * 0.03);
        const totalAmount = Math.round(subtotal + shippingFee + tax);
        const now = new Date().toISOString();
        const orderId = `ORD-${storeType === 'astrology' ? 'ASTRO' : 'GIFT'}-${Math.floor(100000 + crypto.randomInt(0, 900000))}`;
        const trackingNumber = `AM-TRK-${Math.floor(10000000 + crypto.randomInt(0, 90000000))}`;

        const newOrderDoc: IOrder = {
          id: orderId,
          store_type: storeType,
          tracking_number: trackingNumber,
          customer_id: customerId,
          customer_name: recipientName,
          customer_email: current.email,
          customer_phone: recipientPhone,
          delivery_address: deliveryAddress,
          delivery_address_id: deliveryAddressId,
          items: validatedItems,
          subtotal,
          discount_amount: 0,
          coupon_code: null,
          shipping_fee: shippingFee,
          total_amount: totalAmount,
          payment_status: 'Order Confirmed (Pending Payment Gateway)',
          order_status: 'Processing',
          delivery_status: 'Order Confirmed',
          shipping_carrier: 'ASTRO MILAAN Insured Logistics',
          estimated_delivery: '4–5 Business Days',
          status_timeline: [
            {
              status: 'Order Placed',
              timestamp: now,
              note: 'Order received and confirmed under your customer account.',
            },
            {
              status: 'Processing & Energization',
              timestamp: now,
              note: 'Items queued for quality verification and dispatch packaging.',
            },
          ],
          created_at: now,
          updated_at: now,
        };

        const saved = await portalStore.createOrderForCustomer(newOrderDoc);
        res.status(201).json({
          success: true,
          order: serializeCustomerOrder(saved),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerOrders] Create failed:', err);
        res.status(500).json({ error: 'Unable to place your order right now.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/customers/me/wallet  (Authoritative My Wallet Summary & Transactions)
  // --------------------------------------------------------------------------
  router.get(
    '/me/wallet',
    requireCustomer,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const [fresh, txDocs] = await Promise.all([
          store.findCustomerById(customerId),
          portalStore.listWalletTransactionsForCustomer(customerId),
        ]);
        if (!fresh) {
          res.status(401).json({ error: 'Customer account not found.' });
          return;
        }
        res.json({
          wallet: buildWalletSummary(fresh.wallet_balance, txDocs),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerWallet] Failed:', err);
        res.status(500).json({ error: 'Unable to load wallet details.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // GET /api/customers/me/addresses  (List Saved Delivery Addresses)
  // --------------------------------------------------------------------------
  router.get(
    '/me/addresses',
    requireCustomer,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const fresh = await store.findCustomerById(req.customer!.id);
        if (!fresh) {
          res.status(401).json({ error: 'Customer account not found.' });
          return;
        }
        const addresses = Array.isArray(fresh.saved_addresses) ? fresh.saved_addresses : [];
        res.json({
          addresses: addresses.map(serializeCustomerAddress),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerAddresses] List failed:', err);
        res.status(500).json({ error: 'Unable to load saved addresses.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // POST /api/customers/me/addresses  (Add New Saved Delivery Address)
  // --------------------------------------------------------------------------
  router.post(
    '/me/addresses',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const validation = validateCustomerAddressInput((req.body || {}) as Record<string, unknown>);
        if (!validation.valid) {
          res.status(400).json({ error: validation.error, code: validation.code });
          return;
        }

        const existing = Array.isArray(current.saved_addresses) ? [...current.saved_addresses] : [];
        if (existing.length >= 20) {
          res.status(400).json({ error: 'Maximum of 20 saved addresses reached.', code: 'ADDRESS_LIMIT_REACHED' });
          return;
        }

        const now = new Date().toISOString();
        const shouldBeDefault = validation.data.is_default || existing.length === 0;
        const nextList: ICustomerAddress[] = existing.map((a) => ({
          ...a,
          is_default: shouldBeDefault ? false : a.is_default,
        }));

        const created: ICustomerAddress = {
          id: createAddressId(),
          ...validation.data,
          is_default: shouldBeDefault,
          created_at: now,
          updated_at: now,
        };
        nextList.push(created);

        const normalized = normalizeAddressesSingleDefault(nextList);
        const patch: Partial<ICustomerUser> = {
          saved_addresses: normalized,
          updated_at: now,
        };
        if (!current.state && created.state) {
          patch.state = created.state;
        }
        if (!current.city && created.city) {
          patch.city = created.city;
        }

        await portalStore.updateCustomerFields(customerId, patch);

        res.status(201).json({
          success: true,
          message: 'Delivery address saved successfully.',
          address: serializeCustomerAddress(normalized.find((a) => a.id === created.id) || created),
          addresses: normalized.map(serializeCustomerAddress),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerAddresses] Create failed:', err);
        res.status(500).json({ error: 'Unable to save delivery address.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // PATCH /api/customers/me/addresses/:addressId  (Edit Saved Address)
  // --------------------------------------------------------------------------
  router.patch(
    '/me/addresses/:addressId',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const addressId = String(req.params.addressId || '').trim();
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const existing = Array.isArray(current.saved_addresses) ? [...current.saved_addresses] : [];
        const targetIdx = existing.findIndex((a) => a.id === addressId);
        if (targetIdx === -1) {
          res.status(404).json({ error: 'Saved address not found.' });
          return;
        }

        const validation = validateCustomerAddressInput((req.body || {}) as Record<string, unknown>);
        if (!validation.valid) {
          res.status(400).json({ error: validation.error, code: validation.code });
          return;
        }

        const now = new Date().toISOString();
        const prev = existing[targetIdx];
        const makeDefault = validation.data.is_default;
        const nextList: ICustomerAddress[] = existing.map((a, idx) => {
          if (idx === targetIdx) {
            return {
              ...prev,
              ...validation.data,
              is_default: makeDefault ? true : prev.is_default,
              updated_at: now,
            };
          }
          return {
            ...a,
            is_default: makeDefault ? false : a.is_default,
          };
        });

        const normalized = normalizeAddressesSingleDefault(nextList);
        await portalStore.updateCustomerFields(customerId, {
          saved_addresses: normalized,
          updated_at: now,
        });

        res.json({
          success: true,
          message: 'Delivery address updated successfully.',
          address: serializeCustomerAddress(normalized[targetIdx]),
          addresses: normalized.map(serializeCustomerAddress),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerAddresses] Update failed:', err);
        res.status(500).json({ error: 'Unable to update delivery address.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // DELETE /api/customers/me/addresses/:addressId  (Delete Saved Address)
  // --------------------------------------------------------------------------
  router.delete(
    '/me/addresses/:addressId',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const addressId = String(req.params.addressId || '').trim();
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const existing = Array.isArray(current.saved_addresses) ? [...current.saved_addresses] : [];
        const filtered = existing.filter((a) => a.id !== addressId);
        if (filtered.length === existing.length) {
          res.status(404).json({ error: 'Saved address not found.' });
          return;
        }

        const normalized = normalizeAddressesSingleDefault(filtered);
        await portalStore.updateCustomerFields(customerId, {
          saved_addresses: normalized,
          updated_at: new Date().toISOString(),
        });

        res.json({
          success: true,
          message: 'Delivery address removed.',
          addresses: normalized.map(serializeCustomerAddress),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerAddresses] Delete failed:', err);
        res.status(500).json({ error: 'Unable to delete delivery address.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // PATCH /api/customers/me/addresses/:addressId/default  (Set Default Address)
  // --------------------------------------------------------------------------
  router.patch(
    '/me/addresses/:addressId/default',
    requireCustomer,
    verifyCustomerMutationCsrf,
    async (req: AuthenticatedCustomerRequest, res: Response): Promise<void> => {
      try {
        const customerId = req.customer!.id;
        const addressId = String(req.params.addressId || '').trim();
        const current = await store.findCustomerById(customerId);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const existing = Array.isArray(current.saved_addresses) ? [...current.saved_addresses] : [];
        const found = existing.some((a) => a.id === addressId);
        if (!found) {
          res.status(404).json({ error: 'Saved address not found.' });
          return;
        }

        const now = new Date().toISOString();
        const updatedList = existing.map((a) => ({
          ...a,
          is_default: a.id === addressId,
          updated_at: a.id === addressId ? now : a.updated_at,
        }));

        await portalStore.updateCustomerFields(customerId, {
          saved_addresses: updatedList,
          updated_at: now,
        });

        res.json({
          success: true,
          message: 'Default delivery address updated.',
          addresses: updatedList.map(serializeCustomerAddress),
          dataSource,
        });
      } catch (err) {
        console.error('[CustomerAddresses] Set default failed:', err);
        res.status(500).json({ error: 'Unable to update default delivery address.' });
      }
    }
  );

  return router;
}

export const customerAccountRouter = createCustomerAccountRouter();
