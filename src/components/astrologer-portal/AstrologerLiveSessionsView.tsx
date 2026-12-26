import React, { useCallback, useEffect, useState } from 'react';
import { Info, Plus, Radio } from 'lucide-react';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';

export const AstrologerLiveSessionsView: React.FC = () => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await astrologerPortalApi.getLiveSessions();
      setSessions(res.sessions);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !topic.trim() || !scheduledTime.trim()) return;
    setIsSaving(true);
    setMsg(null);
    try {
      await astrologerPortalApi.createLiveSession({ title, topic, scheduledTime });
      setTitle('');
      setTopic('');
      setScheduledTime('');
      setMsg('Live session scheduled in database.');
      await load();
    } catch (err: any) {
      setMsg(err?.message || 'Unable to schedule live session.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
        <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
          <Radio className="w-5 h-5 text-[#85420E]" />
          <span>Live Sessions</span>
        </h1>
        <p className="text-xs text-[#6B4A35] mt-1">Schedule upcoming live Q&amp;A sessions persisted in MongoDB.</p>
      </div>

      <div className="rounded-xl border border-[#DFC48F] bg-[#FFF6DF] px-4 py-3 text-xs text-[#5C3008] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" />
        <span>
          Session scheduling is live in MongoDB. Real-time audio/video broadcasting requires an external WebRTC/streaming provider that is not yet configured.
        </span>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</div>
      )}

      <form onSubmit={handleSchedule} className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Session title"
          className="px-3 py-2 rounded-xl border border-[#DFC48F] bg-white"
        />
        <input
          type="text"
          required
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic (e.g. Saturn Transit)"
          className="px-3 py-2 rounded-xl border border-[#DFC48F] bg-white"
        />
        <input
          type="text"
          required
          value={scheduledTime}
          onChange={(e) => setScheduledTime(e.target.value)}
          placeholder="e.g. Friday, 7:00 PM IST"
          className="px-3 py-2 rounded-xl border border-[#DFC48F] bg-white"
        />
        <button
          type="submit"
          disabled={isSaving}
          className="px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Schedule</span>
        </button>
      </form>

      {isLoading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          Loading scheduled sessions...
        </div>
      ) : sessions.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          No live sessions scheduled yet.
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-[#5C3008]">{s.title}</p>
                <p className="text-[#7A5B47]">{s.topic} · {s.scheduled_time}</p>
              </div>
              <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded-sm bg-[#FFF6DF] border border-[#E6C57E] text-[#85420E]">
                {s.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
