/**
 * ASTRO MILAAN — Dedicated Astrology Customer Portal Routes (`/api/astrology/customer`)
 *
 * 100% protected by `requireAstrologyCustomerAuth` (`astro_customer_session` HttpOnly cookie + CSRF).
 * NEVER trusts client-supplied `customer_id`, consultation fees, or product prices.
 * NEVER mixes Matrimonial Gifts Store orders or other customers' records.
 */
import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import {
  createAstrologyCustomerAuthMiddleware,
  serializeSafeAstrologyCustomer,
  type AstrologyAuthMiddlewareStore,
  type AuthenticatedAstrologyCustomerRequest,
} from '../auth/astrologyCustomerAuth';
import {
  ALLOWED_GENDERS,
  ALLOWED_MARITAL_STATUSES,
  buildAstrologyWalletSummary,
  calculateCustomerBirthChart,
  computeAstrologyProfileCompletion,
  createAddressId,
  formatAddressSingleLine,
  getAuthorizedCustomerIds,
  mongoAstrologyCustomerPortalStore,
  normalizeAddressesSingleDefault,
  serializeAstrologyWalletTransaction,
  serializeCustomerAddress,
  serializeCustomerConsultation,
  serializeCustomerOrder,
  validateCustomerAddressInput,
  validateProfilePhotoDataUrl,
  type AstrologyCustomerPortalStore,
} from '../services/astrologyCustomerPortalService';
import {
  ASTROLOGY_WALLET_RECHARGE_PRESETS,
  WALLET_RECHARGE_MAX_INR,
  WALLET_RECHARGE_MIN_INR,
  defaultWalletPaymentGateway,
  validateAndComputeWalletRecharge,
  type GatewayOutcome,
  type WalletPaymentGateway,
} from '../services/walletRechargeService';
import { normalizeFullName } from '../services/customerAccountService';
import { recordAstrologyCustomerActivity } from '../services/astrologyActivityService';
import type { IAstrologyCustomer, ICustomerAddress, IOrder, IWalletTransaction } from '../db/models';

export interface AstrologyCustomerPortalRouterDeps {
  authStore?: AstrologyAuthMiddlewareStore;
  portalStore?: AstrologyCustomerPortalStore;
  paymentGateway?: WalletPaymentGateway;
  getNow?: () => Date;
}

function sanitizeOptionalText(val: unknown, maxLen: number): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val !== 'string') return null;
  const cleaned = val.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

export function createAstrologyCustomerPortalRouter(
  deps: AstrologyCustomerPortalRouterDeps = {}
): Router {
  const router = Router();
  const portalStore = deps.portalStore || mongoAstrologyCustomerPortalStore;
  const paymentGateway = deps.paymentGateway || defaultWalletPaymentGateway;
  const getNow = deps.getNow || (() => new Date());
  const requireAstrologyAuth = createAstrologyCustomerAuthMiddleware(deps.authStore, getNow);

  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // All routes in this module require verified Astrology Customer session
  router.use(requireAstrologyAuth);

  // --------------------------------------------------------------------------
  // GET /api/astrology/customer/profile
  // --------------------------------------------------------------------------
  router.get('/profile', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const fresh = await portalStore.findCustomerById(customerId);
      if (!fresh) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const completion = computeAstrologyProfileCompletion(fresh);
      const addresses = Array.isArray(fresh.saved_addresses) ? fresh.saved_addresses : [];
      res.json({
        customer: serializeSafeAstrologyCustomer({
          ...fresh,
          profile_completion_percent: completion.percent,
          profile_completion_status: completion.status,
        }),
        profileCompletion: completion,
        savedAddresses: addresses.map(serializeCustomerAddress),
      });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology Customer profile.' });
    }
  });

  // --------------------------------------------------------------------------
  // PATCH /api/astrology/customer/profile
  // Updates Personal Info, Birth Details, and Current Location on `astrology_customers`
  // --------------------------------------------------------------------------
  router.patch('/profile', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const patch: Partial<IAstrologyCustomer> = {};

      // 1. Personal Information
      if (body.full_name !== undefined || body.fullName !== undefined) {
        const validName = normalizeFullName(body.full_name ?? body.fullName);
        if (!validName) {
          res.status(400).json({ error: 'Full Name must be 2–100 characters.', code: 'INVALID_FULL_NAME' });
          return;
        }
        patch.full_name = validName;
      }

      if (body.gender !== undefined) {
        const rawG = body.gender === null ? '' : typeof body.gender === 'string' ? body.gender.trim() : '__INVALID__';
        if (rawG && !(ALLOWED_GENDERS as readonly string[]).includes(rawG)) {
          res.status(400).json({ error: 'Gender must be Male, Female, or Other.', code: 'INVALID_GENDER' });
          return;
        }
        patch.gender = rawG ? (rawG as 'Male' | 'Female' | 'Other') : null;
      }

      if (body.date_of_birth !== undefined || body.dateOfBirth !== undefined) {
        const rawDob = body.date_of_birth ?? body.dateOfBirth;
        const dob = rawDob === null ? '' : typeof rawDob === 'string' ? rawDob.trim() : '__INVALID__';
        if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
          res.status(400).json({ error: 'Date of Birth must use YYYY-MM-DD format.', code: 'INVALID_DOB' });
          return;
        }
        patch.date_of_birth = dob || null;
      }

      if (body.marital_status !== undefined || body.maritalStatus !== undefined) {
        const ms = sanitizeOptionalText(body.marital_status ?? body.maritalStatus, 40);
        if (ms && !(ALLOWED_MARITAL_STATUSES as readonly string[]).includes(ms)) {
          res.status(400).json({ error: 'Invalid marital status selection.', code: 'INVALID_MARITAL_STATUS' });
          return;
        }
        patch.marital_status = ms;
      }

      if (body.occupation !== undefined) {
        patch.occupation = sanitizeOptionalText(body.occupation, 100);
      }

      // 2. Birth Details (dedicated to `astrology_customers`, NOT `saved_birth_profiles`)
      if (body.birth_date !== undefined || body.birthDate !== undefined) {
        const rawBd = body.birth_date ?? body.birthDate;
        const bd = rawBd === null ? '' : typeof rawBd === 'string' ? rawBd.trim() : '__INVALID__';
        if (bd && !/^\d{4}-\d{2}-\d{2}$/.test(bd)) {
          res.status(400).json({ error: 'Birth Date must use YYYY-MM-DD format.', code: 'INVALID_BIRTH_DATE' });
          return;
        }
        patch.birth_date = bd || null;
      }

      if (body.birth_time !== undefined || body.birthTime !== undefined) {
        const rawBt = body.birth_time ?? body.birthTime;
        const bt = rawBt === null ? '' : typeof rawBt === 'string' ? rawBt.trim() : '__INVALID__';
        if (bt && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(bt)) {
          res.status(400).json({ error: 'Birth Time must use HH:MM format.', code: 'INVALID_BIRTH_TIME' });
          return;
        }
        patch.birth_time = bt || null;
      }

      if (body.birth_country !== undefined || body.birthCountry !== undefined) {
        patch.birth_country = sanitizeOptionalText(body.birth_country ?? body.birthCountry, 80);
      }
      if (body.birth_state !== undefined || body.birthState !== undefined) {
        patch.birth_state = sanitizeOptionalText(body.birth_state ?? body.birthState, 80);
      }
      if (body.birth_city !== undefined || body.birthCity !== undefined) {
        patch.birth_city = sanitizeOptionalText(body.birth_city ?? body.birthCity, 80);
      }
      if (body.birth_place !== undefined || body.birthPlace !== undefined) {
        patch.birth_place = sanitizeOptionalText(body.birth_place ?? body.birthPlace, 160);
      }

      // 3. Current Location
      if (body.country !== undefined) {
        const c = sanitizeOptionalText(body.country, 80);
        if (!c || c.length < 2) {
          res.status(400).json({ error: 'Current Country must be 2–80 characters.', code: 'INVALID_COUNTRY' });
          return;
        }
        patch.country = c;
      }
      if (body.state !== undefined) {
        const s = sanitizeOptionalText(body.state, 80);
        if (!s || s.length < 2) {
          res.status(400).json({ error: 'Current State must be 2–80 characters.', code: 'INVALID_STATE' });
          return;
        }
        patch.state = s;
      }
      if (body.city !== undefined) {
        const ct = sanitizeOptionalText(body.city, 80);
        if (!ct || ct.length < 2) {
          res.status(400).json({ error: 'Current City must be 2–80 characters.', code: 'INVALID_CITY' });
          return;
        }
        patch.city = ct;
      }
      if (body.complete_address !== undefined || body.completeAddress !== undefined) {
        patch.complete_address = sanitizeOptionalText(body.complete_address ?? body.completeAddress, 300);
      }
      if (body.postal_code !== undefined || body.postalCode !== undefined) {
        const rawPin = body.postal_code ?? body.postalCode;
        const pin = rawPin === null ? '' : typeof rawPin === 'string' ? rawPin.trim() : '__INVALID__';
        if (pin && !/^[A-Za-z0-9\s-]{4,12}$/.test(pin)) {
          res.status(400).json({ error: 'Please enter a valid Postal Code (4–12 characters).', code: 'INVALID_POSTAL_CODE' });
          return;
        }
        patch.postal_code = pin || null;
      }

      // Recalculate Vedic astronomical chart whenever birth inputs are updated
      const birthTouched =
        body.birth_date !== undefined ||
        body.birthDate !== undefined ||
        body.birth_time !== undefined ||
        body.birthTime !== undefined ||
        body.birth_country !== undefined ||
        body.birthCountry !== undefined ||
        body.birth_state !== undefined ||
        body.birthState !== undefined ||
        body.birth_city !== undefined ||
        body.birthCity !== undefined ||
        body.birth_place !== undefined ||
        body.birthPlace !== undefined;

      const merged: IAstrologyCustomer = { ...current, ...patch };
      if (birthTouched) {
        const effectiveBirthDate = merged.birth_date || merged.date_of_birth || '';
        const effectiveBirthTime = merged.birth_time || '';
        const effectiveBirthPlace = merged.birth_place || merged.birth_city || '';
        if (effectiveBirthDate && effectiveBirthTime && effectiveBirthPlace) {
          const chart = await calculateCustomerBirthChart({
            fullName: merged.full_name,
            gender: merged.gender,
            dateOfBirth: effectiveBirthDate,
            timeOfBirth: effectiveBirthTime,
            placeOfBirth: effectiveBirthPlace,
            country: merged.birth_country || 'India',
            state: merged.birth_state || '',
            city: merged.birth_city || '',
          });
          patch.birth_latitude = chart.latitude;
          patch.birth_longitude = chart.longitude;
          patch.birth_timezone = chart.timezone;
          patch.birth_timezone_offset = chart.timezoneOffset;
          patch.moon_sign_rashi = chart.moonSignRashi;
          patch.nakshatra = chart.nakshatra;
          patch.ascendant_lagna = chart.ascendantLagna;
          patch.kundli_status = chart.status;
          patch.kundli_calculated_at = chart.calculatedAt;
        }
      }

      const completion = computeAstrologyProfileCompletion({ ...current, ...patch });
      patch.profile_completion_percent = completion.percent;
      patch.profile_completion_status = completion.status;
      patch.updated_at = getNow().toISOString();

      const updated = await portalStore.updateCustomerFields(customerId, patch);
      if (!updated) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const changedFields = Object.keys(patch).filter(
        (k) => !['updated_at', 'profile_completion_percent', 'profile_completion_status', 'kundli_calculated_at'].includes(k)
      );
      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'profile_updated',
        title: 'Updated profile details',
        description:
          changedFields.length > 0
            ? `Updated: ${changedFields.slice(0, 6).join(', ')}${changedFields.length > 6 ? ` (+${changedFields.length - 6} more)` : ''}.`
            : 'Profile saved.',
        referenceType: 'profile',
        referenceId: customerId,
        actorRole: 'customer',
        metadata: {
          completionPercent: completion.percent,
          completionStatus: completion.status,
          fieldsUpdatedCount: changedFields.length,
        },
        createdAt: String(patch.updated_at),
      });

      res.json({
        success: true,
        message: 'Profile updated successfully.',
        customer: serializeSafeAstrologyCustomer(updated),
        profileCompletion: completion,
      });
    } catch {
      res.status(500).json({ error: 'Unable to update Astrology Customer profile right now.' });
    }
  });

  // --------------------------------------------------------------------------
  // POST /api/astrology/customer/profile/photo
  // --------------------------------------------------------------------------
  router.post('/profile/photo', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const validation = validateProfilePhotoDataUrl(req.body?.photoDataUrl ?? req.body?.photo_data_url);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error, code: validation.code });
        return;
      }

      const patch: Partial<IAstrologyCustomer> = {
        profile_photo_url: validation.dataUrl,
        updated_at: getNow().toISOString(),
      };
      const completion = computeAstrologyProfileCompletion({ ...current, ...patch });
      patch.profile_completion_percent = completion.percent;
      patch.profile_completion_status = completion.status;

      const updated = await portalStore.updateCustomerFields(customerId, patch);
      if (!updated) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'profile_photo_uploaded',
        title: 'Updated profile photo',
        description: 'Uploaded a new Astrology Customer profile picture.',
        referenceType: 'profile',
        referenceId: customerId,
        actorRole: 'customer',
        createdAt: String(patch.updated_at),
      });

      res.json({
        success: true,
        message: 'Profile photo updated successfully.',
        customer: serializeSafeAstrologyCustomer(updated),
        profileCompletion: completion,
      });
    } catch {
      res.status(500).json({ error: 'Unable to upload profile photo right now.' });
    }
  });

  // --------------------------------------------------------------------------
  // Saved Addresses CRUD (`/api/astrology/customer/addresses`)
  // --------------------------------------------------------------------------
  router.get('/addresses', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const fresh = await portalStore.findCustomerById(req.astrologyCustomer!.customer_id);
      if (!fresh) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }
      const list = Array.isArray(fresh.saved_addresses) ? fresh.saved_addresses : [];
      res.json({ addresses: list.map(serializeCustomerAddress) });
    } catch {
      res.status(500).json({ error: 'Unable to load saved addresses.' });
    }
  });

  router.post('/addresses', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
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

      const isoNow = getNow().toISOString();
      const shouldBeDefault = validation.data.is_default || existing.length === 0;
      const nextList: ICustomerAddress[] = existing.map((a) => ({
        ...a,
        is_default: shouldBeDefault ? false : a.is_default,
      }));
      const created: ICustomerAddress = {
        id: createAddressId(),
        ...validation.data,
        is_default: shouldBeDefault,
        created_at: isoNow,
        updated_at: isoNow,
      };
      nextList.push(created);

      const normalized = normalizeAddressesSingleDefault(nextList);
      await portalStore.updateCustomerFields(customerId, {
        saved_addresses: normalized,
        updated_at: isoNow,
      });

      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'address_added',
        title: 'Added delivery address',
        description: `${created.address_type} · ${created.city}, ${created.state} (${created.pin_code})`,
        referenceType: 'address',
        referenceId: created.id,
        actorRole: 'customer',
        createdAt: isoNow,
      });

      res.status(201).json({
        success: true,
        message: 'Address saved successfully.',
        address: serializeCustomerAddress(normalized.find((a) => a.id === created.id) || created),
        addresses: normalized.map(serializeCustomerAddress),
      });
    } catch {
      res.status(500).json({ error: 'Unable to save address right now.' });
    }
  });

  router.patch('/addresses/:addressId', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const addressId = String(req.params.addressId || '').trim();
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const existing = Array.isArray(current.saved_addresses) ? [...current.saved_addresses] : [];
      const idx = existing.findIndex((a) => a.id === addressId);
      if (idx === -1) {
        res.status(404).json({ error: 'Saved address not found.' });
        return;
      }

      const validation = validateCustomerAddressInput((req.body || {}) as Record<string, unknown>);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error, code: validation.code });
        return;
      }

      const isoNow = getNow().toISOString();
      const makeDefault = validation.data.is_default;
      const nextList: ICustomerAddress[] = existing.map((a, i) => {
        if (i === idx) {
          return {
            ...a,
            ...validation.data,
            is_default: makeDefault ? true : a.is_default,
            updated_at: isoNow,
          };
        }
        return { ...a, is_default: makeDefault ? false : a.is_default };
      });

      const normalized = normalizeAddressesSingleDefault(nextList);
      await portalStore.updateCustomerFields(customerId, {
        saved_addresses: normalized,
        updated_at: isoNow,
      });

      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'address_updated',
        title: 'Updated delivery address',
        description: `${normalized[idx].address_type} · ${normalized[idx].city}, ${normalized[idx].state} (${normalized[idx].pin_code})`,
        referenceType: 'address',
        referenceId: addressId,
        actorRole: 'customer',
        createdAt: isoNow,
      });

      res.json({
        success: true,
        message: 'Address updated successfully.',
        address: serializeCustomerAddress(normalized[idx]),
        addresses: normalized.map(serializeCustomerAddress),
      });
    } catch {
      res.status(500).json({ error: 'Unable to update address right now.' });
    }
  });

  router.patch('/addresses/:addressId/default', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const addressId = String(req.params.addressId || '').trim();
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const existing = Array.isArray(current.saved_addresses) ? [...current.saved_addresses] : [];
      if (!existing.some((a) => a.id === addressId)) {
        res.status(404).json({ error: 'Saved address not found.' });
        return;
      }

      const isoNow = getNow().toISOString();
      const normalized = existing.map((a) => ({
        ...a,
        is_default: a.id === addressId,
        updated_at: a.id === addressId ? isoNow : a.updated_at,
      }));

      await portalStore.updateCustomerFields(customerId, {
        saved_addresses: normalized,
        updated_at: isoNow,
      });

      res.json({
        success: true,
        message: 'Default delivery address updated.',
        addresses: normalized.map(serializeCustomerAddress),
      });
    } catch {
      res.status(500).json({ error: 'Unable to update default address.' });
    }
  });

  router.delete('/addresses/:addressId', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const addressId = String(req.params.addressId || '').trim();
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const existing = Array.isArray(current.saved_addresses) ? [...current.saved_addresses] : [];
      if (!existing.some((a) => a.id === addressId)) {
        res.status(404).json({ error: 'Saved address not found.' });
        return;
      }

      const remaining = normalizeAddressesSingleDefault(existing.filter((a) => a.id !== addressId));
      await portalStore.updateCustomerFields(customerId, {
        saved_addresses: remaining,
        updated_at: getNow().toISOString(),
      });

      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'address_deleted',
        title: 'Deleted delivery address',
        description: `Removed saved address (${addressId}).`,
        referenceType: 'address',
        referenceId: addressId,
        actorRole: 'customer',
        createdAt: getNow().toISOString(),
      });

      res.json({
        success: true,
        message: 'Address deleted successfully.',
        addresses: remaining.map(serializeCustomerAddress),
      });
    } catch {
      res.status(500).json({ error: 'Unable to delete address.' });
    }
  });

  // --------------------------------------------------------------------------
  // My Consultations (`/api/astrology/customer/consultations`) — Real MongoDB Data
  // --------------------------------------------------------------------------
  router.get('/consultations', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const fresh = await portalStore.findCustomerById(req.astrologyCustomer!.customer_id);
      if (!fresh) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }
      const authorizedIds = getAuthorizedCustomerIds(fresh);
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const result = await portalStore.listConsultationsForCustomerIds(authorizedIds, { page, limit });

      res.json({
        consultations: result.items.map(serializeCustomerConsultation),
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
        },
        legacyLinkStatus: fresh.legacy_link_status || 'none',
      });
    } catch {
      res.status(500).json({ error: 'Unable to load your consultations.' });
    }
  });

  router.get('/consultations/:id', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const fresh = await portalStore.findCustomerById(req.astrologyCustomer!.customer_id);
      if (!fresh) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }
      const consultationId = String(req.params.id || '').trim();
      if (!consultationId) {
        res.status(400).json({ error: 'Consultation ID is required.' });
        return;
      }
      const authorizedIds = getAuthorizedCustomerIds(fresh);
      const doc = await portalStore.findConsultationForCustomerIds(authorizedIds, consultationId);
      if (!doc) {
        res.status(404).json({ error: 'Consultation booking not found.' });
        return;
      }
      res.json({ consultation: serializeCustomerConsultation(doc) });
    } catch {
      res.status(500).json({ error: 'Unable to load consultation details.' });
    }
  });

  // Create Consultation strictly for authenticated Astrology Customer using authoritative DB astrologer rates
  router.post('/consultations', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const astrologerId = typeof body.astrologerId === 'string' ? body.astrologerId.trim() : '';
      const rawType = typeof body.type === 'string' ? body.type.trim().toLowerCase() : '';
      const scheduledDate = typeof body.scheduledDate === 'string' ? body.scheduledDate.trim() : '';
      const scheduledTimeSlot = typeof body.scheduledTimeSlot === 'string' ? body.scheduledTimeSlot.trim() : '';
      const durationMinutes = Math.max(1, Math.min(180, Math.floor(Number(body.durationMinutes) || 15)));

      if (!astrologerId || !['chat', 'audio', 'video'].includes(rawType) || !scheduledDate || !scheduledTimeSlot) {
        res.status(400).json({ error: 'Missing required consultation booking fields.' });
        return;
      }

      const astro = await portalStore.findAstrologerById(astrologerId);
      if (!astro) {
        res.status(404).json({ error: 'Selected astrologer was not found or is unavailable.' });
        return;
      }

      const duplicate = await portalStore.findDuplicateActiveConsultation({
        customerId,
        astrologerId: astro.id,
        type: rawType as 'chat' | 'audio' | 'video',
        scheduledDate,
        scheduledTimeSlot,
      });
      if (duplicate) {
        res.status(409).json({
          error: 'You already have an active consultation booked for this astrologer and time slot.',
          code: 'DUPLICATE_CONSULTATION',
          existingConsultation: serializeCustomerConsultation(duplicate),
        });
        return;
      }

      // Compute authoritative server-side fee from astrologer rates — NEVER trust client-supplied fee
      const perMinRate =
        rawType === 'video'
          ? astro.video_rate_per_min
          : rawType === 'audio'
            ? (astro.audio_rate_per_min ?? astro.chat_rate_per_min)
            : astro.chat_rate_per_min;
      const rawFee = perMinRate * durationMinutes;
      const authoritativeFee = Math.max(
        0,
        durationMinutes === 60
          ? Math.round(rawFee * 0.85)
          : durationMinutes === 30
            ? Math.round(rawFee * 0.9)
            : Math.round(rawFee)
      );

      const isoNow = getNow().toISOString();
      const id = `cons_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      const created = await portalStore.createConsultation({
        id,
        customer_id: customerId,
        customer_name: current.full_name,
        astrologer_id: astro.id,
        astrologer_name: astro.name,
        astrologer_photo: astro.photo_url,
        astrologer_title: astro.title,
        type: rawType as 'chat' | 'audio' | 'video',
        scheduled_date: scheduledDate,
        scheduled_time_slot: scheduledTimeSlot,
        duration_minutes: durationMinutes,
        status: 'requested',
        payment_status: authoritativeFee > 0 ? 'Pending' : 'Free',
        fee: authoritativeFee,
        birth_details:
          body.birthDetails && typeof body.birthDetails === 'object'
            ? (body.birthDetails as Record<string, unknown>)
            : null,
        notes: sanitizeOptionalText(body.notes, 400),
        created_at: isoNow,
        updated_at: isoNow,
      });

      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'consultation_booked',
        title: `Booked ${rawType.toUpperCase()} consultation with ${astro.name}`,
        description: `Scheduled ${scheduledDate} · ${scheduledTimeSlot} (${durationMinutes} mins) · ₹${authoritativeFee.toLocaleString('en-IN')}`,
        referenceType: 'consultation',
        referenceId: created.id,
        actorRole: 'customer',
        metadata: {
          type: rawType,
          durationMinutes,
          fee: authoritativeFee,
          astrologerId: astro.id,
          status: 'requested',
        },
        createdAt: isoNow,
      });

      res.status(201).json({
        success: true,
        consultation: serializeCustomerConsultation(created),
      });
    } catch {
      res.status(500).json({ error: 'Unable to create consultation booking.' });
    }
  });

  // --------------------------------------------------------------------------
  // My Wallet (`/api/astrology/customer/wallet`) — Authoritative DB Balance + Test Recharge Gateway
  // --------------------------------------------------------------------------
  router.get('/wallet', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const fresh = await portalStore.findCustomerById(req.astrologyCustomer!.customer_id);
      if (!fresh) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const authorizedIds = getAuthorizedCustomerIds(fresh);
      const txDocs = await portalStore.listWalletTransactionsForCustomerIds(authorizedIds, 100);
      const summary = buildAstrologyWalletSummary(fresh.wallet_balance, txDocs);

      res.json({
        wallet: {
          ...summary,
          paymentGatewayEnabled: paymentGateway.isEnabled(),
          testMode: paymentGateway.isTestMode && paymentGateway.isEnabled(),
        },
        legacyLinkStatus: fresh.legacy_link_status || 'none',
      });
    } catch {
      res.status(500).json({ error: 'Unable to load wallet information.' });
    }
  });

  router.get('/wallet/recharge/config', (_req: AuthenticatedAstrologyCustomerRequest, res: Response): void => {
    const enabled = paymentGateway.isEnabled();
    res.json({
      enabled,
      testMode: paymentGateway.isTestMode && enabled,
      gateway: paymentGateway.id,
      minAmount: WALLET_RECHARGE_MIN_INR,
      maxAmount: WALLET_RECHARGE_MAX_INR,
      presets: ASTROLOGY_WALLET_RECHARGE_PRESETS,
    });
  });

  router.post('/wallet/recharge/initiate', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      if (!paymentGateway.isEnabled()) {
        res.status(503).json({
          error: 'Wallet recharge gateway is currently disabled in this environment.',
          code: 'PAYMENT_GATEWAY_DISABLED',
        });
        return;
      }

      const customerId = req.astrologyCustomer!.customer_id;
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      // Strictly validate and compute bonus/total on server — NEVER trust client bonus/total/customerId/status
      const validation = validateAndComputeWalletRecharge(body.amount);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error, code: validation.code });
        return;
      }

      const rawIdempotencyKey =
        typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 80) : '';
      if (rawIdempotencyKey) {
        const existingTx = await portalStore.findWalletTransactionByIdempotencyKey(
          customerId,
          rawIdempotencyKey
        );
        if (existingTx) {
          res.status(200).json({
            success: true,
            reused: true,
            testMode: Boolean(existingTx.is_test_mode),
            order: {
              orderId: existingTx.order_id,
              transactionId: existingTx.id,
              rechargeAmount: existingTx.recharge_amount ?? existingTx.amount,
              bonusPercent: existingTx.bonus_percent ?? 0,
              bonusAmount: existingTx.bonus_amount ?? 0,
              totalCredit: existingTx.total_credited_amount ?? existingTx.amount,
              status: existingTx.status,
              gateway: existingTx.payment_gateway || paymentGateway.id,
              paymentMethod: existingTx.payment_method,
              isTestMode: Boolean(existingTx.is_test_mode),
            },
            transaction: serializeAstrologyWalletTransaction(existingTx),
          });
          return;
        }
      }

      const now = getNow();
      const isoNow = now.toISOString();
      const transactionId = `TXN-WAL-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      const gatewayOrder = await paymentGateway.createOrder({
        transactionId,
        customerId,
        amountInr: validation.breakdown.amount,
        currency: 'INR',
        now,
      });

      const txDoc: IWalletTransaction = {
        id: transactionId,
        customer_id: customerId,
        type: 'credit',
        amount: validation.breakdown.totalCredit,
        description:
          validation.breakdown.bonusAmount > 0
            ? `Wallet Recharge ₹${validation.breakdown.amount.toLocaleString('en-IN')} (+${validation.breakdown.bonusPercent}% Bonus)`
            : `Wallet Recharge ₹${validation.breakdown.amount.toLocaleString('en-IN')}`,
        status: 'pending',
        reference_id: gatewayOrder.orderId,
        order_id: gatewayOrder.orderId,
        recharge_amount: validation.breakdown.amount,
        bonus_percent: validation.breakdown.bonusPercent,
        bonus_amount: validation.breakdown.bonusAmount,
        total_credited_amount: validation.breakdown.totalCredit,
        debit_amount: null,
        payment_method: gatewayOrder.paymentMethod,
        payment_gateway: gatewayOrder.gateway,
        is_test_mode: gatewayOrder.isTestMode,
        idempotency_key: rawIdempotencyKey || null,
        failure_reason: null,
        completed_at: null,
        updated_at: isoNow,
        created_at: isoNow,
      };

      const savedTx = await portalStore.createWalletTransaction(txDoc);

      res.status(201).json({
        success: true,
        testMode: gatewayOrder.isTestMode,
        order: {
          orderId: gatewayOrder.orderId,
          transactionId: savedTx.id,
          rechargeAmount: validation.breakdown.amount,
          bonusPercent: validation.breakdown.bonusPercent,
          bonusAmount: validation.breakdown.bonusAmount,
          totalCredit: validation.breakdown.totalCredit,
          status: savedTx.status,
          gateway: gatewayOrder.gateway,
          paymentMethod: gatewayOrder.paymentMethod,
          isTestMode: gatewayOrder.isTestMode,
        },
        transaction: serializeAstrologyWalletTransaction(savedTx),
      });
    } catch {
      res.status(500).json({ error: 'Unable to initiate wallet recharge right now.' });
    }
  });

  router.post(
    '/wallet/recharge/:txId/complete',
    async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
      try {
        if (!paymentGateway.isEnabled()) {
          res.status(503).json({
            error: 'Wallet recharge gateway is currently disabled in this environment.',
            code: 'PAYMENT_GATEWAY_DISABLED',
          });
          return;
        }

        const customerId = req.astrologyCustomer!.customer_id;
        const txId = String(req.params.txId || '').trim();
        if (!txId) {
          res.status(400).json({ error: 'Transaction ID is required.', code: 'TX_ID_REQUIRED' });
          return;
        }

        const body = (req.body || {}) as Record<string, unknown>;
        const rawOutcome = typeof body.outcome === 'string' ? body.outcome.trim().toLowerCase() : '';
        if (!['success', 'failed', 'cancelled'].includes(rawOutcome)) {
          res.status(400).json({
            error: 'Outcome must be success, failed, or cancelled.',
            code: 'INVALID_OUTCOME',
          });
          return;
        }

        const existingTx = await portalStore.findWalletTransactionByIdForCustomer(customerId, txId);
        if (!existingTx) {
          res.status(404).json({
            error: 'Wallet recharge transaction not found for your account.',
            code: 'TRANSACTION_NOT_FOUND',
          });
          return;
        }

        if (existingTx.type !== 'credit' || !existingTx.is_test_mode) {
          res.status(403).json({
            error: 'This transaction cannot be finalized via the TEST MODE payment gateway.',
            code: 'NOT_TEST_RECHARGE',
          });
          return;
        }

        if (existingTx.status !== 'pending') {
          const fresh = await portalStore.findCustomerById(customerId);
          const authorizedIds = fresh ? getAuthorizedCustomerIds(fresh) : [customerId];
          const txDocs = await portalStore.listWalletTransactionsForCustomerIds(authorizedIds, 100);
          res.status(409).json({
            error:
              existingTx.status === 'completed'
                ? 'This recharge transaction has already been credited.'
                : `This recharge transaction is already finalized (${existingTx.status.toUpperCase()}).`,
            code: existingTx.status === 'completed' ? 'ALREADY_CREDITED' : 'ALREADY_FINALIZED',
            transaction: serializeAstrologyWalletTransaction(existingTx),
            wallet: fresh ? buildAstrologyWalletSummary(fresh.wallet_balance, txDocs) : undefined,
          });
          return;
        }

        const verified = await paymentGateway.verifyPaymentOutcome({
          transactionId: existingTx.id,
          orderId: existingTx.order_id || existingTx.reference_id || existingTx.id,
          requestedOutcome: rawOutcome as GatewayOutcome,
          failureReason: typeof body.failureReason === 'string' ? body.failureReason : null,
        });

        const nowIso = getNow().toISOString();
        const finalized = await portalStore.finalizePendingWalletRechargeAtomic({
          customerId,
          transactionId: existingTx.id,
          outcome: verified.verified ? verified.status : 'failed',
          paymentReference: verified.paymentReference,
          paymentMethod: verified.paymentMethod,
          failureReason: verified.failureReason,
          nowIso,
        });

        if (!finalized.ok) {
          const fresh = await portalStore.findCustomerById(customerId);
          const authorizedIds = fresh ? getAuthorizedCustomerIds(fresh) : [customerId];
          const txDocs = await portalStore.listWalletTransactionsForCustomerIds(authorizedIds, 100);
          if (finalized.code === 'ALREADY_FINALIZED') {
            res.status(409).json({
              error: 'This recharge transaction has already been processed.',
              code: 'ALREADY_CREDITED',
              transaction: finalized.existing
                ? serializeAstrologyWalletTransaction(finalized.existing)
                : undefined,
              wallet: fresh ? buildAstrologyWalletSummary(fresh.wallet_balance, txDocs) : undefined,
            });
            return;
          }
          res.status(404).json({ error: 'Transaction or account not found.' });
          return;
        }

        const authorizedIds = getAuthorizedCustomerIds(finalized.customer);
        const txDocs = await portalStore.listWalletTransactionsForCustomerIds(authorizedIds, 100);
        const walletSummary = buildAstrologyWalletSummary(finalized.customer.wallet_balance, txDocs);

        if (verified.status === 'success') {
          const creditedTotal = finalized.transaction.total_credited_amount ?? finalized.transaction.amount;
          const isTestTx =
            finalized.transaction.is_test_mode === true ||
            finalized.transaction.payment_gateway === 'test_mode_gateway';
          void recordAstrologyCustomerActivity({
            customerId,
            eventType: 'wallet_recharged',
            title: `Wallet recharged ₹${Number(creditedTotal || 0).toLocaleString('en-IN')}${isTestTx ? ' (TEST MODE)' : ''}`,
            description: `Base ₹${Number(finalized.transaction.recharge_amount ?? finalized.transaction.amount ?? 0).toLocaleString('en-IN')}${Number(finalized.transaction.bonus_amount || 0) > 0 ? ` + Bonus ₹${Number(finalized.transaction.bonus_amount || 0).toLocaleString('en-IN')}` : ''} · Ref: ${finalized.transaction.reference_id || finalized.transaction.id}`,
            referenceType: 'wallet',
            referenceId: finalized.transaction.id,
            actorRole: 'customer',
            metadata: {
              rechargeAmount: Number(finalized.transaction.recharge_amount ?? finalized.transaction.amount ?? 0),
              bonusAmount: Number(finalized.transaction.bonus_amount || 0),
              totalCreditedAmount: Number(creditedTotal || 0),
              testMode: isTestTx,
              paymentGateway: finalized.transaction.payment_gateway || 'test_mode_gateway',
            },
            createdAt: nowIso,
          });
        }

        res.json({
          success: true,
          outcome: verified.status,
          credited: verified.status === 'success',
          creditedAmount:
            verified.status === 'success'
              ? finalized.transaction.total_credited_amount ?? finalized.transaction.amount
              : 0,
          message:
            verified.status === 'success'
              ? `TEST MODE recharge successful. ₹${Number(
                  finalized.transaction.total_credited_amount ?? finalized.transaction.amount
                ).toLocaleString('en-IN')} credited to your wallet.`
              : verified.status === 'cancelled'
                ? 'Payment cancelled. No amount was credited to your wallet.'
                : 'Payment failed in TEST MODE. No amount was credited to your wallet.',
          transaction: serializeAstrologyWalletTransaction(finalized.transaction),
          customer: serializeSafeAstrologyCustomer(finalized.customer),
          wallet: {
            ...walletSummary,
            paymentGatewayEnabled: paymentGateway.isEnabled(),
            testMode: paymentGateway.isTestMode && paymentGateway.isEnabled(),
          },
        });
      } catch {
        res.status(500).json({ error: 'Unable to finalize wallet recharge right now.' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // Product Orders & Tracking (`/api/astrology/customer/orders`) — Astrology Store ONLY
  // --------------------------------------------------------------------------
  router.get('/orders', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const fresh = await portalStore.findCustomerById(req.astrologyCustomer!.customer_id);
      if (!fresh) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const authorizedIds = getAuthorizedCustomerIds(fresh);
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const result = await portalStore.listAstrologyOrdersForCustomerIds(authorizedIds, { page, limit });

      res.json({
        orders: result.items.map(serializeCustomerOrder),
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
        },
        legacyLinkStatus: fresh.legacy_link_status || 'none',
      });
    } catch {
      res.status(500).json({ error: 'Unable to load your Astrology Store orders.' });
    }
  });

  router.get('/orders/:id', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const fresh = await portalStore.findCustomerById(req.astrologyCustomer!.customer_id);
      if (!fresh) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }
      const orderId = String(req.params.id || '').trim();
      if (!orderId) {
        res.status(400).json({ error: 'Order ID is required.' });
        return;
      }
      const authorizedIds = getAuthorizedCustomerIds(fresh);
      const doc = await portalStore.findAstrologyOrderForCustomerIds(authorizedIds, orderId);
      if (!doc) {
        res.status(404).json({ error: 'Astrology Store order not found.' });
        return;
      }
      res.json({ order: serializeCustomerOrder(doc) });
    } catch {
      res.status(500).json({ error: 'Unable to load order details.' });
    }
  });

  // Create Astrology Store order strictly for authenticated Astrology Customer using DB product prices
  router.post('/orders', async (req: AuthenticatedAstrologyCustomerRequest, res: Response): Promise<void> => {
    try {
      const customerId = req.astrologyCustomer!.customer_id;
      const current = await portalStore.findCustomerById(customerId);
      if (!current) {
        res.status(404).json({ error: 'Astrology Customer account not found.' });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length === 0) {
        res.status(400).json({ error: 'Cannot place an order with an empty cart.' });
        return;
      }

      let recipientName = sanitizeOptionalText(body.recipientName, 100) || current.full_name;
      let recipientPhone = sanitizeOptionalText(body.recipientPhone, 30) || current.mobile_number;
      let deliveryAddress = sanitizeOptionalText(body.deliveryAddress, 500) || '';
      let deliveryAddressId: string | null = null;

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

        const prodId = String((item.product as Record<string, unknown> | undefined)?.id || item.productId || '').trim();
        if (!prodId) {
          res.status(400).json({ error: 'Each cart item must reference a valid Astrology Store product ID.' });
          return;
        }

        const dbProduct = await portalStore.findAstrologyProductById(prodId);
        if (!dbProduct) {
          res.status(400).json({ error: `Product "${prodId}" is unavailable in the Astrology Store.` });
          return;
        }

        const unitPrice = dbProduct.sale_price ?? dbProduct.price;
        subtotal += unitPrice * qty;
        validatedItems.push({
          id: sanitizeOptionalText(item.id, 80) || `item_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
          productId: dbProduct.id,
          quantity: qty,
          selectedOption: sanitizeOptionalText(item.selectedOption, 80) || undefined,
          product: {
            id: dbProduct.id,
            name: dbProduct.name,
            category: dbProduct.category,
            price: unitPrice,
            photoUrl: dbProduct.photo_url,
            storeType: 'astrology',
          },
        });
      }

      const shippingFee = subtotal >= 2500 ? 0 : 200;
      const tax = Math.round(subtotal * 0.03);
      const totalAmount = Math.round(subtotal + shippingFee + tax);
      const isoNow = getNow().toISOString();
      const orderId = `ORD-ASTRO-${Math.floor(100000 + crypto.randomInt(0, 900000))}`;
      const trackingNumber = `AM-TRK-${Math.floor(10000000 + crypto.randomInt(0, 90000000))}`;

      const newOrderDoc: IOrder = {
        id: orderId,
        store_type: 'astrology',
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
        payment_status: 'Pending Payment',
        order_status: 'Processing',
        delivery_status: 'Order Confirmed',
        shipping_carrier: 'ASTRO MILAAN Insured Logistics',
        estimated_delivery: '4–5 Business Days',
        status_timeline: [
          {
            status: 'Order Placed',
            timestamp: isoNow,
            note: 'Order received under your Astrology Customer account.',
          },
        ],
        created_at: isoNow,
        updated_at: isoNow,
      };

      const saved = await portalStore.createAstrologyOrder(newOrderDoc);
      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'product_ordered',
        title: `Placed Astrology Store order ${saved.id}`,
        description: `${validatedItems.length} item(s) · Total ₹${totalAmount.toLocaleString('en-IN')} · ${saved.payment_status}`,
        referenceType: 'order',
        referenceId: saved.id,
        actorRole: 'customer',
        metadata: {
          itemCount: validatedItems.length,
          subtotal,
          shippingFee,
          totalAmount,
          orderStatus: saved.order_status,
          paymentStatus: saved.payment_status,
        },
        createdAt: isoNow,
      });

      res.status(201).json({
        success: true,
        order: serializeCustomerOrder(saved),
      });
    } catch {
      res.status(500).json({ error: 'Unable to place your Astrology Store order right now.' });
    }
  });

  return router;
}

export const astrologyCustomerPortalRouter = createAstrologyCustomerPortalRouter();
