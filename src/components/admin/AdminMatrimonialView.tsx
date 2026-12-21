import React, { useEffect, useState } from 'react';
import { 
  Heart, 
  Search, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw,
  FileText,
  UserCheck,
  Edit,
  Save,
  MessageSquare
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import { MatrimonialProfile } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AdminMatrimonialView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'profiles' | 'verifications' | 'connections' | 'content' | 'reportedChats'>('profiles');
  const [profiles, setProfiles] = useState<MatrimonialProfile[]>([]);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [content, setContent] = useState<any>(null);
  const [reportedChats, setReportedChats] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeSubTab === 'profiles') {
        const data = await apiService.adminGetMatrimonialProfiles({ search });
        setProfiles(data.profiles);
      } else if (activeSubTab === 'verifications') {
        const data = await apiService.adminGetVerifications();
        setVerifications(data.verifications);
      } else if (activeSubTab === 'connections') {
        const data = await apiService.adminGetConnections();
        setConnections(data.connections);
      } else if (activeSubTab === 'content') {
        const data = await apiService.adminGetMatrimonialContent();
        setContent(data.content);
      } else if (activeSubTab === 'reportedChats') {
        const data = await apiService.adminGetMatrimonialReportedChats();
        setReportedChats(data.chats);
      }
    } catch (err: any) {
      console.error('Failed to load matrimonial data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeSubTab]);

  const handleToggleVisibility = async (id: string, currentVisibility: string) => {
    const nextVis = currentVisibility === 'visible' ? 'hidden' : 'visible';
    try {
      await apiService.adminUpdateMatrimonialProfile(id, { visibility: nextVis as any });
      setMessage(`Profile visibility updated to ${nextVis}`);
      setTimeout(() => setMessage(null), 3000);
      loadData();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  const handleToggleVerified = async (id: string, currentVerified: boolean) => {
    try {
      await apiService.adminUpdateMatrimonialProfile(id, { verified: !currentVerified });
      setMessage(`Profile verification flag updated to ${!currentVerified}`);
      setTimeout(() => setMessage(null), 3000);
      loadData();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  const handleVerificationDecision = async (id: string, decision: 'verified' | 'rejected') => {
    const reason = decision === 'rejected' ? prompt('Enter rejection reason:') || 'Documents did not meet criteria' : undefined;
    try {
      await apiService.adminReviewVerification(id, decision, reason);
      setMessage(`Verification application ${decision}`);
      setTimeout(() => setMessage(null), 3000);
      loadData();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content) return;
    try {
      await apiService.adminUpdateMatrimonialContent(content);
      setMessage('Homepage content updated successfully');
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      alert(`Save failed: ${err.message}`);
    }
  };

  const handleModerateChat = async (id: string, status: 'resolved' | 'dismissed') => {
    try {
      await apiService.adminModerateMatrimonialChat(id, status);
      setMessage(`Reported chat marked as ${status}`);
      setTimeout(() => setMessage(null), 3000);
      loadData();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold uppercase tracking-wider">
            <Heart className="w-4 h-4 fill-rose-500/30" />
            <span>Matrimonial Experience</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Matrimonial Operations &amp; Moderation
          </h1>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 self-start border border-neutral-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-800 overflow-x-auto pb-2">
        <button
          onClick={() => setActiveSubTab('profiles')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'profiles' ? 'bg-rose-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Profiles ({profiles.length})
        </button>
        <button
          onClick={() => setActiveSubTab('verifications')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'verifications' ? 'bg-rose-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Verification Queue
        </button>
        <button
          onClick={() => setActiveSubTab('connections')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'connections' ? 'bg-rose-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Connections
        </button>
        <button
          onClick={() => setActiveSubTab('content')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'content' ? 'bg-rose-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Homepage Content
        </button>
        <button
          onClick={() => setActiveSubTab('reportedChats')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'reportedChats' ? 'bg-rose-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Reported Chats ({reportedChats.length})
        </button>
      </div>

      {/* TAB 1: PROFILES */}
      {activeSubTab === 'profiles' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                placeholder="Search profiles by name, profession, city..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
              />
            </div>
            <button
              onClick={loadData}
              className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs text-white"
            >
              Search
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((p: any) => (
              <div key={p.id} className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-neutral-800 shrink-0 border border-neutral-700">
                    <ImageWithFallback src={p.photoUrl} alt={`Portrait of ${p.name}`} fallbackTitle={p.name} className="w-14 h-14 object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="font-semibold text-white text-sm truncate">{p.name}, {p.age}</div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-sm font-semibold uppercase ${
                        p.visibility === 'visible' ? 'bg-emerald-950 text-emerald-300' : 'bg-neutral-800 text-neutral-400'
                      }`}>
                        {p.visibility || 'visible'}
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate">{p.profession}</div>
                    <div className="text-[11px] text-neutral-500 truncate">{p.city} · {p.religion}</div>
                  </div>
                </div>

                <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs">
                  <button
                    onClick={() => handleToggleVerified(p.id, p.verified)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      p.verified 
                        ? 'bg-rose-950/80 text-rose-300 border border-rose-800' 
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
                    <span>{p.verified ? 'Verified' : 'Unverified'}</span>
                  </button>

                  <button
                    onClick={() => handleToggleVisibility(p.id, p.visibility || 'visible')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-[11px] border border-neutral-800 transition-colors"
                  >
                    {p.visibility === 'hidden' ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{p.visibility === 'hidden' ? 'Show Profile' : 'Hide Profile'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: VERIFICATION QUEUE */}
      {activeSubTab === 'verifications' && (
        <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
              <tr>
                <th className="py-3.5 px-4">Applicant</th>
                <th className="py-3.5 px-4">Document Details</th>
                <th className="py-3.5 px-4">Submitted At</th>
                <th className="py-3.5 px-4">Review Status</th>
                <th className="py-3.5 px-4 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {verifications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-neutral-500">
                    No verification applications in queue.
                  </td>
                </tr>
              ) : (
                verifications.map((v) => (
                  <tr key={v.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{v.user_name}</div>
                      <div className="text-[11px] text-neutral-400">{v.user_email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-white">{v.document_type}</div>
                      <div className="text-[11px] text-neutral-400">Country: {v.issuing_country}</div>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400">
                      {v.submitted_at}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                        v.status === 'verified'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : v.status === 'rejected'
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {v.status}
                      </span>
                      {v.rejection_reason && (
                        <div className="text-[10px] text-rose-400 mt-1">{v.rejection_reason}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {v.status === 'pending_review' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleVerificationDecision(v.id, 'verified')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleVerificationDecision(v.id, 'rejected')}
                            className="px-2.5 py-1 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 text-xs"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-neutral-500">Reviewed by {v.reviewed_by || 'Admin'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: CONNECTIONS */}
      {activeSubTab === 'connections' && (
        <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
              <tr>
                <th className="py-3.5 px-4">Sender</th>
                <th className="py-3.5 px-4">Receiver</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {connections.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-neutral-500">
                    No active connection requests logged.
                  </td>
                </tr>
              ) : (
                connections.map((c) => (
                  <tr key={c.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4 font-medium text-white">{c.sender_name}</td>
                    <td className="py-3.5 px-4 font-medium text-rose-300">{c.receiver_name}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm bg-neutral-800 text-neutral-200">
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400">{c.created_at?.split('T')[0]}</td>
                    <td className="py-3.5 px-4 text-neutral-500">{c.note || 'No custom note attached'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: HOMEPAGE CONTENT */}
      {activeSubTab === 'content' && content && (
        <form onSubmit={handleSaveContent} className="p-6 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-4 max-w-3xl">
          <div className="font-semibold text-white text-sm pb-2 border-b border-neutral-800">
            Edit Matrimonial Homepage Content &amp; Copy
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={content.hero_headline || ''}
              onChange={(e) => setContent({ ...content, hero_headline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              Hero Tagline / Subtitle
            </label>
            <textarea
              rows={3}
              value={content.hero_tagline || ''}
              onChange={(e) => setContent({ ...content, hero_tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              About Mission Statement
            </label>
            <textarea
              rows={3}
              value={content.about_text || ''}
              onChange={(e) => setContent({ ...content, about_text: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              Footer Notice
            </label>
            <input
              type="text"
              value={content.footer_text || ''}
              onChange={(e) => setContent({ ...content, footer_text: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <button
            type="submit"
            className="py-2.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Matrimonial Homepage Content</span>
          </button>
        </form>
      )}

      {/* TAB 5: REPORTED CHATS */}
      {activeSubTab === 'reportedChats' && (
        <div className="space-y-4">
          <p className="text-xs text-neutral-400">
            In compliance with user privacy, only messages specifically flagged for harassment, solicitation, or policy violations appear for administrative moderation.
          </p>

          <div className="space-y-3">
            {reportedChats.length === 0 ? (
              <div className="p-8 text-center text-neutral-500 bg-neutral-950 rounded-2xl border border-neutral-800">
                No flagged chat transcripts currently open.
              </div>
            ) : (
              reportedChats.map((c) => (
                <div key={c.id} className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">Reported User: {c.reported_user}</span>
                      <span className="text-neutral-500">by {c.reported_by}</span>
                    </div>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                      c.status === 'pending' ? 'bg-amber-950 text-amber-300' : 'bg-neutral-800 text-neutral-400'
                    }`}>
                      {c.status}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800/80 text-xs text-neutral-300 font-mono">
                    "{c.snippet}"
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[11px] text-rose-400">Flag Reason: {c.reason}</span>
                    {c.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleModerateChat(c.id, 'resolved')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs"
                        >
                          Resolve &amp; Warn User
                        </button>
                        <button
                          onClick={() => handleModerateChat(c.id, 'dismissed')}
                          className="px-2.5 py-1 rounded-lg bg-neutral-800 text-neutral-400 text-xs"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
