import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from './ImageWithFallback';

export const ReelModal: React.FC = () => {
  const { activeReel, closeReel, setCurrentTab, setIsEditProfileOpen, setIsVerificationModalOpen } = useApp();
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(15);
  const [showTips, setShowTips] = useState(false);

  // Keyboard escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeReel();
    };
    if (activeReel) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [activeReel, closeReel]);

  // Simulated progress bar animation
  useEffect(() => {
    if (!activeReel || !isPlaying) return;
    const interval = setInterval(() => {
      setProgress(prev => (prev >= 100 ? 0 : prev + 1.5));
    }, 400);
    return () => clearInterval(interval);
  }, [activeReel, isPlaying]);

  if (!activeReel) return null;

  const isMatrimonial = activeReel.category === 'matrimonial';

  const handleCtaClick = () => {
    closeReel();
    if (activeReel.ctaText === 'Edit Your Profile') {
      setIsEditProfileOpen(true);
    } else if (activeReel.ctaText === 'Review Verification Status') {
      setIsVerificationModalOpen(true);
    } else {
      setCurrentTab(activeReel.ctaTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      onClick={closeReel}
    >
      <div 
        className="relative w-full max-w-sm sm:max-w-md h-[88vh] max-h-[820px] rounded-2xl overflow-hidden bg-neutral-950 flex flex-col justify-between shadow-2xl border border-neutral-800"
        onClick={e => e.stopPropagation()}
      >
        {/* Background Visual (9:16 simulation) */}
        <div className="absolute inset-0 z-0">
          <ImageWithFallback
            src={activeReel.thumbnailUrl}
            alt={activeReel.title}
            fallbackTitle={activeReel.title}
            fallbackCategory={activeReel.topic}
            className={`w-full h-full object-cover transition-transform duration-700 ${isPlaying ? 'scale-105' : 'scale-100'}`}
          />
          {/* Subtle cinematic gradient overlays */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/90" />
        </div>

        {/* Top Header & Progress */}
        <div className="relative z-10 p-4 space-y-3">
          {/* Scrubber Bar */}
          <div className="w-full bg-white/20 h-1 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-300 ${isMatrimonial ? 'bg-[#E90058]' : 'bg-[#FFC43D]'}`}
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5">
              {activeReel.authorPhoto && (
                <div className="w-9 h-9 rounded-full overflow-hidden border border-white/40 shrink-0">
                  <ImageWithFallback
                    src={activeReel.authorPhoto}
                    alt={activeReel.authorName}
                    fallbackTitle={activeReel.authorName}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div>
                <span className="text-xs font-semibold block leading-tight">{activeReel.authorName}</span>
                <span className="text-[10px] text-neutral-300 block leading-tight">{activeReel.authorRole}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors cursor-pointer"
                aria-label={isMuted ? "Unmute audio" : "Mute audio"}
                title={isMuted ? "Audio muted (simulation)" : "Audio playing (simulation)"}
              >
                {isMuted ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  </svg>
                )}
              </button>

              <button
                onClick={closeReel}
                className="p-2 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors cursor-pointer"
                aria-label="Close vertical video"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Center Play/Pause Touch Area */}
        <div 
          className="relative z-10 flex-1 flex items-center justify-center cursor-pointer"
          onClick={() => setIsPlaying(!isPlaying)}
        >
          {!isPlaying && (
            <div className="w-14 h-14 rounded-full bg-black/60 border border-white/30 flex items-center justify-center text-white backdrop-blur-xs">
              <svg className="w-7 h-7 ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          )}
        </div>

        {/* Bottom Details, Tips & Action */}
        <div className="relative z-10 p-5 space-y-3 bg-gradient-to-t from-black via-black/85 to-transparent text-white">
          <div className="flex items-center gap-2 text-[11px] text-neutral-300">
            <span className={`font-semibold uppercase tracking-wider ${isMatrimonial ? 'text-[#E90058]' : 'text-[#FFC43D]'}`}>
              {activeReel.topic}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeReel.duration}</span>
            <span aria-hidden="true">·</span>
            <span>{activeReel.viewsCount} views</span>
            <span aria-hidden="true">·</span>
            <span className="text-[10px] text-neutral-400">Demo Video</span>
          </div>

          <h3 className="font-serif text-lg sm:text-xl font-medium leading-snug text-white">
            {activeReel.title}
          </h3>

          <p className="text-xs text-neutral-300 leading-relaxed line-clamp-3">
            {activeReel.caption}
          </p>

          {/* Expandable Key Advice Takeaways */}
          {activeReel.tips && activeReel.tips.length > 0 && (
            <div className="pt-1">
              <button
                onClick={() => setShowTips(!showTips)}
                className="text-[11px] text-neutral-300 hover:text-white underline cursor-pointer flex items-center gap-1"
              >
                <span>{showTips ? 'Hide Key Highlights' : 'View Key Highlights (Click to read)'}</span>
                <span>{showTips ? '↑' : '↓'}</span>
              </button>

              {showTips && (
                <ul className="mt-2 text-[11px] text-neutral-200 bg-white/10 rounded-lg p-3 space-y-1.5 border border-white/15">
                  {activeReel.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className={isMatrimonial ? 'text-rose-400 font-bold' : 'text-amber-300 font-bold'}>•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Section-Specific Call to Action */}
          <div className="pt-2">
            <button
              onClick={handleCtaClick}
              className={`w-full py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-colors cursor-pointer shadow-md text-center ${
                isMatrimonial
                  ? 'bg-[#E90058] hover:bg-[#BB0647] text-white'
                  : 'bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A]'
              }`}
            >
              {activeReel.ctaText} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
