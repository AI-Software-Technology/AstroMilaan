import React from 'react';
import { useApp } from '../../context/AppContext';
import { MatchCard } from './MatchCard';

export const ShortlistView: React.FC = () => {
  const { profiles, setCurrentTab } = useApp();

  const shortlisted = profiles.filter(p => p.isShortlisted);

  return (
    <div className="w-full bg-[#FAF9F8] py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Saved Profiles
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-neutral-900 mt-1">
              Your Shortlisted Matches ({shortlisted.length})
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-xl mt-1 leading-relaxed">
              Profiles you have bookmarked for careful review. Shortlisting does not notify the other member until you choose to send a connection request.
            </p>
          </div>

          <button
            onClick={() => {
              setCurrentTab('matches');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-700 transition-colors cursor-pointer"
          >
            Explore More Matches
          </button>
        </div>

        {/* Shortlisted Grid */}
        {shortlisted.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {shortlisted.map(profile => (
              <MatchCard key={profile.id} profile={profile} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-[#BB0647] flex items-center justify-center mx-auto">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <h3 className="font-serif text-lg font-medium text-neutral-900">Your Shortlist is Empty</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Tap the heart icon on any match card while browsing to save prospects here for future reference.
            </p>
            <button
              onClick={() => setCurrentTab('matches')}
              className="px-4 py-2 rounded-lg bg-[#E90058] text-white text-xs font-semibold hover:bg-[#BB0647] cursor-pointer"
            >
              Browse Matches Now
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
