import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface Message {
  id: string;
  sender: 'user' | 'partner';
  text: string;
  timestamp: string;
}

export const PartnerChatModal: React.FC = () => {
  const { 
    partnerChatProfile, 
    closePartnerChat, 
    startPartnerCall,
    openMatrimonialChatView,
    showToast 
  } = useApp();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm1',
      sender: 'partner',
      text: 'Hi Arjun! It is truly delightful to connect here. I really enjoyed reading about your interest in sustainable architecture.',
      timestamp: 'Yesterday 8:15 PM'
    },
    {
      id: 'm2',
      sender: 'user',
      text: 'Thank you Ananya! I was drawn to your visual design portfolio as well. How has your week been in Bengaluru?',
      timestamp: 'Yesterday 8:22 PM'
    },
    {
      id: 'm3',
      sender: 'partner',
      text: 'Quite productive! We just finished a brand sprint for our payment app. Would love to have a short video call if you have a moment this evening.',
      timestamp: 'Today 10:14 AM'
    }
  ]);

  const [inputVal, setInputVal] = useState('');

  if (!partnerChatProfile) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    const newMsg: Message = {
      id: `m_${Date.now()}`,
      sender: 'user',
      text: inputVal.trim(),
      timestamp: 'Just now'
    };

    setMessages(prev => [...prev, newMsg]);
    setInputVal('');

    // Simulate polite partner reply after a brief moment
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        {
          id: `m_rep_${Date.now()}`,
          sender: 'partner',
          text: 'That sounds wonderful! Looking forward to talking more.',
          timestamp: 'Just now'
        }
      ]);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-xl w-full h-[620px] max-h-[90vh] border border-neutral-200 shadow-2xl flex flex-col overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Chat Header */}
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <ImageWithFallback
              src={partnerChatProfile.photoUrl}
              alt={`Portrait of ${partnerChatProfile.name}`}
              fallbackTitle={partnerChatProfile.name}
              className="w-10 h-10 rounded-full object-cover border border-neutral-200 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg font-medium text-neutral-900 leading-tight">
                  {partnerChatProfile.name}
                </h3>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-medium">
                  Connected
                </span>
              </div>
              <p className="text-[11px] text-neutral-500">
                End-to-End Encrypted Partner Chat (Demo)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Audio Call trigger */}
            <button
              onClick={() => {
                closePartnerChat();
                startPartnerCall(partnerChatProfile, 'audio');
              }}
              className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer"
              title="Start Audio Call (2-min demo trial)"
            >
              <svg className="w-4 h-4 text-[#BB0647]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </button>

            {/* Video Call trigger */}
            <button
              onClick={() => {
                closePartnerChat();
                startPartnerCall(partnerChatProfile, 'video');
              }}
              className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700 transition-colors cursor-pointer"
              title="Start Video Call (2-min demo trial)"
            >
              <svg className="w-4 h-4 text-[#BB0647]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>

            {/* Open in Dedicated Panel */}
            <button
              onClick={() => {
                const p = partnerChatProfile;
                closePartnerChat();
                if (p) openMatrimonialChatView(p);
              }}
              className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600 hover:text-[#BB0647] transition-colors cursor-pointer"
              title="Open in Dedicated Matrimonial Chats Panel"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>

            {/* Close */}
            <button
              onClick={closePartnerChat}
              className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition-colors cursor-pointer ml-1"
              aria-label="Close Chat"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF9F8]">
          <div className="text-center py-2">
            <span className="text-[10px] text-neutral-600 bg-white px-2.5 py-1 rounded border border-neutral-200 shadow-2xs">
              Direct connection accepted on Oct 14, 2026. Private chat unlocked.
            </span>
          </div>

          {messages.map(msg => {
            const isUser = msg.sender === 'user';
            return (
              <div 
                key={msg.id} 
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div 
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                    isUser 
                      ? 'bg-[#E90058] text-white rounded-br-xs' 
                      : 'bg-white text-neutral-800 border border-neutral-200/80 rounded-bl-xs shadow-2xs'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[10px] text-neutral-600 mt-1 px-1">
                  {msg.timestamp}
                </span>
              </div>
            );
          })}
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSend} className="p-3 border-t border-neutral-200 bg-white flex items-center gap-2 shrink-0">
          <input
            type="text"
            placeholder={`Message ${partnerChatProfile.name}...`}
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            className="flex-1 px-3.5 py-2 text-xs rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
          />
          <button
            type="submit"
            disabled={!inputVal.trim()}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              inputVal.trim()
                ? 'bg-[#E90058] hover:bg-[#BB0647] text-white'
                : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
            }`}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
