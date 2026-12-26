import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Info,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  Award,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';

const SPECIALTY_OPTIONS = [
  'Vedic Kundli',
  'KP Astrology',
  'Prashna (Horary)',
  'Career Transit',
  'Relationship Harmony',
  'Muhurata Timings',
  'Planetary Remedies',
  'Gemology Guidance',
  'Vastu Shastra',
  'Numerology',
  'Palmistry',
];

const LANGUAGE_OPTIONS = [
  'English',
  'Hindi',
  'Sanskrit',
  'Tamil',
  'Telugu',
  'Marathi',
  'Bengali',
  'Gujarati',
  'Punjabi',
];

const ID_DOC_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Other Government ID',
] as const;

const REQUIRED_DECLARATIONS = [
  {
    id: 'authentic_info',
    text: 'I confirm that all personal, contact, experience, and credential details provided in this application are true and accurate.',
  },
  {
    id: 'ethical_code',
    text: 'I pledge to follow AstroMilaan’s ethical practitioner code, avoiding fear-based, superstitious, or misleading predictions.',
  },
  {
    id: 'confidentiality',
    text: 'I agree to maintain strict privacy and confidentiality for all customer birth details, charts, chats, and consultation records.',
  },
  {
    id: 'verification_consent',
    text: 'I consent to administrative verification of my identity and astrological qualifications prior to profile activation.',
  },
  {
    id: 'no_external_solicitation',
    text: 'I agree not to solicit customers for off-platform payments or unverified remedial purchases during consultations.',
  },
];

type UploadKey = 'profilePhoto' | 'aadhaar' | 'pan' | 'certificate' | 'supporting';

interface PreviewFileState {
  file: File;
  name: string;
  sizeBytes: number;
  mimeType: string;
  previewUrl: string | null;
  progress: number;
  status: 'uploading' | 'ready' | 'error';
  serverDocId?: string;
}

function createUploadSessionToken(): string {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

const STEPS = [
  { id: 0, short: 'Personal', label: 'Personal & Contact', icon: User },
  { id: 1, short: 'Credentials', label: 'Professional Details', icon: Award },
  { id: 2, short: 'Verification', label: 'Document Uploads', icon: FileCheck2 },
  { id: 3, short: 'Consent', label: 'Declarations & Review', icon: ShieldCheck },
] as const;

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_DOC_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function maskIdValue(raw: string): string {
  const cleaned = raw.replace(/\s+/g, '');
  if (cleaned.length <= 4) return cleaned;
  return `${'•'.repeat(Math.max(4, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

interface UploadFieldProps {
  id: string;
  label: string;
  helperText: string;
  accept: string;
  required?: boolean;
  fileState: PreviewFileState | null;
  error?: string;
  isImageOnly?: boolean;
  onSelect: (file: File | null) => void;
  onRemove: () => void;
}

const PreviewUploadField: React.FC<UploadFieldProps> = ({
  id,
  label,
  helperText,
  accept,
  required,
  fileState,
  error,
  isImageOnly,
  onSelect,
  onRemove,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-[#3D2E1E]">
          {label} {required && <span className="text-rose-700">*</span>}
        </label>
        <span className="text-[11px] text-[#7A5B47]">
          {isImageOnly ? 'JPG / PNG · Max 2 MB' : 'PDF / JPG / PNG · Max 5 MB'}
        </span>
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          if (picked) onSelect(picked);
          e.target.value = '';
        }}
      />

      {!fileState ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`w-full rounded-xl border border-dashed px-4 py-4 flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26] ${
            error
              ? 'border-rose-400 bg-rose-50/70 hover:bg-rose-50'
              : 'border-[#DFC48F] bg-[#FFFDF9] hover:bg-[#FFF6DF]/70'
          }`}
        >
          <span className="w-9 h-9 rounded-lg bg-[#FFF3D1] border border-[#E6C57E] text-[#85420E] flex items-center justify-center shrink-0">
            <Upload className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block text-xs font-semibold text-[#5C3008]">
              Select file for preview
            </span>
            <span className="block text-[11px] text-[#7A5B47]">{helperText}</span>
          </div>
        </button>
      ) : (
        <div className="rounded-xl border border-[#DFC48F] bg-[#FFFDF9] p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            {fileState.previewUrl ? (
              <img
                src={fileState.previewUrl}
                alt={`Preview of ${label}`}
                className="w-12 h-12 rounded-lg object-cover border border-[#E6C57E] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-[#FFF3D1] border border-[#E6C57E] text-[#85420E] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#3D2E1E] truncate">
                {fileState.name}
              </p>
              <p className="text-[11px] text-[#7A5B47] tabular-nums">
                {formatBytes(fileState.sizeBytes)} ·{' '}
                {fileState.status === 'ready'
                  ? 'Uploaded securely'
                  : fileState.status === 'error'
                    ? 'Upload failed'
                    : `Uploading ${fileState.progress}%`}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFC48F] bg-white hover:bg-[#FFF6DF] text-[11px] font-semibold text-[#5C3008] cursor-pointer whitespace-nowrap"
                aria-label={`Replace ${label}`}
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">Replace</span>
              </button>
              <button
                type="button"
                onClick={onRemove}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 cursor-pointer whitespace-nowrap"
                aria-label={`Remove ${label}`}
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">Remove</span>
              </button>
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#F3E6CA] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                fileState.status === 'ready' ? 'bg-emerald-600' : 'bg-[#D99B26]'
              }`}
              style={{ width: `${fileState.progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-[11px] font-medium text-rose-700 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

export const AstrologerApplyView: React.FC = () => {
  const { navigateAstrologer, exitAstrologerPortal } = useApp();

  const [step, setStep] = useState<number>(0);

  // Section A — Personal & Contact
  const [fullName, setFullName] = useState('');
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');

  // Section B — Professional Credentials & Specialties
  const [yearsOfPractice, setYearsOfPractice] = useState('');
  const [chatRate, setChatRate] = useState('');
  const [audioRate, setAudioRate] = useState('');
  const [videoRate, setVideoRate] = useState('');
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [biography, setBiography] = useState('');

  // Section C — Verification & Credential Details
  const [idDocType, setIdDocType] = useState<(typeof ID_DOC_TYPES)[number] | ''>('');
  const [idDocNumber, setIdDocNumber] = useState('');
  const [showIdNumber, setShowIdNumber] = useState(false);
  const [institutionName, setInstitutionName] = useState('');

  // Real server-side private document uploads (session token kept in memory only, never localStorage)
  const uploadSessionTokenRef = useRef<string>(createUploadSessionToken());
  const [uploads, setUploads] = useState<Record<UploadKey, PreviewFileState | null>>({
    profilePhoto: null,
    aadhaar: null,
    pan: null,
    certificate: null,
    supporting: null,
  });
  const [uploadErrors, setUploadErrors] = useState<Partial<Record<UploadKey, string>>>({});
  const timersRef = useRef<number[]>([]);
  const previewUrlsRef = useRef<Set<string>>(new Set());

  // Section D — Declarations & Final Consent
  const [checkedDeclarations, setCheckedDeclarations] = useState<Record<string, boolean>>({});
  const [finalConsent, setFinalConsent] = useState(false);

  // Form errors & submission preview state
  const [stepErrors, setStepErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    const timers = timersRef.current;
    const urls = previewUrlsRef.current;
    return () => {
      timers.forEach((t) => window.clearInterval(t));
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const handleFileSelect = (key: UploadKey, file: File | null) => {
    if (!file) return;
    const isPhoto = key === 'profilePhoto';
    const allowed = isPhoto ? PHOTO_TYPES : DOC_TYPES;
    const maxBytes = isPhoto ? MAX_PHOTO_BYTES : MAX_DOC_BYTES;

    if (!allowed.includes(file.type)) {
      setUploadErrors((prev) => ({
        ...prev,
        [key]: isPhoto
          ? 'Unsupported file type. Upload a JPG, JPEG, or PNG image.'
          : 'Unsupported file type. Upload a PDF, JPG, JPEG, or PNG file.',
      }));
      return;
    }
    if (file.size > maxBytes) {
      setUploadErrors((prev) => ({
        ...prev,
        [key]: `File exceeds maximum size of ${isPhoto ? '2 MB' : '5 MB'}.`,
      }));
      return;
    }

    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    const existingUrl = uploads[key]?.previewUrl;
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
      previewUrlsRef.current.delete(existingUrl);
    }

    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    if (previewUrl) previewUrlsRef.current.add(previewUrl);

    setUploads((prev) => ({
      ...prev,
      [key]: {
        file,
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type,
        previewUrl,
        progress: 35,
        status: 'uploading',
      },
    }));

    void (async () => {
      try {
        const dataBase64 = await readFileAsBase64(file);
        setUploads((prev) => {
          const entry = prev[key];
          if (!entry || entry.file !== file) return prev;
          return { ...prev, [key]: { ...entry, progress: 70 } };
        });
        const res = await astrologerPortalApi.uploadApplicationDocument({
          docType: key,
          fileName: file.name,
          mimeType: file.type,
          dataBase64,
          uploadSessionToken: uploadSessionTokenRef.current,
        });
        setUploads((prev) => {
          const entry = prev[key];
          if (!entry || entry.file !== file) return prev;
          return {
            ...prev,
            [key]: {
              ...entry,
              progress: 100,
              status: 'ready',
              serverDocId: res.document.id,
            },
          };
        });
      } catch (err: any) {
        setUploads((prev) => {
          const entry = prev[key];
          if (!entry || entry.file !== file) return prev;
          return {
            ...prev,
            [key]: {
              ...entry,
              progress: 0,
              status: 'error',
            },
          };
        });
        setUploadErrors((prev) => ({
          ...prev,
          [key]: err?.message || 'Secure document upload failed. Please try again.',
        }));
      }
    })();
  };

  const handleFileRemove = (key: UploadKey) => {
    const existingUrl = uploads[key]?.previewUrl;
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
      previewUrlsRef.current.delete(existingUrl);
    }
    setUploads((prev) => ({ ...prev, [key]: null }));
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const toggleSpecialty = (item: string) => {
    setSpecialties((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleLanguage = (item: string) => {
    setLanguages((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const validateStep = (targetStep: number): string[] => {
    const errs: string[] = [];
    if (targetStep === 0) {
      if (!fullName.trim()) errs.push('Full Legal Name is required.');
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errs.push('Enter a valid email address.');
      }
      if (!mobile.trim() || mobile.replace(/\D/g, '').length < 10) {
        errs.push('Enter a valid mobile number (at least 10 digits).');
      }
      if (!uploads.profilePhoto || !uploads.profilePhoto.serverDocId) {
        errs.push('Please wait for your profile photograph upload to complete.');
      }
    }
    if (targetStep === 1) {
      const yrs = Number(yearsOfPractice);
      if (!yearsOfPractice.trim() || !Number.isFinite(yrs) || yrs < 1 || yrs > 60) {
        errs.push('Years of Practice must be between 1 and 60.');
      }
      if (
        !chatRate.trim() ||
        !audioRate.trim() ||
        !videoRate.trim() ||
        Number(chatRate) < 10 ||
        Number(audioRate) < 10 ||
        Number(videoRate) < 10
      ) {
        errs.push('Chat, Audio Call, and Video Call rates must each be at least ₹10/min.');
      }
      if (specialties.length === 0) {
        errs.push('Select at least one astrological specialty.');
      }
      if (languages.length === 0) {
        errs.push('Select at least one consultation language.');
      }
      if (biography.trim().length < 25) {
        errs.push('Provide a practitioner biography & approach (at least 25 characters).');
      }
    }
    if (targetStep === 2) {
      if (!idDocType) {
        errs.push('Select an identity verification document type.');
      }
      if (!idDocNumber.trim() || idDocNumber.trim().length < 6) {
        errs.push(`Enter a valid ${idDocType || 'identity document'} number (minimum 6 characters).`);
      }
      if (!uploads.aadhaar || !uploads.aadhaar.serverDocId) {
        errs.push('Please upload your Aadhaar Card document.');
      }
      if (!uploads.pan || !uploads.pan.serverDocId) {
        errs.push('Please upload your PAN Card document.');
      }
      if (!uploads.profilePhoto || !uploads.profilePhoto.serverDocId) {
        errs.push('Please upload your profile photograph.');
      }
    }
    if (targetStep === 3) {
      const allChecked = REQUIRED_DECLARATIONS.every((d) => Boolean(checkedDeclarations[d.id]));
      if (!allChecked) {
        errs.push('Please accept all 5 practitioner declarations.');
      }
      if (!finalConsent) {
        errs.push('Please confirm the final consent checkbox before submitting.');
      }
    }
    return errs;
  };

  const goNext = () => {
    const errs = validateStep(step);
    setStepErrors(errs);
    if (errs.length > 0) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goPrev = () => {
    setStepErrors([]);
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = [
      ...validateStep(0),
      ...validateStep(1),
      ...validateStep(2),
      ...validateStep(3),
    ];
    setStepErrors(errs);
    if (errs.length > 0) return;

    setIsSubmitting(true);
    void (async () => {
      try {
        const res = await astrologerPortalApi.submitApplication({
          fullName: fullName.trim(),
          professionalTitle: professionalTitle.trim() || 'Vedic Astrologer',
          email: email.trim(),
          mobile: mobile.trim(),
          yearsOfPractice: Number(yearsOfPractice),
          chatRatePerMinute: Number(chatRate),
          audioRatePerMinute: Number(audioRate),
          videoRatePerMinute: Number(videoRate),
          specialties,
          languages,
          biography: biography.trim(),
          idDocType,
          idDocNumber: idDocNumber.trim(),
          institutionName: institutionName.trim() || undefined,
          uploadSessionToken: uploadSessionTokenRef.current,
          documentIds: {
            profilePhoto: uploads.profilePhoto?.serverDocId,
            aadhaar: uploads.aadhaar?.serverDocId,
            pan: uploads.pan?.serverDocId,
            certificate: uploads.certificate?.serverDocId,
            supporting: uploads.supporting?.serverDocId,
          },
          declarationsAccepted: checkedDeclarations,
          finalConsent,
        });
        setSubmittedRef(res.application.applicationRef);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err: any) {
        const serverErrs = Array.isArray(err?.details) && err.details.length > 0
          ? err.details
          : [err?.message || 'Unable to submit application right now. Please try again.'];
        setStepErrors(serverErrs);
      } finally {
        setIsSubmitting(false);
      }
    })();
  };

  const progressPct = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-[#FAF3E3] text-[#29252A] flex flex-col selection:bg-[#FFF6DF] selection:text-[#85420E]">
      {/* Branded Top Header */}
      <header className="sticky top-0 z-30 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between border-b border-[#E8D0A3] bg-[#FFFDF9]/95 backdrop-blur-xs">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={ASSETS.astrologyLogo}
            onError={(e) => {
              (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
            }}
            alt="AstroMilaan Logo"
            className="h-9 w-auto object-contain shrink-0"
          />
          <div className="border-l border-[#E6CFA0] pl-3 hidden sm:block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#85420E] block leading-none">
              Astrologer Onboarding
            </span>
            <span className="text-[11px] text-[#7A5B47]">Practitioner Application</span>
          </div>
        </div>

        <button
          type="button"
          onClick={exitAstrologerPortal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6CFA0] bg-white hover:bg-[#FFF6DF] text-xs font-semibold text-[#5C3008] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Astrology Website</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-5">
        {/* Privacy & Verification Notice */}
        <div
          role="note"
          className="rounded-xl border border-[#DFC48F] bg-[#FFF6DF] px-4 py-3 text-xs text-[#5C3008] flex items-start gap-2.5"
        >
          <Info className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Confidential Verification:</strong> Uploaded identity documents are stored in restricted Admin-only private storage and are never published. Government ID numbers are encrypted and masked.
          </p>
        </div>

        {submittedRef ? (
          /* Section E — Live Submission Confirmation Screen */
          <section
            aria-label="Application Submission Confirmation"
            className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] shadow-sm p-6 sm:p-10 space-y-6"
          >
            <div className="text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Status: Pending Admin Review · Application Ref: {submittedRef}
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#5C3008]">
                Application Submitted Successfully
              </h1>
              <p className="text-xs sm:text-sm text-[#6B4A35] max-w-xl mx-auto leading-relaxed">
                Thank you, <strong>{fullName}</strong>. Your application and verification documents have been securely saved. Once our Admin Team verifies and approves your profile, your unique Astrologer Login ID and temporary password will be issued to <strong>{email}</strong>.
              </p>
            </div>

            <div className="rounded-xl bg-[#FAF3E3]/70 border border-[#E8D0A3] p-4 sm:p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6CFA0] pb-2.5">
                <span className="font-bold text-[#5C3008]">Preview Application Summary</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Pending Review
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[#4A3B2C]">
                <div>
                  <span className="block text-[11px] text-[#7A5B47]">Applicant</span>
                  <span className="font-semibold text-[#3D2E1E]">
                    {fullName} {professionalTitle ? `· ${professionalTitle}` : ''}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#7A5B47]">Contact</span>
                  <span className="font-semibold text-[#3D2E1E]">
                    {email} · {mobile}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#7A5B47]">Experience & Rates</span>
                  <span className="font-semibold text-[#3D2E1E] tabular-nums">
                    {yearsOfPractice} yrs · Chat ₹{chatRate}/m · Audio ₹{audioRate}/m · Video ₹{videoRate}/m
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#7A5B47]">Identity Document</span>
                  <span className="font-semibold text-[#3D2E1E] tabular-nums">
                    {idDocType} ({maskIdValue(idDocNumber)})
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-[11px] text-[#7A5B47]">Specialties ({specialties.length})</span>
                  <span className="font-semibold text-[#3D2E1E]">{specialties.join(' · ')}</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-300 bg-[#FFF6DF]/70 p-4 text-xs text-[#5C3008] flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                <strong>Important Preview Note:</strong> This confirmation is a frontend-only state and is <strong>not stored on a server</strong>. Once Admin review & backend integration are enabled in Phase 2, approved astrologers will receive login access after verification.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateAstrologer('/astrologer/login')}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs cursor-pointer transition-colors"
              >
                Preview Astrologer Login →
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef(null);
                  setStep(0);
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#DFC48F] bg-white hover:bg-[#FFF6DF] text-[#5C3008] font-semibold text-xs cursor-pointer transition-colors"
              >
                Edit Form Preview
              </button>
              <button
                type="button"
                onClick={exitAstrologerPortal}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-[#5C3008] font-semibold text-xs cursor-pointer transition-colors"
              >
                Return to Website
              </button>
            </div>
          </section>
        ) : (
          /* Step-Based Registration Form Card */
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] shadow-sm overflow-hidden">
            {/* Title & Progress Header */}
            <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-5 border-b border-[#EFE1C6] bg-gradient-to-br from-[#FFFDF9] to-[#FFF6DF]/70 space-y-5">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#85420E]">
                  Practitioner Registration · Step {step + 1} of {STEPS.length}
                </p>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#5C3008] tracking-tight">
                  Join as an AstroMilaan Astrologer
                </h1>
                <p className="text-xs sm:text-sm text-[#6B4A35] leading-relaxed">
                  Complete all sections below to preview the practitioner onboarding and credential verification flow.
                </p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-3">
                <div className="h-1.5 w-full rounded-full bg-[#EFE1C6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D99B26] to-[#FFC43D] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="Registration steps">
                  {STEPS.map((s) => {
                    const Icon = s.icon;
                    const isCurrent = step === s.id;
                    const isDone = step > s.id;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (s.id <= step) {
                              setStepErrors([]);
                              setStep(s.id);
                            }
                          }}
                          disabled={s.id > step}
                          className={`w-full rounded-xl px-3 py-2 flex items-center gap-2 text-left text-xs border transition-colors ${
                            isCurrent
                              ? 'bg-[#FFC43D] border-[#D99B26] text-[#29252A] font-bold cursor-default'
                              : isDone
                                ? 'bg-[#FFF6DF] border-[#E6C57E] text-[#5C3008] font-semibold cursor-pointer hover:bg-[#FFEEC0]'
                                : 'bg-white/70 border-[#EFE1C6] text-[#8A6D57] cursor-not-allowed'
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white/80 flex items-center justify-center shrink-0">
                            {isDone ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>
                          <span className="truncate">{s.short}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6" noValidate>
              {stepErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 space-y-1.5"
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Please review the following before continuing:</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {stepErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Section A — Personal & Contact */}
              {step === 0 && (
                <section aria-labelledby="section-a-heading" className="space-y-5">
                  <div className="border-b border-[#EFE1C6] pb-2">
                    <h2 id="section-a-heading" className="font-serif text-xl font-semibold text-[#5C3008]">
                      Section A — Personal & Contact
                    </h2>
                    <p className="text-xs text-[#7A5B47]">
                      Provide your legal identity, contact information, and a clear practitioner portrait.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="astro-legal-name" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Full Legal Name <span className="text-rose-700">*</span>
                      </label>
                      <input
                        id="astro-legal-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Acharya Ramanand Shastri"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="astro-title" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Professional Title / Honorific
                      </label>
                      <input
                        id="astro-title"
                        type="text"
                        value={professionalTitle}
                        onChange={(e) => setProfessionalTitle(e.target.value)}
                        placeholder="e.g. Senior Vedic Astrologer & Jyotish Acharya"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                      />
                    </div>

                    <div>
                      <label htmlFor="astro-email" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Email Address <span className="text-rose-700">*</span>
                      </label>
                      <input
                        id="astro-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@jyotish.example"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="astro-mobile" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Mobile Number <span className="text-rose-700">*</span>
                      </label>
                      <input
                        id="astro-mobile"
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50 tabular-nums"
                        required
                      />
                    </div>
                  </div>

                  <PreviewUploadField
                    id="astro-photo-a"
                    label="Profile Photograph Upload"
                    helperText="Clear front-facing portrait for your public astrologer profile"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    required
                    isImageOnly
                    fileState={uploads.profilePhoto}
                    error={uploadErrors.profilePhoto}
                    onSelect={(f) => handleFileSelect('profilePhoto', f)}
                    onRemove={() => handleFileRemove('profilePhoto')}
                  />
                </section>
              )}

              {/* Section B — Professional Credentials & Specialties */}
              {step === 1 && (
                <section aria-labelledby="section-b-heading" className="space-y-5">
                  <div className="border-b border-[#EFE1C6] pb-2">
                    <h2 id="section-b-heading" className="font-serif text-xl font-semibold text-[#5C3008]">
                      Section B — Professional Credentials & Specialties
                    </h2>
                    <p className="text-xs text-[#7A5B47]">
                      Configure your experience, consultation rates, areas of expertise, languages, and approach.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label htmlFor="astro-years" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Years of Practice <span className="text-rose-700">*</span>
                      </label>
                      <input
                        id="astro-years"
                        type="number"
                        min={1}
                        max={60}
                        value={yearsOfPractice}
                        onChange={(e) => setYearsOfPractice(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] tabular-nums focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="astro-chat-rate" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Chat Rate (₹/min) <span className="text-rose-700">*</span>
                      </label>
                      <input
                        id="astro-chat-rate"
                        type="number"
                        min={10}
                        max={500}
                        value={chatRate}
                        onChange={(e) => setChatRate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] tabular-nums focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="astro-audio-rate" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Audio Call Rate (₹/min) <span className="text-rose-700">*</span>
                      </label>
                      <input
                        id="astro-audio-rate"
                        type="number"
                        min={10}
                        max={500}
                        value={audioRate}
                        onChange={(e) => setAudioRate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] tabular-nums focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="astro-video-rate" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Video Call Rate (₹/min) <span className="text-rose-700">*</span>
                      </label>
                      <input
                        id="astro-video-rate"
                        type="number"
                        min={10}
                        max={500}
                        value={videoRate}
                        onChange={(e) => setVideoRate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] tabular-nums focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                        required
                      />
                    </div>
                  </div>

                  {/* 11 Specialties Multi-select */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#3D2E1E]">
                        Specialties (Select all that apply) <span className="text-rose-700">*</span>
                      </span>
                      <span className="text-[11px] text-[#7A5B47] tabular-nums">
                        {specialties.length} selected
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {SPECIALTY_OPTIONS.map((opt) => {
                        const active = specialties.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSpecialty(opt)}
                            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26] ${
                              active
                                ? 'bg-[#FFC43D] border-[#D99B26] text-[#29252A] font-semibold'
                                : 'bg-white border-[#E6CFA0] text-[#5C3008] hover:bg-[#FFF6DF]'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 9 Consultation Languages Multi-select */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#3D2E1E]">
                        Consultation Languages <span className="text-rose-700">*</span>
                      </span>
                      <span className="text-[11px] text-[#7A5B47] tabular-nums">
                        {languages.length} selected
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {LANGUAGE_OPTIONS.map((lang) => {
                        const active = languages.includes(lang);
                        return (
                          <button
                            key={lang}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleLanguage(lang)}
                            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B26] ${
                              active
                                ? 'bg-[#FFC43D] border-[#D99B26] text-[#29252A] font-semibold'
                                : 'bg-white border-[#E6CFA0] text-[#5C3008] hover:bg-[#FFF6DF]'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {lang}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="astro-bio" className="text-xs font-semibold text-[#3D2E1E]">
                        Practitioner Biography & Approach <span className="text-rose-700">*</span>
                      </label>
                      <span className="text-[11px] text-[#7A5B47] tabular-nums">
                        {biography.trim().length} chars
                      </span>
                    </div>
                    <textarea
                      id="astro-bio"
                      rows={4}
                      value={biography}
                      onChange={(e) => setBiography(e.target.value)}
                      placeholder="Share your lineage, astrological methodology, consultation philosophy, and how you guide seekers..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] leading-relaxed focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                      required
                    />
                  </div>
                </section>
              )}

              {/* Section C — Verification & Credential Details */}
              {step === 2 && (
                <section aria-labelledby="section-c-heading" className="space-y-5">
                  <div className="border-b border-[#EFE1C6] pb-2">
                    <h2 id="section-c-heading" className="font-serif text-xl font-semibold text-[#5C3008]">
                      Section C — Verification & Credential Details
                    </h2>
                    <p className="text-xs text-[#7A5B47]">
                      Provide identity document references and preview-only files. Files remain strictly in browser memory.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="astro-id-type" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Identity Verification Doc Type <span className="text-rose-700">*</span>
                      </label>
                      <select
                        id="astro-id-type"
                        value={idDocType}
                        onChange={(e) => setIdDocType(e.target.value as (typeof ID_DOC_TYPES)[number] | '')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                        required
                      >
                        <option value="">Select document type</option>
                        {ID_DOC_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="astro-id-number" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        Identity Document Number <span className="text-rose-700">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="astro-id-number"
                          type={showIdNumber ? 'text' : 'password'}
                          value={idDocNumber}
                          onChange={(e) => setIdDocNumber(e.target.value)}
                          placeholder="Enter document number"
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] tabular-nums focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                          autoComplete="off"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowIdNumber((v) => !v)}
                          aria-label={showIdNumber ? 'Mask document number' : 'Reveal document number'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5B47] hover:text-[#5C3008] cursor-pointer"
                        >
                          {showIdNumber ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {idDocNumber.trim() && (
                        <p className="text-[11px] text-[#7A5B47] mt-1 tabular-nums">
                          Masked preview: <strong>{maskIdValue(idDocNumber)}</strong>
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="astro-institution" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                        University / Institution Name
                      </label>
                      <input
                        id="astro-institution"
                        type="text"
                        value={institutionName}
                        onChange={(e) => setInstitutionName(e.target.value)}
                        placeholder="e.g. Banaras Hindu University / ICAS / Traditional Gurukul"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <PreviewUploadField
                      id="astro-upload-aadhaar"
                      label="Aadhaar Upload"
                      helperText="Front/back scan or e-Aadhaar copy"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      required
                      fileState={uploads.aadhaar}
                      error={uploadErrors.aadhaar}
                      onSelect={(f) => handleFileSelect('aadhaar', f)}
                      onRemove={() => handleFileRemove('aadhaar')}
                    />

                    <PreviewUploadField
                      id="astro-upload-pan"
                      label="PAN Card Upload"
                      helperText="Clear image or PDF of your PAN Card"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      required
                      fileState={uploads.pan}
                      error={uploadErrors.pan}
                      onSelect={(f) => handleFileSelect('pan', f)}
                      onRemove={() => handleFileRemove('pan')}
                    />

                    <PreviewUploadField
                      id="astro-upload-certificate"
                      label="Astrologer Certificate Upload (Optional)"
                      helperText="Jyotish Acharya, KP Diploma, or lineage certificate"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      fileState={uploads.certificate}
                      error={uploadErrors.certificate}
                      onSelect={(f) => handleFileSelect('certificate', f)}
                      onRemove={() => handleFileRemove('certificate')}
                    />

                    <PreviewUploadField
                      id="astro-upload-supporting"
                      label="Additional Supporting Documents (Optional)"
                      helperText="Awards, publications, or references"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      fileState={uploads.supporting}
                      error={uploadErrors.supporting}
                      onSelect={(f) => handleFileSelect('supporting', f)}
                      onRemove={() => handleFileRemove('supporting')}
                    />
                  </div>

                  {!uploads.profilePhoto && (
                    <PreviewUploadField
                      id="astro-photo-c"
                      label="Profile Photograph Upload"
                      helperText="Required if not already selected in Section A"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      required
                      isImageOnly
                      fileState={uploads.profilePhoto}
                      error={uploadErrors.profilePhoto}
                      onSelect={(f) => handleFileSelect('profilePhoto', f)}
                      onRemove={() => handleFileRemove('profilePhoto')}
                    />
                  )}
                </section>
              )}

              {/* Section D — Declaration & Consent */}
              {step === 3 && (
                <section aria-labelledby="section-d-heading" className="space-y-5">
                  <div className="border-b border-[#EFE1C6] pb-2">
                    <h2 id="section-d-heading" className="font-serif text-xl font-semibold text-[#5C3008]">
                      Section D — Declaration & Consent
                    </h2>
                    <p className="text-xs text-[#7A5B47]">
                      Review your application details and confirm all 5 practitioner declarations plus final consent.
                    </p>
                  </div>

                  {/* Compact Review Summary */}
                  <div className="rounded-xl bg-[#FAF3E3]/70 border border-[#E8D0A3] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[11px] text-[#7A5B47] block">Full Legal Name</span>
                      <span className="font-semibold text-[#3D2E1E]">{fullName || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#7A5B47] block">Email & Mobile</span>
                      <span className="font-semibold text-[#3D2E1E]">
                        {email || '—'} · {mobile || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#7A5B47] block">Rates & Experience</span>
                      <span className="font-semibold text-[#3D2E1E] tabular-nums">
                        {yearsOfPractice} yrs · Chat ₹{chatRate} · Audio ₹{audioRate} · Video ₹{videoRate}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#7A5B47] block">ID Preview</span>
                      <span className="font-semibold text-[#3D2E1E] tabular-nums">
                        {idDocType} · {idDocNumber ? maskIdValue(idDocNumber) : '—'}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[11px] text-[#7A5B47] block">Attached Preview Files</span>
                      <span className="font-semibold text-[#3D2E1E]">
                        {[
                          uploads.profilePhoto ? 'Profile Photo' : null,
                          uploads.aadhaar ? 'Aadhaar' : null,
                          uploads.pan ? 'PAN Card' : null,
                          uploads.certificate ? 'Certificate' : null,
                          uploads.supporting ? 'Supporting Doc' : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'None'}
                      </span>
                    </div>
                  </div>

                  {/* 5 Required Declarations */}
                  <div className="space-y-2.5">
                    {REQUIRED_DECLARATIONS.map((decl, index) => (
                      <label
                        key={decl.id}
                        className="flex items-start gap-3 p-3.5 rounded-xl border border-[#EFE1C6] bg-white hover:bg-[#FFFDF9] cursor-pointer text-xs text-[#3D2E1E] leading-relaxed"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(checkedDeclarations[decl.id])}
                          onChange={(e) =>
                            setCheckedDeclarations((prev) => ({
                              ...prev,
                              [decl.id]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 rounded border-[#D99B26] text-[#85420E] focus:ring-[#D99B26]"
                        />
                        <span>
                          <strong className="text-[#5C3008]">{index + 1}.</strong> {decl.text}
                        </span>
                      </label>
                    ))}
                  </div>

                  {/* Final Consent Checkbox */}
                  <label className="flex items-start gap-3 p-4 rounded-xl border border-[#D99B26] bg-[#FFF6DF] cursor-pointer text-xs font-semibold text-[#5C3008] leading-relaxed">
                    <input
                      type="checkbox"
                      checked={finalConsent}
                      onChange={(e) => setFinalConsent(e.target.checked)}
                      className="mt-0.5 rounded border-[#85420E] text-[#85420E] focus:ring-[#D99B26]"
                    />
                    <span>
                      Final Consent: I have reviewed all entries above and submit this Astrologer Application preview for administrative review consideration. I understand this Phase 1 form does not send or store data on a server.
                    </span>
                  </label>
                </section>
              )}

              {/* Navigation Footer */}
              <div className="pt-4 border-t border-[#EFE1C6] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                  {step > 0 ? (
                    <button
                      type="button"
                      onClick={goPrev}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DFC48F] bg-white hover:bg-[#FFF6DF] text-xs font-semibold text-[#5C3008] cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Previous</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigateAstrologer('/astrologer/login')}
                      className="text-xs text-[#6B4A35] hover:text-[#5C3008] cursor-pointer whitespace-nowrap"
                    >
                      Already registered? <strong>Astrologer Login</strong>
                    </button>
                  )}
                </div>

                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={goNext}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs cursor-pointer transition-colors shadow-2xs whitespace-nowrap"
                  >
                    <span>Continue to {STEPS[step + 1].short}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#5C3008] hover:bg-[#472506] text-[#FFFDF9] font-bold text-xs cursor-pointer transition-colors disabled:opacity-60 shadow-xs whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-[#FFFDF9] border-t-transparent rounded-full animate-spin" />
                        <span>Preparing Preview...</span>
                      </>
                    ) : (
                      <span>Submit Astrologer Application</span>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>

      <footer className="py-5 text-center text-xs text-[#7A5B47] border-t border-[#E8D0A3] bg-[#FFFDF9]">
        <span>AstroMilaan Astrologer Onboarding · Phase 1 Frontend UI Preview</span>
      </footer>
    </div>
  );
};
