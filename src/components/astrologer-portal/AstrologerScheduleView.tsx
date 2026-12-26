import React, { useState } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';
import { useAstrologerLive } from './AstrologerLiveContext';

export const AstrologerScheduleView: React.FC = () => {
  const { account, setAuthenticatedAccount, toggleOnline } = useAstrologerLive();
  const profile = account?.profile;
  const [newSlot, setNewSlot] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const slots = profile?.availableSlots || [];

  const saveSlots = async (nextSlots: string[]) => {
    setIsSaving(true);
    setMsg(null);
    try {
      const res = await astrologerPortalApi.updateAvailability({ availableSlots: nextSlots });
      setAuthenticatedAccount(res.astrologer);
      setMsg('Availability schedule saved.');
    } catch (err: any) {
      setMsg(err?.message || 'Unable to save schedule.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSlot.trim();
    if (!trimmed || slots.includes(trimmed)) return;
    setNewSlot('');
    void saveSlots([...slots, trimmed]);
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#85420E]" />
            <span>Availability &amp; Schedule</span>
          </h1>
          <p className="text-xs text-[#6B4A35] mt-1">Control your online status and bookable consultation time slots.</p>
        </div>
        <button
          type="button"
          onClick={() => void toggleOnline()}
          className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
            profile?.isOnline
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-white border-[#DFC48F] text-[#5C3008]'
          }`}
        >
          {profile?.isOnline ? 'Currently Online' : 'Currently Offline'}
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-[#FFF6DF] border border-[#DFC48F] text-xs text-[#5C3008]">
          {msg}
        </div>
      )}

      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 space-y-4">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            value={newSlot}
            onChange={(e) => setNewSlot(e.target.value)}
            placeholder="e.g., Tomorrow, 11:00 AM"
            className="flex-1 px-3.5 py-2 rounded-xl border border-[#DFC48F] bg-white text-xs"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Slot</span>
          </button>
        </form>

        {slots.length === 0 ? (
          <p className="text-xs text-[#7A5B47] py-4 text-center">No consultation slots added yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {slots.map((slot) => (
              <div key={slot} className="px-3.5 py-2.5 rounded-xl bg-[#FAF3E3]/70 border border-[#E8D0A3] flex items-center justify-between text-xs">
                <span className="font-semibold text-[#3D2E1E]">{slot}</span>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void saveSlots(slots.filter((s) => s !== slot))}
                  className="text-rose-700 hover:text-rose-900 cursor-pointer"
                  aria-label={`Remove ${slot}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
