import React from 'react';
import { useApp } from '../../context/AppContext';
import { CONNECTION_MEMBERSHIPS } from '../../data/mockData';

export const MembershipModal: React.FC = () => {
  const { 
    isMembershipModalOpen, 
    setIsMembershipModalOpen, 
    user, 
    upgradeMembership 
  } = useApp();

  if (!isMembershipModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-4xl w-full border border-neutral-200 shadow-2xl overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
                Matrimonial Connection Memberships
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-100 text-[#BB0647] text-[10px] font-bold">
                DEMO PACKAGES
              </span>
            </div>
            <h3 className="font-serif text-2xl font-medium text-neutral-900 mt-0.5">
              Choose Your Connection Allowance
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Connection requests allow direct contact unlock with prospective partners. (Kept strictly separate from Partner Calling Plans).
            </p>
          </div>
          <button
            onClick={() => setIsMembershipModalOpen(false)}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close Membership Modal"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Current Tier Callout */}
        <div className="px-6 py-3 bg-[#FCE5ED]/40 border-b border-rose-200/60 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            <span className="text-neutral-600">Active Membership: </span>
            <strong className="text-[#BB0647]">{user.connectionMembership.tier}</strong>
            <span className="mx-2 text-neutral-300">·</span>
            <span>Used: {user.connectionMembership.requestsUsed} of {user.connectionMembership.requestAllowance} requests</span>
          </div>
          <div className="text-[11px] text-neutral-500">
            Expires: {user.connectionMembership.expiresAt}
          </div>
        </div>

        {/* Membership Cards Grid */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {CONNECTION_MEMBERSHIPS.map(pkg => {
            const isCurrent = user.connectionMembership.tier === pkg.tier;

            return (
              <div 
                key={pkg.tier}
                className={`rounded-xl border p-6 flex flex-col justify-between transition-all ${
                  isCurrent 
                    ? 'border-[#BB0647] bg-[#FCE5ED]/20 shadow-sm ring-1 ring-[#BB0647]' 
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-serif text-xl font-medium text-neutral-900">{pkg.tier}</h4>
                    {isCurrent && (
                      <span className="text-[10px] font-bold text-[#BB0647] uppercase tracking-wide">
                        Active
                      </span>
                    )}
                  </div>

                  <div className="mt-4 mb-3">
                    <span className="font-mono text-2xl font-bold text-neutral-900">
                      ₹{pkg.price.toLocaleString()}
                    </span>
                    <span className="text-xs text-neutral-500 block">
                      for {pkg.validityMonths} months validity
                    </span>
                  </div>

                  <div className="py-2 px-3 rounded bg-neutral-50 border border-neutral-100 text-xs font-semibold text-[#BB0647] mb-4">
                    {pkg.requestAllowance} Direct Connection Requests
                  </div>

                  <ul className="space-y-2 text-xs text-neutral-600">
                    {pkg.benefits.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#BB0647] font-bold">✓</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6 mt-6 border-t border-neutral-100">
                  <button
                    disabled={isCurrent}
                    onClick={() => upgradeMembership(pkg)}
                    className={`w-full py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center ${
                      isCurrent
                        ? 'bg-neutral-100 text-neutral-400 cursor-default'
                        : 'bg-[#E90058] hover:bg-[#BB0647] text-white shadow-xs'
                    }`}
                  >
                    {isCurrent ? 'Current Plan' : 'Select Plan (Demo)'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Disclaimer Footer */}
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 text-[11px] text-neutral-500 text-center">
          Simulation Notice: Selecting a tier instantly updates your remaining requests in browser state without real financial transactions.
        </div>
      </div>
    </div>
  );
};
