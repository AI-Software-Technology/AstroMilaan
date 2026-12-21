import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstrologerWorkspaceView: React.FC = () => {
  const { 
    user,
    switchRole,
    setCurrentTab,
    astrologers, 
    isAstrologerOnline, 
    toggleAstrologerOnline,
    incomingConsultationRequest,
    simulateIncomingConsultation,
    acceptIncomingConsultation,
    declineIncomingConsultation,
    consultations,
    startAstroTrial,
    openLiveRoom,
    liveSessions,
    showToast
  } = useApp();

  const [payoutRequested, setPayoutRequested] = useState(false);
  const activeAstro = astrologers[0]; // Acharya Vidyadhar

  // Role Access Guard: Only accessible by role === 'astrologer' or 'admin'
  if (user.role !== 'astrologer' && user.role !== 'admin') {
    return (
      <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-amber-200 max-w-md w-full p-8 text-center space-y-6 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#FFF6DF] border border-[#FFC43D]/50 text-[#85420E] flex items-center justify-center mx-auto text-2xl shadow-2xs">
            🪐
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#85420E]">
              Role Access Restricted
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
              Astrologer Workspace
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed text-balance">
              This practitioner interface is reserved exclusively for registered Astrologers to manage client consultations, online availability, and live broadcasts.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 text-left space-y-1">
            <div className="flex justify-between">
              <span className="text-neutral-500">Current Role:</span>
              <span className="font-semibold text-neutral-900 capitalize">{user.role}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Required Role:</span>
              <span className="font-semibold text-[#85420E]">Astrologer (or Admin)</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              onClick={() => {
                switchRole('astrologer');
              }}
              className="w-full py-3 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold tracking-wide transition-colors cursor-pointer shadow-xs"
            >
              Switch to Astrologer Role (Test Workspace) →
            </button>
            <button
              onClick={() => setCurrentTab('astro_home')}
              className="w-full py-2.5 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 text-xs font-medium cursor-pointer"
            >
              ← Return to Astrology Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleRequestPayout = () => {
    setPayoutRequested(true);
    showToast('Simulated NEFT payout request of ₹14,250 submitted for processing.', 'success');
  };

  const handleStartLive = () => {
    const liveStream = liveSessions[0];
    openLiveRoom(liveStream);
    showToast('Started demo live stream session.', 'info');
  };

  return (
    <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Workspace Banner Notice */}
        <div className="bg-[#FFF6DF] border border-[#FFC43D] p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#85420E]">
          <div className="flex items-center gap-2">
            <span className="text-base">✦</span>
            <span><strong>Demo Astrologer Workspace:</strong> Role-switched view for Astrologer <em>{activeAstro.name}</em>. Simulated practitioner interface, not an admin panel.</span>
          </div>
          <span className="font-mono text-[11px] bg-white px-2.5 py-1 rounded border border-[#FFC43D]/50 font-bold self-start sm:self-auto">
            SIMULATED PRACTITIONER MODE
          </span>
        </div>

        {/* Astrologer Practitioner Header */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#FFC43D] shrink-0">
              <ImageWithFallback
                src={activeAstro.photoUrl}
                alt={activeAstro.name}
                fallbackTitle={activeAstro.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl font-medium text-neutral-900">
                  {activeAstro.name}
                </h1>
                <span className="text-[11px] font-bold text-[#85420E] bg-[#FFF6DF] px-2 py-0.5 rounded">
                  {activeAstro.title}
                </span>
              </div>
              <p className="text-xs text-neutral-500">
                {activeAstro.experienceYears} Years Exp · {activeAstro.consultationsCount} Consultations Delivered
              </p>
              <div className="flex items-center gap-3 pt-1 text-xs">
                <span className="text-neutral-600">Chat Rate: <strong>₹{activeAstro.chatRatePerMinute}/min</strong></span>
                <span>·</span>
                <span className="text-neutral-600">Video Rate: <strong>₹{activeAstro.videoRatePerMinute}/min</strong></span>
              </div>
            </div>
          </div>

          {/* Online Toggle & Test Action */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={toggleAstrologerOnline}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-2 ${
                isAstrologerOnline 
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-800' 
                  : 'bg-neutral-100 border-neutral-300 text-neutral-700'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${isAstrologerOnline ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'}`} />
              <span>{isAstrologerOnline ? 'Status: Online for Consultations' : 'Status: Offline / Away'}</span>
            </button>

            <button
              onClick={simulateIncomingConsultation}
              className="px-4 py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs text-center"
              title="Trigger simulated client call"
            >
              🔔 Test Incoming Client Request
            </button>
          </div>
        </div>

        {/* INCOMING CONSULTATION REQUEST POPUP */}
        {incomingConsultationRequest && (
          <div className="p-6 rounded-2xl border-2 border-[#FFC43D] bg-[#FFFDF9] shadow-xl animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
                <span className="font-serif text-lg font-semibold text-neutral-900">
                  Incoming {incomingConsultationRequest.type.toUpperCase()} Consultation Request!
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-[#85420E] bg-[#FFF6DF] px-2 py-0.5 rounded">
                2-Min Free Trial Demo
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white p-4 rounded-xl border border-neutral-200">
              <div><strong>Client Name:</strong> {incomingConsultationRequest.clientName}</div>
              <div><strong>Consultation Format:</strong> {incomingConsultationRequest.type === 'video' ? '1-on-1 Video' : 'Private Text Chat'}</div>
              <div><strong>Inquiry Topic:</strong> {incomingConsultationRequest.topic}</div>
            </div>

            <div className="flex items-center gap-3 justify-end pt-2">
              <button
                onClick={declineIncomingConsultation}
                className="px-4 py-2 rounded-lg border border-neutral-300 hover:bg-neutral-100 text-neutral-700 text-xs font-semibold cursor-pointer"
              >
                Decline Request
              </button>
              <button
                onClick={acceptIncomingConsultation}
                className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                Accept & Connect Client (Demo) ✓
              </button>
            </div>
          </div>
        )}

        {/* Workspace Metrics & Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Column 1: Financial & Earnings Summary */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-6 shadow-xs space-y-4">
            <h3 className="font-serif text-base font-semibold text-neutral-900">
              Simulated Earnings & Payouts
            </h3>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-1">
                <span className="text-[10px] text-neutral-500 uppercase tracking-wider block">Available for Payout</span>
                <span className="font-mono text-2xl font-bold text-neutral-900 block">₹14,250</span>
                <span className="text-[11px] text-[#85420E]">85% Practitioner split after platform commission</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-neutral-600">
                <div className="p-3 border rounded-lg bg-neutral-50">
                  <span className="text-[10px] text-neutral-400 block">Today’s Consults</span>
                  <span className="font-mono font-bold text-sm text-neutral-900">6 Sessions</span>
                </div>
                <div className="p-3 border rounded-lg bg-neutral-50">
                  <span className="text-[10px] text-neutral-400 block">Month to Date</span>
                  <span className="font-mono font-bold text-sm text-neutral-900">₹68,400</span>
                </div>
              </div>

              <button
                disabled={payoutRequested}
                onClick={handleRequestPayout}
                className="w-full py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] disabled:opacity-50 text-[#29252A] text-xs font-semibold cursor-pointer shadow-2xs text-center"
              >
                {payoutRequested ? 'Payout Pending Review (Demo)' : 'Request Payout via Bank Transfer (Demo)'}
              </button>
            </div>
          </div>

          {/* Column 2: Scheduled Appointments */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-base font-semibold text-neutral-900">
                Today’s Appointments
              </h3>
              <span className="text-xs text-neutral-400">{consultations.length} Bookings</span>
            </div>

            <div className="space-y-3 text-xs">
              {consultations.slice(0, 3).map(cons => (
                <div key={cons.id} className="p-3 rounded-xl border border-neutral-200 bg-[#FAF8F5] space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-neutral-900">{cons.birthDetails?.name || 'Client Session'}</span>
                    <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-[#85420E]">
                      {cons.type.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500">🗓 {cons.scheduledDate} · {cons.scheduledTimeSlot}</p>
                  <button
                    onClick={() => startAstroTrial(activeAstro, cons.type)}
                    className="w-full mt-1 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] font-medium cursor-pointer"
                  >
                    Launch Consultation Room →
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Live Broadcast Studio Controls */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 p-6 shadow-xs space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h3 className="font-serif text-base font-semibold text-neutral-900">
                Live Broadcast Studio
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Host an interactive educational livestream to address audience chart questions and accept private consultation requests on air.
              </p>

              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1">
                <span className="font-semibold text-neutral-800 block">Upcoming Stream:</span>
                <p className="text-neutral-600">“The Cosmic Dance: 2026 Planetary Shifts & Transits”</p>
                <span className="text-[10px] text-emerald-700 font-medium">Ready to broadcast (Demo)</span>
              </div>
            </div>

            <button
              onClick={handleStartLive}
              className="w-full py-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer shadow-xs flex items-center justify-center gap-2"
            >
              <span>● Start Live Stream Session (Demo)</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
