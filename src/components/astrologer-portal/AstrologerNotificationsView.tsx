import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';

export const AstrologerNotificationsView: React.FC = () => {
  const [items, setItems] = useState<Array<{ id: string; eventType: string; summary: string; actorRole: string; createdAt: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await astrologerPortalApi.getNotifications();
        if (active) setItems(res.notifications);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
        <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#85420E]" />
          <span>Notifications &amp; Account Activity</span>
        </h1>
        <p className="text-xs text-[#6B4A35] mt-1">Real audit and activity updates scoped to your astrologer account.</p>
      </div>

      {isLoading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          Loading notifications...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-8 text-center text-xs text-[#7A5B47]">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.id} className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-[#3D2E1E]">{item.summary}</p>
                <p className="text-[11px] text-[#7A5B47]">{item.eventType} · {item.actorRole}</p>
              </div>
              <span className="text-[11px] text-[#7A5B47] shrink-0">
                {new Date(item.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
