/**
 * ASTRO MILAAN — Public Astrologer Application & Approved Photo Routes (`/api/astrologers`)
 *
 * Security rules:
 * - Strictly rate-limited against spam/abuse.
 * - Accepts private verification document uploads ONLY with a server-validated session token.
 * - Public photo endpoint (`/photo/:docId`) serves ONLY `doc_type === 'profilePhoto'` AND
 *   `is_public === true` (i.e., after Admin approval). Identity docs (Aadhaar, PAN, certificates)
 *   are NEVER served publicly.
 */
import { Router, type Request, type Response } from 'express';
import { AstrologerApplicationModel, AstrologerDocumentModel, type AstrologerDocumentType } from '../db/models';
import { authRateLimiter } from '../services/rateLimitService';
import { readPrivateDocumentFile, normalizeEmail, normalizeMobile } from '../services/astrologerSecurity';
import {
  submitAstrologerApplication,
  uploadPrivateApplicationDocument,
} from '../services/astrologerService';

export const astrologerPublicRouter = Router();

function clientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

// POST /api/astrologers/apply/documents
astrologerPublicRouter.post('/apply/documents', async (req: Request, res: Response): Promise<void> => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = clientIp(req);
  const limit = authRateLimiter.checkAndConsume(`astro_doc_upload:${ip}`, 25, 15 * 60 * 1000);
  if (!limit.allowed) {
    res.status(429).json({
      error: `Too many document uploads. Please retry in ${limit.retryAfterSeconds} seconds.`,
      code: 'RATE_LIMITED',
    });
    return;
  }

  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const docType = String(body.docType || '').trim() as AstrologerDocumentType;
    const fileName = String(body.fileName || '').trim();
    const declaredMimeType = typeof body.mimeType === 'string' ? body.mimeType : undefined;
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';
    const uploadSessionToken = typeof body.uploadSessionToken === 'string' ? body.uploadSessionToken : '';

    const result = await uploadPrivateApplicationDocument({
      docType,
      fileName,
      declaredMimeType,
      dataBase64,
      uploadSessionToken,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error, code: result.code });
      return;
    }

    res.status(201).json({ success: true, document: result.document });
  } catch (err) {
    console.error('[AstrologerApply] Document upload error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Unable to store uploaded document securely right now.' });
  }
});

// POST /api/astrologers/apply
astrologerPublicRouter.post('/apply', async (req: Request, res: Response): Promise<void> => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = clientIp(req);
  const limit = authRateLimiter.checkAndConsume(`astro_apply:${ip}`, 8, 60 * 60 * 1000);
  if (!limit.allowed) {
    res.status(429).json({
      error: `Too many application submissions. Please retry in ${limit.retryAfterSeconds} seconds.`,
      code: 'RATE_LIMITED',
    });
    return;
  }

  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const result = await submitAstrologerApplication(body, { ipAddress: ip });
    if (!result.ok) {
      res.status(result.status).json({
        error: result.error,
        code: result.code,
        details: result.details,
      });
      return;
    }

    res.status(201).json({
      success: true,
      message: 'Your astrologer application has been submitted and is pending Admin review.',
      application: result.application,
    });
  } catch (err) {
    console.error('[AstrologerApply] Submit error:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Unable to submit your application right now. Please try again.' });
  }
});

// POST /api/astrologers/apply/status — requires BOTH applicationRef AND email/mobile match (prevents enumeration)
astrologerPublicRouter.post('/apply/status', async (req: Request, res: Response): Promise<void> => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = clientIp(req);
  const limit = authRateLimiter.checkAndConsume(`astro_status:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    res.status(429).json({ error: 'Too many status checks. Please try again later.' });
    return;
  }

  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const ref = typeof body.applicationRef === 'string' ? body.applicationRef.trim().toUpperCase() : '';
    const emailRaw = typeof body.email === 'string' ? normalizeEmail(body.email) : '';
    const mobileRaw = typeof body.mobile === 'string' ? normalizeMobile(body.mobile) : '';

    if (!ref || (!emailRaw && !mobileRaw)) {
      res.status(400).json({ error: 'Application reference and registered email or mobile are required.' });
      return;
    }

    const filter: Record<string, unknown> = { application_ref: ref };
    if (emailRaw) filter.email_normalized = emailRaw;
    else filter.mobile_normalized = mobileRaw;

    const app = await AstrologerApplicationModel.findOne(filter)
      .select('application_ref status submitted_at reviewed_at rejection_reason approved_login_id -_id')
      .lean();

    if (!app) {
      res.status(404).json({ error: 'No matching application found.' });
      return;
    }

    res.json({
      applicationRef: app.application_ref,
      status: app.status,
      submittedAt: app.submitted_at,
      reviewedAt: app.reviewed_at ?? null,
      rejectionReason: app.status === 'REJECTED' ? app.rejection_reason ?? null : null,
      loginPortalReady: app.status === 'APPROVED',
    });
  } catch {
    res.status(500).json({ error: 'Unable to check application status right now.' });
  }
});

// GET /api/astrologers/photo/:docId — STRICTLY approved profile photos ONLY
astrologerPublicRouter.get('/photo/:docId', async (req: Request, res: Response): Promise<void> => {
  try {
    const docId = String(req.params.docId || '').trim();
    if (!docId || !/^adoc_[a-zA-Z0-9_]+$/.test(docId)) {
      res.status(404).end();
      return;
    }
    const doc = await AstrologerDocumentModel.findOne({
      id: docId,
      doc_type: 'profilePhoto',
      is_public: true,
    })
      .select('storage_key mime_type size_bytes -_id')
      .lean();

    if (!doc) {
      res.status(404).end();
      return;
    }

    const buffer = readPrivateDocumentFile(doc.storage_key);
    if (!buffer) {
      res.status(404).end();
      return;
    }

    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buffer);
  } catch {
    res.status(500).end();
  }
});
