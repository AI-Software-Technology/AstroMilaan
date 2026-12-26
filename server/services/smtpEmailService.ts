/**
 * ASTRO MILAAN — Centralized Gmail SMTP Email Delivery Service (Nodemailer)
 *
 * SINGLE SOURCE OF TRUTH for ALL outbound email delivery across AstroMilaan.
 * - Uses Nodemailer with Gmail SMTP exclusively.
 * - ZERO Resend imports, ZERO Resend API calls, ZERO secondary email fallbacks.
 * - Reads credentials strictly from server-side environment variables (`process.env`):
 *     * SMTP_HOST   (e.g. smtp.gmail.com)
 *     * SMTP_PORT   (e.g. 587)
 *     * SMTP_SECURE (true / false)
 *     * SMTP_USER   (Gmail account address)
 *     * SMTP_PASS   (Gmail App Password — stored ONLY in AI Studio Server Secrets)
 *     * SMTP_FROM   (e.g. "AstroMilaan <astromilaan@gmail.com>")
 * - Never hardcodes credentials, never logs OTPs, passwords, reset tokens, reset links,
 *   or SMTP passwords.
 * - Never claims an email was sent when SMTP is unconfigured or fails.
 */
import crypto from 'node:crypto';
import nodemailer, { type SendMailOptions, type Transporter } from 'nodemailer';
import {
  getDefaultSupportEmail,
  renderEmailTemplate,
  type EmailTemplateDataMap,
  type EmailTemplateId,
  type RenderOptions,
} from './emailTemplates';

export type SmtpErrorCategory =
  | 'PROVIDER_NOT_CONFIGURED'
  | 'INVALID_RECIPIENT'
  | 'AUTH_FAILED'
  | 'CONNECTION_REFUSED'
  | 'TIMEOUT'
  | 'PROVIDER_REJECTED'
  | 'NETWORK_ERROR';

export interface SmtpConfigStatus {
  configured: boolean;
  provider: 'gmail_smtp' | 'none';
  host: string | null;
  port: number | null;
  secure: boolean;
  fromConfigured: boolean;
  userConfigured: boolean;
  missingEnvVars: string[];
}

export interface SmtpResolvedConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  fingerprint: string;
}

export interface SmtpEmailResult {
  sent: boolean;
  status: 'SENT' | 'FAILED';
  provider: 'gmail_smtp' | 'none';
  templateId?: EmailTemplateId;
  messageId?: string | null;
  errorCategory?: SmtpErrorCategory | null;
  errorMessage?: string | null;
  missingEnvVars?: string[];
  deduplicated?: boolean;
}

export interface SmtpVerifyResult {
  ok: boolean;
  provider: 'gmail_smtp' | 'none';
  host: string | null;
  port: number | null;
  secure: boolean;
  errorCategory?: SmtpErrorCategory | null;
  missingEnvVars?: string[];
  message: string;
}

export interface SmtpTransportLike {
  sendMail(mailOptions: SendMailOptions): Promise<{
    messageId?: string;
    accepted?: unknown[];
    rejected?: unknown[];
  }>;
  verify(): Promise<boolean | void>;
  close?(): void;
}

export interface SmtpEmailServiceDeps {
  env?: NodeJS.ProcessEnv;
  transporterFactory?: (cfg: SmtpResolvedConfig) => SmtpTransportLike;
  logger?: (entry: Record<string, unknown>) => void;
  dedupeWindowMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_DEDUPE_WINDOW_MS = 60_000;
const REQUIRED_SMTP_VARS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'] as const;

function isNonPlaceholderEnv(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/^(YOUR_|MY_|CHANGE_ME|PLACEHOLDER|REPLACE_WITH|EXAMPLE_)/i.test(trimmed)) return '';
  return trimmed;
}

function parseBooleanEnv(value: string | undefined, fallback: boolean): boolean {
  const norm = (value || '').trim().toLowerCase();
  if (norm === 'true' || norm === '1' || norm === 'yes') return true;
  if (norm === 'false' || norm === '0' || norm === 'no') return false;
  return fallback;
}

function parsePortEnv(value: string | undefined): number | null {
  const trimmed = (value || '').trim();
  if (!trimmed) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 65535) return null;
  return parsed;
}

function isValidEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && !/[\r\n]/.test(trimmed);
}

/**
 * Masks recipient email for safe logging without exposing full personal addresses.
 * Example: `ananya.sharma@gmail.com` -> `a***@gmail.com`
 */
export function maskEmailForLog(email: string): string {
  const trimmed = (email || '').trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  return `${local[0]}***@${domain}`;
}

export function resolveSmtpConfig(env: NodeJS.ProcessEnv = process.env): {
  config: SmtpResolvedConfig | null;
  status: SmtpConfigStatus;
} {
  const host = isNonPlaceholderEnv(env.SMTP_HOST);
  const port = parsePortEnv(env.SMTP_PORT);
  const user = isNonPlaceholderEnv(env.SMTP_USER);
  const pass = isNonPlaceholderEnv(env.SMTP_PASS);
  const from = isNonPlaceholderEnv(env.SMTP_FROM);
  const secure = parseBooleanEnv(env.SMTP_SECURE, port === 465);

  const missing: string[] = [];
  if (!host) missing.push('SMTP_HOST');
  if (port === null) missing.push('SMTP_PORT');
  if (!user) missing.push('SMTP_USER');
  if (!pass) missing.push('SMTP_PASS');
  if (!from) missing.push('SMTP_FROM');

  if (missing.length > 0 || port === null) {
    return {
      config: null,
      status: {
        configured: false,
        provider: 'none',
        host: host || null,
        port,
        secure,
        fromConfigured: Boolean(from),
        userConfigured: Boolean(user),
        missingEnvVars: missing,
      },
    };
  }

  // Compute non-reversible fingerprint strictly to detect runtime config changes for pool reuse
  const fingerprint = crypto
    .createHash('sha256')
    .update(`${host}:${port}:${secure}:${user}:${pass}:${from}`)
    .digest('hex');

  return {
    config: { host, port, secure, user, pass, from, fingerprint },
    status: {
      configured: true,
      provider: 'gmail_smtp',
      host,
      port,
      secure,
      fromConfigured: true,
      userConfigured: true,
      missingEnvVars: [],
    },
  };
}

export function classifySmtpError(err: unknown): {
  category: SmtpErrorCategory;
  safeMessage: string;
} {
  const e = err as { code?: string; responseCode?: number; message?: string } | null;
  const code = String(e?.code || '').toUpperCase();
  const responseCode = Number(e?.responseCode || 0);
  const rawMsg = String(e?.message || '');

  if (code === 'EAUTH' || responseCode === 535 || responseCode === 534 || /invalid login|username and password not accepted|badcredentials/i.test(rawMsg)) {
    return {
      category: 'AUTH_FAILED',
      safeMessage: 'Gmail SMTP authentication failed. Verify SMTP_USER and regenerate a valid Gmail App Password in Server Secrets.',
    };
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET' || /timed out|timeout/i.test(rawMsg)) {
    return {
      category: 'TIMEOUT',
      safeMessage: 'Connection to Gmail SMTP server timed out.',
    };
  }
  if (code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === 'EAI_AGAIN' || code === 'EHOSTUNREACH') {
    return {
      category: 'CONNECTION_REFUSED',
      safeMessage: 'Unable to connect to the configured SMTP server host/port.',
    };
  }
  if (responseCode >= 400 && responseCode < 600) {
    return {
      category: 'PROVIDER_REJECTED',
      safeMessage: `SMTP server rejected the email (code ${responseCode}).`,
    };
  }
  if (/recipient|envelope|invalid address/i.test(rawMsg)) {
    return {
      category: 'INVALID_RECIPIENT',
      safeMessage: 'Recipient email address was rejected by the SMTP server.',
    };
  }
  return {
    category: 'NETWORK_ERROR',
    safeMessage: 'SMTP email delivery failed due to a network or transport error.',
  };
}

function defaultTransporterFactory(cfg: SmtpResolvedConfig): Transporter {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    requireTLS: !cfg.secure && cfg.port === 587,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    pool: true,
    maxConnections: 3,
    maxMessages: 50,
    connectionTimeout: DEFAULT_TIMEOUT_MS,
    greetingTimeout: DEFAULT_TIMEOUT_MS,
    socketTimeout: DEFAULT_TIMEOUT_MS + 2_000,
    tls: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    },
  });
}

function defaultSafeLogger(entry: Record<string, unknown>): void {
  console.info('[EmailSMTP]', JSON.stringify(entry));
}

export function createSmtpEmailService(deps: SmtpEmailServiceDeps = {}) {
  const getEnv = () => deps.env || process.env;
  const factory = deps.transporterFactory || defaultTransporterFactory;
  const log = deps.logger || defaultSafeLogger;
  const dedupeWindowMs = deps.dedupeWindowMs ?? DEFAULT_DEDUPE_WINDOW_MS;

  let cachedFingerprint: string | null = null;
  let cachedTransport: SmtpTransportLike | null = null;
  const recentDedupeKeys = new Map<string, number>();

  function getTransport(cfg: SmtpResolvedConfig): SmtpTransportLike {
    if (cachedTransport && cachedFingerprint === cfg.fingerprint) {
      return cachedTransport;
    }
    if (cachedTransport && typeof cachedTransport.close === 'function') {
      try {
        cachedTransport.close();
      } catch {
        // Ignore close errors during config rotation
      }
    }
    cachedTransport = factory(cfg);
    cachedFingerprint = cfg.fingerprint;
    return cachedTransport;
  }

  function pruneDedupeKeys(now: number): void {
    for (const [key, expiresAt] of recentDedupeKeys) {
      if (expiresAt <= now) {
        recentDedupeKeys.delete(key);
      }
    }
  }

  function getConfigStatus(): SmtpConfigStatus {
    return resolveSmtpConfig(getEnv()).status;
  }

  function isConfigured(): boolean {
    return resolveSmtpConfig(getEnv()).status.configured;
  }

  async function verifyConnection(): Promise<SmtpVerifyResult> {
    const { config, status } = resolveSmtpConfig(getEnv());
    if (!config) {
      log({
        event: 'smtp_verify',
        status: 'NOT_CONFIGURED',
        provider: 'none',
        missingEnvVars: status.missingEnvVars,
      });
      return {
        ok: false,
        provider: 'none',
        host: status.host,
        port: status.port,
        secure: status.secure,
        errorCategory: 'PROVIDER_NOT_CONFIGURED',
        missingEnvVars: status.missingEnvVars,
        message: `Gmail SMTP is not configured. Missing server secret(s): ${status.missingEnvVars.join(', ')}.`,
      };
    }

    try {
      const transport = getTransport(config);
      await transport.verify();
      log({
        event: 'smtp_verify',
        status: 'OK',
        provider: 'gmail_smtp',
        host: config.host,
        port: config.port,
        secure: config.secure,
      });
      return {
        ok: true,
        provider: 'gmail_smtp',
        host: config.host,
        port: config.port,
        secure: config.secure,
        message: 'Gmail SMTP connection and authentication verified successfully.',
      };
    } catch (err) {
      const classified = classifySmtpError(err);
      log({
        event: 'smtp_verify',
        status: 'FAILED',
        provider: 'gmail_smtp',
        host: config.host,
        port: config.port,
        secure: config.secure,
        errorCategory: classified.category,
      });
      return {
        ok: false,
        provider: 'gmail_smtp',
        host: config.host,
        port: config.port,
        secure: config.secure,
        errorCategory: classified.category,
        message: classified.safeMessage,
      };
    }
  }

  async function sendEmail(params: {
    to: string;
    subject: string;
    html: string;
    text: string;
    templateId?: EmailTemplateId;
    idempotencyKey?: string;
    replyTo?: string;
  }): Promise<SmtpEmailResult> {
    const to = (params.to || '').trim();
    const toMasked = maskEmailForLog(to);
    const { config, status } = resolveSmtpConfig(getEnv());

    if (!isValidEmailAddress(to)) {
      log({
        event: 'email_send',
        templateType: params.templateId || 'custom',
        status: 'FAILED',
        provider: status.provider,
        to: toMasked,
        errorCategory: 'INVALID_RECIPIENT',
      });
      return {
        sent: false,
        status: 'FAILED',
        provider: status.provider,
        templateId: params.templateId,
        errorCategory: 'INVALID_RECIPIENT',
        errorMessage: 'Recipient email address is invalid.',
      };
    }

    if (!config) {
      log({
        event: 'email_send',
        templateType: params.templateId || 'custom',
        status: 'FAILED',
        provider: 'none',
        to: toMasked,
        errorCategory: 'PROVIDER_NOT_CONFIGURED',
        missingEnvVars: status.missingEnvVars,
      });
      return {
        sent: false,
        status: 'FAILED',
        provider: 'none',
        templateId: params.templateId,
        errorCategory: 'PROVIDER_NOT_CONFIGURED',
        errorMessage: `Gmail SMTP is not configured. Missing server secret(s): ${status.missingEnvVars.join(', ')}.`,
        missingEnvVars: status.missingEnvVars,
      };
    }

    // Prevent accidental duplicate delivery during short retries when an idempotency key is provided
    const now = Date.now();
    pruneDedupeKeys(now);
    const dedupeKey = params.idempotencyKey ? `${params.templateId || 'custom'}:${params.idempotencyKey}` : null;
    if (dedupeKey && recentDedupeKeys.has(dedupeKey)) {
      log({
        event: 'email_send',
        templateType: params.templateId || 'custom',
        status: 'DEDUPLICATED',
        provider: 'gmail_smtp',
        to: toMasked,
      });
      return {
        sent: true,
        status: 'SENT',
        provider: 'gmail_smtp',
        templateId: params.templateId,
        deduplicated: true,
        errorCategory: null,
        errorMessage: null,
      };
    }

    try {
      const transport = getTransport(config);
      // Strip CRLF from subject to block email header injection
      const safeSubject = String(params.subject || '').replace(/[\r\n]+/g, ' ').trim();
      const info = await transport.sendMail({
        from: config.from,
        to,
        subject: safeSubject,
        html: params.html,
        text: params.text,
        ...(params.replyTo && isValidEmailAddress(params.replyTo) ? { replyTo: params.replyTo.trim() } : {}),
      });

      const rejectedList = Array.isArray(info?.rejected) ? info.rejected : [];
      if (rejectedList.length > 0 && (!Array.isArray(info?.accepted) || info.accepted.length === 0)) {
        log({
          event: 'email_send',
          templateType: params.templateId || 'custom',
          status: 'FAILED',
          provider: 'gmail_smtp',
          to: toMasked,
          errorCategory: 'PROVIDER_REJECTED',
        });
        return {
          sent: false,
          status: 'FAILED',
          provider: 'gmail_smtp',
          templateId: params.templateId,
          errorCategory: 'PROVIDER_REJECTED',
          errorMessage: 'SMTP server rejected the recipient address.',
        };
      }

      if (dedupeKey) {
        recentDedupeKeys.set(dedupeKey, now + dedupeWindowMs);
      }

      const messageId = typeof info?.messageId === 'string' ? info.messageId : null;
      log({
        event: 'email_send',
        templateType: params.templateId || 'custom',
        status: 'SENT',
        provider: 'gmail_smtp',
        to: toMasked,
        messageId,
      });

      return {
        sent: true,
        status: 'SENT',
        provider: 'gmail_smtp',
        templateId: params.templateId,
        messageId,
        errorCategory: null,
        errorMessage: null,
      };
    } catch (err) {
      const classified = classifySmtpError(err);
      log({
        event: 'email_send',
        templateType: params.templateId || 'custom',
        status: 'FAILED',
        provider: 'gmail_smtp',
        to: toMasked,
        errorCategory: classified.category,
      });
      return {
        sent: false,
        status: 'FAILED',
        provider: 'gmail_smtp',
        templateId: params.templateId,
        errorCategory: classified.category,
        errorMessage: classified.safeMessage,
      };
    }
  }

  async function sendTemplatedEmail<T extends EmailTemplateId>(params: {
    to: string;
    templateId: T;
    data: EmailTemplateDataMap[T];
    renderOptions?: RenderOptions;
    idempotencyKey?: string;
    replyTo?: string;
  }): Promise<SmtpEmailResult> {
    const rendered = renderEmailTemplate(params.templateId, params.data, {
      supportEmail: getDefaultSupportEmail(getEnv()),
      ...params.renderOptions,
    });
    return sendEmail({
      to: params.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      templateId: params.templateId,
      idempotencyKey: params.idempotencyKey,
      replyTo: params.replyTo,
    });
  }

  return {
    getConfigStatus,
    isConfigured,
    verifyConnection,
    sendEmail,
    sendTemplatedEmail,
    requiredEnvVars: REQUIRED_SMTP_VARS,
  };
}

export const smtpEmailService = createSmtpEmailService();
