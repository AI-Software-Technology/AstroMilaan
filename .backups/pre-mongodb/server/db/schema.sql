-- Platform Database Schema (SQLite)

-- 1. Admin Users
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin', -- 'super_admin' | 'admin' | 'moderator'
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'suspended'
  created_at TEXT NOT NULL,
  last_login_at TEXT
);

-- 2. Admin Sessions
CREATE TABLE IF NOT EXISTS admin_sessions (
  token TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
);

-- 3. Admin Audit Logs
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);

-- 4. Customer Users (Matrimonial & Astrology)
CREATE TABLE IF NOT EXISTS customer_users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  avatar_url TEXT,
  city TEXT,
  state TEXT,
  role TEXT DEFAULT 'member',
  account_status TEXT DEFAULT 'active', -- 'active' | 'suspended'
  is_reported INTEGER DEFAULT 0,
  report_reason TEXT,
  membership_tier TEXT DEFAULT 'Standard',
  calling_minutes REAL DEFAULT 12.5,
  wallet_balance REAL DEFAULT 240,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 5. Identity Verifications (Matrimonial)
CREATE TABLE IF NOT EXISTS identity_verifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  issuing_country TEXT NOT NULL,
  document_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review', -- 'pending_review' | 'verified' | 'rejected'
  submitted_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewed_by TEXT,
  rejection_reason TEXT,
  notes TEXT
);

-- 6. Matrimonial Profiles
CREATE TABLE IF NOT EXISTS matrimonial_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  age INTEGER NOT NULL,
  gender TEXT NOT NULL,
  height TEXT NOT NULL,
  profession TEXT NOT NULL,
  company TEXT,
  city TEXT NOT NULL,
  education TEXT NOT NULL,
  religion TEXT NOT NULL,
  caste TEXT,
  mother_tongue TEXT NOT NULL,
  bio TEXT NOT NULL,
  photo_url TEXT NOT NULL,
  gallery TEXT, -- JSON array
  verified INTEGER DEFAULT 0,
  connection_status TEXT DEFAULT 'none',
  is_shortlisted INTEGER DEFAULT 0,
  is_reported INTEGER DEFAULT 0,
  report_reason TEXT,
  visibility TEXT DEFAULT 'visible', -- 'visible' | 'hidden'
  featured INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 7. Connection Requests
CREATE TABLE IF NOT EXISTS connection_requests (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  receiver_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'accepted' | 'declined' | 'withdrawn'
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 8. Astrologers
CREATE TABLE IF NOT EXISTS astrologers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  title TEXT NOT NULL,
  experience_years INTEGER NOT NULL,
  rating REAL NOT NULL DEFAULT 5.0,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  specialties TEXT NOT NULL, -- JSON array
  languages TEXT NOT NULL, -- JSON array
  chat_rate_per_min REAL NOT NULL,
  video_rate_per_min REAL NOT NULL,
  photo_url TEXT NOT NULL,
  bio TEXT NOT NULL,
  is_online INTEGER DEFAULT 1,
  is_featured INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved', -- 'pending_review' | 'approved' | 'rejected' | 'suspended'
  visibility TEXT NOT NULL DEFAULT 'visible', -- 'visible' | 'hidden'
  verification_badge TEXT DEFAULT 'Vedic Certified',
  applied_at TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 9. Consultations
CREATE TABLE IF NOT EXISTS consultations (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  astrologer_id TEXT NOT NULL,
  astrologer_name TEXT NOT NULL,
  astrologer_photo TEXT,
  astrologer_title TEXT,
  type TEXT NOT NULL, -- 'chat' | 'video'
  scheduled_date TEXT NOT NULL,
  scheduled_time_slot TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested', -- 'requested' | 'scheduled' | 'completed' | 'declined' | 'cancelled'
  fee REAL NOT NULL,
  birth_details TEXT, -- JSON
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 10. Live Sessions
CREATE TABLE IF NOT EXISTS live_sessions (
  id TEXT PRIMARY KEY,
  astrologer_id TEXT NOT NULL,
  astrologer_name TEXT NOT NULL,
  astrologer_photo TEXT NOT NULL,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  scheduled_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'upcoming', -- 'live' | 'upcoming' | 'ended'
  viewer_count INTEGER DEFAULT 0,
  banner_url TEXT,
  is_featured INTEGER DEFAULT 0
);

-- 11. Store Categories
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  store_type TEXT NOT NULL, -- 'gifts' | 'astrology'
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL
);

-- 12. Store Products
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  store_type TEXT NOT NULL, -- 'gifts' | 'astrology'
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  category_id TEXT,
  sku TEXT,
  price REAL NOT NULL,
  sale_price REAL,
  stock_quantity INTEGER DEFAULT 50,
  in_stock INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  photo_url TEXT NOT NULL,
  description TEXT NOT NULL,
  rating REAL DEFAULT 5.0,
  reviews_count INTEGER DEFAULT 0,
  specifications TEXT, -- JSON
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 13. Coupons (Gifts Store & Astrology Store)
CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  store_type TEXT NOT NULL DEFAULT 'gifts',
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL, -- 'percentage' | 'fixed'
  discount_value REAL NOT NULL,
  min_order_amount REAL DEFAULT 0,
  max_discount_amount REAL,
  usage_limit INTEGER DEFAULT 100,
  times_used INTEGER DEFAULT 0,
  valid_from TEXT NOT NULL,
  valid_until TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL
);

-- 14. Shipping Rules (Gifts Store)
CREATE TABLE IF NOT EXISTS shipping_rules (
  id TEXT PRIMARY KEY,
  store_type TEXT NOT NULL DEFAULT 'gifts',
  name TEXT NOT NULL,
  zone_name TEXT NOT NULL,
  base_fee REAL NOT NULL,
  free_shipping_threshold REAL NOT NULL DEFAULT 2000,
  estimated_days TEXT NOT NULL,
  is_active INTEGER DEFAULT 1
);

-- 15. Orders (Gifts Store & Astrology Store)
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  store_type TEXT NOT NULL, -- 'gifts' | 'astrology'
  tracking_number TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  items TEXT NOT NULL, -- JSON
  subtotal REAL NOT NULL,
  discount_amount REAL DEFAULT 0,
  coupon_code TEXT,
  shipping_fee REAL NOT NULL DEFAULT 0,
  total_amount REAL NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Paid (Demo)',
  order_status TEXT NOT NULL DEFAULT 'Processing', -- 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned'
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 16. Homepage Content
CREATE TABLE IF NOT EXISTS homepage_content (
  id TEXT PRIMARY KEY, -- 'matrimonial_home', 'astrology_home'
  hero_headline TEXT NOT NULL,
  hero_tagline TEXT NOT NULL,
  about_text TEXT,
  footer_text TEXT,
  featured_ids TEXT, -- JSON
  reels_config TEXT, -- JSON
  updated_at TEXT NOT NULL
);

-- 17. Flagged Chats (Admin moderation)
CREATE TABLE IF NOT EXISTS flagged_chats (
  id TEXT PRIMARY KEY,
  chat_type TEXT NOT NULL, -- 'matrimonial' | 'astrology'
  conversation_id TEXT NOT NULL,
  reported_by TEXT NOT NULL,
  reported_user TEXT NOT NULL,
  reason TEXT NOT NULL,
  snippet TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'resolved' | 'dismissed'
  admin_notes TEXT,
  created_at TEXT NOT NULL
);

-- 18. Horoscope Daily Rollover & Schedule Settings (IST)
CREATE TABLE IF NOT EXISTS horoscope_settings (
  id TEXT PRIMARY KEY, -- 'default'
  publish_time_ist TEXT NOT NULL DEFAULT '00:05', -- 12:05 AM Asia/Kolkata
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  last_rollover_date_ist TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- 19. Horoscope Entries (12 Zodiac Signs x Daily / Weekly / Monthly / Yearly)
CREATE TABLE IF NOT EXISTS horoscope_entries (
  id TEXT PRIMARY KEY,
  sign TEXT NOT NULL, -- 'aries'..'pisces'
  period TEXT NOT NULL, -- 'daily' | 'weekly' | 'monthly' | 'yearly'
  start_date TEXT NOT NULL, -- ISO YYYY-MM-DD
  end_date TEXT NOT NULL,   -- ISO YYYY-MM-DD
  display_date_label TEXT NOT NULL,
  lucky_color TEXT NOT NULL,
  lucky_number INTEGER NOT NULL,
  mood TEXT NOT NULL,
  cosmic_highlight TEXT NOT NULL,
  overview TEXT NOT NULL,
  overall_json TEXT NOT NULL,
  love_json TEXT NOT NULL,
  career_json TEXT NOT NULL,
  money_json TEXT NOT NULL,
  wellbeing_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_horoscope_lookup
  ON horoscope_entries (sign, period, start_date);

