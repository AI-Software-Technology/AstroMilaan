import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { AstrologerConversation, AstrologyPackage } from '../../types';
import { ASTROLOGY_PACKAGES } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstrologerChatsView: React.FC = () => {
  const {
    astrologerConversations,
    activeAstrologerConversationId,
    setActiveAstrologerConversationId,
    sendAstrologerMessage,
    markAstrologerConversationRead,
    fastForwardAstroChatTrial,
    extendAstroChatPackage,
    startAstroTrial,
    setSelectedAstrologer,
    setCurrentTab,
    user
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [showBirthDetails, setShowBirthDetails] = useState(false);
  const [showPackageModal, setShowPackageModal] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Filter astrologer conversations by search
  const filteredConversations = astrologerConversations.filter(conv => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      conv.astrologer.name.toLowerCase().includes(q) ||
      conv.astrologer.title.toLowerCase().includes(q) ||
      conv.consultationType.toLowerCase().includes(q)
    );
  });

  // Current active conversation
  const activeConversation = astrologerConversations.find(
    c => c.id === activeAstrologerConversationId
  ) || filteredConversations[0] || null;

  // Auto-select first conversation if none selected on desktop
  useEffect(() => {
    if (!activeAstrologerConversationId && filteredConversations.length > 0) {
      setActiveAstrologerConversationId(filteredConversations[0].id);
    }
  }, [activeAstrologerConversationId, filteredConversations, setActiveAstrologerConversationId]);

  // Mark conversation read when opened
  useEffect(() => {
    if (activeConversation && activeConversation.unreadCount > 0) {
      markAstrologerConversationRead(activeConversation.id);
    }
  }, [activeConversation, markAstrologerConversationRead]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages, isTyping]);

  const handleSelectConversation = (conv: AstrologerConversation) => {
    setActiveAstrologerConversationId(conv.id);
    markAstrologerConversationRead(conv.id);
    setMobileView('chat');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConversation) return;

    const text = inputText.trim();
    setInputText('');
    sendAstrologerMessage(activeConversation.id, text);

    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
    }, 1500);
  };

  const handleQuickInquiry = (phrase: string) => {
    if (!activeConversation) return;
    sendAstrologerMessage(activeConversation.id, phrase);
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
    }, 1500);
  };

  const formatSeconds = (secs?: number) => {
    if (typeof secs !== 'number') return '00:00';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-[#FFFDF9] min-h-[calc(100vh-140px)] py-4 sm:py-6 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Astrology Page Header */}
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FFC43D]" />
              <p className="text-xs font-semibold tracking-wider uppercase text-[#85420E]">
                Direct Consultation Center
              </p>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
              Astrologer Chats
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
              Confidential, private consultations with certified Vedic astrologers and KP scholars.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentTab('astrologers')}
              className="text-xs font-semibold text-[#85420E] hover:text-neutral-950 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FFE5A3] bg-[#FFF6DF] hover:bg-amber-100/80 transition-colors shadow-2xs"
            >
              <span>Browse All Astrologers</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Main 2-Pane Chat Panel */}
        <div className="bg-white rounded-2xl border border-[#FFE5A3] shadow-sm overflow-hidden flex flex-col md:flex-row h-[760px] max-h-[82vh]">
          
          {/* ========================================================= */}
          {/* LEFT PANE: Astrologer Conversation List Sidebar */}
          {/* ========================================================= */}
          <aside className={`w-full md:w-80 lg:w-96 border-r border-[#FFE5A3]/60 flex flex-col shrink-0 bg-[#FFFDF9] ${
            mobileView === 'chat' ? 'hidden md:flex' : 'flex'
          }`}>
            
            {/* Sidebar Top */}
            <div className="p-4 border-b border-[#FFE5A3]/50 space-y-3 shrink-0 bg-[#FFFDF9]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E]">
                  Consultation Sessions ({filteredConversations.length})
                </span>
                <span className="text-[11px] font-medium text-neutral-400">
                  Simulated Sessions
                </span>
              </div>

              {/* Search Box */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by astrologer or topic..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white border border-[#FFE5A3] focus:outline-hidden focus:border-[#85420E] focus:ring-1 focus:ring-[#85420E]/20 transition-colors text-neutral-900 placeholder:text-neutral-400"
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
            <div className="flex-1 overflow-y-auto divide-y divide-[#FFF6DF]">
              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-neutral-500 space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#FFF6DF] flex items-center justify-center text-[#85420E]">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                    </svg>
                  </div>
                  <h3 className="font-serif text-sm font-medium text-neutral-800">
                    No Consultations Found
                  </h3>
                  <p className="text-xs text-neutral-500 max-w-xs mx-auto leading-relaxed">
                    Start a free 2-minute trial or book a session with an astrologer to begin a consultation chat.
                  </p>
                  <button
                    onClick={() => setCurrentTab('astrologers')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FFC43D] text-[#29252A] hover:bg-amber-400 transition-colors shadow-2xs"
                  >
                    Find an Astrologer
                  </button>
                </div>
              ) : (
                filteredConversations.map(conv => {
                  const isSelected = activeConversation?.id === conv.id;
                  const astro = conv.astrologer;

                  return (
                    <button
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv)}
                      className={`w-full p-4 text-left flex items-start gap-3 transition-colors cursor-pointer relative ${
                        isSelected 
                          ? 'bg-[#FFF6DF] border-l-4 border-l-[#85420E]' 
                          : 'hover:bg-amber-50/50'
                      }`}
                    >
                      {/* Astrologer Photo & Online Indicator */}
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#FFC43D]/60 bg-white">
                          <ImageWithFallback
                            src={astro.photoUrl}
                            alt={astro.name}
                            fallbackTitle={astro.name}
                            fallbackCategory="Astrologer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span 
                          className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"
                          title="Online & Available"
                        />
                      </div>

                      {/* Info & Session Status */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <h4 className="font-serif text-sm font-medium text-neutral-900 truncate">
                            {astro.name}
                          </h4>
                          <span className="text-[11px] text-neutral-400 shrink-0">
                            {conv.lastMessageTime}
                          </span>
                        </div>

                        {/* Consultation Topic */}
                        <p className="text-[11px] font-medium text-[#85420E] truncate mb-1">
                          {conv.consultationType}
                        </p>

                        {/* Session Status Pill */}
                        <div className="flex items-center gap-1.5 mb-1">
                          {conv.sessionStatus === 'trial_active' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.2 rounded-xs bg-amber-100 text-amber-900 border border-amber-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                              Free Trial: {formatSeconds(conv.secondsLeft)}
                            </span>
                          )}
                          {conv.sessionStatus === 'trial_expired' && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-xs bg-neutral-100 text-neutral-700 border border-neutral-200">
                              Trial Concluded
                            </span>
                          )}
                          {conv.sessionStatus === 'paid_active' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.2 rounded-xs bg-emerald-100 text-emerald-900 border border-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              Active Paid ({formatSeconds(conv.secondsLeft)})
                            </span>
                          )}
                          {conv.sessionStatus === 'completed' && (
                            <span className="text-[10px] font-medium text-neutral-500">
                              Completed Session
                            </span>
                          )}
                        </div>

                        {/* Last Message */}
                        <p className={`text-xs truncate ${
                          conv.unreadCount > 0 ? 'font-semibold text-neutral-900' : 'text-neutral-500'
                        }`}>
                          {conv.lastMessage}
                        </p>
                      </div>

                      {/* Unread Pill */}
                      {conv.unreadCount > 0 && (
                        <div className="shrink-0 self-center">
                          <span className="w-5 h-5 rounded-full bg-[#FFC43D] text-[#29252A] text-[10px] font-bold flex items-center justify-center">
                            {conv.unreadCount}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Sidebar Footer */}
            <div className="p-3 bg-[#FFF6DF]/60 border-t border-[#FFE5A3]/50 text-[11px] text-[#85420E] flex items-center justify-between">
              <span>Verified Jyotish consultations</span>
              <span className="font-semibold">{user.astrologyConsultationMinutesRemaining} Mins Available</span>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RIGHT PANE: Active Astrologer Chat View */}
          {/* ========================================================= */}
          <main className={`flex-1 flex flex-col bg-white ${
            mobileView === 'list' ? 'hidden md:flex' : 'flex'
          }`}>
            {activeConversation ? (
              <>
                {/* Chat Top Header */}
                <header className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-[#FFE5A3]/60 bg-[#FFFDF9] flex items-center justify-between gap-3 shrink-0 shadow-2xs">
                  
                  {/* Left: Mobile back button + Astrologer details */}
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => setMobileView('list')}
                      className="md:hidden p-1.5 -ml-1 text-neutral-600 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 cursor-pointer"
                      title="Back to consultation list"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 border border-[#FFC43D]/50 bg-amber-50">
                      <ImageWithFallback
                        src={activeConversation.astrologer.photoUrl}
                        alt={activeConversation.astrologer.name}
                        fallbackTitle={activeConversation.astrologer.name}
                        fallbackCategory="Astrologer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="font-serif text-base sm:text-lg font-medium text-neutral-900 truncate">
                          {activeConversation.astrologer.name}
                        </h2>
                        <span className="text-[10px] font-semibold text-[#85420E] bg-[#FFF6DF] border border-[#FFC43D]/50 px-1.5 py-0.2 rounded-xs shrink-0">
                          ★ {activeConversation.astrologer.rating}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 truncate">
                        {activeConversation.astrologer.title} · {activeConversation.consultationType}
                      </p>
                    </div>
                  </div>

                  {/* Right: Actions (Birth Chart Toggle, Video Session, Extend Package, Profile) */}
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    
                    {/* Birth Chart Quick Sheet Toggle */}
                    <button
                      onClick={() => setShowBirthDetails(!showBirthDetails)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs ${
                        showBirthDetails 
                          ? 'border-[#85420E] bg-[#FFF6DF] text-[#85420E]' 
                          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                      }`}
                      title="View birth chart coordinates for this consultation"
                    >
                      <span>📜</span>
                      <span className="hidden sm:inline">Birth Details</span>
                    </button>

                    {/* Switch to Video Consultation */}
                    <button
                      onClick={() => startAstroTrial(activeConversation.astrologer, 'video')}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#FFC43D] hover:bg-amber-400 text-[#29252A] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      title="Switch to face-to-face video consultation"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span className="hidden sm:inline">Video Mode</span>
                    </button>

                    {/* Profile Detail */}
                    <button
                      onClick={() => setSelectedAstrologer(activeConversation.astrologer)}
                      className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg border border-neutral-200 transition-colors cursor-pointer"
                      title="View astrologer bio & credentials"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </button>

                  </div>
                </header>

                {/* Session Status Banner with Timer / Package Controls */}
                <div className="px-4 py-2.5 bg-[#FFF6DF] border-b border-[#FFE5A3]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                  
                  {activeConversation.sessionStatus === 'trial_active' && (
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#85420E]">
                        2-Minute Free Trial Active:
                      </span>
                      <span className="font-mono font-bold text-sm bg-white px-2 py-0.5 rounded border border-[#FFC43D] text-[#85420E]">
                        {formatSeconds(activeConversation.secondsLeft)}
                      </span>
                      <button
                        onClick={() => fastForwardAstroChatTrial(activeConversation.id)}
                        className="text-[11px] underline text-neutral-600 hover:text-neutral-900 cursor-pointer ml-1"
                        title="Fast-forward timer to 5s to test package extension"
                      >
                        (Fast-forward to 5s)
                      </button>
                    </div>
                  )}

                  {activeConversation.sessionStatus === 'trial_expired' && (
                    <div className="flex items-center gap-2 text-[#85420E]">
                      <span className="font-semibold">Free Trial Concluded.</span>
                      <span className="text-neutral-600">Activate a consultation bundle to continue seamlessly:</span>
                    </div>
                  )}

                  {activeConversation.sessionStatus === 'paid_active' && (
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-emerald-800">
                        Paid Session: {activeConversation.activePackageName || 'Active Package'}
                      </span>
                      <span className="font-mono font-bold text-xs bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300 text-emerald-800">
                        {formatSeconds(activeConversation.secondsLeft)} remaining
                      </span>
                    </div>
                  )}

                  {activeConversation.sessionStatus === 'completed' && (
                    <div className="text-neutral-600">
                      Completed session transcript · Stored for your review
                    </div>
                  )}

                  {/* Extend/Book Package Action */}
                  {(activeConversation.sessionStatus === 'trial_active' || activeConversation.sessionStatus === 'trial_expired') && (
                    <button
                      onClick={() => setShowPackageModal(true)}
                      className="px-3 py-1 rounded-md bg-[#FFC43D] hover:bg-amber-400 text-[#29252A] text-xs font-semibold cursor-pointer transition-colors shadow-2xs"
                    >
                      {activeConversation.sessionStatus === 'trial_expired' ? 'Continue with Package' : 'Upgrade to Full Package'}
                    </button>
                  )}
                </div>

                {/* Collapsible Birth Details Quick Sheet */}
                {showBirthDetails && (
                  <div className="p-4 bg-amber-50/70 border-b border-amber-200 text-xs animate-in slide-in-from-top-2">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-amber-200/60">
                      <span className="font-semibold text-[#85420E]">
                        Birth Coordinates on Record for {user.fullName}
                      </span>
                      <span className="text-[11px] text-neutral-500">
                        Used for birth chart (Kundli) computation
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-neutral-700">
                      <div>
                        <span className="text-[10px] text-neutral-400 block">Date of Birth</span>
                        <strong className="text-neutral-900">{user.birthDetails?.dob || '1995-08-24'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-400 block">Birth Time</span>
                        <strong className="text-neutral-900">{user.birthDetails?.time || '06:45 AM'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-400 block">Birth Place</span>
                        <strong className="text-neutral-900">{user.birthDetails?.place || 'Mumbai, India'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-400 block">Rashi / Moon Sign</span>
                        <strong className="text-[#85420E]">{user.birthDetails?.rashi || 'Simha (Leo)'}</strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Message Stream */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-neutral-50/30">
                  
                  {/* Astrological Welcome Banner */}
                  <div className="flex items-center justify-center my-2">
                    <span className="text-[11px] text-[#85420E] bg-[#FFF6DF] border border-[#FFE5A3] px-3.5 py-1 rounded-full">
                      Vedic Kundli Consultation · Parashari & KP Tradition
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
                          className={`max-w-[85%] sm:max-w-[72%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                            isUser
                              ? 'bg-[#85420E] text-white rounded-br-xs'
                              : msg.isRemedy
                                ? 'bg-[#FFF6DF] text-neutral-900 border-2 border-[#FFC43D] rounded-bl-xs'
                                : 'bg-white text-neutral-900 border border-neutral-200/90 rounded-bl-xs'
                          }`}
                        >
                          {msg.isRemedy && !isUser && (
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#85420E] mb-1 pb-1 border-b border-[#FFE5A3]">
                              <span>✦ Astrological Remedy Recommended:</span>
                            </div>
                          )}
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
                      <div className="w-2 h-2 rounded-full bg-[#85420E]" />
                      <span>{activeConversation.astrologer.name} is examining your transit chart...</span>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Astrological Inquiries Bar */}
                <div className="px-4 py-2 border-t border-neutral-100 bg-[#FFFDF9] overflow-x-auto flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-semibold text-[#85420E] uppercase tracking-wider whitespace-nowrap">
                    Suggested Inquiries:
                  </span>
                  {[
                    "Analyze my current Mahadasha cycle",
                    "Favorable window for career transition?",
                    "Recommended gemstone or morning mantra"
                  ].map((phrase, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuickInquiry(phrase)}
                      className="px-2.5 py-1 text-xs rounded-full bg-white border border-[#FFE5A3] text-[#85420E] hover:bg-[#FFF6DF] whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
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
                    placeholder={`Ask ${activeConversation.astrologer.name} about your chart or dasha...`}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-[#85420E] text-sm text-neutral-900 placeholder:text-neutral-400 bg-neutral-50/50 focus:bg-white transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-amber-400 disabled:opacity-40 text-[#29252A] font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <span>Consult</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-neutral-500 space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#FFF6DF] flex items-center justify-center text-[#85420E]">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h3 className="font-serif text-lg font-medium text-neutral-800">
                  Select an Astrologer Consultation
                </h3>
                <p className="text-xs text-neutral-500 max-w-sm">
                  Choose a consultation from the list on the left to review natal guidance and planetary insights.
                </p>
              </div>
            )}
          </main>

        </div>

      </div>

      {/* Package Selection Modal for Continuing Chat */}
      {showPackageModal && activeConversation && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#FFE5A3] shadow-2xl relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setShowPackageModal(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-700 text-sm cursor-pointer"
            >
              ✕
            </button>

            <div className="text-center mb-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E]">
                Extend Consultation
              </span>
              <h3 className="font-serif text-xl font-medium text-neutral-900 mt-1">
                Select Consultation Package
              </h3>
              <p className="text-xs text-neutral-500 mt-1">
                Continue private consultation with {activeConversation.astrologer.name}.
              </p>
            </div>

            <div className="space-y-3 mb-6">
              {ASTROLOGY_PACKAGES.map(pkg => (
                <div
                  key={pkg.id}
                  className="p-3.5 rounded-xl border border-neutral-200 hover:border-[#FFC43D] bg-neutral-50/50 hover:bg-[#FFF6DF]/40 transition-colors flex items-center justify-between gap-3"
                >
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-900">
                      {pkg.name} ({pkg.durationMinutes} Mins)
                    </h4>
                    <p className="text-[11px] text-neutral-500 line-clamp-1">
                      {pkg.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-serif font-bold text-sm text-[#85420E] block">
                      ₹{pkg.price.toLocaleString()}
                    </span>
                    <button
                      onClick={() => {
                        extendAstroChatPackage(activeConversation.id, pkg);
                        setShowPackageModal(false);
                      }}
                      className="mt-1 px-3 py-1 rounded bg-[#FFC43D] hover:bg-amber-400 text-[#29252A] text-xs font-semibold cursor-pointer shadow-2xs"
                    >
                      Activate
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-center text-neutral-400">
              Demo Simulation · Deducts from simulated wallet balance
            </p>
          </div>
        </div>
      )}

    </div>
  );
};
