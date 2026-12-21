import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Info,
  X,
} from 'lucide-react';
import type { ConsultationMode, RechargePackagePreview, WalletEligibilityResult } from '../../types';

export const FALLBACK_RECHARGE_PACKAGES: RechargePackagePreview[] = [
  { id: 'pkg_125', baseAmount: 125, bonusPercent: 100, bonusAmount: 125, totalCredit: 250, validityDays: null, label: 'Starter Bonus', isPopular: false, isActive: true, sortOrder: 1 },
  { id: 'pkg_200', baseAmount: 200, bonusPercent: 50, bonusAmount: 100, totalCredit: 300, validityDays: null, label: 'Quick Top-Up', isPopular: false, isActive: true, sortOrder: 2 },
  { id: 'pkg_500', baseAmount: 500, bonusPercent: 20, bonusAmount: 100, totalCredit: 600, validityDays: null, label: 'Most Popular', isPopular: true, isActive: true, sortOrder: 3 },
  { id: 'pkg_1000', baseAmount: 1000, bonusPercent: 20, bonusAmount: 200, totalCredit: 1200, validityDays: null, label: 'Value Pack', isPopular: false, isActive: true, sortOrder: 4 },
  { id: 'pkg_2000', baseAmount: 2000, bonusPercent: 25, bonusAmount: 500, totalCredit: 2500, validityDays: null, label: 'Super Saver', isPopular: true, isActive: true, sortOrder: 5 },
  { id: 'pkg_3000', baseAmount: 3000, bonusPercent: 25, bonusAmount: 750, totalCredit: 3750, validityDays: null, label: 'Guidance Plus', isPopular: false, isActive: true, sortOrder: 6 },
  { id: 'pkg_4000', baseAmount: 4000, bonusPercent: 25, bonusAmount: 1000, totalCredit: 5000, validityDays: null, label: 'Family Pack', isPopular: false, isActive: true, sortOrder: 7 },
  { id: 'pkg_8000', baseAmount: 8000, bonusPercent: 25, bonusAmount: 2000, totalCredit: 10000, validityDays: null, label: 'Royal Credit', isPopular: false, isActive: true, sortOrder: 8 },
];

interface LowWalletBalanceModalProps {
  isOpen: boolean;
  eligibility: WalletEligibilityResult | null;
  onClose: () => void;
}

function formatModeLabel(mode: ConsultationMode): string {
  if (mode === 'audio') return 'Audio Call';
  if (mode === 'video') return 'Video Call';
  return 'Chat';
}

export const LowWalletBalanceModal: React.FC<LowWalletBalanceModalProps> = ({
  isOpen,
  eligibility,
  onClose,
}) => {
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [gatewayConfirmed, setGatewayConfirmed] = useState(false);

  const packages = useMemo(() => {
    if (eligibility?.rechargePackages && eligibility.rechargePackages.length > 0) {
      return eligibility.rechargePackages.filter((pkg) => pkg.isActive);
    }
    return FALLBACK_RECHARGE_PACKAGES;
  }, [eligibility?.rechargePackages]);

  // Reset UI state whenever the modal opens for a new eligibility check
  useEffect(() => {
    if (isOpen && eligibility) {
      setGatewayConfirmed(false);
      const recommended =
        packages.find((pkg) => pkg.totalCredit >= eligibility.shortfallAmount) || packages[0] || null;
      setSelectedPackageId(recommended?.id ?? null);
    }
  }, [isOpen, eligibility, packages]);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !eligibility) return null;

  const selectedPackage = packages.find((pkg) => pkg.id === selectedPackageId) || packages[0] || null;
  const modeLabel = formatModeLabel(eligibility.mode);

  const handleSelectPackage = (pkg: RechargePackagePreview) => {
    setSelectedPackageId(pkg.id);
    setGatewayConfirmed(false);
  };

  const handleProceedRecharge = () => {
    // Phase 1 strict invariant: NEVER credit wallet, NEVER fake payment success
    setGatewayConfirmed(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#2B150A]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      data-testid="low-wallet-modal-backdrop"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="low-wallet-modal-title"
        aria-describedby="low-wallet-modal-desc"
        className="bg-[#FFFDF7] border border-[#E8D5B3] rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-1.5 rounded-lg text-[#6B5748] hover:text-[#6B2B12] hover:bg-[#FFF6DF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
          aria-label="Close Insufficient Wallet Balance dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-5">
          {/* Centered Warning Heading & Exact Description */}
          <div className="text-center space-y-2 pt-1 px-6">
            <div className="inline-flex items-center justify-center gap-2.5">
              <AlertTriangle
                className="w-6 h-6 text-[#F59E0B] fill-[#F59E0B] [&>path:not(:first-child)]:stroke-white shrink-0"
                aria-hidden="true"
              />
              <h2
                id="low-wallet-modal-title"
                className="font-serif text-xl sm:text-2xl font-bold text-[#6B2B12] leading-snug"
              >
                Insufficient Wallet Balance
              </h2>
            </div>
            <p
              id="low-wallet-modal-desc"
              className="text-xs sm:text-sm text-[#4E2F1E] leading-relaxed max-w-lg mx-auto"
            >
              Your current wallet balance is{' '}
              <span className="font-bold text-[#3B180A] tabular-nums">
                ₹{eligibility.currentBalance.toLocaleString('en-IN')}
              </span>
              . Add money to start your {modeLabel} consultation with{' '}
              <span className="font-semibold text-[#6B2B12]">{eligibility.astrologerName}</span>.
            </p>
          </div>

          {/* 4-Column Summary Strip Matching Reference */}
          <div className="rounded-xl border border-[#EFE1C6] bg-[#FFF6DF]/70 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E8D5B3] text-center">
            <div className="px-3 py-3">
              <span className="text-[11px] font-medium text-[#7A5B47] block">Current Balance</span>
              <span className="font-bold text-sm sm:text-base text-[#3B180A] tabular-nums mt-0.5 block">
                ₹ {eligibility.currentBalance.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="px-3 py-3">
              <span className="text-[11px] font-medium text-[#7A5B47] block">Consultation</span>
              <span className="font-bold text-sm sm:text-base text-[#3B180A] tabular-nums mt-0.5 block">
                {modeLabel} (₹{(eligibility.ratePerMinute ?? 0).toLocaleString('en-IN')}/min)
              </span>
            </div>

            <div className="px-3 py-3">
              <span className="text-[11px] font-medium text-[#7A5B47] block">Required Balance</span>
              <span className="font-bold text-sm sm:text-base text-[#3B180A] tabular-nums mt-0.5 block">
                ₹ {eligibility.requiredMinimumBalance.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="px-3 py-3">
              <span className="text-[11px] font-semibold text-[#9A2E13] block">Shortfall</span>
              <span className="font-bold text-sm sm:text-base text-[#C22B1E] tabular-nums mt-0.5 block">
                ₹ {eligibility.shortfallAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Choose a Recharge Package — 4x2 Grid Matching Reference */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#6B2B12]">Choose a Recharge Package</h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {packages.map((pkg) => {
                const isSelected = selectedPackage?.id === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => handleSelectPackage(pkg)}
                    aria-pressed={isSelected}
                    className={`relative rounded-xl px-2.5 pt-2.5 pb-3 text-center border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#6B2B12] to-[#4A1C0A] border-[#6B2B12] text-[#FFFDF7] ring-2 ring-[#FFC43D] shadow-md'
                        : 'bg-[#FFFDF7] border-[#E8D5B3] text-[#3B180A] hover:bg-[#FFF6DF] hover:border-[#D9A74E]'
                    }`}
                  >
                    {/* Top Extra % Pill */}
                    <div className="flex items-center justify-center mb-1.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                          isSelected
                            ? 'bg-[#FFC43D] text-[#3B180A]'
                            : 'bg-[#FFE8A3] text-[#6B2B12]'
                        }`}
                      >
                        {pkg.bonusPercent}% Extra
                      </span>
                    </div>

                    {/* Selected Gold Check Circle */}
                    {isSelected && (
                      <span className="w-4.5 h-4.5 rounded-full bg-[#FFC43D] text-[#3B180A] flex items-center justify-center absolute top-2 right-2 shadow-2xs">
                        <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                      </span>
                    )}

                    {/* Base Price */}
                    <div
                      className={`text-lg font-bold tabular-nums leading-tight ${
                        isSelected ? 'text-[#FFFDF7]' : 'text-[#3B180A]'
                      }`}
                    >
                      ₹{pkg.baseAmount.toLocaleString('en-IN')}
                    </div>

                    {/* Bonus Amount */}
                    <div
                      className={`text-[11px] font-semibold tabular-nums mt-0.5 ${
                        isSelected ? 'text-[#FFC43D]' : 'text-[#D9531E]'
                      }`}
                    >
                      + ₹{pkg.bonusAmount.toLocaleString('en-IN')} Bonus
                    </div>

                    {/* Total Credit */}
                    <div
                      className={`text-sm font-bold tabular-nums mt-1 ${
                        isSelected ? 'text-[#FFFDF7]' : 'text-[#3B180A]'
                      }`}
                    >
                      = ₹{pkg.totalCredit.toLocaleString('en-IN')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Confirmation Banner When User Clicks Proceed to Recharge */}
          {gatewayConfirmed && selectedPackage && (
            <div
              role="status"
              className="rounded-xl border border-[#DFB658] bg-[#FFF6DF] px-4 py-3 text-xs text-[#6B2B12] flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold">Payment gateway integration will be available in the next phase.</p>
                <p className="text-[11px] text-[#523A2B] mt-0.5 tabular-nums">
                  Selected preview pack: ₹{selectedPackage.baseAmount.toLocaleString('en-IN')} + ₹
                  {selectedPackage.bonusAmount.toLocaleString('en-IN')} bonus = ₹
                  {selectedPackage.totalCredit.toLocaleString('en-IN')} total credit. No payment was charged and your wallet balance remains ₹
                  {eligibility.currentBalance.toLocaleString('en-IN')}.
                </p>
              </div>
            </div>
          )}

          {/* Footer Row Matching Reference */}
          <div className="pt-3 border-t border-[#EFE1C6] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <p className="text-xs text-[#6B4A35] flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#85420E] shrink-0" aria-hidden="true" />
              <span>Payment gateway integration will be available in the next phase.</span>
            </p>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] hover:bg-[#FFF6DF] text-[#6B2B12] text-xs font-semibold cursor-pointer transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!selectedPackage}
                onClick={handleProceedRecharge}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#54210D] disabled:opacity-60 text-[#FFFDF7] text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <span>Proceed to Recharge</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
