import React from 'react';
import { useApp } from '../../context/AppContext';

export const AstrologyTransitionView: React.FC = () => {
  const { backToMatrimonial, user } = useApp();

  return (
    <div className="w-full min-h-[calc(100vh-140px)] flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8 bg-[#FAF8F5]">
      <div className="bg-white rounded-2xl border border-neutral-200/90 max-w-lg w-full p-8 text-center space-y-6 shadow-sm">
        
        {/* Symbol */}
        <div className="w-16 h-16 rounded-full bg-[#FFF6DF] border border-[#FFC43D]/60 text-[#85420E] flex items-center justify-center mx-auto text-2xl shadow-2xs">
          ✦
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-semibold tracking-wider text-[#85420E] uppercase">
            Separate Platform Experience
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
            Astrology Section
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed text-balance">
            The dedicated Astrology experience—including expert astrologer directories, live consultation rooms, and sacred remedial items—will be added separately in Phase 2.
          </p>
        </div>

        {/* Account State Continuity Note */}
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-left text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-neutral-500">Account State Preserved:</span>
            <span className="font-semibold text-neutral-900">{user.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Connection Requests Remaining:</span>
            <span className="font-mono font-bold text-[#BB0647]">
              {user.connectionMembership.requestAllowance - user.connectionMembership.requestsUsed}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Partner Calling Minutes:</span>
            <span className="font-mono text-neutral-800">{user.partnerCallingMinutesRemaining} Mins</span>
          </div>
        </div>

        {/* Back to Matrimonial CTA */}
        <div className="pt-2">
          <button
            onClick={backToMatrimonial}
            className="w-full py-3 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold tracking-wide transition-colors shadow-xs cursor-pointer"
          >
            ← Back to Matrimonial Experience
          </button>
        </div>

      </div>
    </div>
  );
};
