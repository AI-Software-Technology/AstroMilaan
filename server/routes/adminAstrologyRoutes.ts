import { Router, Response } from 'express';
import { asCleanString, escapeRegex } from '../db/database';
import {
  AstrologerAccountModel,
  AstrologerActivityLogModel,
  AstrologerApplicationModel,
  AstrologerDocumentModel,
  AstrologerModel,
  ConsultationModel,
  ConsultationBillingPolicyModel,
  LiveSessionModel,
  HomepageContentModel,
  FlaggedChatModel,
  type IAstrologerDocument,
  type IRechargePackageConfig,
} from '../db/models';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';
import { revokeAllAstrologerSessionsForAccount } from '../auth/astrologerAuth';
import {
  DEFAULT_BILLING_POLICY_ID,
  normalizeBillingPolicy,
} from '../services/walletEligibilityService';
import { recordAstrologyCustomerActivity } from '../services/astrologyActivityService';
import { authRateLimiter } from '../services/rateLimitService';
import {
  getPrivateStorageStatus,
  readPrivateDocumentFile,
  signDocumentAccessToken,
  verifyDocumentAccessToken,
} from '../services/astrologerSecurity';
import { getAstrologerEmailProviderStatus } from '../services/astrologerEmailService';
import {
  approveAstrologerApplication,
  recordAstrologerActivity,
  rejectAstrologerApplication,
  retryApprovalCredentialEmail,
  serializeApplicationForAdmin,
  serializeDocumentMetadata,
} from '../services/astrologerService';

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

    const nowIso = new Date().toISOString();
    const updated = await ConsultationModel.findOneAndUpdate(
      { id },
      { $set: { status, notes, updated_at: nowIso } },
      { new: true }
    )
      .select('-_id')
      .lean();

    if (!updated) {
      res.status(404).json({ error: 'Consultation not found' });
      return;
    }

    if (status === 'completed' && updated.customer_id?.startsWith('astro_cust_')) {
      void recordAstrologyCustomerActivity({
        customerId: updated.customer_id,
        eventType: 'consultation_completed',
        title: `Consultation completed with ${updated.astrologer_name}`,
        description: `${String(updated.type || '').toUpperCase()} · ${updated.duration_minutes} mins`,
        referenceType: 'consultation',
        referenceId: updated.id,
        actorRole: 'admin',
        metadata: { status: 'completed', fee: Number(updated.fee || 0) },
        createdAt: nowIso,
      });
    }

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

// ============================================================================
// PHASE 2 — ASTROLOGER ONBOARDING APPLICATIONS, DOCUMENTS & APPROVAL WORKFLOW
// ============================================================================

// GET /api/admin/astrology/applications
adminAstrologyRouter.get('/applications', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const search = asCleanString(req.query.search);
    const statusParam = asCleanString(req.query.status)?.toUpperCase();
    const specialty = asCleanString(req.query.specialty);
    const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
    const limit = Math.min(50, Math.max(1, Math.floor(Number(req.query.limit) || 20)));

    const filter: Record<string, unknown> = {};
    if (statusParam && statusParam !== 'ALL') {
      if (statusParam === 'PENDING_REVIEW' || statusParam === 'PENDING') {
        filter.status = { $in: ['PENDING_REVIEW', 'UNDER_REVIEW'] };
      } else if (['UNDER_REVIEW', 'APPROVED', 'REJECTED'].includes(statusParam)) {
        filter.status = statusParam;
      }
    }
    if (specialty) {
      filter.specialties = specialty;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { full_name: rx },
        { email: rx },
        { mobile_number: rx },
        { application_ref: rx },
        { approved_login_id: rx },
      ];
    }

    const [total, apps, pendingCount, approvedCount, rejectedCount, allCount] = await Promise.all([
      AstrologerApplicationModel.countDocuments(filter),
      AstrologerApplicationModel.find(filter)
        .sort({ submitted_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AstrologerApplicationModel.countDocuments({ status: { $in: ['PENDING_REVIEW', 'UNDER_REVIEW'] } }),
      AstrologerApplicationModel.countDocuments({ status: 'APPROVED' }),
      AstrologerApplicationModel.countDocuments({ status: 'REJECTED' }),
      AstrologerApplicationModel.countDocuments({}),
    ]);

    const appIds = apps.map((a) => a.id);
    const [docs, accounts] = await Promise.all([
      appIds.length > 0
        ? AstrologerDocumentModel.find({ application_id: { $in: appIds } }).lean<IAstrologerDocument[]>()
        : Promise.resolve([] as IAstrologerDocument[]),
      appIds.length > 0
        ? AstrologerAccountModel.find({ application_id: { $in: appIds } }).lean()
        : Promise.resolve([]),
    ]);

    const docsByApp = new Map<string, IAstrologerDocument[]>();
    for (const d of docs) {
      const key = String(d.application_id || '');
      if (!docsByApp.has(key)) docsByApp.set(key, []);
      docsByApp.get(key)!.push(d);
    }
    const accountByApp = new Map(accounts.map((acc) => [acc.application_id, acc]));

    res.json({
      applications: apps.map((app) => {
        const acc = accountByApp.get(app.id);
        return serializeApplicationForAdmin(
          app,
          docsByApp.get(app.id) || [],
          acc
            ? {
                accountStatus: acc.account_status,
                loginStatus: acc.login_status,
                lastLoginAt: acc.last_login_at ?? null,
                mustChangePassword: acc.must_change_password,
              }
            : null
        );
      }),
      counts: {
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
        all: allCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      providerStatus: {
        email: getAstrologerEmailProviderStatus(),
        storage: getPrivateStorageStatus(),
      },
    });
  } catch (error) {
    console.error('Failed to list astrologer applications:', error);
    res.status(500).json({ error: 'Failed to retrieve astrologer applications.' });
  }
});

// GET /api/admin/astrology/applications/:id
adminAstrologyRouter.get('/applications/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Application ID is required.' });
      return;
    }

    const app = await AstrologerApplicationModel.findOne({ id }).lean();
    if (!app) {
      res.status(404).json({ error: 'Astrologer application not found.' });
      return;
    }

    const [docs, acc, audit] = await Promise.all([
      AstrologerDocumentModel.find({ application_id: app.id }).lean(),
      AstrologerAccountModel.findOne({ application_id: app.id }).lean(),
      AstrologerActivityLogModel.find({ application_id: app.id })
        .sort({ created_at: -1 })
        .limit(50)
        .select('-_id')
        .lean(),
    ]);

    res.json({
      application: serializeApplicationForAdmin(
        app,
        docs,
        acc
          ? {
              accountStatus: acc.account_status,
              loginStatus: acc.login_status,
              lastLoginAt: acc.last_login_at ?? null,
              mustChangePassword: acc.must_change_password,
            }
          : null
      ),
      auditLogs: audit.map((l) => ({
        id: l.id,
        eventType: l.event_type,
        actorRole: l.actor_role,
        actorEmail: l.actor_email ?? null,
        summary: l.summary,
        metadata: l.metadata ?? null,
        createdAt: l.created_at,
      })),
      providerStatus: {
        email: getAstrologerEmailProviderStatus(),
        storage: getPrivateStorageStatus(),
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to retrieve application details.' });
  }
});

// GET /api/admin/astrology/applications/:id/documents/:docId/access
adminAstrologyRouter.get(
  '/applications/:id/documents/:docId/access',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const applicationId = asCleanString(req.params.id);
      const docId = asCleanString(req.params.docId);
      if (!applicationId || !docId) {
        res.status(400).json({ error: 'Application ID and Document ID are required.' });
        return;
      }

      const doc = await AstrologerDocumentModel.findOne({ id: docId, application_id: applicationId }).lean();
      if (!doc) {
        res.status(404).json({ error: 'Verification document not found for this application.' });
        return;
      }

      const token = signDocumentAccessToken({
        docId: doc.id,
        applicationId,
        adminId: req.admin!.id,
        ttlSeconds: 180,
      });

      await recordAstrologerActivity({
        eventType: 'DOCUMENT_ACCESS_ISSUED',
        applicationId,
        actorRole: 'admin',
        actorId: req.admin!.id,
        actorEmail: req.admin!.email,
        summary: `Issued temporary private view access for ${doc.doc_type} document.`,
        metadata: { docId: doc.id, docType: doc.doc_type },
      });

      res.json({
        url: `/api/admin/astrology/documents/stream/${encodeURIComponent(token)}`,
        mimeType: doc.mime_type,
        originalFilename: doc.original_filename,
        expiresInSeconds: 180,
      });
    } catch {
      res.status(500).json({ error: 'Unable to authorize document access.' });
    }
  }
);

// GET /api/admin/astrology/documents/stream/:token
adminAstrologyRouter.get(
  '/documents/stream/:token',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const rawToken = String(req.params.token || '').trim();
      const payload = verifyDocumentAccessToken(rawToken);
      if (!payload || payload.adminId !== req.admin!.id) {
        res.status(403).json({ error: 'Document access link is invalid or expired.' });
        return;
      }

      const doc = await AstrologerDocumentModel.findOne({
        id: payload.docId,
        application_id: payload.applicationId,
      }).lean();
      if (!doc) {
        res.status(404).json({ error: 'Document not found.' });
        return;
      }

      const buffer = readPrivateDocumentFile(doc.storage_key);
      if (!buffer) {
        res.status(404).json({ error: 'Stored document file is unavailable on this runtime.' });
        return;
      }

      const download = req.query.download === '1';
      res.setHeader('Content-Type', doc.mime_type);
      res.setHeader(
        'Content-Disposition',
        `${download ? 'attachment' : 'inline'}; filename="${doc.original_filename.replace(/"/g, '')}"`
      );
      res.send(buffer);
    } catch {
      res.status(500).json({ error: 'Unable to stream private document.' });
    }
  }
);

// PATCH /api/admin/astrology/applications/:id/documents/:docId
adminAstrologyRouter.patch(
  '/applications/:id/documents/:docId',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const applicationId = asCleanString(req.params.id);
      const docId = asCleanString(req.params.docId);
      const status = asCleanString(req.body?.status)?.toUpperCase();
      const rejectionReason = asCleanString(req.body?.rejectionReason) || null;
      const remarks = asCleanString(req.body?.remarks) || null;

      if (!applicationId || !docId || !status || !['VERIFIED', 'REJECTED'].includes(status)) {
        res.status(400).json({ error: 'Valid document status (VERIFIED or REJECTED) is required.' });
        return;
      }
      if (status === 'REJECTED' && (!rejectionReason || rejectionReason.length < 4)) {
        res.status(400).json({ error: 'A rejection reason (minimum 4 characters) is required when rejecting a document.' });
        return;
      }

      const now = new Date().toISOString();
      const updated = await AstrologerDocumentModel.findOneAndUpdate(
        { id: docId, application_id: applicationId },
        {
          $set: {
            verification_status: status,
            rejection_reason: status === 'REJECTED' ? rejectionReason : null,
            reviewer_remarks: remarks,
            verified_by_admin_id: req.admin!.id,
            verified_by_admin_email: req.admin!.email,
            verified_at: now,
            updated_at: now,
          },
        },
        { returnDocument: 'after', lean: true }
      );

      if (!updated) {
        res.status(404).json({ error: 'Document not found for this application.' });
        return;
      }

      // Move application to UNDER_REVIEW if still PENDING_REVIEW
      await AstrologerApplicationModel.updateOne(
        { id: applicationId, status: 'PENDING_REVIEW' },
        { $set: { status: 'UNDER_REVIEW', updated_at: now } }
      );

      await recordAstrologerActivity({
        eventType: status === 'VERIFIED' ? 'DOCUMENT_VERIFIED' : 'DOCUMENT_REJECTED',
        applicationId,
        actorRole: 'admin',
        actorId: req.admin!.id,
        actorEmail: req.admin!.email,
        summary: `Marked ${updated.doc_type} document as ${status}.`,
        metadata: { docId: updated.id, docType: updated.doc_type, hasRemarks: Boolean(remarks) },
      });

      await logAdminAction(
        req.admin!.id,
        req.admin!.email,
        status === 'VERIFIED' ? 'VERIFY_ASTROLOGER_DOCUMENT' : 'REJECT_ASTROLOGER_DOCUMENT',
        'astrologer_document',
        docId,
        { applicationId, docType: updated.doc_type, status }
      );

      res.json({ success: true, document: serializeDocumentMetadata(updated) });
    } catch {
      res.status(500).json({ error: 'Unable to update document verification status.' });
    }
  }
);

// POST /api/admin/astrology/applications/:id/approve
adminAstrologyRouter.post(
  '/applications/:id/approve',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const applicationId = asCleanString(req.params.id);
      if (!applicationId) {
        res.status(400).json({ error: 'Application ID is required.' });
        return;
      }

      const result = await approveAstrologerApplication({
        applicationId,
        adminId: req.admin!.id,
        adminEmail: req.admin!.email,
        reviewNotes: asCleanString(req.body?.reviewNotes) || null,
      });

      if (!result.ok) {
        res.status(result.status).json({ error: result.error, code: result.code });
        return;
      }

      await logAdminAction(
        req.admin!.id,
        req.admin!.email,
        'APPROVE_ASTROLOGER_APPLICATION',
        'astrologer_application',
        applicationId,
        {
          alreadyApproved: result.alreadyApproved,
          loginId: result.application.approvedLoginId,
          emailStatus: result.emailDelivery.status,
        }
      );

      res.json({
        success: true,
        alreadyApproved: result.alreadyApproved,
        application: result.application,
        emailDelivery: result.emailDelivery,
      });
    } catch (error) {
      console.error('Approve astrologer application failed:', error);
      res.status(500).json({ error: 'Failed to approve astrologer application.' });
    }
  }
);

// POST /api/admin/astrology/applications/:id/reject
adminAstrologyRouter.post(
  '/applications/:id/reject',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const applicationId = asCleanString(req.params.id);
      const rejectionReason = asCleanString(req.body?.rejectionReason) || '';
      if (!applicationId) {
        res.status(400).json({ error: 'Application ID is required.' });
        return;
      }

      const result = await rejectAstrologerApplication({
        applicationId,
        adminId: req.admin!.id,
        adminEmail: req.admin!.email,
        rejectionReason,
        reviewNotes: asCleanString(req.body?.reviewNotes) || null,
      });

      if (!result.ok) {
        res.status(result.status).json({ error: result.error, code: result.code });
        return;
      }

      await logAdminAction(
        req.admin!.id,
        req.admin!.email,
        'REJECT_ASTROLOGER_APPLICATION',
        'astrologer_application',
        applicationId,
        { emailSent: result.emailSent }
      );

      res.json({
        success: true,
        application: result.application,
        emailSent: result.emailSent,
      });
    } catch (error) {
      console.error('Reject astrologer application failed:', error);
      res.status(500).json({ error: 'Failed to reject astrologer application.' });
    }
  }
);

// POST /api/admin/astrology/applications/:id/retry-email
adminAstrologyRouter.post(
  '/applications/:id/retry-email',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    const applicationId = asCleanString(req.params.id);
    if (!applicationId) {
      res.status(400).json({ error: 'Application ID is required.' });
      return;
    }

    const limit = authRateLimiter.checkAndConsume(`astro_email_retry:${applicationId}`, 5, 10 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Please wait ${limit.retryAfterSeconds} seconds before retrying credential email delivery.`,
      });
      return;
    }

    try {
      const result = await retryApprovalCredentialEmail({
        applicationId,
        adminId: req.admin!.id,
        adminEmail: req.admin!.email,
      });
      if (!result.ok) {
        res.status(result.status).json({ error: result.error, code: result.code });
        return;
      }

      res.json({
        success: result.status === 'SENT',
        status: result.status,
        errorCategory: result.errorCategory ?? null,
        message: result.message,
      });
    } catch {
      res.status(500).json({ error: 'Unable to retry credential email delivery.' });
    }
  }
);

// PATCH /api/admin/astrology/practitioners/:astrologerId/status
adminAstrologyRouter.patch(
  '/practitioners/:astrologerId/status',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const astrologerId = asCleanString(req.params.astrologerId);
      const nextStatus = asCleanString(req.body?.accountStatus)?.toUpperCase();
      if (!astrologerId || !nextStatus || !['ACTIVE', 'SUSPENDED', 'DISABLED'].includes(nextStatus)) {
        res.status(400).json({ error: 'Valid accountStatus (ACTIVE, SUSPENDED, DISABLED) is required.' });
        return;
      }

      const account = await AstrologerAccountModel.findOne({ astrologer_id: astrologerId }).lean();
      if (!account) {
        res.status(404).json({ error: 'Astrologer account not found.' });
        return;
      }

      const now = new Date().toISOString();
      const profileSet: Record<string, unknown> = {
        status: nextStatus === 'ACTIVE' ? 'approved' : 'suspended',
        visibility: nextStatus === 'ACTIVE' ? 'visible' : 'hidden',
        updated_at: now,
      };
      if (nextStatus !== 'ACTIVE') {
        profileSet.is_online = false;
        profileSet.availability_status = 'offline';
      }
      await Promise.all([
        AstrologerAccountModel.updateOne(
          { id: account.id },
          { $set: { account_status: nextStatus, updated_at: now } }
        ),
        AstrologerModel.updateOne(
          { id: astrologerId },
          { $set: profileSet }
        ),
      ]);

      if (nextStatus !== 'ACTIVE') {
        await revokeAllAstrologerSessionsForAccount(account.id);
      }

      await recordAstrologerActivity({
        eventType: nextStatus === 'ACTIVE' ? 'ACCOUNT_REACTIVATED' : 'ACCOUNT_SUSPENDED',
        applicationId: account.application_id,
        astrologerId,
        accountId: account.id,
        loginId: account.login_id,
        actorRole: 'admin',
        actorId: req.admin!.id,
        actorEmail: req.admin!.email,
        summary: `Changed astrologer account ${account.login_id} status to ${nextStatus}.`,
      });

      await logAdminAction(
        req.admin!.id,
        req.admin!.email,
        'UPDATE_ASTROLOGER_ACCOUNT_STATUS',
        'astrologer_account',
        account.id,
        { loginId: account.login_id, astrologerId, accountStatus: nextStatus }
      );

      res.json({ success: true, accountStatus: nextStatus });
    } catch {
      res.status(500).json({ error: 'Unable to update astrologer account status.' });
    }
  }
);

// GET /api/admin/astrology/applications/:id/audit
adminAstrologyRouter.get(
  '/applications/:id/audit',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const applicationId = asCleanString(req.params.id);
      if (!applicationId) {
        res.status(400).json({ error: 'Application ID is required.' });
        return;
      }
      const logs = await AstrologerActivityLogModel.find({ application_id: applicationId })
        .sort({ created_at: -1 })
        .limit(100)
        .select('-_id')
        .lean();
      res.json({
        auditLogs: logs.map((l) => ({
          id: l.id,
          eventType: l.event_type,
          actorRole: l.actor_role,
          actorEmail: l.actor_email ?? null,
          summary: l.summary,
          metadata: l.metadata ?? null,
          createdAt: l.created_at,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Unable to load application audit history.' });
    }
  }
);

