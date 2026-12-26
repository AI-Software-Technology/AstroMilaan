import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Inbox,
  Radio,
  Star,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';
import { useAstrologerLive } from './AstrologerLiveContext';

export const AstrologerDashboardView: React.FC = () => {
  const { navigateAstrologer } = useApp();
  const { account } = useAstrologerLive();
  const [data, setData] = useState<Awaited<ReturnType<typeof astrologerPortalApi.getDashboard>> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await astrologerPortalApi.getDashboard();
        if (active) setData(res);
      } catch (err: any) {
        if (active) setError(err?.message || 'Unable to load dashboard.');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (isLoading) {
    return (
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
        Loading live practitioner dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-rose-50 rounded-2xl border border-rose-200 p-6 text-xs text-rose-800">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  const m = data.metrics;
  const profile = data.astrologer.profile || account?.profile;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#85420E]">
            Astrologer Dashboard · {data.astrologer.loginId}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#5C3008] mt-1">
            Namaste, {profile?.name || data.astrologer.loginId}
          </h1>
          <p className="text-xs text-[#6B4A35] mt-1">
            Live practitioner metrics loaded directly from your AstroMilaan account.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigateAstrologer('/astrologer/requests')}
          className="px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs cursor-pointer shrink-0"
        >
          View Requests ({m.pendingRequests})
        </button>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[#85420E]">
            <span className="text-[11px] font-semibold">Pending Requests</span>
            <Inbox className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-[#5C3008] tabular-nums">{m.pendingRequests}</p>
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[#85420E]">
            <span className="text-[11px] font-semibold">Scheduled / Active</span>
            <CalendarDays className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-[#5C3008] tabular-nums">
            {m.scheduledConsultations + m.activeConsultations}
          </p>
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[#85420E]">
            <span className="text-[11px] font-semibold">Completed</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-[#5C3008] tabular-nums">{m.completedConsultations}</p>
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[#85420E]">
            <span className="text-[11px] font-semibold">Est. Net Share (85%)</span>
            <Wallet className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-[#5C3008] tabular-nums">
            ₹{m.estimatedPractitionerShare.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Secondary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 flex items-center gap-3">
          <Star className="w-5 h-5 text-[#D99B26]" />
          <div>
            <p className="font-bold text-[#5C3008]">{m.rating > 0 ? `${m.rating.toFixed(1)} / 5` : 'No reviews yet'}</p>
            <p className="text-[#7A5B47]">{m.reviewsCount} verified reviews</p>
          </div>
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 flex items-center gap-3">
          <Radio className="w-5 h-5 text-[#85420E]" />
          <div>
            <p className="font-bold text-[#5C3008]">{m.liveSessionsCount} Live Sessions</p>
            <p className="text-[#7A5B47]">Scheduled in portal</p>
          </div>
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 flex items-center gap-3">
          <Clock className="w-5 h-5 text-[#85420E]" />
          <div>
            <p className="font-bold text-[#5C3008]">₹{profile?.chatRatePerMinute || 0} / ₹{profile?.audioRatePerMinute || 0} / ₹{profile?.videoRatePerMinute || 0}</p>
            <p className="text-[#7A5B47]">Chat / Audio / Video rates per min</p>
          </div>
        </div>
      </div>

      {/* Recent Consultations & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 space-y-3">
          <h2 className="font-serif text-lg font-semibold text-[#5C3008]">Recent Consultations</h2>
          {data.recentConsultations.length === 0 ? (
            <p className="text-xs text-[#7A5B47] py-4 text-center">No consultations booked yet.</p>
          ) : (
            <div className="space-y-2">
              {data.recentConsultations.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-[#FAF3E3]/70 border border-[#EFE1C6] text-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#3D2E1E]">{c.customerName}</p>
                    <p className="text-[#7A5B47] uppercase text-[11px]">{c.type} · {c.scheduledDate} · {c.scheduledTimeSlot}</p>
                  </div>
                  <span className="font-bold text-[#5C3008] uppercase text-[10px]">{c.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 space-y-3">
          <h2 className="font-serif text-lg font-semibold text-[#5C3008]">Recent Account Activity</h2>
          {data.recentActivity.length === 0 ? (
            <p className="text-xs text-[#7A5B47] py-4 text-center">No activity logged yet.</p>
          ) : (
            <div className="space-y-2">
              {data.recentActivity.slice(0, 6).map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[#FAF3E3]/70 border border-[#EFE1C6] text-xs">
                  <p className="font-semibold text-[#3D2E1E]">{a.summary}</p>
                  <p className="text-[11px] text-[#7A5B47]">{new Date(a.createdAt).toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
