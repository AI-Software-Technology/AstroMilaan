/**
 * ASTRO MILAAN — Frontend API Client for Astrologer Onboarding, Auth, Admin Review & Portal
 *
 * Security invariants:
 * - Always sends `credentials: 'include'` and `X-Requested-With: AstroMilaan` (CSRF protection).
 * - Never stores passwords, OTPs, reset tokens, documents, or session tokens in localStorage/sessionStorage.
 */

const JSON_HEADERS: HeadersInit = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'AstroMilaan',
};

async function apiJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      'X-Requested-With': 'AstroMilaan',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
      details?: string[];
    };
    err.status = res.status;
    err.code = data?.code;
    err.details = data?.details;
    throw err;
  }
  return data as T;
}

export interface UploadedAstrologerDocumentMeta {
  id: string;
  docType: 'profilePhoto' | 'aadhaar' | 'pan' | 'certificate' | 'supporting';
  originalFilename: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  sha256Checksum: string;
  storageProvider: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  rejectionReason: string | null;
  reviewerRemarks: string | null;
  verifiedByAdminEmail: string | null;
  verifiedAt: string | null;
  uploadedAt: string;
}

export interface AdminAstrologerApplication {
  id: string;
  applicationRef: string;
  fullName: string;
  professionalTitle: string;
  email: string;
  mobileNumber: string;
  yearsOfPractice: number;
  chatRatePerMinute: number;
  audioRatePerMinute: number;
  videoRatePerMinute: number;
  specialties: string[];
  languages: string[];
  biography: string;
  idDocType: string;
  idNumberMasked: string;
  idNumberLast4: string;
  institutionName: string | null;
  profilePhotoDocId: string | null;
  aadhaarDocId: string | null;
  panDocId: string | null;
  certificateDocId: string | null;
  supportingDocId: string | null;
  declarationsAccepted: Record<string, boolean>;
  finalConsentAccepted: boolean;
  consentVersion: string;
  consentTimestamp: string;
  status: 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  reviewNotes: string | null;
  reviewedByAdminEmail: string | null;
  reviewedAt: string | null;
  approvedAt: string | null;
  approvedAstrologerId: string | null;
  approvedLoginId: string | null;
  credentialEmailStatus: 'NOT_APPLICABLE' | 'PENDING' | 'SENT' | 'FAILED' | 'RETRY_PENDING';
  credentialEmailAttempts: number;
  credentialEmailLastAttemptAt: string | null;
  credentialEmailSentAt: string | null;
  credentialEmailMessageRef: string | null;
  credentialEmailErrorCategory: string | null;
  rejectionEmailStatus: string;
  rejectionEmailSentAt: string | null;
  accountStatus: string | null;
  loginStatus: string | null;
  lastLoginAt: string | null;
  mustChangePassword: boolean | null;
  submittedAt: string;
  updatedAt: string;
  documents: UploadedAstrologerDocumentMeta[];
}

export interface AuthenticatedAstrologerAccount {
  accountId: string;
  loginId: string;
  astrologerId: string;
  email: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  approvedAt: string;
  profile: {
    id: string;
    name: string;
    title: string;
    photoUrl: string;
    experienceYears: number;
    rating: number;
    reviewsCount: number;
    consultationsCount: number;
    totalConsultationMinutes: number;
    specialties: string[];
    languages: string[];
    qualifications: string[];
    chatRatePerMinute: number;
    audioRatePerMinute: number;
    videoRatePerMinute: number;
    bio: string;
    isOnline: boolean;
    availabilityStatus: 'online' | 'busy' | 'offline';
    status: string;
    visibility: string;
    verificationBadge: string;
    availableSlots: string[];
  } | null;
}

export interface AstrologerProviderStatus {
  email: {
    configured: boolean;
    provider: 'gmail_smtp' | 'none';
    missingEnvVars: string[];
  };
  storage: {
    provider: 'private_local';
    externalObjectStorageConfigured: boolean;
    missingExternalEnvVars: string[];
    rootOutsidePublic: boolean;
  };
}

export const astrologerPortalApi = {
  // ---- Public Onboarding APIs ----
  async uploadApplicationDocument(payload: {
    docType: UploadedAstrologerDocumentMeta['docType'];
    fileName: string;
    mimeType: string;
    dataBase64: string;
    uploadSessionToken: string;
  }) {
    return apiJson<{ success: boolean; document: UploadedAstrologerDocumentMeta }>(
      '/api/astrologers/apply/documents',
      { method: 'POST', body: JSON.stringify(payload) }
    );
  },

  async submitApplication(payload: Record<string, unknown>) {
    return apiJson<{
      success: boolean;
      message: string;
      application: {
        id: string;
        applicationRef: string;
        status: string;
        submittedAt: string;
        fullName: string;
        email: string;
      };
    }>('/api/astrologers/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async checkApplicationStatus(payload: { applicationRef: string; email?: string; mobile?: string }) {
    return apiJson<{
      applicationRef: string;
      status: string;
      submittedAt: string;
      reviewedAt: string | null;
      rejectionReason: string | null;
      loginPortalReady: boolean;
    }>('/api/astrologers/apply/status', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ---- Dedicated Astrologer Auth APIs ----
  async login(payload: { loginId: string; password: string; rememberMe?: boolean }) {
    return apiJson<{
      success: boolean;
      mustChangePassword: boolean;
      astrologer: AuthenticatedAstrologerAccount;
    }>('/api/astrologer/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async me() {
    return apiJson<{ authenticated: boolean; astrologer: AuthenticatedAstrologerAccount }>(
      '/api/astrologer/auth/me'
    );
  },

  async logout() {
    return apiJson<{ success: boolean }>('/api/astrologer/auth/logout', { method: 'POST' });
  },

  async changePassword(payload: { currentPassword: string; newPassword: string; confirmPassword: string }) {
    return apiJson<{ success: boolean; message: string; astrologer: AuthenticatedAstrologerAccount }>(
      '/api/astrologer/auth/change-password',
      { method: 'POST', body: JSON.stringify(payload) }
    );
  },

  async forgotPassword(identifier: string) {
    return apiJson<{ success: boolean; message: string }>('/api/astrologer/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  async resetPassword(payload: { token: string; newPassword: string; confirmPassword: string }) {
    return apiJson<{ success: boolean; message: string }>('/api/astrologer/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ---- Authenticated Astrologer Portal APIs ----
  async getDashboard() {
    return apiJson<{
      astrologer: AuthenticatedAstrologerAccount;
      metrics: {
        pendingRequests: number;
        scheduledConsultations: number;
        activeConsultations: number;
        completedConsultations: number;
        totalConsultations: number;
        liveSessionsCount: number;
        grossConsultationValue: number;
        estimatedPractitionerShare: number;
        platformCommissionPercent: number;
        rating: number;
        reviewsCount: number;
        payoutGatewayConnected: boolean;
      };
      recentConsultations: Array<{
        id: string;
        customerName: string;
        type: string;
        scheduledDate: string;
        scheduledTimeSlot: string;
        durationMinutes: number;
        status: string;
        fee: number;
        createdAt: string;
      }>;
      recentActivity: Array<{
        id: string;
        eventType: string;
        summary: string;
        createdAt: string;
      }>;
    }>('/api/astrologer/portal/dashboard');
  },

  async getConsultations(status?: string) {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    return apiJson<{ consultations: any[] }>(`/api/astrologer/portal/consultations${qs}`);
  },

  async updateConsultationStatus(id: string, status: string) {
    return apiJson<{ success: boolean; status: string }>(
      `/api/astrologer/portal/consultations/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
  },

  async getLiveSessions() {
    return apiJson<{ sessions: any[]; streamingConnected: boolean }>(
      '/api/astrologer/portal/live-sessions'
    );
  },

  async createLiveSession(payload: { title: string; topic: string; scheduledTime: string }) {
    return apiJson<{ success: boolean; session: any }>('/api/astrologer/portal/live-sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateAvailability(payload: { isOnline?: boolean; availableSlots?: string[] }) {
    return apiJson<{ success: boolean; astrologer: AuthenticatedAstrologerAccount }>(
      '/api/astrologer/portal/availability',
      { method: 'PATCH', body: JSON.stringify(payload) }
    );
  },

  async updateProfile(payload: { bio?: string; specialties?: string[]; languages?: string[] }) {
    return apiJson<{ success: boolean; message: string; astrologer: AuthenticatedAstrologerAccount }>(
      '/api/astrologer/portal/profile',
      { method: 'PATCH', body: JSON.stringify(payload) }
    );
  },

  async getEarnings() {
    return apiJson<{
      summary: {
        totalGross: number;
        totalPlatformFee: number;
        totalNetEarnings: number;
        completedCount: number;
        platformSplitPercent: number;
        practitionerSplitPercent: number;
        payoutGatewayConnected: boolean;
      };
      records: any[];
    }>('/api/astrologer/portal/earnings');
  },

  async getNotifications() {
    return apiJson<{
      notifications: Array<{
        id: string;
        eventType: string;
        summary: string;
        actorRole: string;
        createdAt: string;
      }>;
    }>('/api/astrologer/portal/notifications');
  },

  // ---- Admin Review & Approval APIs ----
  async adminListApplications(params: {
    status?: string;
    search?: string;
    specialty?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const q = new URLSearchParams();
    if (params.status) q.set('status', params.status);
    if (params.search) q.set('search', params.search);
    if (params.specialty) q.set('specialty', params.specialty);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return apiJson<{
      applications: AdminAstrologerApplication[];
      counts: { pending: number; approved: number; rejected: number; all: number };
      pagination: { page: number; limit: number; total: number; totalPages: number };
      providerStatus: AstrologerProviderStatus;
    }>(`/api/admin/astrology/applications?${q.toString()}`, { headers: JSON_HEADERS });
  },

  async adminGetApplication(id: string) {
    return apiJson<{
      application: AdminAstrologerApplication;
      auditLogs: Array<{
        id: string;
        eventType: string;
        actorRole: string;
        actorEmail: string | null;
        summary: string;
        metadata: Record<string, unknown> | null;
        createdAt: string;
      }>;
      providerStatus: AstrologerProviderStatus;
    }>(`/api/admin/astrology/applications/${encodeURIComponent(id)}`);
  },

  async adminGetDocumentAccessUrl(applicationId: string, docId: string) {
    return apiJson<{
      url: string;
      mimeType: string;
      originalFilename: string;
      expiresInSeconds: number;
    }>(
      `/api/admin/astrology/applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(docId)}/access`
    );
  },

  async adminVerifyDocument(
    applicationId: string,
    docId: string,
    payload: { status: 'VERIFIED' | 'REJECTED'; rejectionReason?: string; remarks?: string }
  ) {
    return apiJson<{ success: boolean; document: UploadedAstrologerDocumentMeta }>(
      `/api/admin/astrology/applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(docId)}`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    );
  },

  async adminApproveApplication(applicationId: string, reviewNotes?: string) {
    return apiJson<{
      success: boolean;
      alreadyApproved: boolean;
      application: AdminAstrologerApplication;
      emailDelivery: { status: string; errorCategory?: string | null; message?: string };
    }>(`/api/admin/astrology/applications/${encodeURIComponent(applicationId)}/approve`, {
      method: 'POST',
      body: JSON.stringify({ reviewNotes }),
    });
  },

  async adminRejectApplication(applicationId: string, rejectionReason: string, reviewNotes?: string) {
    return apiJson<{
      success: boolean;
      application: AdminAstrologerApplication;
      emailSent: boolean;
    }>(`/api/admin/astrology/applications/${encodeURIComponent(applicationId)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ rejectionReason, reviewNotes }),
    });
  },

  async adminRetryCredentialEmail(applicationId: string) {
    return apiJson<{
      success: boolean;
      status: 'SENT' | 'FAILED';
      errorCategory?: string | null;
      message: string;
    }>(`/api/admin/astrology/applications/${encodeURIComponent(applicationId)}/retry-email`, {
      method: 'POST',
    });
  },

  async adminUpdatePractitionerAccountStatus(
    astrologerId: string,
    accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DISABLED'
  ) {
    return apiJson<{ success: boolean; accountStatus: string }>(
      `/api/admin/astrology/practitioners/${encodeURIComponent(astrologerId)}/status`,
      { method: 'PATCH', body: JSON.stringify({ accountStatus }) }
    );
  },
};
