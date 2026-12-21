import React from 'react';
import { useApp } from '../../context/AppContext';

export const VerificationView: React.FC = () => {
  const { user, setIsVerificationModalOpen } = useApp();

  const currentStatus = user.identityVerification.status;

  return (
    <div className="w-full bg-[#FAF9F8] py-8 lg:py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Trust & Safety Architecture
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
              DEMO ONLY
            </span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-neutral-900 leading-tight">
            Identity Verification Journey
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-2xl">
            A transparent demonstration of how user authentication is modeled. Verified profiles display a distinctive badge, reassuring prospective partners while safeguarding private identifiers.
          </p>
        </div>

        {/* Current User Status Banner */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs text-neutral-500 font-medium">Your Current Verification Status:</span>
              <div className="flex items-center gap-3 mt-1">
                <span className="font-serif text-xl font-medium text-neutral-900">
                  {currentStatus === 'demo_verified' ? 'Demo Verified' : currentStatus === 'pending_review' ? 'Pending Review (Simulated)' : 'Not Started'}
                </span>
                <span className={`px-2.5 py-0.5 rounded text-xs font-semibold ${
                  currentStatus === 'demo_verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                }`}>
                  {currentStatus.toUpperCase()}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsVerificationModalOpen(true)}
              className="px-5 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs whitespace-nowrap"
            >
              Launch Verification Flow Demo
            </button>
          </div>

          <div className="pt-3 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-neutral-600">
            <div>
              <span className="text-neutral-400 block text-[11px]">Issuing Region</span>
              <span className="font-medium text-neutral-800">{user.identityVerification.issuingCountry || 'India'}</span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px]">Selected Standard</span>
              <span className="font-medium text-neutral-800">{user.identityVerification.documentType || 'Aadhaar (Demo Simulation)'}</span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px]">Submission Timestamp</span>
              <span className="font-medium text-neutral-800">{user.identityVerification.submittedAt || '2026-10-15'}</span>
            </div>
          </div>
        </div>

        {/* Step-by-Step Architecture Pipeline */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-6 sm:p-8 space-y-6 shadow-2xs">
          <div>
            <h3 className="font-serif text-xl font-medium text-neutral-900">
              The 5-Stage Verification Journey
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              How production verification will operate once enterprise identity provider services are connected.
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                step: '01',
                title: 'Explicit Consent & Privacy Declaration',
                desc: 'Members agree to cryptographic document hashing. No private identity numbers are ever stored in cleartext or revealed to public visitors.'
              },
              {
                step: '02',
                title: 'Issuing Country & Document Selection',
                desc: 'Indian residents verify via UIDAI-licensed Aadhaar digital OTP or passport; international candidates select passport, provincial driving license, or national ID.'
              },
              {
                step: '03',
                title: 'High-Resolution Document Capture',
                desc: 'Client-side OCR extracts name, birthdate, and document boundaries, instantly cross-checking age requirements (minimum 21 years).'
              },
              {
                step: '04',
                title: '3D Facial Liveness & Biometric Match',
                desc: 'A 3-second camera liveness verification compares facial landmarks against the government document photograph to eliminate duplicate or fraudulent accounts.'
              },
              {
                step: '05',
                title: 'Verified Trust Badge Issuance',
                desc: 'Upon successful review, the profile receives an authentic “Verified” trust indicator, enhancing connection acceptance rates by over 40%.'
              }
            ].map(stage => (
              <div key={stage.step} className="p-4 rounded-xl border border-neutral-200/70 bg-neutral-50/60 flex items-start gap-4">
                <span className="w-8 h-8 rounded-lg bg-rose-50 text-[#BB0647] font-bold text-xs flex items-center justify-center shrink-0">
                  {stage.step}
                </span>
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-neutral-900">{stage.title}</h4>
                  <p className="text-xs text-neutral-600 leading-relaxed">{stage.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Privacy Disclaimer Callout */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <strong>Prototype Compliance Note:</strong> This demonstration does not solicit or persist real Aadhaar, passport, or biometric records. All checks execute safely in frontend browser memory.
          </div>
        </div>

      </div>
    </div>
  );
};
