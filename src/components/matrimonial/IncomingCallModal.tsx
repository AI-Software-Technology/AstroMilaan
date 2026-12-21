import React from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const IncomingCallModal: React.FC = () => {
  const { 
    incomingCallProfile, 
    acceptIncomingCall, 
    declineIncomingCall 
  } = useApp();

  if (!incomingCallProfile) return null;

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div 
        className="bg-neutral-900 border border-neutral-700/80 rounded-3xl max-w-sm w-full p-8 text-center text-white shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Subtle glowing ring */}
        <div className="absolute inset-0 bg-radial from-rose-600/15 via-transparent to-transparent pointer-events-none" />

        <div className="relative space-y-6">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-rose-400 tracking-wider uppercase">
              Incoming Partner Video Call (Demo)
            </span>
            <div className="text-xs text-neutral-400">
              End-to-End Encrypted Simulation
            </div>
          </div>

          {/* Caller Avatar with pulsing ring */}
          <div className="relative w-28 h-28 mx-auto">
            <div className="absolute inset-0 rounded-full border-2 border-rose-500 animate-ping opacity-40" />
            <div className="w-full h-full rounded-full overflow-hidden border-2 border-rose-500 relative z-10 shadow-lg">
              <ImageWithFallback
                src={incomingCallProfile.photoUrl}
                alt={incomingCallProfile.name}
                fallbackTitle={incomingCallProfile.name}
                fallbackCategory="Partner Profile"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div>
            <h3 className="font-serif text-2xl font-medium text-white">
              {incomingCallProfile.name}
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              {incomingCallProfile.occupation} · {incomingCallProfile.location.split(',')[0]}
            </p>
          </div>

          {/* Call Controls: Accept / Decline */}
          <div className="flex items-center justify-center gap-8 pt-4">
            {/* Decline */}
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={declineIncomingCall}
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center transition-transform hover:scale-110 cursor-pointer shadow-lg"
                title="Decline Call"
              >
                <svg className="w-6 h-6 rotate-135" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12c0 2.85 1.2 5.41 3.12 7.24.41.39 1.05.37 1.44-.04l2.12-2.12c.38-.38.41-.98.08-1.4A6.03 6.03 0 018 12c0-2.21 1.79-4 4-4s4 1.79 4 4c0 1.33-.43 2.56-1.16 3.56-.33.42-.3 1.02.08 1.4l2.12 2.12c.39.41 1.03.43 1.44.04C20.8 17.41 22 14.85 22 12c0-5.52-4.48-10-10-10z" />
                </svg>
              </button>
              <span className="text-[11px] text-neutral-400">Decline</span>
            </div>

            {/* Accept */}
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={acceptIncomingCall}
                className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-transform hover:scale-110 cursor-pointer shadow-lg"
                title="Accept Call"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
                </svg>
              </button>
              <span className="text-[11px] text-neutral-400">Accept</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
