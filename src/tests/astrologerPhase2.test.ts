import { describe, it, expect } from 'vitest';
import {
  decryptSensitiveValue,
  deletePrivateDocumentFile,
  encryptSensitiveValue,
  generateTemporaryPassword,
  getPrivateStorageStatus,
  hashAstrologerPassword,
  maskSensitiveIdNumber,
  readPrivateDocumentFile,
  signDocumentAccessToken,
  validateAndDecodeDocumentUpload,
  validatePasswordStrength,
  verifyAstrologerPassword,
  verifyDocumentAccessToken,
  writePrivateDocumentFile,
} from '../../server/services/astrologerSecurity';
import { getAstrologerEmailProviderStatus } from '../../server/services/astrologerEmailService';

const MINIMAL_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const MINIMAL_PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n', 'utf8');

describe('Astrologer Phase 2 — Security, Storage & Email Provider Honesty', () => {
  it('hashes and verifies astrologer passwords via scrypt + timingSafeEqual', () => {
    const tempPwd = generateTemporaryPassword(14);
    expect(validatePasswordStrength(tempPwd)).toBeNull();
    const { hash, salt } = hashAstrologerPassword(tempPwd);
    expect(hash).not.toBe(tempPwd);
    expect(verifyAstrologerPassword(tempPwd, hash, salt)).toBe(true);
    expect(verifyAstrologerPassword(`${tempPwd}!`, hash, salt)).toBe(false);
  });

  it('enforces strong password rules', () => {
    expect(validatePasswordStrength('short')).not.toBeNull();
    expect(validatePasswordStrength('alllowercase1!')).not.toBeNull();
    expect(validatePasswordStrength('NoSpecialChar1')).not.toBeNull();
    expect(validatePasswordStrength('ValidPass1!')).toBeNull();
  });

  it('encrypts, decrypts, and masks sensitive ID numbers safely', () => {
    const sampleId = 'ABCDE1234F';
    const masked = maskSensitiveIdNumber(sampleId);
    expect(masked.last4).toBe('234F');
    expect(masked.masked).not.toContain('ABCDE');
    const enc = encryptSensitiveValue(sampleId);
    expect(enc).not.toContain(sampleId);
    expect(decryptSensitiveValue(enc)).toBe(sampleId);
  });

  it('rejects fake/corrupted files and PDFs uploaded as profile photos via magic-byte checks', () => {
    const fakeImg = validateAndDecodeDocumentUpload({
      docType: 'aadhaar',
      fileName: 'aadhaar.jpg',
      dataBase64: Buffer.from('not-an-image-script').toString('base64'),
    });
    expect(fakeImg.ok).toBe(false);

    const pdfAsPhoto = validateAndDecodeDocumentUpload({
      docType: 'profilePhoto',
      fileName: 'photo.pdf',
      dataBase64: MINIMAL_PDF.toString('base64'),
    });
    expect(pdfAsPhoto.ok).toBe(false);

    const validPng = validateAndDecodeDocumentUpload({
      docType: 'profilePhoto',
      fileName: 'portrait.png',
      dataBase64: MINIMAL_PNG.toString('base64'),
    });
    expect(validPng.ok).toBe(true);
  });

  it('stores private documents outside public/ and dist/ and blocks path traversal', () => {
    const status = getPrivateStorageStatus();
    expect(status.rootOutsidePublic).toBe(true);

    const key = writePrivateDocumentFile('.pdf', MINIMAL_PDF);
    expect(readPrivateDocumentFile(key)?.equals(MINIMAL_PDF)).toBe(true);
    expect(readPrivateDocumentFile('../package.json')).toBeNull();
    expect(deletePrivateDocumentFile(key)).toBe(true);
  });

  it('signs and verifies short-lived document access tokens bound to adminId', () => {
    const token = signDocumentAccessToken({
      docId: 'adoc_123',
      applicationId: 'aapp_456',
      adminId: 'adm_789',
      ttlSeconds: 120,
    });
    const decoded = verifyDocumentAccessToken(token);
    expect(decoded?.docId).toBe('adoc_123');
    expect(decoded?.adminId).toBe('adm_789');
    expect(verifyDocumentAccessToken(`${token}tampered`)).toBeNull();
  });

  it('honestly reports missing Gmail SMTP email credentials instead of faking delivery', () => {
    const status = getAstrologerEmailProviderStatus({});
    expect(status.configured).toBe(false);
    expect(status.provider).toBe('none');
    expect(status.missingEnvVars).toContain('SMTP_HOST');
    expect(status.missingEnvVars).toContain('SMTP_PORT');
    expect(status.missingEnvVars).toContain('SMTP_USER');
    expect(status.missingEnvVars).toContain('SMTP_PASS');
    expect(status.missingEnvVars).toContain('SMTP_FROM');
  });
});
