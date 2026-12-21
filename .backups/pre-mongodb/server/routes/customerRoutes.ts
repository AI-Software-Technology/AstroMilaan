import { Router, Request, Response } from 'express';
import { db } from '../db/database';
import { INITIAL_ASTROLOGERS, INITIAL_PRODUCTS } from '../../src/data/mockData';
import {
  ZODIAC_SIGNS,
  isValidZodiacSign,
  DEFAULT_PUBLISH_TIME_IST,
  getEffectiveIstToday,
  generateHoroscopeRecord
} from '../../src/data/horoscopeData';
import {
  HoroscopePeriod,
  HoroscopeDayVariant,
  ZodiacSignSlug
} from '../../src/types';

export const customerRouter = Router();

// ================= MATRIMONIAL ================= //

// GET /api/matrimonial/profiles
customerRouter.get('/matrimonial/profiles', (req: Request, res: Response): void => {
  try {
    const raw = db.prepare("SELECT * FROM matrimonial_profiles WHERE visibility = 'visible' ORDER BY verified DESC, created_at DESC").all() as any[];
    const profiles = raw.map(p => ({
      ...p,
      gallery: p.gallery ? JSON.parse(p.gallery) : [],
      verified: Boolean(p.verified),
      isShortlisted: Boolean(p.is_shortlisted),
      featured: Boolean(p.featured),
      motherTongue: p.mother_tongue,
      photoUrl: p.photo_url,
      connectionStatus: p.connection_status
    }));
    res.json({ profiles });
  } catch (error) {
    console.error('Failed to get profiles:', error);
    res.status(500).json({ error: 'Failed to retrieve matrimonial profiles' });
  }
});

// POST /api/matrimonial/profiles/:id/shortlist
customerRouter.post('/matrimonial/profiles/:id/shortlist', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const profile = db.prepare('SELECT is_shortlisted FROM matrimonial_profiles WHERE id = ?').get(id) as any;
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const nextState = profile.is_shortlisted ? 0 : 1;
    db.prepare('UPDATE matrimonial_profiles SET is_shortlisted = ?, updated_at = ? WHERE id = ?')
      .run(nextState, new Date().toISOString(), id);

    res.json({ success: true, isShortlisted: Boolean(nextState) });
  } catch (error) {
    console.error('Failed to toggle shortlist:', error);
    res.status(500).json({ error: 'Failed to toggle shortlist' });
  }
});

// POST /api/matrimonial/profiles/:id/connection
customerRouter.post('/matrimonial/profiles/:id/connection', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, note } = req.body; // 'request_sent', 'accepted', 'declined', 'withdrawn', 'none'

    const profile = db.prepare('SELECT * FROM matrimonial_profiles WHERE id = ?').get(id) as any;
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE matrimonial_profiles SET connection_status = ?, updated_at = ? WHERE id = ?')
      .run(status, now, id);

    // Sync connection_requests table
    const reqId = `conn_${id}_${Date.now()}`;
    const existingReq = db.prepare('SELECT id FROM connection_requests WHERE receiver_id = ?').get(id) as any;

    if (existingReq) {
      db.prepare('UPDATE connection_requests SET status = ?, note = ?, updated_at = ? WHERE id = ?')
        .run(status === 'request_sent' ? 'pending' : status, note || null, now, existingReq.id);
    } else if (status === 'request_sent') {
      db.prepare(`
        INSERT INTO connection_requests (id, sender_id, sender_name, receiver_id, receiver_name, status, note, created_at, updated_at)
        VALUES (?, 'usr_demo_001', 'Arjun Mehra', ?, ?, 'pending', ?, ?, ?)
      `).run(reqId, id, profile.name, note || null, now, now);
    }

    res.json({ success: true, connectionStatus: status });
  } catch (error) {
    console.error('Failed to update connection status:', error);
    res.status(500).json({ error: 'Failed to update connection status' });
  }
});

// POST /api/matrimonial/verification/submit
customerRouter.post('/matrimonial/verification/submit', (req: Request, res: Response): void => {
  try {
    const { country, documentType, userId, userName, userEmail } = req.body;

    if (!country || !documentType) {
      res.status(400).json({ error: 'Country and document type are required' });
      return;
    }

    const id = `verif_${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO identity_verifications (id, user_id, user_name, user_email, issuing_country, document_type, status, submitted_at, notes)
      VALUES (?, ?, ?, ?, ?, ?, 'pending_review', ?, 'Submitted by customer, pending Trust & Safety review')
    `).run(
      id,
      userId || 'usr_demo_001',
      userName || 'Arjun Mehra',
      userEmail || 'arjun.mehra@example.com',
      country,
      documentType,
      now
    );

    res.json({
      success: true,
      verification: {
        id,
        status: 'pending_review',
        issuingCountry: country,
        documentType,
        submittedAt: now.split('T')[0],
        notes: 'Submitted for verification review'
      }
    });
  } catch (error) {
    console.error('Failed to submit verification:', error);
    res.status(500).json({ error: 'Failed to submit verification' });
  }
});

// ================= ASTROLOGY ================= //

// GET /api/astrology/astrologers
customerRouter.get('/astrology/astrologers', (req: Request, res: Response): void => {
  try {
    const raw = db.prepare("SELECT * FROM astrologers WHERE status = 'approved' AND visibility = 'visible' ORDER BY is_online DESC, rating DESC").all() as any[];
    const staticMap = new Map(INITIAL_ASTROLOGERS.map(item => [item.id, item]));
    const astrologers = raw.map(a => {
      const staticMatch = staticMap.get(a.id);
      const parsedSpecialties = a.specialties ? JSON.parse(a.specialties) : ['Vedic Kundli', 'Planetary Transits'];
      const parsedLanguages = a.languages ? JSON.parse(a.languages) : ['English', 'Hindi'];
      const chatRate = a.chat_rate_per_min || 40;
      const videoRate = a.video_rate_per_min || 60;
      const isOnline = Boolean(a.is_online);
      return {
        ...a,
        specialties: parsedSpecialties,
        expertise: Array.isArray(parsedSpecialties) && parsedSpecialties.length > 0 ? parsedSpecialties : ['Vedic Kundli'],
        languages: Array.isArray(parsedLanguages) && parsedLanguages.length > 0 ? parsedLanguages : ['English', 'Hindi'],
        isOnline,
        availabilityStatus: staticMatch?.availabilityStatus || (isOnline ? 'online' : 'offline'),
        isFeatured: Boolean(a.is_featured),
        chatRatePerMinute: chatRate,
        videoRatePerMinute: videoRate,
        experienceYears: a.experience_years || 5,
        reviewsCount: a.reviews_count || 120,
        consultationsCount: a.consultations_count || staticMatch?.consultationsCount || Math.max(500, (a.reviews_count || 100) * 6),
        photoUrl: a.photo_url,
        verificationBadge: a.verification_badge || 'Certified Scholar',
        specialtyTag: staticMatch?.specialtyTag || a.verification_badge || parsedSpecialties[0] || 'Vedic Scholar',
        availableSlots: a.available_slots ? JSON.parse(a.available_slots) : (staticMatch?.availableSlots || ['Today, 5:00 PM', 'Today, 7:30 PM', 'Tomorrow, 11:00 AM']),
        packages: a.packages ? JSON.parse(a.packages) : (staticMatch?.packages || [
          {
            id: `${a.id}_pkg_chat_15`,
            name: '15-Minute Focused Chat Inquiry',
            durationMinutes: 15,
            price: chatRate * 15,
            type: 'chat',
            description: 'Focused natal chart check and planetary period guidance.'
          },
          {
            id: `${a.id}_pkg_video_30`,
            name: '30-Minute Deep Video Analysis',
            durationMinutes: 30,
            price: videoRate * 25,
            type: 'video',
            description: 'Comprehensive birth chart, dasha timeline, and remedial counseling.',
            savings: 'Save 15%'
          }
        ])
      };
    });
    res.json({ astrologers });
  } catch (error) {
    console.error('Failed to get astrologers:', error);
    res.status(500).json({ error: 'Failed to retrieve astrologers' });
  }
});

// GET /api/astrology/consultations
customerRouter.get('/astrology/consultations', (req: Request, res: Response): void => {
  try {
    const { astrologerId, customerId } = req.query;

    let query = 'SELECT * FROM consultations WHERE 1=1';
    const params: any[] = [];

    if (astrologerId) {
      query += ' AND astrologer_id = ?';
      params.push(astrologerId);
    }
    if (customerId) {
      query += ' AND customer_id = ?';
      params.push(customerId);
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

// POST /api/astrology/consultations
customerRouter.post('/astrology/consultations', (req: Request, res: Response): void => {
  try {
    const {
      astrologerId,
      type,
      scheduledDate,
      scheduledTimeSlot,
      durationMinutes,
      fee,
      birthDetails,
      customerId,
      customerName
    } = req.body;

    if (!astrologerId || !type || !scheduledDate || !scheduledTimeSlot) {
      res.status(400).json({ error: 'Missing required consultation booking fields' });
      return;
    }

    const astrologer = db.prepare('SELECT * FROM astrologers WHERE id = ?').get(astrologerId) as any;
    if (!astrologer) {
      res.status(404).json({ error: 'Astrologer not found' });
      return;
    }

    const id = `cons_${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO consultations (
        id, customer_id, customer_name, astrologer_id, astrologer_name,
        astrologer_photo, astrologer_title, type, scheduled_date, scheduled_time_slot,
        duration_minutes, status, fee, birth_details, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?, ?, ?)
    `).run(
      id,
      customerId || 'usr_demo_001',
      customerName || 'Arjun Mehra',
      astrologerId,
      astrologer.name,
      astrologer.photo_url,
      astrologer.title,
      type,
      scheduledDate,
      scheduledTimeSlot,
      durationMinutes || 30,
      fee || 1200,
      birthDetails ? JSON.stringify(birthDetails) : null,
      now,
      now
    );

    const created = {
      id,
      customerId: customerId || 'usr_demo_001',
      customerName: customerName || 'Arjun Mehra',
      astrologerId,
      astrologerName: astrologer.name,
      astrologerPhoto: astrologer.photo_url,
      astrologerTitle: astrologer.title,
      type,
      scheduledDate,
      scheduledTimeSlot,
      durationMinutes: durationMinutes || 30,
      status: 'requested',
      fee: fee || 1200,
      birthDetails
    };

    res.json({ success: true, consultation: created });
  } catch (error) {
    console.error('Failed to create consultation:', error);
    res.status(500).json({ error: 'Failed to create consultation booking' });
  }
});

// PATCH /api/astrology/consultations/:id/status (Used by Astrologer Portal to Accept/Decline)
customerRouter.patch('/astrology/consultations/:id/status', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, declinedReason } = req.body; // 'scheduled' (accepted), 'declined', 'completed', 'cancelled'

    if (!['scheduled', 'declined', 'completed', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid consultation status transition' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE consultations SET status = ?, notes = ?, updated_at = ? WHERE id = ?')
      .run(status, declinedReason || null, now, id);

    res.json({ success: true, status, id });
  } catch (error) {
    console.error('Failed to update consultation status:', error);
    res.status(500).json({ error: 'Failed to update consultation status' });
  }
});

// GET /api/astrology/live-sessions
customerRouter.get('/astrology/live-sessions', (req: Request, res: Response): void => {
  try {
    const sessions = db.prepare("SELECT * FROM live_sessions WHERE status IN ('live', 'upcoming') ORDER BY status ASC, scheduled_time ASC").all();
    res.json({ sessions });
  } catch (error) {
    console.error('Failed to get live sessions:', error);
    res.status(500).json({ error: 'Failed to retrieve live sessions' });
  }
});

// ================= HOROSCOPE & IST DAILY ROLLOVER ENGINE ================= //

function ensureIstHoroscopeCycleSynced(): {
  publishTimeIst: string;
  effectiveTodayIst: string;
} {
  const nowIso = new Date().toISOString();
  let settings = db.prepare("SELECT * FROM horoscope_settings WHERE id = 'default'").get() as any;

  if (!settings) {
    const initialToday = getEffectiveIstToday(DEFAULT_PUBLISH_TIME_IST);
    db.prepare(`
      INSERT OR IGNORE INTO horoscope_settings (id, publish_time_ist, timezone, last_rollover_date_ist, updated_at)
      VALUES ('default', ?, 'Asia/Kolkata', ?, ?)
    `).run(DEFAULT_PUBLISH_TIME_IST, initialToday, nowIso);
    settings = {
      publish_time_ist: DEFAULT_PUBLISH_TIME_IST,
      timezone: 'Asia/Kolkata',
      last_rollover_date_ist: initialToday
    };
  }

  const publishTimeIst: string = settings.publish_time_ist || DEFAULT_PUBLISH_TIME_IST;
  const effectiveTodayIst = getEffectiveIstToday(publishTimeIst);

  if (settings.last_rollover_date_ist !== effectiveTodayIst) {
    const upsertStmt = db.prepare(`
      INSERT OR REPLACE INTO horoscope_entries (
        id, sign, period, start_date, end_date, display_date_label,
        lucky_color, lucky_number, mood, cosmic_highlight, overview,
        overall_json, love_json, career_json, money_json, wellbeing_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const z of ZODIAC_SIGNS) {
      for (const dayOffset of [-1, 0, 1]) {
        const rec = generateHoroscopeRecord({
          sign: z.slug,
          period: 'daily',
          offset: dayOffset,
          publishTimeIst
        });
        upsertStmt.run(
          rec.id,
          rec.sign,
          rec.period,
          rec.startDate,
          rec.endDate,
          rec.displayDateLabel,
          rec.luckyColor,
          rec.luckyNumber,
          rec.mood,
          rec.cosmicHighlight,
          rec.overview,
          JSON.stringify(rec.categories.overall),
          JSON.stringify(rec.categories.love),
          JSON.stringify(rec.categories.career),
          JSON.stringify(rec.categories.money),
          JSON.stringify(rec.categories.wellbeing),
          nowIso
        );
      }
    }

    db.prepare("UPDATE horoscope_settings SET last_rollover_date_ist = ?, updated_at = ? WHERE id = 'default'")
      .run(effectiveTodayIst, nowIso);
  }

  return { publishTimeIst, effectiveTodayIst };
}

// GET /api/astrology/horoscope
customerRouter.get('/astrology/horoscope', (req: Request, res: Response): void => {
  try {
    const rawSign = String(req.query.sign || 'aries').toLowerCase();
    const sign: ZodiacSignSlug = isValidZodiacSign(rawSign) ? rawSign : 'aries';

    const rawPeriod = String(req.query.period || 'daily').toLowerCase();
    const validPeriods: HoroscopePeriod[] = ['daily', 'weekly', 'monthly', 'yearly'];
    const period: HoroscopePeriod = validPeriods.includes(rawPeriod as HoroscopePeriod)
      ? (rawPeriod as HoroscopePeriod)
      : 'daily';

    const rawVariant = String(req.query.dayVariant || '').toLowerCase();
    const dayVariant: HoroscopeDayVariant | undefined =
      rawVariant === 'yesterday' || rawVariant === 'today' || rawVariant === 'tomorrow'
        ? (rawVariant as HoroscopeDayVariant)
        : undefined;

    const offsetParam = req.query.offset !== undefined ? parseInt(String(req.query.offset), 10) : 0;
    const offset = Number.isNaN(offsetParam) ? 0 : Math.max(-365, Math.min(365, offsetParam));
    const customDate = req.query.date ? String(req.query.date) : undefined;

    const { publishTimeIst } = ensureIstHoroscopeCycleSynced();

    const computed = generateHoroscopeRecord({
      sign,
      period,
      offset,
      dayVariant,
      customDate,
      publishTimeIst
    });

    const dbRow = db
      .prepare('SELECT * FROM horoscope_entries WHERE id = ?')
      .get(computed.id) as any;

    if (!dbRow) {
      const nowIso = new Date().toISOString();
      db.prepare(`
        INSERT OR REPLACE INTO horoscope_entries (
          id, sign, period, start_date, end_date, display_date_label,
          lucky_color, lucky_number, mood, cosmic_highlight, overview,
          overall_json, love_json, career_json, money_json, wellbeing_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        computed.id,
        computed.sign,
        computed.period,
        computed.startDate,
        computed.endDate,
        computed.displayDateLabel,
        computed.luckyColor,
        computed.luckyNumber,
        computed.mood,
        computed.cosmicHighlight,
        computed.overview,
        JSON.stringify(computed.categories.overall),
        JSON.stringify(computed.categories.love),
        JSON.stringify(computed.categories.career),
        JSON.stringify(computed.categories.money),
        JSON.stringify(computed.categories.wellbeing),
        nowIso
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
        overall: dbRow.overall_json ? JSON.parse(dbRow.overall_json) : computed.categories.overall,
        love: dbRow.love_json ? JSON.parse(dbRow.love_json) : computed.categories.love,
        career: dbRow.career_json ? JSON.parse(dbRow.career_json) : computed.categories.career,
        money: dbRow.money_json ? JSON.parse(dbRow.money_json) : computed.categories.money,
        wellbeing: dbRow.wellbeing_json ? JSON.parse(dbRow.wellbeing_json) : computed.categories.wellbeing
      }
    };

    res.json({ horoscope: record });
  } catch (error) {
    console.error('Failed to get horoscope:', error);
    res.status(500).json({ error: 'Failed to retrieve horoscope reading' });
  }
});

// GET /api/astrology/horoscope/status
customerRouter.get('/astrology/horoscope/status', (req: Request, res: Response): void => {
  try {
    const { publishTimeIst, effectiveTodayIst } = ensureIstHoroscopeCycleSynced();
    res.json({
      timezone: 'Asia/Kolkata',
      publishTimeIst,
      effectiveTodayIst
    });
  } catch (error) {
    console.error('Failed to get horoscope status:', error);
    res.status(500).json({ error: 'Failed to retrieve horoscope schedule status' });
  }
});

// ================= STORES (GIFTS & ASTROLOGY) ================= //

// GET /api/store/products
customerRouter.get('/store/products', (req: Request, res: Response): void => {
  try {
    const { storeType = 'gifts' } = req.query;

    const raw = db.prepare("SELECT * FROM products WHERE store_type = ? AND is_active = 1 AND in_stock = 1 ORDER BY rating DESC, created_at DESC")
      .all(String(storeType)) as any[];

    const staticProdMap = new Map(INITIAL_PRODUCTS.map(item => [item.id, item]));

    const products = raw.map(p => {
      const staticMatch = staticProdMap.get(p.id);
      const parsedSpecs = p.specifications ? JSON.parse(p.specifications) : {};
      const { _zodiacSigns, ...cleanSpecs } = parsedSpecs;
      const zodiacSigns = staticMatch?.zodiacSigns || (_zodiacSigns ? String(_zodiacSigns).split(',') : undefined);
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
        specifications: cleanSpecs
      };
    });

    res.json({ products });
  } catch (error) {
    console.error('Failed to get products:', error);
    res.status(500).json({ error: 'Failed to retrieve store products' });
  }
});

// POST /api/store/coupons/validate
customerRouter.post('/store/coupons/validate', (req: Request, res: Response): void => {
  try {
    const { code, storeType = 'gifts', subtotal = 0 } = req.body;

    if (!code?.trim()) {
      res.status(400).json({ error: 'Coupon code is required' });
      return;
    }

    const cleanCode = code.trim().toUpperCase();
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND store_type = ? AND is_active = 1')
      .get(cleanCode, storeType) as any;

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
      description: coupon.description
    });
  } catch (error) {
    console.error('Failed to validate coupon:', error);
    res.status(500).json({ error: 'Failed to validate coupon' });
  }
});

// GET /api/store/shipping/rules
customerRouter.get('/store/shipping/rules', (req: Request, res: Response): void => {
  try {
    const { storeType = 'gifts' } = req.query;
    const rules = db.prepare('SELECT * FROM shipping_rules WHERE store_type = ? AND is_active = 1').all(String(storeType));
    res.json({ rules });
  } catch (error) {
    console.error('Failed to get shipping rules:', error);
    res.status(500).json({ error: 'Failed to retrieve shipping rules' });
  }
});

// POST /api/store/orders (Robust server-side checkout validation and atomic stock decrement)
customerRouter.post('/store/orders', (req: Request, res: Response): void => {
  try {
    const {
      storeType = 'gifts',
      items,
      deliveryAddress,
      customerPhone,
      customerName,
      customerEmail,
      couponCode
    } = req.body;

    // 1. Validation guards
    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Cannot checkout with an empty cart' });
      return;
    }

    if (!deliveryAddress?.trim()) {
      res.status(400).json({ error: 'Delivery address is required' });
      return;
    }

    if (!customerPhone?.trim()) {
      res.status(400).json({ error: 'Contact phone number is required' });
      return;
    }

    // 2. Validate items & stock from database
    let subtotal = 0;
    const validatedItems: any[] = [];

    for (const item of items) {
      const prodId = item.product?.id || item.productId;
      const qty = item.quantity || 1;

      const product = db.prepare('SELECT * FROM products WHERE id = ? AND store_type = ?').get(prodId, storeType) as any;
      if (!product) {
        res.status(400).json({ error: `Product '${item.product?.name || prodId}' is no longer available` });
        return;
      }

      if (product.stock_quantity < qty) {
        res.status(400).json({ error: `Insufficient stock for '${product.name}'. Only ${product.stock_quantity} left.` });
        return;
      }

      const itemPrice = product.price;
      subtotal += itemPrice * qty;

      validatedItems.push({
        id: item.id || `item_${Date.now()}_${Math.random()}`,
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
          reviewsCount: product.reviews_count
        },
        quantity: qty
      });
    }

    // 3. Validate and apply coupon if provided
    let discountAmount = 0;
    if (couponCode?.trim()) {
      const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND store_type = ? AND is_active = 1')
        .get(couponCode.trim().toUpperCase(), storeType) as any;

      if (coupon && subtotal >= coupon.min_order_amount) {
        if (coupon.discount_type === 'percentage') {
          discountAmount = (subtotal * coupon.discount_value) / 100;
          if (coupon.max_discount_amount && discountAmount > coupon.max_discount_amount) {
            discountAmount = coupon.max_discount_amount;
          }
        } else {
          discountAmount = coupon.discount_value;
        }
        discountAmount = Math.round(Math.min(discountAmount, subtotal));

        // Increment coupon times_used
        db.prepare('UPDATE coupons SET times_used = times_used + 1 WHERE id = ?').run(coupon.id);
      }
    }

    // 4. Calculate Shipping Fee based on store shipping rule
    const shipRule = db.prepare('SELECT * FROM shipping_rules WHERE store_type = ? AND is_active = 1 LIMIT 1')
      .get(storeType) as any;

    let shippingFee = 0;
    const threshold = shipRule ? shipRule.free_shipping_threshold : (storeType === 'gifts' ? 2000 : 2500);
    const baseFee = shipRule ? shipRule.base_fee : (storeType === 'gifts' ? 150 : 200);

    if (subtotal <= threshold) {
      shippingFee = baseFee;
    }

    const totalAmount = Math.round(subtotal - discountAmount + shippingFee);

    // 5. Decrement stock atomically
    for (const item of validatedItems) {
      db.prepare('UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = ? WHERE id = ?')
        .run(item.quantity, new Date().toISOString(), item.product.id);
    }

    // 6. Create order in database
    const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingNumber = `YB-TRK-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO orders (
        id, store_type, tracking_number, customer_id, customer_name, customer_email,
        customer_phone, delivery_address, items, subtotal, discount_amount,
        coupon_code, shipping_fee, total_amount, payment_status, order_status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Paid (Demo)', 'Processing', ?, ?)
    `).run(
      orderId,
      storeType,
      trackingNumber,
      'usr_demo_001',
      customerName || 'Arjun Mehra',
      customerEmail || 'arjun.mehra@example.com',
      customerPhone,
      deliveryAddress,
      JSON.stringify(validatedItems),
      subtotal,
      discountAmount,
      couponCode || null,
      shippingFee,
      totalAmount,
      now,
      now
    );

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
      recipientName: customerName || 'Arjun Mehra',
      recipientPhone: customerPhone,
      orderDate: now.split('T')[0],
      status: 'Processing' as const,
      paymentStatus: 'Paid (Demo)'
    };

    res.json({ success: true, order: createdOrder });
  } catch (error) {
    console.error('Failed to create order:', error);
    res.status(500).json({ error: 'Failed to process and save order' });
  }
});

// GET /api/store/orders
customerRouter.get('/store/orders', (req: Request, res: Response): void => {
  try {
    const { storeType = 'gifts' } = req.query;
    const raw = db.prepare('SELECT * FROM orders WHERE store_type = ? ORDER BY created_at DESC').all(String(storeType)) as any[];
    const orders = raw.map(o => ({
      ...o,
      items: JSON.parse(o.items),
      orderDate: o.created_at ? o.created_at.split('T')[0] : '2026-10-20',
      status: o.order_status,
      totalAmount: o.total_amount,
      shippingAddress: o.delivery_address,
      trackingNumber: o.tracking_number,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      paymentStatus: o.payment_status
    }));
    res.json({ orders });
  } catch (error) {
    console.error('Failed to get customer orders:', error);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// ================= HOMEPAGE CONTENT ================= //

// GET /api/content/:section
customerRouter.get('/content/:section', (req: Request, res: Response): void => {
  try {
    const { section } = req.params;
    const contentId = section === 'astrology' ? 'astrology_home' : 'matrimonial_home';
    const content = db.prepare('SELECT * FROM homepage_content WHERE id = ?').get(contentId) as any;

    if (!content) {
      res.status(404).json({ error: 'Content section not found' });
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
    console.error('Failed to get homepage content:', error);
    res.status(500).json({ error: 'Failed to retrieve content' });
  }
});
