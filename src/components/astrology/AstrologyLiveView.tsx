import React from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstrologyLiveView: React.FC = () => {
  const { liveSessions, openLiveRoom } = useApp();

  return (
    <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#85420E] mb-1">
              <span>Interactive Astrological Broadcasts</span>
              <span className="text-neutral-300">·</span>
              <span>Demo Streams</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-neutral-900 tracking-tight">
              Live Astrologer Sessions
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-2xl leading-relaxed">
              Join interactive live streams where certified scholars explore planetary alignments, discuss Vedic dasha principles, and answer audience questions.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 text-xs text-neutral-600 shadow-2xs">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFC43D] animate-pulse" />
            <span>Simulated live stream environment</span>
          </div>
        </div>

        {/* Sessions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {liveSessions.map(session => (
            <div 
              key={session.id}
              className="bg-white rounded-2xl border border-neutral-200/90 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Media Aspect */}
                <div className="relative aspect-16/9 bg-neutral-950 overflow-hidden">
                  <ImageWithFallback
                    src={session.streamImage}
                    alt={session.topic}
                    fallbackTitle={session.topic}
                    fallbackCategory="Live Broadcast"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                  {/* Badges */}
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    {session.status === 'live' ? (
                      <span className="px-3 py-1 rounded bg-[#85420E] text-[#FFFDF9] text-xs font-bold flex items-center gap-2 shadow-xs">
                        <span className="w-2 h-2 rounded-full bg-[#FFC43D] animate-pulse" />
                        DEMO LIVE
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded bg-neutral-900/80 text-neutral-200 text-xs font-medium">
                        🗓 Scheduled: {session.scheduledTime}
                      </span>
                    )}

                    {session.status === 'live' && (
                      <span className="px-2.5 py-1 rounded bg-neutral-900/80 text-neutral-100 text-xs">
                        👁 {session.viewerCount} Viewers
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <span className="text-xs text-[#FFC43D] font-medium block">
                      {session.astrologerName} ({session.astrologerTitle})
                    </span>
                    <h2 className="font-serif text-xl font-medium leading-snug">
                      {session.topic}
                    </h2>
                  </div>
                </div>

                {/* Details */}
                <div className="p-6 space-y-3">
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Watch our scholar break down celestial configurations, planetary retrogrades, and practical daily remedial chanting methods. Ask questions in the live chat or reserve a 1-on-1 private consultation directly from the stream.
                  </p>
                  
                  <div className="pt-2 border-t border-neutral-100 flex flex-wrap gap-2 text-[11px] text-neutral-500">
                    <span>✦ Parashari System</span>
                    <span>·</span>
                    <span>✦ Public Q&A</span>
                    <span>·</span>
                    <span>✦ Direct Booking Available</span>
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="p-6 pt-0">
                <button
                  onClick={() => openLiveRoom(session)}
                  className="w-full py-3 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs text-center flex items-center justify-center gap-2"
                >
                  <span>{session.status === 'live' ? 'Enter Live Broadcast Room →' : 'Set Reminder / View Details'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
};
