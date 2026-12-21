import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminAstrologyRouter = Router();

// GET /api/admin/astrology/astrologers
adminAstrologyRouter.get('/astrologers', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { search, status, visibility } = req.query;

    let query = 'SELECT * FROM astrologers WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (name LIKE ? OR title LIKE ? OR email LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    if (visibility && visibility !== 'all') {
      query += ' AND visibility = ?';
      params.push(visibility);
    }

    query += ' ORDER BY created_at DESC';

    const raw = db.prepare(query).all(...params) as any[];
    const astrologers = raw.map(a => ({
      ...a,
      specialties: a.specialties ? JSON.parse(a.specialties) : [],
      languages: a.languages ? JSON.parse(a.languages) : [],
      isOnline: Boolean(a.is_online),
      isFeatured: Boolean(a.is_featured),
      chatRatePerMinute: a.chat_rate_per_min,
      videoRatePerMinute: a.video_rate_per_min,
      experienceYears: a.experience_years,
      reviewsCount: a.reviews_count,
      photoUrl: a.photo_url,
      verificationBadge: a.verification_badge
    }));

    res.json({ astrologers });
  } catch (error) {
    console.error('Failed to get astrologers:', error);
    res.status(500).json({ error: 'Failed to retrieve astrologers' });
  }
});

// PATCH /api/admin/astrology/astrologers/:id
adminAstrologyRouter.patch('/astrologers/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const {
      status,
      visibility,
      isFeatured,
      isOnline,
      chatRatePerMinute,
      videoRatePerMinute,
      specialties,
      languages,
      verificationBadge
    } = req.body;

    const existing = db.prepare('SELECT * FROM astrologers WHERE id = ?').get(id) as any;
    if (!existing) {
      res.status(404).json({ error: 'Astrologer not found' });
      return;
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (status !== undefined) {
      updates.push('status = ?');
      params.push(status);
      if (status === 'approved' && !existing.approved_at) {
        updates.push('approved_at = ?');
        params.push(new Date().toISOString());
      }
    }
    if (visibility !== undefined) {
      updates.push('visibility = ?');
      params.push(visibility);
    }
    if (isFeatured !== undefined) {
      updates.push('is_featured = ?');
      params.push(isFeatured ? 1 : 0);
    }
    if (isOnline !== undefined) {
      updates.push('is_online = ?');
      params.push(isOnline ? 1 : 0);
    }
    if (chatRatePerMinute !== undefined) {
      updates.push('chat_rate_per_min = ?');
      params.push(chatRatePerMinute);
    }
    if (videoRatePerMinute !== undefined) {
      updates.push('video_rate_per_min = ?');
      params.push(videoRatePerMinute);
    }
    if (specialties !== undefined) {
      updates.push('specialties = ?');
      params.push(JSON.stringify(specialties));
    }
    if (languages !== undefined) {
      updates.push('languages = ?');
      params.push(JSON.stringify(languages));
    }
    if (verificationBadge !== undefined) {
      updates.push('verification_badge = ?');
      params.push(verificationBadge);
    }

    updates.push('updated_at = ?');
    params.push(new Date().toISOString());
    params.push(id);

    db.prepare(`UPDATE astrologers SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_ASTROLOGER', 'astrologer', id, req.body);

    res.json({ success: true, message: 'Astrologer updated successfully' });
  } catch (error) {
    console.error('Failed to update astrologer:', error);
    res.status(500).json({ error: 'Failed to update astrologer' });
  }
});

// GET /api/admin/astrology/consultations
adminAstrologyRouter.get('/consultations', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { status, astrologerId } = req.query;

    let query = 'SELECT * FROM consultations WHERE 1=1';
    const params: any[] = [];

    if (status && status !== 'all') {
      query += ' AND status = ?';
      params.push(status);
    }

    if (astrologerId) {
      query += ' AND astrologer_id = ?';
      params.push(astrologerId);
    }

    query += ' ORDER BY scheduled_date DESC, created_at DESC';

    const raw = db.prepare(query).all(...params) as any[];
    const consultations = raw.map(c => ({
      ...c,
      birthDetails: c.birth_details ? JSON.parse(c.birth_details) : null,
      scheduledDate: c.scheduled_date,
      scheduledTimeSlot: c.scheduled_time_slot,
      durationMinutes: c.duration_minutes,
      customerId: c.customer_id,
      customerName: c.customer_name,
      astrologerId: c.astrologer_id,
      astrologerName: c.astrologer_name,
      astrologerPhoto: c.astrologer_photo,
      astrologerTitle: c.astrologer_title
    }));

    res.json({ consultations });
  } catch (error) {
    console.error('Failed to get consultations:', error);
    res.status(500).json({ error: 'Failed to retrieve consultations' });
  }
});

// PATCH /api/admin/astrology/consultations/:id
adminAstrologyRouter.patch('/consultations/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    db.prepare('UPDATE consultations SET status = ?, notes = ?, updated_at = ? WHERE id = ?')
      .run(status, notes || null, new Date().toISOString(), id);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_CONSULTATION', 'consultation', id, { status, notes });

    res.json({ success: true, message: 'Consultation updated successfully' });
  } catch (error) {
    console.error('Failed to update consultation:', error);
    res.status(500).json({ error: 'Failed to update consultation' });
  }
});

// GET /api/admin/astrology/live-sessions
adminAstrologyRouter.get('/live-sessions', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const sessions = db.prepare('SELECT * FROM live_sessions ORDER BY scheduled_time DESC').all();
    res.json({ sessions });
  } catch (error) {
    console.error('Failed to get live sessions:', error);
    res.status(500).json({ error: 'Failed to retrieve live sessions' });
  }
});

// PATCH /api/admin/astrology/live-sessions/:id
adminAstrologyRouter.patch('/live-sessions/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, isFeatured } = req.body;

    const updates: string[] = [];
    const params: any[] = [];

    if (status !== undefined) {
      updates.push('status = ?');
      params.push(status);
    }
    if (isFeatured !== undefined) {
      updates.push('is_featured = ?');
      params.push(isFeatured ? 1 : 0);
    }
    params.push(id);

    db.prepare(`UPDATE live_sessions SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_LIVE_SESSION', 'live_session', id, req.body);

    res.json({ success: true, message: 'Live session updated' });
  } catch (error) {
    console.error('Failed to update live session:', error);
    res.status(500).json({ error: 'Failed to update live session' });
  }
});

// GET /api/admin/astrology/content
adminAstrologyRouter.get('/content', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const content = db.prepare("SELECT * FROM homepage_content WHERE id = 'astrology_home'").get() as any;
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

// PUT /api/admin/astrology/content
adminAstrologyRouter.put('/content', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { hero_headline, hero_tagline, about_text, footer_text, featured_ids, reels_config } = req.body;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE homepage_content
      SET hero_headline = ?, hero_tagline = ?, about_text = ?, footer_text = ?, featured_ids = ?, reels_config = ?, updated_at = ?
      WHERE id = 'astrology_home'
    `).run(
      hero_headline,
      hero_tagline,
      about_text || null,
      footer_text || null,
      JSON.stringify(featured_ids || []),
      JSON.stringify(reels_config || []),
      now
    );

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_HOMEPAGE_CONTENT', 'content', 'astrology_home');

    res.json({ success: true, message: 'Astrology homepage content updated' });
  } catch (error) {
    console.error('Failed to update content:', error);
    res.status(500).json({ error: 'Failed to update content' });
  }
});

// GET /api/admin/astrology/reported-chats
adminAstrologyRouter.get('/reported-chats', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const chats = db.prepare("SELECT * FROM flagged_chats WHERE chat_type = 'astrology' ORDER BY created_at DESC").all();
    res.json({ chats });
  } catch (error) {
    console.error('Failed to get reported chats:', error);
    res.status(500).json({ error: 'Failed to retrieve reported chats' });
  }
});

// PATCH /api/admin/astrology/reported-chats/:id
adminAstrologyRouter.patch('/reported-chats/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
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
