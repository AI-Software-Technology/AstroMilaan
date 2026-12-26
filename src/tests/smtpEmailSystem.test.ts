/**
 * Centralized Gmail SMTP Email System & Branded Template Tests
 *
 * Uses strictly mocked Nodemailer transports and static sample recipients.
 * Zero real emails are sent. Zero real secrets or credentials are used.
 */
import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  EMAIL_TEMPLATE_CATALOG,
  getCanonicalEmailBaseUrl,
  getSampleTemplateData,
  isPublicHttpsSiteUrl,
  renderEmailPreviewGalleryHtml,
  renderEmailTemplate,
  resolveEmailLogoUrl,
} from '../../server/services/emailTemplates';
import {
  classifySmtpError,
  createSmtpEmailService,
  maskEmailForLog,
} from '../../server/services/smtpEmailService';
import { createEnvAstrologyOtpDeliveryProvider } from '../../server/services/astrologyOtpDelivery';

const TEST_SMTP_ENV: NodeJS.ProcessEnv = {
  SMTP_HOST: 'smtp.gmail.com',
  SMTP_PORT: '587',
  SMTP_SECURE: 'false',
  SMTP_USER: 'test-sender@example.invalid',
  SMTP_PASS: 'unit-test-fake-pass-only',
  SMTP_FROM: 'AstroMilaan <test-sender@example.invalid>',
};

describe('Centralized Gmail SMTP Email System & Templates', () => {
  const OFFICIAL_LOGO_URL = 'https://i.ibb.co/rR59LNYc/Screenshot-2026-12-26-140310.png';

  it('renders all 7 branded templates with official publicly hosted HTTPS logo, fallback styling, HTML escaping, and plain-text fallback', () => {
    expect(EMAIL_TEMPLATE_CATALOG).toHaveLength(7);
    for (const meta of EMAIL_TEMPLATE_CATALOG) {
      const sample = getSampleTemplateData(meta.id);
      const rendered = renderEmailTemplate(meta.id, sample);

      expect(rendered.subject.length).toBeGreaterThan(5);
      expect(rendered.html).toContain(`<img src="${OFFICIAL_LOGO_URL}"`);
      expect(rendered.html).toContain('alt="AstroMilaan"');
      expect(rendered.html).toContain('width="160" height="72" border="0"');
      expect(rendered.html).not.toContain('/images/astrology_logo.png');
      expect(rendered.html).not.toContain('src="/images/');
      expect(rendered.html).not.toContain('src="http://localhost');
      expect(rendered.html).not.toContain('src="data:');
      expect(rendered.html).not.toContain('ais-dev-');
      expect(rendered.html).toContain('AstroMilaan');
      expect(rendered.html).toContain('@media only screen and (max-width: 600px)');
      expect(rendered.text.length).toBeGreaterThan(20);
      expect(rendered.text).toContain('AstroMilaan');
    }
  });

  it('always resolves email logo URL to the official hosted HTTPS asset and validates canonical site URLs', () => {
    expect(isPublicHttpsSiteUrl('https://astromilaan.com')).toBe('https://astromilaan.com');
    expect(isPublicHttpsSiteUrl('https://astromilaan.com/')).toBe('https://astromilaan.com');
    expect(isPublicHttpsSiteUrl('http://localhost:3000')).toBeNull();
    expect(isPublicHttpsSiteUrl('http://astromilaan.com')).toBeNull();
    expect(isPublicHttpsSiteUrl('https://127.0.0.1:3000')).toBeNull();
    expect(isPublicHttpsSiteUrl('https://192.168.1.5')).toBeNull();
    expect(isPublicHttpsSiteUrl('https://ais-dev-35ht7ai7zkcjqn6drrtldm-936636067752.asia-southeast1.run.app')).toBeNull();

    expect(
      getCanonicalEmailBaseUrl({
        PUBLIC_SITE_URL: 'https://www.astromilaan.com',
        CANONICAL_SITE_URL: 'http://localhost:3000',
      })
    ).toBe('https://www.astromilaan.com');

    expect(
      resolveEmailLogoUrl({
        CANONICAL_SITE_URL: 'http://localhost:3000',
        APP_URL: 'https://ais-dev-35ht7ai7zkcjqn6drrtldm-936636067752.asia-southeast1.run.app',
      })
    ).toBe(OFFICIAL_LOGO_URL);

    // Relative / localhost assetBaseUrl overrides must be ignored
    const rendered = renderEmailTemplate(
      'verification_otp',
      { otp: '123456', expiryMinutes: 10 },
      { assetBaseUrl: 'http://localhost:3000' }
    );
    expect(rendered.html).toContain(`src="${OFFICIAL_LOGO_URL}"`);
  });

  it('escapes untrusted user input and blocks javascript: URLs in HTML templates', () => {
    const otpMail = renderEmailTemplate('verification_otp', {
      customerName: '<script>alert("xss")</script>',
      otp: '998877',
      expiryMinutes: 10,
      purpose: 'registration',
    });
    expect(otpMail.html).not.toContain('<script>');
    expect(otpMail.html).toContain('&lt;script&gt;');
    expect(otpMail.html).toContain('998877');

    const resetMail = renderEmailTemplate('password_reset_link', {
      recipientName: 'Test User',
      resetLink: 'javascript:alert(1)',
      expiryMinutes: 30,
    });
    expect(resetMail.html).not.toContain('javascript:alert(1)');
    expect(resetMail.html).toContain('https://astromilaan.com');
  });

  it('renders Astrologer Approval email with separate Login ID and Temporary Password sections', () => {
    const rendered = renderEmailTemplate('astrologer_approval', {
      astrologerName: 'Acharya Demo',
      loginId: 'ASTRO-000999',
      temporaryPassword: 'Temp!UnitTest9',
      loginUrl: 'https://astromilaan.com/astrologer/login',
    });
    expect(rendered.subject).toBe('Congratulations! Your AstroMilaan Astrologer Account Is Approved');
    expect(rendered.html).toContain('Unique Astrologer Login ID');
    expect(rendered.html).toContain('Temporary Password (First Login Only)');
    expect(rendered.html).toContain('ASTRO-000999');
    expect(rendered.html).toContain('Temp!UnitTest9');
    expect(rendered.html).toContain('Mandatory First-Login Password Change');
    expect(rendered.text).toContain('ASTRO-000999');
    expect(rendered.text).toContain('Temp!UnitTest9');
  });

  it('renders Astrologer Rejection email with actual Admin reason and plain-text fallback', () => {
    const rendered = renderEmailTemplate('astrologer_rejection', {
      astrologerName: 'Applicant Test',
      applicationReference: 'AM-ASTRO-000042',
      rejectionReason: 'Submitted ID document was cropped.',
      reapplyUrl: 'https://astromilaan.com/astrologer/apply',
    });
    expect(rendered.subject).toBe('Update Regarding Your AstroMilaan Astrologer Application');
    expect(rendered.html).toContain('Submitted ID document was cropped.');
    expect(rendered.text).toContain('AM-ASTRO-000042');
    expect(rendered.text).toContain('Submitted ID document was cropped.');
  });

  it('renders standalone preview gallery using sample data only with desktop/mobile switcher', () => {
    const gallery = renderEmailPreviewGalleryHtml('astrologer_approval');
    expect(gallery).toContain('PREVIEW MODE (SAMPLE DATA)');
    expect(gallery).toContain('Desktop (680px)');
    expect(gallery).toContain('Mobile (375px)');
    expect(gallery).toContain('Plain-Text Fallback');
    expect(gallery).toContain('SAMPLE-TEMP-PASS-NOT-REAL');
  });

  it('sends Customer OTP, Welcome, Approval, Rejection, Reset, and Password Changed emails without logging secrets', async () => {
    const logs: Record<string, unknown>[] = [];
    const sentMessages: any[] = [];

    const service = createSmtpEmailService({
      env: TEST_SMTP_ENV,
      logger: (entry) => logs.push(entry),
      transporterFactory: () => ({
        sendMail: vi.fn(async (msg) => {
          sentMessages.push(msg);
          return { messageId: `<mock_${sentMessages.length}@invalid>`, accepted: [String(msg.to)], rejected: [] };
        }),
        verify: vi.fn(async () => true),
      }),
    });

    const otpRes = await service.sendTemplatedEmail({
      to: 'customer@example.invalid',
      templateId: 'verification_otp',
      data: { customerName: 'Ananya', otp: '735192', expiryMinutes: 10, purpose: 'registration' },
    });
    expect(otpRes.sent).toBe(true);
    expect(otpRes.provider).toBe('gmail_smtp');

    const welcomeRes = await service.sendTemplatedEmail({
      to: 'customer@example.invalid',
      templateId: 'customer_welcome',
      data: { customerName: 'Ananya' },
    });
    expect(welcomeRes.sent).toBe(true);

    const approvalRes = await service.sendTemplatedEmail({
      to: 'astro@example.invalid',
      templateId: 'astrologer_approval',
      data: {
        astrologerName: 'Acharya Test',
        loginId: 'ASTRO-000101',
        temporaryPassword: 'SECRET-TEMP-PASSWORD-XYZ',
        loginUrl: 'https://astromilaan.com/astrologer/login',
      },
    });
    expect(approvalRes.sent).toBe(true);

    const resetRes = await service.sendTemplatedEmail({
      to: 'astro@example.invalid',
      templateId: 'password_reset_link',
      data: {
        recipientName: 'Acharya Test',
        resetLink: 'https://astromilaan.com/astrologer/login?resetToken=SUPER_SECRET_TOKEN_999',
        expiryMinutes: 30,
      },
    });
    expect(resetRes.sent).toBe(true);

    const changedRes = await service.sendTemplatedEmail({
      to: 'customer@example.invalid',
      templateId: 'password_changed',
      data: { recipientName: 'Ananya', accountTypeLabel: 'AstroMilaan Customer' },
    });
    expect(changedRes.sent).toBe(true);

    // Ensure logs NEVER contain OTPs, passwords, reset tokens, or SMTP_PASS
    const serializedLogs = JSON.stringify(logs);
    expect(serializedLogs).not.toContain('735192');
    expect(serializedLogs).not.toContain('SECRET-TEMP-PASSWORD-XYZ');
    expect(serializedLogs).not.toContain('SUPER_SECRET_TOKEN_999');
    expect(serializedLogs).not.toContain('unit-test-fake-pass-only');
    expect(serializedLogs).not.toContain('customer@example.invalid');
    expect(serializedLogs).toContain(maskEmailForLog('customer@example.invalid'));
  });

  it('prevents duplicate email sends within dedupe window when idempotencyKey matches', async () => {
    const sendMail = vi.fn(async () => ({ messageId: '<dedup_1@invalid>', accepted: ['a@b.invalid'], rejected: [] }));
    const service = createSmtpEmailService({
      env: TEST_SMTP_ENV,
      logger: () => undefined,
      transporterFactory: () => ({ sendMail, verify: vi.fn(async () => true) }),
    });

    const first = await service.sendTemplatedEmail({
      to: 'a@b.invalid',
      templateId: 'customer_welcome',
      data: { customerName: 'Test' },
      idempotencyKey: 'welcome:cust_1',
    });
    const second = await service.sendTemplatedEmail({
      to: 'a@b.invalid',
      templateId: 'customer_welcome',
      data: { customerName: 'Test' },
      idempotencyKey: 'welcome:cust_1',
    });

    expect(first.sent).toBe(true);
    expect(second.sent).toBe(true);
    expect(second.deduplicated).toBe(true);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it('reports honest failures for unconfigured SMTP, invalid credentials, and network errors', async () => {
    const unconfigured = createSmtpEmailService({ env: {}, logger: () => undefined });
    const unconfRes = await unconfigured.verifyConnection();
    expect(unconfRes.ok).toBe(false);
    expect(unconfRes.errorCategory).toBe('PROVIDER_NOT_CONFIGURED');
    expect(unconfRes.missingEnvVars).toEqual(['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']);

    const badAuthService = createSmtpEmailService({
      env: TEST_SMTP_ENV,
      logger: () => undefined,
      transporterFactory: () => ({
        sendMail: vi.fn(async () => {
          const err: any = new Error('Invalid login: 535-5.7.8 Username and Password not accepted');
          err.code = 'EAUTH';
          err.responseCode = 535;
          throw err;
        }),
        verify: vi.fn(async () => {
          const err: any = new Error('Invalid login: 535');
          err.code = 'EAUTH';
          err.responseCode = 535;
          throw err;
        }),
      }),
    });

    const verifyBad = await badAuthService.verifyConnection();
    expect(verifyBad.ok).toBe(false);
    expect(verifyBad.errorCategory).toBe('AUTH_FAILED');

    const sendBad = await badAuthService.sendTemplatedEmail({
      to: 'customer@example.invalid',
      templateId: 'verification_otp',
      data: { otp: '112233', expiryMinutes: 10 },
    });
    expect(sendBad.sent).toBe(false);
    expect(sendBad.status).toBe('FAILED');
    expect(sendBad.errorCategory).toBe('AUTH_FAILED');

    expect(classifySmtpError({ code: 'ETIMEDOUT' }).category).toBe('TIMEOUT');
    expect(classifySmtpError({ code: 'ECONNREFUSED' }).category).toBe('CONNECTION_REFUSED');
  });

  it('never falls back to Resend even if legacy RESEND_API_KEY is present in env', () => {
    const provider = createEnvAstrologyOtpDeliveryProvider({
      RESEND_API_KEY: 're_legacy_key_should_be_ignored',
      OTP_EMAIL_FROM: 'legacy@astromilaan.test',
    });
    expect(provider.isChannelConfigured('email')).toBe(false);
    expect(provider.getConfigStatus().email.provider).toBe('none');
    expect(provider.getConfigStatus().email.missingEnvVars).toContain('SMTP_HOST');
  });

  it('has ZERO active Resend API calls in server/ or src/', () => {
    const serverFiles = [
      'server/services/smtpEmailService.ts',
      'server/services/emailTemplates.ts',
      'server/services/astrologyOtpDelivery.ts',
      'server/services/astrologerEmailService.ts',
      'server/routes/emailSystemRoutes.ts',
    ];
    for (const rel of serverFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(content).not.toContain('api.resend.com');
      expect(content).not.toContain('RESEND_API_KEY');
    }
  });
});
