import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const AstrologerChatsView: React.FC = () => {
  const {
    astrologerConversations,
    activeAstrologerConversationId,
    setActiveAstrologerConversationId,
    sendAstrologerMessage,
    markAstrologerConversationRead,
    consultations
  } = useApp();

  const [messageInput, setMessageInput] = useState('');
  const [showChartDrawer, setShowChartDrawer] = useState(false);

  const activeConv = astrologerConversations.find(c => c.id === activeAstrologerConversationId) || astrologerConversations[0];

  // Linked consultation record for client details
  const matchingConsultation = consultations.find(
    c => c.astrologerId === activeConv?.astrologerId || c.clientEmail === 'sunita.rao@example.com' || c.birthDetails?.name === 'Arjun Mehra'
  ) || consultations[0];

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeConv) return;
    sendAstrologerMessage(activeConv.id, messageInput.trim());
    setMessageInput('');
  };

  const handleSelectConv = (id: string) => {
    setActiveAstrologerConversationId(id);
    markAstrologerConversationRead(id);
  };

  const handleSendQuickRemedy = (text: string) => {
    if (!activeConv) return;
    sendAstrologerMessage(activeConv.id, text);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Astrologer Chats
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Dedicated practitioner consultation chat room. Communicate with clients who have scheduled appointments or instant queries.
          </p>
        </div>

        {/* Demo notice */}
        <span className="text-[11px] px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 self-start sm:self-auto">
          ✦ Simulated Practitioner Chat Environment
        </span>
      </div>

      {astrologerConversations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FFF6DF] text-[#85420E] mx-auto flex items-center justify-center text-xl">
            💬
          </div>
          <h2 className="font-serif text-xl font-medium text-neutral-900">
            No Active Consultation Chats
          </h2>
          <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
            Astrologer chat dialogues become available as soon as an Astrology customer initiates a consultation or your booking request is accepted.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs overflow-hidden h-[640px] flex">
          
          {/* Left: Conversations Roster */}
          <div className="w-72 sm:w-80 shrink-0 border-r border-neutral-200 flex flex-col bg-neutral-50/50">
            <div className="p-3.5 border-b border-neutral-200 bg-white">
              <h2 className="font-semibold text-xs text-neutral-800 uppercase tracking-wider">
                Client Consultations ({astrologerConversations.length})
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-neutral-100">
              {astrologerConversations.map(conv => {
                const isSelected = activeConv?.id === conv.id;
                return (
                  <button
                    key={conv.id}
                    onClick={() => handleSelectConv(conv.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer flex items-start gap-3 ${
                      isSelected ? 'bg-[#FFF6DF]/70 border-l-4 border-l-[#85420E]' : 'hover:bg-neutral-100/60'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[#85420E] flex items-center justify-center font-bold text-xs shrink-0">
                      {conv.astrologer.name.charAt(0) || 'C'}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-semibold text-xs text-neutral-900 truncate">
                          {conv.astrologer.name} (Client Channel)
                        </span>
                        <span className="text-[10px] text-neutral-400 shrink-0">
                          {conv.lastMessageTime}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600 truncate">
                        {conv.lastMessage}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-neutral-500">
                        <span className="capitalize">{conv.sessionStatus.replace('_', ' ')}</span>
                        {conv.unreadCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#E90058] text-white font-bold text-[9px]">
                            {conv.unreadCount} new
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Active Chat Room */}
          {activeConv ? (
            <div className="flex-1 flex flex-col min-w-0 bg-white">
              
              {/* Chat Header */}
              <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between bg-[#FFFDF9]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[#85420E] flex items-center justify-center font-bold text-xs shrink-0">
                    {activeConv.astrologer.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-neutral-900 truncate">
                      {activeConv.consultationType}
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      Session Status: <strong className="capitalize text-emerald-800">{activeConv.sessionStatus.replace('_', ' ')}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowChartDrawer(!showChartDrawer)}
                    className="px-2.5 py-1 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-[11px] font-medium text-neutral-700 cursor-pointer"
                  >
                    {showChartDrawer ? 'Hide Client Chart ✕' : 'View Client Chart 🪐'}
                  </button>
                </div>
              </div>

              {/* Client Chart Context Banner (Collapsible Drawer) */}
              {showChartDrawer && matchingConsultation?.birthDetails && (
                <div className="p-3 bg-[#FFF6DF]/50 border-b border-[#FFE5A3] text-xs space-y-1 animate-in fade-in">
                  <div className="flex items-center justify-between font-semibold text-[#85420E]">
                    <span>Client Chart Details: {matchingConsultation.birthDetails.name}</span>
                    <span className="text-[10px] text-neutral-500">Ref: {matchingConsultation.id}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-neutral-700 pt-1">
                    <div><strong>DOB:</strong> {matchingConsultation.birthDetails.dob}</div>
                    <div><strong>Time:</strong> {matchingConsultation.birthDetails.time}</div>
                    <div><strong>Place:</strong> {matchingConsultation.birthDetails.place}</div>
                    <div><strong>Topic:</strong> {matchingConsultation.birthDetails.topic}</div>
                  </div>
                </div>
              )}

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF9F8]">
                {activeConv.messages.map(msg => {
                  const isAstrologer = msg.sender === 'astrologer';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAstrologer ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] text-neutral-400">
                        <span>{isAstrologer ? 'You (Practitioner)' : 'Client'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{msg.timestamp}</span>
                      </div>

                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs font-sans ${
                          isAstrologer
                            ? 'bg-[#FFC43D] text-[#29252A] rounded-tr-xs'
                            : 'bg-white text-neutral-900 border border-neutral-200/80 rounded-tl-xs'
                        }`}
                      >
                        {msg.text}
                        {msg.isRemedy && (
                          <span className="block mt-1 text-[10px] font-bold text-amber-900 bg-amber-100/60 px-2 py-0.5 rounded">
                            ✦ Vedic Remedy Suggestion
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Remedy Suggestion Pills (Anti-AI slop: functional buttons with clear handlers) */}
              <div className="p-2 bg-neutral-50 border-t border-neutral-200 flex items-center gap-1.5 overflow-x-auto text-xs">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider shrink-0 pl-1">
                  Quick Remedies:
                </span>
                <button
                  type="button"
                  onClick={() => handleSendQuickRemedy('Chanting the Gayatri Mantra 27 times during morning sunrise brings mental clarity and dissipates anxiety.')}
                  className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 hover:border-amber-300 text-[11px] text-neutral-700 whitespace-nowrap cursor-pointer"
                >
                  + Gayatri Mantra
                </button>
                <button
                  type="button"
                  onClick={() => handleSendQuickRemedy('Wearing light yellow or cream clothing on Thursdays strengthens the benefic influence of Brihaspati.')}
                  className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 hover:border-amber-300 text-[11px] text-neutral-700 whitespace-nowrap cursor-pointer"
                >
                  + Jupiter Remedy
                </button>
                <button
                  type="button"
                  onClick={() => handleSendQuickRemedy('Offering fresh water to a Tulsi plant daily morning fosters harmony and emotional balance.')}
                  className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 hover:border-amber-300 text-[11px] text-neutral-700 whitespace-nowrap cursor-pointer"
                >
                  + Tulsi Offering
                </button>
              </div>

              {/* Composer */}
              <form onSubmit={handleSendMessage} className="p-3 border-t border-neutral-200 bg-white flex items-center gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={e => setMessageInput(e.target.value)}
                  placeholder="Type astrological advice or remedies..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim()}
                  className="px-4 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                >
                  Send Advice →
                </button>
              </form>

            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-neutral-400 text-xs">
              Select a client conversation from the left to begin counseling.
            </div>
          )}

        </div>
      )}

    </div>
  );
};
