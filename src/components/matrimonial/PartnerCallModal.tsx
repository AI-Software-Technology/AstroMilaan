import React from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const PartnerCallModal: React.FC = () => {
  const { 
    partnerCall, 
    endPartnerCall, 
    toggleMute, 
    toggleCamera, 
    toggleSpeaker, 
    toggleCameraFlip,
    fastForwardPartnerTrial,
    setIsCallingPackageModalOpen,
    user
  } = useApp();

  if (!partnerCall || !partnerCall.isOpen) return null;

  const { profile, callType, secondsLeft, status, isMuted, isCameraOff, isSpeakerOn, isFacingFront } = partnerCall;

  // Format seconds to mm:ss
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  const isExpired = status === 'trial_ended' || secondsLeft <= 0;

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950 flex flex-col justify-between text-white p-4 sm:p-8 animate-in fade-in duration-200">
      
      {/* Top Bar: Connection status & 2-Minute Free Trial Countdown */}
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div>
            <span className="text-xs font-medium tracking-wide text-neutral-300">
              Encrypted Peer Connection (Demo Only)
            </span>
            <div className="text-[11px] text-neutral-400">
              {profile.name} · {callType === 'video' ? 'HD Video Call' : 'Encrypted Voice Call'}
            </div>
          </div>
        </div>

        {/* 2-Min Free Trial Timer Card */}
        <div className="flex items-center gap-3">
          <div className="bg-neutral-900/90 border border-neutral-700/80 px-3.5 py-1.5 rounded-lg text-right">
            <div className="text-[10px] text-rose-300 font-semibold uppercase tracking-wider">
              2-Min Free Trial Demo
            </div>
            <div className={`font-mono text-base font-bold ${secondsLeft <= 15 ? 'text-rose-400 animate-pulse' : 'text-white'}`}>
              {formatTime(secondsLeft)}
            </div>
          </div>

          {/* Quick fast-forward button for QA convenience */}
          <button
            onClick={fastForwardPartnerTrial}
            className="hidden sm:inline-block px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[10px] text-neutral-400 hover:text-white transition-colors cursor-pointer"
            title="Fast forward to trial expiration"
          >
            Fast Forward ⏩
          </button>
        </div>
      </div>

      {/* Main Viewport Area */}
      <div className="relative flex-1 my-6 rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-800 flex items-center justify-center">
        {callType === 'video' ? (
          <>
            {/* Simulated Partner Video Stream */}
            <div className="w-full h-full relative">
              <ImageWithFallback
                src={profile.photoUrl}
                alt={profile.name}
                fallbackTitle={profile.name}
                fallbackCategory="Partner Video Feed"
                className="w-full h-full object-cover filter brightness-95"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-transparent to-neutral-950/40 pointer-events-none" />

              {/* Partner Name Overlay */}
              <div className="absolute bottom-4 left-4 bg-neutral-900/80 backdrop-blur-sm px-3 py-1 rounded text-xs font-medium text-white">
                {profile.name} (Live Simulated Video)
              </div>
            </div>

            {/* Self Camera Picture-in-Picture */}
            <div className="absolute top-4 right-4 w-32 sm:w-44 aspect-3/4 rounded-xl overflow-hidden border-2 border-white/20 shadow-2xl bg-neutral-800">
              {isCameraOff ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-xs text-neutral-400 p-2 text-center bg-neutral-900">
                  <svg className="w-6 h-6 mb-1 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                  </svg>
                  Camera Off
                </div>
              ) : (
                <div className="w-full h-full relative bg-neutral-700">
                  <ImageWithFallback
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-1 right-1 bg-black/60 px-1.5 py-0.5 rounded text-[9px]">
                    You ({isFacingFront ? 'Front' : 'Back'})
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Audio Call Layout */
          <div className="text-center space-y-4 max-w-sm p-6">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-rose-500/40 mx-auto shadow-xl ring-8 ring-rose-500/10">
              <ImageWithFallback
                src={profile.photoUrl}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="font-serif text-2xl font-medium text-white">{profile.name}</h3>
              <p className="text-xs text-neutral-400 mt-1">Encrypted Voice Call Connected</p>
            </div>
            <div className="font-mono text-sm text-neutral-300 bg-neutral-800/80 px-3 py-1.5 rounded-full inline-block">
              {formatTime(secondsLeft)} / 02:00
            </div>
          </div>
        )}

        {/* Trial Expired Overlay Modal */}
        {isExpired && (
          <div className="absolute inset-0 bg-neutral-950/90 backdrop-blur-md flex items-center justify-center p-6 z-20 animate-in fade-in">
            <div className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-md w-full p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-500/20 text-[#E90058] flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">
                  2-Minute Free Trial Concluded
                </span>
                <h4 className="font-serif text-2xl font-medium text-white">
                  Continue Your Conversation
                </h4>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  The complimentary 2-minute introductory call has elapsed. To continue high-definition conversations with {profile.name}, activate a dedicated Partner Calling Plan.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-neutral-800 border border-neutral-700 text-xs text-neutral-300 text-left space-y-1">
                <div className="flex justify-between">
                  <span>Current Calling Balance:</span>
                  <span className="font-semibold text-white font-mono">{user.partnerCallingMinutesRemaining} Minutes</span>
                </div>
                <div className="text-[11px] text-neutral-400">
                  Connection membership requests do not cover voice/video calling minutes.
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => {
                    endPartnerCall();
                    setIsCallingPackageModalOpen(true);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  View Calling Packages (Demo)
                </button>
                <button
                  onClick={endPartnerCall}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium transition-colors cursor-pointer"
                >
                  End Call
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Control Bar */}
      <div className="flex items-center justify-center gap-4 sm:gap-6 z-10 pb-2">
        {/* Mute Toggle */}
        <button
          onClick={toggleMute}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
            isMuted ? 'bg-rose-600 text-white' : 'bg-neutral-800 hover:bg-neutral-700 text-white'
          }`}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isMuted ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            )}
          </svg>
        </button>

        {/* Camera Toggle (Video Call only) */}
        {callType === 'video' && (
          <button
            onClick={toggleCamera}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
              isCameraOff ? 'bg-rose-600 text-white' : 'bg-neutral-800 hover:bg-neutral-700 text-white'
            }`}
            title={isCameraOff ? 'Turn camera on' : 'Turn camera off'}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </button>
        )}

        {/* Flip Camera (Video Call only) */}
        {callType === 'video' && (
          <button
            onClick={toggleCameraFlip}
            className="w-12 h-12 rounded-full bg-neutral-800 hover:bg-neutral-700 text-white flex items-center justify-center transition-all cursor-pointer shadow-md"
            title="Switch front / rear camera"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        )}

        {/* Speaker Toggle */}
        <button
          onClick={toggleSpeaker}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
            isSpeakerOn ? 'bg-neutral-800 text-white' : 'bg-neutral-700 text-neutral-400'
          }`}
          title="Toggle speaker"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
        </button>

        {/* End Call Button */}
        <button
          onClick={endPartnerCall}
          className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg hover:scale-105"
          title="End Call"
        >
          <svg className="w-6 h-6 rotate-135" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12c0 2.85 1.2 5.41 3.12 7.24.41.39 1.05.37 1.44-.04l2.12-2.12c.38-.38.41-.98.08-1.4A6.03 6.03 0 018 12c0-2.21 1.79-4 4-4s4 1.79 4 4c0 1.33-.43 2.56-1.16 3.56-.33.42-.3 1.02.08 1.4l2.12 2.12c.39.41 1.03.43 1.44.04C20.8 17.41 22 14.85 22 12c0-5.52-4.48-10-10-10z" />
          </svg>
        </button>
      </div>
    </div>
  );
};
