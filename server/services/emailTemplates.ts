/**
 * ASTRO MILAAN — Centralized Reusable Branded Email Template System
 *
 * Security & Quality Guarantees:
 * - Every dynamic user/system value is strictly HTML-escaped (`escapeHtml`).
 * - Every dynamic link URL is strictly validated (`sanitizeHttpUrl`) to block
 *   `javascript:`, `data:`, or non-http(s) URLs.
 * - Uses the official publicly hosted AstroMilaan brand logo URL.
 * - Every template emits BOTH a responsive HTML body (table-based for Gmail, Outlook,
 *   Apple Mail, mobile & desktop) AND a clean plain-text fallback.
 * - Preview mode uses strictly static sample values — never real OTPs, passwords,
 *   reset tokens, or customer records.
 */

export type EmailTemplateId =
  | 'verification_otp'
  | 'customer_welcome'
  | 'astrologer_application_received'
  | 'astrologer_approval'
  | 'astrologer_rejection'
  | 'password_reset_link'
  | 'password_changed';

export interface RenderedEmailTemplate {
  templateId: EmailTemplateId;
  subject: string;
  html: string;
  text: string;
}

export interface EmailTemplateMeta {
  id: EmailTemplateId;
  label: string;
  audience: 'Customer' | 'Astrologer' | 'All Accounts';
  description: string;
  defaultSubject: string;
}

export interface VerificationOtpTemplateData {
  customerName?: string;
  otp: string;
  expiryMinutes: number;
  purpose?: 'registration' | 'email_verification' | 'password_reset';
  supportEmail?: string;
}

export interface CustomerWelcomeTemplateData {
  customerName: string;
  loginUrl?: string;
  supportEmail?: string;
}

export interface AstrologerApplicationReceivedTemplateData {
  astrologerName: string;
  applicationReference: string;
  supportEmail?: string;
}

export interface AstrologerApprovalTemplateData {
  astrologerName: string;
  loginId: string;
  temporaryPassword: string;
  loginUrl: string;
  supportEmail?: string;
}

export interface AstrologerRejectionTemplateData {
  astrologerName: string;
  applicationReference: string;
  rejectionReason: string;
  reapplyUrl: string;
  supportEmail?: string;
}

export interface PasswordResetLinkTemplateData {
  recipientName: string;
  resetLink: string;
  expiryMinutes: number;
  loginId?: string;
  supportEmail?: string;
}

export interface PasswordChangedTemplateData {
  recipientName: string;
  accountTypeLabel?: string;
  changedAtLabel?: string;
  loginUrl?: string;
  supportEmail?: string;
}

export interface EmailTemplateDataMap {
  verification_otp: VerificationOtpTemplateData;
  customer_welcome: CustomerWelcomeTemplateData;
  astrologer_application_received: AstrologerApplicationReceivedTemplateData;
  astrologer_approval: AstrologerApprovalTemplateData;
  astrologer_rejection: AstrologerRejectionTemplateData;
  password_reset_link: PasswordResetLinkTemplateData;
  password_changed: PasswordChangedTemplateData;
}

export interface RenderOptions {
  /** Overrides base URL for brand logo image. Must be a public HTTPS URL for real emails. */
  assetBaseUrl?: string;
  /** Optional explicit override for support email displayed in footer. */
  supportEmail?: string;
}

// Official AstroMilaan brand tokens (matching the existing warm saffron/ivory UI)
const BRAND = {
  name: 'AstroMilaan',
  tagline: 'Authentic Vedic Guidance & Trusted Consultations',
  officialLogoUrl: 'https://i.ibb.co/rR59LNYc/Screenshot-2026-12-26-140310.png',
  bgOuter: '#FAF3E3',
  bgCard: '#FFFDF9',
  bgSoft: '#FFF6DF',
  bgMuted: '#F9F2E4',
  bgDanger: '#FEF2F2',
  borderGold: '#E8D0A3',
  borderWarm: '#EFE1C6',
  borderAccent: '#DFC48F',
  borderDanger: '#FECACA',
  primary: '#FFC43D',
  primaryText: '#29252A',
  heading: '#5C3008',
  accentText: '#85420E',
  body: '#3B2F2A',
  muted: '#6B4A35',
  subtle: '#8A6F5A',
  dangerText: '#7F1D1D',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
  successText: '#065F46',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeHttpUrl(rawUrl: string | undefined, fallback = 'https://astromilaan.com'): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return fallback;
}

const NON_PUBLIC_HOST_RE = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)$/i;
const PRIVATE_IPV4_RE = /^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/;
const AUTH_GATED_PREVIEW_RE = /^ais-dev-.*\.run\.app$/i;
const DEFAULT_PUBLIC_SITE_URL = 'https://astromilaan.com';

/**
 * Validates that a candidate site origin is an absolute, publicly accessible HTTPS URL.
 * Rejects relative paths, http://, localhost/loopback, private IPs, and auth-gated dev preview URLs.
 */
export function isPublicHttpsSiteUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (NON_PUBLIC_HOST_RE.test(host)) return null;
    if (host.endsWith('.local') || host.endsWith('.internal')) return null;
    if (PRIVATE_IPV4_RE.test(host)) return null;
    if (AUTH_GATED_PREVIEW_RE.test(host)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getCanonicalEmailBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const candidates = [
    env.PUBLIC_SITE_URL,
    env.PRODUCTION_SITE_URL,
    env.CANONICAL_SITE_URL,
  ];
  for (const candidate of candidates) {
    const valid = isPublicHttpsSiteUrl(candidate);
    if (valid) return valid;
  }
  return DEFAULT_PUBLIC_SITE_URL;
}

export function resolveEmailLogoUrl(_env: NodeJS.ProcessEnv = process.env): string {
  return BRAND.officialLogoUrl;
}

export function getDefaultSupportEmail(env: NodeJS.ProcessEnv = process.env): string {
  const smtpUser = (env.SMTP_USER || '').trim();
  if (smtpUser && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(smtpUser)) {
    return smtpUser;
  }
  return 'astromilaan@gmail.com';
}

function resolveLogoUrl(_options?: RenderOptions): string {
  return BRAND.officialLogoUrl;
}

function wrapBrandedLayout(params: {
  preheader: string;
  eyebrow: string;
  title: string;
  bodyHtml: string;
  supportEmail: string;
  logoUrl: string;
}): string {
  const safePreheader = escapeHtml(params.preheader);
  const safeEyebrow = escapeHtml(params.eyebrow);
  const safeTitle = escapeHtml(params.title);
  const safeSupport = escapeHtml(params.supportEmail);
  const safeLogoUrl = escapeHtml(sanitizeHttpUrl(params.logoUrl, BRAND.officialLogoUrl));
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${safeTitle}</title>
  <style>
    @media only screen and (max-width: 600px) {
      .am-container { width: 100% !important; border-radius: 10px !important; }
      .am-pad { padding: 22px 18px !important; }
      .am-header-pad { padding: 20px 18px !important; }
      .am-otp { font-size: 28px !important; letter-spacing: 6px !important; }
      .am-cta { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${BRAND.bgOuter};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:${BRAND.body};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${safePreheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${BRAND.bgOuter};width:100%;">
    <tr>
      <td align="center" style="padding:28px 14px;">
        <table role="presentation" class="am-container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:${BRAND.bgCard};border:1px solid ${BRAND.borderGold};border-radius:16px;overflow:hidden;box-shadow:0 4px 18px rgba(92,48,8,0.06);">
          <!-- Official Brand Header -->
          <tr>
            <td class="am-header-pad" align="center" style="background-color:${BRAND.bgSoft};border-bottom:1px solid ${BRAND.borderGold};padding:24px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                <tr>
                  <td align="center" style="padding-bottom:10px;">
                    <img src="${safeLogoUrl}" alt="AstroMilaan" width="160" height="72" border="0" style="display:block;width:160px;max-width:100%;height:auto;border:1px solid ${BRAND.borderGold};border-radius:10px;background-color:${BRAND.bgSoft};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:13px;font-weight:700;line-height:72px;color:${BRAND.heading};text-align:center;text-decoration:none;outline:none;" />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:22px;font-weight:700;letter-spacing:0.3px;color:${BRAND.heading};line-height:1.2;">${BRAND.name}</td>
                </tr>
                <tr>
                  <td align="center" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;color:${BRAND.muted};padding-top:4px;letter-spacing:0.2px;line-height:1.4;">${BRAND.tagline}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Accent Bar -->
          <tr>
            <td style="height:4px;background-color:${BRAND.primary};font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td class="am-pad" style="padding:32px 36px 28px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${BRAND.accentText};">${safeEyebrow}</p>
              <h1 style="margin:0 0 18px;font-size:22px;font-weight:700;color:${BRAND.heading};line-height:1.3;">${safeTitle}</h1>
              ${params.bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:${BRAND.bgMuted};border-top:1px solid ${BRAND.borderWarm};padding:20px 32px;text-align:center;">
              <p style="margin:0 0 6px;font-size:12px;color:${BRAND.muted};line-height:1.5;">
                Need help? Contact us at <a href="mailto:${safeSupport}" style="color:${BRAND.accentText};text-decoration:none;font-weight:600;">${safeSupport}</a>
              </p>
              <p style="margin:0;font-size:11px;color:${BRAND.subtle};line-height:1.5;">
                &copy; ${year} ${BRAND.name}. This is an automated security or service notification.<br />
                Please do not reply with sensitive personal details, passwords, or OTP codes.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderButton(label: string, href: string): string {
  const safeHref = escapeHtml(sanitizeHttpUrl(href));
  const safeLabel = escapeHtml(label);
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 20px;">
    <tr>
      <td align="center" style="border-radius:10px;background-color:${BRAND.primary};">
        <a class="am-cta" href="${safeHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;color:${BRAND.primaryText};text-decoration:none;border-radius:10px;letter-spacing:0.2px;">${safeLabel}</a>
      </td>
    </tr>
  </table>`;
}

function renderSecurityNote(text: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0;background-color:${BRAND.bgMuted};border:1px solid ${BRAND.borderWarm};border-radius:10px;">
    <tr>
      <td style="padding:13px 16px;font-size:12px;line-height:1.6;color:${BRAND.muted};">
        <strong style="color:${BRAND.heading};">Security Notice:</strong> ${escapeHtml(text)}
      </td>
    </tr>
  </table>`;
}

export const EMAIL_TEMPLATE_CATALOG: EmailTemplateMeta[] = [
  {
    id: 'verification_otp',
    label: 'Email Verification / Reset OTP',
    audience: 'Customer',
    description: '6-digit One-Time Password for customer registration, email verification, or password reset.',
    defaultSubject: 'Your AstroMilaan Verification Code',
  },
  {
    id: 'customer_welcome',
    label: 'Customer Welcome Email',
    audience: 'Customer',
    description: 'Sent after a customer completes account verification and activates their AstroMilaan account.',
    defaultSubject: 'Welcome to AstroMilaan!',
  },
  {
    id: 'astrologer_application_received',
    label: 'Astrologer Application Received',
    audience: 'Astrologer',
    description: 'Confirms receipt of a newly submitted Astrologer onboarding application with its reference number.',
    defaultSubject: 'AstroMilaan Received Your Astrologer Application',
  },
  {
    id: 'astrologer_approval',
    label: 'Astrologer Approval & Credentials',
    audience: 'Astrologer',
    description: 'Delivers the unique Astrologer Login ID, temporary password, portal link, and first-login change warning.',
    defaultSubject: 'Congratulations! Your AstroMilaan Astrologer Account Is Approved',
  },
  {
    id: 'astrologer_rejection',
    label: 'Astrologer Application Rejection',
    audience: 'Astrologer',
    description: 'Communicates the application decision, Admin-supplied rejection reason, and re-application guidance.',
    defaultSubject: 'Update Regarding Your AstroMilaan Astrologer Application',
  },
  {
    id: 'password_reset_link',
    label: 'Password Reset Link',
    audience: 'Astrologer',
    description: 'Single-use expiring password reset link without ever revealing the existing password.',
    defaultSubject: 'Reset Your AstroMilaan Account Password',
  },
  {
    id: 'password_changed',
    label: 'Password Changed Confirmation',
    audience: 'All Accounts',
    description: 'Security confirmation notifying the account owner after a successful password change or reset.',
    defaultSubject: 'Your AstroMilaan Password Was Updated',
  },
];

export function renderEmailTemplate<T extends EmailTemplateId>(
  templateId: T,
  data: EmailTemplateDataMap[T],
  options: RenderOptions = {}
): RenderedEmailTemplate {
  const logoUrl = resolveLogoUrl(options);
  const supportEmail =
    (options.supportEmail || (data as { supportEmail?: string }).supportEmail || '').trim() ||
    getDefaultSupportEmail();

  switch (templateId) {
    case 'verification_otp': {
      const d = data as VerificationOtpTemplateData;
      const name = (d.customerName || 'Valued Member').trim();
      const expiry = Math.max(1, Math.round(Number(d.expiryMinutes) || 10));
      const expiryLabel = `${expiry} ${expiry === 1 ? 'minute' : 'minutes'}`;
      const subject = 'Your AstroMilaan Verification Code';

      const purposeSentence =
        d.purpose === 'password_reset'
          ? 'We received a request to reset your AstroMilaan account password. Please use the following One-Time Password to continue.'
          : d.purpose === 'email_verification'
            ? 'We received a request to verify your email address. Please use the following One-Time Password to complete your verification.'
            : 'Welcome to AstroMilaan! We received a request to verify your email address. Please use the following One-Time Password to complete your verification.';

      const bodyHtml = `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hello <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:${BRAND.body};">${escapeHtml(purposeSentence)}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 22px;background-color:${BRAND.bgSoft};border:2px dashed ${BRAND.borderAccent};border-radius:12px;">
          <tr>
            <td align="center" style="padding:22px 16px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${BRAND.accentText};">One-Time Password (OTP)</p>
              <p class="am-otp" style="margin:0;font-size:34px;font-weight:800;letter-spacing:8px;color:${BRAND.heading};font-family:'Courier New',Courier,monospace;">${escapeHtml(d.otp)}</p>
              <p style="margin:10px 0 0;font-size:12px;color:${BRAND.muted};">Valid for <strong>${expiryLabel}</strong></p>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">For your security, please do not share this code with anyone. AstroMilaan will never ask for your OTP over phone, SMS, or WhatsApp.</p>
        <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:${BRAND.muted};">If you did not request this verification, you can safely ignore this email.</p>
        <p style="margin:0;font-size:14px;line-height:1.6;">Warm regards,<br /><strong style="color:${BRAND.heading};">Team AstroMilaan</strong></p>
      `;

      const text = [
        `Hello ${name},`,
        '',
        purposeSentence,
        '',
        `OTP: ${d.otp}`,
        '',
        `This OTP is valid for ${expiryLabel}.`,
        '',
        'For your security, please do not share this code with anyone.',
        '',
        'If you did not request this verification, you can safely ignore this email.',
        '',
        'Warm regards,',
        'Team AstroMilaan',
        '',
        `Need help? Contact us at ${supportEmail}`,
      ].join('\n');

      return {
        templateId,
        subject,
        html: wrapBrandedLayout({
          preheader: `Your AstroMilaan verification code is valid for ${expiryLabel}.`,
          eyebrow: 'Email Verification',
          title: 'Your Verification Code',
          bodyHtml,
          supportEmail,
          logoUrl,
        }),
        text,
      };
    }

    case 'customer_welcome': {
      const d = data as CustomerWelcomeTemplateData;
      const name = (d.customerName || 'Valued Member').trim();
      const loginUrl = sanitizeHttpUrl(d.loginUrl || `${getCanonicalEmailBaseUrl()}/astrology`);
      const subject = 'Welcome to AstroMilaan!';

      const bodyHtml = `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hello <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;">Welcome to <strong>AstroMilaan</strong>! Your email verification is complete and your account is now active.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;background-color:${BRAND.successBg};border:1px solid ${BRAND.successBorder};border-radius:10px;">
          <tr>
            <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:${BRAND.successText};">
              <strong>Registration Confirmed:</strong> You can now sign in securely and explore personalized Vedic astrology services.
            </td>
          </tr>
        </table>
        <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:${BRAND.heading};">Here is what you can explore next:</p>
        <ul style="margin:0 0 18px;padding-left:20px;font-size:14px;line-height:1.8;color:${BRAND.body};">
          <li>Complete your birth profile for personalized Kundli insights.</li>
          <li>Consult verified Vedic astrologers via chat, audio, or video.</li>
          <li>Explore Today&apos;s Panchang, Kundli Matching, and the Astrology Store.</li>
        </ul>
        ${renderButton('Explore AstroMilaan', loginUrl)}
        <p style="margin:0;font-size:14px;line-height:1.6;">Warm regards,<br /><strong style="color:${BRAND.heading};">Team AstroMilaan</strong></p>
      `;

      const text = [
        `Hello ${name},`,
        '',
        'Welcome to AstroMilaan! Your email verification is complete and your account is now active.',
        '',
        'Next steps:',
        '- Complete your birth profile for personalized Kundli insights.',
        '- Consult verified Vedic astrologers via chat, audio, or video.',
        '- Explore Today Panchang, Kundli Matching, and the Astrology Store.',
        '',
        `Get started: ${loginUrl}`,
        '',
        'Warm regards,',
        'Team AstroMilaan',
        '',
        `Need help? Contact us at ${supportEmail}`,
      ].join('\n');

      return {
        templateId,
        subject,
        html: wrapBrandedLayout({
          preheader: 'Your AstroMilaan account is now verified and active.',
          eyebrow: 'Welcome Aboard',
          title: 'Welcome to AstroMilaan!',
          bodyHtml,
          supportEmail,
          logoUrl,
        }),
        text,
      };
    }

    case 'astrologer_application_received': {
      const d = data as AstrologerApplicationReceivedTemplateData;
      const name = (d.astrologerName || 'Applicant').trim();
      const subject = 'AstroMilaan Received Your Astrologer Application';

      const bodyHtml = `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Namaste <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;">Thank you for applying to join AstroMilaan as a verified astrologer. We have successfully received your application and uploaded documents.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;background-color:${BRAND.bgSoft};border:1px solid ${BRAND.borderAccent};border-radius:10px;">
          <tr>
            <td style="padding:16px 18px;">
              <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${BRAND.accentText};">Application Reference</p>
              <p style="margin:0;font-size:18px;font-weight:700;color:${BRAND.heading};font-family:'Courier New',Courier,monospace;">${escapeHtml(d.applicationReference)}</p>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;">Our Admin Team will carefully review your credentials and verification documents. Once the review is complete, you will receive an email update on this address.</p>
        ${renderSecurityNote('Never share your identity documents or account details over unofficial messages. Only AstroMilaan Admin will review your submission.')}
        <p style="margin:20px 0 0;font-size:14px;line-height:1.6;">Warm regards,<br /><strong style="color:${BRAND.heading};">AstroMilaan Onboarding Team</strong></p>
      `;

      const text = [
        `Namaste ${name},`,
        '',
        'Thank you for applying to join AstroMilaan as a verified astrologer. We have received your application.',
        '',
        `Application Reference: ${d.applicationReference}`,
        '',
        'Our Admin Team will review your credentials and verification documents and notify you by email once a decision is made.',
        '',
        'Warm regards,',
        'AstroMilaan Onboarding Team',
        '',
        `Need help? Contact us at ${supportEmail}`,
      ].join('\n');

      return {
        templateId,
        subject,
        html: wrapBrandedLayout({
          preheader: `Application ${d.applicationReference} received for review.`,
          eyebrow: 'Astrologer Onboarding',
          title: 'Application Received',
          bodyHtml,
          supportEmail,
          logoUrl,
        }),
        text,
      };
    }

    case 'astrologer_approval': {
      const d = data as AstrologerApprovalTemplateData;
      const name = (d.astrologerName || 'Astrologer').trim();
      const loginUrl = sanitizeHttpUrl(d.loginUrl || `${getCanonicalEmailBaseUrl()}/astrologer/login`);
      const subject = 'Congratulations! Your AstroMilaan Astrologer Account Is Approved';

      const bodyHtml = `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Namaste <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.65;"><strong>Congratulations!</strong> Your astrologer application has been verified and approved by the AstroMilaan Admin Team. Your dedicated Astrologer Portal account is now ready.</p>

        <!-- Separate Highlighted Section: Astrologer Login ID -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 12px;background-color:${BRAND.bgSoft};border:1px solid ${BRAND.borderAccent};border-radius:10px;">
          <tr>
            <td style="padding:15px 18px;">
              <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:${BRAND.accentText};">Unique Astrologer Login ID</p>
              <p style="margin:0;font-size:20px;font-weight:800;color:${BRAND.heading};font-family:'Courier New',Courier,monospace;letter-spacing:0.6px;">${escapeHtml(d.loginId)}</p>
            </td>
          </tr>
        </table>

        <!-- Separate Highlighted Section: Temporary Password -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px;background-color:#FFF9EB;border:2px solid ${BRAND.primary};border-radius:10px;">
          <tr>
            <td style="padding:15px 18px;">
              <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:${BRAND.accentText};">Temporary Password (First Login Only)</p>
              <p style="margin:0;font-size:19px;font-weight:800;color:${BRAND.primaryText};font-family:'Courier New',Courier,monospace;letter-spacing:0.8px;word-break:break-all;">${escapeHtml(d.temporaryPassword)}</p>
            </td>
          </tr>
        </table>

        ${renderButton('Login to Astrologer Portal', loginUrl)}

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px;background-color:${BRAND.bgDanger};border:1px solid ${BRAND.borderDanger};border-radius:10px;">
          <tr>
            <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:${BRAND.dangerText};">
              <strong>Mandatory First-Login Password Change:</strong> For your account security, you must replace this temporary password with your own strong password immediately upon your first sign-in.
            </td>
          </tr>
        </table>

        ${renderSecurityNote('Do not share your Login ID or temporary password with anyone. AstroMilaan staff will never ask you for your password. Store your new password securely and delete this email after changing it.')}

        <p style="margin:20px 0 0;font-size:14px;line-height:1.6;">Warm regards,<br /><strong style="color:${BRAND.heading};">AstroMilaan Onboarding Team</strong></p>
      `;

      const text = [
        `Namaste ${name},`,
        '',
        'Congratulations! Your AstroMilaan astrologer application has been verified and approved.',
        '',
        `Astrologer Login ID: ${d.loginId}`,
        `Temporary Password: ${d.temporaryPassword}`,
        `Login Portal: ${loginUrl}`,
        '',
        'MANDATORY FIRST-LOGIN ACTION:',
        '- You must change this temporary password immediately when you sign in for the first time.',
        '',
        'SECURITY INSTRUCTIONS:',
        '- Never share your Login ID or password with anyone.',
        '- Delete this email after setting your permanent password.',
        '',
        'Warm regards,',
        'AstroMilaan Onboarding Team',
        '',
        `Need help? Contact us at ${supportEmail}`,
      ].join('\n');

      return {
        templateId,
        subject,
        html: wrapBrandedLayout({
          preheader: 'Congratulations! Your AstroMilaan Astrologer account is approved.',
          eyebrow: 'Account Approved',
          title: 'Your Astrologer Account Is Approved',
          bodyHtml,
          supportEmail,
          logoUrl,
        }),
        text,
      };
    }

    case 'astrologer_rejection': {
      const d = data as AstrologerRejectionTemplateData;
      const name = (d.astrologerName || 'Applicant').trim();
      const reapplyUrl = sanitizeHttpUrl(d.reapplyUrl || `${getCanonicalEmailBaseUrl()}/astrologer/apply`);
      const subject = 'Update Regarding Your AstroMilaan Astrologer Application';

      const bodyHtml = `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Namaste <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.65;">Thank you for applying to join AstroMilaan (Application Reference: <strong>${escapeHtml(d.applicationReference)}</strong>).</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;">After carefully reviewing your submission and verification documents, our team is unable to approve your application at this time. <strong>Current Status: Not Approved.</strong></p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0 20px;background-color:${BRAND.bgDanger};border:1px solid ${BRAND.borderDanger};border-radius:10px;">
          <tr>
            <td style="padding:16px 18px;font-size:13px;line-height:1.6;color:${BRAND.dangerText};">
              <strong style="display:block;margin-bottom:6px;text-transform:uppercase;font-size:11px;letter-spacing:1px;">Reason Provided by Admin</strong>
              ${escapeHtml(d.rejectionReason)}
            </td>
          </tr>
        </table>
        <p style="margin:0 0 10px;font-size:14px;font-weight:700;color:${BRAND.heading};">Next Steps:</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;">Please address the remarks above and ensure all documents are clear, valid, and up to date. You are welcome to submit a fresh application when ready.</p>
        ${renderButton('Submit a Fresh Application', reapplyUrl)}
        <p style="margin:0;font-size:14px;line-height:1.6;">Warm regards,<br /><strong style="color:${BRAND.heading};">AstroMilaan Onboarding Team</strong></p>
      `;

      const text = [
        `Namaste ${name},`,
        '',
        `Thank you for applying to join AstroMilaan (Application Reference: ${d.applicationReference}).`,
        'Status: Not Approved',
        '',
        `Reason Provided by Admin: ${d.rejectionReason}`,
        '',
        'Next Steps:',
        'Please address the remarks above and submit a fresh application with updated documentation when ready.',
        `Re-apply here: ${reapplyUrl}`,
        '',
        'Warm regards,',
        'AstroMilaan Onboarding Team',
        '',
        `Need help? Contact us at ${supportEmail}`,
      ].join('\n');

      return {
        templateId,
        subject,
        html: wrapBrandedLayout({
          preheader: `Update on AstroMilaan application ${d.applicationReference}.`,
          eyebrow: 'Application Status Update',
          title: 'Astrologer Application Update',
          bodyHtml,
          supportEmail,
          logoUrl,
        }),
        text,
      };
    }

    case 'password_reset_link': {
      const d = data as PasswordResetLinkTemplateData;
      const name = (d.recipientName || 'Valued Member').trim();
      const expiry = Math.max(5, Math.round(Number(d.expiryMinutes) || 30));
      const resetLink = sanitizeHttpUrl(d.resetLink);
      const subject = 'Reset Your AstroMilaan Account Password';

      const accountNote = d.loginId
        ? ` for your Astrologer Portal account (<strong>${escapeHtml(d.loginId)}</strong>)`
        : '';

      const bodyHtml = `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hello <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;">We received a request to reset the password${accountNote}. Click the button below to choose a new password. For your security, we never send existing passwords by email.</p>
        ${renderButton('Reset Password', resetLink)}
        <p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:${BRAND.muted};">This secure link is valid for <strong>${expiry} minutes</strong> and can only be used once.</p>
        <p style="margin:0 0 16px;font-size:12px;line-height:1.6;color:${BRAND.subtle};word-break:break-all;">If the button does not work, copy and paste this link into your browser:<br /><a href="${escapeHtml(resetLink)}" style="color:${BRAND.accentText};">${escapeHtml(resetLink)}</a></p>
        ${renderSecurityNote('If you did not request a password reset, please ignore this email. Your existing password remains unchanged.')}
        <p style="margin:20px 0 0;font-size:14px;line-height:1.6;">Warm regards,<br /><strong style="color:${BRAND.heading};">AstroMilaan Security Team</strong></p>
      `;

      const text = [
        `Hello ${name},`,
        '',
        `We received a request to reset the password${d.loginId ? ` for your Astrologer Portal account (${d.loginId})` : ''}.`,
        `Use the secure link below within ${expiry} minutes to create a new password:`,
        resetLink,
        '',
        'This link can only be used once. For your security, your existing password is never sent.',
        'If you did not request this reset, you can safely ignore this email.',
        '',
        'Warm regards,',
        'AstroMilaan Security Team',
        '',
        `Need help? Contact us at ${supportEmail}`,
      ].join('\n');

      return {
        templateId,
        subject,
        html: wrapBrandedLayout({
          preheader: `Reset your AstroMilaan password. Link expires in ${expiry} minutes.`,
          eyebrow: 'Account Security',
          title: 'Reset Your Password',
          bodyHtml,
          supportEmail,
          logoUrl,
        }),
        text,
      };
    }

    case 'password_changed': {
      const d = data as PasswordChangedTemplateData;
      const name = (d.recipientName || 'Valued Member').trim();
      const accountLabel = (d.accountTypeLabel || 'AstroMilaan').trim();
      const changedAt = (d.changedAtLabel || new Date().toUTCString()).trim();
      const loginUrl = sanitizeHttpUrl(d.loginUrl || getCanonicalEmailBaseUrl());
      const subject = 'Your AstroMilaan Password Was Updated';

      const bodyHtml = `
        <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hello <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.65;">This is a confirmation that the password for your <strong>${escapeHtml(accountLabel)}</strong> account was successfully updated.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0;background-color:${BRAND.successBg};border:1px solid ${BRAND.successBorder};border-radius:10px;">
          <tr>
            <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:${BRAND.successText};">
              <strong>Updated On:</strong> ${escapeHtml(changedAt)}<br />
              Previous active sessions have been signed out for your protection.
            </td>
          </tr>
        </table>
        ${renderButton('Sign In to Your Account', loginUrl)}
        ${renderSecurityNote(`If you did NOT make this change, please reset your password immediately and contact AstroMilaan Support at ${supportEmail}.`)}
        <p style="margin:20px 0 0;font-size:14px;line-height:1.6;">Warm regards,<br /><strong style="color:${BRAND.heading};">AstroMilaan Security Team</strong></p>
      `;

      const text = [
        `Hello ${name},`,
        '',
        `The password for your ${accountLabel} account was successfully updated.`,
        `Updated On: ${changedAt}`,
        '',
        'Previous active sessions have been signed out for your protection.',
        '',
        `Sign in to your account: ${loginUrl}`,
        '',
        `If you did NOT make this change, please reset your password immediately and contact ${supportEmail}.`,
        '',
        'Warm regards,',
        'AstroMilaan Security Team',
      ].join('\n');

      return {
        templateId,
        subject,
        html: wrapBrandedLayout({
          preheader: 'Your AstroMilaan account password was successfully updated.',
          eyebrow: 'Security Confirmation',
          title: 'Your Password Was Updated',
          bodyHtml,
          supportEmail,
          logoUrl,
        }),
        text,
      };
    }
  }
}

/**
 * Strictly static sample data for development/testing previews.
 * Never pulls real OTPs, passwords, tokens, or customer records from the database.
 */
export function getSampleTemplateData<T extends EmailTemplateId>(templateId: T): EmailTemplateDataMap[T] {
  const sampleBase = {
    supportEmail: 'astromilaan@gmail.com',
  };
  switch (templateId) {
    case 'verification_otp':
      return {
        ...sampleBase,
        customerName: 'Ananya Sharma',
        otp: '482916',
        expiryMinutes: 10,
        purpose: 'email_verification',
      } as EmailTemplateDataMap[T];
    case 'customer_welcome':
      return {
        ...sampleBase,
        customerName: 'Ananya Sharma',
        loginUrl: 'https://astromilaan.com/astrology',
      } as EmailTemplateDataMap[T];
    case 'astrologer_application_received':
      return {
        ...sampleBase,
        astrologerName: 'Acharya Vikram Joshi',
        applicationReference: 'AM-ASTRO-000104',
      } as EmailTemplateDataMap[T];
    case 'astrologer_approval':
      return {
        ...sampleBase,
        astrologerName: 'Acharya Vikram Joshi',
        loginId: 'ASTRO-000104',
        temporaryPassword: 'SAMPLE-TEMP-PASS-NOT-REAL',
        loginUrl: 'https://astromilaan.com/astrologer/login',
      } as EmailTemplateDataMap[T];
    case 'astrologer_rejection':
      return {
        ...sampleBase,
        astrologerName: 'Acharya Vikram Joshi',
        applicationReference: 'AM-ASTRO-000104',
        rejectionReason: 'The uploaded qualification certificate scan is blurred. Please upload a clearer PDF or JPG copy.',
        reapplyUrl: 'https://astromilaan.com/astrologer/apply',
      } as EmailTemplateDataMap[T];
    case 'password_reset_link':
      return {
        ...sampleBase,
        recipientName: 'Acharya Vikram Joshi',
        loginId: 'ASTRO-000104',
        resetLink: 'https://astromilaan.com/astrologer/login?resetToken=SAMPLE_PREVIEW_TOKEN_DO_NOT_USE',
        expiryMinutes: 30,
      } as EmailTemplateDataMap[T];
    case 'password_changed':
      return {
        ...sampleBase,
        recipientName: 'Ananya Sharma',
        accountTypeLabel: 'AstroMilaan Customer',
        changedAtLabel: '25 Dec 2026, 09:00 AM UTC',
        loginUrl: 'https://astromilaan.com/astrology',
      } as EmailTemplateDataMap[T];
  }
}

export function isValidTemplateId(value: string): value is EmailTemplateId {
  return EMAIL_TEMPLATE_CATALOG.some((t) => t.id === value);
}

/**
 * Interactive standalone preview gallery HTML (desktop/mobile toggle, subject, HTML & text tabs).
 * Strictly uses static sample data and validates `selectedId` against `EMAIL_TEMPLATE_CATALOG`.
 */
export function renderEmailPreviewGalleryHtml(selectedId?: string): string {
  const activeMeta =
    EMAIL_TEMPLATE_CATALOG.find((t) => t.id === selectedId) || EMAIL_TEMPLATE_CATALOG[0];
  const sampleData = getSampleTemplateData(activeMeta.id);
  const resolvedLogo = resolveEmailLogoUrl();
  const rendered = renderEmailTemplate(activeMeta.id, sampleData);

  const navItems = EMAIL_TEMPLATE_CATALOG.map((item) => {
    const isActive = item.id === activeMeta.id;
    return `<a href="/api/email/preview?template=${encodeURIComponent(item.id)}" style="display:block;padding:10px 12px;margin-bottom:6px;border-radius:8px;text-decoration:none;border:1px solid ${isActive ? '#D9A441' : '#EFE1C6'};background:${isActive ? '#FFF6DF' : '#FFFDF9'};color:${isActive ? '#5C3008' : '#3B2F2A'};">
      <div style="font-size:13px;font-weight:700;">${escapeHtml(item.label)}</div>
      <div style="font-size:11px;color:#7A5B47;margin-top:2px;">${escapeHtml(item.audience)}</div>
    </a>`;
  }).join('');

  const iframeSrcDoc = escapeHtml(rendered.html);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AstroMilaan Email Template Preview — ${escapeHtml(activeMeta.label)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background: #F6EFE2; color: #29252A; }
    .topbar { background: #FFFDF9; border-bottom: 1px solid #E8D0A3; padding: 14px 20px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
    .layout { display: grid; grid-template-columns: 280px 1fr; min-height: calc(100vh - 65px); }
    .sidebar { padding: 16px; border-right: 1px solid #E8D0A3; background: #FCF7ED; overflow-y: auto; }
    .main { padding: 20px; display: flex; flex-direction: column; gap: 14px; min-width: 0; }
    .meta { background: #FFFDF9; border: 1px solid #E8D0A3; border-radius: 10px; padding: 14px 16px; font-size: 13px; }
    .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .btn { padding: 7px 14px; border-radius: 8px; border: 1px solid #DFC48F; background: #FFFDF9; color: #5C3008; font-weight: 600; font-size: 12px; cursor: pointer; }
    .btn.active { background: #FFC43D; border-color: #E0A419; color: #29252A; }
    .stage { background: #E9DEC9; border: 1px solid #DFC48F; border-radius: 12px; padding: 18px; display: flex; justify-content: center; overflow: auto; }
    iframe { border: 1px solid #DFC48F; border-radius: 10px; background: #FAF3E3; width: 680px; max-width: 100%; height: 760px; transition: width 0.2s ease; }
    pre { display: none; margin: 0; width: 100%; max-width: 720px; background: #FFFDF9; border: 1px solid #DFC48F; border-radius: 10px; padding: 18px; white-space: pre-wrap; font-family: 'Courier New', Courier, monospace; font-size: 13px; line-height: 1.6; color: #29252A; }
    .badge { display: inline-block; padding: 3px 8px; border-radius: 999px; background: #FEF3C7; color: #92400E; font-size: 11px; font-weight: 700; border: 1px solid #FDE68A; }
    @media (max-width: 860px) { .layout { grid-template-columns: 1fr; } .sidebar { border-right: none; border-bottom: 1px solid #E8D0A3; } }
  </style>
</head>
<body>
  <div class="topbar">
    <div style="display:flex;align-items:center;gap:10px;">
      <img src="${escapeHtml(resolvedLogo)}" alt="AstroMilaan" width="80" height="36" border="0" style="display:block;width:80px;height:36px;border-radius:6px;border:1px solid #E8D0A3;background:#FFF6DF;" />
      <div>
        <div style="font-weight:800;font-size:15px;color:#5C3008;">AstroMilaan Email Template Preview</div>
        <div style="font-size:11px;color:#7A5B47;">Static sample data only · No real emails sent · No live OTPs or credentials</div>
      </div>
    </div>
    <span class="badge">PREVIEW MODE (SAMPLE DATA)</span>
  </div>
  <div class="layout">
    <aside class="sidebar">
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#85420E;margin-bottom:10px;">Templates (${EMAIL_TEMPLATE_CATALOG.length})</div>
      ${navItems}
    </aside>
    <main class="main">
      <div class="meta">
        <div><strong>Template:</strong> ${escapeHtml(activeMeta.label)} <span style="color:#8A6F5A;">(${escapeHtml(activeMeta.id)})</span></div>
        <div style="margin-top:4px;"><strong>Subject:</strong> ${escapeHtml(rendered.subject)}</div>
        <div style="margin-top:4px;"><strong>Outbound Logo URL:</strong> <code style="font-size:12px;color:#5C3008;word-break:break-all;">${escapeHtml(resolvedLogo)}</code></div>
        <div style="margin-top:4px;color:#6B4A35;font-size:12px;">${escapeHtml(activeMeta.description)}</div>
      </div>
      <div class="controls">
        <button class="btn active" id="btn-desktop" type="button">Desktop (680px)</button>
        <button class="btn" id="btn-mobile" type="button">Mobile (375px)</button>
        <button class="btn" id="btn-text" type="button">Plain-Text Fallback</button>
      </div>
      <div class="stage">
        <iframe id="preview-frame" title="Email HTML Preview" sandbox="allow-same-origin" srcdoc="${iframeSrcDoc}"></iframe>
        <pre id="preview-text">${escapeHtml(rendered.text)}</pre>
      </div>
    </main>
  </div>
  <script>
    (function() {
      var frame = document.getElementById('preview-frame');
      var text = document.getElementById('preview-text');
      var bDesk = document.getElementById('btn-desktop');
      var bMob = document.getElementById('btn-mobile');
      var bTxt = document.getElementById('btn-text');
      function setActive(btn) {
        [bDesk, bMob, bTxt].forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
      }
      bDesk.onclick = function() { setActive(bDesk); frame.style.display = 'block'; frame.style.width = '680px'; text.style.display = 'none'; };
      bMob.onclick = function() { setActive(bMob); frame.style.display = 'block'; frame.style.width = '375px'; text.style.display = 'none'; };
      bTxt.onclick = function() { setActive(bTxt); frame.style.display = 'none'; text.style.display = 'block'; };
    })();
  </script>
</body>
</html>`;
}
