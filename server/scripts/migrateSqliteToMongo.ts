/**
 * ASTRO MILAAN — Repeatable, Idempotent SQLite Export -> MongoDB Atlas Migration Module & CLI
 *
 * Reads the pre-migration SQLite snapshot (`.backups/pre-mongodb/sqlite-export.json`),
 * transforms SQLite 0/1 flags and JSON text columns into native MongoDB types,
 * upserts all 19 collections into MongoDB Atlas (`astromilaan`) using `$setOnInsert`
 * (never duplicating records and never overwriting live Atlas updates),
 * builds Mongoose indexes, and verifies post-migration counts.
 *
 * CLI Usage:
 *   MONGODB_URI="mongodb+srv://..." MONGODB_DB_NAME="astromilaan" npm run db:migrate:mongo
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectToMongoDB, disconnectFromMongoDB, maskMongoUri } from '../db/database';
import {
  ALL_MODELS,
  AdminUserModel,
  AdminSessionModel,
  AdminAuditLogModel,
  CustomerUserModel,
  IdentityVerificationModel,
  MatrimonialProfileModel,
  ConnectionRequestModel,
  AstrologerModel,
  ConsultationModel,
  LiveSessionModel,
  CategoryModel,
  ProductModel,
  CouponModel,
  ShippingRuleModel,
  OrderModel,
  HomepageContentModel,
  FlaggedChatModel,
  HoroscopeSettingsModel,
  HoroscopeEntryModel,
} from '../db/models';

type RawRow = Record<string, any>;

export interface CollectionMigrationResult {
  table: string;
  collection: string;
  source: number;
  inserted: number;
  alreadyPresent: number;
  atlas: number;
}

export interface MigrationSummary {
  results: CollectionMigrationResult[];
  totalSource: number;
  totalInserted: number;
  totalAtlas: number;
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object') return value as T;
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

async function upsertIdempotent(
  model: any,
  rows: RawRow[],
  keyField: string,
  transform: (row: RawRow) => Record<string, unknown>
): Promise<{ source: number; inserted: number; alreadyPresent: number; atlas: number }> {
  let inserted = 0;
  let alreadyPresent = 0;

  if (rows.length > 0) {
    const ops = rows.map(row => {
      const doc = transform(row);
      return {
        updateOne: {
          filter: { [keyField]: doc[keyField] },
          update: { $setOnInsert: doc },
          upsert: true,
        },
      };
    });
    const res = await model.bulkWrite(ops, { ordered: false });
    inserted = res.upsertedCount ?? 0;
    alreadyPresent = res.matchedCount ?? 0;
  }

  const atlas = await model.countDocuments({});
  return {
    source: rows.length,
    inserted,
    alreadyPresent,
    atlas,
  };
}

export function getSqliteExportPath(): string {
  return path.resolve(process.cwd(), '.backups', 'pre-mongodb', 'sqlite-export.json');
}

/**
 * Runs an idempotent, non-destructive migration from `.backups/pre-mongodb/sqlite-export.json`
 * into the already-connected MongoDB Atlas `astromilaan` database.
 */
export async function migrateSqliteExportToMongo(): Promise<MigrationSummary> {
  const exportPath = getSqliteExportPath();

  if (!fs.existsSync(exportPath)) {
    throw new Error(`SQLite export snapshot not found at ${exportPath}`);
  }

  const snapshot = JSON.parse(fs.readFileSync(exportPath, 'utf-8')) as Record<string, RawRow[]>;

  // Sync all Mongoose indexes first
  for (const model of ALL_MODELS) {
    await model.createIndexes();
  }

  const results: CollectionMigrationResult[] = [];

  const run = async (
    table: string,
    model: any,
    keyField: string,
    transform: (r: RawRow) => Record<string, unknown>
  ) => {
    const rows = Array.isArray(snapshot[table]) ? snapshot[table] : [];
    const res = await upsertIdempotent(model, rows, keyField, transform);
    results.push({
      table,
      collection: model.collection.name,
      source: res.source,
      inserted: res.inserted,
      alreadyPresent: res.alreadyPresent,
      atlas: res.atlas,
    });
  };

  await run('admin_users', AdminUserModel, 'id', r => ({
    id: r.id,
    email: String(r.email).toLowerCase().trim(),
    name: r.name,
    password_hash: r.password_hash,
    salt: r.salt,
    role: r.role || 'admin',
    status: r.status || 'active',
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
    last_login_at: r.last_login_at ?? null,
  }));

  await run('admin_sessions', AdminSessionModel, 'token', r => ({
    token: r.token,
    admin_id: r.admin_id,
    created_at: r.created_at,
    expires_at: r.expires_at,
    expires_at_date: new Date(r.expires_at),
  }));

  await run('admin_audit_logs', AdminAuditLogModel, 'id', r => ({
    id: r.id,
    admin_id: r.admin_id,
    admin_email: r.admin_email,
    action: r.action,
    target_type: r.target_type,
    target_id: r.target_id,
    details: parseJson(r.details, null),
    created_at: r.created_at,
  }));

  await run('customer_users', CustomerUserModel, 'id', r => ({
    id: r.id,
    full_name: r.full_name,
    email: String(r.email).toLowerCase().trim(),
    phone: r.phone,
    avatar_url: r.avatar_url ?? null,
    city: r.city ?? null,
    state: r.state ?? null,
    role: r.role || 'member',
    account_status: r.account_status || 'active',
    is_reported: Number(r.is_reported ?? 0),
    report_reason: r.report_reason ?? null,
    membership_tier: r.membership_tier || 'Standard',
    calling_minutes: Number(r.calling_minutes ?? 12.5),
    wallet_balance: Number(r.wallet_balance ?? 240),
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
  }));

  await run('identity_verifications', IdentityVerificationModel, 'id', r => ({
    id: r.id,
    user_id: r.user_id,
    user_name: r.user_name,
    user_email: r.user_email,
    issuing_country: r.issuing_country,
    document_type: r.document_type,
    status: r.status || 'pending_review',
    submitted_at: r.submitted_at,
    reviewed_at: r.reviewed_at ?? null,
    reviewed_by: r.reviewed_by ?? null,
    rejection_reason: r.rejection_reason ?? null,
    notes: r.notes ?? null,
  }));

  await run('matrimonial_profiles', MatrimonialProfileModel, 'id', r => ({
    id: r.id,
    name: r.name,
    age: Number(r.age),
    gender: r.gender,
    height: r.height,
    profession: r.profession,
    company: r.company ?? null,
    city: r.city,
    education: r.education,
    religion: r.religion,
    caste: r.caste ?? null,
    mother_tongue: r.mother_tongue,
    bio: r.bio,
    photo_url: r.photo_url,
    gallery: parseJson<string[]>(r.gallery, []),
    verified: Boolean(r.verified),
    connection_status: r.connection_status || 'none',
    is_shortlisted: Boolean(r.is_shortlisted),
    is_reported: Boolean(r.is_reported),
    report_reason: r.report_reason ?? null,
    visibility: r.visibility || 'visible',
    featured: Boolean(r.featured),
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
  }));

  await run('connection_requests', ConnectionRequestModel, 'id', r => ({
    id: r.id,
    sender_id: r.sender_id,
    sender_name: r.sender_name,
    receiver_id: r.receiver_id,
    receiver_name: r.receiver_name,
    status: r.status || 'pending',
    note: r.note ?? null,
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
  }));

  await run('astrologers', AstrologerModel, 'id', r => ({
    id: r.id,
    name: r.name,
    email: r.email ? String(r.email).toLowerCase().trim() : null,
    phone: r.phone ?? null,
    title: r.title,
    experience_years: Number(r.experience_years ?? 5),
    rating: Number(r.rating ?? 5.0),
    reviews_count: Number(r.reviews_count ?? 0),
    specialties: parseJson<string[]>(r.specialties, []),
    languages: parseJson<string[]>(r.languages, []),
    chat_rate_per_min: Number(r.chat_rate_per_min ?? 40),
    video_rate_per_min: Number(r.video_rate_per_min ?? 60),
    photo_url: r.photo_url,
    bio: r.bio,
    is_online: Boolean(r.is_online),
    is_featured: Boolean(r.is_featured),
    status: r.status || 'approved',
    visibility: r.visibility || 'visible',
    verification_badge: r.verification_badge || 'Vedic Certified',
    applied_at: r.applied_at ?? null,
    approved_at: r.approved_at ?? null,
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
  }));

  await run('consultations', ConsultationModel, 'id', r => ({
    id: r.id,
    customer_id: r.customer_id,
    customer_name: r.customer_name,
    astrologer_id: r.astrologer_id,
    astrologer_name: r.astrologer_name,
    astrologer_photo: r.astrologer_photo ?? null,
    astrologer_title: r.astrologer_title ?? null,
    type: r.type,
    scheduled_date: r.scheduled_date,
    scheduled_time_slot: r.scheduled_time_slot,
    duration_minutes: Number(r.duration_minutes ?? 30),
    status: r.status || 'requested',
    fee: Number(r.fee ?? 0),
    birth_details: parseJson(r.birth_details, null),
    notes: r.notes ?? null,
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
  }));

  await run('live_sessions', LiveSessionModel, 'id', r => ({
    id: r.id,
    astrologer_id: r.astrologer_id,
    astrologer_name: r.astrologer_name,
    astrologer_photo: r.astrologer_photo,
    title: r.title,
    topic: r.topic,
    scheduled_time: r.scheduled_time,
    status: r.status || 'upcoming',
    viewer_count: Number(r.viewer_count ?? 0),
    banner_url: r.banner_url ?? null,
    is_featured: Boolean(r.is_featured),
  }));

  await run('categories', CategoryModel, 'id', r => ({
    id: r.id,
    store_type: r.store_type,
    name: r.name,
    slug: r.slug,
    description: r.description ?? null,
    sort_order: Number(r.sort_order ?? 0),
    is_active: Boolean(r.is_active),
    created_at: r.created_at,
  }));

  await run('products', ProductModel, 'id', r => ({
    id: r.id,
    store_type: r.store_type,
    name: r.name,
    category: r.category,
    category_id: r.category_id ?? null,
    sku: r.sku ?? null,
    price: Number(r.price),
    sale_price: r.sale_price !== null && r.sale_price !== undefined ? Number(r.sale_price) : null,
    stock_quantity: Number(r.stock_quantity ?? 50),
    in_stock: Boolean(r.in_stock),
    is_active: Boolean(r.is_active),
    photo_url: r.photo_url,
    description: r.description,
    rating: Number(r.rating ?? 5.0),
    reviews_count: Number(r.reviews_count ?? 0),
    specifications: parseJson<Record<string, unknown>>(r.specifications, {}),
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
  }));

  await run('coupons', CouponModel, 'id', r => ({
    id: r.id,
    store_type: r.store_type || 'gifts',
    code: String(r.code).toUpperCase().trim(),
    description: r.description ?? null,
    discount_type: r.discount_type,
    discount_value: Number(r.discount_value),
    min_order_amount: Number(r.min_order_amount ?? 0),
    max_discount_amount:
      r.max_discount_amount !== null && r.max_discount_amount !== undefined
        ? Number(r.max_discount_amount)
        : null,
    usage_limit: Number(r.usage_limit ?? 100),
    times_used: Number(r.times_used ?? 0),
    valid_from: r.valid_from,
    valid_until: r.valid_until,
    is_active: Boolean(r.is_active),
    created_at: r.created_at,
  }));

  await run('shipping_rules', ShippingRuleModel, 'id', r => ({
    id: r.id,
    store_type: r.store_type || 'gifts',
    name: r.name,
    zone_name: r.zone_name,
    base_fee: Number(r.base_fee),
    free_shipping_threshold: Number(r.free_shipping_threshold ?? 2000),
    estimated_days: r.estimated_days,
    is_active: Boolean(r.is_active),
  }));

  await run('orders', OrderModel, 'id', r => ({
    id: r.id,
    store_type: r.store_type,
    tracking_number: r.tracking_number,
    customer_id: r.customer_id,
    customer_name: r.customer_name,
    customer_email: r.customer_email ?? null,
    customer_phone: r.customer_phone,
    delivery_address: r.delivery_address,
    items: parseJson<Record<string, unknown>[]>(r.items, []),
    subtotal: Number(r.subtotal),
    discount_amount: Number(r.discount_amount ?? 0),
    coupon_code: r.coupon_code ?? null,
    shipping_fee: Number(r.shipping_fee ?? 0),
    total_amount: Number(r.total_amount),
    payment_status: r.payment_status || 'Paid (Demo)',
    order_status: r.order_status || 'Processing',
    created_at: r.created_at,
    updated_at: r.updated_at || r.created_at,
  }));

  await run('homepage_content', HomepageContentModel, 'id', r => ({
    id: r.id,
    hero_headline: r.hero_headline,
    hero_tagline: r.hero_tagline,
    about_text: r.about_text ?? null,
    footer_text: r.footer_text ?? null,
    featured_ids: parseJson<string[]>(r.featured_ids, []),
    reels_config: parseJson<string[]>(r.reels_config, []),
    updated_at: r.updated_at,
  }));

  await run('flagged_chats', FlaggedChatModel, 'id', r => ({
    id: r.id,
    chat_type: r.chat_type,
    conversation_id: r.conversation_id,
    reported_by: r.reported_by,
    reported_user: r.reported_user,
    reason: r.reason,
    snippet: r.snippet,
    status: r.status || 'pending',
    admin_notes: r.admin_notes ?? null,
    created_at: r.created_at,
  }));

  await run('horoscope_settings', HoroscopeSettingsModel, 'id', r => ({
    id: r.id,
    publish_time_ist: r.publish_time_ist || '00:05',
    timezone: r.timezone || 'Asia/Kolkata',
    last_rollover_date_ist: r.last_rollover_date_ist,
    updated_at: r.updated_at,
  }));

  await run('horoscope_entries', HoroscopeEntryModel, 'id', r => ({
    id: r.id,
    sign: r.sign,
    period: r.period,
    start_date: r.start_date,
    end_date: r.end_date,
    display_date_label: r.display_date_label,
    lucky_color: r.lucky_color,
    lucky_number: Number(r.lucky_number),
    mood: r.mood,
    cosmic_highlight: r.cosmic_highlight,
    overview: r.overview,
    overall: parseJson<Record<string, unknown>>(r.overall_json ?? r.overall, {}),
    love: parseJson<Record<string, unknown>>(r.love_json ?? r.love, {}),
    career: parseJson<Record<string, unknown>>(r.career_json ?? r.career, {}),
    money: parseJson<Record<string, unknown>>(r.money_json ?? r.money, {}),
    wellbeing: parseJson<Record<string, unknown>>(r.wellbeing_json ?? r.wellbeing, {}),
    updated_at: r.updated_at,
  }));

  const totalSource = results.reduce((sum, item) => sum + item.source, 0);
  const totalInserted = results.reduce((sum, item) => sum + item.inserted, 0);
  const totalAtlas = results.reduce((sum, item) => sum + item.atlas, 0);

  return { results, totalSource, totalInserted, totalAtlas };
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  (async () => {
    console.log('[Migrate] Connecting to MongoDB Atlas...');
    await connectToMongoDB();
    const summary = await migrateSqliteExportToMongo();

    console.log('\n[Migrate] Migration verification summary (SQLite export -> MongoDB Atlas):');
    console.table(summary.results);
    console.log(
      `[Migrate] Completed. Source records: ${summary.totalSource}, Newly inserted: ${summary.totalInserted}, Total Atlas records: ${summary.totalAtlas}.`
    );

    await disconnectFromMongoDB();
  })().catch(async (err) => {
    console.error('[Migrate] Failed:', maskMongoUri(err instanceof Error ? err.message : String(err)));
    await disconnectFromMongoDB().catch(() => {});
    process.exit(1);
  });
}
