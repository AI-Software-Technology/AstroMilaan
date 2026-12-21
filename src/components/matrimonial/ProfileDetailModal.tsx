import React from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const ProfileDetailModal: React.FC = () => {
  const { 
    selectedProfile, 
    setSelectedProfile, 
    toggleShortlist, 
    sendConnectionRequest,
    acceptConnectionRequest,
    declineConnectionRequest,
    withdrawConnectionRequest,
    openPartnerChat,
    openMatrimonialChatView,
    startPartnerCall,
    showToast
  } = useApp();

  if (!selectedProfile) return null;

  const p = selectedProfile;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-neutral-200 shadow-2xl relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Sticky Close Button */}
        <button
          onClick={() => setSelectedProfile(null)}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 border border-neutral-200 flex items-center justify-center text-neutral-600 hover:text-neutral-900 transition-colors shadow-xs cursor-pointer"
          aria-label="Close Profile Modal"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Modal Hero / Gallery Header */}
        <div className="grid grid-cols-1 md:grid-cols-2 bg-neutral-50 border-b border-neutral-200">
          <div className="relative aspect-4/3 md:aspect-auto md:h-full bg-neutral-200 min-h-64">
            <ImageWithFallback
              src={p.photoUrl}
              alt={p.name}
              fallbackTitle={p.name}
              fallbackCategory="Matrimonial Portrait"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-3 left-3 bg-neutral-900/80 text-white px-2.5 py-1 rounded text-xs">
              {p.verifiedStatus === 'demo_verified' ? 'Identity Verified (Demo)' : 'Pending Review (Demo)'}
            </div>
          </div>

          <div className="p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#BB0647] uppercase tracking-wider">
                  Matrimonial Profile
                </span>
                <span className="text-xs font-mono font-bold text-neutral-800">
                  {p.simulatedMatchPercent}% Compatibility (Demo)
                </span>
              </div>

              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 mt-1">
                {p.name}
              </h2>

              <div className="flex items-center gap-2 text-xs text-neutral-600 mt-1">
                <span>{p.age} years</span>
                <span>·</span>
                <span>{p.height}</span>
                <span>·</span>
                <span>{p.location}</span>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-200/80 space-y-1.5 text-xs text-neutral-700">
                <p><strong>Occupation:</strong> {p.occupation}</p>
                <p><strong>Company / Practice:</strong> {p.company}</p>
                <p><strong>Education:</strong> {p.education} ({p.university})</p>
                <p><strong>Annual Package:</strong> {p.annualIncome}</p>
              </div>
            </div>

            {/* Quick action buttons in header */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                onClick={() => toggleShortlist(p.id)}
                className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  p.isShortlisted 
                    ? 'border-rose-300 bg-rose-50 text-[#BB0647]' 
                    : 'border-neutral-300 text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <svg className={`w-4 h-4 ${p.isShortlisted ? 'fill-[#E90058]' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span>{p.isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
              </button>

              {p.connectionStatus === 'accepted' ? (
                <>
                  <button
                    onClick={() => {
                      setSelectedProfile(null);
                      openMatrimonialChatView(p);
                    }}
                    className="py-2 px-3 rounded-lg border border-[#BB0647] bg-[#FCE5ED] text-[#BB0647] hover:bg-rose-100 text-xs font-semibold transition-colors cursor-pointer text-center"
                  >
                    💬 Open Chat
                  </button>
                  <button
                    onClick={() => {
                      setSelectedProfile(null);
                      startPartnerCall(p, 'video');
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer text-center"
                  >
                    📹 Video Call (2m Trial)
                  </button>
                </>
              ) : p.connectionStatus === 'request_received' ? (
                <div className="flex-1 flex gap-2">
                  <button
                    onClick={() => acceptConnectionRequest(p.id)}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer text-center"
                  >
                    Accept Request
                  </button>
                  <button
                    onClick={() => declineConnectionRequest(p.id)}
                    className="py-2 px-3 rounded-lg border border-neutral-300 hover:bg-neutral-100 text-neutral-700 text-xs font-medium cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              ) : p.connectionStatus === 'request_sent' ? (
                <div className="flex-1 flex items-center justify-between gap-2 p-1.5 rounded-lg bg-neutral-100">
                  <span className="text-neutral-600 text-xs pl-2">Request Pending</span>
                  <button
                    onClick={() => withdrawConnectionRequest(p.id)}
                    className="px-2.5 py-1 text-xs text-rose-600 hover:text-rose-800 font-semibold cursor-pointer hover:underline"
                  >
                    Withdraw
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => sendConnectionRequest(p.id)}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer text-center"
                >
                  Connect Directly
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Detailed Sections */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* About & Bio */}
          <div>
            <h3 className="font-serif text-lg font-medium text-neutral-900 mb-2">
              About & Personal Outlook
            </h3>
            <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
              {p.bio}
            </p>
          </div>

          {/* Cultural & Lifestyle Attributes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-neutral-50 border border-neutral-100 text-xs">
            <div>
              <span className="text-neutral-500 block text-[11px]">Religion & Caste</span>
              <span className="font-medium text-neutral-900">{p.religion} ({p.community})</span>
            </div>
            <div>
              <span className="text-neutral-500 block text-[11px]">Mother Tongue</span>
              <span className="font-medium text-neutral-900">{p.motherTongue}</span>
            </div>
            <div>
              <span className="text-neutral-500 block text-[11px]">Dietary Habit</span>
              <span className="font-medium text-neutral-900">{p.diet}</span>
            </div>
            <div>
              <span className="text-neutral-500 block text-[11px]">Manglik Status</span>
              <span className="font-medium text-neutral-900">{p.manglik}</span>
            </div>
          </div>

          {/* Interests & Lifestyle */}
          <div>
            <h3 className="font-serif text-lg font-medium text-neutral-900 mb-2">
              Interests & Pastimes
            </h3>
            <div className="flex flex-wrap gap-2 text-xs">
              {p.interests.map(interest => (
                <span key={interest} className="px-3 py-1 rounded bg-neutral-100 border border-neutral-200 text-neutral-800">
                  {interest}
                </span>
              ))}
            </div>
          </div>

          {/* Matrimonial Compatibility & Values Alignment */}
          <div className="p-5 rounded-xl border border-rose-200/80 bg-[#FCE5ED]/30 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#BB0647] uppercase tracking-wider">
                Lifestyle & Values Compatibility (Simulated)
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-neutral-700 list-disc list-inside">
              {p.compatibilityPoints.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
            <p className="text-[10px] text-neutral-500 pt-1">
              Note: Compatibility highlights are simulated suggestions based on mutual lifestyle preferences and do not guarantee relationship outcomes.
            </p>
          </div>

          {/* Safety, Block & Report Controls */}
          <div className="pt-4 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-4 text-neutral-500">
              <button
                onClick={() => {
                  showToast(`Report logged for profile: ${p.name}. Our moderation team has been notified (Demo).`, 'info');
                }}
                className="hover:text-rose-600 transition-colors cursor-pointer"
              >
                Report Profile
              </button>
              <span>·</span>
              <button
                onClick={() => {
                  showToast(`${p.name} has been blocked from your search feed (Demo).`, 'warning');
                  setSelectedProfile(null);
                }}
                className="hover:text-rose-600 transition-colors cursor-pointer"
              >
                Block Member
              </button>
            </div>

            <button
              onClick={() => setSelectedProfile(null)}
              className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
