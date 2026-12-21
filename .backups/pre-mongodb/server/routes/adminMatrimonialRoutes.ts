import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminMatrimonialRouter = Router();

// GET /api/admin/matrimonial/profiles
adminMatrimonialRouter.get('/profiles', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { search, visibility, verified, reported } = req.query;

    let query = 'SELECT * FROM matrimonial_profiles WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (name LIKE ? OR profession LIKE ? OR city LIKE ? OR religion LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (visibility && visibility !== 'all') {
      query += ' AND visibility = ?';
      params.push(visibility);
    }

    if (verified === 'true') {
      query += ' AND verified = 1';
    } else if (verified === 'false') {
      query += ' AND verified = 0';
    }

    if (reported === 'true') {
      query += ' AND is_reported = 1';
    }

    query += ' ORDER BY created_at DESC';

    const rawProfiles = db.prepare(query).all(...params) as any[];
    const profiles = rawProfiles.map(p => ({
      ...p,
      gallery: p.gallery ? JSON.parse(p.gallery) : [],
      verified: Boolean(p.verified),
      isShortlisted: Boolean(p.is_shortlisted),
      isReported: Boolean(p.is_reported),
      featured: Boolean(p.featured),
      motherTongue: p.mother_tongue,
      photoUrl: p.photo_url,
      connectionStatus: p.connection_status
    }));

    res.json({ profiles });
  } catch (error) {
    console.error('Failed to get matrimonial profiles:', error);
    res.status(500).json({ error: 'Failed to retrieve profiles' });
  }
});

// PATCH /api/admin/matrimonial/profiles/:id
adminMatrimonialRouter.patch('/profiles/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { visibility, verified, featured, isReported, reportReason } = req.body;

    const existing = db.prepare('SELECT * FROM matrimonial_profiles WHERE id = ?').get(id) as any;
    if (!existing) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (visibility !== undefined) {
      updates.push('visibility = ?');
      params.push(visibility);
    }
    if (verified !== undefined) {
      updates.push('verified = ?');
      params.push(verified ? 1 : 0);
    }
    if (featured !== undefined) {
      updates.push('featured = ?');
      params.push(featured ? 1 : 0);
    }
    if (isReported !== undefined) {
      updates.push('is_reported = ?');
      params.push(isReported ? 1 : 0);
      updates.push('report_reason = ?');
      params.push(reportReason || null);
    }

    updates.push('updated_at = ?');
    params.push(new Date().toISOString());
    params.push(id);

    db.prepare(`UPDATE matrimonial_profiles SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_MATRIMONIAL_PROFILE', 'matrimonial_profile', id, req.body);

    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Failed to update matrimonial profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// GET /api/admin/matrimonial/verifications
adminMatrimonialRouter.get('/verifications', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const verifications = db.prepare('SELECT * FROM identity_verifications ORDER BY submitted_at DESC').all();
    res.json({ verifications });
  } catch (error) {
    console.error('Failed to get verifications:', error);
    res.status(500).json({ error: 'Failed to retrieve verifications' });
  }
});

// PATCH /api/admin/matrimonial/verifications/:id
adminMatrimonialRouter.patch('/verifications/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, rejectionReason, notes } = req.body;

    if (!['verified', 'rejected', 'pending_review'].includes(status)) {
      res.status(400).json({ error: 'Status must be verified, rejected, or pending_review' });
      return;
    }

    const now = new Date().toISOString();
    const verif = db.prepare('SELECT * FROM identity_verifications WHERE id = ?').get(id) as any;
    if (!verif) {
      res.status(404).json({ error: 'Verification request not found' });
      return;
    }

    db.prepare(`
      UPDATE identity_verifications
      SET status = ?, reviewed_at = ?, reviewed_by = ?, rejection_reason = ?, notes = ?
      WHERE id = ?
    `).run(status, now, req.admin!.email, rejectionReason || null, notes || null, id);

    // If verified, also update the profile's verified flag
    if (status === 'verified') {
      db.prepare('UPDATE matrimonial_profiles SET verified = 1, updated_at = ? WHERE id = ? OR name LIKE ?')
        .run(now, verif.user_id, `%${verif.user_name}%`);
    }

    logAdminAction(req.admin!.id, req.admin!.email, 'REVIEW_VERIFICATION', 'verification', id, {
      status,
      rejectionReason
    });

    res.json({ success: true, message: `Verification status updated to ${status}` });
  } catch (error) {
    console.error('Failed to update verification:', error);
    res.status(500).json({ error: 'Failed to update verification' });
  }
});

// GET /api/admin/matrimonial/connections
adminMatrimonialRouter.get('/connections', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const connections = db.prepare('SELECT * FROM connection_requests ORDER BY created_at DESC').all();
    res.json({ connections });
  } catch (error) {
    console.error('Failed to get connection requests:', error);
    res.status(500).json({ error: 'Failed to retrieve connection requests' });
  }
});

// GET /api/admin/matrimonial/content
adminMatrimonialRouter.get('/content', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const content = db.prepare("SELECT * FROM homepage_content WHERE id = 'matrimonial_home'").get() as any;
    if (!content) {
      res.status(404).json({ error: 'Content not found' });
      return;
    }
    res.json({
      content: {
        ...content,
        featured_ids: content.featured_ids ? JSON.parse(content.featured_ids) : [],
        reels_config: content.reels_config ? JSON.parse(content.reels_config) : []
      }
    });
  } catch (error) {
    console.error('Failed to get content:', error);
    res.status(500).json({ error: 'Failed to retrieve content' });
  }
});

// PUT /api/admin/matrimonial/content
adminMatrimonialRouter.put('/content', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { hero_headline, hero_tagline, about_text, footer_text, featured_ids, reels_config } = req.body;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE homepage_content
      SET hero_headline = ?, hero_tagline = ?, about_text = ?, footer_text = ?, featured_ids = ?, reels_config = ?, updated_at = ?
      WHERE id = 'matrimonial_home'
    `).run(
      hero_headline,
      hero_tagline,
      about_text || null,
      footer_text || null,
      JSON.stringify(featured_ids || []),
      JSON.stringify(reels_config || []),
      now
    );

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_HOMEPAGE_CONTENT', 'content', 'matrimonial_home');

    res.json({ success: true, message: 'Matrimonial homepage content updated' });
  } catch (error) {
    console.error('Failed to update content:', error);
    res.status(500).json({ error: 'Failed to update homepage content' });
  }
});

// GET /api/admin/matrimonial/reported-chats
adminMatrimonialRouter.get('/reported-chats', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const chats = db.prepare("SELECT * FROM flagged_chats WHERE chat_type = 'matrimonial' ORDER BY created_at DESC").all();
    res.json({ chats });
  } catch (error) {
    console.error('Failed to get reported chats:', error);
    res.status(500).json({ error: 'Failed to retrieve reported chats' });
  }
});

// PATCH /api/admin/matrimonial/reported-chats/:id
adminMatrimonialRouter.patch('/reported-chats/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    db.prepare('UPDATE flagged_chats SET status = ?, admin_notes = ? WHERE id = ?')
      .run(status, adminNotes || null, id);

    logAdminAction(req.admin!.id, req.admin!.email, 'MODERATE_FLAGGED_CHAT', 'flagged_chat', id, { status });

    res.json({ success: true, message: 'Reported chat status updated' });
  } catch (error) {
    console.error('Failed to update flagged chat:', error);
    res.status(500).json({ error: 'Failed to update flagged chat' });
  }
});
