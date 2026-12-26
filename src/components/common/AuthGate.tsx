import React from 'react';
import { useApp } from '../../context/AppContext';
import { NavigationTab } from '../../types';

interface AuthGateProps {
  targetTabName?: string;
  isAstrologySection?: boolean;
}

export const AuthGate: React.FC<AuthGateProps> = ({ targetTabName = 'this section', isAstrologySection = false }) => {
  const { openAuthModal, currentTab, setCurrentTab } = useApp();

  const handleReturnHome = () => {
    if (isAstrologySection) {
      setCurrentTab('astro_home');
    } else {
      setCurrentTab('matrimonial');
    }
  };

  return (
    <div className={`w-full min-h-[calc(100vh-140px)] flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8 ${
      isAstrologySection ? 'bg-[#FAF8F5]' : 'bg-[#FAF9F8]'
    }`}>
      <div className={`bg-white rounded-2xl border max-w-md w-full p-8 text-center space-y-6 shadow-sm ${
        isAstrologySection ? 'border-amber-200' : 'border-rose-100'
      }`}>
        <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center text-2xl shadow-2xs ${
          isAstrologySection ? 'bg-[#FFF6DF] border border-[#FFC43D]/50 text-[#85420E]' : 'bg-rose-50 border border-rose-200 text-[#BB0647]'
        }`}>
          🔒
        </div>

        <div className="space-y-2">
          <span className={`text-[11px] font-semibold uppercase tracking-wider ${
            isAstrologySection ? 'text-[#85420E]' : 'text-[#BB0647]'
          }`}>
            Protected Customer Channel
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
            Sign In Required
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed text-balance">
            To view <strong>{targetTabName}</strong>, please log in with your customer account or sign up in seconds.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 text-xs text-neutral-600 text-left space-y-1.5">
          <div className="flex items-center gap-2 font-medium text-neutral-800">
            <span>🛡️</span>
            <span>Privacy & Confidentiality Protected</span>
          </div>
          <p className="text-[11px] text-neutral-500">
            Member profiles, private chat conversations, call trials, and astrological consults are strictly shielded from unauthenticated access.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            onClick={() => openAuthModal('login', currentTab)}
            className={`w-full py-3 rounded-lg text-xs font-semibold tracking-wide transition-colors cursor-pointer shadow-xs ${
              isAstrologySection
                ? 'bg-[#6B2B12] hover:bg-[#54200C] text-white'
                : 'bg-[#E90058] hover:bg-[#BB0647] text-white'
            }`}
          >
            Customer Login →
          </button>

          <button
            onClick={() => openAuthModal('signup', currentTab)}
            className={`w-full py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isAstrologySection
                ? 'border-[#D99B26] bg-[#FFC43D] hover:bg-[#ebb12e] text-[#3B180A]'
                : 'border-neutral-300 hover:bg-neutral-50 text-neutral-700'
            }`}
          >
            Create Customer Account
          </button>

          <button
            onClick={handleReturnHome}
            className="w-full py-2 text-xs text-neutral-500 hover:text-neutral-800 cursor-pointer"
          >
            ← Return to {isAstrologySection ? 'Astrology Home' : 'Matrimonial Home'}
          </button>
        </div>
      </div>
    </div>
  );
};
