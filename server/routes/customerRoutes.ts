import { Router, Request, Response } from 'express';
import { asCleanString } from '../db/database';
import {
  MatrimonialProfileModel,
  ConnectionRequestModel,
  IdentityVerificationModel,
  AstrologerModel,
  ConsultationModel,
  LiveSessionModel,
  HoroscopeSettingsModel,
  HoroscopeEntryModel,
  ProductModel,
  CouponModel,
  ShippingRuleModel,
  OrderModel,
  HomepageContentModel,
  type IHoroscopeSettings,
} from '../db/models';
import { INITIAL_ASTROLOGERS, INITIAL_PRODUCTS } from '../../src/data/mockData';
import {
  ZODIAC_SIGNS,
  isValidZodiacSign,
  DEFAULT_PUBLISH_TIME_IST,
  getEffectiveIstToday,
  generateHoroscopeRecord,
} from '../../src/data/horoscopeData';
import {
  HoroscopePeriod,
  HoroscopeDayVariant,
  ZodiacSignSlug,
} from '../../src/types';
import {
  createAstrologyCustomerAuthMiddleware,
  extractAstrologySessionCookie,
  type AuthenticatedAstrologyCustomerRequest,
} from '../auth/astrologyCustomerAuth';
import { mongoAstrologyCustomerPortalStore } from '../services/astrologyCustomerPortalService';
import { recordAstrologyCustomerActivity } from '../services/astrologyActivityService';
import crypto from 'node:crypto';

export const customerRouter = Router();
const astrologySessionAuth = createAstrologyCustomerAuthMiddleware();

// ================= MATRIMONIAL ================= //

// GET /api/matrimonial/profiles
customerRouter.get('/matrimonial/profiles', async (_req: Request, res: Response): Promise<void> => {
  try {
    const raw = await MatrimonialProfileModel.find({ visibility: 'visible' })
      .sort({ verified: -1, created_at: -1 })
      .select('-_id')
      .lean();

    const profiles = raw.map(p => ({
      ...p,
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
      verified: Boolean(p.verified),
      isShortlisted: Boolean(p.is_shortlisted),
      featured: Boolean(p.featured),
      motherTongue: p.mother_tongue,
      photoUrl: p.photo_url,
      connectionStatus: p.connection_status,
    }));

    res.json({ profiles });
  } catch (error) {
    console.error('Failed to get profiles:', error);
    res.status(500).json({ error: 'Failed to retrieve matrimonial profiles' });
  }
});

// POST /api/matrimonial/profiles/:id/shortlist
customerRouter.post('/matrimonial/profiles/:id/shortlist', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid profile ID is required' });
      return;
    }

    const profile = await MatrimonialProfileModel.findOne({ id }).select('is_shortlisted').lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const nextState = !Boolean(profile.is_shortlisted);
    await MatrimonialProfileModel.updateOne(
      { id },
      { $set: { is_shortlisted: nextState, updated_at: new Date().toISOString() } }
    );

    res.json({ success: true, isShortlisted: nextState });
  } catch (error) {
    console.error('Failed to toggle shortlist:', error);
    res.status(500).json({ error: 'Failed to toggle shortlist' });
  }
});

// POST /api/matrimonial/profiles/:id/connection
customerRouter.post('/matrimonial/profiles/:id/connection', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    const status = asCleanString(req.body?.status);
    const note = asCleanString(req.body?.note) ?? null;

    if (!id || !status) {
      res.status(400).json({ error: 'Profile ID and connection status are required' });
      return;
    }

    const validStatuses = ['request_sent', 'accepted', 'declined', 'withdrawn', 'none'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid connection status' });
      return;
    }

    const profile = await MatrimonialProfileModel.findOne({ id }).select('-_id').lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const now = new Date().toISOString();
    await MatrimonialProfileModel.updateOne(
      { id },
      { $set: { connection_status: status, updated_at: now } }
    );

    const mappedReqStatus = (status === 'request_sent' ? 'pending' : status) as
      | 'pending'
      | 'accepted'
      | 'declined'
      | 'withdrawn'
      | 'none';

    const existingReq = await ConnectionRequestModel.findOne({ receiver_id: id }).select('id').lean();

    if (existingReq) {
      await ConnectionRequestModel.updateOne(
        { id: existingReq.id },
        { $set: { status: mappedReqStatus, note, updated_at: now } }
      );
    } else if (status === 'request_sent') {
      const reqId = `conn_${id}_${Date.now()}`;
      await ConnectionRequestModel.create({
        id: reqId,
        sender_id: 'usr_demo_001',
        sender_name: 'Arjun Mehra',
        receiver_id: id,
        receiver_name: profile.name,
        status: 'pending',
        note,
        created_at: now,
        updated_at: now,
      });
    }

    res.json({ success: true, connectionStatus: status });
  } catch (error) {
    console.error('Failed to update connection status:', error);
    res.status(500).json({ error: 'Failed to update connection status' });
  }
});

// POST /api/matrimonial/verification/submit
customerRouter.post('/matrimonial/verification/submit', async (req: Request, res: Response): Promise<void> => {
  try {
    const country = asCleanString(req.body?.country);
    const documentType = asCleanString(req.body?.documentType);
    const userId = asCleanString(req.body?.userId) || 'usr_demo_001';
    const userName = asCleanString(req.body?.userName) || 'Arjun Mehra';
    const userEmail = asCleanString(req.body?.userEmail) || 'arjun.mehra@example.com';

    if (!country || !documentType) {
      res.status(400).json({ error: 'Country and document type are required' });
      return;
    }

    const id = `verif_${Date.now()}`;
    const now = new Date().toISOString();

    await IdentityVerificationModel.create({
      id,
      user_id: userId,
      user_name: userName,
      user_email: userEmail,
      issuing_country: country,
      document_type: documentType,
      status: 'pending_review',
      submitted_at: now,
      notes: 'Submitted by customer, pending Trust & Safety review',
    });

    res.json({
      success: true,
      verification: {
        id,
        status: 'pending_review',
        issuingCountry: country,
        documentType,
        submittedAt: now.split('T')[0],
        notes: 'Submitted for verification review',
      },
    });
  } catch (error) {
    console.error('Failed to submit verification:', error);
    res.status(500).json({ error: 'Failed to submit verification' });
  }
});

// ================= ASTROLOGY ================= //

// GET /api/astrology/astrologers
customerRouter.get('/astrology/astrologers', async (_req: Request, res: Response): Promise<void> => {
  try {
    const raw = await AstrologerModel.find({ status: 'approved', visibility: 'visible' })
      .sort({ is_online: -1, rating: -1 })
      .select('-_id -email -phone')
      .lean();

    const staticMap = new Map(INITIAL_ASTROLOGERS.map(item => [item.id, item]));
    const astrologers = raw.map(a => {
      const { email: _omitEmail, phone: _omitPhone, ...publicFields } = a as typeof a & { email?: string; phone?: string };
      const staticMatch = staticMap.get(a.id);
      const parsedSpecialties =
        Array.isArray(a.specialties) && a.specialties.length > 0
          ? a.specialties
          : ['Vedic Kundli', 'Planetary Transits'];
      const parsedLanguages =
        Array.isArray(a.languages) && a.languages.length > 0
          ? a.languages
          : ['English', 'Hindi'];
      const chatRate = Number(a.chat_rate_per_min) || 0;
      const videoRate = Number(a.video_rate_per_min) || 0;
      const audioRate =
        a.audio_rate_per_min !== undefined && a.audio_rate_per_min !== null
          ? Number(a.audio_rate_per_min)
          : undefined;
      const availabilityStatus: 'online' | 'busy' | 'offline' =
        a.availability_status === 'online' ||
        a.availability_status === 'busy' ||
        a.availability_status === 'offline'
          ? a.availability_status
          : a.is_online
            ? 'online'
            : 'offline';
      const isOnline = availabilityStatus === 'online';

      return {
        ...publicFields,
        specialties: parsedSpecialties,
        expertise: parsedSpecialties,
        languages: parsedLanguages,
        isOnline,
        availabilityStatus,
        modeAvailability: a.mode_availability
          ? {
              chat: {
                enabled: isOnline && Boolean(a.mode_availability.chat?.enabled ?? true),
                waitMinutes: Number(a.mode_availability.chat?.wait_minutes ?? 0),
              },
              audio: {
                enabled: isOnline && Boolean(a.mode_availability.audio?.enabled ?? true),
                waitMinutes: Number(a.mode_availability.audio?.wait_minutes ?? 0),
              },
              video: {
                enabled: isOnline && Boolean(a.mode_availability.video?.enabled ?? true),
                waitMinutes: Number(a.mode_availability.video?.wait_minutes ?? 0),
              },
            }
          : undefined,
        avgConnectionSeconds: Number(a.avg_connection_seconds) || 45,
        isCelebrity: Boolean(a.is_celebrity),
        qualifications: Array.isArray(a.qualifications) ? a.qualifications : [],
        isFeatured: Boolean(a.is_featured),
        chatRatePerMinute: chatRate,
        audioRatePerMinute: audioRate,
        videoRatePerMinute: videoRate,
        experienceYears: Number(a.experience_years) || 0,
        rating: Number(a.rating) || 0,
        reviewsCount: Number(a.reviews_count) || 0,
        consultationsCount: Number(a.consultations_count) || 0,
        totalConsultationMinutes: Number(a.total_consultation_minutes) || 0,
        photoUrl: a.photo_url,
        verificationBadge: a.verification_badge || 'Verified Astrologer',
        specialtyTag: staticMatch?.specialtyTag || a.verification_badge || parsedSpecialties[0] || 'Vedic Scholar',
        availableSlots:
          Array.isArray(a.available_slots) && a.available_slots.length > 0
            ? a.available_slots
            : staticMatch?.availableSlots || ['Today, 5:00 PM', 'Today, 7:30 PM', 'Tomorrow, 11:00 AM'],
        packages:
          Array.isArray(a.packages) && a.packages.length > 0
            ? a.packages
            : staticMatch?.packages || [
                {
                  id: `${a.id}_pkg_chat_15`,
                  name: '15-Minute Focused Chat Inquiry',
                  durationMinutes: 15,
                  price: chatRate * 15,
                  type: 'chat',
                  description: 'Focused natal chart check and planetary period guidance.',
                },
                {
                  id: `${a.id}_pkg_video_30`,
                  name: '30-Minute Deep Video Analysis',
                  durationMinutes: 30,
                  price: videoRate * 25,
                  type: 'video',
                  description: 'Comprehensive birth chart, dasha timeline, and remedial counseling.',
                  savings: 'Save 15%',
                },
              ],
      };
    });

    res.json({ astrologers });
  } catch (error) {
    console.error('Failed to get astrologers:', error);
    res.status(500).json({ error: 'Failed to retrieve astrologers' });
  }
});

// GET /api/astrology/consultations
customerRouter.get('/astrology/consultations', async (req: Request, res: Response): Promise<void> => {
  try {
    const astrologerId = asCleanString(req.query.astrologerId);
    const customerId = asCleanString(req.query.customerId);

    const filter: Record<string, unknown> = {};
    if (astrologerId) filter.astrologer_id = astrologerId;
    if (customerId) filter.customer_id = customerId;

    const raw = await ConsultationModel.find(filter)
      .sort({ scheduled_date: -1, created_at: -1 })
      .select('-_id')
      .lean();

    const consultations = raw.map(c => ({
      ...c,
      birthDetails: c.birth_details ?? null,
      scheduledDate: c.scheduled_date,
      scheduledTimeSlot: c.scheduled_time_slot,
      durationMinutes: c.duration_minutes,
      customerId: c.customer_id,
      customerName: c.customer_name,
      astrologerId: c.astrologer_id,
      astrologerName: c.astrologer_name,
      astrologerPhoto: c.astrologer_photo,
      astrologerTitle: c.astrologer_title,
    }));

    res.json({ consultations });
  } catch (error) {
    console.error('Failed to get consultations:', error);
    res.status(500).json({ error: 'Failed to retrieve consultations' });
  }
});

// POST /api/astrology/consultations
customerRouter.post('/astrology/consultations', async (req: Request, res: Response): Promise<void> => {
  try {
    const hasAstroSessionCookie = Boolean(extractAstrologySessionCookie(req));
    let authenticatedAstroCustomer: AuthenticatedAstrologyCustomerRequest['astrologyCustomer'] | null = null;

    if (hasAstroSessionCookie) {
      let passedAuth = false;
      await astrologySessionAuth(req as AuthenticatedAstrologyCustomerRequest, res, () => {
        passedAuth = true;
      });
      if (!passedAuth || res.headersSent) return;
      authenticatedAstroCustomer = (req as AuthenticatedAstrologyCustomerRequest).astrologyCustomer;
    }

    const astrologerId = asCleanString(req.body?.astrologerId);
    const type = (asCleanString(req.body?.type) || '').toLowerCase();
    const scheduledDate = asCleanString(req.body?.scheduledDate);
    const scheduledTimeSlot = asCleanString(req.body?.scheduledTimeSlot);
    const durationMinutes = Math.max(1, Math.min(180, Math.floor(Number(req.body?.durationMinutes) || 30)));
    const birthDetails = req.body?.birthDetails && typeof req.body.birthDetails === 'object' ? req.body.birthDetails : null;
    const customerId = authenticatedAstroCustomer
      ? authenticatedAstroCustomer.customer_id
      : asCleanString(req.body?.customerId) || 'usr_demo_001';
    const customerName = authenticatedAstroCustomer
      ? authenticatedAstroCustomer.full_name
      : asCleanString(req.body?.customerName) || 'Arjun Mehra';

    const allowedTypes = authenticatedAstroCustomer ? ['chat', 'audio', 'video'] : ['chat', 'video'];
    if (!astrologerId || !type || !allowedTypes.includes(type) || !scheduledDate || !scheduledTimeSlot) {
      res.status(400).json({ error: 'Missing required consultation booking fields' });
      return;
    }

    const astrologer = await AstrologerModel.findOne({ id: astrologerId }).select('-_id').lean();
    if (!astrologer) {
      res.status(404).json({ error: 'Astrologer not found' });
      return;
    }

    if (authenticatedAstroCustomer) {
      const duplicate = await mongoAstrologyCustomerPortalStore.findDuplicateActiveConsultation({
        customerId,
        astrologerId,
        type: type as 'chat' | 'audio' | 'video',
        scheduledDate,
        scheduledTimeSlot,
      });
      if (duplicate) {
        res.status(409).json({
          error: 'You already have an active consultation booked for this astrologer and time slot.',
          code: 'DUPLICATE_CONSULTATION',
        });
        return;
      }
    }

    const perMinRate =
      type === 'video'
        ? astrologer.video_rate_per_min
        : type === 'audio'
          ? (astrologer.audio_rate_per_min ?? astrologer.chat_rate_per_min)
          : astrologer.chat_rate_per_min;
    const rawFee = perMinRate * durationMinutes;
    const authoritativeFee = authenticatedAstroCustomer
      ? Math.max(
          0,
          durationMinutes === 60
            ? Math.round(rawFee * 0.85)
            : durationMinutes === 30
              ? Math.round(rawFee * 0.9)
              : Math.round(rawFee)
        )
      : Number(req.body?.fee) || 1200;

    const id = authenticatedAstroCustomer
      ? `cons_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
      : `cons_${Date.now()}`;
    const now = new Date().toISOString();

    await ConsultationModel.create({
      id,
      customer_id: customerId,
      customer_name: customerName,
      astrologer_id: astrologerId,
      astrologer_name: astrologer.name,
      astrologer_photo: astrologer.photo_url,
      astrologer_title: astrologer.title,
      type: type as 'chat' | 'audio' | 'video',
      scheduled_date: scheduledDate,
      scheduled_time_slot: scheduledTimeSlot,
      duration_minutes: durationMinutes,
      status: 'requested',
      payment_status: authoritativeFee > 0 ? 'Pending' : 'Free',
      fee: authoritativeFee,
      birth_details: birthDetails,
      created_at: now,
      updated_at: now,
    });

    const created = {
      id,
      customerId,
      customerName,
      astrologerId,
      astrologerName: astrologer.name,
      astrologerPhoto: astrologer.photo_url,
      astrologerTitle: astrologer.title,
      type,
      scheduledDate,
      scheduledTimeSlot,
      durationMinutes,
      status: 'requested',
      bookingStatus: 'requested',
      paymentStatus: authoritativeFee > 0 ? 'Pending' : 'Free',
      fee: authoritativeFee,
      amount: authoritativeFee,
      birthDetails,
      createdAt: now,
      updatedAt: now,
    };

    if (authenticatedAstroCustomer) {
      void recordAstrologyCustomerActivity({
        customerId,
        eventType: 'consultation_booked',
        title: `Booked ${type.toUpperCase()} consultation with ${astrologer.name}`,
        description: `Scheduled ${scheduledDate} · ${scheduledTimeSlot} (${durationMinutes} mins) · ₹${authoritativeFee.toLocaleString('en-IN')}`,
        referenceType: 'consultation',
        referenceId: id,
        actorRole: 'customer',
        metadata: {
          type,
          durationMinutes,
          fee: authoritativeFee,
          astrologerId,
          status: 'requested',
        },
        createdAt: now,
      });
    }

    res.status(authenticatedAstroCustomer ? 201 : 200).json({ success: true, consultation: created });
  } catch (error) {
    console.error('Failed to create consultation:', error);
    res.status(500).json({ error: 'Failed to create consultation booking' });
  }
});

// PATCH /api/astrology/consultations/:id/status (Used by Astrologer Portal to Accept/Decline)
customerRouter.patch('/astrology/consultations/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    const status = asCleanString(req.body?.status);
    const declinedReason = asCleanString(req.body?.declinedReason) ?? null;

    if (!id || !status || !['scheduled', 'declined', 'completed', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid consultation status transition' });
      return;
    }

    const nowIso = new Date().toISOString();
    await ConsultationModel.updateOne(
      { id },
      { $set: { status, notes: declinedReason, updated_at: nowIso } }
    );

    if (status === 'completed') {
      const updatedDoc = await ConsultationModel.findOne({ id }).select('-_id').lean();
      if (updatedDoc?.customer_id && updatedDoc.customer_id.startsWith('astro_cust_')) {
        void recordAstrologyCustomerActivity({
          customerId: updatedDoc.customer_id,
          eventType: 'consultation_completed',
          title: `Consultation completed with ${updatedDoc.astrologer_name}`,
          description: `${String(updatedDoc.type || '').toUpperCase()} · ${updatedDoc.duration_minutes} mins`,
          referenceType: 'consultation',
          referenceId: updatedDoc.id,
          actorRole: 'system',
          metadata: { status: 'completed', fee: Number(updatedDoc.fee || 0) },
          createdAt: nowIso,
        });
      }
    }

    res.json({ success: true, status, id });
  } catch (error) {
    console.error('Failed to update consultation status:', error);
    res.status(500).json({ error: 'Failed to update consultation status' });
  }
});

// GET /api/astrology/live-sessions
customerRouter.get('/astrology/live-sessions', async (_req: Request, res: Response): Promise<void> => {
  try {
    const sessions = await LiveSessionModel.find({ status: { $in: ['live', 'upcoming'] } })
      .sort({ status: 1, scheduled_time: 1 })
      .select('-_id')
      .lean();
    res.json({ sessions });
  } catch (error) {
    console.error('Failed to get live sessions:', error);
    res.status(500).json({ error: 'Failed to retrieve live sessions' });
  }
});

// ================= HOROSCOPE & IST DAILY ROLLOVER ENGINE ================= //

async function ensureIstHoroscopeCycleSynced(): Promise<{
  publishTimeIst: string;
  effectiveTodayIst: string;
}> {
  const nowIso = new Date().toISOString();
  let settings: IHoroscopeSettings | null = await HoroscopeSettingsModel.findOne({ id: 'default' })
    .select('-_id')
    .lean<IHoroscopeSettings>();

  if (!settings) {
    const initialToday = getEffectiveIstToday(DEFAULT_PUBLISH_TIME_IST);
    await HoroscopeSettingsModel.updateOne(
      { id: 'default' },
      {
        $setOnInsert: {
          id: 'default',
          publish_time_ist: DEFAULT_PUBLISH_TIME_IST,
          timezone: 'Asia/Kolkata',
          last_rollover_date_ist: initialToday,
          updated_at: nowIso,
        },
      },
      { upsert: true }
    );
    settings = {
      id: 'default',
      publish_time_ist: DEFAULT_PUBLISH_TIME_IST,
      timezone: 'Asia/Kolkata',
      last_rollover_date_ist: initialToday,
      updated_at: nowIso,
    };
  }

  const publishTimeIst: string = settings.publish_time_ist || DEFAULT_PUBLISH_TIME_IST;
  const effectiveTodayIst = getEffectiveIstToday(publishTimeIst);

  if (settings.last_rollover_date_ist !== effectiveTodayIst) {
    const ops = [];
    for (const z of ZODIAC_SIGNS) {
      for (const dayOffset of [-1, 0, 1]) {
        const rec = generateHoroscopeRecord({
          sign: z.slug,
          period: 'daily',
          offset: dayOffset,
          publishTimeIst,
        });
        ops.push({
          updateOne: {
            filter: { id: rec.id },
            update: {
              $set: {
                id: rec.id,
                sign: rec.sign,
                period: rec.period,
                start_date: rec.startDate,
                end_date: rec.endDate,
                display_date_label: rec.displayDateLabel,
                lucky_color: rec.luckyColor,
                lucky_number: rec.luckyNumber,
                mood: rec.mood,
                cosmic_highlight: rec.cosmicHighlight,
                overview: rec.overview,
                overall: rec.categories.overall,
                love: rec.categories.love,
                career: rec.categories.career,
                money: rec.categories.money,
                wellbeing: rec.categories.wellbeing,
                updated_at: nowIso,
              },
            },
            upsert: true,
          },
        });
      }
    }

    if (ops.length > 0) {
      await HoroscopeEntryModel.bulkWrite(ops, { ordered: false });
    }

    await HoroscopeSettingsModel.updateOne(
      { id: 'default' },
      { $set: { last_rollover_date_ist: effectiveTodayIst, updated_at: nowIso } }
    );
  }

  return { publishTimeIst, effectiveTodayIst };
}

// GET /api/astrology/horoscope
customerRouter.get('/astrology/horoscope', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawSign = (asCleanString(req.query.sign) || 'aries').toLowerCase();
    const sign: ZodiacSignSlug = isValidZodiacSign(rawSign) ? rawSign : 'aries';

    const rawPeriod = (asCleanString(req.query.period) || 'daily').toLowerCase();
    const validPeriods: HoroscopePeriod[] = ['daily', 'weekly', 'monthly', 'yearly'];
    const period: HoroscopePeriod = validPeriods.includes(rawPeriod as HoroscopePeriod)
      ? (rawPeriod as HoroscopePeriod)
      : 'daily';

    const rawVariant = (asCleanString(req.query.dayVariant) || '').toLowerCase();
    const dayVariant: HoroscopeDayVariant | undefined =
      rawVariant === 'yesterday' || rawVariant === 'today' || rawVariant === 'tomorrow'
        ? (rawVariant as HoroscopeDayVariant)
        : undefined;

    const offsetParam = req.query.offset !== undefined ? parseInt(String(req.query.offset), 10) : 0;
    const offset = Number.isNaN(offsetParam) ? 0 : Math.max(-365, Math.min(365, offsetParam));
    const customDate = asCleanString(req.query.date);

    const { publishTimeIst } = await ensureIstHoroscopeCycleSynced();

    const computed = generateHoroscopeRecord({
      sign,
      period,
      offset,
      dayVariant,
      customDate,
      publishTimeIst,
    });

    const dbRow = await HoroscopeEntryModel.findOne({ id: computed.id }).select('-_id').lean();

    if (!dbRow) {
      const nowIso = new Date().toISOString();
      await HoroscopeEntryModel.updateOne(
        { id: computed.id },
        {
          $set: {
            id: computed.id,
            sign: computed.sign,
            period: computed.period,
            start_date: computed.startDate,
            end_date: computed.endDate,
            display_date_label: computed.displayDateLabel,
            lucky_color: computed.luckyColor,
            lucky_number: computed.luckyNumber,
            mood: computed.mood,
            cosmic_highlight: computed.cosmicHighlight,
            overview: computed.overview,
            overall: computed.categories.overall,
            love: computed.categories.love,
            career: computed.categories.career,
            money: computed.categories.money,
            wellbeing: computed.categories.wellbeing,
            updated_at: nowIso,
          },
        },
        { upsert: true }
      );
      res.json({ horoscope: computed });
      return;
    }

    const record = {
      ...computed,
      displayDateLabel: dbRow.display_date_label || computed.displayDateLabel,
      luckyColor: dbRow.lucky_color || computed.luckyColor,
      luckyNumber: Number(dbRow.lucky_number ?? computed.luckyNumber),
      mood: dbRow.mood || computed.mood,
      cosmicHighlight: dbRow.cosmic_highlight || computed.cosmicHighlight,
      overview: dbRow.overview || computed.overview,
      categories: {
        overall: dbRow.overall || computed.categories.overall,
        love: dbRow.love || computed.categories.love,
        career: dbRow.career || computed.categories.career,
        money: dbRow.money || computed.categories.money,
        wellbeing: dbRow.wellbeing || computed.categories.wellbeing,
      },
    };

    res.json({ horoscope: record });
  } catch (error) {
    console.error('Failed to get horoscope:', error);
    res.status(500).json({ error: 'Failed to retrieve horoscope reading' });
  }
});

// GET /api/astrology/horoscope/status
customerRouter.get('/astrology/horoscope/status', async (_req: Request, res: Response): Promise<void> => {
  try {
    const { publishTimeIst, effectiveTodayIst } = await ensureIstHoroscopeCycleSynced();
    res.json({
      timezone: 'Asia/Kolkata',
      publishTimeIst,
      effectiveTodayIst,
    });
  } catch (error) {
    console.error('Failed to get horoscope status:', error);
    res.status(500).json({ error: 'Failed to retrieve horoscope schedule status' });
  }
});

// ================= STORES (GIFTS & ASTROLOGY) ================= //

// GET /api/store/products
customerRouter.get('/store/products', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawStoreType = asCleanString(req.query.storeType) || 'gifts';
    const storeType = rawStoreType === 'astrology' ? 'astrology' : 'gifts';

    const raw = await ProductModel.find({ store_type: storeType, is_active: true, in_stock: true })
      .sort({ rating: -1, created_at: -1 })
      .select('-_id')
      .lean();

    const staticProdMap = new Map(INITIAL_PRODUCTS.map(item => [item.id, item]));

    const products = raw.map(p => {
      const staticMatch = staticProdMap.get(p.id);
      const parsedSpecs =
        p.specifications && typeof p.specifications === 'object'
          ? { ...(p.specifications as Record<string, unknown>) }
          : {};
      const rawZodiac = parsedSpecs._zodiacSigns;
      delete parsedSpecs._zodiacSigns;
      const zodiacSigns =
        staticMatch?.zodiacSigns || (rawZodiac ? String(rawZodiac).split(',') : undefined);

      return {
        ...p,
        storeType: p.store_type as 'gifts' | 'astrology',
        inStock: Boolean(p.in_stock),
        isActive: Boolean(p.is_active),
        salePrice: p.sale_price,
        originalPrice: p.sale_price || staticMatch?.originalPrice,
        stockQuantity: p.stock_quantity,
        photoUrl: p.photo_url,
        reviewsCount: p.reviews_count,
        zodiacSigns,
        options: staticMatch?.options,
        energizationNote: staticMatch?.energizationNote,
        authenticityCertificate: staticMatch?.authenticityCertificate,
        disclaimer: staticMatch?.disclaimer,
        specifications: parsedSpecs,
      };
    });

    res.json({ products });
  } catch (error) {
    console.error('Failed to get products:', error);
    res.status(500).json({ error: 'Failed to retrieve store products' });
  }
});

// POST /api/store/coupons/validate
customerRouter.post('/store/coupons/validate', async (req: Request, res: Response): Promise<void> => {
  try {
    const code = asCleanString(req.body?.code);
    const rawStoreType = asCleanString(req.body?.storeType) || 'gifts';
    const storeType = rawStoreType === 'astrology' ? 'astrology' : 'gifts';
    const subtotal = Number(req.body?.subtotal) || 0;

    if (!code) {
      res.status(400).json({ error: 'Coupon code is required' });
      return;
    }

    const cleanCode = code.toUpperCase();
    const coupon = await CouponModel.findOne({
      code: cleanCode,
      store_type: storeType,
      is_active: true,
    })
      .select('-_id')
      .lean();

    if (!coupon) {
      res.status(404).json({ error: 'Invalid or expired promotional code' });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (coupon.valid_from > today || coupon.valid_until < today) {
      res.status(400).json({ error: 'This coupon is not currently valid' });
      return;
    }

    if (coupon.times_used >= coupon.usage_limit) {
      res.status(400).json({ error: 'Coupon usage limit has been reached' });
      return;
    }

    if (subtotal < coupon.min_order_amount) {
      res.status(400).json({ error: `Minimum order of ₹${coupon.min_order_amount} required to use this coupon` });
      return;
    }

    let discount = 0;
    if (coupon.discount_type === 'percentage') {
      discount = (subtotal * coupon.discount_value) / 100;
      if (coupon.max_discount_amount && discount > coupon.max_discount_amount) {
        discount = coupon.max_discount_amount;
      }
    } else {
      discount = coupon.discount_value;
    }

    discount = Math.min(discount, subtotal);

    res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discount_type,
      discountValue: coupon.discount_value,
      discountAmount: Math.round(discount),
      description: coupon.description,
    });
  } catch (error) {
    console.error('Failed to validate coupon:', error);
    res.status(500).json({ error: 'Failed to validate coupon' });
  }
});

// GET /api/store/shipping/rules
customerRouter.get('/store/shipping/rules', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawStoreType = asCleanString(req.query.storeType) || 'gifts';
    const storeType = rawStoreType === 'astrology' ? 'astrology' : 'gifts';
    const rules = await ShippingRuleModel.find({ store_type: storeType, is_active: true })
      .select('-_id')
      .lean();
    res.json({ rules });
  } catch (error) {
    console.error('Failed to get shipping rules:', error);
    res.status(500).json({ error: 'Failed to retrieve shipping rules' });
  }
});

// POST /api/store/orders (Server-side checkout validation + atomic stock decrement with compensating rollback)
customerRouter.post('/store/orders', async (req: Request, res: Response): Promise<void> => {
  const decrementedItems: Array<{ productId: string; quantity: number }> = [];
  let incrementedCouponId: string | null = null;

  const rollbackMutations = async () => {
    const now = new Date().toISOString();
    for (const entry of decrementedItems) {
      try {
        await ProductModel.updateOne(
          { id: entry.productId },
          { $inc: { stock_quantity: entry.quantity }, $set: { in_stock: true, updated_at: now } }
        );
      } catch (rollbackErr) {
        console.error('Failed to rollback product stock:', entry.productId, rollbackErr);
      }
    }
    if (incrementedCouponId) {
      try {
        await CouponModel.updateOne(
          { id: incrementedCouponId, times_used: { $gt: 0 } },
          { $inc: { times_used: -1 } }
        );
      } catch (rollbackErr) {
        console.error('Failed to rollback coupon usage:', incrementedCouponId, rollbackErr);
      }
    }
  };

  try {
    const rawStoreType = asCleanString(req.body?.storeType) || 'gifts';
    const storeType: 'gifts' | 'astrology' = rawStoreType === 'astrology' ? 'astrology' : 'gifts';
    const items = req.body?.items;
    const deliveryAddress = asCleanString(req.body?.deliveryAddress);
    const customerPhone = asCleanString(req.body?.customerPhone);
    const customerName = asCleanString(req.body?.customerName) || 'Arjun Mehra';
    const customerEmail = asCleanString(req.body?.customerEmail) || 'arjun.mehra@example.com';
    const couponCode = asCleanString(req.body?.couponCode);

    // 1. Validation guards
    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Cannot checkout with an empty cart' });
      return;
    }
    if (!deliveryAddress) {
      res.status(400).json({ error: 'Delivery address is required' });
      return;
    }
    if (!customerPhone) {
      res.status(400).json({ error: 'Contact phone number is required' });
      return;
    }

    // 2. Validate items & stock from MongoDB
    let subtotal = 0;
    const validatedItems: Array<{
      id: string;
      product: {
        id: string;
        storeType: string;
        name: string;
        category: string;
        price: number;
        photoUrl: string;
        description: string;
        inStock: boolean;
        rating: number;
        reviewsCount: number;
      };
      quantity: number;
    }> = [];

    for (const item of items) {
      const prodId = asCleanString(item?.product?.id) || asCleanString(item?.productId);
      const qty = Number(item?.quantity ?? 1);

      if (!prodId || !Number.isInteger(qty) || qty <= 0) {
        res.status(400).json({ error: 'Invalid cart item or quantity' });
        return;
      }

      const product = await ProductModel.findOne({ id: prodId, store_type: storeType }).select('-_id').lean();
      if (!product) {
        res.status(400).json({ error: `Product '${item?.product?.name || prodId}' is no longer available` });
        return;
      }

      if (product.stock_quantity < qty) {
        res.status(400).json({ error: `Insufficient stock for '${product.name}'. Only ${product.stock_quantity} left.` });
        return;
      }

      subtotal += product.price * qty;

      validatedItems.push({
        id: asCleanString(item?.id) || `item_${Date.now()}_${Math.random()}`,
        product: {
          id: product.id,
          storeType: product.store_type,
          name: product.name,
          category: product.category,
          price: product.price,
          photoUrl: product.photo_url,
          description: product.description,
          inStock: Boolean(product.in_stock),
          rating: product.rating,
          reviewsCount: product.reviews_count,
        },
        quantity: qty,
      });
    }

    // 3. Validate and atomically consume coupon if provided
    let discountAmount = 0;
    if (couponCode) {
      const today = new Date().toISOString().split('T')[0];
      const coupon = await CouponModel.findOne({
        code: couponCode.toUpperCase(),
        store_type: storeType,
        is_active: true,
      })
        .select('-_id')
        .lean();

      if (
        coupon &&
        subtotal >= coupon.min_order_amount &&
        coupon.valid_from <= today &&
        coupon.valid_until >= today &&
        coupon.times_used < coupon.usage_limit
      ) {
        const incremented = await CouponModel.findOneAndUpdate(
          { id: coupon.id, is_active: true, times_used: { $lt: coupon.usage_limit } },
          { $inc: { times_used: 1 } },
          { new: true }
        ).lean();

        if (incremented) {
          incrementedCouponId = coupon.id;
          if (coupon.discount_type === 'percentage') {
            discountAmount = (subtotal * coupon.discount_value) / 100;
            if (coupon.max_discount_amount && discountAmount > coupon.max_discount_amount) {
              discountAmount = coupon.max_discount_amount;
            }
          } else {
            discountAmount = coupon.discount_value;
          }
          discountAmount = Math.round(Math.min(discountAmount, subtotal));
        }
      }
    }

    // 4. Calculate shipping fee
    const shipRule = await ShippingRuleModel.findOne({ store_type: storeType, is_active: true })
      .select('-_id')
      .lean();

    let shippingFee = 0;
    const threshold = shipRule ? shipRule.free_shipping_threshold : storeType === 'gifts' ? 2000 : 2500;
    const baseFee = shipRule ? shipRule.base_fee : storeType === 'gifts' ? 150 : 200;

    if (subtotal <= threshold) {
      shippingFee = baseFee;
    }

    const totalAmount = Math.round(subtotal - discountAmount + shippingFee);

    // 5. Decrement stock atomically per product with rollback guard
    const now = new Date().toISOString();
    for (const item of validatedItems) {
      const updated = await ProductModel.findOneAndUpdate(
        {
          id: item.product.id,
          store_type: storeType,
          stock_quantity: { $gte: item.quantity },
        },
        {
          $inc: { stock_quantity: -item.quantity },
          $set: { updated_at: now },
        },
        { new: true }
      ).lean();

      if (!updated) {
        await rollbackMutations();
        res.status(400).json({
          error: `Insufficient stock for '${item.product.name}' during checkout. Please refresh your cart.`,
        });
        return;
      }

      decrementedItems.push({ productId: item.product.id, quantity: item.quantity });

      if (updated.stock_quantity <= 0) {
        await ProductModel.updateOne({ id: item.product.id }, { $set: { in_stock: false } });
      }
    }

    // 6. Create order in MongoDB
    const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingNumber = `YB-TRK-${Math.floor(10000000 + Math.random() * 90000000)}`;

    await OrderModel.create({
      id: orderId,
      store_type: storeType,
      tracking_number: trackingNumber,
      customer_id: 'usr_demo_001',
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      delivery_address: deliveryAddress,
      items: validatedItems,
      subtotal,
      discount_amount: discountAmount,
      coupon_code: couponCode || null,
      shipping_fee: shippingFee,
      total_amount: totalAmount,
      payment_status: 'Paid (Demo)',
      order_status: 'Processing',
      created_at: now,
      updated_at: now,
    });

    const createdOrder = {
      id: orderId,
      trackingNumber,
      items: validatedItems,
      totalAmount,
      subtotal,
      discountAmount,
      shippingFee,
      couponCode: couponCode || null,
      shippingAddress: deliveryAddress,
      recipientName: customerName,
      recipientPhone: customerPhone,
      orderDate: now.split('T')[0],
      status: 'Processing' as const,
      paymentStatus: 'Paid (Demo)',
    };

    res.json({ success: true, order: createdOrder });
  } catch (error) {
    await rollbackMutations();
    console.error('Failed to create order:', error);
    res.status(500).json({ error: 'Failed to process and save order' });
  }
});

// GET /api/store/orders
customerRouter.get('/store/orders', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawStoreType = asCleanString(req.query.storeType) || 'gifts';
    const storeType = rawStoreType === 'astrology' ? 'astrology' : 'gifts';

    const raw = await OrderModel.find({ store_type: storeType })
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();

    const orders = raw.map(o => ({
      ...o,
      items: Array.isArray(o.items) ? o.items : [],
      orderDate: o.created_at ? o.created_at.split('T')[0] : '2026-10-20',
      status: o.order_status,
      totalAmount: o.total_amount,
      shippingAddress: o.delivery_address,
      trackingNumber: o.tracking_number,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      paymentStatus: o.payment_status,
    }));

    res.json({ orders });
  } catch (error) {
    console.error('Failed to get customer orders:', error);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// ================= HOMEPAGE CONTENT ================= //

// GET /api/content/:section
customerRouter.get('/content/:section', async (req: Request, res: Response): Promise<void> => {
  try {
    const section = asCleanString(req.params.section);
    const contentId = section === 'astrology' ? 'astrology_home' : 'matrimonial_home';
    const content = await HomepageContentModel.findOne({ id: contentId }).select('-_id').lean();

    if (!content) {
      res.status(404).json({ error: 'Content section not found' });
      return;
    }

    res.json({
      content: {
        ...content,
        featured_ids: Array.isArray(content.featured_ids) ? content.featured_ids : [],
        reels_config: Array.isArray(content.reels_config) ? content.reels_config : [],
      },
    });
  } catch (error) {
    console.error('Failed to get homepage content:', error);
    res.status(500).json({ error: 'Failed to retrieve content' });
  }
});
