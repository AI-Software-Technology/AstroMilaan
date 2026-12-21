import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { Server } from 'node:http';
import {
  createDevDemoSandbox,
  DEV_DEMO_CUSTOMER_PRESETS,
  DEV_DEMO_PASSWORD,
} from '../../server/dev/devDemoSandbox';
import { INITIAL_ASTROLOGERS } from '../data/mockData';

describe('ASTRO MILAAN — Phase 1 Dummy Data Validation & Dev-Demo E2E Suite', () => {
  let server: Server;
  let baseUrl: string;
  let sandbox: ReturnType<typeof createDevDemoSandbox>;

  beforeAll(async () => {
    sandbox = createDevDemoSandbox({ lockDelayMs: 40 });
    const app = express();
    app.use(express.json());
    app.use('/api/dev-demo', sandbox.router);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function loginCustomer(email: string, password: string = DEV_DEMO_PASSWORD) {
    const res = await fetch(`${baseUrl}/api/dev-demo/auth/customer/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await res.json();
    return { status: res.status, headers: res.headers, body };
  }

  async function checkEligibility(
    token: string | null,
    payload: Record<string, unknown>
  ) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}/api/dev-demo/astrology/consultations/check-eligibility`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    return { status: res.status, body };
  }

  it('provides >= 5 clearly labelled demo astrologers covering Online (₹38/₹45/₹60), Busy, and Offline statuses', async () => {
    const demoProfiles = INITIAL_ASTROLOGERS.filter((a) => a.isDemoProfile);
    expect(demoProfiles.length).toBeGreaterThanOrEqual(5);

    const shivajeet = INITIAL_ASTROLOGERS.find((a) => a.id === 'astro_demo_shivajeet');
    expect(shivajeet).toBeDefined();
    expect(shivajeet?.chatRatePerMinute).toBe(38);
    expect(shivajeet?.audioRatePerMinute).toBe(45);
    expect(shivajeet?.videoRatePerMinute).toBe(60);
    expect(shivajeet?.availabilityStatus).toBe('online');
    expect(shivajeet?.isDemoProfile).toBe(true);

    const busy = INITIAL_ASTROLOGERS.find((a) => a.availabilityStatus === 'busy');
    const offline = INITIAL_ASTROLOGERS.find((a) => a.availabilityStatus === 'offline');
    expect(busy).toBeDefined();
    expect(offline).toBeDefined();

    const presetsRes = await fetch(`${baseUrl}/api/dev-demo/presets`);
    expect(presetsRes.status).toBe(200);
    const presetsBody = await presetsRes.json();
    expect(presetsBody.dataSource).toBe('dev-demo-sandbox');
    expect(presetsBody.customers).toHaveLength(5);
    expect(presetsBody.astrologers.length).toBeGreaterThanOrEqual(5);
  });

  it('loads full demo astrologer profile with rates, stats, billing policy (1-min min), and demo reviews', async () => {
    const res = await fetch(
      `${baseUrl}/api/dev-demo/astrology/astrologers/astro_demo_shivajeet/profile?sort=helpful&page=1&limit=5`
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.dataSource).toBe('dev-demo-sandbox');
    expect(body.astrologer.id).toBe('astro_demo_shivajeet');
    expect(body.astrologer.isDemoProfile).toBe(true);
    expect(body.astrologer.verificationBadge).toBe('Demo Profile');
    expect(body.astrologer.chatRatePerMinute).toBe(38);
    expect(body.astrologer.audioRatePerMinute).toBe(45);
    expect(body.astrologer.videoRatePerMinute).toBe(60);
    expect(body.billingPolicySummary.minimumStartingMinutes).toBe(1);
    expect(body.reviews.length).toBeGreaterThan(0);
    expect(body.reviewsSummary.totalVerifiedReviews).toBe(body.reviews.length);
  });

  it('authenticates all 5 dev-demo customers (₹0, ₹25, ₹55, ₹100, ₹1000) via salted scrypt and rejects bad passwords', async () => {
    const bad = await loginCustomer('customer.c@astromilaan.dev', 'WrongPassword99');
    expect(bad.status).toBe(401);

    for (const preset of DEV_DEMO_CUSTOMER_PRESETS) {
      const loginRes = await loginCustomer(preset.email);
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.dataSource).toBe('dev-demo-sandbox');
      expect(loginRes.body.token).toBeTruthy();
      expect(loginRes.body.customer.walletBalance).toBe(preset.walletBalance);

      const setCookie = loginRes.headers.get('set-cookie') || '';
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=None');
      expect(setCookie).toContain('Secure');

      const walletRes = await fetch(`${baseUrl}/api/dev-demo/wallet/me`, {
        headers: { Authorization: `Bearer ${loginRes.body.token}` },
      });
      expect(walletRes.status).toBe(200);
      const walletBody = await walletRes.json();
      expect(walletBody.walletBalance).toBe(preset.walletBalance);
      expect(walletBody.billingPolicy.minimumStartingMinutes).toBe(1);
      expect(walletBody.rechargePackages).toHaveLength(8);
    }
  });

  it('EXACT ₹55 SCENARIO (Customer C vs ₹38 Chat / ₹45 Audio / ₹60 Video): Chat ELIGIBLE, Audio ELIGIBLE, Video INSUFFICIENT (₹5 shortfall)', async () => {
    const { body: login } = await loginCustomer('customer.c@astromilaan.dev');
    const token = login.token as string;

    const chat = await checkEligibility(token, { astrologerId: 'astro_demo_shivajeet', mode: 'chat' });
    expect(chat.status).toBe(200);
    expect(chat.body.eligible).toBe(true);
    expect(chat.body.currentBalance).toBe(55);
    expect(chat.body.ratePerMinute).toBe(38);
    expect(chat.body.requiredMinimumBalance).toBe(38);
    expect(chat.body.shortfallAmount).toBe(0);
    expect(chat.body.dataSource).toBe('dev-demo-sandbox');

    const audio = await checkEligibility(token, { astrologerId: 'astro_demo_shivajeet', mode: 'audio' });
    expect(audio.status).toBe(200);
    expect(audio.body.eligible).toBe(true);
    expect(audio.body.currentBalance).toBe(55);
    expect(audio.body.ratePerMinute).toBe(45);
    expect(audio.body.requiredMinimumBalance).toBe(45);
    expect(audio.body.shortfallAmount).toBe(0);

    const video = await checkEligibility(token, { astrologerId: 'astro_demo_shivajeet', mode: 'video' });
    expect(video.status).toBe(200);
    expect(video.body.eligible).toBe(false);
    expect(video.body.reason).toBe('INSUFFICIENT_BALANCE');
    expect(video.body.currentBalance).toBe(55);
    expect(video.body.ratePerMinute).toBe(60);
    expect(video.body.requiredMinimumBalance).toBe(60);
    expect(video.body.shortfallAmount).toBe(5);
    expect(video.body.rechargePackages).toHaveLength(8);

    // Phase 1 strict: verify wallet balance was NEVER deducted or credited
    expect(sandbox.customers.get('demo_cust_c')?.wallet_balance).toBe(55);
  });

  it('EXACT ₹100 SCENARIO (Customer D vs ₹38 Chat / ₹45 Audio / ₹60 Video): ALL 3 modes ELIGIBLE', async () => {
    const { body: login } = await loginCustomer('customer.d@astromilaan.dev');
    const token = login.token as string;

    for (const [mode, expectedRate] of [
      ['chat', 38],
      ['audio', 45],
      ['video', 60],
    ] as const) {
      const outcome = await checkEligibility(token, { astrologerId: 'astro_demo_shivajeet', mode });
      expect(outcome.status).toBe(200);
      expect(outcome.body.eligible).toBe(true);
      expect(outcome.body.currentBalance).toBe(100);
      expect(outcome.body.ratePerMinute).toBe(expectedRate);
      expect(outcome.body.requiredMinimumBalance).toBe(expectedRate);
      expect(outcome.body.shortfallAmount).toBe(0);
    }
    expect(sandbox.customers.get('demo_cust_d')?.wallet_balance).toBe(100);
  });

  it('validates Customer A (₹0), Customer B (₹25 exact minimum match), Customer E (₹1000), Busy, and Offline astrologers', async () => {
    // Customer A (₹0): blocked on all 3 modes
    const { body: loginA } = await loginCustomer('customer.a@astromilaan.dev');
    const aChat = await checkEligibility(loginA.token, { astrologerId: 'astro_demo_shivajeet', mode: 'chat' });
    expect(aChat.status).toBe(200);
    expect(aChat.body.eligible).toBe(false);
    expect(aChat.body.reason).toBe('INSUFFICIENT_BALANCE');
    expect(aChat.body.shortfallAmount).toBe(38);

    // Customer B (₹25) vs Swami Devanand (astro_08: Chat ₹25 / Audio ₹35 / Video ₹50)
    const { body: loginB } = await loginCustomer('customer.b@astromilaan.dev');
    const bChatExact = await checkEligibility(loginB.token, { astrologerId: 'astro_08', mode: 'chat' });
    expect(bChatExact.status).toBe(200);
    expect(bChatExact.body.eligible).toBe(true);
    expect(bChatExact.body.requiredMinimumBalance).toBe(25);
    expect(bChatExact.body.shortfallAmount).toBe(0);

    const bAudioShort = await checkEligibility(loginB.token, { astrologerId: 'astro_08', mode: 'audio' });
    expect(bAudioShort.status).toBe(200);
    expect(bAudioShort.body.eligible).toBe(false);
    expect(bAudioShort.body.reason).toBe('INSUFFICIENT_BALANCE');
    expect(bAudioShort.body.shortfallAmount).toBe(10);

    // Customer E (₹1,000) vs high-rate online astrologer (Dr. Meera Sharma ₹99/₹85/₹129)
    const { body: loginE } = await loginCustomer('customer.e@astromilaan.dev');
    const eVideo = await checkEligibility(loginE.token, { astrologerId: 'astro_05', mode: 'video' });
    expect(eVideo.status).toBe(200);
    expect(eVideo.body.eligible).toBe(true);
    expect(eVideo.body.requiredMinimumBalance).toBe(129);

    // Busy astrologer (astro_07 Pandit Kavya)
    const eBusy = await checkEligibility(loginE.token, { astrologerId: 'astro_07', mode: 'chat' });
    expect(eBusy.status).toBe(409);
    expect(eBusy.body.eligible).toBe(false);
    expect(eBusy.body.reason).toBe('ASTROLOGER_BUSY');

    // Offline astrologer (astro_03 Sarita Sharma)
    const eOffline = await checkEligibility(loginE.token, { astrologerId: 'astro_03', mode: 'chat' });
    expect(eOffline.status).toBe(409);
    expect(eOffline.body.eligible).toBe(false);
    expect(eOffline.body.reason).toBe('ASTROLOGER_OFFLINE');
  });

  it('enforces security: rejects unauthenticated calls, ignores tampered walletBalance, blocks cross-user IDs, blocks concurrent duplicates, and revokes token on logout', async () => {
    // 1. Unauthenticated
    const unauth = await checkEligibility(null, { astrologerId: 'astro_demo_shivajeet', mode: 'chat' });
    expect(unauth.status).toBe(401);

    // 2. Frontend wallet balance tampering ignored
    const { body: loginA } = await loginCustomer('customer.a@astromilaan.dev');
    const tampered = await checkEligibility(loginA.token, {
      astrologerId: 'astro_demo_shivajeet',
      mode: 'chat',
      walletBalance: 999999,
      currentBalance: 999999,
    });
    expect(tampered.status).toBe(200);
    expect(tampered.body.currentBalance).toBe(0);
    expect(tampered.body.eligible).toBe(false);
    expect(tampered.body.reason).toBe('INSUFFICIENT_BALANCE');

    // 3. Cross-user customerId forbidden
    const crossUser = await checkEligibility(loginA.token, {
      astrologerId: 'astro_demo_shivajeet',
      mode: 'chat',
      customerId: 'demo_cust_e',
    });
    expect(crossUser.status).toBe(403);
    expect(crossUser.body.reason).toBe('FORBIDDEN');

    // 4. Concurrent duplicate requests for the same customer
    const { body: loginE } = await loginCustomer('customer.e@astromilaan.dev');
    const [r1, r2] = await Promise.all([
      checkEligibility(loginE.token, { astrologerId: 'astro_demo_shivajeet', mode: 'chat' }),
      checkEligibility(loginE.token, { astrologerId: 'astro_demo_shivajeet', mode: 'audio' }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);
    const dupRes = r1.status === 409 ? r1 : r2;
    expect(dupRes.body.reason).toBe('DUPLICATE_REQUEST');

    // 5. Recharge packages preview is read-only & Phase 1 notice present
    const pkgRes = await fetch(`${baseUrl}/api/dev-demo/wallet/recharge-packages`);
    expect(pkgRes.status).toBe(200);
    const pkgBody = await pkgRes.json();
    expect(pkgBody.packages).toHaveLength(8);
    expect(pkgBody.paymentGatewayEnabled).toBe(false);
    expect(pkgBody.phaseNotice).toContain('next phase');

    // 6. Logout immediately revokes token
    const logoutRes = await fetch(`${baseUrl}/api/dev-demo/auth/customer/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginE.token}` },
    });
    expect(logoutRes.status).toBe(200);

    const postLogout = await fetch(`${baseUrl}/api/dev-demo/wallet/me`, {
      headers: { Authorization: `Bearer ${loginE.token}` },
    });
    expect(postLogout.status).toBe(401);
  });
});
