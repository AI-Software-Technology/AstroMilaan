import { db } from './database';
import { hashPassword } from '../auth/adminAuth';
import {
  INITIAL_PROFILES,
  INITIAL_PRODUCTS,
  INITIAL_ASTROLOGERS,
  INITIAL_LIVE_SESSIONS,
  INITIAL_CONSULTATIONS,
  INITIAL_ORDERS,
  INITIAL_ASTRO_ORDERS,
  INITIAL_USER,
  DEMO_PENDING_APPLICANT
} from '../../src/data/mockData';
import {
  ZODIAC_SIGNS,
  DEFAULT_PUBLISH_TIME_IST,
  getEffectiveIstToday,
  generateHoroscopeRecord
} from '../../src/data/horoscopeData';

export function seedDatabase() {
  const now = new Date().toISOString();

  // 1. Seed Initial Admin Accounts
  const defaultPassword = process.env.INITIAL_ADMIN_PASSWORD || 'Admin@SecurePass2026!';
  const { hash, salt } = hashPassword(defaultPassword);

  const adminAccounts = [
    { id: 'admin_root_1', email: process.env.INITIAL_ADMIN_EMAIL || 'admin@demo.platform', name: 'Platform Super Admin' },
    { id: 'admin_root_2', email: 'admin@platform.com', name: 'Platform Super Admin' }
  ];

  for (const acct of adminAccounts) {
    db.prepare(`
      INSERT OR IGNORE INTO admin_users (id, email, name, password_hash, salt, role, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'super_admin', 'active', ?)
    `).run(acct.id, acct.email.toLowerCase().trim(), acct.name, hash, salt, now);
  }

  // 2. Seed Customer Users
  const userCount = db.prepare('SELECT COUNT(*) as count FROM customer_users').get() as { count: number };
  if (userCount.count === 0) {
    db.prepare(`
      INSERT INTO customer_users (id, full_name, email, phone, avatar_url, city, state, role, account_status, membership_tier, calling_minutes, wallet_balance, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      INITIAL_USER.id,
      INITIAL_USER.fullName,
      INITIAL_USER.email,
      INITIAL_USER.phone,
      INITIAL_USER.avatarUrl ?? null,
      INITIAL_USER.city ?? 'Mumbai',
      'Maharashtra',
      INITIAL_USER.role ?? 'member',
      'active',
      INITIAL_USER.connectionMembership?.tier ?? 'Free Discovery',
      INITIAL_USER.partnerCallingMinutesRemaining ?? 45,
      INITIAL_USER.walletBalance ?? 2450,
      now,
      now
    );

    // Also seed customer user records corresponding to the initial profiles so member totals match profile records
    for (const p of INITIAL_PROFILES) {
      db.prepare(`
        INSERT OR IGNORE INTO customer_users (id, full_name, email, phone, avatar_url, city, state, role, account_status, membership_tier, calling_minutes, wallet_balance, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `usr_${p.id}`,
        p.name,
        `${p.id.toLowerCase()}@platform.demo`,
        `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
        p.photoUrl || null,
        (p as any).city || p.location || 'Mumbai',
        'Maharashtra',
        'member',
        'active',
        (p as any).membershipTier || 'Discovery Tier',
        30,
        500,
        now,
        now
      );
    }
  }

  // 3. Seed Matrimonial Profiles
  const profileCount = db.prepare('SELECT COUNT(*) as count FROM matrimonial_profiles').get() as { count: number };
  if (profileCount.count === 0) {
    const insertProfile = db.prepare(`
      INSERT INTO matrimonial_profiles (
        id, name, age, gender, height, profession, company, city, education,
        religion, caste, mother_tongue, bio, photo_url, gallery, verified,
        connection_status, is_shortlisted, is_reported, visibility, featured,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of INITIAL_PROFILES) {
      insertProfile.run(
        p.id,
        p.name,
        p.age,
        p.gender,
        p.height,
        (p as any).profession || p.occupation || 'Professional',
        p.company || null,
        (p as any).city || p.location || 'Mumbai',
        p.education,
        p.religion,
        (p as any).caste || p.community || null,
        p.motherTongue,
        p.bio,
        p.photoUrl,
        JSON.stringify(p.gallery || []),
        p.verifiedStatus === 'demo_verified' ? 1 : 0,
        p.connectionStatus || 'none',
        p.isShortlisted ? 1 : 0,
        0,
        'visible',
        1,
        now,
        now
      );
    }
  }

  // 4. Seed Astrologers (Upsert all 15 featured astrologers + pending applicant)
  const insertAstro = db.prepare(`
    INSERT OR IGNORE INTO astrologers (
      id, name, email, phone, title, experience_years, rating, reviews_count,
      specialties, languages, chat_rate_per_min, video_rate_per_min, photo_url,
      bio, is_online, is_featured, status, visibility, verification_badge,
      applied_at, approved_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const a of INITIAL_ASTROLOGERS) {
    insertAstro.run(
      a.id,
      a.name,
      `${a.id}@astrology.platform`,
      '+91 98201 00000',
      a.title,
      a.experienceYears,
      a.rating,
      a.reviewsCount,
      JSON.stringify((a as any).specialties || a.expertise || []),
      JSON.stringify(a.languages || []),
      a.chatRatePerMinute,
      a.videoRatePerMinute,
      a.photoUrl,
      a.bio,
      a.isOnline ? 1 : 0,
      1,
      'approved',
      'visible',
      (a as any).verificationBadge || a.specialtyTag || 'Vedic Certified',
      now,
      now,
      now,
      now
    );
  }

  // Also seed the demo pending applicant for the Astrologer Portal review workflow
  insertAstro.run(
    DEMO_PENDING_APPLICANT.id,
    DEMO_PENDING_APPLICANT.name,
    DEMO_PENDING_APPLICANT.email,
    DEMO_PENDING_APPLICANT.phone,
    DEMO_PENDING_APPLICANT.title,
    DEMO_PENDING_APPLICANT.experienceYears,
    5.0,
    0,
    JSON.stringify((DEMO_PENDING_APPLICANT as any).specialties || DEMO_PENDING_APPLICANT.expertise || []),
    JSON.stringify(DEMO_PENDING_APPLICANT.languages || []),
    DEMO_PENDING_APPLICANT.chatRatePerMinute,
    DEMO_PENDING_APPLICANT.videoRatePerMinute,
    DEMO_PENDING_APPLICANT.photoUrl,
    DEMO_PENDING_APPLICANT.bio,
    0,
    0,
    'pending_review',
    'hidden',
    'Document Review',
    DEMO_PENDING_APPLICANT.appliedDate || now,
    null,
    now,
    now
  );

  // 5. Seed Consultations
  const consultCount = db.prepare('SELECT COUNT(*) as count FROM consultations').get() as { count: number };
  if (consultCount.count === 0) {
    const insertConsult = db.prepare(`
      INSERT INTO consultations (
        id, customer_id, customer_name, astrologer_id, astrologer_name,
        astrologer_photo, astrologer_title, type, scheduled_date, scheduled_time_slot,
        duration_minutes, status, fee, birth_details, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const c of INITIAL_CONSULTATIONS) {
      insertConsult.run(
        c.id,
        INITIAL_USER.id,
        INITIAL_USER.fullName,
        c.astrologerId,
        c.astrologerName,
        c.astrologerPhoto || null,
        c.astrologerTitle || null,
        c.type,
        c.scheduledDate,
        c.scheduledTimeSlot,
        c.durationMinutes,
        c.status,
        c.fee,
        c.birthDetails ? JSON.stringify(c.birthDetails) : null,
        null,
        now,
        now
      );
    }
  }

  // 6. Seed Live Sessions
  const liveCount = db.prepare('SELECT COUNT(*) as count FROM live_sessions').get() as { count: number };
  if (liveCount.count === 0) {
    const insertLive = db.prepare(`
      INSERT INTO live_sessions (
        id, astrologer_id, astrologer_name, astrologer_photo, title, topic,
        scheduled_time, status, viewer_count, banner_url, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const s of INITIAL_LIVE_SESSIONS) {
      insertLive.run(
        s.id,
        s.astrologerId,
        s.astrologerName,
        s.astrologerPhoto || null,
        (s as any).title || s.topic || 'Astrology Live Session',
        s.topic,
        s.scheduledTime,
        s.status || 'live',
        s.viewerCount ?? 0,
        (s as any).bannerUrl || s.streamImage || null,
        1
      );
    }
  }

  // 7. Seed Categories
  const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number };
  if (catCount.count === 0) {
    const insertCat = db.prepare(`
      INSERT INTO categories (id, store_type, name, slug, description, sort_order, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Gifts Store Categories
    insertCat.run('cat_g_flowers', 'gifts', 'Flowers & Bouquets', 'flowers-bouquets', 'Fresh luxury floral arrangements', 1, 1, now);
    insertCat.run('cat_g_gourmet', 'gifts', 'Gourmet Gifts', 'gourmet-gifts', 'Handcrafted hampers, artisanal chocolates', 2, 1, now);
    insertCat.run('cat_g_keepsakes', 'gifts', 'Personalized Keepsakes', 'personalized-keepsakes', 'Engraved gifts, bespoke crystal plaques', 3, 1, now);
    insertCat.run('cat_g_jewelry', 'gifts', 'Jewelry & Accessories', 'jewelry-accessories', 'Gold-plated pendants and cufflink sets', 4, 1, now);

    // Astrology Store Categories
    insertCat.run('cat_a_gemstones', 'astrology', 'Gemstones', 'gemstones', 'Certified natural astrological gemstones', 1, 1, now);
    insertCat.run('cat_a_yantras', 'astrology', 'Yantras & Idols', 'yantras-idols', 'Energized copper & brass yantras', 2, 1, now);
    insertCat.run('cat_a_rudraksha', 'astrology', 'Rudraksha & Malas', 'rudraksha-malas', 'Original Nepal and Java Rudraksha beads', 3, 1, now);
    insertCat.run('cat_a_bracelets', 'astrology', 'Astrological Bracelets', 'astrological-bracelets', 'Chakra balancing crystal beads', 4, 1, now);
  }

  // 8. Seed Products (Upsert all gifts & 15 astrology products)
  const insertProd = db.prepare(`
    INSERT OR IGNORE INTO products (
      id, store_type, name, category, category_id, sku, price, sale_price,
      stock_quantity, in_stock, is_active, photo_url, description, rating,
      reviews_count, specifications, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of INITIAL_PRODUCTS) {
    const catId = p.storeType === 'gifts' ? 'cat_g_flowers' : 'cat_a_gemstones';
    insertProd.run(
      p.id,
      p.storeType,
      p.name,
      p.category,
      catId,
      `SKU-${p.id.toUpperCase().slice(0, 8)}`,
      p.price,
      (p as any).salePrice || p.originalPrice || null,
      (p as any).stockQuantity ?? 45,
      p.inStock ? 1 : 0,
      1,
      p.photoUrl,
      p.description,
      p.rating,
      p.reviewsCount,
      JSON.stringify({
        ...(p.specifications || {}),
        ...(p.zodiacSigns ? { _zodiacSigns: p.zodiacSigns.join(',') } : {})
      }),
      now,
      now
    );
  }

  // 9. Seed Coupons (Gifts Store)
  const couponCount = db.prepare('SELECT COUNT(*) as count FROM coupons').get() as { count: number };
  if (couponCount.count === 0) {
    const insertCoupon = db.prepare(`
      INSERT INTO coupons (
        id, store_type, code, description, discount_type, discount_value,
        min_order_amount, max_discount_amount, usage_limit, times_used,
        valid_from, valid_until, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertCoupon.run(
      'cpn_welcome10',
      'gifts',
      'WELCOME10',
      '10% off for new matrimonial connections',
      'percentage',
      10,
      1000,
      500,
      200,
      14,
      '2026-01-01',
      '2027-12-31',
      1,
      now
    );

    insertCoupon.run(
      'cpn_luxury500',
      'gifts',
      'LUXURY500',
      'Flat ₹500 discount on luxury hampers',
      'fixed',
      500,
      3000,
      500,
      50,
      8,
      '2026-01-01',
      '2027-12-31',
      1,
      now
    );

    insertCoupon.run(
      'cpn_festive15',
      'gifts',
      'FESTIVE15',
      '15% celebration discount',
      'percentage',
      15,
      2500,
      1000,
      100,
      22,
      '2026-01-01',
      '2027-12-31',
      1,
      now
    );
  }

  // 10. Seed Shipping Rules (Gifts Store & Astrology Store)
  const shipCount = db.prepare('SELECT COUNT(*) as count FROM shipping_rules').get() as { count: number };
  if (shipCount.count === 0) {
    const insertShip = db.prepare(`
      INSERT INTO shipping_rules (id, store_type, name, zone_name, base_fee, free_shipping_threshold, estimated_days, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertShip.run('ship_gifts_std', 'gifts', 'Standard Domestic Gift Delivery', 'All India (Metro & Tier 1/2)', 150, 2000, '2 - 4 Business Days', 1);
    insertShip.run('ship_gifts_exp', 'gifts', 'Express White-Glove Handover', 'Metro Hubs Only', 350, 5000, 'Next Day Guaranteed', 1);
    insertShip.run('ship_astro_std', 'astrology', 'Insured Vedic Relic & Gem Shipping', 'All India Secure Transit', 200, 2500, '3 - 5 Business Days', 1);
  }

  // 11. Seed Orders
  const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get() as { count: number };
  if (orderCount.count === 0) {
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        id, store_type, tracking_number, customer_id, customer_name, customer_email,
        customer_phone, delivery_address, items, subtotal, discount_amount,
        coupon_code, shipping_fee, total_amount, payment_status, order_status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Gifts Store Orders
    for (const o of INITIAL_ORDERS) {
      insertOrder.run(
        o.id,
        'gifts',
        o.trackingNumber,
        INITIAL_USER.id,
        INITIAL_USER.fullName,
        INITIAL_USER.email,
        INITIAL_USER.phone,
        (o as any).shippingAddress || o.deliveryAddress || 'Delivery Address',
        JSON.stringify(o.items || []),
        o.subtotal || o.totalAmount,
        0,
        null,
        o.shippingFee || 0,
        o.totalAmount,
        'Paid (Demo)',
        o.status,
        (o as any).orderDate || o.date || now,
        now
      );
    }

    // Astrology Store Orders
    for (const o of INITIAL_ASTRO_ORDERS) {
      insertOrder.run(
        o.id,
        'astrology',
        o.trackingNumber,
        INITIAL_USER.id,
        INITIAL_USER.fullName,
        INITIAL_USER.email,
        INITIAL_USER.phone,
        (o as any).shippingAddress || o.deliveryAddress || 'Delivery Address',
        JSON.stringify(o.items || []),
        o.subtotal || o.totalAmount,
        0,
        null,
        o.shippingFee || 0,
        o.totalAmount,
        'Paid (Demo)',
        o.status,
        (o as any).orderDate || o.date || now,
        now
      );
    }
  }

  // 12. Seed Verification Requests
  const verifCount = db.prepare('SELECT COUNT(*) as count FROM identity_verifications').get() as { count: number };
  if (verifCount.count === 0) {
    db.prepare(`
      INSERT INTO identity_verifications (id, user_id, user_name, user_email, issuing_country, document_type, status, submitted_at, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'verif_001',
      INITIAL_USER.id,
      INITIAL_USER.fullName,
      INITIAL_USER.email,
      'India',
      'Passport / National ID',
      'pending_review',
      '2026-10-18',
      'Pending review by Trust & Safety administrator'
    );
  }

  // 13. Seed Homepage Content
  const contentCount = db.prepare('SELECT COUNT(*) as count FROM homepage_content').get() as { count: number };
  if (contentCount.count === 0) {
    db.prepare(`
      INSERT INTO homepage_content (id, hero_headline, hero_tagline, about_text, footer_text, featured_ids, reels_config, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'matrimonial_home',
      'Find Your Life Partner with Intentional Values',
      'A thoughtful, dignified matchmaking space for verified adults seeking long-term companionship.',
      'Our matrimonial platform is dedicated to authentic, verified, family-respecting companionship.',
      'Matrimonial & Astrology Unified Customer Platform. All rights reserved.',
      JSON.stringify(['match_01', 'match_02', 'match_03']),
      JSON.stringify(['mreel_01', 'mreel_02']),
      now
    );

    db.prepare(`
      INSERT INTO homepage_content (id, hero_headline, hero_tagline, about_text, footer_text, featured_ids, reels_config, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'astrology_home',
      'Talk to Verified Astrologers & Unlock Cosmic Insights',
      'Authentic Vedic calculations, instant live video consultations, and certified sacred remedies.',
      'Vedic astrology guidance guided by scholars with decades of sacred tradition.',
      'Astrology Guidance & Sacred Gemstones. All rights reserved.',
      JSON.stringify(['astro_01', 'astro_02', 'astro_03']),
      JSON.stringify(['areel_01', 'areel_02']),
      now
    );
  }

  // 14. Seed Flagged Chats for Moderation
  const flaggedCount = db.prepare('SELECT COUNT(*) as count FROM flagged_chats').get() as { count: number };
  if (flaggedCount.count === 0) {
    db.prepare(`
      INSERT INTO flagged_chats (id, chat_type, conversation_id, reported_by, reported_user, reason, snippet, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'flag_001',
      'matrimonial',
      'mconv_02',
      'Priya Sharma',
      'Anonymous Member',
      'Inappropriate solicitations',
      'Hey, can we talk outside this app right now?',
      'pending',
      now
    );

    db.prepare(`
      INSERT INTO flagged_chats (id, chat_type, conversation_id, reported_by, reported_user, reason, snippet, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'flag_002',
      'astrology',
      'aconv_03',
      'Rahul Verma',
      'Unverified Caller',
      'Offensive language during consultation',
      'Consultation note: client repeatedly challenged practitioner respectfully, practitioner flagged audio review.',
      'pending',
      now
    );
  }

  // 15. Normalize any legacy /src/assets/images/ paths in existing database rows to production-safe /images/
  try {
    db.prepare(`UPDATE customer_users SET avatar_url = REPLACE(avatar_url, '/src/assets/images/', '/images/') WHERE avatar_url LIKE '/src/assets/images/%'`).run();
    db.prepare(`UPDATE matrimonial_profiles SET photo_url = REPLACE(photo_url, '/src/assets/images/', '/images/'), gallery = REPLACE(gallery, '/src/assets/images/', '/images/') WHERE photo_url LIKE '/src/assets/images/%' OR gallery LIKE '%/src/assets/images/%'`).run();
    db.prepare(`UPDATE astrologers SET photo_url = REPLACE(photo_url, '/src/assets/images/', '/images/') WHERE photo_url LIKE '/src/assets/images/%'`).run();
    db.prepare(`UPDATE consultations SET astrologer_photo = REPLACE(astrologer_photo, '/src/assets/images/', '/images/') WHERE astrologer_photo LIKE '/src/assets/images/%'`).run();
    db.prepare(`UPDATE live_sessions SET astrologer_photo = REPLACE(astrologer_photo, '/src/assets/images/', '/images/'), banner_url = REPLACE(banner_url, '/src/assets/images/', '/images/') WHERE astrologer_photo LIKE '/src/assets/images/%' OR banner_url LIKE '/src/assets/images/%'`).run();
    db.prepare(`UPDATE products SET photo_url = REPLACE(photo_url, '/src/assets/images/', '/images/') WHERE photo_url LIKE '/src/assets/images/%'`).run();
    db.prepare(`UPDATE orders SET items = REPLACE(items, '/src/assets/images/', '/images/') WHERE items LIKE '%/src/assets/images/%'`).run();
  } catch (err) {
    console.warn('[Database Seed] Asset URL normalization warning:', err);
  }

  // 16. Seed Horoscope IST Rollover Settings & Initial 12-Sign Readings (Yesterday, Today, Tomorrow, Weekly, Monthly, Yearly)
  const effectiveTodayIst = getEffectiveIstToday(DEFAULT_PUBLISH_TIME_IST);
  db.prepare(`
    INSERT OR IGNORE INTO horoscope_settings (id, publish_time_ist, timezone, last_rollover_date_ist, updated_at)
    VALUES ('default', ?, 'Asia/Kolkata', ?, ?)
  `).run(DEFAULT_PUBLISH_TIME_IST, effectiveTodayIst, now);

  const upsertHoroscope = db.prepare(`
    INSERT OR REPLACE INTO horoscope_entries (
      id, sign, period, start_date, end_date, display_date_label,
      lucky_color, lucky_number, mood, cosmic_highlight, overview,
      overall_json, love_json, career_json, money_json, wellbeing_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const z of ZODIAC_SIGNS) {
    // Daily: Yesterday (-1), Today (0), Tomorrow (+1)
    for (const dayOffset of [-1, 0, 1]) {
      const rec = generateHoroscopeRecord({
        sign: z.slug,
        period: 'daily',
        offset: dayOffset,
        publishTimeIst: DEFAULT_PUBLISH_TIME_IST
      });
      upsertHoroscope.run(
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
        now
      );
    }

    // Weekly, Monthly, Yearly
    for (const per of ['weekly', 'monthly', 'yearly'] as const) {
      const rec = generateHoroscopeRecord({
        sign: z.slug,
        period: per,
        offset: 0,
        publishTimeIst: DEFAULT_PUBLISH_TIME_IST
      });
      upsertHoroscope.run(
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
        now
      );
    }
  }

  console.log('[Database Seed] Safe database seeding completed successfully.');
}
