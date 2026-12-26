/**
 * ASTRO MILAAN — Astrology Customer OTP Delivery Provider Interface, Local Dev Mode & Adapters
 *
 * Strict security & honesty rules:
 * - Supports `ASTROLOGY_OTP_MODE=local` strictly in non-production environments (`NODE_ENV !== 'production'`),
 *   providing two separate local channels (`local_email_dev` and `local_sms_dev`).
 * - If `ASTROLOGY_OTP_MODE=local` is detected while `NODE_ENV === 'production'`, local mode is STRICTLY REJECTED
 *   and a real configured provider is required.
 * - Never fakes OTP delivery when neither local dev mode nor real provider credentials are active.
 * - Never exposes OTP codes in production API responses or server logs.
 * - Real server-side delivery providers:
 *     * Email: Centralized Gmail SMTP via Nodemailer (`smtpEmailService.ts` — NO Resend!)
 *     * SMS:   Twilio REST API (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`)
 */
import type { AstrologyOtpChannel, AstrologyOtpPurpose } from '../db/models';
import {
  createSmtpEmailService,
  resolveSmtpConfig,
  type SmtpTransportLike,
  type SmtpResolvedConfig,
} from './smtpEmailService';

export interface OtpDeliveryPayload {
  destination: string;
  channel: AstrologyOtpChannel;
  otpCode: string;
  purpose: AstrologyOtpPurpose;
  expiresInMinutes: number;
  customerName?: string;
}

export type OtpDeliveryStatus =
  | 'DELIVERED'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'DELIVERY_FAILED'
  | 'LOCAL_MODE_REJECTED_IN_PRODUCTION';

export interface OtpDeliveryResult {
  delivered: boolean;
  status: OtpDeliveryStatus;
  provider: string;
  channel: AstrologyOtpChannel;
  messageId?: string;
  error?: string;
  /** Strictly true ONLY in non-production when ASTROLOGY_OTP_MODE=local */
  isLocalDevMode?: boolean;
  /** Strictly populated ONLY in non-production when ASTROLOGY_OTP_MODE=local */
  localDevOtp?: string;
}

export interface OtpProviderConfigStatus {
  otpMode: 'local' | 'provider';
  localModeRejectedInProduction: boolean;
  email: {
    configured: boolean;
    provider: 'gmail_smtp' | 'local_email_dev' | 'none';
    missingEnvVars: string[];
  };
  sms: {
    configured: boolean;
    provider: 'twilio' | 'local_sms_dev' | 'none';
    missingEnvVars: string[];
  };
}

export interface AstrologyOtpDeliveryProvider {
  isChannelConfigured(channel: AstrologyOtpChannel): boolean;
  isLocalModeRejectedInProduction?(): boolean;
  getConfigStatus(): OtpProviderConfigStatus;
  sendOtp(payload: OtpDeliveryPayload): Promise<OtpDeliveryResult>;
}

const DELIVERY_TIMEOUT_MS = 8_000;

export function isProductionEnvironment(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.NODE_ENV || '').trim().toLowerCase() === 'production';
}

export function isLocalOtpModeRequested(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.ASTROLOGY_OTP_MODE || '').trim().toLowerCase() === 'local';
}

/**
 * Strict server-side guard: Local OTP mode is permitted ONLY when
 * ASTROLOGY_OTP_MODE=local AND NODE_ENV !== 'production'.
 */
export function isLocalAstrologyOtpModeActive(env: NodeJS.ProcessEnv = process.env): boolean {
  return isLocalOtpModeRequested(env) && !isProductionEnvironment(env);
}

/**
 * Returns true when ASTROLOGY_OTP_MODE=local is configured in a production environment.
 */
export function isLocalAstrologyOtpModeRejectedInProduction(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return isLocalOtpModeRequested(env) && isProductionEnvironment(env);
}

function getPurposeLabel(purpose: AstrologyOtpPurpose): string {
  switch (purpose) {
    case 'registration':
      return 'Astrology Account Verification';
    case 'email_verification':
      return 'Email Verification';
    case 'mobile_verification':
      return 'Mobile Number Verification';
    case 'password_reset':
      return 'Password Reset';
  }
}

function isNonPlaceholderEnv(val: string | undefined): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  if (/^(YOUR_|MY_|CHANGE_ME|PLACEHOLDER)/i.test(trimmed)) return '';
  return trimmed;
}

function formatIndianE164(mobile10: string): string {
  const digits = mobile10.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`;
  return mobile10.startsWith('+') ? mobile10 : `+${digits}`;
}

export function createEnvAstrologyOtpDeliveryProvider(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
  smtpTransporterFactory?: (cfg: SmtpResolvedConfig) => SmtpTransportLike
): AstrologyOtpDeliveryProvider {
  const emailService = createSmtpEmailService({
    env,
    ...(smtpTransporterFactory ? { transporterFactory: smtpTransporterFactory } : {}),
  });

  function inspectConfig(): {
    localActive: boolean;
    localRejectedInProd: boolean;
    twilioSid: string;
    twilioToken: string;
    twilioFrom: string;
    status: OtpProviderConfigStatus;
  } {
    const localRejectedInProd = isLocalAstrologyOtpModeRejectedInProduction(env);
    const localActive = isLocalAstrologyOtpModeActive(env);

    // Email uses the centralized Gmail SMTP configuration ONLY (zero Resend)
    const smtpStatus = resolveSmtpConfig(env).status;

    const twilioSid =
      isNonPlaceholderEnv(env.TWILIO_ACCOUNT_SID) ||
      isNonPlaceholderEnv(env.ASTRO_OTP_SMS_TWILIO_ACCOUNT_SID);
    const twilioToken =
      isNonPlaceholderEnv(env.TWILIO_AUTH_TOKEN) ||
      isNonPlaceholderEnv(env.ASTRO_OTP_SMS_TWILIO_AUTH_TOKEN);
    const twilioFrom =
      isNonPlaceholderEnv(env.TWILIO_FROM_NUMBER) ||
      isNonPlaceholderEnv(env.ASTRO_OTP_SMS_TWILIO_FROM);
    const smsMissing: string[] = [];
    if (!twilioSid) smsMissing.push('TWILIO_ACCOUNT_SID');
    if (!twilioToken) smsMissing.push('TWILIO_AUTH_TOKEN');
    if (!twilioFrom) smsMissing.push('TWILIO_FROM_NUMBER');

    const smsProviderConfigured = smsMissing.length === 0;

    return {
      localActive,
      localRejectedInProd,
      twilioSid,
      twilioToken,
      twilioFrom,
      status: {
        otpMode: localActive ? 'local' : 'provider',
        localModeRejectedInProduction: localRejectedInProd,
        email: {
          configured: localRejectedInProd ? false : localActive || smtpStatus.configured,
          provider: localRejectedInProd
            ? 'none'
            : localActive
              ? 'local_email_dev'
              : smtpStatus.configured
                ? 'gmail_smtp'
                : 'none',
          missingEnvVars: localActive ? [] : smtpStatus.missingEnvVars,
        },
        sms: {
          configured: localRejectedInProd ? false : localActive || smsProviderConfigured,
          provider: localRejectedInProd
            ? 'none'
            : localActive
              ? 'local_sms_dev'
              : smsProviderConfigured
                ? 'twilio'
                : 'none',
          missingEnvVars: localActive ? [] : smsMissing,
        },
      },
    };
  }

  return {
    isLocalModeRejectedInProduction(): boolean {
      return inspectConfig().localRejectedInProd;
    },

    isChannelConfigured(channel: AstrologyOtpChannel): boolean {
      const cfg = inspectConfig();
      if (cfg.localRejectedInProd) return false;
      return channel === 'email' ? cfg.status.email.configured : cfg.status.sms.configured;
    },

    getConfigStatus(): OtpProviderConfigStatus {
      return inspectConfig().status;
    },

    async sendOtp(payload: OtpDeliveryPayload): Promise<OtpDeliveryResult> {
      const cfg = inspectConfig();
      const purposeLabel = getPurposeLabel(payload.purpose);

      // Strict production guard: reject local OTP mode unconditionally in production
      if (cfg.localRejectedInProd) {
        return {
          delivered: false,
          status: 'LOCAL_MODE_REJECTED_IN_PRODUCTION',
          provider: 'none',
          channel: payload.channel,
          error:
            'Local OTP mode is strictly forbidden in production. Configure Gmail SMTP (for Email) or Twilio (for SMS).',
        };
      }

      // Local Development Mode (separate Email & Mobile channels; never calls external providers)
      if (cfg.localActive) {
        const providerName =
          payload.channel === 'email' ? 'local_email_dev' : 'local_sms_dev';
        return {
          delivered: true,
          status: 'DELIVERED',
          provider: providerName,
          channel: payload.channel,
          messageId: `local_${payload.channel}_${Date.now()}`,
          isLocalDevMode: true,
          localDevOtp: payload.otpCode,
        };
      }

      // Real Email OTP via Centralized Gmail SMTP Service (Nodemailer — NO Resend!)
      if (payload.channel === 'email') {
        if (!cfg.status.email.configured) {
          return {
            delivered: false,
            status: 'PROVIDER_NOT_CONFIGURED',
            provider: 'none',
            channel: 'email',
            error: 'Gmail SMTP email delivery is not configured on the server.',
          };
        }

        const templatePurpose =
          payload.purpose === 'password_reset'
            ? 'password_reset'
            : payload.purpose === 'email_verification'
              ? 'email_verification'
              : 'registration';

        const smtpRes = await emailService.sendTemplatedEmail({
          to: payload.destination,
          templateId: 'verification_otp',
          data: {
            customerName: payload.customerName,
            otp: payload.otpCode,
            expiryMinutes: payload.expiresInMinutes,
            purpose: templatePurpose,
          },
        });

        if (!smtpRes.sent) {
          return {
            delivered: false,
            status:
              smtpRes.errorCategory === 'PROVIDER_NOT_CONFIGURED'
                ? 'PROVIDER_NOT_CONFIGURED'
                : 'DELIVERY_FAILED',
            provider: smtpRes.provider,
            channel: 'email',
            error: smtpRes.errorMessage || 'Gmail SMTP failed to deliver verification code.',
          };
        }

        return {
          delivered: true,
          status: 'DELIVERED',
          provider: 'gmail_smtp',
          channel: 'email',
          messageId: smtpRes.messageId ?? undefined,
        };
      }

      // Real SMS OTP via Twilio REST API (unchanged)
      if (!cfg.status.sms.configured) {
        return {
          delivered: false,
          status: 'PROVIDER_NOT_CONFIGURED',
          provider: 'none',
          channel: 'mobile',
          error: 'SMS OTP delivery provider is not configured on the server.',
        };
      }

      const toE164 = formatIndianE164(payload.destination);
      const authBasic = Buffer.from(`${cfg.twilioSid}:${cfg.twilioToken}`).toString('base64');
      const formBody = new URLSearchParams({
        To: toE164,
        From: cfg.twilioFrom,
        Body: `ASTRO MILAAN: Your ${purposeLabel} OTP is ${payload.otpCode}. Valid for ${payload.expiresInMinutes} minutes. Do not share this code.`,
      });

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), DELIVERY_TIMEOUT_MS);
        try {
          const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(cfg.twilioSid)}/Messages.json`;
          const response = await fetchImpl(url, {
            method: 'POST',
            headers: {
              Authorization: `Basic ${authBasic}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formBody.toString(),
            signal: controller.signal,
          });

          if (!response.ok) {
            return {
              delivered: false,
              status: 'DELIVERY_FAILED',
              provider: 'twilio',
              channel: 'mobile',
              error: `SMS provider rejected delivery (HTTP ${response.status}).`,
            };
          }

          let messageId: string | undefined;
          try {
            const json = (await response.json()) as { sid?: unknown };
            if (typeof json?.sid === 'string') messageId = json.sid;
          } catch {
            // Non-JSON success response is still accepted
          }

          return {
            delivered: true,
            status: 'DELIVERED',
            provider: 'twilio',
            channel: 'mobile',
            messageId,
          };
        } finally {
          clearTimeout(timer);
        }
      } catch {
        return {
          delivered: false,
          status: 'DELIVERY_FAILED',
          provider: 'twilio',
          channel: 'mobile',
          error: 'Unable to reach SMS OTP delivery provider.',
        };
      }
    },
  };
}

export const defaultAstrologyOtpDeliveryProvider = createEnvAstrologyOtpDeliveryProvider();
