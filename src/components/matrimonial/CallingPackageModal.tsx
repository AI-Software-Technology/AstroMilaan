import React from 'react';
import { useApp } from '../../context/AppContext';
import { PARTNER_CALLING_PACKAGES } from '../../data/mockData';

export const CallingPackageModal: React.FC = () => {
  const { 
    isCallingPackageModalOpen, 
    setIsCallingPackageModalOpen, 
    user, 
    rechargeCallingPackage 
  } = useApp();

  if (!isCallingPackageModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-3xl w-full border border-neutral-200 shadow-2xl overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-800">
                Partner Audio & Video Calling Minutes
              </span>
              <span className="px-2 py-0.5 rounded bg-neutral-200 text-neutral-800 text-[10px] font-bold">
                SEPARATE CALLING PACKAGES
              </span>
            </div>
            <h3 className="font-serif text-2xl font-medium text-neutral-900 mt-0.5">
              Secure Partner Conversation Minutes
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Encrypted partner calls include a 2-minute free trial demo. Continuing past the trial requires partner calling minutes.
            </p>
          </div>
          <button
            onClick={() => setIsCallingPackageModalOpen(false)}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close Calling Package Modal"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Current Balance Callout */}
        <div className="px-6 py-3 bg-neutral-100/70 border-b border-neutral-200 flex items-center justify-between text-xs">
          <div>
            <span className="text-neutral-600">Current Calling Balance: </span>
            <strong className="text-neutral-900 font-mono text-sm">{user.partnerCallingMinutesRemaining} Minutes</strong>
          </div>
          <span className="text-[11px] text-neutral-500">
            Valid across Audio & Video Calls
          </span>
        </div>

        {/* Packages Grid */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {PARTNER_CALLING_PACKAGES.map((pkg: any) => (
            <div 
              key={pkg.id}
              className={`rounded-xl border p-6 flex flex-col justify-between transition-all ${
                pkg.popular
                  ? 'border-neutral-900 bg-neutral-50 shadow-sm ring-1 ring-neutral-900'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-lg font-medium text-neutral-900">{pkg.name}</h4>
                  {pkg.popular && (
                    <span className="text-[10px] font-bold bg-neutral-900 text-white px-2 py-0.5 rounded">
                      Popular
                    </span>
                  )}
                </div>

                <div className="mt-4 mb-2">
                  <span className="font-mono text-2xl font-bold text-neutral-900">
                    ₹{pkg.price.toLocaleString()}
                  </span>
                  <span className="text-xs text-neutral-500 block">
                    {pkg.validityDays} Days Validity
                  </span>
                </div>

                <div className="py-2 px-3 rounded bg-white border border-neutral-200 text-xs font-semibold text-neutral-800 mb-3">
                  {pkg.minutes} High-Definition Calling Minutes
                </div>

                <p className="text-[11px] text-neutral-500">
                  Approx. ₹{pkg.pricePerMinute.toFixed(2)} / minute rate. Supports both video and voice calls.
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-neutral-200">
                <button
                  onClick={() => rechargeCallingPackage(pkg)}
                  className="w-full py-2.5 rounded-lg text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 text-white transition-colors cursor-pointer text-center"
                >
                  Add {pkg.minutes} Mins (Demo)
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 text-[11px] text-neutral-500 text-center">
          Note: Calling packages do not grant profile request allowances; they are strictly dedicated to partner call duration.
        </div>
      </div>
    </div>
  );
};
