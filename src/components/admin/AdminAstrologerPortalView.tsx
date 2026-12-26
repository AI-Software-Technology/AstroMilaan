import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  GraduationCap,
  History,
  Mail,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import {
  astrologerPortalApi,
  type AdminAstrologerApplication,
  type AstrologerProviderStatus,
  type UploadedAstrologerDocumentMeta,
} from '../../services/astrologerPortalApi';
import { Astrologer } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

type TabFilter = 'pending_review' | 'approved' | 'rejected' | 'all';

const DOC_LABELS: Record<UploadedAstrologerDocumentMeta['docType'], string> = {
  profilePhoto: 'Profile Photograph',
  aadhaar: 'Aadhaar Card',
  pan: 'PAN Card',
  certificate: 'Astrology Certificate',
  supporting: 'Supporting Document',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export const AdminAstrologerPortalView: React.FC = () => {
  const [filter, setFilter] = useState<TabFilter>('pending_review');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [applications, setApplications] = useState<AdminAstrologerApplication[]>([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, all: 0 });
  const [totalPages, setTotalPages] = useState(1);
  const [providerStatus, setProviderStatus] = useState<AstrologerProviderStatus | null>(null);
  const [legacyPractitioners, setLegacyPractitioners] = useState<Astrologer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [banner, setBanner] = useState<{ tone: 'success' | 'error' | 'warning'; text: string } | null>(null);

  // Selected application detail drawer
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<AdminAstrologerApplication | null>(null);
  const [selectedAudit, setSelectedAudit] = useState<
    Array<{ id: string; eventType: string; actorRole: string; actorEmail: string | null; summary: string; createdAt: string }>
  >([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Action modals (NO alert/prompt)
  const [approveModalApp, setApproveModalApp] = useState<AdminAstrologerApplication | null>(null);
  const [approveNotes, setApproveNotes] = useState('');
  const [rejectModalApp, setRejectModalApp] = useState<AdminAstrologerApplication | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectNotes, setRejectNotes] = useState('');
  const [docRejectTarget, setDocRejectTarget] = useState<{ appId: string; doc: UploadedAstrologerDocumentMeta } | null>(null);
  const [docRejectReason, setDocRejectReason] = useState('');
  const [docRemarks, setDocRemarks] = useState('');
  const [docPreviewModal, setDocPreviewModal] = useState<{ url: string; mimeType: string; filename: string } | null>(null);
  const [rateModalTarget, setRateModalTarget] = useState<{
    id: string;
    name: string;
    chat: number;
    audio: number;
    video: number;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const showToast = (tone: 'success' | 'error' | 'warning', text: string) => {
    setBanner({ tone, text });
    window.setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 6000);
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const statusParam =
        filter === 'all'
          ? 'ALL'
          : filter === 'pending_review'
            ? 'PENDING_REVIEW'
            : filter.toUpperCase();

      const [appRes, astroRes] = await Promise.all([
        astrologerPortalApi.adminListApplications({
          status: statusParam,
          search: debouncedSearch || undefined,
          page,
          limit: 20,
        }),
        filter === 'approved' || filter === 'all'
          ? apiService.adminGetAstrologers({
              status: filter === 'approved' ? 'approved' : undefined,
              search: debouncedSearch || undefined,
            })
          : Promise.resolve({ astrologers: [] }),
      ]);

      setApplications(appRes.applications);
      setCounts(appRes.counts);
      setTotalPages(appRes.pagination.totalPages);
      setProviderStatus(appRes.providerStatus);

      // Show existing pre-seeded practitioners that aren't already represented by an onboarding application
      const linkedAstroIds = new Set(
        appRes.applications.map((a) => a.approvedAstrologerId).filter(Boolean)
      );
      setLegacyPractitioners(
        (astroRes.astrologers || []).filter((a: any) => !linkedAstroIds.has(a.id))
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load astrologer applications.');
    } finally {
      setIsLoading(false);
    }
  }, [filter, debouncedSearch, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openApplicationDetail = async (appId: string) => {
    setSelectedAppId(appId);
    setIsLoadingDetail(true);
    try {
      const detail = await astrologerPortalApi.adminGetApplication(appId);
      setSelectedApp(detail.application);
      setSelectedAudit(detail.auditLogs);
      setProviderStatus(detail.providerStatus);
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to load application details.');
      setSelectedAppId(null);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const refreshSelectedIfOpen = async (appId: string) => {
    if (selectedAppId === appId) {
      const detail = await astrologerPortalApi.adminGetApplication(appId);
      setSelectedApp(detail.application);
      setSelectedAudit(detail.auditLogs);
    }
  };

  const handleOpenDocument = async (appId: string, doc: UploadedAstrologerDocumentMeta) => {
    try {
      const access = await astrologerPortalApi.adminGetDocumentAccessUrl(appId, doc.id);
      setDocPreviewModal({
        url: access.url,
        mimeType: access.mimeType,
        filename: access.originalFilename,
      });
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to open verification document.');
    }
  };

  const handleVerifyDocument = async (appId: string, docId: string) => {
    setIsBusy(true);
    try {
      await astrologerPortalApi.adminVerifyDocument(appId, docId, { status: 'VERIFIED' });
      showToast('success', 'Document marked as VERIFIED.');
      await Promise.all([refreshSelectedIfOpen(appId), loadData()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to verify document.');
    } finally {
      setIsBusy(false);
    }
  };

  const submitDocRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docRejectTarget) return;
    if (docRejectReason.trim().length < 4) {
      showToast('error', 'Please enter a rejection reason (minimum 4 characters).');
      return;
    }
    setIsBusy(true);
    try {
      await astrologerPortalApi.adminVerifyDocument(docRejectTarget.appId, docRejectTarget.doc.id, {
        status: 'REJECTED',
        rejectionReason: docRejectReason.trim(),
        remarks: docRemarks.trim() || undefined,
      });
      showToast('warning', `${DOC_LABELS[docRejectTarget.doc.docType]} marked as REJECTED.`);
      const appId = docRejectTarget.appId;
      setDocRejectTarget(null);
      setDocRejectReason('');
      setDocRemarks('');
      await Promise.all([refreshSelectedIfOpen(appId), loadData()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reject document.');
    } finally {
      setIsBusy(false);
    }
  };

  const confirmApproveApplication = async () => {
    if (!approveModalApp) return;
    setIsBusy(true);
    try {
      const res = await astrologerPortalApi.adminApproveApplication(
        approveModalApp.id,
        approveNotes.trim() || undefined
      );
      if (res.emailDelivery.status === 'SENT') {
        showToast(
          'success',
          `Approved! Login ID ${res.application.approvedLoginId} created and credentials emailed.`
        );
      } else {
        showToast(
          'warning',
          `Approved (Login ID ${res.application.approvedLoginId}), but email delivery failed: ${res.emailDelivery.message || res.emailDelivery.errorCategory}.`
        );
      }
      const appId = approveModalApp.id;
      setApproveModalApp(null);
      setApproveNotes('');
      await Promise.all([refreshSelectedIfOpen(appId), loadData()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Approval failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const confirmRejectApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalApp) return;
    if (rejectReason.trim().length < 5) {
      showToast('error', 'Please provide a clear rejection reason (minimum 5 characters).');
      return;
    }
    setIsBusy(true);
    try {
      const res = await astrologerPortalApi.adminRejectApplication(
        rejectModalApp.id,
        rejectReason.trim(),
        rejectNotes.trim() || undefined
      );
      showToast(
        'warning',
        `Application ${rejectModalApp.applicationRef} rejected.${res.emailSent ? ' Notification email sent.' : ' (Rejection email not sent — check email provider config.)'}`
      );
      const appId = rejectModalApp.id;
      setRejectModalApp(null);
      setRejectReason('');
      setRejectNotes('');
      await Promise.all([refreshSelectedIfOpen(appId), loadData()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Rejection failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRetryEmail = async (appId: string) => {
    setIsBusy(true);
    try {
      const res = await astrologerPortalApi.adminRetryCredentialEmail(appId);
      showToast(res.success ? 'success' : 'warning', res.message);
      await Promise.all([refreshSelectedIfOpen(appId), loadData()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Email retry failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleAccountStatus = async (astrologerId: string, nextStatus: 'ACTIVE' | 'SUSPENDED', appId?: string) => {
    setIsBusy(true);
    try {
      await astrologerPortalApi.adminUpdatePractitionerAccountStatus(astrologerId, nextStatus);
      showToast(
        nextStatus === 'ACTIVE' ? 'success' : 'warning',
        `Practitioner account marked as ${nextStatus}.`
      );
      if (appId) await refreshSelectedIfOpen(appId);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to update account status.');
    } finally {
      setIsBusy(false);
    }
  };

  const submitRateUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rateModalTarget) return;
    setIsBusy(true);
    try {
      await apiService.adminUpdateAstrologer(rateModalTarget.id, {
        chatRatePerMinute: Number(rateModalTarget.chat),
        audioRatePerMinute: Number(rateModalTarget.audio),
        videoRatePerMinute: Number(rateModalTarget.video),
      });
      showToast('success', `Consultation rates updated for ${rateModalTarget.name}.`);
      setRateModalTarget(null);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Rate update failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const requiredDocsVerified = (app: AdminAstrologerApplication) => {
    const reqTypes: Array<UploadedAstrologerDocumentMeta['docType']> = ['profilePhoto', 'aadhaar', 'pan'];
    return reqTypes.every((t) =>
      app.documents.some((d) => d.docType === t && d.verificationStatus === 'VERIFIED')
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider">
            <GraduationCap className="w-4 h-4" />
            <span>Astrologer Portal Administration</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Practitioner Applications &amp; Accounts
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Authoritative approval authority for astrologer practitioner accounts. Self-approval is disabled.
          </p>
        </div>
        <button
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 self-start border border-neutral-700 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {banner && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            banner.tone === 'success'
              ? 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
              : banner.tone === 'warning'
                ? 'bg-amber-950/70 border-amber-800 text-amber-200'
                : 'bg-rose-950/70 border-rose-800 text-rose-200'
          }`}
        >
          {banner.tone === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : banner.tone === 'warning' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="flex-1">{banner.text}</span>
          <button onClick={() => setBanner(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Existing Notice Banner */}
      <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <div className="font-semibold text-white">Practitioner Split &amp; Demo Status Notice</div>
          <p className="text-neutral-400 leading-relaxed">
            Astrologer platform commissions are set to 15% platform split and 85% practitioner credit. Automated bank payout settlements are not yet connected to a live banking gateway.
          </p>
        </div>
      </div>

      {/* Honest Provider Configuration Status */}
      {providerStatus && (!providerStatus.email.configured || !providerStatus.storage.externalObjectStorageConfigured) && (
        <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-800/70 text-xs text-amber-200 space-y-1">
          {!providerStatus.email.configured && (
            <p className="flex flex-wrap items-center gap-2">
              <Mail className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>
                <strong>Gmail SMTP Not Configured:</strong> Missing server secret(s):{' '}
                <code className="text-amber-300">{providerStatus.email.missingEnvVars.join(', ')}</code>.
                Approvals will still create accounts safely, and credential emails can be retried once configured.
              </span>
              <a
                href="/api/email/preview"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-amber-300 hover:text-amber-100 font-medium"
              >
                Preview Email Templates
              </a>
            </p>
          )}
          {!providerStatus.storage.externalObjectStorageConfigured && (
            <p className="flex items-center gap-2">
              <FileCheck2 className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>
                <strong>Document Storage Mode:</strong> Private local directory outside <code>public/</code> &amp;{' '}
                <code>dist/</code> with authenticated Admin-only streaming. External object storage (e.g.{' '}
                <code className="text-amber-300">S3_BUCKET</code> / <code className="text-amber-300">GCS_BUCKET</code>) is recommended for multi-instance production.
              </span>
            </p>
          )}
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-neutral-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => { setFilter('pending_review'); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'pending_review' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            Pending Review Applications ({counts.pending})
          </button>
          <button
            onClick={() => { setFilter('approved'); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'approved' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            Active Approved Practitioners ({counts.approved})
          </button>
          <button
            onClick={() => { setFilter('rejected'); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'rejected' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            Rejected Applications ({counts.rejected})
          </button>
          <button
            onClick={() => { setFilter('all'); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'all' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            All Applications ({counts.all})
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, mobile, ID..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Onboarding Applications List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-8 text-center text-neutral-400 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs">
            Loading astrologer applications from MongoDB...
          </div>
        ) : applications.length === 0 && legacyPractitioners.length === 0 ? (
          <div className="p-8 text-center text-neutral-500 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs">
            No astrologer applications found for this filter.
          </div>
        ) : (
          <>
            {applications.map((app) => {
              const allReqVerified = requiredDocsVerified(app);
              return (
                <div
                  key={app.id}
                  className="p-5 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white text-base">{app.fullName}</span>
                      <span className="text-[11px] font-mono text-neutral-400">{app.applicationRef}</span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm border ${
                          app.status === 'APPROVED'
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : app.status === 'REJECTED'
                              ? 'bg-rose-950 text-rose-300 border-rose-800'
                              : app.status === 'UNDER_REVIEW'
                                ? 'bg-indigo-950 text-indigo-300 border-indigo-800'
                                : 'bg-amber-950 text-amber-300 border-amber-800'
                        }`}
                      >
                        {app.status}
                      </span>
                      {app.approvedLoginId && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-sm bg-neutral-900 border border-neutral-700 text-amber-300">
                          {app.approvedLoginId}
                        </span>
                      )}
                      {app.accountStatus === 'SUSPENDED' && (
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-rose-950 text-rose-300 border border-rose-800">
                          SUSPENDED
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-amber-300 font-medium">
                      {app.professionalTitle} · {app.yearsOfPractice} Years Exp · Submitted {formatDate(app.submittedAt)}
                    </div>

                    <div className="text-xs text-neutral-400 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Email: {app.email}</span>
                      <span>Mobile: {app.mobileNumber}</span>
                      <span>ID: {app.idDocType} ({app.idNumberMasked})</span>
                    </div>

                    <div className="text-[11px] text-neutral-500">
                      Specialties: {app.specialties.join(', ')} · Languages: {app.languages.join(', ')}
                    </div>

                    <div className="text-[11px] text-neutral-300 flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                      <span>
                        Rates: ₹{app.chatRatePerMinute}/m Chat · ₹{app.audioRatePerMinute}/m Audio · ₹{app.videoRatePerMinute}/m Video
                      </span>
                      <span>
                        Docs: {app.documents.filter((d) => d.verificationStatus === 'VERIFIED').length}/{app.documents.length} Verified
                      </span>
                      {app.status === 'APPROVED' && (
                        <span
                          className={
                            app.credentialEmailStatus === 'SENT'
                              ? 'text-emerald-400'
                              : 'text-amber-400'
                          }
                        >
                          Email: {app.credentialEmailStatus}
                          {app.credentialEmailErrorCategory ? ` (${app.credentialEmailErrorCategory})` : ''}
                        </span>
                      )}
                      {app.status === 'APPROVED' && app.loginStatus && (
                        <span className="text-neutral-400">Login: {app.loginStatus}</span>
                      )}
                    </div>

                    {app.status === 'REJECTED' && app.rejectionReason && (
                      <p className="text-[11px] text-rose-300 pt-1">
                        Rejection Reason: {app.rejectionReason} (Reviewed by {app.reviewedByAdminEmail || 'Admin'})
                      </p>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 w-full xl:w-auto">
                    <button
                      onClick={() => void openApplicationDetail(app.id)}
                      className="px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Application</span>
                    </button>

                    {app.approvedAstrologerId && (
                      <button
                        onClick={() =>
                          setRateModalTarget({
                            id: app.approvedAstrologerId!,
                            name: app.fullName,
                            chat: app.chatRatePerMinute,
                            audio: app.audioRatePerMinute,
                            video: app.videoRatePerMinute,
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 cursor-pointer"
                      >
                        Adjust Rates
                      </button>
                    )}

                    {(app.status === 'PENDING_REVIEW' || app.status === 'UNDER_REVIEW') && (
                      <>
                        <button
                          onClick={() => {
                            if (!allReqVerified) {
                              void openApplicationDetail(app.id);
                              showToast('warning', 'Verify Profile Photo, Aadhaar, and PAN documents before approving.');
                              return;
                            }
                            setApproveModalApp(app);
                          }}
                          className={`px-3.5 py-2 rounded-xl text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer ${
                            allReqVerified
                              ? 'bg-emerald-600 hover:bg-emerald-500'
                              : 'bg-emerald-900/60 border border-emerald-700 text-emerald-200'
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Approve Application</span>
                        </button>
                        <button
                          onClick={() => {
                            setRejectModalApp(app);
                            setRejectReason('');
                            setRejectNotes('');
                          }}
                          className="px-3 py-2 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-300 text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}

                    {app.status === 'APPROVED' && app.credentialEmailStatus !== 'SENT' && (
                      <button
                        disabled={isBusy}
                        onClick={() => void handleRetryEmail(app.id)}
                        className="px-3 py-2 rounded-xl bg-amber-950 hover:bg-amber-900 border border-amber-700 text-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Retry Email</span>
                      </button>
                    )}

                    {app.status === 'APPROVED' && app.approvedAstrologerId && (
                      <button
                        disabled={isBusy}
                        onClick={() =>
                          void handleToggleAccountStatus(
                            app.approvedAstrologerId!,
                            app.accountStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED',
                            app.id
                          )
                        }
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                          app.accountStatus === 'SUSPENDED'
                            ? 'bg-emerald-950 border-emerald-700 text-emerald-300 hover:bg-emerald-900'
                            : 'bg-rose-950/60 border-rose-800 text-rose-300 hover:bg-rose-900'
                        }`}
                      >
                        <ShieldBan className="w-3.5 h-3.5" />
                        <span>{app.accountStatus === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Existing Approved Practitioners without onboarding application records */}
            {legacyPractitioners.length > 0 && (
              <div className="pt-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Existing Directory Practitioners ({legacyPractitioners.length})
                </p>
                {legacyPractitioners.map((a: any) => (
                  <div
                    key={a.id}
                    className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <ImageWithFallback
                        src={a.photoUrl}
                        alt={`Portrait of ${a.name}`}
                        fallbackTitle={a.name}
                        className="w-12 h-12 rounded-xl object-cover border border-neutral-700 shrink-0"
                      />
                      <div className="space-y-0.5 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white text-sm">{a.name}</span>
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-emerald-950 text-emerald-300 border border-emerald-800">
                            {a.status}
                          </span>
                        </div>
                        <p className="text-amber-300">{a.title} · {a.experienceYears} Years Exp</p>
                        <p className="text-neutral-400">
                          Rates: ₹{a.chatRatePerMinute}/m Chat · ₹{a.audioRatePerMinute ?? a.chatRatePerMinute}/m Audio · ₹{a.videoRatePerMinute}/m Video
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        setRateModalTarget({
                          id: a.id,
                          name: a.name,
                          chat: Number(a.chatRatePerMinute) || 0,
                          audio: Number(a.audioRatePerMinute ?? a.chatRatePerMinute) || 0,
                          video: Number(a.videoRatePerMinute) || 0,
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 cursor-pointer shrink-0"
                    >
                      Adjust Rates
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-neutral-400">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* Full Application Detail Slide-Over Drawer */}
      {selectedAppId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSelectedAppId(null)} />
          <div className="relative w-full max-w-3xl bg-neutral-950 border-l border-neutral-800 h-full overflow-y-auto p-6 space-y-6 text-xs text-neutral-200">
            <div className="flex items-start justify-between border-b border-neutral-800 pb-4">
              <div>
                <p className="text-[11px] font-mono text-amber-400">
                  {selectedApp?.applicationRef || 'Loading...'}
                </p>
                <h2 className="font-serif text-xl font-bold text-white">
                  {selectedApp?.fullName || 'Application Review'}
                </h2>
              </div>
              <button
                onClick={() => setSelectedAppId(null)}
                className="p-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isLoadingDetail || !selectedApp ? (
              <p className="text-neutral-400">Loading complete application record...</p>
            ) : (
              <>
                {/* Personal & Professional Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-neutral-900/60 border border-neutral-800">
                  <div><span className="text-neutral-500 block">Status</span><span className="font-bold text-white">{selectedApp.status}</span></div>
                  <div><span className="text-neutral-500 block">Title</span><span>{selectedApp.professionalTitle}</span></div>
                  <div><span className="text-neutral-500 block">Email</span><span>{selectedApp.email}</span></div>
                  <div><span className="text-neutral-500 block">Mobile</span><span>{selectedApp.mobileNumber}</span></div>
                  <div><span className="text-neutral-500 block">Experience</span><span>{selectedApp.yearsOfPractice} Years</span></div>
                  <div><span className="text-neutral-500 block">Institution</span><span>{selectedApp.institutionName || '—'}</span></div>
                  <div><span className="text-neutral-500 block">Identity Document</span><span>{selectedApp.idDocType} ({selectedApp.idNumberMasked})</span></div>
                  <div><span className="text-neutral-500 block">Rates</span><span>₹{selectedApp.chatRatePerMinute} / ₹{selectedApp.audioRatePerMinute} / ₹{selectedApp.videoRatePerMinute} per min</span></div>
                  <div className="sm:col-span-2"><span className="text-neutral-500 block">Specialties</span><span>{selectedApp.specialties.join(', ')}</span></div>
                  <div className="sm:col-span-2"><span className="text-neutral-500 block">Languages</span><span>{selectedApp.languages.join(', ')}</span></div>
                  <div className="sm:col-span-2"><span className="text-neutral-500 block">Biography</span><p className="text-neutral-300 leading-relaxed mt-0.5">{selectedApp.biography}</p></div>
                  <div className="sm:col-span-2 pt-2 border-t border-neutral-800 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-neutral-400">
                    <span>Consent Version: {selectedApp.consentVersion}</span>
                    <span>Consent Timestamp: {formatDate(selectedApp.consentTimestamp)}</span>
                    <span>Declarations Accepted: {Object.values(selectedApp.declarationsAccepted).filter(Boolean).length}/5</span>
                  </div>
                </div>

                {/* Documents Verification Section */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-amber-400" />
                    <span>Submitted Verification Documents (Private Storage)</span>
                  </h3>
                  {selectedApp.documents.length === 0 ? (
                    <p className="text-neutral-500">No documents linked.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedApp.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span className="font-semibold text-white">{DOC_LABELS[doc.docType]}</span>
                              <span
                                className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-sm border ${
                                  doc.verificationStatus === 'VERIFIED'
                                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                                    : doc.verificationStatus === 'REJECTED'
                                      ? 'bg-rose-950 text-rose-300 border-rose-800'
                                      : 'bg-amber-950 text-amber-300 border-amber-800'
                                }`}
                              >
                                {doc.verificationStatus}
                              </span>
                            </div>
                            <p className="text-[11px] text-neutral-400 truncate">
                              {doc.originalFilename} · {formatBytes(doc.sizeBytes)} · {doc.mimeType}
                            </p>
                            {doc.rejectionReason && (
                              <p className="text-[11px] text-rose-300">Reason: {doc.rejectionReason}</p>
                            )}
                            {doc.verifiedByAdminEmail && (
                              <p className="text-[10px] text-neutral-500">
                                Reviewed by {doc.verifiedByAdminEmail} on {formatDate(doc.verifiedAt)}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => void handleOpenDocument(selectedApp.id, doc)}
                              className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              View
                            </button>
                            {doc.verificationStatus !== 'VERIFIED' && (
                              <button
                                disabled={isBusy}
                                onClick={() => void handleVerifyDocument(selectedApp.id, doc.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                              >
                                Verify
                              </button>
                            )}
                            {doc.verificationStatus !== 'REJECTED' && (
                              <button
                                disabled={isBusy}
                                onClick={() => {
                                  setDocRejectTarget({ appId: selectedApp.id, doc });
                                  setDocRejectReason('');
                                  setDocRemarks('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-950 border border-rose-800 hover:bg-rose-900 text-rose-300 text-[11px] font-semibold cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Drawer Action Bar */}
                {(selectedApp.status === 'PENDING_REVIEW' || selectedApp.status === 'UNDER_REVIEW') && (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-[11px] text-neutral-400">
                      {requiredDocsVerified(selectedApp)
                        ? 'All required documents verified. Ready for approval decision.'
                        : 'Verify Profile Photo, Aadhaar Card, and PAN Card before approving.'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setRejectModalApp(selectedApp);
                          setRejectReason('');
                          setRejectNotes('');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold cursor-pointer"
                      >
                        Reject Application
                      </button>
                      <button
                        disabled={!requiredDocsVerified(selectedApp) || isBusy}
                        onClick={() => setApproveModalApp(selectedApp)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer disabled:opacity-40"
                      >
                        Approve &amp; Issue Credentials
                      </button>
                    </div>
                  </div>
                )}

                {/* Credential Delivery Card for Approved Apps */}
                {selectedApp.status === 'APPROVED' && (
                  <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        Approved Practitioner Account
                      </span>
                      <span className="font-mono text-amber-300 font-bold">{selectedApp.approvedLoginId}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-300">
                      <div>Account Status: <strong>{selectedApp.accountStatus || 'ACTIVE'}</strong></div>
                      <div>Login Status: <strong>{selectedApp.loginStatus || 'NOT_LOGGED_IN'}</strong></div>
                      <div>Email Delivery: <strong>{selectedApp.credentialEmailStatus}</strong></div>
                      <div>Attempts: <strong>{selectedApp.credentialEmailAttempts}</strong></div>
                      {selectedApp.credentialEmailErrorCategory && (
                        <div className="col-span-2 text-amber-300">
                          Failure Category: {selectedApp.credentialEmailErrorCategory}
                        </div>
                      )}
                    </div>
                    {selectedApp.credentialEmailStatus !== 'SENT' && (
                      <button
                        disabled={isBusy}
                        onClick={() => void handleRetryEmail(selectedApp.id)}
                        className="mt-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Retry Credential Email Delivery</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Audit History */}
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <History className="w-4 h-4 text-neutral-400" />
                    <span>Audit Trail</span>
                  </h3>
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {selectedAudit.map((log) => (
                      <div key={log.id} className="p-2.5 rounded-lg bg-neutral-900/70 border border-neutral-800/80 text-[11px] flex items-start justify-between gap-2">
                        <div>
                          <span className="font-semibold text-neutral-200">{log.summary}</span>
                          <span className="block text-neutral-500">
                            {log.actorRole} {log.actorEmail ? `· ${log.actorEmail}` : ''} · {log.eventType}
                          </span>
                        </div>
                        <span className="text-neutral-500 shrink-0 whitespace-nowrap flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(log.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Confirm Approve Modal */}
      {approveModalApp && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md rounded-2xl bg-neutral-950 border border-neutral-800 p-6 space-y-4 text-xs">
            <h3 className="font-serif text-lg font-bold text-white">Confirm Astrologer Approval</h3>
            <p className="text-neutral-300 leading-relaxed">
              Approve <strong>{approveModalApp.fullName}</strong> ({approveModalApp.applicationRef})? This will atomically generate a unique Astrologer Login ID (<code>ASTRO-XXXXXX</code>), create an active practitioner account, publish their profile photo, and attempt to send login credentials to <strong>{approveModalApp.email}</strong>.
            </p>
            <div>
              <label className="block text-neutral-400 mb-1">Optional Review Notes</label>
              <textarea
                value={approveNotes}
                onChange={(e) => setApproveNotes(e.target.value)}
                rows={2}
                placeholder="Internal verification note..."
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-2.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setApproveModalApp(null)}
                className="px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={isBusy}
                onClick={() => void confirmApproveApplication()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                {isBusy ? 'Approving...' : 'Confirm & Approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Application Modal */}
      {rejectModalApp && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75">
          <form onSubmit={confirmRejectApplication} className="w-full max-w-md rounded-2xl bg-neutral-950 border border-neutral-800 p-6 space-y-4 text-xs">
            <h3 className="font-serif text-lg font-bold text-white">Reject Application</h3>
            <p className="text-neutral-400">
              Record a clear rejection reason for <strong>{rejectModalApp.fullName}</strong>. Application records are retained for audit history and never deleted.
            </p>
            <div>
              <label className="block text-neutral-300 font-semibold mb-1">Rejection Reason *</label>
              <textarea
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                placeholder="e.g., PAN card image is unreadable or credentials could not be verified."
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-2.5 text-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">Internal Admin Remarks (optional)</label>
              <input
                type="text"
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2 text-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalApp(null)}
                className="px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                {isBusy ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reject Document Modal */}
      {docRejectTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80">
          <form onSubmit={submitDocRejection} className="w-full max-w-md rounded-2xl bg-neutral-950 border border-neutral-800 p-6 space-y-4 text-xs">
            <h3 className="font-serif text-lg font-bold text-white">
              Reject {DOC_LABELS[docRejectTarget.doc.docType]}
            </h3>
            <div>
              <label className="block text-neutral-300 font-semibold mb-1">Rejection Reason *</label>
              <textarea
                required
                value={docRejectReason}
                onChange={(e) => setDocRejectReason(e.target.value)}
                rows={2}
                placeholder="Explain why this document cannot be accepted..."
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-2.5 text-white focus:outline-none focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1">Reviewer Remarks (optional)</label>
              <input
                type="text"
                value={docRemarks}
                onChange={(e) => setDocRemarks(e.target.value)}
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2 text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocRejectTarget(null)}
                className="px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Save Document Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Adjust Rates Modal */}
      {rateModalTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75">
          <form onSubmit={submitRateUpdate} className="w-full max-w-sm rounded-2xl bg-neutral-950 border border-neutral-800 p-6 space-y-4 text-xs">
            <h3 className="font-serif text-lg font-bold text-white">Adjust Rates — {rateModalTarget.name}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-neutral-400 mb-1">Chat Rate (₹/min)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={rateModalTarget.chat}
                  onChange={(e) => setRateModalTarget({ ...rateModalTarget, chat: Number(e.target.value) })}
                  className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Audio Rate (₹/min)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={rateModalTarget.audio}
                  onChange={(e) => setRateModalTarget({ ...rateModalTarget, audio: Number(e.target.value) })}
                  className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-neutral-400 mb-1">Video Rate (₹/min)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={rateModalTarget.video}
                  onChange={(e) => setRateModalTarget({ ...rateModalTarget, video: Number(e.target.value) })}
                  className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2 text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRateModalTarget(null)}
                className="px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
              >
                Save Rates
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Secure Document Preview Modal */}
      {docPreviewModal && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/85">
          <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800 text-xs">
              <span className="font-semibold text-white truncate">{docPreviewModal.filename}</span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`${docPreviewModal.url}?download=1`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200"
                >
                  Download
                </a>
                <button
                  onClick={() => setDocPreviewModal(null)}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-neutral-900 p-4 flex items-center justify-center overflow-auto">
              {docPreviewModal.mimeType === 'application/pdf' ? (
                <iframe
                  src={docPreviewModal.url}
                  title={docPreviewModal.filename}
                  className="w-full h-[70vh] rounded-lg bg-white"
                />
              ) : (
                <img
                  src={docPreviewModal.url}
                  alt={docPreviewModal.filename}
                  className="max-w-full max-h-[70vh] object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
