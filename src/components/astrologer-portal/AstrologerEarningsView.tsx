import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const AstrologerEarningsView: React.FC = () => {
  const { astrologerEarnings, requestAstrologerPayout, currentAstrologer, showToast } = useApp();

  const [filterType, setFilterType] = useState<'all' | 'video' | 'chat'>('all');
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState<number>(1000);
  const [isProcessingPayout, setIsProcessingPayout] = useState(false);

  const totalGross = astrologerEarnings.reduce((acc, e) => acc + e.grossFee, 0);
  const totalNetPractitioner = astrologerEarnings.reduce((acc, e) => acc + e.practitionerSplit, 0);
  const totalCommission = astrologerEarnings.reduce((acc, e) => acc + e.platformCommission, 0);

  const availableBalance = astrologerEarnings
    .filter(e => e.payoutStatus === 'available')
    .reduce((acc, e) => acc + e.practitionerSplit, 0);

  const filteredEarnings = astrologerEarnings.filter(e => {
    if (filterType === 'all') return true;
    return e.type === filterType;
  });

  const handleOpenPayout = () => {
    setPayoutAmount(availableBalance > 0 ? availableBalance : 1000);
    setIsPayoutModalOpen(true);
  };

  const handleConfirmPayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (payoutAmount <= 0) return;

    setIsProcessingPayout(true);
    setTimeout(() => {
      setIsProcessingPayout(false);
      requestAstrologerPayout(payoutAmount);
      setIsPayoutModalOpen(false);
    }, 450);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Earnings & Revenue Reports
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Transparent breakdown of client consultation fees, 85% practitioner revenue split, and simulated NEFT settlements.
          </p>
        </div>

        <button
          onClick={handleOpenPayout}
          disabled={availableBalance <= 0}
          className="px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-2xs self-start sm:self-auto"
        >
          Request NEFT Payout (₹{availableBalance.toLocaleString('en-IN')}) →
        </button>
      </div>

      {/* Primary Financial Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Available Balance */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/90 shadow-2xs space-y-1">
          <span className="text-xs text-neutral-500 font-medium">Available for Withdrawal</span>
          <p className="font-serif text-3xl font-medium text-emerald-800">
            ₹{availableBalance.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-emerald-700 block">
            Ready for instant bank settlement
          </span>
        </div>

        {/* Total Net Practitioner Earnings */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/90 shadow-2xs space-y-1">
          <span className="text-xs text-neutral-500 font-medium">Practitioner Net Revenue (85%)</span>
          <p className="font-serif text-3xl font-medium text-neutral-900">
            ₹{totalNetPractitioner.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-neutral-500 block">
            Net take-home after platform fee
          </span>
        </div>

        {/* Total Gross Bookings */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/90 shadow-2xs space-y-1">
          <span className="text-xs text-neutral-500 font-medium">Total Gross Client Fees</span>
          <p className="font-serif text-3xl font-medium text-neutral-900">
            ₹{totalGross.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-neutral-500 block">
            Across {astrologerEarnings.length} completed sessions
          </span>
        </div>

        {/* Platform Technology Commission */}
        <div className="bg-white p-5 rounded-2xl border border-neutral-200/90 shadow-2xs space-y-1">
          <span className="text-xs text-neutral-500 font-medium">Platform Technology Fee (15%)</span>
          <p className="font-serif text-3xl font-medium text-neutral-600">
            ₹{totalCommission.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-neutral-400 block">
            Covers video infrastructure & hosting
          </span>
        </div>

      </div>

      {/* Disclaimers & Split Structure */}
      <div className="p-4 rounded-xl bg-[#FFF6DF]/70 border border-[#FFC43D]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#85420E]">
        <div className="space-y-0.5">
          <p className="font-semibold">Transparent Practitioner Split Structure:</p>
          <p className="text-neutral-700 leading-relaxed">
            You retain <strong>85%</strong> of all consultation billing. Settlements are processed weekly via NEFT direct to your registered bank account.
          </p>
        </div>
        <div className="shrink-0 text-[11px] bg-white px-3 py-1.5 rounded-lg border border-amber-300 font-mono text-neutral-800">
          Demo Financial Records (Simulated)
        </div>
      </div>

      {/* Consultation Transactions Table */}
      <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs overflow-hidden space-y-4 p-5 sm:p-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
          <h2 className="font-serif text-lg font-medium text-neutral-900">
            Consultation Revenue Ledger
          </h2>

          {/* Filter */}
          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1 font-medium rounded-lg transition-colors cursor-pointer ${
                filterType === 'all' ? 'bg-white text-neutral-900 shadow-2xs font-semibold' : 'text-neutral-600'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setFilterType('video')}
              className={`px-3 py-1 font-medium rounded-lg transition-colors cursor-pointer ${
                filterType === 'video' ? 'bg-white text-neutral-900 shadow-2xs font-semibold' : 'text-neutral-600'
              }`}
            >
              Video Only
            </button>
            <button
              onClick={() => setFilterType('chat')}
              className={`px-3 py-1 font-medium rounded-lg transition-colors cursor-pointer ${
                filterType === 'chat' ? 'bg-white text-neutral-900 shadow-2xs font-semibold' : 'text-neutral-600'
              }`}
            >
              Chat Only
            </button>
          </div>
        </div>

        {filteredEarnings.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500">
            No earning records match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-400 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 px-4">Client</th>
                  <th className="pb-3 px-4">Session Type</th>
                  <th className="pb-3 px-4">Duration</th>
                  <th className="pb-3 px-4">Gross Fee</th>
                  <th className="pb-3 px-4">Net Share (85%)</th>
                  <th className="pb-3 pl-4 text-right">Payout Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-neutral-700">
                {filteredEarnings.map(item => (
                  <tr key={item.id} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="py-3.5 pr-4 font-medium text-neutral-900 whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-neutral-900">
                      {item.clientName}
                    </td>
                    <td className="py-3.5 px-4 capitalize">
                      {item.type === 'video' ? '📹 Video Call' : '💬 Private Chat'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {item.durationMinutes} mins
                    </td>
                    <td className="py-3.5 px-4 font-medium text-neutral-900">
                      ₹{item.grossFee}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-800">
                      ₹{item.practitionerSplit}
                    </td>
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      {item.payoutStatus === 'available' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          Available
                        </span>
                      )}
                      {item.payoutStatus === 'paid_out' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-100 text-neutral-600">
                          Settled via NEFT
                        </span>
                      )}
                      {item.payoutStatus === 'pending' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                          Processing
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* Payout Modal */}
      {isPayoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs" 
            onClick={() => setIsPayoutModalOpen(false)} 
          />
          <div className="relative bg-white rounded-2xl border border-neutral-200 shadow-xl max-w-md w-full p-6 space-y-4 z-10 text-xs">
            
            <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
              <h3 className="font-serif text-lg font-medium text-neutral-900">
                Request NEFT Payout Settlement
              </h3>
              <button
                onClick={() => setIsPayoutModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-neutral-600 leading-relaxed">
              Initiate a simulated NEFT payout of your accrued consultation earnings to your registered bank account.
            </p>

            {/* Linked Bank Card */}
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1.5 text-neutral-700">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                Destination Bank Account
              </span>
              <p className="font-semibold text-neutral-900">{currentAstrologer.bankName || 'HDFC Bank, BKC Branch'}</p>
              <div className="flex justify-between text-[11px] text-neutral-500">
                <span>A/C: {currentAstrologer.accountNumber || '•••• •••• •••• 8492'}</span>
                <span>IFSC: {currentAstrologer.ifscCode || 'HDFC0001892'}</span>
              </div>
            </div>

            <form onSubmit={handleConfirmPayout} className="space-y-4">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Payout Amount (₹)
                </label>
                <input
                  type="number"
                  min="500"
                  max={availableBalance || 50000}
                  value={payoutAmount}
                  onChange={e => setPayoutAmount(Number(e.target.value))}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                  required
                />
                <span className="text-[11px] text-neutral-500 block mt-1">
                  Available for withdrawal: ₹{availableBalance.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessingPayout}
                  className="px-4 py-2 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isProcessingPayout ? 'Processing...' : 'Confirm Simulated Payout →'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
