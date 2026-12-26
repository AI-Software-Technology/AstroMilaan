/**
 * ASTRO MILAAN — Application Email Facade (Delegates Strictly to Centralized Gmail SMTP Service)
 *
 * ZERO Resend API calls. ZERO secondary providers.
 * All outbound emails across Astrologer Onboarding, Customer Welcome, Password Reset,
 * and Password Changed notifications route through `smtpEmailService.ts` and
 * `emailTemplates.ts`.
 */
import {
  getCanonicalEmailBaseUrl,
  type EmailTemplateId,
} from './emailTemplates';
import {
  smtpEmailService,
  type SmtpEmailResult,
  type SmtpErrorCategory,
} from './smtpEmailService';

export interface AstrologerEmailResult {
  sent: boolean;
  status: 'SENT' | 'FAILED';
  provider: 'gmail_smtp' | 'none';
  messageRef?: string | null;
  errorCategory?: SmtpErrorCategory | null;
  errorMessage?: string | null;
  missingEnvVars?: string[];
  templateId?: EmailTemplateId;
}

export function getCanonicalBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  return getCanonicalEmailBaseUrl(env);
}

export function getAstrologerEmailProviderStatus(env: NodeJS.ProcessEnv = process.env): {
  configured: boolean;
  provider: 'gmail_smtp' | 'none';
  missingEnvVars: string[];
} {
  if (env === process.env) {
    const status = smtpEmailService.getConfigStatus();
    return {
      configured: status.configured,
      provider: status.provider,
      missingEnvVars: status.missingEnvVars,
    };
  }
  const host = (env.SMTP_HOST || '').trim();
  const port = Number.parseInt((env.SMTP_PORT || '').trim(), 10);
  const user = (env.SMTP_USER || '').trim();
  const pass = (env.SMTP_PASS || '').trim();
  const from = (env.SMTP_FROM || '').trim();
  const missing: string[] = [];
  if (!host || /^(YOUR_|MY_|CHANGE_ME|PLACEHOLDER)/i.test(host)) missing.push('SMTP_HOST');
  if (!Number.isFinite(port) || port < 1 || port > 65535) missing.push('SMTP_PORT');
  if (!user || /^(YOUR_|MY_|CHANGE_ME|PLACEHOLDER)/i.test(user)) missing.push('SMTP_USER');
  if (!pass || /^(YOUR_|MY_|CHANGE_ME|PLACEHOLDER)/i.test(pass)) missing.push('SMTP_PASS');
  if (!from || /^(YOUR_|MY_|CHANGE_ME|PLACEHOLDER)/i.test(from)) missing.push('SMTP_FROM');
  return {
    configured: missing.length === 0,
    provider: missing.length === 0 ? 'gmail_smtp' : 'none',
    missingEnvVars: missing,
  };
}

function mapResult(res: SmtpEmailResult): AstrologerEmailResult {
  return {
    sent: res.sent,
    status: res.status,
    provider: res.provider,
    messageRef: res.messageId ?? null,
    errorCategory: res.errorCategory ?? null,
    errorMessage: res.errorMessage ?? null,
    missingEnvVars: res.missingEnvVars,
    templateId: res.templateId,
  };
}

export async function sendAstrologerApplicationReceivedEmail(params: {
  to: string;
  fullName: string;
  applicationRef: string;
  idempotencyKey?: string;
}): Promise<AstrologerEmailResult> {
  const res = await smtpEmailService.sendTemplatedEmail({
    to: params.to,
    templateId: 'astrologer_application_received',
    data: {
      astrologerName: params.fullName,
      applicationReference: params.applicationRef,
    },
    idempotencyKey: params.idempotencyKey,
  });
  return mapResult(res);
}

export async function sendAstrologerApprovalEmail(params: {
  to: string;
  fullName: string;
  loginId: string;
  temporaryPassword: string;
  loginUrl?: string;
  idempotencyKey?: string;
}): Promise<AstrologerEmailResult> {
  const loginUrl = params.loginUrl || `${getCanonicalBaseUrl()}/astrologer/login`;
  const res = await smtpEmailService.sendTemplatedEmail({
    to: params.to,
    templateId: 'astrologer_approval',
    data: {
      astrologerName: params.fullName,
      loginId: params.loginId,
      temporaryPassword: params.temporaryPassword,
      loginUrl,
    },
    idempotencyKey: params.idempotencyKey,
  });
  return mapResult(res);
}

export async function sendAstrologerRejectionEmail(params: {
  to: string;
  fullName: string;
  applicationRef: string;
  reason: string;
  idempotencyKey?: string;
}): Promise<AstrologerEmailResult> {
  const reapplyUrl = `${getCanonicalBaseUrl()}/astrologer/apply`;
  const res = await smtpEmailService.sendTemplatedEmail({
    to: params.to,
    templateId: 'astrologer_rejection',
    data: {
      astrologerName: params.fullName,
      applicationReference: params.applicationRef,
      rejectionReason: params.reason,
      reapplyUrl,
    },
    idempotencyKey: params.idempotencyKey,
  });
  return mapResult(res);
}

export async function sendAstrologerPasswordResetEmail(params: {
  to: string;
  fullName: string;
  loginId: string;
  resetToken: string;
  expiresInMinutes: number;
}): Promise<AstrologerEmailResult> {
  const resetLink = `${getCanonicalBaseUrl()}/astrologer/login?resetToken=${encodeURIComponent(params.resetToken)}`;
  const res = await smtpEmailService.sendTemplatedEmail({
    to: params.to,
    templateId: 'password_reset_link',
    data: {
      recipientName: params.fullName,
      loginId: params.loginId,
      resetLink,
      expiryMinutes: params.expiresInMinutes,
    },
  });
  return mapResult(res);
}

export async function sendCustomerWelcomeEmail(params: {
  to: string;
  customerName: string;
  loginUrl?: string;
  idempotencyKey?: string;
}): Promise<AstrologerEmailResult> {
  const loginUrl = params.loginUrl || `${getCanonicalBaseUrl()}/astrology`;
  const res = await smtpEmailService.sendTemplatedEmail({
    to: params.to,
    templateId: 'customer_welcome',
    data: {
      customerName: params.customerName,
      loginUrl,
    },
    idempotencyKey: params.idempotencyKey,
  });
  return mapResult(res);
}

export async function sendPasswordChangedEmail(params: {
  to: string;
  recipientName: string;
  accountTypeLabel: string;
  loginUrl?: string;
}): Promise<AstrologerEmailResult> {
  const res = await smtpEmailService.sendTemplatedEmail({
    to: params.to,
    templateId: 'password_changed',
    data: {
      recipientName: params.recipientName,
      accountTypeLabel: params.accountTypeLabel,
      changedAtLabel: new Date().toUTCString(),
      loginUrl: params.loginUrl || getCanonicalBaseUrl(),
    },
  });
  return mapResult(res);
}
