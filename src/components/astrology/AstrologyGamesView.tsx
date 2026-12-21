import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ASTRO_GAMES, AstroGameItem, GAMES_PAGE_BACKGROUND } from '../../data/gamesData';

export const AstrologyGamesView: React.FC = () => {
  const { setCurrentTab, openGame } = useApp();
  const [selectedGameForModal, setSelectedGameForModal] = useState<AstroGameItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Close coming soon modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedGameForModal(null);
      }
    };
    if (selectedGameForModal) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [selectedGameForModal]);

  const handleImageError = (id: string) => {
    setFailedImages(prev => ({ ...prev, [id]: true }));
  };

  return (
    <div className="relative min-h-screen text-[#3A1408] overflow-x-hidden bg-[#FBF6EC]">
      {/* Games Page Background Illustration: clearly visible, centered, and fixed behind content */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${GAMES_PAGE_BACKGROUND})`,
          backgroundPosition: 'center top'
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-16 lg:pb-20">
        
        {/* Breadcrumb Bar */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#695347] mb-6 sm:mb-8 font-medium">
          <button
            type="button"
            onClick={() => {
              setCurrentTab('astro_home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 text-[#5C3008] hover:text-[#85420E] transition-colors cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
            <span>Home</span>
          </button>
          <span className="text-[#B89874]">/</span>
          <span className="text-[#3A1408] font-semibold" aria-current="page">
            Games
          </span>
        </nav>

        {/* Heading Section */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center justify-center gap-2.5 sm:gap-3 mb-1">
            <svg
              className="w-7 h-7 sm:w-9 sm:h-9 text-[#E7A92E] shrink-0 drop-shadow-xs"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" />
            </svg>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#3A1408] tracking-tight leading-tight">
              Astro Games
            </h1>
          </div>

          {/* Golden Horizontal Pill Accent (Under the star / title like screenshot) */}
          <div className="w-14 h-1.5 bg-[#E7A92E] rounded-full mx-auto mb-2" aria-hidden="true" />

          <p className="font-serif italic sm:not-italic sm:font-sans text-sm sm:text-base text-[#523A2E] font-medium leading-relaxed">
            Explore fun astrology-inspired games
          </p>
        </div>

        {/* 6 Game Cards Grid (3 Columns, 2 Rows on Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          {ASTRO_GAMES.map((game) => (
            <div
              key={game.id}
              className="group bg-[#FFF7E8] rounded-2xl border border-[#EED6A8] p-5 sm:p-6 shadow-[0_4px_20px_rgba(133,66,14,0.08)] hover:shadow-[0_10px_28px_rgba(133,66,14,0.14)] hover:border-[#DDBA70] transition-all duration-300 flex flex-col justify-between items-center text-center"
            >
              {/* Card Illustration */}
              <div className="w-full flex items-center justify-center aspect-[16/11] relative overflow-hidden rounded-xl bg-transparent">
                {!failedImages[game.id] ? (
                  <img
                    src={game.imageUrl}
                    alt={game.title}
                    onError={() => handleImageError(game.id)}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-104 select-none"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[#FFF8E8] border border-[#FFDE99] rounded-xl text-[#85420E] p-4">
                    <span className="text-3xl mb-1">✦</span>
                    <span className="text-xs font-semibold">{game.title}</span>
                  </div>
                )}
              </div>

              {/* Title & Description */}
              <div className="w-full mt-3 sm:mt-4">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[#3B190C] leading-snug">
                  {game.title}
                </h2>
                <p className="text-xs sm:text-[13px] text-[#695347] mt-1.5 leading-relaxed max-w-xs mx-auto">
                  {game.description}
                </p>
              </div>

              {/* Play Game Button Row Flanked by Stars */}
              <div className="w-full mt-5 sm:mt-6 flex items-center justify-center gap-3">
                <span className="text-[#E7A92E] text-base select-none drop-shadow-2xs" aria-hidden="true">
                  ✦
                </span>

                <button
                  type="button"
                  onClick={() => {
                    if (game.id === 'love-compatibility' || game.slug === 'love-compatibility') {
                      openGame('love-compatibility');
                    } else {
                      setSelectedGameForModal(game);
                    }
                  }}
                  className="px-6 sm:px-7 py-2.5 rounded-full bg-gradient-to-r from-[#F6BE3D] to-[#E9A924] hover:from-[#F0B429] hover:to-[#DB9815] text-[#341707] font-bold text-xs sm:text-sm tracking-wide shadow-xs hover:shadow-md transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                  aria-label={`Play ${game.title}`}
                >
                  <span>Play Game</span>
                  <span className="text-sm font-bold leading-none">→</span>
                </button>

                <span className="text-[#E7A92E] text-base select-none drop-shadow-2xs" aria-hidden="true">
                  ✦
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* "Game Coming Soon" Dialog Modal */}
      {selectedGameForModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="coming-soon-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setSelectedGameForModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#FFF7E8] border-2 border-[#E7A92E] p-6 shadow-2xl text-center relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              onClick={() => setSelectedGameForModal(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#FFF3D1] border border-[#E7A92E]/40 text-[#5C3008] hover:bg-[#FFE5A3] flex items-center justify-center text-sm font-bold cursor-pointer transition-colors"
              aria-label="Close dialog"
            >
              ✕
            </button>

            {/* Modal Icon / Thumbnail */}
            <div className="w-20 h-20 mx-auto rounded-full bg-[#FFF3D1] border-2 border-[#E7A92E] flex items-center justify-center text-[#85420E] text-3xl shadow-inner mb-4 overflow-hidden">
              {!failedImages[selectedGameForModal.id] ? (
                <img
                  src={selectedGameForModal.imageUrl}
                  alt={selectedGameForModal.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>✦</span>
              )}
            </div>

            <span className="inline-block px-3 py-1 rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[11px] font-bold text-[#85420E] uppercase tracking-wider mb-2">
              Game Coming Soon ✦
            </span>

            <h3 id="coming-soon-title" className="font-serif text-xl sm:text-2xl font-bold text-[#3B190C] mb-2">
              {selectedGameForModal.title}
            </h3>

            <p className="text-xs sm:text-sm text-[#5B3E31] leading-relaxed mb-4">
              {selectedGameForModal.description}
            </p>

            <div className="bg-[#FAF4E6] border border-[#E8D1A0] rounded-xl p-3 text-xs text-[#695347] mb-5 space-y-1">
              <p className="font-semibold text-[#4A2612]">
                Our scholars and game designers are crafting this interactive experience.
              </p>
              <p className="text-[11px] text-[#7E6554] font-mono">
                Assigned Route: {selectedGameForModal.route}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedGameForModal(null)}
              className="w-full py-2.5 px-6 rounded-full bg-gradient-to-r from-[#F6BE3D] to-[#E9A924] hover:from-[#F0B429] hover:to-[#DB9815] text-[#341707] font-bold text-xs sm:text-sm tracking-wide shadow-sm hover:shadow transition-colors cursor-pointer"
            >
              Explore Other Games →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
