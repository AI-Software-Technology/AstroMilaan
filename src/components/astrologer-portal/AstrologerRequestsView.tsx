import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Inbox, XCircle } from 'lucide-react';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';

export const AstrologerRequestsView: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await astrologerPortalApi.getConsultations('requested');
      setRequests(res.consultations);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDecision = async (id: string, status: 'scheduled' | 'declined') => {
    setBusyId(id);
    setMessage(null);
    try {
      await astrologerPortalApi.updateConsultationStatus(id, status);
      setMessage(`Request ${status === 'scheduled' ? 'accepted' : 'declined'} successfully.`);
      await load();
    } catch (err: any) {
      setMessage(err?.message || 'Unable to update request.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
        <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
          <Inbox className="w-5 h-5 text-[#85420E]" />
          <span>Consultation Requests</span>
        </h1>
        <p className="text-xs text-[#6B4A35] mt-1">Accept or decline incoming consultation bookings for your account.</p>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-[#FFF6DF] border border-[#DFC48F] text-xs text-[#5C3008]">
          {message}
        </div>
      )}

      {isLoading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          Loading consultation requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          No pending consultation requests right now.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((c) => (
            <div key={c.id} className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <p className="font-bold text-sm text-[#5C3008]">{c.customerName}</p>
                <p className="text-[#7A5B47] uppercase">{c.type} · {c.durationMinutes} mins · Fee ₹{c.fee}</p>
                <p className="text-[#4A3B2C]">{c.scheduledDate} · {c.scheduledTimeSlot}</p>
                {c.notes && <p className="text-[#6B4A35]">Notes: {c.notes}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  disabled={busyId === c.id}
                  onClick={() => void handleDecision(c.id, 'scheduled')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept</span>
                </button>
                <button
                  disabled={busyId === c.id}
                  onClick={() => void handleDecision(c.id, 'declined')}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Decline</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
