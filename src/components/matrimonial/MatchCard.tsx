import React from 'react';
import { MatrimonialProfile } from '../../types';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface MatchCardProps {
  profile: MatrimonialProfile;
}

export const MatchCard: React.FC<MatchCardProps> = ({ profile }) => {
  const { 
    setSelectedProfile, 
    toggleShortlist, 
    sendConnectionRequest, 
    acceptConnectionRequest,
    openPartnerChat,
    startPartnerCall,
    simulateIncomingCall
  } = useApp();

  return (
    <div className="group rounded-xl border border-neutral-200/80 bg-white overflow-hidden hover:border-neutral-300 hover:shadow-md transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Profile Image with subtle overlay */}
        <div className="relative aspect-4/3 w-full overflow-hidden bg-neutral-100">
          <ImageWithFallback
            src={profile.photoUrl}
            alt={profile.name}
            fallbackTitle={profile.name}
            fallbackCategory="Matrimonial Profile"
            className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
          />

          {/* Shortlist Toggle Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleShortlist(profile.id);
            }}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm border border-neutral-200/80 flex items-center justify-center text-neutral-600 hover:text-[#BB0647] hover:scale-110 transition-all shadow-xs cursor-pointer"
            aria-label={profile.isShortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
          >
            <svg 
              className={`w-4 h-4 ${profile.isShortlisted ? 'fill-[#E90058] text-[#E90058]' : 'text-neutral-600'}`} 
              fill={profile.isShortlisted ? 'currentColor' : 'none'} 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>

          {/* Verification Label (Demo indicator) */}
          <div className="absolute bottom-2.5 left-2.5 bg-neutral-900/80 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[10px] font-medium tracking-wide">
            {profile.verifiedStatus === 'demo_verified' ? 'Demo Verified' : 'Pending Review (Demo)'}
          </div>
        </div>

        {/* Content Area */}
        <div className="p-4 space-y-2.5">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif text-lg font-medium text-neutral-900 leading-snug">
                {profile.name}
              </h3>
              {/* Unboxed Metadata with · separator (Zero-Pill Rule) */}
              <div className="flex items-center gap-1.5 text-xs text-neutral-500 mt-0.5">
                <span>{profile.age} yrs</span>
                <span aria-hidden="true">·</span>
                <span>{profile.height}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.location.split(',')[0]}</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] font-semibold text-[#BB0647] block font-mono">
                {profile.simulatedMatchPercent}% Match
              </span>
              <span className="text-[9px] text-neutral-600 block">Simulated</span>
            </div>
          </div>

          {/* Profession & Education */}
          <div className="text-xs text-neutral-700 space-y-0.5">
            <p className="font-medium truncate">{profile.occupation}</p>
            <p className="text-neutral-500 text-[11px] truncate">{profile.education} · {profile.religion} ({profile.community})</p>
          </div>

          {/* Bio Preview */}
          <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
            {profile.bio}
          </p>

          {/* Interests (unboxed metadata) */}
          <div className="text-[11px] text-neutral-500 flex flex-wrap items-center gap-1.5 pt-1">
            {profile.interests.slice(0, 3).map((interest, idx) => (
              <React.Fragment key={interest}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{interest}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-4 pt-2 border-t border-neutral-100 flex flex-col gap-2">
        {/* Conditional Action based on Connection Status */}
        {profile.connectionStatus === 'accepted' ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
              <span className="font-medium">Connected</span>
              <span className="text-[10px] text-neutral-500">Calling & Chat Active</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => openPartnerChat(profile)}
                className="py-1.5 px-2 rounded border border-neutral-300 hover:bg-neutral-50 text-xs font-medium text-neutral-800 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 text-neutral-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <span>Chat</span>
              </button>

              <button
                onClick={() => startPartnerCall(profile, 'video')}
                className="py-1.5 px-2 rounded bg-[#E90058] hover:bg-[#BB0647] text-xs font-medium text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                title="Launch 2-minute free trial video call"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>Call (Trial)</span>
              </button>
            </div>

            {/* Quick demo incoming call button for testing the incoming call modal */}
            <button
              onClick={() => simulateIncomingCall(profile)}
              className="w-full text-center text-[10px] text-neutral-500 hover:text-neutral-800 transition-colors py-0.5 cursor-pointer"
            >
              Simulate Incoming Call from {profile.name}
            </button>
          </div>
        ) : profile.connectionStatus === 'request_received' ? (
          <div className="space-y-1.5">
            <div className="text-[11px] text-neutral-600 font-medium">Received Connection Request</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => acceptConnectionRequest(profile.id)}
                className="py-1.5 px-2 rounded bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Accept
              </button>
              <button
                onClick={() => setSelectedProfile(profile)}
                className="py-1.5 px-2 rounded border border-neutral-300 hover:bg-neutral-50 text-xs font-medium text-neutral-700 transition-colors cursor-pointer"
              >
                Review
              </button>
            </div>
          </div>
        ) : profile.connectionStatus === 'request_sent' ? (
          <div className="flex items-center justify-between text-xs py-1.5 px-3 rounded bg-neutral-100 text-neutral-600">
            <span>Request Sent (Pending)</span>
            <button
              onClick={() => setSelectedProfile(profile)}
              className="text-[#BB0647] font-medium hover:underline cursor-pointer"
            >
              View
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setSelectedProfile(profile)}
              className="py-2 px-3 rounded border border-neutral-200 hover:border-neutral-300 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer text-center"
            >
              View Profile
            </button>
            <button
              onClick={() => sendConnectionRequest(profile.id)}
              className="py-2 px-3 rounded bg-[#E90058] hover:bg-[#BB0647] text-xs font-medium text-white transition-colors cursor-pointer text-center shadow-2xs"
            >
              Connect
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
