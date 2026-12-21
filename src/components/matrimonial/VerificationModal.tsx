import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const VerificationModal: React.FC = () => {
  const { 
    isVerificationModalOpen, 
    setIsVerificationModalOpen, 
    submitVerification,
    user
  } = useApp();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedCountry, setSelectedCountry] = useState<'India' | 'United States' | 'United Kingdom' | 'Canada'>('India');
  const [selectedDocType, setSelectedDocType] = useState('Aadhaar Card (Simulated)');
  const [hasAgreedConsent, setHasAgreedConsent] = useState(false);
  const [simulatedDocFile, setSimulatedDocFile] = useState<string | null>(null);
  const [simulatedSelfieDone, setSimulatedSelfieDone] = useState(false);

  if (!isVerificationModalOpen) return null;

  const handleCountryChange = (country: typeof selectedCountry) => {
    setSelectedCountry(country);
    if (country === 'India') {
      setSelectedDocType('Aadhaar Card (Simulated)');
    } else {
      setSelectedDocType('Passport (Simulated)');
    }
  };

  const resetAndClose = () => {
    setStep(1);
    setIsVerificationModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-xl w-full border border-neutral-200 shadow-2xl overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
                Identity Verification Journey
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                DEMO ONLY
              </span>
            </div>
            <h3 className="font-serif text-xl font-medium text-neutral-900 mt-0.5">
              Simulated Trust & Verification Flow
            </h3>
          </div>
          <button
            onClick={resetAndClose}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close Verification Modal"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Step Progress Indicator */}
        <div className="px-6 py-3 bg-neutral-100/60 border-b border-neutral-200/80 flex items-center justify-between text-xs text-neutral-600">
          <span className={`font-medium ${step >= 1 ? 'text-[#BB0647]' : ''}`}>1. Country</span>
          <span>→</span>
          <span className={`font-medium ${step >= 2 ? 'text-[#BB0647]' : ''}`}>2. Consent</span>
          <span>→</span>
          <span className={`font-medium ${step >= 3 ? 'text-[#BB0647]' : ''}`}>3. Document</span>
          <span>→</span>
          <span className={`font-medium ${step >= 4 ? 'text-[#BB0647]' : ''}`}>4. Liveness</span>
          <span>→</span>
          <span className={`font-medium ${step >= 5 ? 'text-[#BB0647]' : ''}`}>5. Status</span>
        </div>

        {/* Content Body per Step */}
        <div className="p-6 sm:p-8 space-y-6">

          {/* STEP 1: Country & Document Type */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Select Document-Issuing Country
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(['India', 'United States', 'United Kingdom', 'Canada'] as const).map(country => (
                    <button
                      key={country}
                      onClick={() => handleCountryChange(country)}
                      className={`p-3 rounded-lg border text-left font-medium transition-all cursor-pointer ${
                        selectedCountry === country
                          ? 'border-[#BB0647] bg-[#FCE5ED]/40 text-[#BB0647]'
                          : 'border-neutral-200 hover:border-neutral-300 text-neutral-700'
                      }`}
                    >
                      {country}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Supported Verification Method
                </label>
                <div className="space-y-2 text-xs">
                  {selectedCountry === 'India' ? (
                    <>
                      <label className="flex items-center gap-2.5 p-3 rounded-lg border border-neutral-200 bg-neutral-50 cursor-pointer">
                        <input
                          type="radio"
                          name="doc"
                          checked={selectedDocType.includes('Aadhaar')}
                          onChange={() => setSelectedDocType('Aadhaar Card (Simulated)')}
                          className="text-[#BB0647]"
                        />
                        <div>
                          <span className="font-medium text-neutral-900">Aadhaar Verification (Simulated Flow)</span>
                          <p className="text-[11px] text-neutral-500">Fast digital e-KYC demonstration with masked OTP.</p>
                        </div>
                      </label>
                      <label className="flex items-center gap-2.5 p-3 rounded-lg border border-neutral-200 bg-neutral-50 cursor-pointer">
                        <input
                          type="radio"
                          name="doc"
                          checked={selectedDocType.includes('Passport')}
                          onChange={() => setSelectedDocType('Indian Passport (Simulated)')}
                          className="text-[#BB0647]"
                        />
                        <div>
                          <span className="font-medium text-neutral-900">Indian Passport (Simulated)</span>
                          <p className="text-[11px] text-neutral-500">Government passport photo page scan.</p>
                        </div>
                      </label>
                    </>
                  ) : (
                    <>
                      <label className="flex items-center gap-2.5 p-3 rounded-lg border border-neutral-200 bg-neutral-50 cursor-pointer">
                        <input
                          type="radio"
                          name="doc"
                          checked={selectedDocType.includes('Passport')}
                          onChange={() => setSelectedDocType('Passport (Simulated)')}
                          className="text-[#BB0647]"
                        />
                        <div>
                          <span className="font-medium text-neutral-900">International Passport (Simulated)</span>
                          <p className="text-[11px] text-neutral-500">Machine-readable travel document photo page.</p>
                        </div>
                      </label>
                      <label className="flex items-center gap-2.5 p-3 rounded-lg border border-neutral-200 bg-neutral-50 cursor-pointer">
                        <input
                          type="radio"
                          name="doc"
                          checked={selectedDocType.includes('License')}
                          onChange={() => setSelectedDocType('Driver’s License (Simulated)')}
                          className="text-[#BB0647]"
                        />
                        <div>
                          <span className="font-medium text-neutral-900">Driver’s License (Simulated)</span>
                          <p className="text-[11px] text-neutral-500">State or Provincial driver identification card.</p>
                        </div>
                      </label>
                    </>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Continue to Privacy Consent
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Consent & Privacy Notice */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                <span className="font-bold block">Important Demo Prototype Notice</span>
                <p>
                  This is a simulated walkthrough for product demonstration only. <strong>Do NOT upload real passports, Aadhaar cards, or sensitive personal documents.</strong>
                </p>
                <p className="text-[11px] text-amber-800">
                  In a production release, all identity data is processed through cert-accredited trust providers under strict data-protection laws.
                </p>
              </div>

              <label className="flex items-start gap-3 p-3 rounded-lg border border-neutral-200 cursor-pointer text-xs text-neutral-700">
                <input
                  type="checkbox"
                  checked={hasAgreedConsent}
                  onChange={e => setHasAgreedConsent(e.target.checked)}
                  className="mt-0.5 text-[#BB0647]"
                />
                <span>
                  I understand this is a simulation. I consent to walking through the simulated document capture and liveness demonstration.
                </span>
              </label>

              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Back
                </button>
                <button
                  disabled={!hasAgreedConsent}
                  onClick={() => setStep(3)}
                  className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    hasAgreedConsent 
                      ? 'bg-[#E90058] hover:bg-[#BB0647] text-white' 
                      : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  Proceed to Document Capture
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Document Capture Simulation */}
          {step === 3 && (
            <div className="space-y-5 text-center">
              <div className="border-2 border-dashed border-neutral-300 rounded-xl p-8 bg-neutral-50/50 space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-50 text-[#BB0647] flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h4 className="text-sm font-semibold text-neutral-900">
                  {selectedDocType}
                </h4>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  Click below to simulate capturing your sample test document. (No real file is sent over the network).
                </p>

                {simulatedDocFile ? (
                  <div className="py-2 px-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium inline-block">
                    ✓ Sample Test Document Loaded: {simulatedDocFile}
                  </div>
                ) : (
                  <button
                    onClick={() => setSimulatedDocFile('sample_test_doc_preview.jpg')}
                    className="px-4 py-2 rounded-lg bg-white border border-neutral-300 hover:border-neutral-400 text-neutral-800 text-xs font-medium transition-colors shadow-2xs cursor-pointer"
                  >
                    Simulate Sample Document Upload
                  </button>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => setStep(2)}
                  className="px-4 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Back
                </button>
                <button
                  disabled={!simulatedDocFile}
                  onClick={() => setStep(4)}
                  className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    simulatedDocFile 
                      ? 'bg-[#E90058] hover:bg-[#BB0647] text-white' 
                      : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  Next: Selfie / Liveness Check
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Selfie / Liveness Simulation */}
          {step === 4 && (
            <div className="space-y-5 text-center">
              <div className="border border-neutral-200 rounded-xl p-8 bg-neutral-900 text-white space-y-4">
                <div className="w-20 h-20 rounded-full border-2 border-dashed border-rose-400 mx-auto flex items-center justify-center bg-neutral-800">
                  <svg className="w-10 h-10 text-rose-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    Simulated Facial Liveness Check
                  </h4>
                  <p className="text-xs text-neutral-400 max-w-sm mx-auto mt-1">
                    In production, active 3D face liveness verifies that the applicant matches the government photograph.
                  </p>
                </div>

                {simulatedSelfieDone ? (
                  <div className="py-2 px-3 rounded bg-emerald-900/60 border border-emerald-500 text-emerald-200 text-xs font-medium inline-block">
                    ✓ Simulated Liveness Complete (Score: 99.4%)
                  </div>
                ) : (
                  <button
                    onClick={() => setSimulatedSelfieDone(true)}
                    className="px-5 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                  >
                    Simulate 3-Second Liveness Scan
                  </button>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => setStep(3)}
                  className="px-4 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Back
                </button>
                <button
                  disabled={!simulatedSelfieDone}
                  onClick={() => {
                    submitVerification(selectedCountry, selectedDocType);
                    setStep(5);
                  }}
                  className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    simulatedSelfieDone 
                      ? 'bg-[#E90058] hover:bg-[#BB0647] text-white' 
                      : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  Submit for Simulated Review
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Safe Result State: Demo Pending Review */}
          {step === 5 && (
            <div className="space-y-5 text-center py-4">
              <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold px-2.5 py-1 rounded bg-amber-100 text-amber-900">
                  Demo: Pending Review
                </span>
                <h4 className="font-serif text-2xl font-medium text-neutral-900 mt-2">
                  Verification Journey Completed
                </h4>
                <p className="text-xs text-neutral-600 max-w-md mx-auto leading-relaxed">
                  Your simulated submission has been logged under status <strong>“Demo: Pending Review”</strong>. No real personal documents were transmitted.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-left text-xs space-y-1.5 max-w-md mx-auto">
                <p><strong>Issuing Country:</strong> {selectedCountry}</p>
                <p><strong>Document Type:</strong> {selectedDocType}</p>
                <p><strong>Applicant Name:</strong> {user.fullName}</p>
                <p><strong>Status:</strong> Demo: Pending Review (Updated in App State)</p>
              </div>

              <div className="pt-4">
                <button
                  onClick={resetAndClose}
                  className="px-6 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Return to Dashboard
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
