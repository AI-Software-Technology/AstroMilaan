import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  CheckCircle2,
  UserPlus,
  ShoppingBag,
  Clock,
  PackageCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Calendar,
  CalendarClock,
  BadgeCheck,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  astrologyCustomerApi,
  type AdminAstrologyOverviewResponse,
} from '../../services/astrologyCustomerApi';

interface Props {
  refreshSignal: number;
  onNavigateTab: (tab: 'customers' | 'orders' | 'wallet' | 'consultations') => void;
}

const formatInr = (value: number) =>
  `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

type RangePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

export const AdminAstrologyOverviewTab: React.FC<Props> = ({ refreshSignal, onNavigateTab }) => {
  const [range, setRange] = useState<RangePreset>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [overview, setOverview] = useState<AdminAstrologyOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await astrologyCustomerApi.adminGetOverview({
        range,
        dateFrom: range === 'custom' && dateFrom ? dateFrom : undefined,
        dateTo: range === 'custom' && dateTo ? dateTo : undefined,
      });
      setOverview(res.overview);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load overview metrics.');
    } finally {
      setLoading(false);
    }
  }, [range, dateFrom, dateTo]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, refreshSignal]);

  const unlinkedTotal = overview
    ? overview.ambiguousReferences.unlinkedOrdersCount +
      overview.ambiguousReferences.unlinkedConsultationsCount +
      overview.ambiguousReferences.unlinkedWalletTxCount
    : 0;

  const cards: Array<{
    label: string;
    value: string | number;
    hint: string;
    icon: React.ReactNode;
    accent: string;
    onClick?: () => void;
  }> = overview
    ? [
        {
          label: 'Total Registered Customers',
          value: overview.totalRegisteredCustomers,
          hint: 'All-time Astrology accounts',
          icon: <Users className="w-4 h-4 text-sky-400" />,
          accent: 'border-sky-500/20',
          onClick: () => onNavigateTab('customers'),
        },
        {
          label: 'Active Customers',
          value: overview.activeCustomers,
          hint: 'Accounts in active status',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
          accent: 'border-emerald-500/20',
          onClick: () => onNavigateTab('customers'),
        },
        {
          label: 'New Registrations',
          value: overview.newRegistrations,
          hint: range === 'all' ? 'All time' : `Selected range (${range})`,
          icon: <UserPlus className="w-4 h-4 text-amber-400" />,
          accent: 'border-amber-500/20',
          onClick: () => onNavigateTab('customers'),
        },
        {
          label: 'Total Product Orders',
          value: overview.totalProductOrders,
          hint: 'Astrology Store linked orders',
          icon: <ShoppingBag className="w-4 h-4 text-violet-400" />,
          accent: 'border-violet-500/20',
          onClick: () => onNavigateTab('orders'),
        },
        {
          label: 'Pending Orders',
          value: overview.pendingOrders,
          hint: 'Processing / Shipped / Active',
          icon: <Clock className="w-4 h-4 text-amber-400" />,
          accent: 'border-amber-500/20',
          onClick: () => onNavigateTab('orders'),
        },
        {
          label: 'Completed Orders',
          value: overview.completedOrders,
          hint: 'Delivered Astrology Store orders',
          icon: <PackageCheck className="w-4 h-4 text-emerald-400" />,
          accent: 'border-emerald-500/20',
          onClick: () => onNavigateTab('orders'),
        },
        {
          label: 'Total Wallet Recharge',
          value: formatInr(overview.totalWalletRecharge),
          hint: 'Completed credits (incl. bonus)',
          icon: <ArrowDownLeft className="w-4 h-4 text-emerald-400" />,
          accent: 'border-emerald-500/20',
          onClick: () => onNavigateTab('wallet'),
        },
        {
          label: 'Total Wallet Spending',
          value: formatInr(overview.totalWalletSpending),
          hint: 'Completed wallet debits',
          icon: <ArrowUpRight className="w-4 h-4 text-rose-400" />,
          accent: 'border-rose-500/20',
          onClick: () => onNavigateTab('wallet'),
        },
        {
          label: 'Total Wallet Balance',
          value: formatInr(overview.totalWalletBalance),
          hint: 'Current combined customer balance',
          icon: <Wallet className="w-4 h-4 text-amber-400" />,
          accent: 'border-amber-500/20',
          onClick: () => onNavigateTab('wallet'),
        },
        {
          label: 'Total Consultations',
          value: overview.totalConsultations,
          hint: 'Linked Astrology Customer bookings',
          icon: <Calendar className="w-4 h-4 text-indigo-400" />,
          accent: 'border-indigo-500/20',
          onClick: () => onNavigateTab('consultations'),
        },
        {
          label: 'Upcoming Consultations',
          value: overview.upcomingConsultations,
          hint: 'Requested or scheduled sessions',
          icon: <CalendarClock className="w-4 h-4 text-sky-400" />,
          accent: 'border-sky-500/20',
          onClick: () => onNavigateTab('consultations'),
        },
        {
          label: 'Completed Consultations',
          value: overview.completedConsultations,
          hint: 'Finished consultation sessions',
          icon: <BadgeCheck className="w-4 h-4 text-emerald-400" />,
          accent: 'border-emerald-500/20',
          onClick: () => onNavigateTab('consultations'),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {([
            ['all', 'All Time'],
            ['today', 'Today'],
            ['7d', 'Last 7 Days'],
            ['30d', 'Last 30 Days'],
            ['custom', 'Custom Range'],
          ] as Array<[RangePreset, string]>).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setRange(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                range === id
                  ? 'bg-amber-600 text-white border-amber-500'
                  : 'bg-neutral-950 text-neutral-300 border-neutral-700 hover:bg-neutral-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-neutral-200 focus:outline-none focus:border-amber-500"
            />
            <span className="text-neutral-500">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-neutral-200 focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={loadOverview}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded-lg text-neutral-200"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Apply
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-4 flex items-start gap-3 text-rose-200 text-sm">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {loading ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl py-16 flex flex-col items-center gap-3 text-neutral-400 text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          Loading live Astrology Management KPIs...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {cards.map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={card.onClick}
                className={`text-left bg-neutral-900 border ${card.accent} hover:border-amber-500/50 rounded-xl p-4 transition group`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-neutral-400 group-hover:text-neutral-300">
                    {card.label}
                  </span>
                  <div className="p-2 bg-neutral-950 border border-neutral-800 rounded-lg">
                    {card.icon}
                  </div>
                </div>
                <div className="text-2xl font-bold text-white mt-3 tabular-nums">
                  {card.value}
                </div>
                <div className="text-[11px] text-neutral-500 mt-1">{card.hint}</div>
              </button>
            ))}
          </div>

          {unlinkedTotal > 0 && (
            <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-4 text-xs text-amber-200 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold text-amber-300">
                  Legacy / Unlinked Records Excluded From Astrology Customer Totals
                </div>
                <p className="text-amber-200/80">
                  To preserve strict data accuracy, pre-existing records not linked to a dedicated{' '}
                  <code className="text-amber-100">astro_cust_</code> account are not arbitrarily assigned:{' '}
                  <strong>{overview?.ambiguousReferences.unlinkedOrdersCount}</strong> order(s),{' '}
                  <strong>{overview?.ambiguousReferences.unlinkedConsultationsCount}</strong> consultation(s),{' '}
                  <strong>{overview?.ambiguousReferences.unlinkedWalletTxCount}</strong> wallet transaction(s).
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
