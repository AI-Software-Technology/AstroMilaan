import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ASTROLOGY_PACKAGES } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstroChatModal: React.FC = () => {
  const { 
    astroTrialSession, 
    endAstroTrial, 
    fastForwardAstroTrial, 
    continuePaidAstroSession,
    openAstrologerChatView 
  } = useApp();

  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<{ id: string; sender: 'user' | 'astrologer'; text: string; time: string }[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (astroTrialSession && astroTrialSession.type === 'chat') {
      // Seed initial welcoming message
      setMessages([
        {
          id: 'init_1',
          sender: 'astrologer',
          text: `Namaste! I am ${astroTrialSession.astrologer.name}. Welcome to our private consultation session. Please share your birth details or primary question, and I will examine your planetary houses.`,
          time: 'Just now'
        }
      ]);
    }
  }, [astroTrialSession?.astrologer.id, astroTrialSession?.type]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!astroTrialSession || astroTrialSession.type !== 'chat') return null;

  const { astrologer, secondsLeft, isTrialExpired, activePackage } = astroTrialSession;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userText = inputMessage.trim();
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setMessages(prev => [...prev, {
      id: 'usr_' + Date.now(),
      sender: 'user',
      text: userText,
      time: nowTime
    }]);

    setInputMessage('');
    setIsTyping(true);

    // Simulate Astrologer reply
    setTimeout(() => {
      setIsTyping(false);
      const responses = [
        `Looking at your current planetary transit through the 9th house, Jupiter's aspect brings favorable expansion in the coming season. What specific milestone would you like to clarify?`,
        `Your ascendant degree suggests a strong intellectual foundation. For relationship and family harmony, balancing the Moon and Venus positions through morning meditation will bring grounding.`,
        `The current Mahadasha cycle is shifting toward a career stabilization period. Let us examine your transit chart in detail.`
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setMessages(prev => [...prev, {
        id: 'astro_' + Date.now(),
        sender: 'astrologer',
        text: randomResponse,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-2xl w-full h-[90vh] max-h-[750px] flex flex-col border border-amber-200 shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Chat Top Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-200 bg-[#FFFDF9] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#FFC43D]/50 bg-amber-50">
              <ImageWithFallback
                src={astrologer.photoUrl}
                alt={astrologer.name}
                fallbackTitle={astrologer.name}
                fallbackCategory="Astrologer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-base font-medium text-neutral-900 truncate">
                  {astrologer.name}
                </h3>
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Online (Demo)" />
              </div>
              <p className="text-xs text-neutral-500 truncate">{astrologer.title}</p>
            </div>
          </div>

          {/* Trial Timer Display & Fast Forward Button */}
          <div className="flex items-center gap-3 shrink-0">
            <div className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 ${
              isTrialExpired 
                ? 'bg-rose-50 border-rose-200 text-rose-700' 
                : activePackage
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-[#FFF6DF] border-[#FFC43D] text-[#85420E]'
            }`}>
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                {activePackage ? 'Active Package:' : 'Trial Left:'}
              </span>
              <span className="font-mono text-sm font-bold">
                {formatTime(secondsLeft)}
              </span>
            </div>

            {!isTrialExpired && !activePackage && (
              <button
                onClick={fastForwardAstroTrial}
                className="text-[11px] font-medium text-neutral-500 hover:text-neutral-800 underline cursor-pointer"
                title="Fast forward trial to test expiration banner"
              >
                Fast-Forward
              </button>
            )}

            <button
              onClick={() => {
                const astro = astrologer;
                endAstroTrial();
                openAstrologerChatView(astro);
              }}
              className="p-1.5 text-neutral-500 hover:text-[#85420E] rounded-md cursor-pointer"
              title="Open in Dedicated Astrologer Chats Panel"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>

            <button
              onClick={endAstroTrial}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-md cursor-pointer"
              title="Close Chat"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Simulated Demo Disclaimer Banner */}
        <div className="px-4 py-1.5 bg-amber-50/80 border-b border-amber-200 text-[11px] text-[#85420E] flex items-center justify-between">
          <span>✦ Simulated Chat Consultation (Demo Mode — 2-minute complimentary preview)</span>
          <span className="font-semibold">Encrypted</span>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#FAF9F6]">
          {messages.map(msg => (
            <div 
              key={msg.id} 
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-2xs ${
                msg.sender === 'user'
                  ? 'bg-[#FFC43D] text-[#29252A] rounded-tr-xs font-normal'
                  : 'bg-white border border-neutral-200 text-neutral-800 rounded-tl-xs'
              }`}>
                {msg.text}
              </div>
              <span className="text-[10px] text-neutral-400 mt-1 px-1">
                {msg.time}
              </span>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-1.5 text-neutral-400 text-xs pl-2">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce delay-100" />
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce delay-200" />
              <span className="ml-1 text-[11px] italic">{astrologer.name} is typing chart reading...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* TRIAL EXPIRED PACKAGE BANNER (Section 10) */}
        {isTrialExpired && (
          <div className="p-4 bg-[#FFF6DF] border-t-2 border-[#FFC43D] animate-in slide-in-from-bottom-2 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-serif text-sm font-semibold text-neutral-900 block">
                  Simulated 2-Minute Free Trial Ended
                </span>
                <p className="text-[11px] text-neutral-600">
                  Select a consultation package below to continue your private discussion with {astrologer.name}.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#85420E] bg-white px-2 py-0.5 rounded border border-[#FFC43D]/60">
                Demo Allowance
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ASTROLOGY_PACKAGES.map(pkg => (
                <button
                  key={pkg.id}
                  onClick={() => continuePaidAstroSession(pkg)}
                  className="p-2.5 rounded-lg bg-white border border-neutral-300 hover:border-[#FFC43D] text-left transition-colors cursor-pointer text-xs"
                >
                  <span className="font-semibold text-neutral-900 block truncate">{pkg.name}</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-mono font-bold text-[#85420E]">₹{pkg.price}</span>
                    <span className="text-[10px] text-neutral-500">{pkg.durationMinutes} Mins</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 sm:p-4 bg-white border-t border-neutral-200 flex items-center gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={e => setInputMessage(e.target.value)}
            disabled={isTrialExpired}
            placeholder={
              isTrialExpired 
                ? "Select a package above to continue conversation..." 
                : "Type your query or birth detail (e.g. 15 Aug 1994, 10:20 AM)..."
            }
            className="flex-1 px-4 py-2.5 rounded-lg border border-neutral-300 text-xs focus:ring-2 focus:ring-[#FFC43D] focus:outline-none disabled:bg-neutral-100 text-neutral-900"
          />
          <button
            type="submit"
            disabled={isTrialExpired || !inputMessage.trim()}
            className="px-5 py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] disabled:opacity-40 text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs"
          >
            Send
          </button>
        </form>

      </div>
    </div>
  );
};
