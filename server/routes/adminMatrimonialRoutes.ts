import { Router, Response } from 'express';
import { asCleanString, escapeRegex } from '../db/database';
import {
  MatrimonialProfileModel,
  IdentityVerificationModel,
  ConnectionRequestModel,
  HomepageContentModel,
  FlaggedChatModel,
} from '../db/models';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminMatrimonialRouter = Router();

// GET /api/admin/matrimonial/profiles
adminMatrimonialRouter.get('/profiles', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const search = asCleanString(req.query.search);
    const visibility = asCleanString(req.query.visibility);
    const verified = asCleanString(req.query.verified);
    const reported = asCleanString(req.query.reported);

    const filter: Record<string, unknown> = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { name: regex },
        { profession: regex },
        { city: regex },
        { religion: regex },
      ];
    }

    if (visibility && visibility !== 'all') {
      filter.visibility = visibility;
    }

    if (verified === 'true') {
      filter.verified = true;
    } else if (verified === 'false') {
      filter.verified = false;
    }

    if (reported === 'true') {
      filter.is_reported = true;
    }

    const rawProfiles = await MatrimonialProfileModel.find(filter).sort({ created_at: -1 }).select('-_id').lean();
    const profiles = rawProfiles.map(p => ({
      ...p,
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
      verified: Boolean(p.verified),
      isShortlisted: Boolean(p.is_shortlisted),
      isReported: Boolean(p.is_reported),
      featured: Boolean(p.featured),
      motherTongue: p.mother_tongue,
      photoUrl: p.photo_url,
      connectionStatus: p.connection_status,
    }));

    res.json({ profiles });
  } catch (error) {
    console.error('Failed to get matrimonial profiles:', error);
    res.status(500).json({ error: 'Failed to retrieve profiles' });
  }
});

// PATCH /api/admin/matrimonial/profiles/:id
adminMatrimonialRouter.patch('/profiles/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid profile ID is required' });
      return;
    }

    const { visibility, verified, featured, isReported, reportReason } = req.body || {};

    const existing = await MatrimonialProfileModel.findOne({ id }).select('id').lean();
    if (!existing) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const updateSet: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (visibility !== undefined) {
      const cleanVisibility = asCleanString(visibility);
      if (!cleanVisibility || !['visible', 'hidden'].includes(cleanVisibility)) {
        res.status(400).json({ error: 'Visibility must be visible or hidden' });
        return;
      }
      updateSet.visibility = cleanVisibility;
    }
    if (verified !== undefined) {
      updateSet.verified = Boolean(verified);
    }
    if (featured !== undefined) {
      updateSet.featured = Boolean(featured);
    }
    if (isReported !== undefined) {
      updateSet.is_reported = Boolean(isReported);
      updateSet.report_reason = asCleanString(reportReason) ?? null;
    }

    await MatrimonialProfileModel.updateOne({ id }, { $set: updateSet });

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_MATRIMONIAL_PROFILE', 'matrimonial_profile', id, req.body);

    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Failed to update matrimonial profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// GET /api/admin/matrimonial/verifications
adminMatrimonialRouter.get('/verifications', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const verifications = await IdentityVerificationModel.find({}).sort({ submitted_at: -1 }).select('-_id').lean();
    res.json({ verifications });
  } catch (error) {
    console.error('Failed to get verifications:', error);
    res.status(500).json({ error: 'Failed to retrieve verifications' });
  }
});

// PATCH /api/admin/matrimonial/verifications/:id
adminMatrimonialRouter.patch('/verifications/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    const status = asCleanString(req.body?.status);
    const rejectionReason = asCleanString(req.body?.rejectionReason) ?? null;
    const notes = asCleanString(req.body?.notes) ?? null;

    if (!id) {
      res.status(400).json({ error: 'Valid verification ID is required' });
      return;
    }

    if (!status || !['verified', 'rejected', 'pending_review'].includes(status)) {
      res.status(400).json({ error: 'Status must be verified, rejected, or pending_review' });
      return;
    }

    const now = new Date().toISOString();
    const verif = await IdentityVerificationModel.findOne({ id }).select('-_id').lean();
    if (!verif) {
      res.status(404).json({ error: 'Verification request not found' });
      return;
    }

    await IdentityVerificationModel.updateOne(
      { id },
      {
        $set: {
          status,
          reviewed_at: now,
          reviewed_by: req.admin!.email,
          rejection_reason: rejectionReason,
          notes,
        },
      }
    );

    // If verified, also update matching matrimonial profile's verified flag
    if (status === 'verified') {
      const orClauses: Record<string, unknown>[] = [{ id: verif.user_id }];
      if (verif.user_name) {
        orClauses.push({ name: new RegExp(escapeRegex(verif.user_name), 'i') });
      }
      await MatrimonialProfileModel.updateMany(
        { $or: orClauses },
        { $set: { verified: true, updated_at: now } }
      );
    }

    await logAdminAction(req.admin!.id, req.admin!.email, 'REVIEW_VERIFICATION', 'verification', id, {
      status,
      rejectionReason,
    });

    res.json({ success: true, message: `Verification status updated to ${status}` });
  } catch (error) {
    console.error('Failed to update verification:', error);
    res.status(500).json({ error: 'Failed to update verification' });
  }
});

// GET /api/admin/matrimonial/connections
adminMatrimonialRouter.get('/connections', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const connections = await ConnectionRequestModel.find({}).sort({ created_at: -1 }).select('-_id').lean();
    res.json({ connections });
  } catch (error) {
    console.error('Failed to get connection requests:', error);
    res.status(500).json({ error: 'Failed to retrieve connection requests' });
  }
});

// GET /api/admin/matrimonial/content
adminMatrimonialRouter.get('/content', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const content = await HomepageContentModel.findOne({ id: 'matrimonial_home' }).select('-_id').lean();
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

// PUT /api/admin/matrimonial/content
adminMatrimonialRouter.put('/content', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const { hero_headline, hero_tagline, about_text, footer_text, featured_ids, reels_config } = req.body || {};
    const now = new Date().toISOString();

    await HomepageContentModel.updateOne(
      { id: 'matrimonial_home' },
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

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_HOMEPAGE_CONTENT', 'content', 'matrimonial_home');

    res.json({ success: true, message: 'Matrimonial homepage content updated' });
  } catch (error) {
    console.error('Failed to update content:', error);
    res.status(500).json({ error: 'Failed to update homepage content' });
  }
});

// GET /api/admin/matrimonial/reported-chats
adminMatrimonialRouter.get('/reported-chats', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const chats = await FlaggedChatModel.find({ chat_type: 'matrimonial' }).sort({ created_at: -1 }).select('-_id').lean();
    res.json({ chats });
  } catch (error) {
    console.error('Failed to get reported chats:', error);
    res.status(500).json({ error: 'Failed to retrieve reported chats' });
  }
});

// PATCH /api/admin/matrimonial/reported-chats/:id
adminMatrimonialRouter.patch('/reported-chats/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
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
