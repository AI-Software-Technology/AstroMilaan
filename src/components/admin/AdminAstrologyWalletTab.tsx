import React, { useCallback, useEffect, useState } from 'react';
import {
  Wallet,
  Search,
  Loader2,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
  FlaskConical,
  Gift,
  Coins,
} from 'lucide-react';
import {
  astrologyCustomerApi,
  type AdminAstrologyWalletLedgerRow,
  type AdminAstrologyWalletTotals,
} from '../../services/astrologyCustomerApi';

interface Props {
  refreshSignal: number;
  onOpenCustomer: (customerId: string) => void;
}

const formatInr = (value: number) =>
  `₹${(Number(value) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const AdminAstrologyWalletTab: React.FC<Props> = ({ refreshSignal, onOpenCustomer }) => {
  const [rows, setRows] = useState<AdminAstrologyWalletLedgerRow[]>([]);
  const [totals, setTotals] = useState<AdminAstrologyWalletTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedTx, setSelectedTx] = useState<AdminAstrologyWalletLedgerRow | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await astrologyCustomerApi.adminListWalletTransactions({
        page,
        limit: 20,
        search,
        type: typeFilter,
        status: statusFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setRows(res.transactions);
      setTotals(res.totals);
      setTotalPages(res.pagination.totalPages);
      setTotal(res.pagination.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load wallet ledger.');
    } finally {
      setLoading(false);
    }
  }, [page, search, typeFilter, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadLedger();
  }, [loadLedger, refreshSignal]);

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      failed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      cancelled: 'bg-neutral-700/60 text-neutral-300 border-neutral-600',
    };
    return (
      <span className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium border capitalize ${map[status] || map.cancelled}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Platform Wallet Aggregates */}
      {totals && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-emerald-500/20 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span>Total Recharged</span>
              <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white mt-2">{formatInr(totals.totalRecharged)}</div>
            <div className="text-[11px] text-neutral-500 mt-1">{totals.completedCount} completed txns</div>
          </div>
          <div className="bg-neutral-900 border border-rose-500/20 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span>Total Spent</span>
              <ArrowUpRight className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl font-bold text-white mt-2">{formatInr(totals.totalSpent)}</div>
            <div className="text-[11px] text-neutral-500 mt-1">Consultation / store debits</div>
          </div>
          <div className="bg-neutral-900 border border-amber-500/20 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span>Total Bonus Credited</span>
              <Gift className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white mt-2">{formatInr(totals.totalBonusCredited)}</div>
            <div className="text-[11px] text-neutral-500 mt-1">Promotional recharge bonus</div>
          </div>
          <div className="bg-neutral-900 border border-sky-500/20 rounded-xl p-4">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span>Current Available Balance</span>
              <Coins className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-2xl font-bold text-white mt-2">{formatInr(totals.totalWalletBalance)}</div>
            <div className="text-[11px] text-neutral-500 mt-1">
              {totals.pendingCount} pending · {totals.failedCount} failed · {totals.cancelledCount} cancelled
            </div>
          </div>
        </div>
      )}

      {/* Read-Only Safety Note */}
      <div className="bg-amber-950/25 border border-amber-500/25 rounded-xl px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
        <FlaskConical className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          Simulated gateway transactions are clearly tagged <strong>TEST MODE</strong>. Wallet balances are updated only through verified server-side atomic transactions (read-only audit view).
        </span>
      </div>

      {/* Filters */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search txn ID, customer, ref, order..."
            className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
        >
          <option value="all">All Types</option>
          <option value="credit">Recharge (Credit)</option>
          <option value="debit">Spending (Debit)</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label="From date"
          className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          aria-label="To date"
          className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
        />
      </div>

      {error && (
        <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-4 flex items-center gap-3 text-rose-200 text-sm">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-neutral-950 border-b border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-400">
              <tr>
                <th className="py-3 px-4">Transaction</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Recharge</th>
                <th className="py-3 px-4">Bonus</th>
                <th className="py-3 px-4">Credited / Debit</th>
                <th className="py-3 px-4">Provider & Ref</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Balance</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-neutral-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-500" />
                    Loading wallet transactions...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-neutral-400">
                    <Wallet className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                    No Astrology Customer wallet transactions found for the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map((tx) => (
                  <tr key={tx.id} className="hover:bg-neutral-800/40 transition">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-white">{tx.id}</div>
                      <div className="text-[11px] text-neutral-500">{formatDateTime(tx.createdAt)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenCustomer(tx.customerId)}
                        className="text-left hover:underline"
                      >
                        <div className="text-neutral-200 font-medium">{tx.customerName}</div>
                        <div className="text-[11px] font-mono text-neutral-500">{tx.customerId}</div>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-neutral-300 tabular-nums">
                      {tx.type === 'credit' ? formatInr(tx.rechargeAmount) : '—'}
                    </td>
                    <td className="py-3 px-4 text-amber-300 tabular-nums">
                      {tx.type === 'credit' && tx.bonusAmount > 0 ? `+${formatInr(tx.bonusAmount)}` : '—'}
                    </td>
                    <td className="py-3 px-4 font-semibold tabular-nums">
                      <span className={tx.type === 'credit' ? 'text-emerald-400' : 'text-rose-400'}>
                        {tx.type === 'credit'
                          ? `+${formatInr(tx.totalCreditedAmount)}`
                          : `-${formatInr(tx.amount)}`}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs text-neutral-300">{tx.paymentProvider || '—'}</span>
                        {tx.isTestMode && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            TEST MODE
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-neutral-500 truncate max-w-[160px]">
                        {tx.paymentReference || tx.orderId || tx.referenceId || '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4">{statusBadge(tx.status)}</td>
                    <td className="py-3 px-4 text-neutral-200 tabular-nums">
                      {formatInr(tx.currentWalletBalance)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded-lg text-xs text-white"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-neutral-800 bg-neutral-950/60 text-xs text-neutral-400">
          <span>
            Showing {rows.length} of {total} transaction(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded border border-neutral-700 hover:bg-neutral-800 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded border border-neutral-700 hover:bg-neutral-800 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-neutral-800 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-white">Wallet Transaction</h3>
                  {selectedTx.isTestMode && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      TEST MODE (SIMULATED)
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono text-neutral-400 mt-1">{selectedTx.id}</div>
              </div>
              <button onClick={() => setSelectedTx(null)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Customer</div>
                <div className="text-white font-medium mt-0.5">{selectedTx.customerName}</div>
                <div className="font-mono text-neutral-400 mt-0.5">{selectedTx.customerId}</div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Status / Type</div>
                <div className="mt-1 flex items-center gap-2">
                  {statusBadge(selectedTx.status)}
                  <span className="text-neutral-300 capitalize">{selectedTx.type}</span>
                </div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Recharge Amount</div>
                <div className="text-white font-semibold mt-0.5">
                  {selectedTx.type === 'credit' ? formatInr(selectedTx.rechargeAmount) : '—'}
                </div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Bonus / Total Credited</div>
                <div className="text-emerald-300 font-semibold mt-0.5">
                  {selectedTx.type === 'credit'
                    ? `${formatInr(selectedTx.bonusAmount)} / ${formatInr(selectedTx.totalCreditedAmount)}`
                    : `-${formatInr(selectedTx.amount)}`}
                </div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 col-span-2">
                <div className="text-neutral-500">Payment Provider / Reference / Order ID</div>
                <div className="text-neutral-200 mt-0.5 font-mono break-all">
                  {selectedTx.paymentProvider || '—'} · {selectedTx.paymentMethod || '—'} ·{' '}
                  {selectedTx.paymentReference || '—'} · {selectedTx.orderId || '—'}
                </div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Created At</div>
                <div className="text-neutral-200 mt-0.5">{formatDateTime(selectedTx.createdAt)}</div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Balance After / Current</div>
                <div className="text-neutral-200 mt-0.5">
                  {selectedTx.balanceAfter !== null ? formatInr(selectedTx.balanceAfter) : '—'} /{' '}
                  {formatInr(selectedTx.currentWalletBalance)}
                </div>
              </div>
              {selectedTx.failureReason && (
                <div className="bg-rose-950/40 border border-rose-500/30 rounded-lg p-3 col-span-2 text-rose-200">
                  <div className="text-rose-400 text-[11px] uppercase">Failure / Cancel Reason</div>
                  <div className="mt-0.5">{selectedTx.failureReason}</div>
                </div>
              )}
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 col-span-2">
                <div className="text-neutral-500">Description</div>
                <div className="text-neutral-200 mt-0.5">{selectedTx.description || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
