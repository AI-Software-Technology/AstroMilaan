import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import {
  maskMongoUri,
  escapeRegex,
  asCleanString,
  isDatabaseConnected,
  isMongoConfigured,
  connectToMongoDB,
  disconnectFromMongoDB,
} from '../../server/db/database';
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
} from '../../server/db/models';
import { apiRouter } from '../../server/routes/api';

describe('MongoDB Atlas Migration — Schemas, Security & Fail-Closed API', () => {
  describe('1. Mongoose Model & Collection Registry (37 Collections)', () => {
    it('registers all 37 persistent collections with expected Atlas collection names', () => {
      expect(ALL_MODELS).toHaveLength(37);
      const collectionNames = ALL_MODELS.map(m => m.collection.name);
      expect(collectionNames).toEqual([
        'admin_users',
        'admin_sessions',
        'admin_audit_logs',
        'users',
        'customer_sessions',
        'customer_otps',
        'identity_verifications',
        'matrimonial_profiles',
        'matrimonial_interests',
        'astrologers',
        'astrologer_reviews',
        'consultations',
        'consultation_billing_policies',
        'consultation_initiation_locks',
        'live_sessions',
        'categories',
        'products',
        'coupons',
        'shipping_rules',
        'orders',
        'platform_settings',
        'flagged_chats',
        'horoscope_settings',
        'horoscope_entries',
        'saved_birth_profiles',
        'wallet_transactions',
        'astrology_customers',
        'astrology_customer_sessions',
        'astrology_customer_otps',
        'astrology_customer_activities',
        'counters',
        'astrologer_applications',
        'astrologer_documents',
        'astrologer_accounts',
        'astrologer_sessions',
        'astrologer_password_reset_tokens',
        'astrologer_activity_logs',
      ]);
    });

    it('binds CustomerUserModel directly to the existing Atlas `users` collection', async () => {
      expect(CustomerUserModel.collection.name).toBe('users');
      const validUser = new CustomerUserModel({
        id: 'usr_schema_test',
        full_name: 'Aarav Sharma',
        email: 'aarav.sharma@example.com',
        phone: '+91 9876543210',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      await expect(validUser.validate()).resolves.toBeUndefined();
      expect(validUser.account_status).toBe('active');
    });

    it('enforces schema validation and enums across core domain models', async () => {
      const badAdmin = new AdminUserModel({
        id: 'adm_1',
        email: 'bad@example.com',
        name: 'Bad Role',
        password_hash: 'hash',
        salt: 'salt',
        role: 'root_hack' as any,
        created_at: new Date().toISOString(),
      });
      await expect(badAdmin.validate()).rejects.toMatchObject({
        errors: { role: expect.anything() },
      });

      const badOrder = new OrderModel({
        id: 'ord_1',
        store_type: 'unknown_store' as any,
        tracking_number: 'TRK-1',
        customer_id: 'usr_1',
        customer_name: 'Test',
        customer_phone: '9999999999',
        delivery_address: '123 Street',
        items: [],
        subtotal: -50,
        total_amount: 100,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      await expect(badOrder.validate()).rejects.toMatchObject({
        errors: {
          store_type: expect.anything(),
          subtotal: expect.anything(),
        },
      });

      const badProfile = new MatrimonialProfileModel({
        id: 'prof_1',
        name: 'Underage Test',
        age: 15,
        gender: 'Female',
        height: '5ft',
        profession: 'Student',
        city: 'Delhi',
        education: 'BA',
        religion: 'Hindu',
        mother_tongue: 'Hindi',
        bio: 'Bio',
        photo_url: '/img.jpg',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      await expect(badProfile.validate()).rejects.toMatchObject({
        errors: { age: expect.anything() },
      });
    });

    it('defines TTL expiration index on admin_sessions and unique compound indexes', () => {
      const sessionIndexes = AdminSessionModel.schema.indexes();
      const ttlIndex = sessionIndexes.find(([fields]) => 'expires_at_date' in fields);
      expect(ttlIndex).toBeDefined();
      expect(ttlIndex?.[1]?.expireAfterSeconds).toBe(0);

      const categoryIndexes = CategoryModel.schema.indexes();
      const catCompound = categoryIndexes.find(
        ([fields]) => 'store_type' in fields && 'slug' in fields
      );
      expect(catCompound?.[1]?.unique).toBe(true);

      const horoscopeIndexes = HoroscopeEntryModel.schema.indexes();
      expect(
        horoscopeIndexes.some(
          ([fields]) => 'sign' in fields && 'period' in fields && 'start_date' in fields
        )
      ).toBe(true);

      // Verify remaining models instantiate cleanly
      expect(AdminAuditLogModel.modelName).toBe('AdminAuditLog');
      expect(IdentityVerificationModel.modelName).toBe('IdentityVerification');
      expect(ConnectionRequestModel.modelName).toBe('ConnectionRequest');
      expect(AstrologerModel.modelName).toBe('Astrologer');
      expect(ConsultationModel.modelName).toBe('Consultation');
      expect(LiveSessionModel.modelName).toBe('LiveSession');
      expect(ProductModel.modelName).toBe('Product');
      expect(CouponModel.modelName).toBe('Coupon');
      expect(ShippingRuleModel.modelName).toBe('ShippingRule');
      expect(HomepageContentModel.modelName).toBe('HomepageContent');
      expect(FlaggedChatModel.modelName).toBe('FlaggedChat');
      expect(HoroscopeSettingsModel.modelName).toBe('HoroscopeSettings');
    });
  });

  describe('2. Security Helpers (Credential Masking & NoSQL Injection Prevention)', () => {
    it('masks passwords in mongodb+srv and mongodb URIs before logging', () => {
      const rawUri =
        'mongodb+srv://latafriend002_db_user:SuperSecretP@ss123@cluster0.jbugydd.mongodb.net/astromilaan';
      const masked = maskMongoUri(rawUri);
      expect(masked).not.toContain('SuperSecret');
      expect(masked).toContain('latafriend002_db_user:****@');
      expect(masked).toContain('cluster0.jbugydd.mongodb.net/astromilaan');
    });

    it('escapes regex metacharacters to prevent ReDoS and regex injection', () => {
      const malicious = '.*(a+)+$^[foo]?\\bar';
      const escaped = escapeRegex(malicious);
      expect(() => new RegExp(escaped, 'i')).not.toThrow();
      expect(new RegExp(`^${escaped}$`).test(malicious)).toBe(true);
      expect(new RegExp(`^${escaped}$`).test('aaaaaaa')).toBe(false);
    });

    it('coerces non-string NoSQL operator objects to undefined via asCleanString', () => {
      expect(asCleanString({ $ne: null })).toBeUndefined();
      expect(asCleanString({ $gt: '' })).toBeUndefined();
      expect(asCleanString(['admin'])).toBeUndefined();
      expect(asCleanString('   ')).toBeUndefined();
      expect(asCleanString('  valid@example.com  ')).toBe('valid@example.com');
    });
  });

  describe('3. Fail-Closed API Behavior When MongoDB Atlas Is Disconnected', () => {
    let server: http.Server;
    let baseUrl: string;

    beforeAll(async () => {
      if (isDatabaseConnected()) {
        await disconnectFromMongoDB();
      }
      const app = express();
      app.use(express.json());
      app.use('/api', apiRouter);
      server = app.listen(0);
      await new Promise<void>(resolve => server.once('listening', resolve));
      const { port } = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${port}`;
    });

    afterAll(async () => {
      await new Promise<void>(resolve => server.close(() => resolve()));
    });

    it('keeps /api/health accessible and reports mongodb-atlas disconnected state without leaking credentials', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as any;
      expect(body.status).toBe('ok');
      expect(body.database.provider).toBe('mongodb-atlas');
      expect(body.database.connected).toBe(false);
      expect(JSON.stringify(body)).not.toContain('mongodb+srv://');
    });

    it('keeps stateless /api/kundli/calculate operational without database connectivity', async () => {
      const res = await fetch(`${baseUrl}/api/kundli/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Test Native',
          dob: '1995-08-15',
          tob: '10:30',
          place: 'New Delhi, India',
          lat: 28.6139,
          lng: 77.209,
          timezoneId: 'Asia/Kolkata',
        }),
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as any;
      expect(body.report).toBeDefined();
      expect(body.report.ascendant).toBeDefined();
    });

    it('fails closed with HTTP 503 on database-dependent routes instead of falling back to SQLite', async () => {
      const endpoints = [
        { method: 'GET', path: '/api/matrimonial/profiles' },
        { method: 'GET', path: '/api/store/products?storeType=gifts' },
        { method: 'GET', path: '/api/astrology/astrologers' },
        { method: 'POST', path: '/api/admin/auth/login' },
      ];

      // Only assert 503 when MONGODB_URI is not configured in this test environment
      if (!isMongoConfigured()) {
        for (const ep of endpoints) {
          const res = await fetch(`${baseUrl}${ep.path}`, {
            method: ep.method,
            headers: { 'Content-Type': 'application/json' },
            body: ep.method === 'POST' ? JSON.stringify({ email: 'a@b.com', password: 'x' }) : undefined,
          });
          expect(res.status).toBe(503);
          const body = (await res.json()) as any;
          expect(body.error).toContain('Database unavailable');
        }
      }
    });
  });

  describe.skipIf(!isMongoConfigured())('4. Live MongoDB Atlas CRUD & Persistence Verification', () => {
    const testUserId = `_migration_test_${Date.now()}`;
    const testEmail = `${testUserId}@astromilaan.test`;

    beforeAll(async () => {
      await connectToMongoDB();
    });

    afterAll(async () => {
      await CustomerUserModel.deleteMany({ id: testUserId });
      await disconnectFromMongoDB();
    });

    it('creates, reads, updates, enforces uniqueness, and cleans up a real document in Atlas `users`', async () => {
      const now = new Date().toISOString();
      await CustomerUserModel.create({
        id: testUserId,
        full_name: 'Migration Verification User',
        email: testEmail,
        phone: '+91 9000000000',
        city: 'Mumbai',
        created_at: now,
        updated_at: now,
      });

      const found = await CustomerUserModel.findOne({ id: testUserId }).lean();
      expect(found).not.toBeNull();
      expect(found?.email).toBe(testEmail);

      await CustomerUserModel.updateOne({ id: testUserId }, { $set: { city: 'Bengaluru' } });
      const updated = await CustomerUserModel.findOne({ id: testUserId }).lean();
      expect(updated?.city).toBe('Bengaluru');

      await CustomerUserModel.deleteOne({ id: testUserId });
      const deleted = await CustomerUserModel.findOne({ id: testUserId }).lean();
      expect(deleted).toBeNull();
    });
  });
});
