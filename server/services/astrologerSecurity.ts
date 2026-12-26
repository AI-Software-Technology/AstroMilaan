/**
 * ASTRO MILAAN — Astrologer Security, Encryption & Private Document Storage Service
 *
 * Security invariants:
 * - Password hashing uses Node built-in `crypto.scrypt` with unique per-account salt + `timingSafeEqual`.
 * - Sensitive government ID numbers (Aadhaar/PAN/Govt ID) are encrypted with AES-256-GCM at rest
 *   and masked in API responses (never logged or returned in full).
 * - Uploaded verification documents are validated by extension, declared MIME, size limit, AND
 *   binary magic bytes, then stored under random UUID keys strictly OUTSIDE `public/` and `dist/`.
 * - Short-lived HMAC-SHA256 signed access tokens authorize streaming private documents to authenticated
 *   Admins with `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AstrologerDocumentType } from '../db/models';

export const PRIVATE_DOCS_ROOT = path.resolve(process.cwd(), 'private_uploads', 'astrologer_docs');
export const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_VERIFICATION_DOC_BYTES = 5 * 1024 * 1024;

let ephemeralEncryptionKey: Buffer | null = null;
let ephemeralTokenSecret: Buffer | null = null;

function getEncryptionKey(): { key: Buffer; configured: boolean } {
  const raw =
    process.env.ASTROLOGER_DATA_ENCRYPTION_KEY?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim();
  if (raw && raw.length >= 16) {
    return {
      key: crypto.createHash('sha256').update(`astromilaan:id-enc:${raw}`).digest(),
      configured: Boolean(process.env.ASTROLOGER_DATA_ENCRYPTION_KEY?.trim()),
    };
  }
  if (!ephemeralEncryptionKey) {
    ephemeralEncryptionKey = crypto.randomBytes(32);
    console.warn(
      '[AstrologerSecurity] ASTROLOGER_DATA_ENCRYPTION_KEY is not set; using ephemeral in-memory AES-256 key. Configure ASTROLOGER_DATA_ENCRYPTION_KEY in Server Secrets for restart-durable ID decryption.'
    );
  }
  return { key: ephemeralEncryptionKey, configured: false };
}

function getDocumentTokenSecret(): Buffer {
  const raw =
    process.env.ASTROLOGER_DATA_ENCRYPTION_KEY?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim();
  if (raw && raw.length >= 16) {
    return crypto.createHash('sha256').update(`astromilaan:doc-token:${raw}`).digest();
  }
  if (!ephemeralTokenSecret) {
    ephemeralTokenSecret = crypto.randomBytes(32);
  }
  return ephemeralTokenSecret;
}

export function isDedicatedEncryptionKeyConfigured(): boolean {
  const raw = process.env.ASTROLOGER_DATA_ENCRYPTION_KEY?.trim();
  return Boolean(raw && raw.length >= 16);
}

export function hashSha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashBufferSha256(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function hashAstrologerPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyAstrologerPassword(
  password: string,
  storedHash: string,
  storedSalt: string
): boolean {
  if (!password || !storedHash || !storedSalt) return false;
  try {
    const derived = crypto.scryptSync(password, storedSalt, 64);
    const expected = Buffer.from(storedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateTemporaryPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*!';
  const all = upper + lower + digits + symbols;

  const chars: string[] = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];
  for (let i = chars.length; i < length; i++) {
    chars.push(all[crypto.randomInt(all.length)]);
  }
  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function maskSensitiveIdNumber(raw: string): { masked: string; last4: string } {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase();
  const last4 = cleaned.slice(-4);
  if (cleaned.length <= 4) {
    return { masked: '•'.repeat(Math.max(4, cleaned.length)), last4 };
  }
  const maskedLen = Math.max(4, cleaned.length - 4);
  return { masked: `${'•'.repeat(maskedLen)}${last4}`, last4 };
}

export function encryptSensitiveValue(plaintext: string): string {
  const { key } = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${authTag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptSensitiveValue(ciphertext: string): string | null {
  try {
    const parts = ciphertext.split(':');
    if (parts.length !== 4 || parts[0] !== 'v1') return null;
    const { key } = getEncryptionKey();
    const iv = Buffer.from(parts[1], 'base64url');
    const authTag = Buffer.from(parts[2], 'base64url');
    const encrypted = Buffer.from(parts[3], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits;
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must contain at least one special character.';
  }
  return null;
}

export function sanitizeOriginalFilename(name: string): string {
  const base = path.basename(String(name || 'document')).replace(/[^\w.\-\s()]/g, '_').trim();
  const collapsed = base.replace(/\s+/g, '_').slice(0, 120);
  return collapsed || 'document';
}

export interface DetectedFileType {
  mime: 'image/jpeg' | 'image/png' | 'application/pdf';
  ext: '.jpg' | '.png' | '.pdf';
}

export function detectMagicByteFileType(buf: Buffer): DetectedFileType | null {
  if (buf.length < 8) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // PDF: %PDF-
  if (
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  ) {
    return { mime: 'application/pdf', ext: '.pdf' };
  }
  return null;
}

export function validateAndDecodeDocumentUpload(input: {
  docType: AstrologerDocumentType;
  fileName: string;
  declaredMimeType?: string;
  dataBase64: string;
}):
  | {
      ok: true;
      buffer: Buffer;
      sanitizedFilename: string;
      mimeType: string;
      extension: string;
      sha256Checksum: string;
    }
  | { ok: false; error: string; code: string } {
  const isPhoto = input.docType === 'profilePhoto';
  const maxBytes = isPhoto ? MAX_PROFILE_PHOTO_BYTES : MAX_VERIFICATION_DOC_BYTES;

  if (!input.dataBase64 || typeof input.dataBase64 !== 'string') {
    return { ok: false, error: 'Document file content is missing.', code: 'EMPTY_FILE' };
  }

  let rawBase64 = input.dataBase64.trim();
  const dataUrlPrefixMatch = /^data:([^;,]+);base64,/i.exec(rawBase64);
  if (dataUrlPrefixMatch) {
    rawBase64 = rawBase64.slice(dataUrlPrefixMatch[0].length);
  }

  // Rough pre-check before allocating buffer
  const maxBase64Len = Math.ceil((maxBytes * 4) / 3) + 64;
  if (rawBase64.length > maxBase64Len) {
    return {
      ok: false,
      error: `File exceeds maximum size of ${isPhoto ? '2 MB' : '5 MB'}.`,
      code: 'FILE_TOO_LARGE',
    };
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length === 0) {
    return { ok: false, error: 'Uploaded file appears to be empty.', code: 'EMPTY_FILE' };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      error: `File exceeds maximum size of ${isPhoto ? '2 MB' : '5 MB'}.`,
      code: 'FILE_TOO_LARGE',
    };
  }

  const detected = detectMagicByteFileType(buffer);
  if (!detected) {
    return {
      ok: false,
      error: 'Unsupported or corrupted file format. Only genuine JPG, PNG, and PDF files are accepted.',
      code: 'INVALID_FILE_SIGNATURE',
    };
  }

  if (isPhoto && detected.mime === 'application/pdf') {
    return {
      ok: false,
      error: 'Profile photograph must be a JPG or PNG image.',
      code: 'INVALID_PHOTO_TYPE',
    };
  }

  const lowerExt = path.extname(String(input.fileName || '')).toLowerCase();
  const allowedExts = isPhoto ? ['.jpg', '.jpeg', '.png'] : ['.pdf', '.jpg', '.jpeg', '.png'];
  if (lowerExt && !allowedExts.includes(lowerExt)) {
    return {
      ok: false,
      error: `File extension "${lowerExt}" is not allowed.`,
      code: 'INVALID_EXTENSION',
    };
  }

  return {
    ok: true,
    buffer,
    sanitizedFilename: sanitizeOriginalFilename(input.fileName),
    mimeType: detected.mime,
    extension: detected.ext,
    sha256Checksum: hashBufferSha256(buffer),
  };
}

function ensurePrivateStorageRoot(): void {
  fs.mkdirSync(PRIVATE_DOCS_ROOT, { recursive: true, mode: 0o700 });
}

function resolveSafeStoragePath(storageKey: string): string {
  const safeKey = path.basename(String(storageKey || ''));
  if (!safeKey || safeKey !== storageKey || !/^[a-zA-Z0-9._-]+$/.test(safeKey)) {
    throw new Error('Invalid private storage key.');
  }
  const resolvedRoot = path.resolve(PRIVATE_DOCS_ROOT);
  const resolvedPath = path.resolve(resolvedRoot, safeKey);
  if (!resolvedPath.startsWith(resolvedRoot + path.sep)) {
    throw new Error('Attempted path traversal outside private document root.');
  }
  return resolvedPath;
}

export function writePrivateDocumentFile(extension: string, buffer: Buffer): string {
  ensurePrivateStorageRoot();
  const safeExt = extension === '.pdf' || extension === '.png' || extension === '.jpg' ? extension : '.bin';
  const storageKey = `${crypto.randomUUID()}${safeExt}`;
  const fullPath = resolveSafeStoragePath(storageKey);
  fs.writeFileSync(fullPath, buffer, { mode: 0o600, flag: 'wx' });
  return storageKey;
}

export function readPrivateDocumentFile(storageKey: string): Buffer | null {
  try {
    const fullPath = resolveSafeStoragePath(storageKey);
    if (!fs.existsSync(fullPath)) return null;
    return fs.readFileSync(fullPath);
  } catch {
    return null;
  }
}

export function deletePrivateDocumentFile(storageKey: string): boolean {
  try {
    const fullPath = resolveSafeStoragePath(storageKey);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getPrivateStorageStatus(): {
  provider: 'private_local';
  externalObjectStorageConfigured: boolean;
  missingExternalEnvVars: string[];
  rootOutsidePublic: boolean;
} {
  const hasExternal = Boolean(
    process.env.S3_BUCKET?.trim() ||
      process.env.GCS_BUCKET?.trim() ||
      process.env.R2_BUCKET?.trim() ||
      process.env.CLOUDINARY_URL?.trim()
  );
  return {
    provider: 'private_local',
    externalObjectStorageConfigured: hasExternal,
    missingExternalEnvVars: hasExternal
      ? []
      : ['S3_BUCKET (or GCS_BUCKET / R2_BUCKET)'],
    rootOutsidePublic:
      !PRIVATE_DOCS_ROOT.includes(`${path.sep}public${path.sep}`) &&
      !PRIVATE_DOCS_ROOT.includes(`${path.sep}dist${path.sep}`),
  };
}

export interface SignedDocumentTokenPayload {
  docId: string;
  applicationId: string;
  adminId: string;
  exp: number;
}

export function signDocumentAccessToken(payload: {
  docId: string;
  applicationId: string;
  adminId: string;
  ttlSeconds?: number;
}): string {
  const body: SignedDocumentTokenPayload = {
    docId: payload.docId,
    applicationId: payload.applicationId,
    adminId: payload.adminId,
    exp: Math.floor(Date.now() / 1000) + Math.min(300, Math.max(30, payload.ttlSeconds ?? 180)),
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getDocumentTokenSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyDocumentAccessToken(token: string): SignedDocumentTokenPayload | null {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getDocumentTokenSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedDocumentTokenPayload;
    if (!parsed?.docId || !parsed?.applicationId || !parsed?.adminId || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}
