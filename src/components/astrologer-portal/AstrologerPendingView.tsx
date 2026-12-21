import React from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';

export const AstrologerPendingView: React.FC = () => {
  const {
    currentAstrologer,
    simulateApproveAstrologer,
    astrologerLogout,
    exitAstrologerPortal,
    navigateAstrologer
  } = useApp();

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-between selection:bg-[#FFF6DF] selection:text-[#85420E]">
      
      {/* Top Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-[#FFE5A3] bg-[#FFFDF9]">
        <div className="flex items-center gap-3">
          <img
            src={ASSETS.astrologyLogo}
            onError={(e) => {
              (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
            }}
            alt="Astrology Logo"
            className="h-10 w-auto object-contain"
          />
          <div className="border-l border-amber-300 pl-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#85420E] block leading-none">
              Astrologer Portal
            </span>
            <span className="text-[10px] text-neutral-500 font-medium">Application Status</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exitAstrologerPortal}
            className="text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
          >
            Customer Website ↗
          </button>
          <button
            onClick={astrologerLogout}
            className="text-xs font-medium text-rose-700 hover:text-rose-800 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Review Status Card */}
      <div className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 flex items-center justify-center">
        <div className="w-full bg-white rounded-2xl border border-amber-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-amber-50 border border-amber-300 text-amber-700 flex items-center justify-center text-2xl shadow-2xs">
              ⏳
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 px-3 py-1 rounded-full bg-amber-100 border border-amber-200 inline-block">
              Application Under Administrative Review
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight pt-1">
              Namaste, {currentAstrologer.name}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-lg mx-auto">
              Your practitioner application is currently being evaluated by our Vedic scholarship committee. Full portal tools (Consultation Requests, Client Chats, Live Broadcasting) remain locked until credential verification is complete.
            </p>
          </div>

          {/* Application Summary Box */}
          <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3 text-xs">
            <div className="font-semibold text-neutral-900 border-b border-neutral-200/60 pb-2 flex items-center justify-between">
              <span>Submitted Application Profile</span>
              <span className="text-[11px] text-neutral-500 font-normal">
                Ref: {currentAstrologer.id}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-neutral-700">
              <div>
                <span className="text-neutral-500 block text-[11px]">Title / Role:</span>
                <span className="font-medium text-neutral-900">{currentAstrologer.title}</span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[11px]">Email:</span>
                <span className="font-medium text-neutral-900">{currentAstrologer.email}</span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[11px]">Experience:</span>
                <span className="font-medium text-neutral-900">{currentAstrologer.experienceYears} Years</span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[11px]">Consultation Rates:</span>
                <span className="font-medium text-neutral-900">
                  Chat ₹{currentAstrologer.chatRatePerMinute}/min · Video ₹{currentAstrologer.videoRatePerMinute}/min
                </span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[11px]">Specialties:</span>
                <span className="font-medium text-neutral-900">{currentAstrologer.expertise?.join(', ')}</span>
              </div>
              <div>
                <span className="text-neutral-500 block text-[11px]">Verification Docs:</span>
                <span className="font-medium text-neutral-900">{currentAstrologer.qualificationProof || 'Certificate of Jyotish'}</span>
              </div>
            </div>
          </div>

          {/* Verification Pipeline Checklist */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-700">
              Review Pipeline Checklist
            </h2>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 flex items-center justify-between">
                <span>✓ Application Form & Contact Details</span>
                <span className="font-medium text-[11px]">Verified</span>
              </div>
              <div className="p-2.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 flex items-center justify-between">
                <span>⏳ Vedic Credentials & Certificate Audit</span>
                <span className="font-medium text-[11px]">In Progress</span>
              </div>
              <div className="p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-600 flex items-center justify-between">
                <span>○ Sample Chart Interpretation Review</span>
                <span className="font-medium text-[11px]">Scheduled</span>
              </div>
            </div>
          </div>

          {/* Demo Action: Simulate Approval */}
          <div className="p-4 rounded-xl bg-[#FFF6DF] border border-[#FFC43D] space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-base">✦</span>
              <strong className="text-xs text-[#85420E]">Evaluation Simulation Control</strong>
            </div>
            <p className="text-xs text-neutral-700 leading-relaxed">
              To evaluate the full practitioner portal experience without waiting for a manual administrative review, you may approve this application instantly below:
            </p>
            <button
              type="button"
              onClick={() => {
                simulateApproveAstrologer();
                navigateAstrologer('/astrologer/dashboard');
              }}
              className="w-full py-2.5 px-4 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer shadow-xs"
            >
              Simulate Demo Approval & Unlock Full Portal →
            </button>
          </div>

          {/* Footer controls */}
          <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-xs">
            <button
              type="button"
              onClick={exitAstrologerPortal}
              className="text-neutral-600 hover:text-neutral-900 cursor-pointer"
            >
              ← Return to Customer Website
            </button>
            <button
              type="button"
              onClick={astrologerLogout}
              className="text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
            >
              Sign Out
            </button>
          </div>

        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-neutral-400 border-t border-neutral-200/60 bg-[#FFFDF9]">
        <span>Astrologer Practitioner Portal · Application Review Gateway</span>
      </footer>

    </div>
  );
};
