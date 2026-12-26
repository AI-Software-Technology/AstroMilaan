import React from 'react';
import { MessageSquare, Info } from 'lucide-react';

export const AstrologerChatsView: React.FC = () => {
  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
        <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#85420E]" />
          <span>Astrologer Chats</span>
        </h1>
        <p className="text-xs text-[#6B4A35] mt-1">Direct messaging workspace for active client consultations.</p>
      </div>

      <div className="rounded-xl border border-[#DFC48F] bg-[#FFF6DF] px-4 py-3 text-xs text-[#5C3008] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" />
        <span>
          Real-time WebSocket chat delivery is not yet connected to a live messaging broker in this phase. No sample or simulated conversations are shown as live customer chats.
        </span>
      </div>

      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-10 text-center text-xs text-[#7A5B47]">
        No live chat threads available yet.
      </div>
    </div>
  );
};
