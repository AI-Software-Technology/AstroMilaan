import React from 'react';
import { ArrowLeft, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';

export const AstrologerPendingView: React.FC = () => {
  const {
    currentAstrologer,
    simulateApproveAstrologer,
    astrologerLogout,
    exitAstrologerPortal,
    navigateAstrologer,
  } = useApp();

  return (
    <div className="min-h-screen bg-[#FAF3E3] text-[#29252A] flex flex-col justify-between selection:bg-[#FFF6DF] selection:text-[#85420E]">
      <header className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between border-b border-[#E8D0A3] bg-[#FFFDF9]">
        <div className="flex items-center gap-3">
          <img
            src={ASSETS.astrologyLogo}
            onError={(e) => {
              (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
            }}
            alt="AstroMilaan Logo"
            className="h-9 w-auto object-contain"
          />
          <div className="border-l border-[#E6CFA0] pl-3 hidden sm:block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#85420E] block leading-none">
              Astrologer Portal
            </span>
            <span className="text-[11px] text-[#7A5B47]">Pending Review Preview</span>
          </div>
        </div>

        <button
          type="button"
          onClick={exitAstrologerPortal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6CFA0] bg-white hover:bg-[#FFF6DF] text-xs font-semibold text-[#5C3008] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Website</span>
        </button>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 flex items-center justify-center">
        <div className="w-full bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF6DF] border border-[#D99B26] text-[#85420E] flex items-center justify-center">
              <Clock className="w-7 h-7" aria-hidden="true" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Status: Pending Review · Frontend Preview
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#5C3008]">
              Namaste, {currentAstrologer.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B4A35] leading-relaxed max-w-lg mx-auto">
              This screen previews how an unapproved applicant sees the restricted Astrologer Portal until Admin verification is completed.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Application Details Preview
              </span>
              <span className="font-bold">Received</span>
            </div>
            <div className="p-3 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-medium">
                <Clock className="w-4 h-4" aria-hidden="true" />
                Admin Credential Verification
              </span>
              <span className="font-bold">Pending</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFF6DF] border border-[#D99B26] space-y-3 text-xs">
            <p className="font-bold text-[#5C3008] inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#85420E]" aria-hidden="true" />
              UI Preview Shortcut
            </p>
            <p className="text-[#6B4A35] leading-relaxed">
              This button only switches the frontend preview state so you can inspect the full approved Astrologer Portal screens. It does not perform Admin approval on any server.
            </p>
            <button
              type="button"
              onClick={() => {
                simulateApproveAstrologer();
                navigateAstrologer('/astrologer/dashboard');
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold cursor-pointer transition-colors"
            >
              Preview Approved Portal Dashboard →
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#EFE1C6] text-xs">
            <button
              type="button"
              onClick={exitAstrologerPortal}
              className="text-[#6B4A35] hover:text-[#5C3008] cursor-pointer"
            >
              ← Return to Astrology Website
            </button>
            <button
              type="button"
              onClick={astrologerLogout}
              className="text-rose-700 hover:underline font-semibold cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-[#7A5B47] border-t border-[#E8D0A3] bg-[#FFFDF9]">
        <span>AstroMilaan Astrologer Portal · Phase 1 Frontend Preview</span>
      </footer>
    </div>
  );
};
