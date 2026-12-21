import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { PartnerConversation } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const MatrimonialChatsView: React.FC = () => {
  const {
    matrimonialConversations,
    activePartnerConversationId,
    setActivePartnerConversationId,
    sendPartnerMessage,
    markPartnerConversationRead,
    startPartnerCall,
    setSelectedProfile,
    setCurrentTab,
    callLogs
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [showCallHistoryDropdown, setShowCallHistoryDropdown] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Filter conversations by accepted connections & search query
  const filteredConversations = matrimonialConversations.filter(conv => {
    // Strictly accepted connections only
    const isAccepted = conv.profile.connectionStatus === 'accepted';
    if (!isAccepted) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      conv.profile.name.toLowerCase().includes(q) ||
      conv.profile.occupation.toLowerCase().includes(q) ||
      conv.profile.location.toLowerCase().includes(q)
    );
  });

  // Current active conversation
  const activeConversation = matrimonialConversations.find(
    c => c.id === activePartnerConversationId
  ) || filteredConversations[0] || null;

  // Auto-select first conversation if none selected on desktop
  useEffect(() => {
    if (!activePartnerConversationId && filteredConversations.length > 0) {
      setActivePartnerConversationId(filteredConversations[0].id);
    }
  }, [activePartnerConversationId, filteredConversations, setActivePartnerConversationId]);

  // Mark conversation read when opened
  useEffect(() => {
    if (activeConversation && activeConversation.unreadCount > 0) {
      markPartnerConversationRead(activeConversation.id);
    }
  }, [activeConversation, markPartnerConversationRead]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages, isTyping]);

  const handleSelectConversation = (conv: PartnerConversation) => {
    setActivePartnerConversationId(conv.id);
    markPartnerConversationRead(conv.id);
    setMobileView('chat');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConversation) return;

    const text = inputText.trim();
    setInputText('');
    sendPartnerMessage(activeConversation.id, text);

    // Show simulated typing indicator
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
    }, 1400);
  };

  const handleQuickIcebreaker = (phrase: string) => {
    if (!activeConversation) return;
    sendPartnerMessage(activeConversation.id, phrase);
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
    }, 1400);
  };

  // Relevant call logs for the active conversation
  const relevantCallLogs = activeConversation 
    ? callLogs.filter(log => log.profileId === activeConversation.profileId)
    : [];

  return (
    <div className="bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-4 sm:py-6 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Editorial Page Header */}
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E90058]" />
              <p className="text-xs font-semibold tracking-wider uppercase text-[#BB0647]">
                Private Communication Channel
              </p>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
              Matrimonial Chats
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
              Encrypted, mutual conversations with your accepted partner connections only.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentTab('matches')}
              className="text-xs font-medium text-neutral-700 hover:text-[#BB0647] flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 transition-colors shadow-2xs"
            >
              <span>Explore More Matches</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Main 2-Pane Chat Panel */}
        <div className="bg-white rounded-2xl border border-rose-100 shadow-sm overflow-hidden flex flex-col md:flex-row h-[760px] max-h-[82vh]">
          
          {/* ========================================================= */}
          {/* LEFT PANE: Conversation List Sidebar */}
          {/* ========================================================= */}
          <aside className={`w-full md:w-80 lg:w-96 border-r border-neutral-200 flex flex-col shrink-0 bg-white ${
            mobileView === 'chat' ? 'hidden md:flex' : 'flex'
          }`}>
            
            {/* Sidebar Top: Search & Count */}
            <div className="p-4 border-b border-neutral-100 space-y-3 shrink-0 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Accepted Connections ({filteredConversations.length})
                </span>
                <span className="text-[11px] font-medium text-neutral-400">
                  Simulated Demo
                </span>
              </div>

              {/* Search Box */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by name, role, city..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-neutral-50 border border-neutral-200 focus:outline-hidden focus:border-[#BB0647] focus:bg-white transition-colors text-neutral-900 placeholder:text-neutral-400"
                />
                <svg
                  className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-2.5 text-xs text-neutral-400 hover:text-neutral-600 cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Conversation List Scroll Area */}
            <div className="flex-1 overflow-y-auto divide-y divide-neutral-100">
              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-neutral-500 space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#FCE5ED] flex items-center justify-center text-[#BB0647]">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <h3 className="font-serif text-sm font-medium text-neutral-800">
                    {searchQuery ? 'No matching connections' : 'No Accepted Connections Yet'}
                  </h3>
                  <p className="text-xs text-neutral-500 max-w-xs mx-auto leading-relaxed">
                    {searchQuery 
                      ? 'Try searching with another keyword or clearing the search.'
                      : 'When you accept a partner request or a member accepts your request, direct messaging appears here.'}
                  </p>
                  {!searchQuery && (
                    <button
                      onClick={() => setCurrentTab('requests')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#E90058] text-white hover:bg-[#BB0647] transition-colors shadow-2xs"
                    >
                      View Received Requests
                    </button>
                  )}
                </div>
              ) : (
                filteredConversations.map(conv => {
                  const isSelected = activeConversation?.id === conv.id;
                  const partner = conv.profile;

                  return (
                    <button
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv)}
                      className={`w-full p-4 text-left flex items-start gap-3 transition-colors cursor-pointer relative ${
                        isSelected 
                          ? 'bg-[#FCE5ED]/60 border-l-4 border-l-[#BB0647]' 
                          : 'hover:bg-neutral-50/80'
                      }`}
                    >
                      {/* Avatar with Online indicator */}
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 rounded-full overflow-hidden border border-neutral-200">
                          <ImageWithFallback
                            src={partner.photoUrl}
                            alt={partner.name}
                            fallbackTitle={partner.name}
                            fallbackCategory="Partner"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span 
                          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"
                          title="Online & Connected"
                        />
                      </div>

                      {/* Info & Last Message Snippet */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <h4 className="font-serif text-sm font-medium text-neutral-900 truncate">
                            {partner.name}
                          </h4>
                          <span className="text-[11px] text-neutral-400 shrink-0">
                            {conv.lastMessageTime}
                          </span>
                        </div>

                        {/* Unboxed Metadata: Age & Location */}
                        <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 mb-1 truncate">
                          <span>{partner.age} yrs</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{partner.occupation}</span>
                        </div>

                        <p className={`text-xs truncate ${
                          conv.unreadCount > 0 
                            ? 'font-semibold text-neutral-900' 
                            : 'text-neutral-500'
                        }`}>
                          {conv.lastMessage}
                        </p>
                      </div>

                      {/* Unread Counter Pill */}
                      {conv.unreadCount > 0 && (
                        <div className="shrink-0 self-center">
                          <span className="w-5 h-5 rounded-full bg-[#E90058] text-white text-[10px] font-bold flex items-center justify-center">
                            {conv.unreadCount}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Sidebar Footer Notice */}
            <div className="p-3 bg-neutral-50 border-t border-neutral-100 text-[11px] text-neutral-500 flex items-center gap-2">
              <span className="text-emerald-600 font-bold">✓</span>
              <span>Mutual verified connections only</span>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RIGHT PANE: Active Conversation Chat View */}
          {/* ========================================================= */}
          <main className={`flex-1 flex flex-col bg-[#FFFDFE] ${
            mobileView === 'list' ? 'hidden md:flex' : 'flex'
          }`}>
            {activeConversation ? (
              <>
                {/* Chat View Header */}
                <header className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-rose-100 bg-white flex items-center justify-between gap-3 shrink-0 shadow-2xs">
                  
                  {/* Left: Mobile back button + Partner identity */}
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => setMobileView('list')}
                      className="md:hidden p-1.5 -ml-1 text-neutral-600 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 cursor-pointer"
                      title="Back to conversation list"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    <div className="relative shrink-0">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-neutral-200">
                        <ImageWithFallback
                          src={activeConversation.profile.photoUrl}
                          alt={activeConversation.profile.name}
                          fallbackTitle={activeConversation.profile.name}
                          fallbackCategory="Partner"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-serif text-base sm:text-lg font-medium text-neutral-900 truncate">
                          {activeConversation.profile.name}
                        </h2>
                        <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-xs shrink-0">
                          Verified
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-500 truncate">
                        <span>{activeConversation.profile.age} yrs</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{activeConversation.profile.occupation}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{activeConversation.profile.location}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Partner Actions (Audio Call, Video Call, View Profile, Call History) */}
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    
                    {/* Audio Call */}
                    <button
                      onClick={() => startPartnerCall(activeConversation.profile, 'audio')}
                      className="p-2 sm:px-3 sm:py-1.5 text-neutral-700 hover:text-[#BB0647] hover:bg-rose-50 rounded-lg border border-neutral-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      title="Start voice call (120s free trial)"
                    >
                      <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span className="hidden sm:inline">Voice Call</span>
                    </button>

                    {/* Video Call */}
                    <button
                      onClick={() => startPartnerCall(activeConversation.profile, 'video')}
                      className="p-2 sm:px-3 sm:py-1.5 text-white bg-[#E90058] hover:bg-[#BB0647] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      title="Start face-to-face video call (120s free trial)"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span className="hidden sm:inline">Video Call</span>
                    </button>

                    {/* View Profile */}
                    <button
                      onClick={() => setSelectedProfile(activeConversation.profile)}
                      className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg border border-neutral-200 transition-colors cursor-pointer"
                      title="View complete partner profile"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </button>

                    {/* Call History Dropdown */}
                    <div className="relative">
                      <button
                        onClick={() => setShowCallHistoryDropdown(!showCallHistoryDropdown)}
                        className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg border border-neutral-200 transition-colors cursor-pointer"
                        title="View call logs for this partner"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>

                      {showCallHistoryDropdown && (
                        <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-lg border border-neutral-200 p-3 z-30 animate-in fade-in zoom-in-95">
                          <div className="flex items-center justify-between pb-2 border-b border-neutral-100 mb-2">
                            <h4 className="text-xs font-semibold text-neutral-900">
                              Call History with {activeConversation.profile.name}
                            </h4>
                            <button
                              onClick={() => setShowCallHistoryDropdown(false)}
                              className="text-xs text-neutral-400 hover:text-neutral-700 cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                          {relevantCallLogs.length === 0 ? (
                            <p className="text-xs text-neutral-500 py-3 text-center">
                              No calls recorded with {activeConversation.profile.name} yet.
                            </p>
                          ) : (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {relevantCallLogs.map(log => (
                                <div key={log.id} className="text-xs p-2 rounded-lg bg-neutral-50 flex items-center justify-between">
                                  <div>
                                    <div className="font-medium text-neutral-800 capitalize">
                                      {log.callType} Call ({log.direction})
                                    </div>
                                    <div className="text-[11px] text-neutral-400">
                                      {log.date} · {log.timestamp}
                                    </div>
                                  </div>
                                  <div className="font-mono text-[11px] text-neutral-600">
                                    {Math.floor(log.durationSeconds / 60)}m {log.durationSeconds % 60}s
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                  </div>
                </header>

                {/* Encryption & Confidentiality Notice */}
                <div className="px-4 py-2 bg-[#FCE5ED]/40 border-b border-rose-100/60 flex items-center justify-between text-[11px] text-[#BB0647]">
                  <div className="flex items-center gap-1.5 truncate">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <span className="truncate">
                      Simulated confidential conversation · Only verified mutual partners can communicate.
                    </span>
                  </div>
                  <span className="text-[10px] text-neutral-400 hidden sm:inline">
                    Demo Mode
                  </span>
                </div>

                {/* Message Stream Scroll Area */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                  
                  {/* Timeline Divider */}
                  <div className="flex items-center justify-center my-2">
                    <span className="text-[11px] text-neutral-400 bg-neutral-100 px-3 py-1 rounded-full">
                      Connection Accepted · Messages Encrypted
                    </span>
                  </div>

                  {/* Messages */}
                  {activeConversation.messages.map(msg => {
                    const isUser = msg.sender === 'user';

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-in fade-in-50 duration-150`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                            isUser
                              ? 'bg-[#E90058] text-white rounded-br-xs'
                              : 'bg-white text-neutral-900 border border-neutral-200/90 rounded-bl-xs'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                        <span className="text-[10px] text-neutral-400 mt-1 px-1">
                          {msg.timestamp}
                        </span>
                      </div>
                    );
                  })}

                  {/* Typing Indicator */}
                  {isTyping && (
                    <div className="flex items-center gap-2 text-neutral-400 text-xs italic py-1 animate-pulse">
                      <div className="w-2 h-2 rounded-full bg-[#BB0647]" />
                      <span>{activeConversation.profile.name} is typing a thoughtful response...</span>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Icebreakers Starter Bar */}
                <div className="px-4 py-2 border-t border-neutral-100 bg-neutral-50/70 overflow-x-auto flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider whitespace-nowrap">
                    Suggested Icebreakers:
                  </span>
                  {[
                    "Loved your thoughts on family values!",
                    "Would you be open for a short weekend video call?",
                    "What kind of books or music do you enjoy?"
                  ].map((phrase, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuickIcebreaker(phrase)}
                      className="px-2.5 py-1 text-xs rounded-full bg-white border border-rose-200 text-[#BB0647] hover:bg-[#FCE5ED] whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>

                {/* Chat Input Bar */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 sm:p-4 bg-white border-t border-neutral-200 flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    value={inputText}
                    onChange={e => setInputText(e.target.value)}
                    placeholder={`Message ${activeConversation.profile.name}...`}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-[#BB0647] text-sm text-neutral-900 placeholder:text-neutral-400 bg-neutral-50/50 focus:bg-white transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#E90058] hover:bg-[#BB0647] disabled:opacity-40 text-white font-medium text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <span>Send</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-neutral-500 space-y-3">
                <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-[#BB0647]">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <h3 className="font-serif text-lg font-medium text-neutral-800">
                  Select a Matrimonial Conversation
                </h3>
                <p className="text-xs text-neutral-500 max-w-sm">
                  Choose an accepted match from the list on the left to start or continue your confidential conversation.
                </p>
              </div>
            )}
          </main>

        </div>

      </div>
    </div>
  );
};
