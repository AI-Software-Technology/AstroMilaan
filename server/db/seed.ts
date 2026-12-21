import {
  AdminUserModel,
  CustomerUserModel,
  MatrimonialProfileModel,
  AstrologerModel,
  AstrologerReviewModel,
  ConsultationModel,
  ConsultationBillingPolicyModel,
  LiveSessionModel,
  CategoryModel,
  ProductModel,
  CouponModel,
  ShippingRuleModel,
  OrderModel,
  IdentityVerificationModel,
  HomepageContentModel,
  FlaggedChatModel,
  HoroscopeSettingsModel,
  HoroscopeEntryModel,
  ALL_MODELS,
} from './models';
import { DEFAULT_BILLING_POLICY_ID, DEFAULT_RECHARGE_PACKAGE_CONFIGS } from '../services/walletEligibilityService';
import { hashPassword } from '../auth/adminAuth';
import { DEV_DEMO_CUSTOMER_PRESETS, DEV_DEMO_PASSWORD } from '../dev/devDemoSandbox';
import {
  INITIAL_PROFILES,
  INITIAL_PRODUCTS,
  INITIAL_ASTROLOGERS,
  INITIAL_LIVE_SESSIONS,
  INITIAL_CONSULTATIONS,
  INITIAL_ORDERS,
  INITIAL_ASTRO_ORDERS,
  INITIAL_USER,
  DEMO_PENDING_APPLICANT,
} from '../../src/data/mockData';
import {
  ZODIAC_SIGNS,
  DEFAULT_PUBLISH_TIME_IST,
  getEffectiveIstToday,
  generateHoroscopeRecord,
} from '../../src/data/horoscopeData';

export async function seedDatabase(): Promise<void> {
  const now = new Date().toISOString();

  // Ensure indexes exist across all MongoDB collections
  await Promise.all(ALL_MODELS.map((m) => m.createIndexes().catch(() => undefined)));

  // 1. Seed Initial Admin Accounts (idempotent upsert-if-absent)
  const defaultPassword = process.env.INITIAL_ADMIN_PASSWORD || 'Admin@SecurePass2026!';
  const { hash, salt } = hashPassword(defaultPassword);

  const adminAccounts = [
    { id: 'admin_root_1', email: (process.env.INITIAL_ADMIN_EMAIL || 'admin@demo.platform').toLowerCase().trim(), name: 'Platform Super Admin' },
    { id: 'admin_root_2', email: 'admin@platform.com', name: 'Platform Super Admin' },
  ];

  for (const acct of adminAccounts) {
    await AdminUserModel.updateOne(
      { email: acct.email },
      {
        $setOnInsert: {
          id: acct.id,
          email: acct.email,
          name: acct.name,
          password_hash: hash,
          salt,
          role: 'super_admin',
          status: 'active',
          created_at: now,
        },
      },
      { upsert: true }
    );
  }

  // 2. Seed Customer Users (`users` collection)
  const userCount = await CustomerUserModel.countDocuments();
  if (userCount === 0) {
    const userDocs = [
      {
        id: INITIAL_USER.id,
        full_name: INITIAL_USER.fullName,
        email: INITIAL_USER.email.toLowerCase(),
        phone: INITIAL_USER.phone,
        avatar_url: INITIAL_USER.avatarUrl ?? null,
        city: INITIAL_USER.city ?? 'Mumbai',
        state: 'Maharashtra',
        role: INITIAL_USER.role ?? 'member',
        account_status: 'active' as const,
        is_reported: 0,
        membership_tier: INITIAL_USER.connectionMembership?.tier ?? 'Free Discovery',
        calling_minutes: INITIAL_USER.partnerCallingMinutesRemaining ?? 45,
        wallet_balance: INITIAL_USER.walletBalance ?? 2450,
        created_at: now,
        updated_at: now,
      },
      ...INITIAL_PROFILES.map((p, idx) => ({
        id: `usr_${p.id}`,
        full_name: p.name,
        email: `${p.id.toLowerCase()}@platform.demo`,
        phone: `+91 982010${String(1000 + idx)}`,
        avatar_url: p.photoUrl || null,
        city: (p as any).city || p.location || 'Mumbai',
        state: 'Maharashtra',
        role: 'member',
        account_status: 'active' as const,
        is_reported: 0,
        membership_tier: (p as any).membershipTier || 'Discovery Tier',
        calling_minutes: 30,
        wallet_balance: 500,
        created_at: now,
        updated_at: now,
      })),
    ];

    for (const u of userDocs) {
      await CustomerUserModel.updateOne({ id: u.id }, { $setOnInsert: u }, { upsert: true });
    }
  }

  // 2b. Seed clearly labelled development-only demo test customers (idempotent $setOnInsert)
  if (process.env.NODE_ENV !== 'production') {
    const demoPass = hashPassword(DEV_DEMO_PASSWORD);
    for (const preset of DEV_DEMO_CUSTOMER_PRESETS) {
      await CustomerUserModel.updateOne(
        { id: preset.id },
        {
          $setOnInsert: {
            id: preset.id,
            full_name: preset.fullName,
            email: preset.email.toLowerCase(),
            phone: preset.phone,
            avatar_url: null,
            password_hash: demoPass.hash,
            salt: demoPass.salt,
            city: preset.city,
            state: 'Demo State',
            role: 'member',
            account_status: 'active' as const,
            is_reported: 0,
            membership_tier: 'Dev Demo Tier',
            calling_minutes: 0,
            wallet_balance: preset.walletBalance,
            created_at: now,
            updated_at: now,
          },
        },
        { upsert: true }
      );
    }
  }

  // 3. Seed Matrimonial Profiles
  const profileCount = await MatrimonialProfileModel.countDocuments();
  if (profileCount === 0) {
    for (const p of INITIAL_PROFILES) {
      await MatrimonialProfileModel.updateOne(
        { id: p.id },
        {
          $setOnInsert: {
            id: p.id,
            name: p.name,
            age: p.age,
            gender: p.gender,
            height: p.height,
            profession: (p as any).profession || p.occupation || 'Professional',
            company: p.company || null,
            city: (p as any).city || p.location || 'Mumbai',
            education: p.education,
            religion: p.religion,
            caste: (p as any).caste || p.community || null,
            mother_tongue: p.motherTongue,
            bio: p.bio,
            photo_url: p.photoUrl,
            gallery: p.gallery || [],
            verified: p.verifiedStatus === 'demo_verified',
            connection_status: p.connectionStatus || 'none',
            is_shortlisted: Boolean(p.isShortlisted),
            is_reported: false,
            visibility: 'visible',
            featured: true,
            created_at: now,
            updated_at: now,
          },
        },
        { upsert: true }
      );
    }
  }

  // 4. Seed Astrologers (15 featured astrologers + 1 pending applicant)
  for (const a of INITIAL_ASTROLOGERS) {
    const availStatus = a.availabilityStatus || (a.isOnline ? 'online' : 'offline');
    const audioRate = a.audioRatePerMinute ?? Math.round((a.chatRatePerMinute + a.videoRatePerMinute) / 2);
    await AstrologerModel.updateOne(
      { id: a.id },
      {
        $setOnInsert: {
          id: a.id,
          name: a.name,
          email: `${a.id}@astrology.platform`,
          phone: '+91 98201 00000',
          title: a.title,
          experience_years: a.experienceYears,
          rating: a.rating,
          reviews_count: a.reviewsCount,
          consultations_count: a.consultationsCount,
          total_consultation_minutes: a.totalConsultationMinutes ?? a.consultationsCount * 14,
          specialties: (a as any).specialties || a.expertise || [],
          languages: a.languages || [],
          qualifications: a.qualifications || ['Jyotish Acharya', 'Verified Vedic Practitioner'],
          chat_rate_per_min: a.chatRatePerMinute,
          audio_rate_per_min: audioRate,
          video_rate_per_min: a.videoRatePerMinute,
          photo_url: a.photoUrl,
          bio: a.bio,
          is_online: availStatus === 'online',
          availability_status: availStatus,
          mode_availability: {
            chat: { enabled: availStatus === 'online', wait_minutes: availStatus === 'busy' ? 10 : 0 },
            audio: { enabled: availStatus === 'online', wait_minutes: availStatus === 'busy' ? 12 : 0 },
            video: { enabled: availStatus === 'online', wait_minutes: availStatus === 'busy' ? 15 : 0 },
          },
          avg_connection_seconds: a.avgConnectionSeconds ?? 40,
          is_celebrity: Boolean(a.isCelebrity ?? a.consultationsCount >= 3500),
          is_featured: true,
          status: 'approved',
          visibility: 'visible',
          verification_badge: (a as any).verificationBadge || a.specialtyTag || 'Vedic Certified',
          applied_at: now,
          approved_at: now,
          created_at: now,
          updated_at: now,
        },
      },
      { upsert: true }
    );
  }

  // 4b. Seed Default Admin-Configurable Consultation Billing Policy & Recharge Packages
  await ConsultationBillingPolicyModel.updateOne(
    { id: DEFAULT_BILLING_POLICY_ID },
    {
      $setOnInsert: {
        id: DEFAULT_BILLING_POLICY_ID,
        minimum_starting_minutes: 1,
        minimum_flat_floor_inr: 0,
        allow_free_trial_without_wallet: true,
        recharge_packages: DEFAULT_RECHARGE_PACKAGE_CONFIGS,
        updated_at: now,
        updated_by: 'system',
      },
    },
    { upsert: true }
  );

  // 4c. Seed Verified Astrologer Reviews (idempotent)
  const existingReviewCount = await AstrologerReviewModel.countDocuments();
  if (existingReviewCount === 0) {
    const seedReviews = [
      {
        id: 'rev_astro_05_1',
        astrologer_id: 'astro_05',
        customer_id: INITIAL_USER.id,
        customer_name: 'Arjun Mehra',
        consultation_mode: 'chat' as const,
        rating: 5,
        content: 'Dr. Meera explained my 7th house Venus placement and upcoming Jupiter transit with remarkable clarity. Her guidance on marriage timing was calm, structured, and reassuring.',
        astrologer_reply: 'Thank you Arjun ji. Wishing you clarity and harmony as Jupiter enters your favorable cycle.',
        astrologer_reply_at: '2026-11-18T10:30:00.000Z',
        helpful_count: 24,
        is_verified: true,
        created_at: '2026-11-17T14:20:00.000Z',
      },
      {
        id: 'rev_astro_05_2',
        astrologer_id: 'astro_05',
        customer_id: 'usr_prof_f_01',
        customer_name: 'Ananya Deshmukh',
        consultation_mode: 'audio' as const,
        rating: 5,
        content: 'Very patient listener. Checked both Kundlis carefully without rushing and suggested simple daily remedies instead of expensive rituals.',
        astrologer_reply: 'Grateful for your kind words, Ananya. May peace and steadiness stay with your family.',
        astrologer_reply_at: '2026-11-10T09:15:00.000Z',
        helpful_count: 19,
        is_verified: true,
        created_at: '2026-11-09T18:05:00.000Z',
      },
      {
        id: 'rev_astro_05_3',
        astrologer_id: 'astro_05',
        customer_id: 'usr_prof_f_02',
        customer_name: 'Priyanka Sen',
        consultation_mode: 'video' as const,
        rating: 4,
        content: 'Detailed Dasha timeline walkthrough on video call. Helpful insights for my career relocation decision in early 2027.',
        astrologer_reply: null,
        astrologer_reply_at: null,
        helpful_count: 11,
        is_verified: true,
        created_at: '2026-10-28T11:40:00.000Z',
      },
      {
        id: 'rev_astro_06_1',
        astrologer_id: 'astro_06',
        customer_id: INITIAL_USER.id,
        customer_name: 'Arjun Mehra',
        consultation_mode: 'audio' as const,
        rating: 5,
        content: 'Acharya Rohan used KP sub-lord analysis to pinpoint the exact window for my job switch. Practical, analytical, and completely transparent.',
        astrologer_reply: 'Glad the KP cusp analysis brought clarity, Arjun. Best wishes for your new leadership role.',
        astrologer_reply_at: '2026-11-22T12:00:00.000Z',
        helpful_count: 17,
        is_verified: true,
        created_at: '2026-11-21T16:10:00.000Z',
      },
      {
        id: 'rev_astro_07_1',
        astrologer_id: 'astro_07',
        customer_id: 'usr_prof_f_01',
        customer_name: 'Ananya Deshmukh',
        consultation_mode: 'chat' as const,
        rating: 5,
        content: 'Spot-on Tarot & Numerology reading. Helped me understand relationship communication patterns clearly.',
        astrologer_reply: 'Thank you for trusting the session, Ananya. Stay grounded and open-hearted.',
        astrologer_reply_at: '2026-11-15T15:30:00.000Z',
        helpful_count: 14,
        is_verified: true,
        created_at: '2026-11-14T19:45:00.000Z',
      },
    ];
    for (const rev of seedReviews) {
      await AstrologerReviewModel.updateOne({ id: rev.id }, { $setOnInsert: rev }, { upsert: true });
    }
  }

  await AstrologerModel.updateOne(
    { id: DEMO_PENDING_APPLICANT.id },
    {
      $setOnInsert: {
        id: DEMO_PENDING_APPLICANT.id,
        name: DEMO_PENDING_APPLICANT.name,
        email: DEMO_PENDING_APPLICANT.email,
        phone: DEMO_PENDING_APPLICANT.phone,
        title: DEMO_PENDING_APPLICANT.title,
        experience_years: DEMO_PENDING_APPLICANT.experienceYears,
        rating: 5.0,
        reviews_count: 0,
        specialties: (DEMO_PENDING_APPLICANT as any).specialties || DEMO_PENDING_APPLICANT.expertise || [],
        languages: DEMO_PENDING_APPLICANT.languages || [],
        chat_rate_per_min: DEMO_PENDING_APPLICANT.chatRatePerMinute,
        video_rate_per_min: DEMO_PENDING_APPLICANT.videoRatePerMinute,
        photo_url: DEMO_PENDING_APPLICANT.photoUrl,
        bio: DEMO_PENDING_APPLICANT.bio,
        is_online: false,
        is_featured: false,
        status: 'pending_review',
        visibility: 'hidden',
        verification_badge: 'Document Review',
        applied_at: DEMO_PENDING_APPLICANT.appliedDate || now,
        approved_at: null,
        created_at: now,
        updated_at: now,
      },
    },
    { upsert: true }
  );

  // 5. Seed Consultations
  const consultCount = await ConsultationModel.countDocuments();
  if (consultCount === 0) {
    for (const c of INITIAL_CONSULTATIONS) {
      await ConsultationModel.updateOne(
        { id: c.id },
        {
          $setOnInsert: {
            id: c.id,
            customer_id: INITIAL_USER.id,
            customer_name: INITIAL_USER.fullName,
            astrologer_id: c.astrologerId,
            astrologer_name: c.astrologerName,
            astrologer_photo: c.astrologerPhoto || null,
            astrologer_title: c.astrologerTitle || null,
            type: c.type,
            scheduled_date: c.scheduledDate,
            scheduled_time_slot: c.scheduledTimeSlot,
            duration_minutes: c.durationMinutes,
            status: c.status,
            fee: c.fee,
            birth_details: c.birthDetails || null,
            notes: null,
            created_at: now,
            updated_at: now,
          },
        },
        { upsert: true }
      );
    }
  }

  // 6. Seed Live Sessions
  const liveCount = await LiveSessionModel.countDocuments();
  if (liveCount === 0) {
    for (const s of INITIAL_LIVE_SESSIONS) {
      await LiveSessionModel.updateOne(
        { id: s.id },
        {
          $setOnInsert: {
            id: s.id,
            astrologer_id: s.astrologerId,
            astrologer_name: s.astrologerName,
            astrologer_photo: s.astrologerPhoto || '/images/astrologer_portrait_vedic_1792255854757.jpg',
            title: (s as any).title || s.topic || 'Astrology Live Session',
            topic: s.topic,
            scheduled_time: s.scheduledTime,
            status: s.status || 'live',
            viewer_count: s.viewerCount ?? 0,
            banner_url: (s as any).bannerUrl || s.streamImage || null,
            is_featured: true,
          },
        },
        { upsert: true }
      );
    }
  }

  // 7. Seed Categories
  const catCount = await CategoryModel.countDocuments();
  if (catCount === 0) {
    const categories = [
      { id: 'cat_g_flowers', store_type: 'gifts', name: 'Flowers & Bouquets', slug: 'flowers-bouquets', description: 'Fresh luxury floral arrangements', sort_order: 1 },
      { id: 'cat_g_gourmet', store_type: 'gifts', name: 'Gourmet Gifts', slug: 'gourmet-gifts', description: 'Handcrafted hampers, artisanal chocolates', sort_order: 2 },
      { id: 'cat_g_keepsakes', store_type: 'gifts', name: 'Personalized Keepsakes', slug: 'personalized-keepsakes', description: 'Engraved gifts, bespoke crystal plaques', sort_order: 3 },
      { id: 'cat_g_jewelry', store_type: 'gifts', name: 'Jewelry & Accessories', slug: 'jewelry-accessories', description: 'Gold-plated pendants and cufflink sets', sort_order: 4 },
      { id: 'cat_a_gemstones', store_type: 'astrology', name: 'Gemstones', slug: 'gemstones', description: 'Certified natural astrological gemstones', sort_order: 1 },
      { id: 'cat_a_yantras', store_type: 'astrology', name: 'Yantras & Idols', slug: 'yantras-idols', description: 'Energized copper & brass yantras', sort_order: 2 },
      { id: 'cat_a_rudraksha', store_type: 'astrology', name: 'Rudraksha & Malas', slug: 'rudraksha-malas', description: 'Original Nepal and Java Rudraksha beads', sort_order: 3 },
      { id: 'cat_a_bracelets', store_type: 'astrology', name: 'Astrological Bracelets', slug: 'astrological-bracelets', description: 'Chakra balancing crystal beads', sort_order: 4 },
    ];
    for (const c of categories) {
      await CategoryModel.updateOne(
        { id: c.id },
        { $setOnInsert: { ...c, is_active: true, created_at: now } },
        { upsert: true }
      );
    }
  }

  // 8. Seed Products (Gifts + Astrology)
  for (const p of INITIAL_PRODUCTS) {
    const catId = p.storeType === 'gifts' ? 'cat_g_flowers' : 'cat_a_gemstones';
    await ProductModel.updateOne(
      { id: p.id },
      {
        $setOnInsert: {
          id: p.id,
          store_type: p.storeType,
          name: p.name,
          category: p.category,
          category_id: catId,
          sku: `SKU-${p.id.toUpperCase().slice(0, 8)}`,
          price: p.price,
          sale_price: (p as any).salePrice || p.originalPrice || null,
          stock_quantity: (p as any).stockQuantity ?? 45,
          in_stock: Boolean(p.inStock),
          is_active: true,
          photo_url: p.photoUrl,
          description: p.description,
          rating: p.rating,
          reviews_count: p.reviewsCount,
          specifications: {
            ...(p.specifications || {}),
            ...(p.zodiacSigns ? { _zodiacSigns: p.zodiacSigns.join(',') } : {}),
          },
          created_at: now,
          updated_at: now,
        },
      },
      { upsert: true }
    );
  }

  // 9. Seed Coupons
  const couponCount = await CouponModel.countDocuments();
  if (couponCount === 0) {
    const coupons = [
      {
        id: 'cpn_welcome10',
        store_type: 'gifts',
        code: 'WELCOME10',
        description: '10% off for new matrimonial connections',
        discount_type: 'percentage',
        discount_value: 10,
        min_order_amount: 1000,
        max_discount_amount: 500,
        usage_limit: 200,
        times_used: 14,
        valid_from: '2026-01-01',
        valid_until: '2027-12-31',
        is_active: true,
        created_at: now,
      },
      {
        id: 'cpn_luxury500',
        store_type: 'gifts',
        code: 'LUXURY500',
        description: 'Flat ₹500 discount on luxury hampers',
        discount_type: 'fixed',
        discount_value: 500,
        min_order_amount: 3000,
        max_discount_amount: 500,
        usage_limit: 50,
        times_used: 8,
        valid_from: '2026-01-01',
        valid_until: '2027-12-31',
        is_active: true,
        created_at: now,
      },
      {
        id: 'cpn_festive15',
        store_type: 'gifts',
        code: 'FESTIVE15',
        description: '15% celebration discount',
        discount_type: 'percentage',
        discount_value: 15,
        min_order_amount: 2500,
        max_discount_amount: 1000,
        usage_limit: 100,
        times_used: 22,
        valid_from: '2026-01-01',
        valid_until: '2027-12-31',
        is_active: true,
        created_at: now,
      },
    ];
    for (const c of coupons) {
      await CouponModel.updateOne({ id: c.id }, { $setOnInsert: c }, { upsert: true });
    }
  }

  // 10. Seed Shipping Rules
  const shipCount = await ShippingRuleModel.countDocuments();
  if (shipCount === 0) {
    const rules = [
      { id: 'ship_gifts_std', store_type: 'gifts', name: 'Standard Domestic Gift Delivery', zone_name: 'All India (Metro & Tier 1/2)', base_fee: 150, free_shipping_threshold: 2000, estimated_days: '2 - 4 Business Days', is_active: true },
      { id: 'ship_gifts_exp', store_type: 'gifts', name: 'Express White-Glove Handover', zone_name: 'Metro Hubs Only', base_fee: 350, free_shipping_threshold: 5000, estimated_days: 'Next Day Guaranteed', is_active: true },
      { id: 'ship_astro_std', store_type: 'astrology', name: 'Insured Vedic Relic & Gem Shipping', zone_name: 'All India Secure Transit', base_fee: 200, free_shipping_threshold: 2500, estimated_days: '3 - 5 Business Days', is_active: true },
    ];
    for (const r of rules) {
      await ShippingRuleModel.updateOne({ id: r.id }, { $setOnInsert: r }, { upsert: true });
    }
  }

  // 11. Seed Orders
  const orderCount = await OrderModel.countDocuments();
  if (orderCount === 0) {
    for (const o of INITIAL_ORDERS) {
      await OrderModel.updateOne(
        { id: o.id },
        {
          $setOnInsert: {
            id: o.id,
            store_type: 'gifts',
            tracking_number: o.trackingNumber,
            customer_id: INITIAL_USER.id,
            customer_name: INITIAL_USER.fullName,
            customer_email: INITIAL_USER.email,
            customer_phone: INITIAL_USER.phone,
            delivery_address: (o as any).shippingAddress || o.deliveryAddress || 'Delivery Address',
            items: o.items || [],
            subtotal: o.subtotal || o.totalAmount,
            discount_amount: 0,
            coupon_code: null,
            shipping_fee: o.shippingFee || 0,
            total_amount: o.totalAmount,
            payment_status: 'Paid (Demo)',
            order_status: o.status,
            created_at: (o as any).orderDate || o.date || now,
            updated_at: now,
          },
        },
        { upsert: true }
      );
    }

    for (const o of INITIAL_ASTRO_ORDERS) {
      await OrderModel.updateOne(
        { id: o.id },
        {
          $setOnInsert: {
            id: o.id,
            store_type: 'astrology',
            tracking_number: o.trackingNumber,
            customer_id: INITIAL_USER.id,
            customer_name: INITIAL_USER.fullName,
            customer_email: INITIAL_USER.email,
            customer_phone: INITIAL_USER.phone,
            delivery_address: (o as any).shippingAddress || o.deliveryAddress || 'Delivery Address',
            items: o.items || [],
            subtotal: o.subtotal || o.totalAmount,
            discount_amount: 0,
            coupon_code: null,
            shipping_fee: o.shippingFee || 0,
            total_amount: o.totalAmount,
            payment_status: 'Paid (Demo)',
            order_status: o.status,
            created_at: (o as any).orderDate || o.date || now,
            updated_at: now,
          },
        },
        { upsert: true }
      );
    }
  }

  // 12. Seed Verification Requests
  const verifCount = await IdentityVerificationModel.countDocuments();
  if (verifCount === 0) {
    await IdentityVerificationModel.updateOne(
      { id: 'verif_001' },
      {
        $setOnInsert: {
          id: 'verif_001',
          user_id: INITIAL_USER.id,
          user_name: INITIAL_USER.fullName,
          user_email: INITIAL_USER.email,
          issuing_country: 'India',
          document_type: 'Passport / National ID',
          status: 'pending_review',
          submitted_at: '2026-10-18',
          notes: 'Pending review by Trust & Safety administrator',
        },
      },
      { upsert: true }
    );
  }

  // 13. Seed Platform Settings / Homepage Content
  const contentCount = await HomepageContentModel.countDocuments();
  if (contentCount === 0) {
    await HomepageContentModel.updateOne(
      { id: 'matrimonial_home' },
      {
        $setOnInsert: {
          id: 'matrimonial_home',
          hero_headline: 'Find Your Life Partner with Intentional Values',
          hero_tagline: 'A thoughtful, dignified matchmaking space for verified adults seeking long-term companionship.',
          about_text: 'Our matrimonial platform is dedicated to authentic, verified, family-respecting companionship.',
          footer_text: 'Matrimonial & Astrology Unified Customer Platform. All rights reserved.',
          featured_ids: ['match_01', 'match_02', 'match_03'],
          reels_config: ['mreel_01', 'mreel_02'],
          updated_at: now,
        },
      },
      { upsert: true }
    );

    await HomepageContentModel.updateOne(
      { id: 'astrology_home' },
      {
        $setOnInsert: {
          id: 'astrology_home',
          hero_headline: 'Talk to Verified Astrologers & Unlock Cosmic Insights',
          hero_tagline: 'Authentic Vedic calculations, instant live video consultations, and certified sacred remedies.',
          about_text: 'Vedic astrology guidance guided by scholars with decades of sacred tradition.',
          footer_text: 'Astrology Guidance & Sacred Gemstones. All rights reserved.',
          featured_ids: ['astro_01', 'astro_02', 'astro_03'],
          reels_config: ['areel_01', 'areel_02'],
          updated_at: now,
        },
      },
      { upsert: true }
    );
  }

  // 14. Seed Flagged Chats
  const flaggedCount = await FlaggedChatModel.countDocuments();
  if (flaggedCount === 0) {
    await FlaggedChatModel.updateOne(
      { id: 'flag_001' },
      {
        $setOnInsert: {
          id: 'flag_001',
          chat_type: 'matrimonial',
          conversation_id: 'mconv_02',
          reported_by: 'Priya Sharma',
          reported_user: 'Anonymous Member',
          reason: 'Inappropriate solicitations',
          snippet: 'Hey, can we talk outside this app right now?',
          status: 'pending',
          created_at: now,
        },
      },
      { upsert: true }
    );

    await FlaggedChatModel.updateOne(
      { id: 'flag_002' },
      {
        $setOnInsert: {
          id: 'flag_002',
          chat_type: 'astrology',
          conversation_id: 'aconv_03',
          reported_by: 'Rahul Verma',
          reported_user: 'Unverified Caller',
          reason: 'Offensive language during consultation',
          snippet: 'Consultation note: client repeatedly challenged practitioner respectfully, practitioner flagged audio review.',
          status: 'pending',
          created_at: now,
        },
      },
      { upsert: true }
    );
  }

  // 15. Seed Horoscope IST Rollover Settings & Initial 12-Sign Readings
  const effectiveTodayIst = getEffectiveIstToday(DEFAULT_PUBLISH_TIME_IST);
  await HoroscopeSettingsModel.updateOne(
    { id: 'default' },
    {
      $setOnInsert: {
        id: 'default',
        publish_time_ist: DEFAULT_PUBLISH_TIME_IST,
        timezone: 'Asia/Kolkata',
        last_rollover_date_ist: effectiveTodayIst,
        updated_at: now,
      },
    },
    { upsert: true }
  );

  const horoscopeBulkOps: any[] = [];
  for (const z of ZODIAC_SIGNS) {
    for (const dayOffset of [-1, 0, 1]) {
      const rec = generateHoroscopeRecord({
        sign: z.slug,
        period: 'daily',
        offset: dayOffset,
        publishTimeIst: DEFAULT_PUBLISH_TIME_IST,
      });
      horoscopeBulkOps.push({
        updateOne: {
          filter: { id: rec.id },
          update: {
            $setOnInsert: {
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
              updated_at: now,
            },
          },
          upsert: true,
        },
      });
    }

    for (const per of ['weekly', 'monthly', 'yearly'] as const) {
      const rec = generateHoroscopeRecord({
        sign: z.slug,
        period: per,
        offset: 0,
        publishTimeIst: DEFAULT_PUBLISH_TIME_IST,
      });
      horoscopeBulkOps.push({
        updateOne: {
          filter: { id: rec.id },
          update: {
            $setOnInsert: {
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
              updated_at: now,
            },
          },
          upsert: true,
        },
      });
    }
  }

  if (horoscopeBulkOps.length > 0) {
    await HoroscopeEntryModel.bulkWrite(horoscopeBulkOps, { ordered: false });
  }

  console.log('[MongoDB Seed] Safe idempotent MongoDB Atlas seeding completed successfully.');
}
