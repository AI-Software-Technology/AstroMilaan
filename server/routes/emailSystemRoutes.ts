/**
 * ASTRO MILAAN — Centralized Email Diagnostics & Template Preview Routes (`/api/email`)
 *
 * Security invariants:
 * - `/status` and `/verify` strictly require authenticated Admin (`requireAdminAuth`) and
 *   NEVER return SMTP passwords, credentials, or full account secrets.
 * - `/preview`, `/preview/:templateId`, and `/templates` strictly render static SAMPLE data
 *   (never real customer OTPs, passwords, reset tokens, or personal records).
 * - In production (`NODE_ENV === 'production'`), preview routes require Admin authentication;
 *   in development/testing, previews are directly accessible in the browser for QA.
 */
import { Router, type NextFunction, type Request, type Response } from 'express';
import { requireAdminAuth, type AuthenticatedAdminRequest } from '../auth/adminAuth';
import {
  EMAIL_TEMPLATE_CATALOG,
  getSampleTemplateData,
  isValidTemplateId,
  renderEmailPreviewGalleryHtml,
  renderEmailTemplate,
  resolveEmailLogoUrl,
} from '../services/emailTemplates';
import { maskEmailForLog, smtpEmailService } from '../services/smtpEmailService';
import { authRateLimiter } from '../services/rateLimitService';

export const emailSystemRouter = Router();

function requireAdminInProduction(req: Request, res: Response, next: NextFunction): void {
  if (process.env.NODE_ENV === 'production') {
    requireAdminAuth(req as any, res, next);
    return;
  }
  next();
}

emailSystemRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// GET /api/email/status (Admin-only safe SMTP configuration status)
emailSystemRouter.get('/status', requireAdminAuth, (_req: Request, res: Response): void => {
  res.json({
    smtp: smtpEmailService.getConfigStatus(),
    templatesCount: EMAIL_TEMPLATE_CATALOG.length,
    resendActive: false,
  });
});

// POST /api/email/verify (Admin-only live SMTP handshake verification — sends NO email)
emailSystemRouter.post('/verify', requireAdminAuth, async (_req: Request, res: Response): Promise<void> => {
  const result = await smtpEmailService.verifyConnection();
  res.status(result.ok ? 200 : result.errorCategory === 'PROVIDER_NOT_CONFIGURED' ? 503 : 502).json(result);
});

// POST /api/email/test-send (Admin-only controlled diagnostic email strictly to configured test recipient)
emailSystemRouter.post(
  '/test-send',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    const adminKey = req.admin?.id || 'admin';
    const limit = authRateLimiter.checkAndConsume(`email_test_send:${adminKey}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({
        sent: false,
        status: 'FAILED',
        error: `Too many diagnostic test emails. Please wait ${limit.retryAfterSeconds} seconds.`,
      });
      return;
    }

    const explicitTestRecipient = (process.env.SMTP_TEST_RECIPIENT || '').trim();
    const fallbackSelfRecipient = (process.env.SMTP_USER || '').trim();
    const targetRecipient = explicitTestRecipient || fallbackSelfRecipient;
    const recipientSource = explicitTestRecipient
      ? 'SMTP_TEST_RECIPIENT'
      : fallbackSelfRecipient
        ? 'SMTP_USER'
        : 'NONE';

    if (!targetRecipient) {
      res.status(503).json({
        sent: false,
        status: 'FAILED',
        provider: 'none',
        errorCategory: 'PROVIDER_NOT_CONFIGURED',
        errorMessage: 'No configured SMTP test recipient (SMTP_TEST_RECIPIENT or SMTP_USER) is available.',
      });
      return;
    }

    const result = await smtpEmailService.sendTemplatedEmail({
      to: targetRecipient,
      templateId: 'verification_otp',
      data: {
        customerName: 'AstroMilaan Verification Test',
        otp: '000000',
        expiryMinutes: 10,
        purpose: 'email_verification',
      },
    });

    res.status(result.sent ? 200 : result.errorCategory === 'PROVIDER_NOT_CONFIGURED' ? 503 : 502).json({
      sent: result.sent,
      status: result.status,
      provider: result.provider,
      templateId: result.templateId,
      recipientSource,
      recipientMasked: maskEmailForLog(targetRecipient),
      messageId: result.messageId ?? null,
      errorCategory: result.errorCategory ?? null,
      errorMessage: result.errorMessage ?? null,
    });
  }
);

// GET /api/email/templates (List all previewable templates with sample metadata)
emailSystemRouter.get('/templates', requireAdminInProduction, (_req: Request, res: Response): void => {
  res.json({
    previewMode: true,
    logoUrl: resolveEmailLogoUrl(),
    note: 'All previews use static sample values only. No real emails are sent.',
    templates: EMAIL_TEMPLATE_CATALOG,
  });
});

// GET /api/email/preview (Standalone responsive HTML gallery with Desktop/Mobile/Text switcher)
emailSystemRouter.get('/preview', requireAdminInProduction, (req: Request, res: Response): void => {
  const requested = typeof req.query.template === 'string' ? req.query.template.trim() : undefined;
  const html = renderEmailPreviewGalleryHtml(requested);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(html);
});

// GET /api/email/preview/:templateId (Single template rendered HTML or JSON with plain-text fallback)
emailSystemRouter.get('/preview/:templateId', requireAdminInProduction, (req: Request, res: Response): void => {
  const templateId = String(req.params.templateId || '').trim();
  if (!isValidTemplateId(templateId)) {
    res.status(404).json({
      error: 'Email template not found.',
      availableTemplates: EMAIL_TEMPLATE_CATALOG.map((t) => t.id),
    });
    return;
  }

  const sampleData = getSampleTemplateData(templateId);
  const rendered = renderEmailTemplate(templateId, sampleData);

  if (req.query.format === 'json') {
    res.json({
      previewMode: true,
      templateId: rendered.templateId,
      logoUrl: resolveEmailLogoUrl(),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    return;
  }

  if (req.query.format === 'text') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(`Subject: ${rendered.subject}\n\n${rendered.text}`);
    return;
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(rendered.html);
});
