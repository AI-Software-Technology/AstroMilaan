/**
 * ASTRO MILAAN — Dedicated Astrology Customer Auth Gate
 *
 * Displayed when an unauthenticated visitor attempts to open protected Astrology Customer pages.
 * Keeps shared AuthGate and Matrimonial flows completely untouched.
 */
import React from 'react';
import { Lock } from 'lucide-react';
import { useAstrologyAuth } from '../../context/AstrologyAuthContext';

interface AstrologyAuthGateProps {
  sectionTitle: string;
}

export const AstrologyAuthGate: React.FC<AstrologyAuthGateProps> = ({ sectionTitle }) => {
  const { openAuthModal } = useAstrologyAuth();

  return (
    <section
      className="max-w-xl mx-auto px-4 py-16 sm:py-24"
      data-testid="astrology-auth-gate"
    >
      <div className="rounded-2xl bg-[#FFFDF9] border border-[#E7D4B5] p-8 sm:p-10 text-center space-y-5 shadow-sm">
        <div className="w-12 h-12 mx-auto rounded-xl bg-[#FAF0DC] border border-[#E7D4B5] flex items-center justify-center text-[#7A3514]">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#8B4C1A]">ASTRO MILAAN Astrology Account</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#2E160A]">
            Sign in to access {sectionTitle}
          </h1>
          <p className="text-sm text-[#5C3D28] max-w-md mx-auto leading-relaxed">
            Your Astrology profile, birth details, consultations, wallet history, and Astrology Store
            orders are protected under your dedicated Astrology Customer account.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200D] text-[#FFFDF7] text-sm font-semibold transition-colors cursor-pointer"
          >
            Login to Astrology Account
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-[#C98520] bg-[#FFF8E6] hover:bg-[#FFF0CC] text-[#4E230C] text-sm font-semibold transition-colors cursor-pointer"
          >
            Create New Account
          </button>
        </div>
      </div>
    </section>
  );
};
