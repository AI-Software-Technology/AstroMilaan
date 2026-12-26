import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import express from 'express';
import http from 'http';
import { createDevDemoSandbox } from '../../server/dev/devDemoSandbox';
import {
  calculateCustomerBirthChart,
  computeCustomerProfileCompletion,
  validateProfilePhotoDataUrl,
} from '../../server/services/customerAccountPortalService';

// Valid 1x1 PNG (68 bytes) with genuine PNG magic bytes (89 50 4E 47 0D 0A 1A 0A)
const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

// Valid minimal JPEG header magic bytes (FF D8 FF)
const VALID_JPEG_DATA_URL = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]).toString('base64')}`;

// Corrupt file masquerading as PNG (actually HTML/SVG script)
const FAKE_PNG_HTML_DATA_URL = `data:image/png;base64,${Buffer.from('<svg onload="alert(1)"></svg>').toString('base64')}`;

// Disallowed MIME (SVG)
const SVG_DATA_URL = `data:image/svg+xml;base64,${Buffer.from('<svg></svg>').toString('base64')}`;

interface CookieJar {
  cookies: Map<string, string>;
  applySetCookie(headers: Headers): void;
  headerValue(): string;
}

function createCookieJar(): CookieJar {
  const cookies = new Map<string, string>();
  return {
    cookies,
    applySetCookie(headers: Headers) {
      const list =
        typeof (headers as any).getSetCookie === 'function'
          ? ((headers as any).getSetCookie() as string[])
          : headers.get('set-cookie')
          ? [headers.get('set-cookie')!]
          : [];
      for (const raw of list) {
        const pair = raw.split(';')[0];
        const eqIdx = pair.indexOf('=');
        if (eqIdx > 0) {
          const name = pair.slice(0, eqIdx).trim();
          const val = pair.slice(eqIdx + 1).trim();
          if (!val) cookies.delete(name);
          else cookies.set(name, val);
        }
      }
    },
    headerValue() {
      return Array.from(cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join('; ');
    },
  };
}

describe('Milestone B — Complete Customer Account System', () => {
  let server: http.Server;
  let baseUrl = '';
  let sandbox: ReturnType<typeof createDevDemoSandbox>;

  beforeEach(async () => {
    sandbox = createDevDemoSandbox();
    const app = express();
    app.use(express.json({ limit: '6mb' }));
    app.use('/api/dev-demo', sandbox.router);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}/api/dev-demo`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function apiCall(
    path: string,
    opts: {
      method?: string;
      body?: any;
      jar?: CookieJar;
      headers?: Record<string, string>;
      omitCsrf?: boolean;
    } = {}
  ) {
    const method = opts.method || 'GET';
    const headers: Record<string, string> = {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(!opts.omitCsrf ? { 'X-Requested-With': 'XMLHttpRequest' } : {}),
      ...(opts.jar && opts.jar.headerValue() ? { Cookie: opts.jar.headerValue() } : {}),
      ...(opts.headers || {}),
    };
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    if (opts.jar) opts.jar.applySetCookie(res.headers);
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json, headers: res.headers };
  }

  async function registerCustomer(params: {
    fullName: string;
    mobile: string;
    email: string;
    password?: string;
  }) {
    const jar = createCookieJar();
    const otpRes = await apiCall('/customers/otp/send', {
      method: 'POST',
      jar,
      body: { mobile: params.mobile, purpose: 'CUSTOMER_REGISTRATION' },
    });
    expect(otpRes.status).toBe(200);
    const devOtp = otpRes.json.devOtp as string;
    expect(devOtp).toMatch(/^\d{6}$/);

    const regRes = await apiCall('/customers/register', {
      method: 'POST',
      jar,
      body: {
        fullName: params.fullName,
        mobile: params.mobile,
        email: params.email,
        password: params.password || 'StrongPass123',
        confirmPassword: params.password || 'StrongPass123',
        otp: devOtp,
      },
    });
    expect(regRes.status).toBe(201);
    return { jar, customer: regRes.json.customer };
  }

  it('1. Computes genuine Vedic Moon Sign (Rashi) using Standard Lahiri Ayanamsha from DOB + TOB + Lat/Lng/TZ (never hardcoded)', async () => {
    const chartA = await calculateCustomerBirthChart({
      dateOfBirth: '1994-03-15',
      timeOfBirth: '06:30',
      placeOfBirth: 'Jaipur, Rajasthan, India',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
    });
    expect(chartA.status).toBe('CALCULATED');
    expect(chartA.latitude).toBeCloseTo(26.9124, 2);
    expect(chartA.longitude).toBeCloseTo(75.7873, 2);
    expect(chartA.timezone).toBe('Asia/Kolkata');
    expect(chartA.ayanamshaSystem).toContain('Lahiri');
    expect(chartA.ayanamshaValueDeg).toBeGreaterThan(23);
    expect(chartA.moonSignRashi).toBeTruthy();

    const chartB = await calculateCustomerBirthChart({
      dateOfBirth: '1994-03-25',
      timeOfBirth: '21:15',
      placeOfBirth: 'Varanasi, Uttar Pradesh, India',
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      country: 'India',
    });
    expect(chartB.status).toBe('CALCULATED');
    expect(chartB.latitude).toBeCloseTo(25.3176, 2);
    expect(chartB.longitude).toBeCloseTo(82.9739, 2);
    expect(chartB.moonSignRashi).not.toBe(chartA.moonSignRashi);

    // Missing Time of Birth must NOT guess or fabricate a Rashi — must return PENDING
    const pending = await calculateCustomerBirthChart({
      dateOfBirth: '1994-03-15',
      timeOfBirth: '',
      placeOfBirth: 'Jaipur, Rajasthan, India',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
    });
    expect(pending.status).toBe('PENDING');
    expect(pending.moonSignRashi).toBeNull();
  });

  it('2. Profile photo validation enforces JPEG/PNG/WebP magic bytes and 2 MB cap', () => {
    expect(validateProfilePhotoDataUrl(VALID_PNG_DATA_URL).valid).toBe(true);
    expect(validateProfilePhotoDataUrl(VALID_JPEG_DATA_URL).valid).toBe(true);

    const fakePng = validateProfilePhotoDataUrl(FAKE_PNG_HTML_DATA_URL);
    expect(fakePng.valid).toBe(false);

    const svgRes = validateProfilePhotoDataUrl(SVG_DATA_URL);
    expect(svgRes.valid).toBe(false);

    // Oversized > 2 MB payload rejected
    const oversizedPayload = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(2 * 1024 * 1024 + 128, 0x41),
    ]);
    const bigRes = validateProfilePhotoDataUrl(`data:image/png;base64,${oversizedPayload.toString('base64')}`);
    expect(bigRes.valid).toBe(false);
  });

  it('3. Server calculates Profile Completion % dynamically across all 12 personal/astrology fields (0% -> partial -> 100%)', async () => {
    const empty = computeCustomerProfileCompletion({});
    expect(empty.percent).toBe(0);
    expect(empty.completed).toBe(false);

    const { jar } = await registerCustomer({
      fullName: 'Ananya Verma',
      mobile: '9876541111',
      email: 'ananya.verma@example.com',
    });

    // Newly registered customer has only fullName (1/12 = 8%) and zero fabricated consultations/orders
    const me1 = await apiCall('/customers/me', { jar });
    expect(me1.status).toBe(200);
    expect(me1.json.customer.profileCompletionPercent).toBe(8);
    expect(me1.json.customer.profileCompleted).toBe(false);
    expect(me1.json.customer.birthCoordinates.status).toBe('PENDING');

    // Update 11 text biodata fields (missing photo -> 11/12 = 92%)
    const patchRes = await apiCall('/customers/me/profile', {
      method: 'PATCH',
      jar,
      body: {
        fullName: 'Ananya Verma',
        gender: 'Female',
        dateOfBirth: '1996-07-19',
        timeOfBirth: '08:15',
        placeOfBirth: 'Jaipur, Rajasthan, India',
        birthCountry: 'India',
        birthState: 'Rajasthan',
        birthCity: 'Jaipur',
        currentLocation: 'Bengaluru, Karnataka',
        maritalStatus: 'Single',
        occupation: 'Product Architect',
      },
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.json.customer.profileCompletionPercent).toBe(92);
    expect(patchRes.json.customer.profileCompleted).toBe(false);
    expect(patchRes.json.customer.state).toBe('Rajasthan');
    expect(patchRes.json.customer.birthCoordinates.status).toBe('CALCULATED');
    expect(patchRes.json.customer.birthCoordinates.moonSignRashi).toBeTruthy();

    // Upload valid PNG photo -> 12/12 = 100% Complete
    const photoRes = await apiCall('/customers/me/photo', {
      method: 'POST',
      jar,
      body: { photoDataUrl: VALID_PNG_DATA_URL },
    });
    expect(photoRes.status).toBe(200);
    expect(photoRes.json.customer.profileCompletionPercent).toBe(100);
    expect(photoRes.json.customer.profileCompleted).toBe(true);
    expect(photoRes.json.customer.profilePhotoUrl).toBe(VALID_PNG_DATA_URL);

    // Rejects invalid photo via API
    const badPhoto = await apiCall('/customers/me/photo', {
      method: 'POST',
      jar,
      body: { photoDataUrl: FAKE_PNG_HTML_DATA_URL },
    });
    expect(badPhoto.status).toBe(400);
  });

  it('4. Birth Details endpoint saves DOB/TOB/location, auto-resolves lat/lng/timezone, and recalculates Moon Sign on edit', async () => {
    const { jar } = await registerCustomer({
      fullName: 'Rohan Joshi',
      mobile: '9876542222',
      email: 'rohan.joshi@example.com',
    });

    const res1 = await apiCall('/customers/me/birth-details', {
      method: 'PUT',
      jar,
      body: {
        dateOfBirth: '1991-01-14',
        timeOfBirth: '05:40',
        placeOfBirth: 'Varanasi, Uttar Pradesh',
        city: 'Varanasi',
        state: 'Uttar Pradesh',
        country: 'India',
      },
    });
    expect(res1.status).toBe(200);
    expect(res1.json.birthChart.status).toBe('CALCULATED');
    expect(res1.json.birthChart.timezone).toBe('Asia/Kolkata');
    expect(res1.json.birthChart.latitude).toBeCloseTo(25.3176, 1);
    const firstMoonSign = res1.json.birthChart.moonSignRashi;
    expect(firstMoonSign).toBeTruthy();

    // Edit birth date & city -> Moon Sign & coordinates recalculate dynamically
    const res2 = await apiCall('/customers/me/birth-details', {
      method: 'PUT',
      jar,
      body: {
        dateOfBirth: '1991-01-24',
        timeOfBirth: '19:20',
        placeOfBirth: 'Mumbai, Maharashtra',
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
      },
    });
    expect(res2.status).toBe(200);
    expect(res2.json.birthChart.status).toBe('CALCULATED');
    expect(res2.json.birthChart.latitude).toBeCloseTo(19.076, 1);
    expect(res2.json.birthChart.moonSignRashi).not.toBe(firstMoonSign);
  });

  it('5. Saved Addresses supports Add, Edit, Set Default, Delete, single-default invariant & Store Checkout integration', async () => {
    const { jar } = await registerCustomer({
      fullName: 'Meera Iyer',
      mobile: '9876543333',
      email: 'meera.iyer@example.com',
    });

    // Empty initially
    const list0 = await apiCall('/customers/me/addresses', { jar });
    expect(list0.status).toBe(200);
    expect(list0.json.addresses).toHaveLength(0);

    // Add Address #1 -> auto-marked default since first
    const add1 = await apiCall('/customers/me/addresses', {
      method: 'POST',
      jar,
      body: {
        fullName: 'Meera Iyer',
        mobile: '9876543333',
        houseFlatBuilding: 'Flat 12B, Lotus Enclave',
        streetArea: 'Indiranagar 100 Feet Road',
        landmark: 'Near Metro Station',
        country: 'India',
        state: 'Karnataka',
        city: 'Bengaluru',
        pinCode: '560038',
        addressType: 'Home',
        isDefault: false,
      },
    });
    expect(add1.status).toBe(201);
    expect(add1.json.address.isDefault).toBe(true);
    const addr1Id = add1.json.address.id as string;

    // Add Address #2 with isDefault: true -> Address #1 becomes non-default
    const add2 = await apiCall('/customers/me/addresses', {
      method: 'POST',
      jar,
      body: {
        fullName: 'Meera Iyer',
        mobile: '9876543333',
        houseFlatBuilding: 'Suite 404, Tech Plaza',
        streetArea: 'Whitefield Main Road',
        landmark: 'Opposite ITPL',
        country: 'India',
        state: 'Karnataka',
        city: 'Bengaluru',
        pinCode: '560066',
        addressType: 'Office',
        isDefault: true,
      },
    });
    expect(add2.status).toBe(201);
    const addr2Id = add2.json.address.id as string;
    const defaultsAfterAdd2 = add2.json.addresses.filter((a: any) => a.isDefault);
    expect(defaultsAfterAdd2).toHaveLength(1);
    expect(defaultsAfterAdd2[0].id).toBe(addr2Id);

    // Edit Address #1
    const edit1 = await apiCall(`/customers/me/addresses/${addr1Id}`, {
      method: 'PATCH',
      jar,
      body: {
        fullName: 'Meera Iyer',
        mobile: '9876543333',
        houseFlatBuilding: 'Flat 14C, Lotus Enclave',
        streetArea: 'Indiranagar 100 Feet Road',
        landmark: 'Near CMH Road',
        country: 'India',
        state: 'Karnataka',
        city: 'Bengaluru',
        pinCode: '560038',
        addressType: 'Home',
        isDefault: false,
      },
    });
    expect(edit1.status).toBe(200);
    expect(edit1.json.address.houseFlatBuilding).toBe('Flat 14C, Lotus Enclave');

    // Set Address #1 as Default
    const setDef = await apiCall(`/customers/me/addresses/${addr1Id}/default`, {
      method: 'PATCH',
      jar,
    });
    expect(setDef.status).toBe(200);
    expect(setDef.json.addresses.find((a: any) => a.id === addr1Id).isDefault).toBe(true);
    expect(setDef.json.addresses.find((a: any) => a.id === addr2Id).isDefault).toBe(false);

    // Place a Store Order using Saved Address #1 (deliveryAddressId)
    const ordRes = await apiCall('/customers/me/orders', {
      method: 'POST',
      jar,
      body: {
        deliveryAddressId: addr1Id,
        items: [
          {
            productId: 'p_rudraksha',
            name: '5 Mukhi Nepali Rudraksha Mala',
            price: 1299,
            quantity: 2,
          },
        ],
      },
    });
    expect(ordRes.status).toBe(201);
    expect(ordRes.json.order.deliveryAddress).toContain('Flat 14C, Lotus Enclave');
    expect(ordRes.json.order.statusTimeline.length).toBeGreaterThanOrEqual(2);

    // Retrieve Order Details by ID
    const ordDetail = await apiCall(`/customers/me/orders/${ordRes.json.order.id}`, { jar });
    expect(ordDetail.status).toBe(200);
    expect(ordDetail.json.order.totalAmount).toBe(ordRes.json.order.totalAmount);

    // Delete Default Address #1 -> Address #2 automatically promoted to default
    const del1 = await apiCall(`/customers/me/addresses/${addr1Id}`, {
      method: 'DELETE',
      jar,
    });
    expect(del1.status).toBe(200);
    expect(del1.json.addresses).toHaveLength(1);
    expect(del1.json.addresses[0].id).toBe(addr2Id);
    expect(del1.json.addresses[0].isDefault).toBe(true);
  });

  it('6. My Consultations & My Wallet return only real customer-scoped records with zero demo balance shortcuts', async () => {
    const { jar, customer } = await registerCustomer({
      fullName: 'Vikram Nair',
      mobile: '9876544444',
      email: 'vikram.nair@example.com',
    });

    // Newly registered customer has 0 consultations & ₹0 wallet balance (no fabricated entries)
    const cons0 = await apiCall('/customers/me/consultations', { jar });
    expect(cons0.status).toBe(200);
    expect(cons0.json.consultations).toHaveLength(0);

    const wal0 = await apiCall('/customers/me/wallet', { jar });
    expect(wal0.status).toBe(200);
    expect(wal0.json.wallet.availableBalance).toBe(0);
    expect(wal0.json.wallet.totalAmountAdded).toBe(0);
    expect(wal0.json.wallet.totalAmountUsed).toBe(0);
    expect(wal0.json.wallet.transactions).toHaveLength(0);

    // Book a real consultation for this customer
    const createCons = await apiCall('/customers/me/consultations', {
      method: 'POST',
      jar,
      body: {
        astrologerId: 'astro-1',
        astrologerName: 'Acharya Raghav Shastri',
        astrologerTitle: 'Vedic Jyotish Scholar',
        type: 'chat',
        scheduledDate: '2026-12-25',
        scheduledTimeSlot: '06:00 PM',
        durationMinutes: 15,
        amount: 570,
      },
    });
    expect(createCons.status).toBe(201);

    const consList = await apiCall('/customers/me/consultations', { jar });
    expect(consList.json.consultations).toHaveLength(1);
    expect(consList.json.consultations[0].astrologerName).toBe('Acharya Raghav Shastri');

    // Add real wallet ledger records for this customer and verify server summary calculations
    sandbox.walletTransactionsMap.set('wtx_1', {
      id: 'wtx_1',
      customer_id: customer.id,
      type: 'credit',
      amount: 500,
      description: 'Wallet Recharge',
      status: 'completed',
      created_at: new Date().toISOString(),
    });
    sandbox.walletTransactionsMap.set('wtx_2', {
      id: 'wtx_2',
      customer_id: customer.id,
      type: 'debit',
      amount: 190,
      description: 'Chat Consultation (5 min)',
      status: 'completed',
      created_at: new Date().toISOString(),
    });
    const custDoc = sandbox.customers.get(customer.id)!;
    custDoc.wallet_balance = 310;

    const wal1 = await apiCall('/customers/me/wallet', { jar });
    expect(wal1.status).toBe(200);
    expect(wal1.json.wallet.availableBalance).toBe(310);
    expect(wal1.json.wallet.totalAmountAdded).toBe(500);
    expect(wal1.json.wallet.totalAmountUsed).toBe(190);
    expect(wal1.json.wallet.transactions).toHaveLength(2);
  });

  it('7. Enforces strict cross-customer isolation (Customer B cannot view/edit/delete Customer A records) & CSRF protection', async () => {
    const custA = await registerCustomer({
      fullName: 'Customer Alpha',
      mobile: '9876545551',
      email: 'alpha@example.com',
    });
    const custB = await registerCustomer({
      fullName: 'Customer Beta',
      mobile: '9876545552',
      email: 'beta@example.com',
    });

    // Customer A creates consultation, address, and order
    const consA = await apiCall('/customers/me/consultations', {
      method: 'POST',
      jar: custA.jar,
      body: {
        astrologerId: 'astro-1',
        astrologerName: 'Acharya Dev',
        type: 'video',
        scheduledDate: '2026-12-28',
        scheduledTimeSlot: '07:30 PM',
        durationMinutes: 20,
        amount: 1200,
      },
    });
    const addrA = await apiCall('/customers/me/addresses', {
      method: 'POST',
      jar: custA.jar,
      body: {
        fullName: 'Customer Alpha',
        mobile: '9876545551',
        houseFlatBuilding: 'A-10',
        streetArea: 'Civil Lines',
        country: 'India',
        state: 'Delhi',
        city: 'New Delhi',
        pinCode: '110054',
        addressType: 'Home',
      },
    });
    const ordA = await apiCall('/customers/me/orders', {
      method: 'POST',
      jar: custA.jar,
      body: {
        deliveryAddressId: addrA.json.address.id,
        items: [{ productId: 'p1', name: 'Yellow Sapphire', price: 3500, quantity: 1 }],
      },
    });

    // Customer B sees empty lists and gets 404 on Customer A's consultation, order, and address IDs
    expect((await apiCall('/customers/me/consultations', { jar: custB.jar })).json.consultations).toHaveLength(0);
    expect((await apiCall('/customers/me/orders', { jar: custB.jar })).json.orders).toHaveLength(0);
    expect((await apiCall('/customers/me/addresses', { jar: custB.jar })).json.addresses).toHaveLength(0);

    expect((await apiCall(`/customers/me/consultations/${consA.json.consultation.id}`, { jar: custB.jar })).status).toBe(404);
    expect((await apiCall(`/customers/me/orders/${ordA.json.order.id}`, { jar: custB.jar })).status).toBe(404);
    expect(
      (
        await apiCall(`/customers/me/addresses/${addrA.json.address.id}`, {
          method: 'DELETE',
          jar: custB.jar,
        })
      ).status
    ).toBe(404);

    // Customer B cannot place an order referencing Customer A's deliveryAddressId
    const hijackOrder = await apiCall('/customers/me/orders', {
      method: 'POST',
      jar: custB.jar,
      body: {
        deliveryAddressId: addrA.json.address.id,
        items: [{ productId: 'p1', name: 'Yantra', price: 999, quantity: 1 }],
      },
    });
    expect([400, 404]).toContain(hijackOrder.status);

    // Unauthenticated request blocked with 401
    expect((await apiCall('/customers/me')).status).toBe(401);

    // Mutation without CSRF header & non-JSON Content-Type (simple cross-site form) blocked with 403
    const noCsrfRes = await fetch(`${baseUrl}/customers/me/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'text/plain',
        Cookie: custA.jar.headerValue(),
      },
      body: 'fullName=Blocked',
    });
    expect(noCsrfRes.status).toBe(403);
  });

  it('8. Admin Panel receives updated State, Profile Completion %, Biodata & Moon Sign without exposing passwords/OTPs/tokens', async () => {
    const { jar, customer } = await registerCustomer({
      fullName: 'Priya Kulkarni',
      mobile: '9876546666',
      email: 'priya.kulkarni@example.com',
    });

    await apiCall('/customers/me/profile', {
      method: 'PATCH',
      jar,
      body: {
        fullName: 'Priya Kulkarni',
        gender: 'Female',
        dateOfBirth: '1993-11-05',
        timeOfBirth: '10:25',
        placeOfBirth: 'Pune, Maharashtra, India',
        birthCountry: 'India',
        birthState: 'Maharashtra',
        birthCity: 'Pune',
        currentLocation: 'Mumbai, Maharashtra',
        maritalStatus: 'Married',
        occupation: 'Chartered Accountant',
      },
    });

    // Login as dev admin
    const adminJar = createCookieJar();
    const adminLogin = await apiCall('/admin/auth/login', {
      method: 'POST',
      jar: adminJar,
      body: {
        email: 'admin@platform.com',
        password: process.env.DEV_ADMIN_PASSWORD?.trim() || 'Admin@SecurePass2026!',
      },
    });
    expect(adminLogin.status).toBe(200);

    const adminList = await apiCall('/admin/customers?search=Maharashtra', { jar: adminJar });
    expect(adminList.status).toBe(200);
    const found = adminList.json.customers.find((c: any) => c.id === customer.id);
    expect(found).toBeTruthy();
    expect(found.state).toBe('Maharashtra');
    expect(found.profileCompletionPercent).toBe(92);

    const adminDetail = await apiCall(`/admin/customers/${customer.id}`, { jar: adminJar });
    expect(adminDetail.status).toBe(200);
    const detail = adminDetail.json.customer;
    expect(detail.occupation).toBe('Chartered Accountant');
    expect(detail.birthCoordinates.status).toBe('CALCULATED');
    expect(detail.birthCoordinates.moonSignRashi).toBeTruthy();

    // Verify ZERO sensitive fields leaked
    expect(detail).not.toHaveProperty('password_hash');
    expect(detail).not.toHaveProperty('salt');
    expect(detail).not.toHaveProperty('otp_hash');
    expect(detail).not.toHaveProperty('token');
    expect(JSON.stringify(detail)).not.toContain('password_hash');
  });
});
