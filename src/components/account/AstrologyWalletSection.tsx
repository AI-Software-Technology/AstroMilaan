import React, { useMemo, useRef, useState } from 'react';
import {
  Wallet,
  Plus,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Loader2,
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  X,
  FlaskConical,
  Info,
} from 'lucide-react';
import {
  astrologyCustomerApi,
  type AstrologyCustomerProfile,
  type AstrologyWalletSummary,
  type AstrologyWalletTransaction,
  type WalletRechargeOrder,
  type WalletRechargePreset,
} from '../../services/astrologyCustomerApi';

interface AstrologyWalletSectionProps {
  customer: AstrologyCustomerProfile;
  wallet: AstrologyWalletSummary | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onWalletUpdated: (nextWallet: AstrologyWalletSummary) => void;
  onCustomerUpdated: (nextCustomer: AstrologyCustomerProfile) => void;
}

const FALLBACK_PRESETS: readonly WalletRechargePreset[] = [
  { id: 'pack_50', amount: 50, bonusPercent: 100, bonusAmount: 50, totalCredit: 100, label: '100% Extra' },
  { id: 'pack_100', amount: 100, bonusPercent: 100, bonusAmount: 100, totalCredit: 200, label: '100% Extra' },
  { id: 'pack_200', amount: 200, bonusPercent: 100, bonusAmount: 200, totalCredit: 400, label: '100% Extra' },
  { id: 'pack_500', amount: 500, bonusPercent: 100, bonusAmount: 500, totalCredit: 1000, label: '100% Extra', isPopular: true },
  { id: 'pack_1000', amount: 1000, bonusPercent: 10, bonusAmount: 100, totalCredit: 1100, label: '10% Extra' },
  { id: 'pack_2000', amount: 2000, bonusPercent: 10, bonusAmount: 200, totalCredit: 2200, label: '10% Extra' },
  { id: 'pack_3000', amount: 3000, bonusPercent: 10, bonusAmount: 300, totalCredit: 3300, label: '10% Extra' },
  { id: 'pack_4000', amount: 4000, bonusPercent: 12, bonusAmount: 480, totalCredit: 4480, label: '12% Extra', isPopular: true },
  { id: 'pack_8000', amount: 8000, bonusPercent: 12, bonusAmount: 960, totalCredit: 8960, label: '12% Extra' },
  { id: 'pack_15000', amount: 15000, bonusPercent: 15, bonusAmount: 2250, totalCredit: 17250, label: '15% Extra' },
  { id: 'pack_20000', amount: 20000, bonusPercent: 15, bonusAmount: 3000, totalCredit: 23000, label: '15% Extra' },
  { id: 'pack_50000', amount: 50000, bonusPercent: 20, bonusAmount: 10000, totalCredit: 60000, label: '20% Extra' },
  { id: 'pack_100000', amount: 100000, bonusPercent: 20, bonusAmount: 20000, totalCredit: 120000, label: '20% Extra' },
];

function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—';
  return `₹${Math.max(0, Number(amount)).toLocaleString('en-IN')}`;
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusBadgeClass(status: AstrologyWalletTransaction['statusLabel']): string {
  if (status === 'SUCCESS') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (status === 'PENDING') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (status === 'FAILED') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (status === 'CANCELLED') return 'bg-neutral-100 text-neutral-700 border-neutral-300';
  return 'bg-purple-50 text-purple-800 border-purple-200';
}

export const AstrologyWalletSection: React.FC<AstrologyWalletSectionProps> = ({
  customer,
  wallet,
  loading,
  error,
  onRefresh,
  onWalletUpdated,
  onCustomerUpdated,
}) => {
  const presets = wallet?.presets?.length ? wallet.presets : FALLBACK_PRESETS;
  const minAmount = wallet?.minRechargeAmount ?? 50;
  const maxAmount = wallet?.maxRechargeAmount ?? 100000;
  const gatewayEnabled = Boolean(wallet?.paymentGatewayEnabled);

  const [amountInput, setAmountInput] = useState<string>('500');
  const [initiating, setInitiating] = useState(false);
  const [rechargeNotice, setRechargeNotice] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);

  const [activeOrder, setActiveOrder] = useState<WalletRechargeOrder | null>(null);
  const [finalizingOutcome, setFinalizingOutcome] = useState<'success' | 'failed' | 'cancelled' | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const finalizeLockRef = useRef(false);

  // Local display preview ONLY — server always recalculates & enforces bonus before creating any pending order
  const parsedAmountPreview = useMemo(() => {
    const trimmed = amountInput.trim();
    if (!trimmed) {
      return { valid: false, error: 'Enter or select an amount to recharge.', amount: 0, matchedPreset: null as WalletRechargePreset | null };
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || Number.isNaN(num)) {
      return { valid: false, error: 'Enter a valid numeric amount.', amount: 0, matchedPreset: null as WalletRechargePreset | null };
    }
    if (!Number.isInteger(num)) {
      return { valid: false, error: 'Amount must be a whole rupee value (no decimals).', amount: 0, matchedPreset: null as WalletRechargePreset | null };
    }
    if (num < minAmount) {
      return { valid: false, error: `Minimum recharge amount is ₹${minAmount.toLocaleString('en-IN')}.`, amount: num, matchedPreset: null as WalletRechargePreset | null };
    }
    if (num > maxAmount) {
      return { valid: false, error: `Maximum single recharge amount is ₹${maxAmount.toLocaleString('en-IN')}.`, amount: num, matchedPreset: null as WalletRechargePreset | null };
    }
    const matchedPreset = presets.find((p) => p.amount === num) || null;
    return { valid: true, error: null, amount: num, matchedPreset };
  }, [amountInput, minAmount, maxAmount, presets]);

  const previewBonusPercent = parsedAmountPreview.matchedPreset?.bonusPercent ?? 0;
  const previewBonusAmount = parsedAmountPreview.matchedPreset?.bonusAmount ?? 0;
  const previewTotalCredit = parsedAmountPreview.valid
    ? parsedAmountPreview.amount + previewBonusAmount
    : 0;

  const handleSelectPreset = (preset: WalletRechargePreset) => {
    setAmountInput(String(preset.amount));
    setRechargeNotice(null);
  };

  const handleProceedToAddMoney = async () => {
    if (initiating || !gatewayEnabled) return;
    setRechargeNotice(null);
    setModalError(null);

    if (!parsedAmountPreview.valid) {
      setRechargeNotice({
        type: 'error',
        text: parsedAmountPreview.error || 'Please enter a valid recharge amount.',
      });
      return;
    }

    setInitiating(true);
    try {
      const idempotencyKey = `web_${customer.customer_id}_${parsedAmountPreview.amount}_${Date.now()}`;
      const res = await astrologyCustomerApi.initiateWalletRecharge({
        amount: parsedAmountPreview.amount,
        idempotencyKey,
      });
      setActiveOrder(res.order);
      // Refresh wallet ledger so the PENDING order is immediately visible
      onRefresh();
    } catch (err: unknown) {
      setRechargeNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to initiate wallet recharge.',
      });
    } finally {
      setInitiating(false);
    }
  };

  const handleCompleteTestPayment = async (outcome: 'success' | 'failed' | 'cancelled') => {
    if (!activeOrder || finalizeLockRef.current || finalizingOutcome) return;
    finalizeLockRef.current = true;
    setFinalizingOutcome(outcome);
    setModalError(null);

    try {
      const res = await astrologyCustomerApi.completeWalletRecharge(activeOrder.transactionId, {
        outcome,
        failureReason:
          outcome === 'failed'
            ? 'Simulated payment decline in TEST MODE gateway.'
            : outcome === 'cancelled'
              ? 'Customer cancelled during TEST MODE checkout.'
              : undefined,
      });

      onWalletUpdated(res.wallet);
      onCustomerUpdated(res.customer);
      setActiveOrder(null);

      if (outcome === 'success') {
        setRechargeNotice({
          type: 'success',
          text: res.message,
        });
      } else if (outcome === 'cancelled') {
        setRechargeNotice({
          type: 'warning',
          text: res.message,
        });
      } else {
        setRechargeNotice({
          type: 'error',
          text: res.message,
        });
      }
    } catch (err: unknown) {
      setModalError(
        err instanceof Error ? err.message : 'Unable to finalize TEST MODE payment.'
      );
    } finally {
      finalizeLockRef.current = false;
      setFinalizingOutcome(null);
    }
  };

  return (
    <section className="space-y-6" data-testid="astrology-my-wallet-section">
      {/* Top Wallet Card + Summary */}
      <div className="bg-white rounded-2xl border border-[#ECE1CE] overflow-hidden">
        <div className="p-5 border-b border-[#F2E9D9] bg-[#FFFDF9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-[#85420E]" />
            <div>
              <h2 className="font-serif text-lg font-bold text-[#3B180A]">My Wallet</h2>
              <p className="text-xs text-[#7A5B47]">
                Authoritative MongoDB wallet balance, recharge bonus packs, and transaction ledger
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh wallet"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#ECE1CE] text-xs font-semibold text-[#6B2B12] hover:bg-[#FFF8E6] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="p-5 space-y-6">
          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {rechargeNotice && (
            <div
              role={rechargeNotice.type === 'error' ? 'alert' : 'status'}
              data-testid="wallet-recharge-notice"
              className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
                rechargeNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : rechargeNotice.type === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {rechargeNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
              ) : rechargeNotice.type === 'warning' ? (
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{rechargeNotice.text}</span>
            </div>
          )}

          {loading && !wallet ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-neutral-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#85420E]" />
              Loading wallet summary...
            </div>
          ) : (
            <>
              {/* Balance Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-[#6B2B12] text-white">
                  <span className="text-[11px] uppercase tracking-wider text-[#FCDFA0] block">
                    Current Available Balance
                  </span>
                  <span
                    className="text-2xl font-bold tabular-nums mt-1 block"
                    data-testid="wallet-available-balance"
                  >
                    {formatCurrency(wallet?.availableBalance ?? customer.wallet_balance)}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#ECE1CE]">
                  <span className="text-[11px] uppercase tracking-wider text-[#7A5B47] block">
                    Total Added
                  </span>
                  <span className="text-xl font-bold text-[#3B180A] tabular-nums mt-1 block">
                    {formatCurrency(wallet?.totalAdded ?? 0)}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#ECE1CE]">
                  <span className="text-[11px] uppercase tracking-wider text-[#7A5B47] block">
                    Bonus Earned
                  </span>
                  <span className="text-xl font-bold text-emerald-700 tabular-nums mt-1 block">
                    {formatCurrency(wallet?.totalBonusEarned ?? 0)}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#ECE1CE]">
                  <span className="text-[11px] uppercase tracking-wider text-[#7A5B47] block">
                    Total Used
                  </span>
                  <span className="text-xl font-bold text-[#3B180A] tabular-nums mt-1 block">
                    {formatCurrency(wallet?.totalUsed ?? 0)}
                  </span>
                </div>
              </div>

              {/* ADD MONEY PANEL */}
              <div
                className="rounded-2xl border border-[#E6D3B1] bg-[#FFFDF8] overflow-hidden"
                data-testid="wallet-add-money-panel"
              >
                <div className="px-5 py-4 border-b border-[#EFE1C6] bg-[#FFF6DF] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base font-bold text-[#6B2B12] flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      Add Money to Wallet
                    </h3>
                    <p className="text-xs text-[#6B4A35]">
                      Select a bonus pack or enter a custom whole-rupee amount (₹{minAmount.toLocaleString('en-IN')} – ₹{maxAmount.toLocaleString('en-IN')})
                    </p>
                  </div>
                  {gatewayEnabled && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-[11px] font-bold text-amber-900">
                      <FlaskConical className="w-3.5 h-3.5" />
                      TEST MODE
                    </span>
                  )}
                </div>

                <div className="p-5 space-y-5">
                  {!gatewayEnabled && (
                    <div className="p-4 rounded-xl bg-[#FFF9EB] border border-[#EEDBB8] flex items-start gap-3 text-xs text-[#6B4A35]">
                      <Info className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[#3B180A]">Online Wallet Recharge Unavailable</p>
                        <p className="mt-0.5">{wallet?.rechargeNotice || 'Payment gateway is disabled in this environment.'}</p>
                      </div>
                    </div>
                  )}

                  {/* Custom Amount Input */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="wallet-custom-amount"
                      className="text-xs font-bold text-[#3B180A] block"
                    >
                      Enter Recharge Amount (INR)
                    </label>
                    <div className="relative max-w-xs">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-[#6B2B12] text-sm">
                        ₹
                      </span>
                      <input
                        id="wallet-custom-amount"
                        data-testid="wallet-custom-amount-input"
                        type="number"
                        inputMode="numeric"
                        min={minAmount}
                        max={maxAmount}
                        step={1}
                        value={amountInput}
                        onChange={(e) => {
                          setAmountInput(e.target.value);
                          setRechargeNotice(null);
                        }}
                        placeholder="e.g. 500"
                        className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-[#DFC9A1] bg-white text-sm font-bold text-[#3B180A] tabular-nums focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                      />
                    </div>
                    {amountInput.trim() && !parsedAmountPreview.valid && (
                      <p className="text-[11px] font-medium text-rose-700" role="alert">
                        {parsedAmountPreview.error}
                      </p>
                    )}
                    {parsedAmountPreview.valid && !parsedAmountPreview.matchedPreset && (
                      <p className="text-[11px] text-[#7A5B47]">
                        Custom amounts receive 0% bonus. Pick any preset pack below to unlock 10%–100% extra bonus credit.
                      </p>
                    )}
                  </div>

                  {/* Exact 13 Preset Recharge Cards */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-[#6B2B12]">Choose a Recharge Pack</p>
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                      data-testid="wallet-preset-grid"
                    >
                      {presets.map((preset) => {
                        const isSelected =
                          parsedAmountPreview.valid && parsedAmountPreview.amount === preset.amount;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`wallet-preset-${preset.amount}`}
                            onClick={() => handleSelectPreset(preset)}
                            className={`relative p-3 rounded-xl border text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                              isSelected
                                ? 'border-[#6B2B12] bg-[#FFF6DF] ring-2 ring-[#FFC43D]/70 shadow-sm'
                                : 'border-[#E6D3B1] bg-white hover:border-[#C9A66B] hover:bg-[#FFFDF5]'
                            }`}
                          >
                            {preset.isPopular && (
                              <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#6B2B12] text-[#FFC43D] text-[10px] font-bold tracking-wide whitespace-nowrap">
                                Popular
                              </span>
                            )}
                            <span className="block text-base font-bold text-[#3B180A] tabular-nums mt-0.5">
                              ₹{preset.amount.toLocaleString('en-IN')}
                            </span>
                            <span className="inline-flex items-center gap-0.5 mt-1 text-[11px] font-bold text-emerald-700">
                              <Gift className="w-3 h-3" />
                              {preset.bonusPercent}% Extra
                            </span>
                            <span className="block text-[10px] text-[#7A5B47] tabular-nums mt-0.5">
                              Get ₹{preset.totalCredit.toLocaleString('en-IN')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recharge Summary + Proceed CTA */}
                  <div className="rounded-xl border border-[#E6D3B1] bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="grid grid-cols-3 gap-4 sm:gap-8 text-xs flex-1">
                      <div>
                        <span className="text-[#7A5B47] block">Recharge Amount</span>
                        <span
                          className="text-base font-bold text-[#3B180A] tabular-nums"
                          data-testid="wallet-summary-amount"
                        >
                          {parsedAmountPreview.valid ? formatCurrency(parsedAmountPreview.amount) : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#7A5B47] block">
                          Bonus {previewBonusPercent > 0 ? `(${previewBonusPercent}%)` : ''}
                        </span>
                        <span
                          className={`text-base font-bold tabular-nums ${
                            previewBonusAmount > 0 ? 'text-emerald-700' : 'text-[#6B4A35]'
                          }`}
                          data-testid="wallet-summary-bonus"
                        >
                          {parsedAmountPreview.valid ? `+ ${formatCurrency(previewBonusAmount)}` : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#7A5B47] block">Total Credit</span>
                        <span
                          className="text-base font-bold text-[#6B2B12] tabular-nums"
                          data-testid="wallet-summary-total"
                        >
                          {parsedAmountPreview.valid ? formatCurrency(previewTotalCredit) : '—'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!gatewayEnabled || !parsedAmountPreview.valid || initiating}
                      onClick={handleProceedToAddMoney}
                      data-testid="wallet-proceed-btn"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                    >
                      {initiating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4 text-[#FFC43D]" />
                      )}
                      {initiating ? 'Preparing Checkout...' : 'Proceed to Add Money'}
                    </button>
                  </div>

                  {/* Secure Payment Notice */}
                  <div className="flex items-start gap-2 text-[11px] text-[#6B4A35]">
                    <ShieldCheck className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" />
                    <p>
                      <strong className="text-[#3B180A]">Secure Payment Verification:</strong> Wallet credits and bonus amounts are calculated and validated exclusively by the server. No credit is added until payment confirmation succeeds.{' '}
                      {gatewayEnabled && (
                        <span>
                          Currently running in <strong>TEST MODE</strong> (no real card, UPI PIN, or bank transfer is requested or charged).
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* TRANSACTION HISTORY */}
              <div className="space-y-3">
                <h3 className="font-serif text-base font-bold text-[#3B180A]">
                  Wallet Transaction History
                </h3>
                {!wallet || wallet.transactions.length === 0 ? (
                  <div className="py-10 px-4 text-center border border-dashed border-[#E5D5B5] rounded-xl bg-[#FFFDF9]">
                    <p className="text-sm font-semibold text-[#3B180A]">No wallet transactions yet</p>
                    <p className="text-xs text-[#7A5B47] mt-1">
                      Recharges, bonuses, and consultation debits will appear here once recorded in MongoDB.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-[#ECE1CE] rounded-xl">
                    <table className="w-full text-left text-xs" data-testid="wallet-transactions-table">
                      <thead className="bg-[#FFFDF9] border-b border-[#ECE1CE] text-[#6B4A35]">
                        <tr>
                          <th className="py-3 px-3 font-semibold whitespace-nowrap">Transaction ID</th>
                          <th className="py-3 px-3 font-semibold whitespace-nowrap">Date</th>
                          <th className="py-3 px-3 font-semibold whitespace-nowrap">Type</th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Recharge</th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Bonus</th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Total Credited</th>
                          <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Debit</th>
                          <th className="py-3 px-3 font-semibold whitespace-nowrap">Payment Method</th>
                          <th className="py-3 px-3 font-semibold whitespace-nowrap">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F2E9D9]">
                        {wallet.transactions.map((tx) => {
                          const isCredit = tx.type === 'credit';
                          const isSuccess = tx.status === 'completed';
                          return (
                            <tr key={tx.id} className="hover:bg-[#FFFDF9]">
                              <td className="py-3 px-3 font-mono text-[11px] text-[#3B180A] whitespace-nowrap">
                                <div className="font-semibold">{tx.id}</div>
                                {tx.failureReason && (
                                  <div className="text-[10px] text-rose-700 font-sans max-w-[200px] truncate" title={tx.failureReason}>
                                    {tx.failureReason}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 text-[#6B4A35] whitespace-nowrap">
                                {formatDateTime(tx.createdAt)}
                              </td>
                              <td className="py-3 px-3 capitalize whitespace-nowrap">
                                <span className="inline-flex items-center gap-1 font-semibold">
                                  {isCredit ? (
                                    <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-700" />
                                  ) : (
                                    <ArrowUpRight className="w-3.5 h-3.5 text-rose-700" />
                                  )}
                                  {tx.type}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap text-[#3B180A]">
                                {isCredit ? formatCurrency(tx.rechargeAmount) : '—'}
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap text-emerald-700 font-medium">
                                {isCredit && tx.bonusAmount > 0
                                  ? `+${formatCurrency(tx.bonusAmount)}`
                                  : isCredit
                                    ? '₹0'
                                    : '—'}
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap font-bold text-emerald-700">
                                {isCredit
                                  ? isSuccess
                                    ? `+${formatCurrency(tx.totalCreditedAmount ?? tx.amount)}`
                                    : '₹0'
                                  : '—'}
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap font-bold text-[#3B180A]">
                                {!isCredit ? `-${formatCurrency(tx.debitAmount ?? tx.amount)}` : '—'}
                              </td>
                              <td className="py-3 px-3 text-[#6B4A35] whitespace-nowrap">
                                <span>{tx.paymentMethod}</span>
                                {tx.isTestMode && (
                                  <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                    TEST MODE
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${getStatusBadgeClass(
                                    tx.statusLabel
                                  )}`}
                                >
                                  {tx.statusLabel}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* TEST MODE CHECKOUT MODAL (No real card/UPI/bank details collected) */}
      {activeOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#2A1409]/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-payment-modal-title"
          data-testid="wallet-test-checkout-modal"
          onClick={() => !finalizingOutcome && void handleCompleteTestPayment('cancelled')}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full border border-[#E6D3B1] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <FlaskConical className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                <div>
                  <h3 id="test-payment-modal-title" className="font-serif text-base font-bold text-[#3B180A]">
                    Simulated Payment Checkout
                  </h3>
                  <p className="text-[11px] font-semibold text-amber-900">
                    TEST MODE ONLY — No real money is charged
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={Boolean(finalizingOutcome)}
                onClick={() => void handleCompleteTestPayment('cancelled')}
                aria-label="Cancel test payment"
                className="p-1 text-neutral-500 hover:text-neutral-800 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="rounded-xl border border-[#ECE1CE] bg-[#FFFDF8] p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#7A5B47]">Order ID</span>
                  <span className="font-mono font-semibold text-[#3B180A]">{activeOrder.orderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A5B47]">Transaction ID</span>
                  <span className="font-mono font-semibold text-[#3B180A]">{activeOrder.transactionId}</span>
                </div>
                <div className="pt-2 border-t border-[#EFE1C6] flex justify-between">
                  <span className="text-[#7A5B47]">Recharge Amount</span>
                  <span className="font-bold text-[#3B180A] tabular-nums">
                    {formatCurrency(activeOrder.rechargeAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A5B47]">
                    Bonus {activeOrder.bonusPercent > 0 ? `(${activeOrder.bonusPercent}%)` : ''}
                  </span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    + {formatCurrency(activeOrder.bonusAmount)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#EFE1C6] flex justify-between text-sm">
                  <span className="font-bold text-[#3B180A]">Total Wallet Credit</span>
                  <span className="font-bold text-[#6B2B12] tabular-nums">
                    {formatCurrency(activeOrder.totalCredit)}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#FAF6EE] border border-[#E6D3B1] text-[11px] text-[#6B4A35]">
                This dummy gateway never asks for real card numbers, CVV, UPI PIN, passwords, or bank details. Choose a simulated payment result below:
              </div>

              {modalError && (
                <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {modalError}
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={Boolean(finalizingOutcome)}
                  onClick={() => void handleCompleteTestPayment('success')}
                  data-testid="simulate-payment-success-btn"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {finalizingOutcome === 'success' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Simulate Successful Payment
                </button>
                <button
                  type="button"
                  disabled={Boolean(finalizingOutcome)}
                  onClick={() => void handleCompleteTestPayment('failed')}
                  data-testid="simulate-payment-fail-btn"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {finalizingOutcome === 'failed' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  Simulate Failed Payment
                </button>
                <button
                  type="button"
                  disabled={Boolean(finalizingOutcome)}
                  onClick={() => void handleCompleteTestPayment('cancelled')}
                  data-testid="simulate-payment-cancel-btn"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {finalizingOutcome === 'cancelled' && <Loader2 className="w-4 h-4 animate-spin" />}
                  Cancel Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
