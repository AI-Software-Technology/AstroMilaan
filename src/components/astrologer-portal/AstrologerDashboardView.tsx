import React from 'react';
import { useApp } from '../../context/AppContext';

export const AstrologerDashboardView: React.FC = () => {
  const {
    currentAstrologer,
    isAstrologerOnline,
    toggleAstrologerAvailability,
    navigateAstrologer,
    consultations,
    astrologerConversations,
    astrologerEarnings,
    activeConsultationSession,
    unreadAstrologerNotificationsCount
  } = useApp();

  const pendingRequests = consultations.filter(c => c.status === 'requested');
  const upcomingConsultations = consultations.filter(c => c.status === 'scheduled');
  const completedConsultations = consultations.filter(c => c.status === 'completed');

  const totalGross = astrologerEarnings.reduce((acc, e) => acc + e.grossFee, 0);
  const practitionerNet = astrologerEarnings.reduce((acc, e) => acc + e.practitionerSplit, 0);
  const availablePayout = astrologerEarnings
    .filter(e => e.payoutStatus === 'available')
    .reduce((acc, e) => acc + e.practitionerSplit, 0);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#FFF6DF] to-amber-50 rounded-2xl border border-amber-200/90 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
              Practitioner Workspace
            </span>
            <span className="text-neutral-300">·</span>
            <span className="text-xs text-neutral-600">Acharya Dashboard</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Namaste, {currentAstrologer.name}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-xl leading-relaxed">
            Manage your incoming consultation requests, client horary dialogues, live video streams, and schedule settings.
          </p>
        </div>

        {/* Practitioner Quick Online Toggle & Rate Cards */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
          <button
            onClick={toggleAstrologerAvailability}
            className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow-2xs ${
              isAstrologerOnline
                ? 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100'
                : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${isAstrologerOnline ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'}`} />
            <span>{isAstrologerOnline ? 'Online (Accepting Instant Queries)' : 'Offline / Away'}</span>
          </button>
        </div>
      </div>

      {/* Active Consultation Session Banner (if running) */}
      {activeConsultationSession && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-950 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-rose-600 animate-ping shrink-0" />
            <div>
              <p className="font-semibold text-rose-900 text-sm">Active Consultation in Progress</p>
              <p className="text-rose-700">Real-time timer active. Finish consultation to record summary notes & remedies.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-base font-bold bg-white px-3 py-1.5 rounded-lg border border-rose-200">
              {formatTimer(activeConsultationSession.secondsElapsed)}
            </span>
            <button
              onClick={() => navigateAstrologer('/astrologer/consultations')}
              className="py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shadow-2xs"
            >
              Open Consultation Room →
            </button>
          </div>
        </div>
      )}

      {/* Primary KPI Metric Cards (Anti-AI Slop, clean typography) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        
        {/* Pending Requests */}
        <div 
          onClick={() => navigateAstrologer('/astrologer/requests')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/90 shadow-2xs hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
            <span>Pending Requests</span>
            <span className="text-base group-hover:scale-110 transition-transform">📥</span>
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
            {pendingRequests.length}
          </p>
          <span className="text-[11px] text-[#85420E] font-medium block mt-1">
            {pendingRequests.length > 0 ? 'Requires your review →' : 'All requests addressed'}
          </span>
        </div>

        {/* Upcoming Consultations */}
        <div 
          onClick={() => navigateAstrologer('/astrologer/consultations')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/90 shadow-2xs hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
            <span>Upcoming Sessions</span>
            <span className="text-base group-hover:scale-110 transition-transform">📅</span>
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
            {upcomingConsultations.length}
          </p>
          <span className="text-[11px] text-neutral-600 font-medium block mt-1">
            Confirmed calendar slots
          </span>
        </div>

        {/* Client Rating */}
        <div 
          onClick={() => navigateAstrologer('/astrologer/profile')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/90 shadow-2xs hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
            <span>Client Rating</span>
            <span className="text-base text-amber-500">★</span>
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
            {currentAstrologer.rating || 4.98}
          </p>
          <span className="text-[11px] text-neutral-500 block mt-1">
            Based on {currentAstrologer.reviewsCount || 640} reviews
          </span>
        </div>

        {/* Available Net Balance */}
        <div 
          onClick={() => navigateAstrologer('/astrologer/earnings')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/90 shadow-2xs hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-neutral-500 mb-1">
            <span>Available Balance</span>
            <span className="text-base group-hover:scale-110 transition-transform">₹</span>
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-emerald-800">
            ₹{availablePayout.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-emerald-700 font-medium block mt-1">
            Available for NEFT payout →
          </span>
        </div>

      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Immediate Action Requests & Upcoming Queue */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Pending Requests Queue */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <h2 className="font-serif text-lg font-medium text-neutral-900">
                  Pending Consultation Requests
                </h2>
              </div>
              <button
                onClick={() => navigateAstrologer('/astrologer/requests')}
                className="text-xs font-semibold text-[#85420E] hover:underline cursor-pointer"
              >
                View All ({pendingRequests.length}) →
              </button>
            </div>

            {pendingRequests.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs text-neutral-500">
                  No pending consultation requests at this moment.
                </p>
                <p className="text-[11px] text-neutral-400">
                  New client bookings will appear here instantly with full chart and topic details.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingRequests.slice(0, 3).map(req => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 hover:bg-[#FFF6DF]/30 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-neutral-900 text-sm">
                          {req.birthDetails?.name || 'Client'}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          req.type === 'video' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {req.type === 'video' ? 'Video Consultation' : 'Private Chat'}
                        </span>
                        <span className="text-neutral-400">·</span>
                        <span className="text-neutral-600 font-medium">₹{req.fee}</span>
                      </div>
                      <p className="text-neutral-600 text-[11px] truncate max-w-md">
                        <strong>Topic:</strong> {req.birthDetails?.topic || 'General Kundli & Transit Analysis'}
                      </p>
                      <p className="text-neutral-500 text-[11px]">
                        Requested: {req.scheduledDate} ({req.scheduledTimeSlot}) · {req.durationMinutes} mins
                      </p>
                    </div>

                    <button
                      onClick={() => navigateAstrologer('/astrologer/requests')}
                      className="px-3.5 py-1.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs cursor-pointer shrink-0"
                    >
                      Review & Respond →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Scheduled Sessions */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <h2 className="font-serif text-lg font-medium text-neutral-900">
                  Upcoming Scheduled Consultations
                </h2>
              </div>
              <button
                onClick={() => navigateAstrologer('/astrologer/consultations')}
                className="text-xs font-semibold text-[#85420E] hover:underline cursor-pointer"
              >
                View Schedule →
              </button>
            </div>

            {upcomingConsultations.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs text-neutral-500">
                  No upcoming consultations scheduled today.
                </p>
                <button
                  onClick={() => navigateAstrologer('/astrologer/schedule')}
                  className="text-xs font-medium text-[#85420E] hover:underline cursor-pointer"
                >
                  + Add available time slots to receive more bookings
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingConsultations.slice(0, 3).map(cons => (
                  <div
                    key={cons.id}
                    className="p-4 rounded-xl border border-neutral-200 bg-white hover:border-amber-300 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-neutral-900">
                          {cons.birthDetails?.name || 'Client'}
                        </span>
                        <span className="text-neutral-400">·</span>
                        <span className="text-neutral-600 font-medium capitalize">{cons.type} Call</span>
                        <span className="text-neutral-400">·</span>
                        <span className="text-emerald-700 font-semibold">{cons.durationMinutes} mins</span>
                      </div>
                      <p className="text-neutral-500 text-[11px]">
                        📅 {cons.scheduledDate} at {cons.scheduledTimeSlot}
                      </p>
                    </div>

                    <button
                      onClick={() => navigateAstrologer('/astrologer/consultations')}
                      className="px-3.5 py-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-neutral-800 font-medium text-xs cursor-pointer shrink-0"
                    >
                      Consultation Details →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Quick Shortcuts, Live Broadcast & Earnings Insight */}
        <div className="space-y-6">
          
          {/* Quick Action Hub */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
              Quick Action Hub
            </h2>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => navigateAstrologer('/astrologer/schedule')}
                className="w-full p-2.5 rounded-xl border border-neutral-200 hover:bg-[#FFF6DF]/60 hover:border-amber-300 text-left transition-colors cursor-pointer text-xs flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span>⏰</span>
                  <span className="font-medium text-neutral-900">Manage Availability Slots</span>
                </div>
                <span className="text-neutral-400">→</span>
              </button>

              <button
                onClick={() => navigateAstrologer('/astrologer/chats')}
                className="w-full p-2.5 rounded-xl border border-neutral-200 hover:bg-[#FFF6DF]/60 hover:border-amber-300 text-left transition-colors cursor-pointer text-xs flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span>💬</span>
                  <span className="font-medium text-neutral-900">Open Astrologer Chats</span>
                </div>
                <span className="text-neutral-400">→</span>
              </button>

              <button
                onClick={() => navigateAstrologer('/astrologer/live-sessions')}
                className="w-full p-2.5 rounded-xl border border-neutral-200 hover:bg-[#FFF6DF]/60 hover:border-amber-300 text-left transition-colors cursor-pointer text-xs flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span>📡</span>
                  <span className="font-medium text-neutral-900">Start Live Broadcast</span>
                </div>
                <span className="text-neutral-400">→</span>
              </button>

              <button
                onClick={() => navigateAstrologer('/astrologer/earnings')}
                className="w-full p-2.5 rounded-xl border border-neutral-200 hover:bg-[#FFF6DF]/60 hover:border-amber-300 text-left transition-colors cursor-pointer text-xs flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span>📊</span>
                  <span className="font-medium text-neutral-900">Earnings & Payout Reports</span>
                </div>
                <span className="text-neutral-400">→</span>
              </button>
            </div>
          </div>

          {/* Consultation Fee Card */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                Consultation Rates
              </h2>
              <button
                onClick={() => navigateAstrologer('/astrologer/profile')}
                className="text-[11px] text-[#85420E] font-medium hover:underline cursor-pointer"
              >
                Edit Rates
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200">
                <span className="text-neutral-500 block text-[11px]">Chat Rate</span>
                <span className="font-semibold text-neutral-900 text-sm">
                  ₹{currentAstrologer.chatRatePerMinute}/min
                </span>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200">
                <span className="text-neutral-500 block text-[11px]">Video Call Rate</span>
                <span className="font-semibold text-neutral-900 text-sm">
                  ₹{currentAstrologer.videoRatePerMinute}/min
                </span>
              </div>
            </div>
            <p className="text-[11px] text-neutral-500">
              Practitioner split: <strong>85%</strong> · Platform hosting & technology fee: <strong>15%</strong>
            </p>
          </div>

          {/* Recent Completed Sessions Summary */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-5 space-y-3 text-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
              Completed Consultations ({completedConsultations.length})
            </h2>
            {completedConsultations.length === 0 ? (
              <p className="text-neutral-500 text-[11px]">No completed consultations recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {completedConsultations.slice(0, 2).map(c => (
                  <div key={c.id} className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200/70 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-neutral-900">{c.birthDetails?.name || 'Client'}</span>
                      <span className="text-emerald-700 font-medium">✓ Completed</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {c.summaryNotes || 'Chart analysis and remedial counsel provided.'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
