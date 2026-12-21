import { Router, Response } from 'express';
import { asCleanString, escapeRegex } from '../db/database';
import {
  AstrologerModel,
  ConsultationModel,
  ConsultationBillingPolicyModel,
  LiveSessionModel,
  HomepageContentModel,
  FlaggedChatModel,
  type IRechargePackageConfig,
} from '../db/models';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';
import {
  DEFAULT_BILLING_POLICY_ID,
  normalizeBillingPolicy,
} from '../services/walletEligibilityService';

export const adminAstrologyRouter = Router();

// GET /api/admin/astrology/astrologers
adminAstrologyRouter.get('/astrologers', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const search = asCleanString(req.query.search);
    const status = asCleanString(req.query.status);
    const visibility = asCleanString(req.query.visibility);

    const filter: Record<string, unknown> = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { title: regex }, { email: regex }];
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (visibility && visibility !== 'all') {
      filter.visibility = visibility;
    }

    const raw = await AstrologerModel.find(filter).sort({ created_at: -1 }).select('-_id').lean();
    const astrologers = raw.map(a => ({
      ...a,
      specialties: Array.isArray(a.specialties) ? a.specialties : [],
      languages: Array.isArray(a.languages) ? a.languages : [],
      isOnline: Boolean(a.is_online),
      availabilityStatus: a.availability_status || (a.is_online ? 'online' : 'offline'),
      isFeatured: Boolean(a.is_featured),
      isCelebrity: Boolean(a.is_celebrity),
      chatRatePerMinute: a.chat_rate_per_min,
      audioRatePerMinute: a.audio_rate_per_min ?? undefined,
      videoRatePerMinute: a.video_rate_per_min,
      experienceYears: a.experience_years,
      reviewsCount: a.reviews_count,
      consultationsCount: a.consultations_count ?? 0,
      totalConsultationMinutes: a.total_consultation_minutes ?? 0,
      photoUrl: a.photo_url,
      verificationBadge: a.verification_badge,
    }));

    res.json({ astrologers });
  } catch (error) {
    console.error('Failed to get astrologers:', error);
    res.status(500).json({ error: 'Failed to retrieve astrologers' });
  }
});

// PATCH /api/admin/astrology/astrologers/:id
adminAstrologyRouter.patch('/astrologers/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid astrologer ID is required' });
      return;
    }

    const {
      status,
      visibility,
      isFeatured,
      isCelebrity,
      isOnline,
      availabilityStatus,
      chatRatePerMinute,
      audioRatePerMinute,
      videoRatePerMinute,
      specialties,
      languages,
      qualifications,
      verificationBadge,
    } = req.body || {};

    const existing = await AstrologerModel.findOne({ id }).select('-_id').lean();
    if (!existing) {
      res.status(404).json({ error: 'Astrologer not found' });
      return;
    }

    const now = new Date().toISOString();
    const updateSet: Record<string, unknown> = { updated_at: now };

    if (status !== undefined) {
      const cleanStatus = asCleanString(status);
      if (!cleanStatus || !['pending_review', 'approved', 'rejected', 'suspended'].includes(cleanStatus)) {
        res.status(400).json({ error: 'Invalid astrologer status' });
        return;
      }
      updateSet.status = cleanStatus;
      if (cleanStatus === 'approved' && !existing.approved_at) {
        updateSet.approved_at = now;
      }
    }
    if (visibility !== undefined) {
      const cleanVisibility = asCleanString(visibility);
      if (!cleanVisibility || !['visible', 'hidden'].includes(cleanVisibility)) {
        res.status(400).json({ error: 'Invalid visibility value' });
        return;
      }
      updateSet.visibility = cleanVisibility;
    }
    if (isFeatured !== undefined) {
      updateSet.is_featured = Boolean(isFeatured);
    }
    if (isCelebrity !== undefined) {
      updateSet.is_celebrity = Boolean(isCelebrity);
    }
    if (availabilityStatus !== undefined) {
      const cleanAvail = asCleanString(availabilityStatus);
      if (!cleanAvail || !['online', 'busy', 'offline'].includes(cleanAvail)) {
        res.status(400).json({ error: 'Invalid availability status' });
        return;
      }
      updateSet.availability_status = cleanAvail;
      updateSet.is_online = cleanAvail === 'online';
    } else if (isOnline !== undefined) {
      updateSet.is_online = Boolean(isOnline);
      updateSet.availability_status = Boolean(isOnline) ? 'online' : 'offline';
    }
    if (chatRatePerMinute !== undefined) {
      const n = Number(chatRatePerMinute);
      if (!Number.isFinite(n) || n < 0) {
        res.status(400).json({ error: 'Invalid chat rate' });
        return;
      }
      updateSet.chat_rate_per_min = n;
    }
    if (audioRatePerMinute !== undefined) {
      const n = Number(audioRatePerMinute);
      if (!Number.isFinite(n) || n < 0) {
        res.status(400).json({ error: 'Invalid audio rate' });
        return;
      }
      updateSet.audio_rate_per_min = n;
    }
    if (videoRatePerMinute !== undefined) {
      const n = Number(videoRatePerMinute);
      if (!Number.isFinite(n) || n < 0) {
        res.status(400).json({ error: 'Invalid video rate' });
        return;
      }
      updateSet.video_rate_per_min = n;
    }
    if (specialties !== undefined && Array.isArray(specialties)) {
      updateSet.specialties = specialties.map(String);
    }
    if (languages !== undefined && Array.isArray(languages)) {
      updateSet.languages = languages.map(String);
    }
    if (qualifications !== undefined && Array.isArray(qualifications)) {
      updateSet.qualifications = qualifications.map(String);
    }
    if (verificationBadge !== undefined) {
      updateSet.verification_badge = String(verificationBadge);
    }

    await AstrologerModel.updateOne({ id }, { $set: updateSet });

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_ASTROLOGER', 'astrologer', id, req.body);

    res.json({ success: true, message: 'Astrologer updated successfully' });
  } catch (error) {
    console.error('Failed to update astrologer:', error);
    res.status(500).json({ error: 'Failed to update astrologer' });
  }
});

// GET /api/admin/astrology/consultations
adminAstrologyRouter.get('/consultations', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const status = asCleanString(req.query.status);
    const astrologerId = asCleanString(req.query.astrologerId);

    const filter: Record<string, unknown> = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (astrologerId) {
      filter.astrologer_id = astrologerId;
    }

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

// PATCH /api/admin/astrology/consultations/:id
adminAstrologyRouter.patch('/consultations/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    const status = asCleanString(req.body?.status);
    const notes = asCleanString(req.body?.notes) ?? null;

    if (!id || !status || !['requested', 'scheduled', 'completed', 'declined', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Valid consultation ID and status are required' });
      return;
    }

    await ConsultationModel.updateOne(
      { id },
      { $set: { status, notes, updated_at: new Date().toISOString() } }
    );

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_CONSULTATION', 'consultation', id, { status, notes });

    res.json({ success: true, message: 'Consultation updated successfully' });
  } catch (error) {
    console.error('Failed to update consultation:', error);
    res.status(500).json({ error: 'Failed to update consultation' });
  }
});

// GET /api/admin/astrology/live-sessions
adminAstrologyRouter.get('/live-sessions', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const sessions = await LiveSessionModel.find({}).sort({ scheduled_time: -1 }).select('-_id').lean();
    res.json({ sessions });
  } catch (error) {
    console.error('Failed to get live sessions:', error);
    res.status(500).json({ error: 'Failed to retrieve live sessions' });
  }
});

// PATCH /api/admin/astrology/live-sessions/:id
adminAstrologyRouter.patch('/live-sessions/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid session ID is required' });
      return;
    }

    const { status, isFeatured } = req.body || {};
    const updateSet: Record<string, unknown> = {};

    if (status !== undefined) {
      const cleanStatus = asCleanString(status);
      if (!cleanStatus || !['live', 'upcoming', 'ended'].includes(cleanStatus)) {
        res.status(400).json({ error: 'Invalid live session status' });
        return;
      }
      updateSet.status = cleanStatus;
    }
    if (isFeatured !== undefined) {
      updateSet.is_featured = Boolean(isFeatured);
    }

    if (Object.keys(updateSet).length > 0) {
      await LiveSessionModel.updateOne({ id }, { $set: updateSet });
    }

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_LIVE_SESSION', 'live_session', id, req.body);

    res.json({ success: true, message: 'Live session updated' });
  } catch (error) {
    console.error('Failed to update live session:', error);
    res.status(500).json({ error: 'Failed to update live session' });
  }
});

// GET /api/admin/astrology/content
adminAstrologyRouter.get('/content', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const content = await HomepageContentModel.findOne({ id: 'astrology_home' }).select('-_id').lean();
    if (!content) {
      res.status(404).json({ error: 'Content not found' });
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
    console.error('Failed to get content:', error);
    res.status(500).json({ error: 'Failed to retrieve content' });
  }
});

// PUT /api/admin/astrology/content
adminAstrologyRouter.put('/content', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const { hero_headline, hero_tagline, about_text, footer_text, featured_ids, reels_config } = req.body || {};
    const now = new Date().toISOString();

    await HomepageContentModel.updateOne(
      { id: 'astrology_home' },
      {
        $set: {
          hero_headline: String(hero_headline ?? ''),
          hero_tagline: String(hero_tagline ?? ''),
          about_text: about_text ?? null,
          footer_text: footer_text ?? null,
          featured_ids: Array.isArray(featured_ids) ? featured_ids.map(String) : [],
          reels_config: Array.isArray(reels_config) ? reels_config.map(String) : [],
          updated_at: now,
        },
      },
      { upsert: true }
    );

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_HOMEPAGE_CONTENT', 'content', 'astrology_home');

    res.json({ success: true, message: 'Astrology homepage content updated' });
  } catch (error) {
    console.error('Failed to update content:', error);
    res.status(500).json({ error: 'Failed to update content' });
  }
});

// GET /api/admin/astrology/reported-chats
adminAstrologyRouter.get('/reported-chats', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const chats = await FlaggedChatModel.find({ chat_type: 'astrology' }).sort({ created_at: -1 }).select('-_id').lean();
    res.json({ chats });
  } catch (error) {
    console.error('Failed to get reported chats:', error);
    res.status(500).json({ error: 'Failed to retrieve reported chats' });
  }
});

// PATCH /api/admin/astrology/reported-chats/:id
adminAstrologyRouter.patch('/reported-chats/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    const status = asCleanString(req.body?.status);
    const adminNotes = asCleanString(req.body?.adminNotes) ?? null;

    if (!id || !status || !['pending', 'resolved', 'dismissed'].includes(status)) {
      res.status(400).json({ error: 'Valid ID and status (pending, resolved, dismissed) are required' });
      return;
    }

    await FlaggedChatModel.updateOne({ id }, { $set: { status, admin_notes: adminNotes } });

    await logAdminAction(req.admin!.id, req.admin!.email, 'MODERATE_FLAGGED_CHAT', 'flagged_chat', id, { status });

    res.json({ success: true, message: 'Reported chat status updated' });
  } catch (error) {
    console.error('Failed to update flagged chat:', error);
    res.status(500).json({ error: 'Failed to update flagged chat' });
  }
});

// ================= ADMIN CONSULTATION BILLING POLICY & RECHARGE PACKAGES ================= //

// GET /api/admin/astrology/billing-policy
adminAstrologyRouter.get('/billing-policy', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const doc = await ConsultationBillingPolicyModel.findOne({ id: DEFAULT_BILLING_POLICY_ID }).select('-_id').lean();
    res.json({ policy: normalizeBillingPolicy(doc) });
  } catch (error) {
    console.error('Failed to load consultation billing policy:', error);
    res.status(500).json({ error: 'Failed to retrieve consultation billing policy' });
  }
});

// PUT /api/admin/astrology/billing-policy
adminAstrologyRouter.put('/billing-policy', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const minimumStartingMinutes = Math.round(Number(req.body?.minimumStartingMinutes));
    const minimumFlatFloorInr = Math.round(Number(req.body?.minimumFlatFloorInr ?? 0));
    const allowFreeTrialWithoutWallet = Boolean(req.body?.allowFreeTrialWithoutWallet ?? true);
    const rawPackages = req.body?.rechargePackages;

    if (!Number.isFinite(minimumStartingMinutes) || minimumStartingMinutes < 1 || minimumStartingMinutes > 60) {
      res.status(400).json({ error: 'Minimum starting minutes must be an integer between 1 and 60.' });
      return;
    }
    if (!Number.isFinite(minimumFlatFloorInr) || minimumFlatFloorInr < 0 || minimumFlatFloorInr > 100000) {
      res.status(400).json({ error: 'Minimum flat floor amount must be between ₹0 and ₹1,00,000.' });
      return;
    }

    let sanitizedPackages: IRechargePackageConfig[] | undefined;
    if (Array.isArray(rawPackages) && rawPackages.length > 0) {
      sanitizedPackages = [];
      for (let i = 0; i < rawPackages.length; i++) {
        const p = rawPackages[i];
        const baseAmount = Math.round(Number(p?.baseAmount ?? p?.base_amount));
        const bonusPercent = Math.round(Number(p?.bonusPercent ?? p?.bonus_percent ?? 0));
        if (!Number.isFinite(baseAmount) || baseAmount < 1 || baseAmount > 500000) {
          res.status(400).json({ error: `Invalid base amount for recharge package #${i + 1}.` });
          return;
        }
        if (!Number.isFinite(bonusPercent) || bonusPercent < 0 || bonusPercent > 200) {
          res.status(400).json({ error: `Invalid bonus percentage for recharge package #${i + 1}.` });
          return;
        }
        const validityRaw = p?.validityDays ?? p?.validity_days;
        const validityDays =
          validityRaw !== null && validityRaw !== undefined && validityRaw !== ''
            ? Math.max(1, Math.round(Number(validityRaw)))
            : null;
        sanitizedPackages.push({
          id: asCleanString(p?.id) || `pkg_${baseAmount}_${i + 1}`,
          base_amount: baseAmount,
          bonus_percent: bonusPercent,
          validity_days: Number.isFinite(validityDays as number) ? validityDays : null,
          label: asCleanString(p?.label) || null,
          is_popular: Boolean(p?.isPopular ?? p?.is_popular),
          is_active: p?.isActive !== false && p?.is_active !== false,
          sort_order: Number(p?.sortOrder ?? p?.sort_order ?? i + 1),
        });
      }
    }

    const existing = await ConsultationBillingPolicyModel.findOne({ id: DEFAULT_BILLING_POLICY_ID }).select('-_id').lean();
    const now = new Date().toISOString();
    const updateDoc = {
      id: DEFAULT_BILLING_POLICY_ID,
      minimum_starting_minutes: minimumStartingMinutes,
      minimum_flat_floor_inr: minimumFlatFloorInr,
      allow_free_trial_without_wallet: allowFreeTrialWithoutWallet,
      recharge_packages:
        sanitizedPackages ||
        existing?.recharge_packages ||
        normalizeBillingPolicy(null).rechargePackages.map((p) => ({
          id: p.id,
          base_amount: p.baseAmount,
          bonus_percent: p.bonusPercent,
          validity_days: p.validityDays ?? null,
          label: p.label ?? null,
          is_popular: Boolean(p.isPopular),
          is_active: p.isActive,
          sort_order: p.sortOrder,
        })),
      updated_at: now,
      updated_by: req.admin!.email,
    };

    await ConsultationBillingPolicyModel.updateOne(
      { id: DEFAULT_BILLING_POLICY_ID },
      { $set: updateDoc },
      { upsert: true }
    );

    await logAdminAction(
      req.admin!.id,
      req.admin!.email,
      'UPDATE_BILLING_POLICY',
      'consultation_billing_policy',
      DEFAULT_BILLING_POLICY_ID,
      { minimumStartingMinutes, minimumFlatFloorInr, allowFreeTrialWithoutWallet, packageCount: updateDoc.recharge_packages.length }
    );

    res.json({ success: true, policy: normalizeBillingPolicy(updateDoc) });
  } catch (error) {
    console.error('Failed to update consultation billing policy:', error);
    res.status(500).json({ error: 'Failed to update consultation billing policy' });
  }
});
