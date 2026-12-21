import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ConsultationRecord } from '../../types';

export const AstrologerConsultationsView: React.FC = () => {
  const {
    consultations,
    startConsultationSession,
    completeConsultationSession,
    activeConsultationSession,
    navigateAstrologer
  } = useApp();

  const [activeTab, setActiveTab] = useState<'all' | 'scheduled' | 'in_progress' | 'completed' | 'declined'>('all');

  // Complete consultation modal state
  const [completingRecord, setCompletingRecord] = useState<ConsultationRecord | null>(null);
  const [summaryNotes, setSummaryNotes] = useState('Detailed natal transit discussion completed. Astrological remedies and planetary considerations shared with client.');
  const [remediesList, setRemediesList] = useState<string[]>([
    'Chant Gayatri Mantra 27 times during morning dawn',
    'Wear light cream or yellow attire on Thursdays for Jupiter'
  ]);
  const [newRemedyInput, setNewRemedyInput] = useState('');

  const filteredConsultations = consultations.filter(c => {
    if (activeTab === 'all') return true;
    return c.status === activeTab;
  });

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartSession = (id: string) => {
    if (activeConsultationSession) return; // Prevent multiple active sessions
    startConsultationSession(id);
  };

  const handleOpenCompleteModal = (record: ConsultationRecord) => {
    setCompletingRecord(record);
  };

  const handleAddRemedy = () => {
    if (!newRemedyInput.trim()) return;
    setRemediesList(prev => [...prev, newRemedyInput.trim()]);
    setNewRemedyInput('');
  };

  const handleRemoveRemedy = (idx: number) => {
    setRemediesList(prev => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmCompletion = () => {
    if (!completingRecord) return;
    completeConsultationSession(completingRecord.id, summaryNotes, remediesList);
    setCompletingRecord(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            My Consultations
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Manage your booked consultation roster, start active sessions with live timers, and record summary remedies.
          </p>
        </div>

        {/* Tab selection (anti-pill segmented control) */}
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl overflow-x-auto shrink-0 max-w-full">
          {(['all', 'scheduled', 'in_progress', 'completed', 'declined'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer capitalize whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {tab === 'in_progress' ? 'Active / In Progress' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Active Session Sticky Alert (if running) */}
      {activeConsultationSession && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-950 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-rose-600 animate-ping shrink-0" />
            <div>
              <p className="font-semibold text-rose-900 text-sm">Consultation Timer Active</p>
              <p className="text-rose-700">Client is in consultation. Recording active time elapsed.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-base font-bold bg-white px-3 py-1.5 rounded-lg border border-rose-200">
              {formatTimer(activeConsultationSession.secondsElapsed)}
            </span>
            {consultations.find(c => c.id === activeConsultationSession.consultationId) && (
              <button
                onClick={() => handleOpenCompleteModal(consultations.find(c => c.id === activeConsultationSession.consultationId)!)}
                className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer shadow-2xs"
              >
                Complete & Record Remedies →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Consultations List */}
      {filteredConsultations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-neutral-100 text-neutral-500 mx-auto flex items-center justify-center text-xl">
            📅
          </div>
          <h2 className="font-serif text-xl font-medium text-neutral-900">
            No Consultations Found
          </h2>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            No consultations match the selected status filter "{activeTab}". Check your incoming requests or manage your availability slots.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredConsultations.map(cons => {
            const isCurrentlyActive = activeConsultationSession?.consultationId === cons.id;

            return (
              <div
                key={cons.id}
                className={`bg-white rounded-2xl border shadow-xs p-5 sm:p-6 transition-all space-y-4 ${
                  isCurrentlyActive ? 'border-rose-400 ring-2 ring-rose-100' : 'border-neutral-200/90'
                }`}
              >
                
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[#85420E] flex items-center justify-center font-bold text-sm shrink-0">
                      {cons.birthDetails?.name?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900 text-sm">
                        {cons.birthDetails?.name || cons.clientEmail || 'Client'}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                        <span>{cons.type === 'video' ? '📹 Video Call' : '💬 Private Chat'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cons.durationMinutes} Minutes</span>
                        <span aria-hidden="true">·</span>
                        <span>Gross Fee: ₹{cons.fee}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {cons.status === 'scheduled' && (
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        Scheduled / Upcoming
                      </span>
                    )}
                    {cons.status === 'in_progress' && (
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-300 animate-pulse">
                        In Progress (Active)
                      </span>
                    )}
                    {cons.status === 'completed' && (
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        ✓ Completed
                      </span>
                    )}
                    {cons.status === 'declined' && (
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200">
                        Declined / Refunded
                      </span>
                    )}
                    {cons.status === 'requested' && (
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                        Pending Request
                      </span>
                    )}
                  </div>
                </div>

                {/* Scheduled details & client birth chart summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/60 text-xs">
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Appointment Slot:</span>
                    <span className="font-medium text-neutral-900">
                      📅 {cons.scheduledDate} ({cons.scheduledTimeSlot})
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Date & Time of Birth:</span>
                    <span className="font-medium text-neutral-900">
                      {cons.birthDetails?.dob || 'N/A'} at {cons.birthDetails?.time || '12:00 PM'}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Birth Place:</span>
                    <span className="font-medium text-neutral-900">
                      {cons.birthDetails?.place || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Practitioner Net (85%):</span>
                    <span className="font-semibold text-emerald-800">
                      ₹{Math.round(cons.fee * 0.85)}
                    </span>
                  </div>
                </div>

                {/* Consultation Topic */}
                <div className="text-xs space-y-1">
                  <span className="text-neutral-500 font-medium">Topic / Client Question:</span>
                  <p className="p-3 rounded-lg bg-neutral-50 text-neutral-800">
                    "{cons.birthDetails?.topic || 'Natal chart analysis and career guidance.'}"
                  </p>
                </div>

                {/* If Completed, show summary notes & remedies */}
                {cons.status === 'completed' && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 text-xs space-y-2">
                    <span className="font-semibold text-emerald-900 block">
                      Consultation Summary & Remedies Provided:
                    </span>
                    <p className="text-neutral-700 leading-relaxed font-sans">
                      {cons.summaryNotes}
                    </p>
                    {cons.remediesRecommended && cons.remediesRecommended.length > 0 && (
                      <div className="pt-1">
                        <span className="text-[11px] font-semibold text-emerald-800 block mb-1">Recommended Remedies:</span>
                        <ul className="list-disc pl-4 space-y-0.5 text-neutral-700">
                          {cons.remediesRecommended.map((rem, idx) => (
                            <li key={idx}>{rem}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {cons.ratingGiven && (
                      <div className="pt-1 flex items-center gap-1.5 text-amber-700 font-semibold">
                        <span>Client Rating Given:</span>
                        <span>{'★'.repeat(cons.ratingGiven)}</span>
                        <span className="text-neutral-500 font-normal">({cons.ratingGiven}/5)</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Actions Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-neutral-100">
                  <div className="text-[11px] text-neutral-500">
                    {cons.status === 'scheduled' && 'Ready for session. Join when slot begins.'}
                    {cons.status === 'in_progress' && (
                      <span className="text-rose-700 font-semibold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                        Session timer active: {formatTimer(activeConsultationSession?.secondsElapsed || 0)}
                      </span>
                    )}
                    {cons.status === 'completed' && `Session concluded at ${cons.completedAt ? new Date(cons.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'earlier'}`}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Chat shortcut */}
                    <button
                      onClick={() => navigateAstrologer('/astrologer/chats')}
                      className="px-3 py-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-medium cursor-pointer"
                    >
                      💬 Open Chat
                    </button>

                    {/* Start Session Button */}
                    {cons.status === 'scheduled' && (
                      <button
                        onClick={() => handleStartSession(cons.id)}
                        disabled={!!activeConsultationSession}
                        className="px-4 py-1.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
                      >
                        Start Consultation Session →
                      </button>
                    )}

                    {/* Complete Session Button */}
                    {cons.status === 'in_progress' && (
                      <button
                        onClick={() => handleOpenCompleteModal(cons)}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
                      >
                        ✓ Complete Consultation
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Completion Modal */}
      {completingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs" 
            onClick={() => setCompletingRecord(null)} 
          />
          <div className="relative bg-white rounded-2xl border border-neutral-200 shadow-xl max-w-lg w-full p-6 space-y-4 z-10 text-xs max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
              <h3 className="font-serif text-lg font-medium text-neutral-900">
                Complete Consultation Session
              </h3>
              <button
                onClick={() => setCompletingRecord(null)}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-neutral-600 leading-relaxed">
              Record summary notes and remedies for client <strong>{completingRecord.birthDetails?.name || 'Client'}</strong>. Upon completion, practitioner revenue (85% net split: <strong>₹{Math.round(completingRecord.fee * 0.85)}</strong>) will be credited to your available balance.
            </p>

            <div className="space-y-1">
              <label className="block font-medium text-neutral-700">
                Consultation Summary Notes (Recorded in Client's Account):
              </label>
              <textarea
                rows={3}
                value={summaryNotes}
                onChange={e => setSummaryNotes(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
              />
            </div>

            {/* Recommended Remedies List */}
            <div className="space-y-2">
              <label className="block font-medium text-neutral-700">
                Remedies & Mantras Recommended:
              </label>

              <div className="space-y-1.5">
                {remediesList.map((rem, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-neutral-50 border border-neutral-200 text-neutral-800">
                    <span>{rem}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRemedy(idx)}
                      className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newRemedyInput}
                  onChange={e => setNewRemedyInput(e.target.value)}
                  placeholder="e.g. Offer water to Surya at sunrise"
                  className="flex-1 p-2 rounded-lg border border-neutral-300 text-xs outline-hidden focus:border-[#85420E]"
                />
                <button
                  type="button"
                  onClick={handleAddRemedy}
                  className="px-3 py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-semibold cursor-pointer shrink-0"
                >
                  + Add Remedy
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setCompletingRecord(null)}
                className="px-3.5 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCompletion}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer shadow-xs"
              >
                Finish & Credit Earnings →
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
