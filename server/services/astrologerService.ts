/**
 * ASTRO MILAAN — Astrologer Onboarding, Approval & Audit Core Service
 *
 * Implements:
 * - Atomic sequential ID generation (`ASTRO-000001`, `APP-ASTRO-000001`) via MongoDB `counters`
 * - Application validation, duplicate blocking, and safe resubmission after rejection
 * - Document verification workflow (`PENDING` -> `VERIFIED` / `REJECTED`)
 * - Idempotent Admin approval (1 application = 1 `astrologer_accounts` + 1 `astrologers` record)
 * - Credential email delivery tracking + safe retry (never duplicates accounts, never logs passwords)
 * - Immutable `astrologer_activity_logs` recording
 */
import crypto from 'node:crypto';
import {
  AstrologerAccountModel,
  AstrologerActivityLogModel,
  AstrologerApplicationModel,
  AstrologerDocumentModel,
  AstrologerModel,
  SequenceCounterModel,
  type AstrologerDocumentType,
  type IAstrologerApplication,
  type IAstrologerDocument,
} from '../db/models';
import {
  encryptSensitiveValue,
  generateTemporaryPassword,
  hashAstrologerPassword,
  hashSha256,
  maskSensitiveIdNumber,
  normalizeEmail,
  normalizeMobile,
  validateAndDecodeDocumentUpload,
  writePrivateDocumentFile,
} from './astrologerSecurity';
import {
  sendAstrologerApplicationReceivedEmail,
  sendAstrologerApprovalEmail,
  sendAstrologerRejectionEmail,
} from './astrologerEmailService';
import { smtpEmailService } from './smtpEmailService';

export const ALLOWED_ID_DOC_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Other Government ID',
] as const;

export const REQUIRED_DECLARATION_IDS = [
  'authentic_info',
  'ethical_code',
  'confidentiality',
  'verification_consent',
  'no_external_solicitation',
] as const;

export const CURRENT_CONSENT_VERSION = '2026-v1';

export async function getNextSequence(counterId: string): Promise<number> {
  const now = new Date().toISOString();
  const updated = await SequenceCounterModel.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 }, $set: { updated_at: now } },
    { upsert: true, returnDocument: 'after', lean: true }
  );
  return Number(updated?.seq || 1);
}

export async function generateNextAstrologerLoginId(): Promise<string> {
  const seq = await getNextSequence('astrologer_login_id');
  return `ASTRO-${String(seq).padStart(6, '0')}`;
}

export async function generateNextApplicationRef(): Promise<string> {
  const seq = await getNextSequence('astrologer_application_ref');
  return `AM-ASTRO-${String(seq).padStart(6, '0')}`;
}

export async function recordAstrologerActivity(input: {
  eventType: string;
  applicationId?: string | null;
  astrologerId?: string | null;
  accountId?: string | null;
  loginId?: string | null;
  actorRole: 'applicant' | 'astrologer' | 'admin' | 'system';
  actorId?: string | null;
  actorEmail?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    await AstrologerActivityLogModel.create({
      id: `alog_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      event_type: input.eventType,
      application_id: input.applicationId ?? null,
      astrologer_id: input.astrologerId ?? null,
      account_id: input.accountId ?? null,
      login_id: input.loginId ?? null,
      actor_role: input.actorRole,
      actor_id: input.actorId ?? null,
      actor_email: input.actorEmail ?? null,
      summary: input.summary,
      metadata: input.metadata ?? null,
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[AstrologerAudit] Failed to persist activity log:', err instanceof Error ? err.message : 'unknown');
  }
}

export function serializeDocumentMetadata(doc: IAstrologerDocument) {
  return {
    id: doc.id,
    docType: doc.doc_type,
    originalFilename: doc.original_filename,
    mimeType: doc.mime_type,
    extension: doc.extension,
    sizeBytes: doc.size_bytes,
    sha256Checksum: doc.sha256_checksum,
    storageProvider: doc.storage_provider,
    verificationStatus: doc.verification_status,
    rejectionReason: doc.rejection_reason ?? null,
    reviewerRemarks: doc.reviewer_remarks ?? null,
    verifiedByAdminEmail: doc.verified_by_admin_email ?? null,
    verifiedAt: doc.verified_at ?? null,
    uploadedAt: doc.uploaded_at,
  };
}

export function serializeApplicationForAdmin(
  app: IAstrologerApplication,
  documents: IAstrologerDocument[] = [],
  accountMeta?: {
    accountStatus?: string | null;
    loginStatus?: string | null;
    lastLoginAt?: string | null;
    mustChangePassword?: boolean | null;
  } | null
) {
  return {
    id: app.id,
    applicationRef: app.application_ref,
    fullName: app.full_name,
    professionalTitle: app.professional_title,
    email: app.email,
    mobileNumber: app.mobile_number,
    yearsOfPractice: app.years_of_practice,
    chatRatePerMinute: app.chat_rate_per_min,
    audioRatePerMinute: app.audio_rate_per_min,
    videoRatePerMinute: app.video_rate_per_min,
    specialties: Array.isArray(app.specialties) ? app.specialties : [],
    languages: Array.isArray(app.languages) ? app.languages : [],
    biography: app.biography,
    idDocType: app.id_doc_type,
    idNumberMasked: app.id_number_masked,
    idNumberLast4: app.id_number_last4,
    institutionName: app.institution_name ?? null,
    profilePhotoDocId: app.profile_photo_doc_id ?? null,
    aadhaarDocId: app.aadhaar_doc_id ?? null,
    panDocId: app.pan_doc_id ?? null,
    certificateDocId: app.certificate_doc_id ?? null,
    supportingDocId: app.supporting_doc_id ?? null,
    declarationsAccepted: app.declarations_accepted || {},
    finalConsentAccepted: Boolean(app.final_consent_accepted),
    consentVersion: app.consent_version,
    consentTimestamp: app.consent_timestamp,
    status: app.status,
    rejectionReason: app.rejection_reason ?? null,
    reviewNotes: app.review_notes ?? null,
    reviewedByAdminId: app.reviewed_by_admin_id ?? null,
    reviewedByAdminEmail: app.reviewed_by_admin_email ?? null,
    reviewedAt: app.reviewed_at ?? null,
    approvedAt: app.approved_at ?? null,
    approvedAstrologerId: app.approved_astrologer_id ?? null,
    approvedLoginId: app.approved_login_id ?? null,
    credentialEmailStatus: app.credential_email_status || 'NOT_APPLICABLE',
    credentialEmailAttempts: Number(app.credential_email_attempts || 0),
    credentialEmailLastAttemptAt: app.credential_email_last_attempt_at ?? null,
    credentialEmailSentAt: app.credential_email_sent_at ?? null,
    credentialEmailMessageRef: app.credential_email_message_ref ?? null,
    credentialEmailErrorCategory: app.credential_email_error_category ?? null,
    rejectionEmailStatus: app.rejection_email_status || 'NOT_APPLICABLE',
    rejectionEmailSentAt: app.rejection_email_sent_at ?? null,
    accountStatus: accountMeta?.accountStatus ?? null,
    loginStatus: accountMeta?.loginStatus ?? null,
    lastLoginAt: accountMeta?.lastLoginAt ?? null,
    mustChangePassword: accountMeta?.mustChangePassword ?? null,
    submittedAt: app.submitted_at,
    createdAt: app.created_at,
    updatedAt: app.updated_at,
    documents: documents.map(serializeDocumentMetadata),
  };
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanStringArray(val: unknown, maxItems = 20, maxLen = 60): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of val) {
    const cleaned = cleanText(entry, maxLen);
    if (cleaned && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      out.push(cleaned);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

export async function uploadPrivateApplicationDocument(input: {
  docType: AstrologerDocumentType;
  fileName: string;
  declaredMimeType?: string;
  dataBase64: string;
  uploadSessionToken: string;
}): Promise<
  | { ok: true; document: ReturnType<typeof serializeDocumentMetadata> }
  | { ok: false; error: string; code: string; status: number }
> {
  const validDocTypes: AstrologerDocumentType[] = [
    'profilePhoto',
    'aadhaar',
    'pan',
    'certificate',
    'supporting',
  ];
  if (!validDocTypes.includes(input.docType)) {
    return { ok: false, error: 'Invalid document type.', code: 'INVALID_DOC_TYPE', status: 400 };
  }
  if (!input.uploadSessionToken || input.uploadSessionToken.trim().length < 16) {
    return {
      ok: false,
      error: 'A valid upload session token is required.',
      code: 'INVALID_UPLOAD_SESSION',
      status: 400,
    };
  }

  const decoded = validateAndDecodeDocumentUpload({
    docType: input.docType,
    fileName: input.fileName,
    declaredMimeType: input.declaredMimeType,
    dataBase64: input.dataBase64,
  });
  if (!decoded.ok) {
    return { ok: false, error: decoded.error, code: decoded.code, status: 400 };
  }

  const storageKey = writePrivateDocumentFile(decoded.extension, decoded.buffer);
  const now = new Date().toISOString();
  const docId = `adoc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  const created = await AstrologerDocumentModel.create({
    id: docId,
    application_id: null,
    upload_session_hash: hashSha256(input.uploadSessionToken.trim()),
    doc_type: input.docType,
    storage_provider: 'private_local',
    storage_key: storageKey,
    original_filename: decoded.sanitizedFilename,
    mime_type: decoded.mimeType,
    extension: decoded.extension,
    size_bytes: decoded.buffer.length,
    sha256_checksum: decoded.sha256Checksum,
    is_public: false,
    verification_status: 'PENDING',
    uploaded_at: now,
    created_at: now,
    updated_at: now,
  });

  await recordAstrologerActivity({
    eventType: 'DOCUMENT_UPLOADED',
    actorRole: 'applicant',
    summary: `Uploaded ${input.docType} verification document (${decoded.sanitizedFilename}).`,
    metadata: {
      docId,
      docType: input.docType,
      mimeType: decoded.mimeType,
      sizeBytes: decoded.buffer.length,
    },
  });

  return { ok: true, document: serializeDocumentMetadata(created.toObject()) };
}

export async function submitAstrologerApplication(
  body: Record<string, unknown>,
  meta: { ipAddress?: string | null }
): Promise<
  | {
      ok: true;
      application: {
        id: string;
        applicationRef: string;
        status: string;
        submittedAt: string;
        fullName: string;
        email: string;
      };
    }
  | { ok: false; error: string; code: string; status: number; details?: string[] }
> {
  const errors: string[] = [];

  const fullName = cleanText(body.fullName, 120);
  const professionalTitle = cleanText(body.professionalTitle, 100) || 'Vedic Astrologer';
  const emailRaw = cleanText(body.email, 160);
  const emailNorm = normalizeEmail(emailRaw);
  const mobileRaw = cleanText(body.mobile ?? body.mobileNumber, 30);
  const mobileNorm = normalizeMobile(mobileRaw);
  const yearsOfPractice = Number(body.yearsOfPractice);
  const chatRate = Number(body.chatRatePerMinute ?? body.chatRate);
  const audioRate = Number(body.audioRatePerMinute ?? body.audioRate);
  const videoRate = Number(body.videoRatePerMinute ?? body.videoRate);
  const specialties = cleanStringArray(body.specialties, 15, 60);
  const languages = cleanStringArray(body.languages, 15, 40);
  const biography = cleanText(body.biography, 2000);
  const idDocType = cleanText(body.idDocType, 60);
  const idDocNumberRaw = cleanText(body.idDocNumber, 60);
  const institutionName = cleanText(body.institutionName, 160) || null;
  const uploadSessionToken = cleanText(body.uploadSessionToken, 128);
  const finalConsent = Boolean(body.finalConsent);
  const rawDeclarations =
    body.declarationsAccepted && typeof body.declarationsAccepted === 'object'
      ? (body.declarationsAccepted as Record<string, unknown>)
      : {};

  if (fullName.length < 2) errors.push('Full Legal Name is required.');
  if (!emailNorm || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
    errors.push('Enter a valid email address.');
  }
  if (!mobileNorm || mobileNorm.length < 10 || mobileNorm.length > 15) {
    errors.push('Enter a valid mobile number (at least 10 digits).');
  }
  if (!Number.isFinite(yearsOfPractice) || yearsOfPractice < 1 || yearsOfPractice > 60) {
    errors.push('Years of Practice must be between 1 and 60.');
  }
  if (!Number.isFinite(chatRate) || chatRate < 10 || chatRate > 10000) {
    errors.push('Chat rate must be between ₹10 and ₹10,000 per minute.');
  }
  if (!Number.isFinite(audioRate) || audioRate < 10 || audioRate > 10000) {
    errors.push('Audio rate must be between ₹10 and ₹10,000 per minute.');
  }
  if (!Number.isFinite(videoRate) || videoRate < 10 || videoRate > 10000) {
    errors.push('Video rate must be between ₹10 and ₹10,000 per minute.');
  }
  if (specialties.length === 0) errors.push('Select at least one astrological specialty.');
  if (languages.length === 0) errors.push('Select at least one consultation language.');
  if (biography.length < 25) errors.push('Biography must be at least 25 characters.');
  if (!(ALLOWED_ID_DOC_TYPES as readonly string[]).includes(idDocType)) {
    errors.push('Select a valid identity verification document type.');
  }
  if (idDocNumberRaw.replace(/\s+/g, '').length < 6) {
    errors.push('Enter a valid identity document number (minimum 6 characters).');
  }
  if (!uploadSessionToken || uploadSessionToken.length < 16) {
    errors.push('Document upload session token is missing.');
  }

  const declarationsAccepted: Record<string, boolean> = {};
  for (const declId of REQUIRED_DECLARATION_IDS) {
    const accepted = Boolean(rawDeclarations[declId]);
    declarationsAccepted[declId] = accepted;
    if (!accepted) {
      errors.push('All 5 practitioner declarations must be accepted.');
      break;
    }
  }
  if (!finalConsent) {
    errors.push('Final consent confirmation is required.');
  }

  if (errors.length > 0) {
    return {
      ok: false,
      error: errors[0],
      code: 'VALIDATION_FAILED',
      status: 400,
      details: errors,
    };
  }

  // Duplicate prevention: block active/approved applications with same email or mobile
  const [dupByEmail, dupByMobile, existingAccount] = await Promise.all([
    AstrologerApplicationModel.findOne({
      email_normalized: emailNorm,
      status: { $in: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED'] },
    })
      .select('application_ref status')
      .lean(),
    AstrologerApplicationModel.findOne({
      mobile_normalized: mobileNorm,
      status: { $in: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED'] },
    })
      .select('application_ref status')
      .lean(),
    AstrologerAccountModel.findOne({
      $or: [{ email_normalized: emailNorm }, { mobile_normalized: mobileNorm }],
    })
      .select('login_id')
      .lean(),
  ]);

  if (existingAccount) {
    return {
      ok: false,
      error: 'An approved Astrologer account already exists with this email or mobile number. Please log in instead.',
      code: 'DUPLICATE_ACCOUNT',
      status: 409,
    };
  }
  if (dupByEmail) {
    return {
      ok: false,
      error:
        dupByEmail.status === 'APPROVED'
          ? 'An application with this email has already been approved.'
          : `An application with this email is already pending review (Ref: ${dupByEmail.application_ref}).`,
      code: 'DUPLICATE_EMAIL',
      status: 409,
    };
  }
  if (dupByMobile) {
    return {
      ok: false,
      error:
        dupByMobile.status === 'APPROVED'
          ? 'An application with this mobile number has already been approved.'
          : `An application with this mobile number is already pending review (Ref: ${dupByMobile.application_ref}).`,
      code: 'DUPLICATE_MOBILE',
      status: 409,
    };
  }

  // Validate required uploaded documents belong strictly to this upload session and aren't linked yet
  const uploadIds =
    body.documentIds && typeof body.documentIds === 'object'
      ? (body.documentIds as Record<string, unknown>)
      : {};
  const docIdEntries: Record<AstrologerDocumentType, string | null> = {
    profilePhoto: cleanText(uploadIds.profilePhoto, 80) || null,
    aadhaar: cleanText(uploadIds.aadhaar, 80) || null,
    pan: cleanText(uploadIds.pan, 80) || null,
    certificate: cleanText(uploadIds.certificate, 80) || null,
    supporting: cleanText(uploadIds.supporting, 80) || null,
  };

  if (!docIdEntries.profilePhoto || !docIdEntries.aadhaar || !docIdEntries.pan) {
    return {
      ok: false,
      error: 'Profile photo, Aadhaar Card, and PAN Card documents must be uploaded before submitting.',
      code: 'MISSING_REQUIRED_DOCUMENTS',
      status: 400,
    };
  }

  const sessionHash = hashSha256(uploadSessionToken);
  const requestedDocIds = Object.values(docIdEntries).filter((v): v is string => Boolean(v));
  const foundDocs = await AstrologerDocumentModel.find({
    id: { $in: requestedDocIds },
    upload_session_hash: sessionHash,
    application_id: null,
  }).lean();

  const foundById = new Map(foundDocs.map((d) => [d.id, d]));
  for (const [docType, idVal] of Object.entries(docIdEntries) as Array<[AstrologerDocumentType, string | null]>) {
    if (!idVal) continue;
    const match = foundById.get(idVal);
    if (!match || match.doc_type !== docType) {
      return {
        ok: false,
        error: `Uploaded ${docType} document could not be verified for this submission. Please re-upload it.`,
        code: 'INVALID_DOCUMENT_REFERENCE',
        status: 400,
      };
    }
  }

  const now = new Date().toISOString();
  const appId = `aapp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const appRef = await generateNextApplicationRef();
  const cleanedIdNum = idDocNumberRaw.replace(/\s+/g, '').toUpperCase();
  const { masked, last4 } = maskSensitiveIdNumber(cleanedIdNum);
  const encryptedId = encryptSensitiveValue(cleanedIdNum);
  const idNumberHash = hashSha256(cleanedIdNum);

  let createdApp: IAstrologerApplication;
  try {
    const doc = await AstrologerApplicationModel.create({
      id: appId,
      application_ref: appRef,
      full_name: fullName,
      professional_title: professionalTitle,
      email: emailRaw,
      email_normalized: emailNorm,
      mobile_number: mobileRaw,
      mobile_normalized: mobileNorm,
      years_of_practice: Math.round(yearsOfPractice),
      chat_rate_per_min: Math.round(chatRate),
      audio_rate_per_min: Math.round(audioRate),
      video_rate_per_min: Math.round(videoRate),
      specialties,
      languages,
      biography,
      id_doc_type: idDocType,
      id_number_encrypted: encryptedId,
      id_number_masked: masked,
      id_number_last4: last4,
      id_number_hash: idNumberHash,
      institution_name: institutionName,
      profile_photo_doc_id: docIdEntries.profilePhoto,
      aadhaar_doc_id: docIdEntries.aadhaar,
      pan_doc_id: docIdEntries.pan,
      certificate_doc_id: docIdEntries.certificate,
      supporting_doc_id: docIdEntries.supporting,
      declarations_accepted: declarationsAccepted,
      final_consent_accepted: true,
      consent_version: CURRENT_CONSENT_VERSION,
      consent_timestamp: now,
      consent_ip_hash: meta.ipAddress ? hashSha256(meta.ipAddress) : null,
      status: 'PENDING_REVIEW',
      credential_email_status: 'NOT_APPLICABLE',
      credential_email_attempts: 0,
      rejection_email_status: 'NOT_APPLICABLE',
      submission_source: 'ASTROLOGER_ONBOARDING_WEB',
      submitted_at: now,
      created_at: now,
      updated_at: now,
    });
    createdApp = doc.toObject();
  } catch (err: any) {
    if (err?.code === 11000) {
      return {
        ok: false,
        error: 'An active or approved application already exists with this email or mobile number.',
        code: 'DUPLICATE_APPLICATION',
        status: 409,
      };
    }
    throw err;
  }

  // Link all uploaded documents to the persisted application ID
  await AstrologerDocumentModel.updateMany(
    { id: { $in: requestedDocIds }, upload_session_hash: sessionHash, application_id: null },
    { $set: { application_id: appId, updated_at: now } }
  );

  await recordAstrologerActivity({
    eventType: 'APPLICATION_SUBMITTED',
    applicationId: appId,
    actorRole: 'applicant',
    actorEmail: emailNorm,
    summary: `New astrologer application submitted (${appRef}) by ${fullName}.`,
    metadata: {
      applicationRef: appRef,
      yearsOfPractice: Math.round(yearsOfPractice),
      specialtiesCount: specialties.length,
      documentsCount: requestedDocIds.length,
      consentVersion: CURRENT_CONSENT_VERSION,
    },
  });

  if (smtpEmailService.isConfigured()) {
    void sendAstrologerApplicationReceivedEmail({
      to: createdApp.email,
      fullName: createdApp.full_name,
      applicationRef: createdApp.application_ref,
      idempotencyKey: `app_received:${createdApp.id}`,
    }).catch(() => {
      // Non-blocking: safe failure already logged inside smtpEmailService
    });
  }

  return {
    ok: true,
    application: {
      id: createdApp.id,
      applicationRef: createdApp.application_ref,
      status: createdApp.status,
      submittedAt: createdApp.submitted_at,
      fullName: createdApp.full_name,
      email: createdApp.email,
    },
  };
}

export async function approveAstrologerApplication(params: {
  applicationId: string;
  adminId: string;
  adminEmail: string;
  reviewNotes?: string | null;
}): Promise<
  | {
      ok: true;
      alreadyApproved: boolean;
      application: ReturnType<typeof serializeApplicationForAdmin>;
      emailDelivery: {
        status: string;
        errorCategory?: string | null;
        message?: string;
      };
    }
  | { ok: false; error: string; code: string; status: number }
> {
  const app = await AstrologerApplicationModel.findOne({ id: params.applicationId }).lean();
  if (!app) {
    return { ok: false, error: 'Application not found.', code: 'NOT_FOUND', status: 404 };
  }

  // Idempotency guard: never create duplicate accounts or astrologer profiles
  if (app.status === 'APPROVED') {
    const [docs, acc] = await Promise.all([
      AstrologerDocumentModel.find({ application_id: app.id }).lean(),
      AstrologerAccountModel.findOne({ application_id: app.id }).lean(),
    ]);
    return {
      ok: true,
      alreadyApproved: true,
      application: serializeApplicationForAdmin(app, docs, acc
        ? {
            accountStatus: acc.account_status,
            loginStatus: acc.login_status,
            lastLoginAt: acc.last_login_at ?? null,
            mustChangePassword: acc.must_change_password,
          }
        : null),
      emailDelivery: {
        status: app.credential_email_status,
        errorCategory: app.credential_email_error_category ?? null,
        message: 'Application is already approved. No duplicate account was created.',
      },
    };
  }

  if (app.status === 'REJECTED') {
    return {
      ok: false,
      error: 'Rejected applications cannot be approved directly. Applicant must submit a fresh application.',
      code: 'ALREADY_REJECTED',
      status: 409,
    };
  }

  // Verify consent and required documents are explicitly VERIFIED before approving
  if (!app.final_consent_accepted) {
    return {
      ok: false,
      error: 'Cannot approve application without recorded applicant consent.',
      code: 'CONSENT_MISSING',
      status: 400,
    };
  }

  const docs = await AstrologerDocumentModel.find({ application_id: app.id }).lean();
  const requiredTypes: AstrologerDocumentType[] = ['profilePhoto', 'aadhaar', 'pan'];
  const unverifiedRequired: string[] = [];
  for (const reqType of requiredTypes) {
    const match = docs.find((d) => d.doc_type === reqType);
    if (!match || match.verification_status !== 'VERIFIED') {
      unverifiedRequired.push(reqType);
    }
  }
  if (unverifiedRequired.length > 0) {
    return {
      ok: false,
      error: `Please verify all required documents before approving (${unverifiedRequired.join(', ')}).`,
      code: 'REQUIRED_DOCUMENTS_UNVERIFIED',
      status: 400,
    };
  }

  // Atomic state lock to prevent double-click race conditions
  const now = new Date().toISOString();
  const locked = await AstrologerApplicationModel.findOneAndUpdate(
    { id: app.id, status: { $in: ['PENDING_REVIEW', 'UNDER_REVIEW'] } },
    {
      $set: {
        status: 'APPROVED',
        reviewed_by_admin_id: params.adminId,
        reviewed_by_admin_email: params.adminEmail,
        reviewed_at: now,
        approved_at: now,
        review_notes: params.reviewNotes ? cleanText(params.reviewNotes, 600) : app.review_notes ?? null,
        credential_email_status: 'PENDING',
        updated_at: now,
      },
    },
    { returnDocument: 'after', lean: true }
  );

  if (!locked) {
    return {
      ok: false,
      error: 'Application status changed concurrently. Please refresh and try again.',
      code: 'CONCURRENT_UPDATE',
      status: 409,
    };
  }

  const loginId = await generateNextAstrologerLoginId();
  const astrologerId = `astro_${loginId.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
  const tempPassword = generateTemporaryPassword(14);
  const { hash, salt } = hashAstrologerPassword(tempPassword);
  const accountId = `aacc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  // Publish ONLY the approved practitioner's profile photo (never identity docs!)
  let publicPhotoUrl = '/images/astrologer-placeholder.png';
  if (app.profile_photo_doc_id) {
    await AstrologerDocumentModel.updateOne(
      { id: app.profile_photo_doc_id, application_id: app.id, doc_type: 'profilePhoto' },
      { $set: { is_public: true, updated_at: now } }
    );
    publicPhotoUrl = `/api/astrologers/photo/${app.profile_photo_doc_id}`;
  }

  // Create public Astrologer profile reusing existing `astrologers` collection
  await AstrologerModel.updateOne(
    { id: astrologerId },
    {
      $setOnInsert: {
        id: astrologerId,
        name: app.full_name,
        email: app.email_normalized,
        phone: app.mobile_number,
        title: app.professional_title,
        experience_years: app.years_of_practice,
        rating: 0,
        reviews_count: 0,
        consultations_count: 0,
        total_consultation_minutes: 0,
        specialties: app.specialties,
        languages: app.languages,
        qualifications: app.institution_name ? [app.institution_name] : [],
        chat_rate_per_min: app.chat_rate_per_min,
        audio_rate_per_min: app.audio_rate_per_min,
        video_rate_per_min: app.video_rate_per_min,
        photo_url: publicPhotoUrl,
        bio: app.biography,
        is_online: false,
        availability_status: 'offline',
        is_featured: false,
        is_celebrity: false,
        status: 'approved',
        visibility: 'visible',
        verification_badge: 'Verified Astrologer',
        available_slots: [],
        applied_at: app.submitted_at,
        approved_at: now,
        created_at: now,
        updated_at: now,
      },
    },
    { upsert: true }
  );

  // Create dedicated login account (never stores plaintext password!)
  await AstrologerAccountModel.create({
    id: accountId,
    login_id: loginId,
    application_id: app.id,
    astrologer_id: astrologerId,
    email: app.email,
    email_normalized: app.email_normalized,
    mobile_normalized: app.mobile_normalized,
    password_hash: hash,
    password_salt: salt,
    account_status: 'ACTIVE',
    must_change_password: true,
    temp_password_issued_at: now,
    login_status: 'NOT_LOGGED_IN',
    failed_login_attempts: 0,
    approved_by_admin_id: params.adminId,
    approved_at: now,
    created_at: now,
    updated_at: now,
  });

  // Attempt REAL credential email delivery (never fake!)
  const emailRes = await sendAstrologerApprovalEmail({
    to: app.email,
    fullName: app.full_name,
    loginId,
    temporaryPassword: tempPassword,
  });

  const finalApp = await AstrologerApplicationModel.findOneAndUpdate(
    { id: app.id },
    {
      $set: {
        approved_astrologer_id: astrologerId,
        approved_login_id: loginId,
        credential_email_status: emailRes.sent ? 'SENT' : 'FAILED',
        credential_email_attempts: 1,
        credential_email_last_attempt_at: now,
        credential_email_sent_at: emailRes.sent ? now : null,
        credential_email_message_ref: emailRes.messageRef ?? null,
        credential_email_error_category: emailRes.errorCategory ?? null,
        updated_at: now,
      },
    },
    { returnDocument: 'after', lean: true }
  );

  await recordAstrologerActivity({
    eventType: 'APPLICATION_APPROVED',
    applicationId: app.id,
    astrologerId,
    accountId,
    loginId,
    actorRole: 'admin',
    actorId: params.adminId,
    actorEmail: params.adminEmail,
    summary: `Approved application ${app.application_ref}; created account ${loginId}.`,
    metadata: {
      loginId,
      astrologerId,
      emailDeliveryStatus: emailRes.sent ? 'SENT' : 'FAILED',
      emailErrorCategory: emailRes.errorCategory ?? null,
    },
  });

  await recordAstrologerActivity({
    eventType: emailRes.sent ? 'CREDENTIAL_EMAIL_SENT' : 'CREDENTIAL_EMAIL_FAILED',
    applicationId: app.id,
    astrologerId,
    accountId,
    loginId,
    actorRole: 'system',
    summary: emailRes.sent
      ? `Official approval credentials email dispatched to ${app.email_normalized}.`
      : `Credential email delivery failed (${emailRes.errorCategory || 'UNKNOWN'}).`,
    metadata: {
      provider: emailRes.provider,
      messageRef: emailRes.messageRef ?? null,
      errorCategory: emailRes.errorCategory ?? null,
    },
  });

  const updatedDocs = await AstrologerDocumentModel.find({ application_id: app.id }).lean();
  return {
    ok: true,
    alreadyApproved: false,
    application: serializeApplicationForAdmin(finalApp || locked, updatedDocs, {
      accountStatus: 'ACTIVE',
      loginStatus: 'NOT_LOGGED_IN',
      lastLoginAt: null,
      mustChangePassword: true,
    }),
    emailDelivery: {
      status: emailRes.sent ? 'SENT' : 'FAILED',
      errorCategory: emailRes.errorCategory ?? null,
      message: emailRes.sent
        ? 'Approval credentials email sent to the registered email address.'
        : emailRes.errorMessage || 'Email delivery failed. Configure email provider secrets and retry.',
    },
  };
}

export async function retryApprovalCredentialEmail(params: {
  applicationId: string;
  adminId: string;
  adminEmail: string;
}): Promise<
  | { ok: true; status: 'SENT' | 'FAILED'; errorCategory?: string | null; message: string }
  | { ok: false; error: string; code: string; status: number }
> {
  const app = await AstrologerApplicationModel.findOne({ id: params.applicationId }).lean();
  if (!app) {
    return { ok: false, error: 'Application not found.', code: 'NOT_FOUND', status: 404 };
  }
  if (app.status !== 'APPROVED' || !app.approved_login_id) {
    return {
      ok: false,
      error: 'Credential email can only be sent for approved applications.',
      code: 'NOT_APPROVED',
      status: 400,
    };
  }
  const account = await AstrologerAccountModel.findOne({ application_id: app.id }).lean();
  if (!account) {
    return { ok: false, error: 'Approved astrologer account record not found.', code: 'ACCOUNT_MISSING', status: 404 };
  }

  // Generate a fresh temporary password (old hash overwritten securely; never creates a duplicate account)
  const tempPassword = generateTemporaryPassword(14);
  const { hash, salt } = hashAstrologerPassword(tempPassword);
  const now = new Date().toISOString();

  const emailRes = await sendAstrologerApprovalEmail({
    to: app.email,
    fullName: app.full_name,
    loginId: account.login_id,
    temporaryPassword: tempPassword,
  });

  // Only rotate password hash if delivery actually succeeded — otherwise preserve existing credentials
  if (emailRes.sent) {
    await AstrologerAccountModel.updateOne(
      { id: account.id },
      {
        $set: {
          password_hash: hash,
          password_salt: salt,
          must_change_password: true,
          temp_password_issued_at: now,
          updated_at: now,
        },
      }
    );
  }

  await AstrologerApplicationModel.updateOne(
    { id: app.id },
    {
      $inc: { credential_email_attempts: 1 },
      $set: {
        credential_email_status: emailRes.sent ? 'SENT' : 'FAILED',
        credential_email_last_attempt_at: now,
        credential_email_sent_at: emailRes.sent ? now : app.credential_email_sent_at ?? null,
        credential_email_message_ref: emailRes.messageRef ?? app.credential_email_message_ref ?? null,
        credential_email_error_category: emailRes.errorCategory ?? null,
        updated_at: now,
      },
    }
  );

  await recordAstrologerActivity({
    eventType: emailRes.sent ? 'CREDENTIAL_EMAIL_RETRIED_SENT' : 'CREDENTIAL_EMAIL_RETRIED_FAILED',
    applicationId: app.id,
    astrologerId: account.astrologer_id,
    accountId: account.id,
    loginId: account.login_id,
    actorRole: 'admin',
    actorId: params.adminId,
    actorEmail: params.adminEmail,
    summary: emailRes.sent
      ? `Retried credential email for ${account.login_id} — delivered successfully.`
      : `Retried credential email for ${account.login_id} — failed (${emailRes.errorCategory || 'UNKNOWN'}).`,
  });

  return {
    ok: true,
    status: emailRes.sent ? 'SENT' : 'FAILED',
    errorCategory: emailRes.errorCategory ?? null,
    message: emailRes.sent
      ? 'Fresh temporary password issued and sent to registered email address.'
      : emailRes.errorMessage || 'Email delivery failed. Verify email provider configuration.',
  };
}

export async function rejectAstrologerApplication(params: {
  applicationId: string;
  adminId: string;
  adminEmail: string;
  rejectionReason: string;
  reviewNotes?: string | null;
}): Promise<
  | {
      ok: true;
      application: ReturnType<typeof serializeApplicationForAdmin>;
      emailSent: boolean;
    }
  | { ok: false; error: string; code: string; status: number }
> {
  const reason = cleanText(params.rejectionReason, 600);
  if (reason.length < 5) {
    return {
      ok: false,
      error: 'Please provide a clear rejection reason (minimum 5 characters).',
      code: 'REJECTION_REASON_REQUIRED',
      status: 400,
    };
  }

  const app = await AstrologerApplicationModel.findOne({ id: params.applicationId }).lean();
  if (!app) {
    return { ok: false, error: 'Application not found.', code: 'NOT_FOUND', status: 404 };
  }
  if (app.status === 'APPROVED') {
    return {
      ok: false,
      error: 'Approved applications cannot be rejected. Use Suspend Account instead.',
      code: 'ALREADY_APPROVED',
      status: 409,
    };
  }

  const now = new Date().toISOString();
  const emailRes = await sendAstrologerRejectionEmail({
    to: app.email,
    fullName: app.full_name,
    applicationRef: app.application_ref,
    reason,
  });

  const updated = await AstrologerApplicationModel.findOneAndUpdate(
    { id: app.id },
    {
      $set: {
        status: 'REJECTED',
        rejection_reason: reason,
        review_notes: params.reviewNotes ? cleanText(params.reviewNotes, 600) : app.review_notes ?? null,
        reviewed_by_admin_id: params.adminId,
        reviewed_by_admin_email: params.adminEmail,
        reviewed_at: now,
        rejection_email_status: emailRes.sent ? 'SENT' : 'FAILED',
        rejection_email_sent_at: emailRes.sent ? now : null,
        updated_at: now,
      },
    },
    { returnDocument: 'after', lean: true }
  );

  await recordAstrologerActivity({
    eventType: 'APPLICATION_REJECTED',
    applicationId: app.id,
    actorRole: 'admin',
    actorId: params.adminId,
    actorEmail: params.adminEmail,
    summary: `Rejected application ${app.application_ref}. Reason recorded.`,
    metadata: {
      rejectionEmailStatus: emailRes.sent ? 'SENT' : 'FAILED',
      emailErrorCategory: emailRes.errorCategory ?? null,
    },
  });

  const docs = await AstrologerDocumentModel.find({ application_id: app.id }).lean();
  return {
    ok: true,
    application: serializeApplicationForAdmin(updated!, docs),
    emailSent: emailRes.sent,
  };
}
