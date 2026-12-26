/**
 * ASTRO MILAAN — MongoDB Atlas Mongoose Schemas & Models (Database: `astromilaan`)
 *
 * Defines every persistent collection actually required by the ASTRO MILAAN modules:
 *   - Admin Panel: admin_users, admin_sessions (TTL), admin_audit_logs, platform_settings, flagged_chats
 *   - Customer & Matrimonial: users, matrimonial_profiles, identity_verifications, matrimonial_interests
 *   - Astrology & Astrologer Portal: astrologers, consultations, live_sessions, horoscope_settings, horoscope_entries
 *   - Gifts Store & Astrology Store: categories, products, coupons, shipping_rules, orders
 */
import mongoose, { Schema, Model } from 'mongoose';

const baseSchemaOptions = {
  versionKey: false,
  timestamps: false,
} as const;

// ---------------------------------------------------------------------------
// 1. Admin Users (`admin_users`)
// ---------------------------------------------------------------------------
export interface IAdminUser {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  salt: string;
  role: 'super_admin' | 'admin' | 'moderator';
  status: 'active' | 'suspended';
  created_at: string;
  updated_at?: string;
  last_login_at?: string | null;
}

const AdminUserSchema = new Schema<IAdminUser>(
  {
    id: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    password_hash: { type: String, required: true },
    salt: { type: String, required: true },
    role: { type: String, enum: ['super_admin', 'admin', 'moderator'], default: 'admin', required: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', required: true, index: true },
    created_at: { type: String, required: true },
    updated_at: { type: String },
    last_login_at: { type: String, default: null },
  },
  { ...baseSchemaOptions, collection: 'admin_users' }
);

// ---------------------------------------------------------------------------
// 2. Admin Sessions (`admin_sessions`) with MongoDB TTL Index
// ---------------------------------------------------------------------------
export interface IAdminSession {
  token: string;
  admin_id: string;
  created_at: string;
  expires_at: string;
  expires_at_date: Date;
}

const AdminSessionSchema = new Schema<IAdminSession>(
  {
    token: { type: String, required: true, unique: true, index: true },
    admin_id: { type: String, required: true, index: true },
    created_at: { type: String, required: true },
    expires_at: { type: String, required: true },
    expires_at_date: { type: Date, required: true },
  },
  { ...baseSchemaOptions, collection: 'admin_sessions' }
);
AdminSessionSchema.index({ expires_at_date: 1 }, { expireAfterSeconds: 0 });

// ---------------------------------------------------------------------------
// 3. Admin Audit Logs (`admin_audit_logs`)
// ---------------------------------------------------------------------------
export interface IAdminAuditLog {
  id: string;
  admin_id: string;
  admin_email: string;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

const AdminAuditLogSchema = new Schema<IAdminAuditLog>(
  {
    id: { type: String, required: true, unique: true },
    admin_id: { type: String, required: true, index: true },
    admin_email: { type: String, required: true },
    action: { type: String, required: true, index: true },
    target_type: { type: String, required: true, index: true },
    target_id: { type: String, required: true },
    details: { type: Schema.Types.Mixed, default: null },
    created_at: { type: String, required: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'admin_audit_logs' }
);

// ---------------------------------------------------------------------------
// 4. Customer Users (`users`) — Aligns with existing Atlas `users` collection
// ---------------------------------------------------------------------------
export interface ICustomerAddress {
  id: string;
  full_name: string;
  mobile: string;
  house_flat_building: string;
  street_area: string;
  landmark?: string | null;
  country: string;
  state: string;
  city: string;
  pin_code: string;
  address_type: 'Home' | 'Office' | 'Other';
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface ICustomerUser {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  mobile?: string | null;
  password_hash?: string | null;
  salt?: string | null;
  avatar_url?: string | null;
  profile_photo_url?: string | null;
  gender?: 'Male' | 'Female' | 'Other' | null;
  date_of_birth?: string | null;
  time_of_birth?: string | null;
  place_of_birth?: string | null;
  birth_country?: string | null;
  birth_state?: string | null;
  birth_city?: string | null;
  current_location?: string | null;
  marital_status?: string | null;
  occupation?: string | null;
  birth_latitude?: number | null;
  birth_longitude?: number | null;
  birth_timezone?: string | null;
  birth_timezone_offset?: number | null;
  moon_sign_rashi?: string | null;
  moon_sign_sanskrit?: string | null;
  moon_sign_english?: string | null;
  nakshatra?: string | null;
  nakshatra_pada?: number | null;
  ascendant_lagna?: string | null;
  ayanamsha_system?: string | null;
  ayanamsha_value_deg?: number | null;
  kundli_status?: 'CALCULATED' | 'PENDING';
  kundli_calculated_at?: string | null;
  saved_addresses?: ICustomerAddress[];
  city?: string | null;
  state?: string | null;
  role: string;
  account_status: 'active' | 'suspended';
  mobile_verified?: boolean;
  email_verified?: boolean;
  profile_completed?: boolean;
  profile_completion_percent?: number;
  registration_source?: string;
  last_login_at?: string | null;
  is_reported: number;
  report_reason?: string | null;
  membership_tier: string;
  calling_minutes: number;
  wallet_balance: number;
  created_at: string;
  updated_at: string;
}

const CustomerAddressSubSchema = new Schema<ICustomerAddress>(
  {
    id: { type: String, required: true },
    full_name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    house_flat_building: { type: String, required: true, trim: true },
    street_area: { type: String, required: true, trim: true },
    landmark: { type: String, default: null, trim: true },
    country: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    pin_code: { type: String, required: true, trim: true },
    address_type: { type: String, enum: ['Home', 'Office', 'Other'], default: 'Home' },
    is_default: { type: Boolean, default: false },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  { _id: false, versionKey: false }
);

const CustomerUserSchema = new Schema<ICustomerUser>(
  {
    id: { type: String, required: true, unique: true, index: true },
    full_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    mobile: { type: String, trim: true, default: undefined },
    password_hash: { type: String, default: null },
    salt: { type: String, default: null },
    avatar_url: { type: String, default: null },
    profile_photo_url: { type: String, default: null },
    gender: { type: String, enum: ['Male', 'Female', 'Other', null], default: null },
    date_of_birth: { type: String, default: null },
    time_of_birth: { type: String, default: null },
    place_of_birth: { type: String, default: null },
    birth_country: { type: String, default: null },
    birth_state: { type: String, default: null },
    birth_city: { type: String, default: null },
    current_location: { type: String, default: null },
    marital_status: { type: String, default: null },
    occupation: { type: String, default: null },
    birth_latitude: { type: Number, default: null },
    birth_longitude: { type: Number, default: null },
    birth_timezone: { type: String, default: null },
    birth_timezone_offset: { type: Number, default: null },
    moon_sign_rashi: { type: String, default: null },
    moon_sign_sanskrit: { type: String, default: null },
    moon_sign_english: { type: String, default: null },
    nakshatra: { type: String, default: null },
    nakshatra_pada: { type: Number, default: null },
    ascendant_lagna: { type: String, default: null },
    ayanamsha_system: { type: String, default: null },
    ayanamsha_value_deg: { type: Number, default: null },
    kundli_status: { type: String, enum: ['CALCULATED', 'PENDING'], default: 'PENDING' },
    kundli_calculated_at: { type: String, default: null },
    saved_addresses: { type: [CustomerAddressSubSchema], default: [] },
    city: { type: String, default: null },
    state: { type: String, default: null },
    role: { type: String, default: 'CUSTOMER', index: true },
    account_status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    mobile_verified: { type: Boolean, default: false, index: true },
    email_verified: { type: Boolean, default: false },
    profile_completed: { type: Boolean, default: false, index: true },
    profile_completion_percent: { type: Number, default: 0, min: 0, max: 100 },
    registration_source: { type: String, default: 'ASTRO_MILAAN', index: true },
    last_login_at: { type: String, default: null },
    is_reported: { type: Number, default: 0, index: true },
    report_reason: { type: String, default: null },
    membership_tier: { type: String, default: 'Standard' },
    calling_minutes: { type: Number, default: 12.5 },
    wallet_balance: { type: Number, default: 0, min: 0 },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'users' }
);
CustomerUserSchema.index({ mobile: 1 }, { unique: true, sparse: true });

// ---------------------------------------------------------------------------
// 5. Identity Verifications (`identity_verifications`)
// ---------------------------------------------------------------------------
export interface IIdentityVerification {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  issuing_country: string;
  document_type: string;
  status: 'pending_review' | 'verified' | 'rejected';
  submitted_at: string;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  rejection_reason?: string | null;
  notes?: string | null;
}

const IdentityVerificationSchema = new Schema<IIdentityVerification>(
  {
    id: { type: String, required: true, unique: true, index: true },
    user_id: { type: String, required: true, index: true },
    user_name: { type: String, required: true },
    user_email: { type: String, required: true },
    issuing_country: { type: String, required: true },
    document_type: { type: String, required: true },
    status: { type: String, enum: ['pending_review', 'verified', 'rejected'], default: 'pending_review', index: true },
    submitted_at: { type: String, required: true, index: true },
    reviewed_at: { type: String, default: null },
    reviewed_by: { type: String, default: null },
    rejection_reason: { type: String, default: null },
    notes: { type: String, default: null },
  },
  { ...baseSchemaOptions, collection: 'identity_verifications' }
);

// ---------------------------------------------------------------------------
// 6. Matrimonial Profiles (`matrimonial_profiles`)
// ---------------------------------------------------------------------------
export interface IMatrimonialProfile {
  id: string;
  name: string;
  age: number;
  gender: string;
  height: string;
  profession: string;
  company?: string | null;
  city: string;
  education: string;
  religion: string;
  caste?: string | null;
  mother_tongue: string;
  bio: string;
  photo_url: string;
  gallery: string[];
  verified: boolean;
  connection_status: string;
  is_shortlisted: boolean;
  is_reported: boolean;
  report_reason?: string | null;
  visibility: 'visible' | 'hidden';
  featured: boolean;
  created_at: string;
  updated_at: string;
}

const MatrimonialProfileSchema = new Schema<IMatrimonialProfile>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 18, max: 100 },
    gender: { type: String, required: true },
    height: { type: String, required: true },
    profession: { type: String, required: true },
    company: { type: String, default: null },
    city: { type: String, required: true, index: true },
    education: { type: String, required: true },
    religion: { type: String, required: true, index: true },
    caste: { type: String, default: null },
    mother_tongue: { type: String, required: true },
    bio: { type: String, required: true },
    photo_url: { type: String, required: true },
    gallery: { type: [String], default: [] },
    verified: { type: Boolean, default: false, index: true },
    connection_status: { type: String, default: 'none' },
    is_shortlisted: { type: Boolean, default: false },
    is_reported: { type: Boolean, default: false, index: true },
    report_reason: { type: String, default: null },
    visibility: { type: String, enum: ['visible', 'hidden'], default: 'visible', index: true },
    featured: { type: Boolean, default: false },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'matrimonial_profiles' }
);

// ---------------------------------------------------------------------------
// 7. Matrimonial Interest / Connection Requests (`matrimonial_interests`)
// ---------------------------------------------------------------------------
export interface IConnectionRequest {
  id: string;
  sender_id: string;
  sender_name: string;
  receiver_id: string;
  receiver_name: string;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'none';
  note?: string | null;
  created_at: string;
  updated_at: string;
}

const ConnectionRequestSchema = new Schema<IConnectionRequest>(
  {
    id: { type: String, required: true, unique: true, index: true },
    sender_id: { type: String, required: true, index: true },
    sender_name: { type: String, required: true },
    receiver_id: { type: String, required: true, index: true },
    receiver_name: { type: String, required: true },
    status: { type: String, enum: ['pending', 'accepted', 'declined', 'withdrawn', 'none'], default: 'pending', index: true },
    note: { type: String, default: null },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'matrimonial_interests' }
);

// ---------------------------------------------------------------------------
// 8. Astrologers (`astrologers`)
// ---------------------------------------------------------------------------
export interface IAstrologerModeAvailability {
  chat: { enabled: boolean; wait_minutes: number };
  audio: { enabled: boolean; wait_minutes: number };
  video: { enabled: boolean; wait_minutes: number };
}

export interface IAstrologer {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  title: string;
  experience_years: number;
  rating: number;
  reviews_count: number;
  consultations_count?: number;
  total_consultation_minutes?: number;
  specialties: string[];
  languages: string[];
  qualifications?: string[];
  chat_rate_per_min: number;
  audio_rate_per_min?: number;
  video_rate_per_min: number;
  photo_url: string;
  bio: string;
  is_online: boolean;
  availability_status?: 'online' | 'busy' | 'offline';
  mode_availability?: IAstrologerModeAvailability;
  avg_connection_seconds?: number;
  is_celebrity?: boolean;
  is_featured: boolean;
  status: 'pending_review' | 'approved' | 'rejected' | 'suspended';
  visibility: 'visible' | 'hidden';
  verification_badge: string;
  available_slots?: string[];
  packages?: Record<string, unknown>[];
  applied_at?: string | null;
  approved_at?: string | null;
  created_at: string;
  updated_at: string;
}

const AstrologerSchema = new Schema<IAstrologer>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: null, lowercase: true, trim: true },
    phone: { type: String, default: null },
    title: { type: String, required: true },
    experience_years: { type: Number, required: true, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews_count: { type: Number, default: 0, min: 0 },
    consultations_count: { type: Number, default: 0, min: 0 },
    total_consultation_minutes: { type: Number, default: 0, min: 0 },
    specialties: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    qualifications: { type: [String], default: [] },
    chat_rate_per_min: { type: Number, required: true, min: 0 },
    audio_rate_per_min: { type: Number, min: 0 },
    video_rate_per_min: { type: Number, required: true, min: 0 },
    photo_url: { type: String, required: true },
    bio: { type: String, required: true },
    is_online: { type: Boolean, default: true, index: true },
    availability_status: {
      type: String,
      enum: ['online', 'busy', 'offline'],
      default: 'online',
      index: true,
    },
    mode_availability: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    avg_connection_seconds: { type: Number, default: 45, min: 5 },
    is_celebrity: { type: Boolean, default: false },
    is_featured: { type: Boolean, default: false },
    status: { type: String, enum: ['pending_review', 'approved', 'rejected', 'suspended'], default: 'approved', index: true },
    visibility: { type: String, enum: ['visible', 'hidden'], default: 'visible', index: true },
    verification_badge: { type: String, default: 'Vedic Certified' },
    available_slots: { type: [String], default: undefined },
    packages: { type: [Schema.Types.Mixed] as any, default: undefined },
    applied_at: { type: String, default: null },
    approved_at: { type: String, default: null },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'astrologers' }
);
AstrologerSchema.index({ status: 1, visibility: 1, is_online: -1, rating: -1 });

// ---------------------------------------------------------------------------
// 9. Consultations (`consultations`)
// ---------------------------------------------------------------------------
export interface IConsultation {
  id: string;
  customer_id: string;
  customer_name: string;
  astrologer_id: string;
  astrologer_name: string;
  astrologer_photo?: string | null;
  astrologer_title?: string | null;
  type: 'chat' | 'audio' | 'video';
  scheduled_date: string;
  scheduled_time_slot: string;
  duration_minutes: number;
  status: 'requested' | 'scheduled' | 'in_progress' | 'completed' | 'declined' | 'cancelled';
  payment_status?: string;
  fee: number;
  birth_details?: Record<string, unknown> | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

const ConsultationSchema = new Schema<IConsultation>(
  {
    id: { type: String, required: true, unique: true, index: true },
    customer_id: { type: String, required: true, index: true },
    customer_name: { type: String, required: true },
    astrologer_id: { type: String, required: true, index: true },
    astrologer_name: { type: String, required: true },
    astrologer_photo: { type: String, default: null },
    astrologer_title: { type: String, default: null },
    type: { type: String, enum: ['chat', 'audio', 'video'], required: true },
    scheduled_date: { type: String, required: true, index: true },
    scheduled_time_slot: { type: String, required: true },
    duration_minutes: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['requested', 'scheduled', 'in_progress', 'completed', 'declined', 'cancelled'],
      default: 'requested',
      index: true,
    },
    payment_status: { type: String, default: 'Pending' },
    fee: { type: Number, required: true, min: 0 },
    birth_details: { type: Schema.Types.Mixed, default: null },
    notes: { type: String, default: null },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'consultations' }
);

// ---------------------------------------------------------------------------
// 10. Live Sessions (`live_sessions`)
// ---------------------------------------------------------------------------
export interface ILiveSession {
  id: string;
  astrologer_id: string;
  astrologer_name: string;
  astrologer_photo: string;
  title: string;
  topic: string;
  scheduled_time: string;
  status: 'live' | 'upcoming' | 'ended';
  viewer_count: number;
  banner_url?: string | null;
  is_featured: boolean;
}

const LiveSessionSchema = new Schema<ILiveSession>(
  {
    id: { type: String, required: true, unique: true, index: true },
    astrologer_id: { type: String, required: true, index: true },
    astrologer_name: { type: String, required: true },
    astrologer_photo: { type: String, required: true },
    title: { type: String, required: true },
    topic: { type: String, required: true },
    scheduled_time: { type: String, required: true, index: true },
    status: { type: String, enum: ['live', 'upcoming', 'ended'], default: 'upcoming', index: true },
    viewer_count: { type: Number, default: 0 },
    banner_url: { type: String, default: null },
    is_featured: { type: Boolean, default: false },
  },
  { ...baseSchemaOptions, collection: 'live_sessions' }
);

// ---------------------------------------------------------------------------
// 11. Store Categories (`categories`)
// ---------------------------------------------------------------------------
export interface ICategory {
  id: string;
  store_type: 'gifts' | 'astrology';
  name: string;
  slug: string;
  description?: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

const CategorySchema = new Schema<ICategory>(
  {
    id: { type: String, required: true, unique: true, index: true },
    store_type: { type: String, enum: ['gifts', 'astrology'], required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String, default: null },
    sort_order: { type: Number, default: 0 },
    is_active: { type: Boolean, default: true, index: true },
    created_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'categories' }
);
CategorySchema.index({ store_type: 1, slug: 1 }, { unique: true });

// ---------------------------------------------------------------------------
// 12. Store Products (`products`)
// ---------------------------------------------------------------------------
export interface IProduct {
  id: string;
  store_type: 'gifts' | 'astrology';
  name: string;
  category: string;
  category_id?: string | null;
  sku?: string | null;
  price: number;
  sale_price?: number | null;
  stock_quantity: number;
  in_stock: boolean;
  is_active: boolean;
  photo_url: string;
  description: string;
  rating: number;
  reviews_count: number;
  specifications: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

const ProductSchema = new Schema<IProduct>(
  {
    id: { type: String, required: true, unique: true, index: true },
    store_type: { type: String, enum: ['gifts', 'astrology'], required: true, index: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    category_id: { type: String, default: null, index: true },
    sku: { type: String, default: null },
    price: { type: Number, required: true, min: 0 },
    sale_price: { type: Number, default: null },
    stock_quantity: { type: Number, default: 50, min: 0 },
    in_stock: { type: Boolean, default: true, index: true },
    is_active: { type: Boolean, default: true, index: true },
    photo_url: { type: String, required: true },
    description: { type: String, required: true },
    rating: { type: Number, default: 5.0 },
    reviews_count: { type: Number, default: 0 },
    specifications: { type: Schema.Types.Mixed, default: {} },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'products' }
);
ProductSchema.index({ store_type: 1, is_active: 1, in_stock: 1, rating: -1 });

// ---------------------------------------------------------------------------
// 13. Coupons (`coupons`)
// ---------------------------------------------------------------------------
export interface ICoupon {
  id: string;
  store_type: 'gifts' | 'astrology';
  code: string;
  description?: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount?: number | null;
  usage_limit: number;
  times_used: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
  created_at: string;
}

const CouponSchema = new Schema<ICoupon>(
  {
    id: { type: String, required: true, unique: true, index: true },
    store_type: { type: String, enum: ['gifts', 'astrology'], default: 'gifts', index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, default: null },
    discount_type: { type: String, enum: ['percentage', 'fixed'], required: true },
    discount_value: { type: Number, required: true, min: 0 },
    min_order_amount: { type: Number, default: 0, min: 0 },
    max_discount_amount: { type: Number, default: null },
    usage_limit: { type: Number, default: 100, min: 1 },
    times_used: { type: Number, default: 0, min: 0 },
    valid_from: { type: String, required: true },
    valid_until: { type: String, required: true },
    is_active: { type: Boolean, default: true, index: true },
    created_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'coupons' }
);

// ---------------------------------------------------------------------------
// 14. Shipping Rules (`shipping_rules`)
// ---------------------------------------------------------------------------
export interface IShippingRule {
  id: string;
  store_type: 'gifts' | 'astrology';
  name: string;
  zone_name: string;
  base_fee: number;
  free_shipping_threshold: number;
  estimated_days: string;
  is_active: boolean;
}

const ShippingRuleSchema = new Schema<IShippingRule>(
  {
    id: { type: String, required: true, unique: true, index: true },
    store_type: { type: String, enum: ['gifts', 'astrology'], default: 'gifts', index: true },
    name: { type: String, required: true, trim: true },
    zone_name: { type: String, required: true },
    base_fee: { type: Number, required: true, min: 0 },
    free_shipping_threshold: { type: Number, default: 2000, min: 0 },
    estimated_days: { type: String, required: true },
    is_active: { type: Boolean, default: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'shipping_rules' }
);

// ---------------------------------------------------------------------------
// 15. Orders (`orders`)
// ---------------------------------------------------------------------------
export interface IOrderTimelineStep {
  status: string;
  timestamp: string;
  note?: string | null;
}

export interface IOrder {
  id: string;
  store_type: 'gifts' | 'astrology';
  tracking_number: string;
  customer_id: string;
  customer_name: string;
  customer_email?: string | null;
  customer_phone: string;
  delivery_address: string;
  delivery_address_id?: string | null;
  items: Record<string, unknown>[];
  subtotal: number;
  discount_amount: number;
  coupon_code?: string | null;
  shipping_fee: number;
  total_amount: number;
  payment_status: string;
  order_status: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned';
  delivery_status?: string;
  shipping_carrier?: string | null;
  estimated_delivery?: string | null;
  status_timeline?: IOrderTimelineStep[];
  created_at: string;
  updated_at: string;
}

const OrderSchema = new Schema<IOrder>(
  {
    id: { type: String, required: true, unique: true, index: true },
    store_type: { type: String, enum: ['gifts', 'astrology'], required: true, index: true },
    tracking_number: { type: String, required: true, index: true },
    customer_id: { type: String, required: true, index: true },
    customer_name: { type: String, required: true },
    customer_email: { type: String, default: null },
    customer_phone: { type: String, required: true },
    delivery_address: { type: String, required: true },
    delivery_address_id: { type: String, default: null },
    items: { type: [Schema.Types.Mixed] as any, required: true, default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    discount_amount: { type: Number, default: 0, min: 0 },
    coupon_code: { type: String, default: null },
    shipping_fee: { type: Number, default: 0, min: 0 },
    total_amount: { type: Number, required: true, min: 0 },
    payment_status: { type: String, default: 'Paid (Demo)', required: true },
    order_status: {
      type: String,
      enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'],
      default: 'Processing',
      index: true,
    },
    delivery_status: { type: String, default: 'Order Confirmed' },
    shipping_carrier: { type: String, default: 'ASTRO MILAAN Insured Logistics' },
    estimated_delivery: { type: String, default: '4–5 Business Days' },
    status_timeline: { type: [Schema.Types.Mixed] as any, default: [] },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'orders' }
);
OrderSchema.index({ store_type: 1, created_at: -1 });

// ---------------------------------------------------------------------------
// 16. Platform Settings / Homepage Content (`platform_settings`)
// ---------------------------------------------------------------------------
export interface IHomepageContent {
  id: string;
  hero_headline: string;
  hero_tagline: string;
  about_text?: string | null;
  footer_text?: string | null;
  featured_ids: string[];
  reels_config: string[];
  updated_at: string;
}

const HomepageContentSchema = new Schema<IHomepageContent>(
  {
    id: { type: String, required: true, unique: true, index: true },
    hero_headline: { type: String, required: true },
    hero_tagline: { type: String, required: true },
    about_text: { type: String, default: null },
    footer_text: { type: String, default: null },
    featured_ids: { type: [String], default: [] },
    reels_config: { type: [String], default: [] },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'platform_settings' }
);

// ---------------------------------------------------------------------------
// 17. Flagged Chats (`flagged_chats`)
// ---------------------------------------------------------------------------
export interface IFlaggedChat {
  id: string;
  chat_type: 'matrimonial' | 'astrology';
  conversation_id: string;
  reported_by: string;
  reported_user: string;
  reason: string;
  snippet: string;
  status: 'pending' | 'resolved' | 'dismissed';
  admin_notes?: string | null;
  created_at: string;
}

const FlaggedChatSchema = new Schema<IFlaggedChat>(
  {
    id: { type: String, required: true, unique: true, index: true },
    chat_type: { type: String, enum: ['matrimonial', 'astrology'], required: true, index: true },
    conversation_id: { type: String, required: true },
    reported_by: { type: String, required: true },
    reported_user: { type: String, required: true },
    reason: { type: String, required: true },
    snippet: { type: String, required: true },
    status: { type: String, enum: ['pending', 'resolved', 'dismissed'], default: 'pending', index: true },
    admin_notes: { type: String, default: null },
    created_at: { type: String, required: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'flagged_chats' }
);

// ---------------------------------------------------------------------------
// 18. Horoscope Settings (`horoscope_settings`)
// ---------------------------------------------------------------------------
export interface IHoroscopeSettings {
  id: string;
  publish_time_ist: string;
  timezone: string;
  last_rollover_date_ist: string;
  updated_at: string;
}

const HoroscopeSettingsSchema = new Schema<IHoroscopeSettings>(
  {
    id: { type: String, required: true, unique: true, index: true },
    publish_time_ist: { type: String, required: true, default: '00:05' },
    timezone: { type: String, required: true, default: 'Asia/Kolkata' },
    last_rollover_date_ist: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'horoscope_settings' }
);

// ---------------------------------------------------------------------------
// 19. Horoscope Entries (`horoscope_entries`)
// ---------------------------------------------------------------------------
export interface IHoroscopeEntry {
  id: string;
  sign: string;
  period: 'daily' | 'weekly' | 'monthly' | 'yearly';
  start_date: string;
  end_date: string;
  display_date_label: string;
  lucky_color: string;
  lucky_number: number;
  mood: string;
  cosmic_highlight: string;
  overview: string;
  overall: Record<string, unknown>;
  love: Record<string, unknown>;
  career: Record<string, unknown>;
  money: Record<string, unknown>;
  wellbeing: Record<string, unknown>;
  updated_at: string;
}

const HoroscopeEntrySchema = new Schema<IHoroscopeEntry>(
  {
    id: { type: String, required: true, unique: true, index: true },
    sign: { type: String, required: true },
    period: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'], required: true },
    start_date: { type: String, required: true },
    end_date: { type: String, required: true },
    display_date_label: { type: String, required: true },
    lucky_color: { type: String, required: true },
    lucky_number: { type: Number, required: true },
    mood: { type: String, required: true },
    cosmic_highlight: { type: String, required: true },
    overview: { type: String, required: true },
    overall: { type: Schema.Types.Mixed, required: true },
    love: { type: Schema.Types.Mixed, required: true },
    career: { type: Schema.Types.Mixed, required: true },
    money: { type: Schema.Types.Mixed, required: true },
    wellbeing: { type: Schema.Types.Mixed, required: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'horoscope_entries' }
);
HoroscopeEntrySchema.index({ sign: 1, period: 1, start_date: 1 });

// ---------------------------------------------------------------------------
// 20. Saved Calculator Birth Profiles (`saved_birth_profiles`)
// ---------------------------------------------------------------------------
export interface ISavedBirthProfile {
  account_key: string;
  profile_id: string;
  label: string;
  relation: 'self' | 'partner' | 'family' | 'friend' | 'other';
  full_name: string;
  gender: 'male' | 'female' | 'other';
  dob: string;
  tob: string;
  time_unknown: boolean;
  place: string;
  city_name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezone: number;
  timezone_id: string;
  is_default: boolean;
  updated_at: string;
}

const SavedBirthProfileSchema = new Schema<ISavedBirthProfile>(
  {
    account_key: { type: String, required: true, index: true },
    profile_id: { type: String, required: true },
    label: { type: String, required: true },
    relation: {
      type: String,
      enum: ['self', 'partner', 'family', 'friend', 'other'],
      default: 'self',
    },
    full_name: { type: String, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
    dob: { type: String, required: true },
    tob: { type: String, required: true, default: '09:30' },
    time_unknown: { type: Boolean, default: false },
    place: { type: String, required: true },
    city_name: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    timezone: { type: Number, required: true },
    timezone_id: { type: String, required: true },
    is_default: { type: Boolean, default: false },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'saved_birth_profiles' }
);
SavedBirthProfileSchema.index({ account_key: 1, profile_id: 1 }, { unique: true });

// ---------------------------------------------------------------------------
// 21. Customer Sessions (`customer_sessions`) with MongoDB TTL Index
// ---------------------------------------------------------------------------
export interface ICustomerSession {
  token: string;
  customer_id: string;
  created_at: string;
  expires_at: string;
  expires_at_date: Date;
}

const CustomerSessionSchema = new Schema<ICustomerSession>(
  {
    token: { type: String, required: true, unique: true, index: true },
    customer_id: { type: String, required: true, index: true },
    created_at: { type: String, required: true },
    expires_at: { type: String, required: true },
    expires_at_date: { type: Date, required: true },
  },
  { ...baseSchemaOptions, collection: 'customer_sessions' }
);
CustomerSessionSchema.index({ expires_at_date: 1 }, { expireAfterSeconds: 0 });

// ---------------------------------------------------------------------------
// 22. Astrologer Verified Reviews (`astrologer_reviews`)
// ---------------------------------------------------------------------------
export interface IAstrologerReview {
  id: string;
  astrologer_id: string;
  customer_id: string;
  customer_name: string;
  consultation_mode: 'chat' | 'audio' | 'video';
  rating: number;
  content: string;
  astrologer_reply?: string | null;
  astrologer_reply_at?: string | null;
  helpful_count: number;
  is_verified: boolean;
  created_at: string;
}

const AstrologerReviewSchema = new Schema<IAstrologerReview>(
  {
    id: { type: String, required: true, unique: true, index: true },
    astrologer_id: { type: String, required: true, index: true },
    customer_id: { type: String, required: true, index: true },
    customer_name: { type: String, required: true, trim: true },
    consultation_mode: { type: String, enum: ['chat', 'audio', 'video'], default: 'chat' },
    rating: { type: Number, required: true, min: 1, max: 5, index: true },
    content: { type: String, required: true, trim: true },
    astrologer_reply: { type: String, default: null },
    astrologer_reply_at: { type: String, default: null },
    helpful_count: { type: Number, default: 0, min: 0, index: true },
    is_verified: { type: Boolean, default: true },
    created_at: { type: String, required: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'astrologer_reviews' }
);
AstrologerReviewSchema.index({ astrologer_id: 1, created_at: -1 });
AstrologerReviewSchema.index({ astrologer_id: 1, helpful_count: -1 });
AstrologerReviewSchema.index({ astrologer_id: 1, rating: -1 });

// ---------------------------------------------------------------------------
// 23. Consultation Billing Policy & Recharge Packages (`consultation_billing_policies`)
// ---------------------------------------------------------------------------
export interface IRechargePackageConfig {
  id: string;
  base_amount: number;
  bonus_percent: number;
  validity_days?: number | null;
  label?: string | null;
  is_popular?: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface IConsultationBillingPolicy {
  id: string;
  minimum_starting_minutes: number;
  minimum_flat_floor_inr: number;
  allow_free_trial_without_wallet: boolean;
  recharge_packages: IRechargePackageConfig[];
  updated_at: string;
  updated_by?: string | null;
}

const ConsultationBillingPolicySchema = new Schema<IConsultationBillingPolicy>(
  {
    id: { type: String, required: true, unique: true, index: true },
    minimum_starting_minutes: { type: Number, required: true, default: 1, min: 1, max: 60 },
    minimum_flat_floor_inr: { type: Number, required: true, default: 0, min: 0 },
    allow_free_trial_without_wallet: { type: Boolean, required: true, default: true },
    recharge_packages: { type: [Schema.Types.Mixed] as any, default: [] },
    updated_at: { type: String, required: true },
    updated_by: { type: String, default: null },
  },
  { ...baseSchemaOptions, collection: 'consultation_billing_policies' }
);

// ---------------------------------------------------------------------------
// 24. Consultation Initiation Lock (`consultation_initiation_locks`) — Race Guard
// ---------------------------------------------------------------------------
export interface IConsultationInitiationLock {
  customer_id: string;
  astrologer_id: string;
  mode: 'chat' | 'audio' | 'video';
  request_id: string;
  created_at: string;
  expires_at_date: Date;
}

const ConsultationInitiationLockSchema = new Schema<IConsultationInitiationLock>(
  {
    customer_id: { type: String, required: true, unique: true, index: true },
    astrologer_id: { type: String, required: true },
    mode: { type: String, enum: ['chat', 'audio', 'video'], required: true },
    request_id: { type: String, required: true },
    created_at: { type: String, required: true },
    expires_at_date: { type: Date, required: true },
  },
  { ...baseSchemaOptions, collection: 'consultation_initiation_locks' }
);
ConsultationInitiationLockSchema.index({ expires_at_date: 1 }, { expireAfterSeconds: 0 });

// ---------------------------------------------------------------------------
// 25. Customer OTPs (`customer_otps`) with MongoDB TTL Index
// ---------------------------------------------------------------------------
export interface ICustomerOtp {
  id: string;
  mobile: string;
  purpose: string;
  otp_hash: string;
  otp_salt: string;
  attempts: number;
  max_attempts: number;
  consumed_at: string | null;
  created_at: string;
  created_at_date: Date;
  expires_at: string;
  expires_at_date: Date;
}

const CustomerOtpSchema = new Schema<ICustomerOtp>(
  {
    id: { type: String, required: true, unique: true, index: true },
    mobile: { type: String, required: true, index: true },
    purpose: { type: String, required: true, default: 'CUSTOMER_REGISTRATION', index: true },
    otp_hash: { type: String, required: true },
    otp_salt: { type: String, required: true },
    attempts: { type: Number, required: true, default: 0, min: 0 },
    max_attempts: { type: Number, required: true, default: 5, min: 1 },
    consumed_at: { type: String, default: null },
    created_at: { type: String, required: true },
    created_at_date: { type: Date, required: true, index: true },
    expires_at: { type: String, required: true },
    expires_at_date: { type: Date, required: true },
  },
  { ...baseSchemaOptions, collection: 'customer_otps' }
);
CustomerOtpSchema.index({ expires_at_date: 1 }, { expireAfterSeconds: 0 });
CustomerOtpSchema.index({ mobile: 1, purpose: 1, created_at_date: -1 });

// ---------------------------------------------------------------------------
// 26. Wallet Transactions (`wallet_transactions`)
// ---------------------------------------------------------------------------
export type WalletTransactionStatus = 'completed' | 'pending' | 'failed' | 'cancelled' | 'reversed';

export interface IWalletTransaction {
  id: string;
  customer_id: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  status: WalletTransactionStatus;
  reference_id?: string | null;
  order_id?: string | null;
  recharge_amount?: number | null;
  bonus_percent?: number | null;
  bonus_amount?: number | null;
  total_credited_amount?: number | null;
  debit_amount?: number | null;
  payment_method?: string | null;
  payment_gateway?: string | null;
  is_test_mode?: boolean;
  idempotency_key?: string | null;
  failure_reason?: string | null;
  completed_at?: string | null;
  updated_at?: string | null;
  created_at: string;
}

const WalletTransactionSchema = new Schema<IWalletTransaction>(
  {
    id: { type: String, required: true, unique: true, index: true },
    customer_id: { type: String, required: true, index: true },
    type: { type: String, enum: ['credit', 'debit'], required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['completed', 'pending', 'failed', 'cancelled', 'reversed'],
      default: 'completed',
      index: true,
    },
    reference_id: { type: String, default: null },
    order_id: { type: String, default: null, index: true },
    recharge_amount: { type: Number, default: null, min: 0 },
    bonus_percent: { type: Number, default: null, min: 0 },
    bonus_amount: { type: Number, default: null, min: 0 },
    total_credited_amount: { type: Number, default: null, min: 0 },
    debit_amount: { type: Number, default: null, min: 0 },
    payment_method: { type: String, default: null, trim: true },
    payment_gateway: { type: String, default: null, trim: true },
    is_test_mode: { type: Boolean, default: false },
    idempotency_key: { type: String, default: null, trim: true },
    failure_reason: { type: String, default: null, trim: true },
    completed_at: { type: String, default: null },
    updated_at: { type: String, default: null },
    created_at: { type: String, required: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'wallet_transactions' }
);
WalletTransactionSchema.index({ customer_id: 1, created_at: -1 });
WalletTransactionSchema.index(
  { customer_id: 1, idempotency_key: 1 },
  { unique: true, partialFilterExpression: { idempotency_key: { $type: 'string' } } }
);

// ---------------------------------------------------------------------------
// 27. Dedicated Astrology Customers (`astrology_customers`) — Milestone B
// Strictly isolated from legacy `users`, Matrimonial, Astrologer Portal, and Admin.
// ---------------------------------------------------------------------------
export type AstrologyCustomerAccountStatus =
  | 'pending_verification'
  | 'active'
  | 'suspended'
  | 'deactivated';

export type AstrologyProfileCompletionStatus = 'incomplete' | 'partial' | 'complete';

export type AstrologyLegacyLinkStatus = 'none' | 'pending_verification' | 'verified';

export interface IAstrologyCustomer {
  customer_id: string;
  full_name: string;
  email: string;
  mobile_number: string;
  // Current Location
  country: string;
  state: string;
  city: string;
  complete_address?: string | null;
  postal_code?: string | null;
  // Personal Information
  profile_photo_url?: string | null;
  gender?: 'Male' | 'Female' | 'Other' | null;
  date_of_birth?: string | null;
  marital_status?: string | null;
  occupation?: string | null;
  // Birth Details (dedicated to this Astrology Customer, not saved_birth_profiles)
  birth_date?: string | null;
  birth_time?: string | null;
  birth_country?: string | null;
  birth_state?: string | null;
  birth_city?: string | null;
  birth_place?: string | null;
  birth_latitude?: number | null;
  birth_longitude?: number | null;
  birth_timezone?: string | null;
  birth_timezone_offset?: number | null;
  moon_sign_rashi?: string | null;
  nakshatra?: string | null;
  ascendant_lagna?: string | null;
  kundli_status?: 'CALCULATED' | 'PENDING';
  kundli_calculated_at?: string | null;
  // Saved Delivery Addresses
  saved_addresses?: ICustomerAddress[];
  // Wallet (authoritative real DB balance — never mutated from client/localStorage)
  wallet_balance: number;
  // Security & Verification
  password_hash: string;
  password_salt: string;
  account_status: AstrologyCustomerAccountStatus;
  email_verified: boolean;
  mobile_verified: boolean;
  profile_completion_status: AstrologyProfileCompletionStatus;
  profile_completion_percent: number;
  // Safe Verified Legacy Link (never guessed by name; preserves legacy `users` untouched)
  legacy_link_status: AstrologyLegacyLinkStatus;
  verified_legacy_customer_id?: string | null;
  legacy_linked_at?: string | null;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

const AstrologyCustomerSchema = new Schema<IAstrologyCustomer>(
  {
    customer_id: { type: String, required: true, unique: true, index: true, trim: true },
    full_name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
      index: true,
    },
    mobile_number: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^[6-9]\d{9}$/,
      index: true,
    },
    // Current Location
    country: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    state: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    city: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    complete_address: { type: String, default: null, trim: true, maxlength: 300 },
    postal_code: { type: String, default: null, trim: true, maxlength: 20 },
    // Personal Information
    profile_photo_url: { type: String, default: null },
    gender: { type: String, enum: ['Male', 'Female', 'Other', null], default: null },
    date_of_birth: { type: String, default: null, trim: true, maxlength: 20 },
    marital_status: { type: String, default: null, trim: true, maxlength: 40 },
    occupation: { type: String, default: null, trim: true, maxlength: 100 },
    // Birth Details
    birth_date: { type: String, default: null, trim: true, maxlength: 20 },
    birth_time: { type: String, default: null, trim: true, maxlength: 20 },
    birth_country: { type: String, default: null, trim: true, maxlength: 80 },
    birth_state: { type: String, default: null, trim: true, maxlength: 80 },
    birth_city: { type: String, default: null, trim: true, maxlength: 80 },
    birth_place: { type: String, default: null, trim: true, maxlength: 160 },
    birth_latitude: { type: Number, default: null },
    birth_longitude: { type: Number, default: null },
    birth_timezone: { type: String, default: null },
    birth_timezone_offset: { type: Number, default: null },
    moon_sign_rashi: { type: String, default: null },
    nakshatra: { type: String, default: null },
    ascendant_lagna: { type: String, default: null },
    kundli_status: { type: String, enum: ['CALCULATED', 'PENDING'], default: 'PENDING' },
    kundli_calculated_at: { type: String, default: null },
    // Saved Addresses
    saved_addresses: { type: [CustomerAddressSubSchema], default: [] },
    // Wallet
    wallet_balance: { type: Number, default: 0, min: 0, required: true },
    // Auth & Status
    password_hash: { type: String, required: true },
    password_salt: { type: String, required: true },
    account_status: {
      type: String,
      enum: ['pending_verification', 'active', 'suspended', 'deactivated'],
      default: 'pending_verification',
      required: true,
      index: true,
    },
    email_verified: { type: Boolean, default: false, required: true, index: true },
    mobile_verified: { type: Boolean, default: false, required: true, index: true },
    profile_completion_status: {
      type: String,
      enum: ['incomplete', 'partial', 'complete'],
      default: 'incomplete',
      required: true,
      index: true,
    },
    profile_completion_percent: { type: Number, default: 0, min: 0, max: 100, required: true },
    legacy_link_status: {
      type: String,
      enum: ['none', 'pending_verification', 'verified'],
      default: 'none',
      required: true,
    },
    verified_legacy_customer_id: { type: String, default: null, index: true },
    legacy_linked_at: { type: String, default: null },
    created_at: { type: String, required: true, index: true },
    updated_at: { type: String, required: true },
    last_login_at: { type: String, default: null },
  },
  { ...baseSchemaOptions, collection: 'astrology_customers' }
);
AstrologyCustomerSchema.index({ account_status: 1, created_at: -1 });

// ---------------------------------------------------------------------------
// 28. Dedicated Astrology Customer Sessions (`astrology_customer_sessions`)
// Stores ONLY SHA-256 token hashes; authenticated exclusively via `astro_customer_session`.
// ---------------------------------------------------------------------------
export interface IAstrologyCustomerSession {
  session_id: string;
  customer_id: string;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
  last_activity_at: Date;
  revoked_at: Date | null;
  user_agent?: string | null;
  ip_address?: string | null;
}

const AstrologyCustomerSessionSchema = new Schema<IAstrologyCustomerSession>(
  {
    session_id: { type: String, required: true, unique: true, index: true },
    customer_id: { type: String, required: true, index: true },
    token_hash: { type: String, required: true, unique: true, index: true },
    expires_at: { type: Date, required: true },
    created_at: { type: Date, required: true },
    last_activity_at: { type: Date, required: true },
    revoked_at: { type: Date, default: null, index: true },
    user_agent: { type: String, default: null, maxlength: 300 },
    ip_address: { type: String, default: null, maxlength: 100 },
  },
  { ...baseSchemaOptions, collection: 'astrology_customer_sessions' }
);
AstrologyCustomerSessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });
AstrologyCustomerSessionSchema.index({ customer_id: 1, revoked_at: 1, expires_at: 1 });

// ---------------------------------------------------------------------------
// 29. Dedicated Astrology Customer OTPs (`astrology_customer_otps`)
// Stores ONLY salted scrypt OTP hashes; never plaintext OTPs.
// ---------------------------------------------------------------------------
export type AstrologyOtpPurpose =
  | 'registration'
  | 'email_verification'
  | 'mobile_verification'
  | 'password_reset';

export type AstrologyOtpChannel = 'mobile' | 'email';

export interface IAstrologyCustomerOtp {
  otp_id: string;
  customer_id: string | null;
  destination: string;
  channel: AstrologyOtpChannel;
  otp_hash: string;
  otp_salt: string;
  purpose: AstrologyOtpPurpose;
  expires_at: Date;
  attempts: number;
  max_attempts: number;
  resend_count: number;
  verified_at: Date | null;
  invalidated_at: Date | null;
  created_at: Date;
}

const AstrologyCustomerOtpSchema = new Schema<IAstrologyCustomerOtp>(
  {
    otp_id: { type: String, required: true, unique: true, index: true },
    customer_id: { type: String, default: null, index: true },
    destination: { type: String, required: true, trim: true, index: true },
    channel: { type: String, enum: ['mobile', 'email'], required: true },
    otp_hash: { type: String, required: true },
    otp_salt: { type: String, required: true },
    purpose: {
      type: String,
      enum: ['registration', 'email_verification', 'mobile_verification', 'password_reset'],
      required: true,
      index: true,
    },
    expires_at: { type: Date, required: true },
    attempts: { type: Number, required: true, default: 0, min: 0 },
    max_attempts: { type: Number, required: true, default: 5, min: 1 },
    resend_count: { type: Number, required: true, default: 0, min: 0 },
    verified_at: { type: Date, default: null },
    invalidated_at: { type: Date, default: null },
    created_at: { type: Date, required: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'astrology_customer_otps' }
);
// Retain expired OTP records briefly (15 min) for resend-window enforcement, then auto-purge via MongoDB TTL.
AstrologyCustomerOtpSchema.index({ expires_at: 1 }, { expireAfterSeconds: 900 });
AstrologyCustomerOtpSchema.index({ destination: 1, purpose: 1, created_at: -1 });
AstrologyCustomerOtpSchema.index({ customer_id: 1, purpose: 1, created_at: -1 });

// ---------------------------------------------------------------------------
// 30. Dedicated Astrology Customer Activities (`astrology_customer_activities`)
// Persists genuine customer & admin events linked to `customer_id`.
// ---------------------------------------------------------------------------
export type AstrologyCustomerActivityType =
  | 'customer_registered'
  | 'profile_updated'
  | 'profile_photo_uploaded'
  | 'address_added'
  | 'address_updated'
  | 'address_deleted'
  | 'consultation_booked'
  | 'consultation_completed'
  | 'product_ordered'
  | 'order_status_updated'
  | 'wallet_recharged'
  | 'wallet_spent';

export interface IAstrologyCustomerActivity {
  activity_id: string;
  customer_id: string;
  event_type: AstrologyCustomerActivityType;
  title: string;
  description?: string | null;
  reference_type?: 'customer' | 'profile' | 'address' | 'consultation' | 'order' | 'wallet' | null;
  reference_id?: string | null;
  actor_role: 'customer' | 'admin' | 'system';
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

const AstrologyCustomerActivitySchema = new Schema<IAstrologyCustomerActivity>(
  {
    activity_id: { type: String, required: true, unique: true, index: true },
    customer_id: { type: String, required: true, index: true },
    event_type: {
      type: String,
      enum: [
        'customer_registered',
        'profile_updated',
        'profile_photo_uploaded',
        'address_added',
        'address_updated',
        'address_deleted',
        'consultation_booked',
        'consultation_completed',
        'product_ordered',
        'order_status_updated',
        'wallet_recharged',
        'wallet_spent',
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true, maxlength: 180 },
    description: { type: String, default: null, maxlength: 500 },
    reference_type: {
      type: String,
      enum: ['customer', 'profile', 'address', 'consultation', 'order', 'wallet', null],
      default: null,
    },
    reference_id: { type: String, default: null, index: true },
    actor_role: { type: String, enum: ['customer', 'admin', 'system'], required: true, default: 'customer' },
    metadata: { type: Schema.Types.Mixed, default: null },
    created_at: { type: String, required: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'astrology_customer_activities' }
);
AstrologyCustomerActivitySchema.index({ customer_id: 1, created_at: -1 });
AstrologyCustomerActivitySchema.index({ customer_id: 1, event_type: 1, reference_id: 1 });

// ---------------------------------------------------------------------------
// 26. Atomic Sequence Counters (`counters`)
// ---------------------------------------------------------------------------
export interface ISequenceCounter {
  _id: string;
  seq: number;
  updated_at: string;
}

const SequenceCounterSchema = new Schema<ISequenceCounter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
    updated_at: { type: String, required: true },
  },
  { versionKey: false, collection: 'counters' }
);

// ---------------------------------------------------------------------------
// 27. Astrologer Onboarding Applications (`astrologer_applications`)
// ---------------------------------------------------------------------------
export type AstrologerApplicationStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED';

export type CredentialEmailDeliveryStatus =
  | 'NOT_APPLICABLE'
  | 'PENDING'
  | 'SENT'
  | 'FAILED'
  | 'RETRY_PENDING';

export interface IAstrologerApplication {
  id: string;
  application_ref: string;
  full_name: string;
  professional_title: string;
  email: string;
  email_normalized: string;
  mobile_number: string;
  mobile_normalized: string;
  years_of_practice: number;
  chat_rate_per_min: number;
  audio_rate_per_min: number;
  video_rate_per_min: number;
  specialties: string[];
  languages: string[];
  biography: string;
  id_doc_type: string;
  id_number_encrypted: string;
  id_number_masked: string;
  id_number_last4: string;
  id_number_hash: string;
  institution_name?: string | null;
  profile_photo_doc_id?: string | null;
  aadhaar_doc_id?: string | null;
  pan_doc_id?: string | null;
  certificate_doc_id?: string | null;
  supporting_doc_id?: string | null;
  declarations_accepted: Record<string, boolean>;
  final_consent_accepted: boolean;
  consent_version: string;
  consent_timestamp: string;
  consent_ip_hash?: string | null;
  status: AstrologerApplicationStatus;
  rejection_reason?: string | null;
  review_notes?: string | null;
  reviewed_by_admin_id?: string | null;
  reviewed_by_admin_email?: string | null;
  reviewed_at?: string | null;
  approved_at?: string | null;
  approved_astrologer_id?: string | null;
  approved_login_id?: string | null;
  credential_email_status: CredentialEmailDeliveryStatus;
  credential_email_attempts: number;
  credential_email_last_attempt_at?: string | null;
  credential_email_sent_at?: string | null;
  credential_email_message_ref?: string | null;
  credential_email_error_category?: string | null;
  rejection_email_status?: CredentialEmailDeliveryStatus;
  rejection_email_sent_at?: string | null;
  submission_source: string;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}

const AstrologerApplicationSchema = new Schema<IAstrologerApplication>(
  {
    id: { type: String, required: true, unique: true, index: true },
    application_ref: { type: String, required: true, unique: true, index: true },
    full_name: { type: String, required: true, trim: true },
    professional_title: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    email_normalized: { type: String, required: true, lowercase: true, trim: true, index: true },
    mobile_number: { type: String, required: true, trim: true },
    mobile_normalized: { type: String, required: true, trim: true, index: true },
    years_of_practice: { type: Number, required: true, min: 1, max: 60 },
    chat_rate_per_min: { type: Number, required: true, min: 10 },
    audio_rate_per_min: { type: Number, required: true, min: 10 },
    video_rate_per_min: { type: Number, required: true, min: 10 },
    specialties: { type: [String], required: true, default: [] },
    languages: { type: [String], required: true, default: [] },
    biography: { type: String, required: true },
    id_doc_type: { type: String, required: true, trim: true },
    id_number_encrypted: { type: String, required: true },
    id_number_masked: { type: String, required: true },
    id_number_last4: { type: String, required: true },
    id_number_hash: { type: String, required: true, index: true },
    institution_name: { type: String, default: null },
    profile_photo_doc_id: { type: String, default: null },
    aadhaar_doc_id: { type: String, default: null },
    pan_doc_id: { type: String, default: null },
    certificate_doc_id: { type: String, default: null },
    supporting_doc_id: { type: String, default: null },
    declarations_accepted: { type: Schema.Types.Mixed, required: true, default: {} },
    final_consent_accepted: { type: Boolean, required: true, default: false },
    consent_version: { type: String, required: true, default: '2026-v1' },
    consent_timestamp: { type: String, required: true },
    consent_ip_hash: { type: String, default: null },
    status: {
      type: String,
      enum: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'],
      default: 'PENDING_REVIEW',
      index: true,
    },
    rejection_reason: { type: String, default: null },
    review_notes: { type: String, default: null },
    reviewed_by_admin_id: { type: String, default: null },
    reviewed_by_admin_email: { type: String, default: null },
    reviewed_at: { type: String, default: null },
    approved_at: { type: String, default: null },
    approved_astrologer_id: { type: String, default: null, index: true },
    approved_login_id: { type: String, default: null, index: true },
    credential_email_status: {
      type: String,
      enum: ['NOT_APPLICABLE', 'PENDING', 'SENT', 'FAILED', 'RETRY_PENDING'],
      default: 'NOT_APPLICABLE',
      index: true,
    },
    credential_email_attempts: { type: Number, default: 0, min: 0 },
    credential_email_last_attempt_at: { type: String, default: null },
    credential_email_sent_at: { type: String, default: null },
    credential_email_message_ref: { type: String, default: null },
    credential_email_error_category: { type: String, default: null },
    rejection_email_status: {
      type: String,
      enum: ['NOT_APPLICABLE', 'PENDING', 'SENT', 'FAILED', 'RETRY_PENDING'],
      default: 'NOT_APPLICABLE',
    },
    rejection_email_sent_at: { type: String, default: null },
    submission_source: { type: String, default: 'ASTROLOGER_ONBOARDING_WEB' },
    submitted_at: { type: String, required: true, index: true },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'astrologer_applications' }
);
// Prevent duplicate active/approved applications with the same normalized email or mobile
AstrologerApplicationSchema.index(
  { email_normalized: 1 },
  {
    unique: true,
    name: 'uniq_active_astro_app_email',
    partialFilterExpression: { status: { $in: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED'] } },
  }
);
AstrologerApplicationSchema.index(
  { mobile_normalized: 1 },
  {
    unique: true,
    name: 'uniq_active_astro_app_mobile',
    partialFilterExpression: { status: { $in: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED'] } },
  }
);
AstrologerApplicationSchema.index({ status: 1, submitted_at: -1 });

// ---------------------------------------------------------------------------
// 28. Astrologer Private Verification Documents (`astrologer_documents`)
// ---------------------------------------------------------------------------
export type AstrologerDocumentType =
  | 'profilePhoto'
  | 'aadhaar'
  | 'pan'
  | 'certificate'
  | 'supporting';

export type AstrologerDocumentVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface IAstrologerDocument {
  id: string;
  application_id?: string | null;
  upload_session_hash?: string | null;
  doc_type: AstrologerDocumentType;
  storage_provider: 'private_local';
  storage_key: string;
  original_filename: string;
  mime_type: string;
  extension: string;
  size_bytes: number;
  sha256_checksum: string;
  is_public: boolean;
  verification_status: AstrologerDocumentVerificationStatus;
  rejection_reason?: string | null;
  reviewer_remarks?: string | null;
  verified_by_admin_id?: string | null;
  verified_by_admin_email?: string | null;
  verified_at?: string | null;
  uploaded_at: string;
  created_at: string;
  updated_at: string;
}

const AstrologerDocumentSchema = new Schema<IAstrologerDocument>(
  {
    id: { type: String, required: true, unique: true, index: true },
    application_id: { type: String, default: null, index: true },
    upload_session_hash: { type: String, default: null, index: true },
    doc_type: {
      type: String,
      enum: ['profilePhoto', 'aadhaar', 'pan', 'certificate', 'supporting'],
      required: true,
      index: true,
    },
    storage_provider: { type: String, enum: ['private_local'], default: 'private_local' },
    storage_key: { type: String, required: true, unique: true },
    original_filename: { type: String, required: true },
    mime_type: { type: String, required: true },
    extension: { type: String, required: true },
    size_bytes: { type: Number, required: true, min: 1 },
    sha256_checksum: { type: String, required: true },
    is_public: { type: Boolean, default: false },
    verification_status: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    rejection_reason: { type: String, default: null },
    reviewer_remarks: { type: String, default: null },
    verified_by_admin_id: { type: String, default: null },
    verified_by_admin_email: { type: String, default: null },
    verified_at: { type: String, default: null },
    uploaded_at: { type: String, required: true },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'astrologer_documents' }
);
AstrologerDocumentSchema.index({ application_id: 1, doc_type: 1 });

// ---------------------------------------------------------------------------
// 29. Dedicated Astrologer Authentication Accounts (`astrologer_accounts`)
// ---------------------------------------------------------------------------
export type AstrologerAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED';

export interface IAstrologerAccount {
  id: string;
  login_id: string;
  application_id: string;
  astrologer_id: string;
  email: string;
  email_normalized: string;
  mobile_normalized: string;
  password_hash: string;
  password_salt: string;
  account_status: AstrologerAccountStatus;
  must_change_password: boolean;
  password_changed_at?: string | null;
  temp_password_issued_at?: string | null;
  login_status: 'NOT_LOGGED_IN' | 'LOGGED_IN';
  last_login_at?: string | null;
  failed_login_attempts: number;
  locked_until?: string | null;
  approved_by_admin_id?: string | null;
  approved_at: string;
  created_at: string;
  updated_at: string;
}

const AstrologerAccountSchema = new Schema<IAstrologerAccount>(
  {
    id: { type: String, required: true, unique: true, index: true },
    login_id: { type: String, required: true, unique: true, index: true },
    application_id: { type: String, required: true, unique: true, index: true },
    astrologer_id: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, trim: true },
    email_normalized: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    mobile_normalized: { type: String, required: true, trim: true, index: true },
    password_hash: { type: String, required: true },
    password_salt: { type: String, required: true },
    account_status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED', 'DISABLED'],
      default: 'ACTIVE',
      index: true,
    },
    must_change_password: { type: Boolean, default: true },
    password_changed_at: { type: String, default: null },
    temp_password_issued_at: { type: String, default: null },
    login_status: {
      type: String,
      enum: ['NOT_LOGGED_IN', 'LOGGED_IN'],
      default: 'NOT_LOGGED_IN',
    },
    last_login_at: { type: String, default: null },
    failed_login_attempts: { type: Number, default: 0, min: 0 },
    locked_until: { type: String, default: null },
    approved_by_admin_id: { type: String, default: null },
    approved_at: { type: String, required: true },
    created_at: { type: String, required: true },
    updated_at: { type: String, required: true },
  },
  { ...baseSchemaOptions, collection: 'astrologer_accounts' }
);

// ---------------------------------------------------------------------------
// 30. Dedicated Astrologer Sessions (`astrologer_sessions`)
// ---------------------------------------------------------------------------
export interface IAstrologerSession {
  token_hash: string;
  account_id: string;
  login_id: string;
  astrologer_id: string;
  created_at: string;
  expires_at: Date;
  last_used_at: string;
  revoked_at?: string | null;
  user_agent?: string | null;
  ip_address?: string | null;
}

const AstrologerSessionSchema = new Schema<IAstrologerSession>(
  {
    token_hash: { type: String, required: true, unique: true, index: true },
    account_id: { type: String, required: true, index: true },
    login_id: { type: String, required: true, index: true },
    astrologer_id: { type: String, required: true, index: true },
    created_at: { type: String, required: true },
    expires_at: { type: Date, required: true, expires: 0 },
    last_used_at: { type: String, required: true },
    revoked_at: { type: String, default: null },
    user_agent: { type: String, default: null },
    ip_address: { type: String, default: null },
  },
  { ...baseSchemaOptions, collection: 'astrologer_sessions' }
);

// ---------------------------------------------------------------------------
// 31. Astrologer Password Reset Tokens (`astrologer_password_reset_tokens`)
// ---------------------------------------------------------------------------
export interface IAstrologerPasswordResetToken {
  token_hash: string;
  account_id: string;
  login_id: string;
  email_normalized: string;
  created_at: string;
  expires_at: Date;
  used_at?: string | null;
  ip_address?: string | null;
}

const AstrologerPasswordResetTokenSchema = new Schema<IAstrologerPasswordResetToken>(
  {
    token_hash: { type: String, required: true, unique: true, index: true },
    account_id: { type: String, required: true, index: true },
    login_id: { type: String, required: true },
    email_normalized: { type: String, required: true, lowercase: true, index: true },
    created_at: { type: String, required: true },
    expires_at: { type: Date, required: true, expires: 0 },
    used_at: { type: String, default: null },
    ip_address: { type: String, default: null },
  },
  { ...baseSchemaOptions, collection: 'astrologer_password_reset_tokens' }
);

// ---------------------------------------------------------------------------
// 32. Astrologer Onboarding & Security Audit Logs (`astrologer_activity_logs`)
// ---------------------------------------------------------------------------
export interface IAstrologerActivityLog {
  id: string;
  event_type: string;
  application_id?: string | null;
  astrologer_id?: string | null;
  account_id?: string | null;
  login_id?: string | null;
  actor_role: 'applicant' | 'astrologer' | 'admin' | 'system';
  actor_id?: string | null;
  actor_email?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

const AstrologerActivityLogSchema = new Schema<IAstrologerActivityLog>(
  {
    id: { type: String, required: true, unique: true, index: true },
    event_type: { type: String, required: true, index: true },
    application_id: { type: String, default: null, index: true },
    astrologer_id: { type: String, default: null, index: true },
    account_id: { type: String, default: null, index: true },
    login_id: { type: String, default: null, index: true },
    actor_role: {
      type: String,
      enum: ['applicant', 'astrologer', 'admin', 'system'],
      required: true,
    },
    actor_id: { type: String, default: null },
    actor_email: { type: String, default: null },
    summary: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: null },
    created_at: { type: String, required: true, index: true },
  },
  { ...baseSchemaOptions, collection: 'astrologer_activity_logs' }
);
AstrologerActivityLogSchema.index({ application_id: 1, created_at: -1 });
AstrologerActivityLogSchema.index({ astrologer_id: 1, created_at: -1 });

function getOrCreateModel<T>(name: string, schema: Schema<any, any, any, any, any, any, any>): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const AdminUserModel = getOrCreateModel<IAdminUser>('AdminUser', AdminUserSchema);
export const AdminSessionModel = getOrCreateModel<IAdminSession>('AdminSession', AdminSessionSchema);
export const AdminAuditLogModel = getOrCreateModel<IAdminAuditLog>('AdminAuditLog', AdminAuditLogSchema);
export const CustomerUserModel = getOrCreateModel<ICustomerUser>('CustomerUser', CustomerUserSchema);
export const CustomerSessionModel = getOrCreateModel<ICustomerSession>('CustomerSession', CustomerSessionSchema);
export const CustomerOtpModel = getOrCreateModel<ICustomerOtp>('CustomerOtp', CustomerOtpSchema);
export const IdentityVerificationModel = getOrCreateModel<IIdentityVerification>('IdentityVerification', IdentityVerificationSchema);
export const MatrimonialProfileModel = getOrCreateModel<IMatrimonialProfile>('MatrimonialProfile', MatrimonialProfileSchema);
export const ConnectionRequestModel = getOrCreateModel<IConnectionRequest>('ConnectionRequest', ConnectionRequestSchema);
export const AstrologerModel = getOrCreateModel<IAstrologer>('Astrologer', AstrologerSchema);
export const AstrologerReviewModel = getOrCreateModel<IAstrologerReview>('AstrologerReview', AstrologerReviewSchema);
export const ConsultationModel = getOrCreateModel<IConsultation>('Consultation', ConsultationSchema);
export const ConsultationBillingPolicyModel = getOrCreateModel<IConsultationBillingPolicy>(
  'ConsultationBillingPolicy',
  ConsultationBillingPolicySchema
);
export const ConsultationInitiationLockModel = getOrCreateModel<IConsultationInitiationLock>(
  'ConsultationInitiationLock',
  ConsultationInitiationLockSchema
);
export const LiveSessionModel = getOrCreateModel<ILiveSession>('LiveSession', LiveSessionSchema);
export const CategoryModel = getOrCreateModel<ICategory>('Category', CategorySchema);
export const ProductModel = getOrCreateModel<IProduct>('Product', ProductSchema);
export const CouponModel = getOrCreateModel<ICoupon>('Coupon', CouponSchema);
export const ShippingRuleModel = getOrCreateModel<IShippingRule>('ShippingRule', ShippingRuleSchema);
export const OrderModel = getOrCreateModel<IOrder>('Order', OrderSchema);
export const HomepageContentModel = getOrCreateModel<IHomepageContent>('HomepageContent', HomepageContentSchema);
export const FlaggedChatModel = getOrCreateModel<IFlaggedChat>('FlaggedChat', FlaggedChatSchema);
export const HoroscopeSettingsModel = getOrCreateModel<IHoroscopeSettings>('HoroscopeSettings', HoroscopeSettingsSchema);
export const HoroscopeEntryModel = getOrCreateModel<IHoroscopeEntry>('HoroscopeEntry', HoroscopeEntrySchema);
export const SavedBirthProfileModel = getOrCreateModel<ISavedBirthProfile>('SavedBirthProfile', SavedBirthProfileSchema);
export const WalletTransactionModel = getOrCreateModel<IWalletTransaction>('WalletTransaction', WalletTransactionSchema);
export const AstrologyCustomerModel = getOrCreateModel<IAstrologyCustomer>('AstrologyCustomer', AstrologyCustomerSchema);
export const AstrologyCustomerSessionModel = getOrCreateModel<IAstrologyCustomerSession>(
  'AstrologyCustomerSession',
  AstrologyCustomerSessionSchema
);
export const AstrologyCustomerOtpModel = getOrCreateModel<IAstrologyCustomerOtp>(
  'AstrologyCustomerOtp',
  AstrologyCustomerOtpSchema
);
export const AstrologyCustomerActivityModel = getOrCreateModel<IAstrologyCustomerActivity>(
  'AstrologyCustomerActivity',
  AstrologyCustomerActivitySchema
);
export const SequenceCounterModel = getOrCreateModel<ISequenceCounter>(
  'SequenceCounter',
  SequenceCounterSchema
);
export const AstrologerApplicationModel = getOrCreateModel<IAstrologerApplication>(
  'AstrologerApplication',
  AstrologerApplicationSchema
);
export const AstrologerDocumentModel = getOrCreateModel<IAstrologerDocument>(
  'AstrologerDocument',
  AstrologerDocumentSchema
);
export const AstrologerAccountModel = getOrCreateModel<IAstrologerAccount>(
  'AstrologerAccount',
  AstrologerAccountSchema
);
export const AstrologerSessionModel = getOrCreateModel<IAstrologerSession>(
  'AstrologerSession',
  AstrologerSessionSchema
);
export const AstrologerPasswordResetTokenModel = getOrCreateModel<IAstrologerPasswordResetToken>(
  'AstrologerPasswordResetToken',
  AstrologerPasswordResetTokenSchema
);
export const AstrologerActivityLogModel = getOrCreateModel<IAstrologerActivityLog>(
  'AstrologerActivityLog',
  AstrologerActivityLogSchema
);

export const ALL_MODELS = [
  AdminUserModel,
  AdminSessionModel,
  AdminAuditLogModel,
  CustomerUserModel,
  CustomerSessionModel,
  CustomerOtpModel,
  IdentityVerificationModel,
  MatrimonialProfileModel,
  ConnectionRequestModel,
  AstrologerModel,
  AstrologerReviewModel,
  ConsultationModel,
  ConsultationBillingPolicyModel,
  ConsultationInitiationLockModel,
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
  SavedBirthProfileModel,
  WalletTransactionModel,
  AstrologyCustomerModel,
  AstrologyCustomerSessionModel,
  AstrologyCustomerOtpModel,
  AstrologyCustomerActivityModel,
  SequenceCounterModel,
  AstrologerApplicationModel,
  AstrologerDocumentModel,
  AstrologerAccountModel,
  AstrologerSessionModel,
  AstrologerPasswordResetTokenModel,
  AstrologerActivityLogModel,
] as const;
