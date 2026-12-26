import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';

export const AstrologerConsultationsView: React.FC = () => {
  const [consultations, setConsultations] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await astrologerPortalApi.getConsultations(filter);
      setConsultations(res.consultations);
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (id: string, status: string) => {
    setBusyId(id);
    try {
      await astrologerPortalApi.updateConsultationStatus(id, status);
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#85420E]" />
            <span>My Consultations</span>
          </h1>
          <p className="text-xs text-[#6B4A35] mt-1">Manage scheduled, active, and completed consultations.</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#3D2E1E]"
        >
          <option value="all">All Statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="declined">Declined</option>
        </select>
      </div>

      {isLoading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          Loading consultations...
        </div>
      ) : consultations.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          No consultations found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {consultations.map((c) => (
            <div key={c.id} className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-[#5C3008]">{c.customerName}</span>
                  <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded-sm bg-[#FFF6DF] border border-[#E6C57E] text-[#85420E]">
                    {c.status}
                  </span>
                </div>
                <p className="text-[#7A5B47] uppercase">{c.type} · {c.durationMinutes} mins · ₹{c.fee}</p>
                <p className="text-[#4A3B2C]">{c.scheduledDate} · {c.scheduledTimeSlot}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {c.status === 'scheduled' && (
                  <button
                    disabled={busyId === c.id}
                    onClick={() => void updateStatus(c.id, 'in_progress')}
                    className="px-3 py-1.5 rounded-lg bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold cursor-pointer"
                  >
                    Start Session
                  </button>
                )}
                {c.status === 'in_progress' && (
                  <button
                    disabled={busyId === c.id}
                    onClick={() => void updateStatus(c.id, 'completed')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
