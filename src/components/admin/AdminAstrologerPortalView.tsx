import React, { useEffect, useState } from 'react';
import { 
  GraduationCap, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw,
  Clock, 
  DollarSign, 
  UserCheck, 
  Calendar,
  Phone,
  Mail,
  ShieldAlert
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import { Astrologer } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AdminAstrologerPortalView: React.FC = () => {
  const [astrologers, setAstrologers] = useState<Astrologer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending_review' | 'approved' | 'rejected'>('pending_review');
  const [message, setMessage] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await apiService.adminGetAstrologers({ status: filter === 'all' ? undefined : filter });
      setAstrologers(data.astrologers);
    } catch (err: any) {
      console.error('Failed to load astrologers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filter]);

  const handleApplicationDecision = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await apiService.adminUpdateAstrologer(id, {
        status: decision,
        visibility: decision === 'approved' ? 'visible' : 'hidden'
      });
      setMessage(`Astrologer application marked as ${decision.toUpperCase()}. Changes saved to persistent database.`);
      setTimeout(() => setMessage(null), 3500);
      loadData();
    } catch (err: any) {
      alert(`Decision failed: ${err.message}`);
    }
  };

  const handleRateUpdate = async (id: string, chatRate: number, videoRate: number) => {
    const newChat = prompt('Enter new chat rate per minute (₹):', String(chatRate));
    if (newChat === null) return;
    const newVideo = prompt('Enter new video rate per minute (₹):', String(videoRate));
    if (newVideo === null) return;

    try {
      await apiService.adminUpdateAstrologer(id, {
        chatRatePerMinute: Number(newChat),
        videoRatePerMinute: Number(newVideo)
      });
      setMessage('Astrologer rates updated successfully.');
      setTimeout(() => setMessage(null), 3000);
      loadData();
    } catch (err: any) {
      alert(`Rate update failed: ${err.message}`);
    }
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

      {/* Notice Banner regarding Demo Earnings and Security */}
      <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <div className="font-semibold text-white">Practitioner Split &amp; Demo Status Notice</div>
          <p className="text-neutral-400 leading-relaxed">
            Astrologer platform commissions are set to 15% platform split and 85% practitioner credit. Financial payout totals in the Astrologer Portal are clearly marked as simulated demo metrics since no external banking gateway is configured.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-800 pb-2">
        <button
          onClick={() => setFilter('pending_review')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            filter === 'pending_review' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Pending Review Applications
        </button>
        <button
          onClick={() => setFilter('approved')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            filter === 'approved' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Active Approved Practitioners
        </button>
        <button
          onClick={() => setFilter('rejected')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            filter === 'rejected' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Rejected Applications
        </button>
        <button
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            filter === 'all' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          All Applications
        </button>
      </div>

      {/* Applications List */}
      <div className="space-y-4">
        {astrologers.length === 0 ? (
          <div className="p-8 text-center text-neutral-500 bg-neutral-950 rounded-2xl border border-neutral-800">
            No astrologer applications found for this filter.
          </div>
        ) : (
          astrologers.map((a: any) => (
            <div key={a.id} className="p-5 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-neutral-800 shrink-0 border border-neutral-700">
                  <ImageWithFallback src={a.photoUrl} alt={`Portrait of ${a.name}`} fallbackTitle={a.name} className="w-16 h-16 object-cover" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-base">{a.name}</span>
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm ${
                      a.status === 'approved'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : a.status === 'rejected'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}>
                      {a.status}
                    </span>
                  </div>

                  <div className="text-xs text-amber-300 font-medium">{a.title} · {a.experienceYears} Years Exp</div>
                  <div className="text-xs text-neutral-400 flex flex-wrap gap-x-3 gap-y-1">
                    <span>Email: {a.email || 'N/A'}</span>
                    <span>Phone: {a.phone || 'N/A'}</span>
                    <span>Badge: {a.verificationBadge || 'Vedic Certified'}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500">
                    Specialties: {a.specialties?.join(', ')} · Languages: {a.languages?.join(', ')}
                  </div>
                  <div className="text-[11px] text-neutral-300 pt-0.5">
                    Rates: ₹{a.chatRatePerMinute}/min (Chat) · ₹{a.videoRatePerMinute}/min (Video)
                  </div>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
                <button
                  onClick={() => handleRateUpdate(a.id, a.chatRatePerMinute, a.videoRatePerMinute)}
                  className="px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs text-neutral-200 transition-colors cursor-pointer"
                >
                  Adjust Rates
                </button>

                {a.status !== 'approved' && (
                  <button
                    onClick={() => handleApplicationDecision(a.id, 'approved')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Approve Application</span>
                  </button>
                )}

                {a.status !== 'rejected' && (
                  <button
                    onClick={() => handleApplicationDecision(a.id, 'rejected')}
                    className="px-3 py-2 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-300 text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
