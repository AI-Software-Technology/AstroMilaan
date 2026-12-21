import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const AstrologerRequestsView: React.FC = () => {
  const {
    consultations,
    acceptConsultationRequest,
    declineConsultationRequest,
    navigateAstrologer
  } = useApp();

  const [filterType, setFilterType] = useState<'all' | 'video' | 'chat'>('all');
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Decline Modal state
  const [declineModalItem, setDeclineModalItem] = useState<{ id: string; clientName: string } | null>(null);
  const [declineReason, setDeclineReason] = useState('Slot scheduling conflict. Please pick another available time.');

  const requests = consultations.filter(c => c.status === 'requested');
  const filteredRequests = requests.filter(r => {
    if (filterType === 'all') return true;
    return r.type === filterType;
  });

  const handleAccept = (id: string) => {
    if (processingId) return; // Prevent duplicate clicks
    setProcessingId(id);

    setTimeout(() => {
      acceptConsultationRequest(id);
      setProcessingId(null);
    }, 300);
  };

  const handleConfirmDecline = () => {
    if (!declineModalItem || processingId) return;
    const id = declineModalItem.id;
    setProcessingId(id);

    setTimeout(() => {
      declineConsultationRequest(id, declineReason);
      setProcessingId(null);
      setDeclineModalItem(null);
    }, 300);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Consultation Requests
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Review customer consultation requests, examine their natal details and queries, and accept or decline.
          </p>
        </div>

        {/* Filter Controls (Segmented anti-AI slop button group) */}
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl shrink-0">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              filterType === 'all'
                ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            All Requests ({requests.length})
          </button>
          <button
            onClick={() => setFilterType('video')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              filterType === 'video'
                ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Video Calls
          </button>
          <button
            onClick={() => setFilterType('chat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              filterType === 'chat'
                ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Chats
          </button>
        </div>
      </div>

      {/* Requests List */}
      {filteredRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FFF6DF] text-[#85420E] mx-auto flex items-center justify-center text-xl">
            📥
          </div>
          <h2 className="font-serif text-xl font-medium text-neutral-900">
            No Pending Consultation Requests
          </h2>
          <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
            All customer consultation requests have been processed. When an Astrology customer books a new session with you, it will appear here in real time.
          </p>
          <div className="pt-2">
            <button
              onClick={() => navigateAstrologer('/astrologer/consultations')}
              className="px-4 py-2 rounded-lg border border-neutral-300 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              View Scheduled Consultations →
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map(req => {
            const isProcessing = processingId === req.id;
            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-5 sm:p-6 transition-all space-y-4"
              >
                
                {/* Top Request Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[#85420E] flex items-center justify-center font-bold text-sm shrink-0">
                      {req.birthDetails?.name?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900 text-sm">
                        {req.birthDetails?.name || 'Customer'}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                        <span>{req.clientEmail || 'client@example.com'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{req.clientPhone || '+91 98201 00000'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      req.type === 'video'
                        ? 'bg-purple-50 text-purple-800 border border-purple-200'
                        : 'bg-blue-50 text-blue-800 border border-blue-200'
                    }`}>
                      {req.type === 'video' ? '📹 Video Call' : '💬 Private Chat'} · {req.durationMinutes} mins
                    </span>
                    <span className="font-semibold text-sm text-neutral-900">
                      ₹{req.fee}
                    </span>
                  </div>
                </div>

                {/* Middle: Scheduled Time & Birth Chart Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/60 text-xs">
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Requested Date & Slot</span>
                    <span className="font-medium text-neutral-900">
                      {req.scheduledDate} ({req.scheduledTimeSlot})
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Date & Time of Birth</span>
                    <span className="font-medium text-neutral-900">
                      {req.birthDetails?.dob || 'Not provided'} at {req.birthDetails?.time || '12:00 PM'}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Place of Birth</span>
                    <span className="font-medium text-neutral-900">
                      {req.birthDetails?.place || 'Not provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Practitioner Net (85%)</span>
                    <span className="font-semibold text-emerald-800">
                      ₹{Math.round(req.fee * 0.85)}
                    </span>
                  </div>
                </div>

                {/* Primary Query / Topic */}
                <div className="text-xs space-y-1">
                  <span className="text-neutral-500 font-medium">Client Topic / Question:</span>
                  <p className="p-3 rounded-lg bg-amber-50/50 border border-amber-200/60 text-neutral-800 leading-relaxed font-sans">
                    "{req.birthDetails?.topic || 'General birth chart (Kundli) and planetary transit guidance.'}"
                  </p>
                </div>

                {/* Bottom Actions with Click Debounce / Prevent Duplicate */}
                <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
                  <span className="text-[11px] text-neutral-500">
                    Status: <strong className="text-amber-700">Pending Practitioner Confirmation</strong>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => setDeclineModalItem({ id: req.id, clientName: req.birthDetails?.name || 'Customer' })}
                      className="px-3.5 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      Decline Request
                    </button>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleAccept(req.id)}
                      className="px-4 py-2 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors shadow-2xs flex items-center gap-1.5"
                    >
                      {isProcessing ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-[#29252A] border-t-transparent rounded-full animate-spin" />
                          <span>Accepting...</span>
                        </>
                      ) : (
                        <span>✓ Accept Consultation</span>
                      )}
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Decline Consultation Modal */}
      {declineModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs" 
            onClick={() => setDeclineModalItem(null)} 
          />
          <div className="relative bg-white rounded-2xl border border-neutral-200 shadow-xl max-w-md w-full p-6 space-y-4 z-10 text-xs">
            <h3 className="font-serif text-lg font-medium text-neutral-900">
              Decline Consultation Request
            </h3>
            <p className="text-neutral-600 leading-relaxed">
              Are you sure you wish to decline the consultation request from <strong>{declineModalItem.clientName}</strong>? The client's paid fee will be immediately refunded to their demo wallet.
            </p>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Reason for Declining (Shown to Client):
              </label>
              <textarea
                rows={3}
                value={declineReason}
                onChange={e => setDeclineReason(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setDeclineModalItem(null)}
                className="px-3.5 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDecline}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer shadow-xs"
              >
                Confirm Decline & Refund Client
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
