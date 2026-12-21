import React, { useEffect, useState } from 'react';
import { 
  Sparkles, 
  Search, 
  Eye, 
  EyeOff, 
  CheckCircle, 
  Calendar, 
  Clock, 
  Video, 
  MessageSquare, 
  RefreshCw,
  Radio,
  Save,
  Star
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import { Astrologer, ConsultationBillingPolicy, ConsultationRecord } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AdminAstrologyView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'astrologers' | 'consultations' | 'liveSessions' | 'content' | 'reportedChats' | 'billingPolicy'>('astrologers');
  const [astrologers, setAstrologers] = useState<Astrologer[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [content, setContent] = useState<any>(null);
  const [reportedChats, setReportedChats] = useState<any[]>([]);
  const [billingPolicy, setBillingPolicy] = useState<ConsultationBillingPolicy | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeSubTab === 'astrologers') {
        const data = await apiService.adminGetAstrologers({ search });
        setAstrologers(data.astrologers);
      } else if (activeSubTab === 'consultations') {
        const data = await apiService.adminGetConsultations();
        setConsultations(data.consultations);
      } else if (activeSubTab === 'liveSessions') {
        const data = await apiService.adminGetLiveSessions();
        setLiveSessions(data.sessions);
      } else if (activeSubTab === 'content') {
        const data = await apiService.adminGetAstrologyContent();
        setContent(data.content);
      } else if (activeSubTab === 'reportedChats') {
        const data = await apiService.adminGetAstrologyReportedChats();
        setReportedChats(data.chats);
      } else if (activeSubTab === 'billingPolicy') {
        const data = await apiService.adminGetBillingPolicy();
        setBillingPolicy(data.policy);
      }
    } catch (err: any) {
      console.error('Failed to load astrology admin data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeSubTab]);

  const handleToggleVisibility = async (id: string, currentVis: string) => {
    const nextVis = currentVis === 'visible' ? 'hidden' : 'visible';
    try {
      await apiService.adminUpdateAstrologer(id, { visibility: nextVis });
      setMessage(`Astrologer visibility changed to ${nextVis}`);
      setTimeout(() => setMessage(null), 3000);
      loadData();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  const handleToggleFeatured = async (id: string, currentFeatured: boolean) => {
    try {
      await apiService.adminUpdateAstrologer(id, { isFeatured: !currentFeatured });
      setMessage(`Featured status updated`);
      setTimeout(() => setMessage(null), 3000);
      loadData();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  const handleConsultationStatusChange = async (id: string, newStatus: string) => {
    try {
      await apiService.adminUpdateConsultation(id, { status: newStatus });
      setMessage(`Consultation status updated to ${newStatus}`);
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
      await apiService.adminUpdateAstrologyContent(content);
      setMessage('Astrology homepage content updated successfully');
      setTimeout(() => setMessage(null), 3000);
    } catch (err: any) {
      setMessage(`Save failed: ${err.message}`);
    }
  };

  const handleSaveBillingPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billingPolicy) return;
    try {
      const res = await apiService.adminUpdateBillingPolicy({
        minimumStartingMinutes: billingPolicy.minimumStartingMinutes,
        minimumFlatFloorInr: billingPolicy.minimumFlatFloorInr,
        allowFreeTrialWithoutWallet: billingPolicy.allowFreeTrialWithoutWallet,
        rechargePackages: billingPolicy.rechargePackages,
      });
      setBillingPolicy(res.policy);
      setMessage('Consultation wallet billing policy & recharge packages updated.');
      setTimeout(() => setMessage(null), 3500);
    } catch (err: any) {
      setMessage(`Failed to update policy: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Astrology Customer Platform</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Astrology Guidance &amp; Consultations Management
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
          onClick={() => setActiveSubTab('astrologers')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'astrologers' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Astrologers Directory ({astrologers.length})
        </button>
        <button
          onClick={() => setActiveSubTab('consultations')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'consultations' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Booked Consultations ({consultations.length})
        </button>
        <button
          onClick={() => setActiveSubTab('liveSessions')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'liveSessions' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Live Sessions ({liveSessions.length})
        </button>
        <button
          onClick={() => setActiveSubTab('content')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'content' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Homepage Content
        </button>
        <button
          onClick={() => setActiveSubTab('reportedChats')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'reportedChats' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Reported Chats ({reportedChats.length})
        </button>
        <button
          onClick={() => setActiveSubTab('billingPolicy')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeSubTab === 'billingPolicy' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          Wallet &amp; Billing Policy
        </button>
      </div>

      {/* TAB 1: ASTROLOGERS DIRECTORY */}
      {activeSubTab === 'astrologers' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                placeholder="Search astrologers by name or title..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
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
            {astrologers.map((a: any) => (
              <div key={a.id} className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-neutral-800 shrink-0 border border-neutral-700">
                    <ImageWithFallback src={a.photoUrl} alt={`Portrait of ${a.name}`} fallbackTitle={a.name} className="w-14 h-14 object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="font-semibold text-white text-sm truncate">{a.name}</div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-sm font-semibold uppercase ${
                        a.visibility === 'visible' ? 'bg-emerald-950 text-emerald-300' : 'bg-neutral-800 text-neutral-400'
                      }`}>
                        {a.visibility || 'visible'}
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-300/90 truncate">{a.title}</div>
                    <div className="text-[11px] text-neutral-400">{a.experienceYears} yrs · ⭐ {a.rating} ({a.reviewsCount})</div>
                  </div>
                </div>

                <div className="text-[11px] text-neutral-400 space-y-1 pt-1 border-t border-neutral-800">
                  <div className="flex justify-between">
                    <span>Chat Rate:</span>
                    <span className="text-white font-medium">₹{a.chatRatePerMinute}/min</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Video Rate:</span>
                    <span className="text-white font-medium">₹{a.videoRatePerMinute}/min</span>
                  </div>
                  <div className="truncate text-neutral-500">
                    {a.specialties?.slice(0, 3).join(', ')}
                  </div>
                </div>

                <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs">
                  <button
                    onClick={() => handleToggleFeatured(a.id, Boolean(a.isFeatured))}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      a.isFeatured 
                        ? 'bg-amber-950/80 text-amber-300 border border-amber-800' 
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5 text-amber-400" />
                    <span>{a.isFeatured ? 'Featured' : 'Regular'}</span>
                  </button>

                  <button
                    onClick={() => handleToggleVisibility(a.id, a.visibility || 'visible')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-[11px] border border-neutral-800 transition-colors"
                  >
                    {a.visibility === 'hidden' ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{a.visibility === 'hidden' ? 'Show in Directory' : 'Hide from Directory'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: CONSULTATIONS */}
      {activeSubTab === 'consultations' && (
        <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
              <tr>
                <th className="py-3.5 px-4">Client Details</th>
                <th className="py-3.5 px-4">Astrologer</th>
                <th className="py-3.5 px-4">Type &amp; Duration</th>
                <th className="py-3.5 px-4">Date &amp; Slot</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {consultations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-500">
                    No booked consultations recorded in the database.
                  </td>
                </tr>
              ) : (
                consultations.map((c: any) => (
                  <tr key={c.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{c.customerName || 'Arjun Mehra'}</div>
                      {c.birthDetails && (
                        <div className="text-[11px] text-neutral-400">
                          DOB: {c.birthDetails.dob} · {c.birthDetails.place}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-amber-300">{c.astrologerName}</div>
                      <div className="text-[11px] text-neutral-400">{c.astrologerTitle}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 capitalize font-medium text-white">
                        {c.type === 'video' ? <Video className="w-3.5 h-3.5 text-rose-400" /> : <MessageSquare className="w-3.5 h-3.5 text-amber-400" />}
                        <span>{c.type}</span>
                      </div>
                      <div className="text-[11px] text-neutral-400">{c.durationMinutes} mins · ₹{c.fee}</div>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-300">
                      <div>{c.scheduledDate}</div>
                      <div className="text-[11px] text-neutral-400">{c.scheduledTimeSlot}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                        c.status === 'completed'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : c.status === 'scheduled'
                          ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                          : c.status === 'requested'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-rose-950 text-rose-300 border border-rose-800'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <select
                        value={c.status}
                        onChange={(e) => handleConsultationStatusChange(c.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-xs text-neutral-200"
                      >
                        <option value="requested">Requested</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                        <option value="declined">Declined</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: LIVE SESSIONS */}
      {activeSubTab === 'liveSessions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {liveSessions.map((s) => (
            <div key={s.id} className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm flex items-center gap-1.5 ${
                  s.status === 'live' ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-neutral-800 text-neutral-400'
                }`}>
                  <Radio className="w-3 h-3 text-rose-400 animate-pulse" />
                  {s.status === 'live' ? 'STREAMING NOW' : 'UPCOMING'}
                </span>
                <span className="text-[11px] text-neutral-400">{s.viewer_count || 0} viewers</span>
              </div>

              <div>
                <div className="font-semibold text-white text-sm">{s.title}</div>
                <div className="text-[11px] text-amber-300 mt-0.5">Topic: {s.topic}</div>
                <div className="text-[11px] text-neutral-400 mt-1">Practitioner: {s.astrologer_name}</div>
                <div className="text-[11px] text-neutral-500 mt-0.5">Time: {s.scheduled_time}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: HOMEPAGE CONTENT */}
      {activeSubTab === 'content' && content && (
        <form onSubmit={handleSaveContent} className="p-6 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-4 max-w-3xl">
          <div className="font-semibold text-white text-sm pb-2 border-b border-neutral-800">
            Edit Astrology Customer Homepage Content &amp; Copy
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={content.hero_headline || ''}
              onChange={(e) => setContent({ ...content, hero_headline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-amber-500"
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-amber-500"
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-amber-500"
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            className="py-2.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Astrology Homepage Content</span>
          </button>
        </form>
      )}

      {/* TAB 5: REPORTED CHATS */}
      {activeSubTab === 'reportedChats' && (
        <div className="space-y-4">
          <p className="text-xs text-neutral-400">
            Astrology consultation chats flagged for inappropriate conduct or harassment under Trust &amp; Safety guidelines.
          </p>

          <div className="space-y-3">
            {reportedChats.length === 0 ? (
              <div className="p-8 text-center text-neutral-500 bg-neutral-950 rounded-2xl border border-neutral-800">
                No flagged consultation cases recorded.
              </div>
            ) : (
              reportedChats.map((c) => (
                <div key={c.id} className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">Flagged by: {c.reported_by}</span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm bg-neutral-800 text-neutral-400">
                      {c.status}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800/80 text-xs text-neutral-300 font-mono">
                    "{c.snippet}"
                  </div>
                  <div className="text-[11px] text-amber-400">Flag Reason: {c.reason}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      {/* TAB 6: WALLET & BILLING POLICY */}
      {activeSubTab === 'billingPolicy' && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="p-8 text-center text-neutral-400 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs">
              Loading consultation billing policy...
            </div>
          ) : !billingPolicy ? (
            <div className="p-8 text-center text-neutral-400 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs">
              Unable to load billing policy. Verify MongoDB Atlas connectivity.
            </div>
          ) : (
            <form onSubmit={handleSaveBillingPolicy} className="space-y-5 p-5 rounded-2xl bg-neutral-950 border border-neutral-800">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-neutral-200 block">
                    Minimum Starting Minutes (Multiplier)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={billingPolicy.minimumStartingMinutes}
                    onChange={(e) =>
                      setBillingPolicy({
                        ...billingPolicy,
                        minimumStartingMinutes: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <p className="text-[11px] text-neutral-500">
                    Required starting balance = Rate/min × this multiplier (or flat floor if higher).
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-neutral-200 block">
                    Optional Minimum Flat Floor (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={billingPolicy.minimumFlatFloorInr}
                    onChange={(e) =>
                      setBillingPolicy({
                        ...billingPolicy,
                        minimumFlatFloorInr: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <p className="text-[11px] text-neutral-500">
                    Set to ₹0 to scale strictly by astrologer per-minute mode rate.
                  </p>
                </div>

                <div className="space-y-1.5 flex flex-col justify-center">
                  <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={billingPolicy.allowFreeTrialWithoutWallet}
                      onChange={(e) =>
                        setBillingPolicy({
                          ...billingPolicy,
                          allowFreeTrialWithoutWallet: e.target.checked,
                        })
                      }
                      className="rounded border-neutral-700 bg-neutral-900 text-amber-500"
                    />
                    <span>Allow 2-Min Complimentary Free Trial without Wallet Balance</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-neutral-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Recharge Preview Packages (Phase 1 Config)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {billingPolicy.rechargePackages.map((pkg, idx) => (
                    <div key={pkg.id} className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white">₹{pkg.baseAmount.toLocaleString()}</span>
                        <label className="inline-flex items-center gap-1 text-[10px] text-neutral-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pkg.isActive}
                            onChange={(e) => {
                              const next = [...billingPolicy.rechargePackages];
                              next[idx] = { ...pkg, isActive: e.target.checked };
                              setBillingPolicy({ ...billingPolicy, rechargePackages: next });
                            }}
                          />
                          Active
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-neutral-500 block">Base (₹)</span>
                          <input
                            type="number"
                            min={1}
                            value={pkg.baseAmount}
                            onChange={(e) => {
                              const baseAmount = Math.max(1, Number(e.target.value) || 1);
                              const bonusAmount = Math.round((baseAmount * pkg.bonusPercent) / 100);
                              const next = [...billingPolicy.rechargePackages];
                              next[idx] = { ...pkg, baseAmount, bonusAmount, totalCredit: baseAmount + bonusAmount };
                              setBillingPolicy({ ...billingPolicy, rechargePackages: next });
                            }}
                            className="w-full px-2 py-1 rounded bg-neutral-950 border border-neutral-800 text-white text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-neutral-500 block">Bonus (%)</span>
                          <input
                            type="number"
                            min={0}
                            max={200}
                            value={pkg.bonusPercent}
                            onChange={(e) => {
                              const bonusPercent = Math.max(0, Number(e.target.value) || 0);
                              const bonusAmount = Math.round((pkg.baseAmount * bonusPercent) / 100);
                              const next = [...billingPolicy.rechargePackages];
                              next[idx] = { ...pkg, bonusPercent, bonusAmount, totalCredit: pkg.baseAmount + bonusAmount };
                              setBillingPolicy({ ...billingPolicy, rechargePackages: next });
                            }}
                            className="w-full px-2 py-1 rounded bg-neutral-950 border border-neutral-800 text-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="text-[11px] text-emerald-400 font-medium">
                        Total Credit: ₹{pkg.totalCredit.toLocaleString()} (+₹{pkg.bonusAmount.toLocaleString()})
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="py-2.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Wallet &amp; Billing Policy</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
