/**
 * ASTRO MILAAN — Authenticated Astrologer Portal Routes (`/api/astrologer/portal`)
 *
 * Protected by BOTH `requireAstrologerAuth` AND `requireAstrologerPasswordChanged`.
 * Strictly scoped to `req.astrologerAccount.astrologer_id` — an astrologer can NEVER
 * read or modify another astrologer's records, approve themselves, or alter Admin-managed rates/status.
 */
import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import {
  AstrologerActivityLogModel,
  AstrologerModel,
  ConsultationModel,
  LiveSessionModel,
} from '../db/models';
import {
  requireAstrologerAuth,
  requireAstrologerPasswordChanged,
  serializeSafeAstrologerAccount,
  type AuthenticatedAstrologerRequest,
} from '../auth/astrologerAuth';
import { recordAstrologerActivity } from '../services/astrologerService';

export const astrologerPortalRouter = Router();

astrologerPortalRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
astrologerPortalRouter.use(requireAstrologerAuth);
astrologerPortalRouter.use(requireAstrologerPasswordChanged);

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

// GET /api/astrologer/portal/dashboard
astrologerPortalRouter.get('/dashboard', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const astrologerId = req.astrologerAccount!.astrologer_id;
    const [consultations, liveSessions, recentLogs] = await Promise.all([
      ConsultationModel.find({ astrologer_id: astrologerId })
        .sort({ created_at: -1 })
        .select('-_id')
        .lean(),
      LiveSessionModel.find({ astrologer_id: astrologerId })
        .sort({ scheduled_time: -1 })
        .select('-_id')
        .lean(),
      AstrologerActivityLogModel.find({ astrologer_id: astrologerId })
        .sort({ created_at: -1 })
        .limit(15)
        .select('-_id')
        .lean(),
    ]);

    const pendingRequests = consultations.filter((c) => c.status === 'requested').length;
    const scheduledCount = consultations.filter((c) => c.status === 'scheduled').length;
    const inProgressCount = consultations.filter((c) => c.status === 'in_progress').length;
    const completed = consultations.filter((c) => c.status === 'completed');
    const grossRevenue = completed.reduce((acc, c) => acc + (Number(c.fee) || 0), 0);
    const practitionerShare = Math.round(grossRevenue * 0.85 * 100) / 100;

    res.json({
      astrologer: serializeSafeAstrologerAccount(req.astrologerAccount!, req.astrologerProfile),
      metrics: {
        pendingRequests,
        scheduledConsultations: scheduledCount,
        activeConsultations: inProgressCount,
        completedConsultations: completed.length,
        totalConsultations: consultations.length,
        liveSessionsCount: liveSessions.length,
        grossConsultationValue: Math.round(grossRevenue * 100) / 100,
        estimatedPractitionerShare: practitionerShare,
        platformCommissionPercent: 15,
        rating: Number(req.astrologerProfile?.rating || 0),
        reviewsCount: Number(req.astrologerProfile?.reviews_count || 0),
        payoutGatewayConnected: false,
      },
      recentConsultations: consultations.slice(0, 5).map((c) => ({
        id: c.id,
        customerName: c.customer_name,
        type: c.type,
        scheduledDate: c.scheduled_date,
        scheduledTimeSlot: c.scheduled_time_slot,
        durationMinutes: c.duration_minutes,
        status: c.status,
        fee: c.fee,
        createdAt: c.created_at,
      })),
      recentActivity: recentLogs.map((l) => ({
        id: l.id,
        eventType: l.event_type,
        summary: l.summary,
        createdAt: l.created_at,
      })),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load portal dashboard.' });
  }
});

// GET /api/astrologer/portal/consultations
astrologerPortalRouter.get('/consultations', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const astrologerId = req.astrologerAccount!.astrologer_id;
    const status = cleanText(req.query.status, 30);
    const filter: Record<string, unknown> = { astrologer_id: astrologerId };
    if (status && status !== 'all') {
      filter.status = status;
    }

    const raw = await ConsultationModel.find(filter)
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();

    res.json({
      consultations: raw.map((c) => ({
        id: c.id,
        customerId: c.customer_id,
        customerName: c.customer_name,
        astrologerId: c.astrologer_id,
        type: c.type,
        scheduledDate: c.scheduled_date,
        scheduledTimeSlot: c.scheduled_time_slot,
        durationMinutes: c.duration_minutes,
        status: c.status,
        paymentStatus: c.payment_status || 'Pending',
        fee: c.fee,
        birthDetails: c.birth_details ?? null,
        notes: c.notes ?? null,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      })),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load consultations.' });
  }
});

// PATCH /api/astrologer/portal/consultations/:id/status
astrologerPortalRouter.patch(
  '/consultations/:id/status',
  async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
    try {
      const astrologerId = req.astrologerAccount!.astrologer_id;
      const consultationId = cleanText(req.params.id, 80);
      const nextStatus = cleanText(req.body?.status, 30);
      if (!['scheduled', 'declined', 'in_progress', 'completed'].includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid consultation status update.' });
        return;
      }

      const updated = await ConsultationModel.findOneAndUpdate(
        { id: consultationId, astrologer_id: astrologerId },
        {
          $set: {
            status: nextStatus,
            updated_at: new Date().toISOString(),
          },
        },
        { returnDocument: 'after', lean: true }
      );

      if (!updated) {
        res.status(404).json({ error: 'Consultation not found for your account.' });
        return;
      }

      await recordAstrologerActivity({
        eventType: 'CONSULTATION_STATUS_UPDATED',
        astrologerId,
        accountId: req.astrologerAccount!.id,
        loginId: req.astrologerAccount!.login_id,
        actorRole: 'astrologer',
        actorId: req.astrologerAccount!.id,
        summary: `Consultation ${consultationId} updated to ${nextStatus}.`,
      });

      res.json({ success: true, status: updated.status });
    } catch {
      res.status(500).json({ error: 'Unable to update consultation status.' });
    }
  }
);

// GET /api/astrologer/portal/live-sessions
astrologerPortalRouter.get('/live-sessions', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const astrologerId = req.astrologerAccount!.astrologer_id;
    const sessions = await LiveSessionModel.find({ astrologer_id: astrologerId })
      .sort({ scheduled_time: -1 })
      .select('-_id')
      .lean();
    res.json({ sessions, streamingConnected: false });
  } catch {
    res.status(500).json({ error: 'Unable to load live sessions.' });
  }
});

// POST /api/astrologer/portal/live-sessions
astrologerPortalRouter.post('/live-sessions', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const profile = req.astrologerProfile!;
    const title = cleanText(req.body?.title, 120);
    const topic = cleanText(req.body?.topic, 120);
    const scheduledTime = cleanText(req.body?.scheduledTime, 80);

    if (title.length < 3 || topic.length < 3 || !scheduledTime) {
      res.status(400).json({ error: 'Title, topic, and scheduled time are required.' });
      return;
    }

    const created = await LiveSessionModel.create({
      id: `live_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      astrologer_id: profile.id,
      astrologer_name: profile.name,
      astrologer_photo: profile.photo_url,
      title,
      topic,
      scheduled_time: scheduledTime,
      status: 'upcoming',
      viewer_count: 0,
      is_featured: false,
    });

    res.status(201).json({ success: true, session: created.toObject() });
  } catch {
    res.status(500).json({ error: 'Unable to schedule live session.' });
  }
});

// PATCH /api/astrologer/portal/availability
astrologerPortalRouter.patch('/availability', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const astrologerId = req.astrologerAccount!.astrologer_id;
    const updateSet: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (req.body?.isOnline !== undefined) {
      const online = Boolean(req.body.isOnline);
      updateSet.is_online = online;
      updateSet.availability_status = online ? 'online' : 'offline';
    }
    if (Array.isArray(req.body?.availableSlots)) {
      const slots = req.body.availableSlots
        .map((s: unknown) => cleanText(s, 60))
        .filter(Boolean)
        .slice(0, 30);
      updateSet.available_slots = slots;
    }

    const updated = await AstrologerModel.findOneAndUpdate(
      { id: astrologerId },
      { $set: updateSet },
      { returnDocument: 'after', lean: true }
    );

    res.json({
      success: true,
      astrologer: serializeSafeAstrologerAccount(req.astrologerAccount!, updated),
    });
  } catch {
    res.status(500).json({ error: 'Unable to update availability.' });
  }
});

// PATCH /api/astrologer/portal/profile (bio, languages, specialties ONLY — no self-approval/rate override!)
astrologerPortalRouter.patch('/profile', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const astrologerId = req.astrologerAccount!.astrologer_id;
    const updateSet: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (req.body?.bio !== undefined) {
      const bio = cleanText(req.body.bio, 2000);
      if (bio.length < 20) {
        res.status(400).json({ error: 'Biography must be at least 20 characters.' });
        return;
      }
      updateSet.bio = bio;
    }
    if (Array.isArray(req.body?.specialties)) {
      const specialties = req.body.specialties.map((s: unknown) => cleanText(s, 60)).filter(Boolean).slice(0, 15);
      if (specialties.length > 0) updateSet.specialties = specialties;
    }
    if (Array.isArray(req.body?.languages)) {
      const languages = req.body.languages.map((s: unknown) => cleanText(s, 40)).filter(Boolean).slice(0, 15);
      if (languages.length > 0) updateSet.languages = languages;
    }

    const updated = await AstrologerModel.findOneAndUpdate(
      { id: astrologerId },
      { $set: updateSet },
      { returnDocument: 'after', lean: true }
    );

    await recordAstrologerActivity({
      eventType: 'PROFILE_UPDATED',
      astrologerId,
      accountId: req.astrologerAccount!.id,
      loginId: req.astrologerAccount!.login_id,
      actorRole: 'astrologer',
      actorId: req.astrologerAccount!.id,
      summary: `Updated public profile details for ${req.astrologerAccount!.login_id}.`,
    });

    res.json({
      success: true,
      message: 'Profile updated.',
      astrologer: serializeSafeAstrologerAccount(req.astrologerAccount!, updated),
    });
  } catch {
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

// GET /api/astrologer/portal/earnings
astrologerPortalRouter.get('/earnings', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const astrologerId = req.astrologerAccount!.astrologer_id;
    const completed = await ConsultationModel.find({
      astrologer_id: astrologerId,
      status: 'completed',
    })
      .sort({ updated_at: -1 })
      .select('-_id')
      .lean();

    const records = completed.map((c) => {
      const gross = Math.max(0, Number(c.fee) || 0);
      const commission = Math.round(gross * 0.15 * 100) / 100;
      const net = Math.round((gross - commission) * 100) / 100;
      return {
        id: c.id,
        customerName: c.customer_name,
        type: c.type,
        date: c.scheduled_date,
        durationMinutes: c.duration_minutes,
        grossAmount: gross,
        platformFee: commission,
        netEarning: net,
        payoutStatus: 'pending_gateway',
      };
    });

    const totalGross = records.reduce((s, r) => s + r.grossAmount, 0);
    const totalCommission = records.reduce((s, r) => s + r.platformFee, 0);
    const totalNet = records.reduce((s, r) => s + r.netEarning, 0);

    res.json({
      summary: {
        totalGross: Math.round(totalGross * 100) / 100,
        totalPlatformFee: Math.round(totalCommission * 100) / 100,
        totalNetEarnings: Math.round(totalNet * 100) / 100,
        completedCount: records.length,
        platformSplitPercent: 15,
        practitionerSplitPercent: 85,
        payoutGatewayConnected: false,
      },
      records,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load earnings report.' });
  }
});

// GET /api/astrologer/portal/notifications
astrologerPortalRouter.get('/notifications', async (req: AuthenticatedAstrologerRequest, res: Response): Promise<void> => {
  try {
    const astrologerId = req.astrologerAccount!.astrologer_id;
    const logs = await AstrologerActivityLogModel.find({ astrologer_id: astrologerId })
      .sort({ created_at: -1 })
      .limit(50)
      .select('-_id')
      .lean();
    res.json({
      notifications: logs.map((l) => ({
        id: l.id,
        eventType: l.event_type,
        summary: l.summary,
        actorRole: l.actor_role,
        createdAt: l.created_at,
      })),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load notifications.' });
  }
});
