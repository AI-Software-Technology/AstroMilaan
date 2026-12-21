import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ASTROLOGY_PACKAGES, ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstroVideoModal: React.FC = () => {
  const { 
    astroTrialSession, 
    endAstroTrial, 
    fastForwardAstroTrial, 
    continuePaidAstroSession, 
    user 
  } = useApp();

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  if (!astroTrialSession || (astroTrialSession.type !== 'video' && astroTrialSession.type !== 'audio')) return null;

  const { astrologer, secondsLeft, isTrialExpired, activePackage, isPaidWalletVerified, type } = astroTrialSession;
  const isAudioOnly = type === 'audio';

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-neutral-900 rounded-2xl max-w-4xl w-full h-[90vh] max-h-[780px] flex flex-col border border-neutral-700 shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Floating Control Bar */}
        <div className="absolute top-0 left-0 right-0 z-20 p-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-[#FFC43D]/60 bg-neutral-800">
              <ImageWithFallback
                src={astrologer.photoUrl}
                alt={astrologer.name}
                fallbackTitle={astrologer.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-serif text-sm sm:text-base font-semibold block">{astrologer.name}</span>
              <span className="text-xs text-neutral-300">
                1-on-1 {isAudioOnly ? 'Audio Call' : 'Video Call'} Consultation{' '}
                {isPaidWalletVerified ? '(Wallet Verified)' : '(Free Trial)'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 ${
              isTrialExpired 
                ? 'bg-rose-900/80 border-rose-500 text-rose-200' 
                : activePackage || isPaidWalletVerified
                ? 'bg-emerald-900/80 border-emerald-500 text-emerald-200'
                : 'bg-amber-950/80 border-[#FFC43D] text-[#FFC43D]'
            }`}>
              <span className="text-[10px] font-semibold uppercase tracking-wider">
                {activePackage ? 'Package Time:' : isPaidWalletVerified ? 'Session Ready:' : 'Free Trial:'}
              </span>
              <span className="font-mono text-sm font-bold">
                {formatTime(secondsLeft)}
              </span>
            </div>

            {!isTrialExpired && !activePackage && (
              <button
                onClick={fastForwardAstroTrial}
                className="text-xs text-neutral-300 hover:text-white underline cursor-pointer"
                title="Fast forward trial to test expiration package reminder"
              >
                Fast-Forward
              </button>
            )}

            <button
              onClick={endAstroTrial}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              End Session
            </button>
          </div>
        </div>

        {/* Video Stage Area */}
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
          {/* Astrologer Main Video Feed */}
          <div className="w-full h-full relative">
            <ImageWithFallback
              src={ASSETS.astroConsultStudy}
              alt="Astrologer Video Feed"
              fallbackTitle="Astrologer Consultation Room"
              className="w-full h-full object-cover filter brightness-95"
            />

            {/* Astrologer Watermark Tag */}
            <div className="absolute bottom-6 left-6 bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg text-white text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{astrologer.name} (Live Audio/Video Active)</span>
            </div>
          </div>

          {/* User Self Inset Camera */}
          <div className="absolute top-20 right-6 w-32 h-44 sm:w-40 sm:h-52 rounded-xl overflow-hidden border-2 border-white/20 bg-neutral-800 shadow-xl z-10 flex flex-col items-center justify-center">
            {isCameraOff ? (
              <div className="text-center p-2 text-neutral-400 space-y-1">
                <span className="text-xl block">🚫</span>
                <span className="text-[10px] block">Camera Off</span>
              </div>
            ) : (
              <ImageWithFallback
                src={user.avatarUrl}
                alt={user.fullName}
                fallbackTitle={user.fullName}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute bottom-1.5 left-2 right-2 bg-black/60 text-[10px] text-white text-center rounded py-0.5 truncate">
              {user.fullName.split(' ')[0]} (You)
            </div>
          </div>

          {/* Bottom Floating Call Controls */}
          <div className="absolute bottom-6 z-20 flex items-center gap-3">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`w-11 h-11 rounded-full flex items-center justify-center text-sm transition-colors cursor-pointer ${
                isMuted ? 'bg-rose-600 text-white' : 'bg-neutral-800/90 text-white hover:bg-neutral-700'
              }`}
              title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {isMuted ? '🔇' : '🎙️'}
            </button>
            <button
              onClick={() => setIsCameraOff(!isCameraOff)}
              className={`w-11 h-11 rounded-full flex items-center justify-center text-sm transition-colors cursor-pointer ${
                isCameraOff ? 'bg-rose-600 text-white' : 'bg-neutral-800/90 text-white hover:bg-neutral-700'
              }`}
              title={isCameraOff ? 'Turn camera on' : 'Turn camera off'}
            >
              {isCameraOff ? '📷✕' : '📹'}
            </button>
            <button
              onClick={endAstroTrial}
              className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center text-sm cursor-pointer"
              title="Hang up consultation"
            >
              📞
            </button>
          </div>
        </div>

        {/* TRIAL EXPIRED PACKAGE BANNER (Section 10) */}
        {isTrialExpired && (
          <div className="p-4 sm:p-5 bg-[#FFF6DF] border-t-2 border-[#FFC43D] text-neutral-900 animate-in slide-in-from-bottom-2 space-y-3 z-30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-serif text-sm sm:text-base font-semibold block text-neutral-900">
                  Simulated 2-Minute Free Trial Ended
                </span>
                <p className="text-xs text-neutral-600">
                  Select a consultation package below to continue your live video consultation with {astrologer.name}.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#85420E] bg-white px-2 py-0.5 rounded border border-[#FFC43D]/60 self-start sm:self-auto">
                No Real Payment Charged
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ASTROLOGY_PACKAGES.map(pkg => (
                <button
                  key={pkg.id}
                  onClick={() => continuePaidAstroSession(pkg)}
                  className="p-3 rounded-xl bg-white border border-neutral-300 hover:border-[#FFC43D] text-left transition-colors cursor-pointer shadow-2xs"
                >
                  <span className="font-semibold text-xs text-neutral-900 block truncate">{pkg.name}</span>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="font-mono font-bold text-sm text-[#85420E]">₹{pkg.price}</span>
                    <span className="text-[11px] text-neutral-500">{pkg.durationMinutes} Mins Video</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
