import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const LiveRoomModal: React.FC = () => {
  const { 
    activeLiveRoom, 
    closeLiveRoom, 
    sendLiveChatMessage, 
    astrologers, 
    openBookSessionModal,
    startAstroTrial 
  } = useApp();

  const [inputChat, setInputChat] = useState('');

  if (!activeLiveRoom) return null;

  const session = activeLiveRoom;
  const astro = astrologers.find(a => a.id === session.astrologerId) || astrologers[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputChat.trim()) return;
    sendLiveChatMessage(inputChat);
    setInputChat('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-neutral-950 rounded-2xl max-w-5xl w-full h-[90vh] max-h-[800px] flex flex-col lg:flex-row border border-neutral-800 shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={closeLiveRoom}
          className="absolute top-4 right-4 z-30 w-9 h-9 rounded-full bg-neutral-900/80 border border-neutral-700 flex items-center justify-center text-white hover:bg-neutral-800 transition-colors cursor-pointer shadow-md"
        >
          ✕
        </button>

        {/* Video Player Column */}
        <div className="lg:w-2/3 h-1/2 lg:h-full relative bg-black flex flex-col justify-between">
          {/* Top Video Header */}
          <div className="absolute top-0 left-0 right-0 z-20 p-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded bg-rose-600 text-white text-[10px] font-bold tracking-wider flex items-center gap-1.5 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                DEMO LIVE
              </span>
              <span className="text-xs text-white/90 font-medium">
                👁 {session.viewerCount} Viewers (Demo)
              </span>
            </div>
          </div>

          {/* Main Video Artwork */}
          <div className="w-full h-full relative">
            <ImageWithFallback
              src={session.streamImage}
              alt={session.topic}
              fallbackTitle={session.topic}
              className="w-full h-full object-cover filter brightness-95"
            />
          </div>

          {/* Bottom Stream Details Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 bg-gradient-to-t from-black via-black/70 to-transparent text-white space-y-2 z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-[#FFC43D] bg-neutral-800 shrink-0">
                <ImageWithFallback
                  src={session.astrologerPhoto}
                  alt={session.astrologerName}
                  fallbackTitle={session.astrologerName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif text-lg font-medium text-white truncate">
                  {session.topic}
                </h3>
                <p className="text-xs text-[#FFC43D]">
                  Hosted by {session.astrologerName} ({session.astrologerTitle})
                </p>
              </div>
            </div>

            {/* Book Private Consultation Direct Action */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  closeLiveRoom();
                  openBookSessionModal(astro, 'video');
                }}
                className="px-4 py-2 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold tracking-wide transition-colors cursor-pointer shadow-xs"
              >
                Book Private Consultation →
              </button>
              <button
                onClick={() => {
                  closeLiveRoom();
                  startAstroTrial(astro, 'chat');
                }}
                className="px-3 py-2 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Try 2-Min Free Chat Trial
              </button>
            </div>
          </div>
        </div>

        {/* Live Chat Column */}
        <div className="lg:w-1/3 h-1/2 lg:h-full bg-neutral-900 border-t lg:border-t-0 lg:border-l border-neutral-800 flex flex-col justify-between">
          {/* Chat Header */}
          <div className="p-4 border-b border-neutral-800 flex items-center justify-between text-xs text-neutral-300">
            <span className="font-semibold text-white">Live Stream Chat</span>
            <span className="text-[11px] text-neutral-400">Simulated Participants</span>
          </div>

          {/* Chat Message List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {session.chatMessages.map(msg => (
              <div key={msg.id} className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#FFC43D]">{msg.user}</span>
                  {msg.badge && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-900/60 text-amber-200 border border-amber-700/50">
                      {msg.badge}
                    </span>
                  )}
                  <span className="text-[10px] text-neutral-500">{msg.time}</span>
                </div>
                <p className="text-neutral-200 leading-normal pl-0.5">
                  {msg.text}
                </p>
              </div>
            ))}
          </div>

          {/* Message Input Form */}
          <form onSubmit={handleSend} className="p-3 border-t border-neutral-800 flex items-center gap-2 bg-neutral-950">
            <input
              type="text"
              value={inputChat}
              onChange={e => setInputChat(e.target.value)}
              placeholder="Ask a question in live chat..."
              className="flex-1 px-3 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-[#FFC43D]"
            />
            <button
              type="submit"
              disabled={!inputChat.trim()}
              className="px-3 py-2 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] disabled:opacity-40 text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs"
            >
              Send
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
