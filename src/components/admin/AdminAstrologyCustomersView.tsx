import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  CheckCircle2,
  Ban,
  Clock,
  UserPlus,
  ShieldCheck,
  Search,
  RefreshCw,
  Eye,
  X,
  Loader2,
  MapPin,
  Wallet,
  CalendarClock,
  Package,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ShoppingBag,
  Activity,
  FlaskConical,
} from 'lucide-react';
import {
  astrologyCustomerApi,
  type AdminAstrologyCustomerStatsResponse,
  type AdminAstrologyCustomerRow,
  type AdminAstrologyActivityItem,
  type AstrologyCustomerProfile,
  type AstrologySavedAddress,
  type AstrologyConsultationItem,
  type AstrologyStoreOrderItem,
  type AstrologyWalletSummary,
} from '../../services/astrologyCustomerApi';
import { AdminAstrologyOverviewTab } from './AdminAstrologyOverviewTab';
import { AdminAstrologyOrdersTab } from './AdminAstrologyOrdersTab';
import { AdminAstrologyWalletTab } from './AdminAstrologyWalletTab';
import { AdminAstrologyConsultationsTab } from './AdminAstrologyConsultationsTab';

type ManagementTab = 'overview' | 'customers' | 'orders' | 'wallet' | 'consultations';

interface CustomerDetailBundle {
  customer: AstrologyCustomerProfile;
  savedAddresses: AstrologySavedAddress[];
  consultations: AstrologyConsultationItem[];
  orders: AstrologyStoreOrderItem[];
  wallet: AstrologyWalletSummary;
  activities: AdminAstrologyActivityItem[];
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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

function formatCurrency(val: number): string {
  return `₹${Math.max(0, Number(val) || 0).toLocaleString('en-IN')}`;
}

function getInitials(name?: string): string {
  if (!name) return 'AC';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export const AdminAstrologyCustomersView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ManagementTab>('overview');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [stats, setStats] = useState<AdminAstrologyCustomerStatsResponse | null>(null);
  const [customers, setCustomers] = useState<AdminAstrologyCustomerRow[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [completionFilter, setCompletionFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Customer Detail Drawer / Modal
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<CustomerDetailBundle | null>(null);
  const [detailSection, setDetailSection] = useState<'profile' | 'activity' | 'wallet' | 'consultations' | 'orders'>('profile');

  // Activate / Suspend Confirmation Modal
  const [statusActionTarget, setStatusActionTarget] = useState<{
    customer: AstrologyCustomerProfile;
    nextStatus: 'active' | 'suspended';
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Optional 30s live polling
  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      setRefreshSignal((s) => s + 1);
    }, 30000);
    return () => window.clearInterval(id);
  }, [autoRefresh]);

  // Debounce search query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadStats = useCallback(async () => {
    try {
      const res = await astrologyCustomerApi.adminGetStats();
      setStats(res.stats);
    } catch {
      // Non-fatal; table error state will surface auth/network failures
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await astrologyCustomerApi.adminListCustomers({
        page,
        limit: 20,
        search: debouncedSearch,
        status: statusFilter,
        verification: verificationFilter,
        completion: completionFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setCustomers(res.customers);
      setPagination(res.pagination);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load Astrology Customers.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, verificationFilter, completionFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshSignal]);

  useEffect(() => {
    if (activeTab === 'customers') {
      loadCustomers();
    }
  }, [activeTab, loadCustomers, refreshSignal]);

  const handleManualRefresh = () => {
    setRefreshSignal((s) => s + 1);
  };

  const openCustomerDetail = async (customerId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    setSelectedDetail(null);
    setDetailSection('profile');
    try {
      const bundle = await astrologyCustomerApi.adminGetCustomerDetail(customerId);
      setSelectedDetail(bundle);
    } catch (err: unknown) {
      setDetailError(err instanceof Error ? err.message : 'Failed to load customer details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const confirmStatusUpdate = async () => {
    if (!statusActionTarget) return;
    setUpdatingStatus(true);
    setActionBanner(null);
    try {
      const res = await astrologyCustomerApi.adminUpdateCustomerStatus(
        statusActionTarget.customer.customer_id,
        statusActionTarget.nextStatus,
        statusReason.trim() || undefined
      );
      setActionBanner({ type: 'success', text: res.message });
      setStatusActionTarget(null);
      setStatusReason('');
      setRefreshSignal((s) => s + 1);
      if (selectedDetail && selectedDetail.customer.customer_id === res.customer.customer_id) {
        setSelectedDetail((prev) => (prev ? { ...prev, customer: res.customer } : null));
      }
    } catch (err: unknown) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update customer status.',
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" /> Active
          </span>
        );
      case 'suspended':
      case 'deactivated':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30">
            <Ban className="w-3 h-3" /> {status === 'deactivated' ? 'Deactivated' : 'Suspended'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <Clock className="w-3 h-3" /> Pending Verification
          </span>
        );
    }
  };

  const renderCompletionBadge = (status: string, percent: number) => {
    const cls =
      status === 'complete'
        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
        : status === 'partial'
          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          : 'bg-neutral-700/60 text-neutral-300 border-neutral-600';
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${cls}`}>
        {percent}% · {status === 'complete' ? 'Complete' : status === 'partial' ? 'Partial' : 'Incomplete'}
      </span>
    );
  };

  const tabs: Array<{ id: ManagementTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'customers', label: 'Astrology Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'orders', label: 'Product Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'wallet', label: 'Wallet Management', icon: <Wallet className="w-4 h-4" /> },
    { id: 'consultations', label: 'Consultations', icon: <CalendarClock className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Astrology Management</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Live MongoDB Atlas records strictly scoped to dedicated Astrology Customers (`astrology_customers`). Matrimonial users remain isolated.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-amber-500"
            />
            Auto-refresh (30s)
          </label>
          <button
            onClick={handleManualRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white rounded-lg text-xs font-medium transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Live Data
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-1.5 flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-amber-600 text-white shadow'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {actionBanner && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between gap-3 ${
            actionBanner.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
          }`}
        >
          <span>{actionBanner.text}</span>
          <button onClick={() => setActionBanner(null)} className="opacity-75 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <AdminAstrologyOverviewTab
          refreshSignal={refreshSignal}
          onNavigateTab={(t) => setActiveTab(t)}
        />
      )}

      {activeTab === 'orders' && (
        <AdminAstrologyOrdersTab
          refreshSignal={refreshSignal}
          onOpenCustomer={openCustomerDetail}
          onOrderUpdated={() => setRefreshSignal((s) => s + 1)}
        />
      )}

      {activeTab === 'wallet' && (
        <AdminAstrologyWalletTab
          refreshSignal={refreshSignal}
          onOpenCustomer={openCustomerDetail}
        />
      )}

      {activeTab === 'consultations' && (
        <AdminAstrologyConsultationsTab
          refreshSignal={refreshSignal}
          onOpenCustomer={openCustomerDetail}
        />
      )}

      {activeTab === 'customers' && (
        <div className="space-y-5">
          {/* Quick Customer KPI Summary Cards */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-neutral-400">Total Registered</span>
                  <Users className="w-4 h-4 text-sky-400" />
                </div>
                <div className="text-2xl font-bold text-white mt-2">{stats.totalCustomers}</div>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-neutral-400">Active / Verified</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-white mt-2">
                  {stats.activeCustomers}{' '}
                  <span className="text-xs font-normal text-neutral-400">/ {stats.verifiedCustomers}</span>
                </div>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-neutral-400">New (7d) / Today</span>
                  <UserPlus className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-bold text-white mt-2">
                  {stats.newRegistrations7d}{' '}
                  <span className="text-xs font-normal text-neutral-400">/ {stats.todayRegistrations}</span>
                </div>
              </div>
              <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-neutral-400">Suspended / Pending</span>
                  <Ban className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-2xl font-bold text-white mt-2">
                  {stats.suspendedCustomers}{' '}
                  <span className="text-xs font-normal text-neutral-400">/ {stats.pendingVerificationCustomers}</span>
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, mobile, customer ID..."
                className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="suspended">Suspended</option>
            </select>
            <select
              value={verificationFilter}
              onChange={(e) => {
                setVerificationFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
            >
              <option value="all">All Verification</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>
            <select
              value={completionFilter}
              onChange={(e) => {
                setCompletionFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
            >
              <option value="all">All Completion</option>
              <option value="complete">Complete</option>
              <option value="partial">Partial</option>
              <option value="incomplete">Incomplete</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Registered from"
              className="px-2.5 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Registered to"
              className="px-2.5 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          {error && (
            <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-4 flex items-start gap-3 text-rose-200 text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Unable to load Astrology Customers</div>
                <p className="text-xs text-rose-300 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* Customers Table */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-neutral-950 border-b border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-400">
                  <tr>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Status & Completion</th>
                    <th className="py-3 px-4 text-center">Consults</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4">Wallet (Bal / Rech / Spent)</th>
                    <th className="py-3 px-4">Last Activity</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-neutral-400">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-500" />
                        Loading Astrology Customers...
                      </td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-neutral-400">
                        No dedicated Astrology Customer accounts match the current filters.
                      </td>
                    </tr>
                  ) : (
                    customers.map((cust) => {
                      const agg = cust.aggregates || {
                        totalConsultations: 0,
                        totalOrders: 0,
                        totalWalletRecharge: 0,
                        totalWalletSpending: 0,
                        lastActivity: cust.last_login_at || cust.updated_at || cust.created_at,
                      };
                      return (
                        <tr key={cust.customer_id} className="hover:bg-neutral-800/40 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {cust.profile_photo_url ? (
                                <img
                                  src={cust.profile_photo_url}
                                  alt={cust.full_name}
                                  className="w-9 h-9 rounded-full object-cover border border-neutral-700 shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center shrink-0">
                                  {getInitials(cust.full_name)}
                                </div>
                              )}
                              <div>
                                <div className="font-semibold text-white">{cust.full_name}</div>
                                <div className="text-[11px] font-mono text-neutral-500">
                                  {cust.customer_id}
                                </div>
                                <div className="text-[10px] text-neutral-500">
                                  Joined {formatDate(cust.created_at)}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-xs text-neutral-200">{cust.mobile_number}</div>
                            <div className="text-[11px] text-neutral-400">{cust.email}</div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded ${
                                  cust.mobile_verified
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-neutral-800 text-neutral-500'
                                }`}
                              >
                                {cust.mobile_verified ? 'Mobile ✓' : 'Mobile —'}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded ${
                                  cust.email_verified
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-neutral-800 text-neutral-500'
                                }`}
                              >
                                {cust.email_verified ? 'Email ✓' : 'Email —'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 space-y-1.5">
                            <div>{renderStatusBadge(cust.account_status)}</div>
                            <div>
                              {renderCompletionBadge(
                                cust.profile_completion_status,
                                cust.profile_completion_percent
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center text-sm font-semibold text-white tabular-nums">
                            {agg.totalConsultations}
                          </td>
                          <td className="py-3 px-4 text-center text-sm font-semibold text-white tabular-nums">
                            {agg.totalOrders}
                          </td>
                          <td className="py-3 px-4 text-xs tabular-nums">
                            <div className="font-semibold text-amber-300">
                              {formatCurrency(cust.wallet_balance)}
                            </div>
                            <div className="text-emerald-400/90 text-[11px]">
                              +{formatCurrency(agg.totalWalletRecharge)}
                            </div>
                            <div className="text-rose-400/90 text-[11px]">
                              -{formatCurrency(agg.totalWalletSpending)}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[11px] text-neutral-400 whitespace-nowrap">
                            {formatDateTime(agg.lastActivity)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => openCustomerDetail(cust.customer_id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs border border-neutral-700 transition"
                              >
                                <Eye className="w-3.5 h-3.5" /> View
                              </button>
                              {cust.account_status === 'active' ? (
                                <button
                                  onClick={() => {
                                    setStatusReason('');
                                    setStatusActionTarget({ customer: cust, nextStatus: 'suspended' });
                                  }}
                                  className="px-2.5 py-1.5 bg-rose-950/70 hover:bg-rose-900 text-rose-200 rounded-lg text-xs border border-rose-500/30 transition"
                                >
                                  Suspend
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setStatusReason('');
                                    setStatusActionTarget({ customer: cust, nextStatus: 'active' });
                                  }}
                                  className="px-2.5 py-1.5 bg-emerald-950/70 hover:bg-emerald-900 text-emerald-200 rounded-lg text-xs border border-emerald-500/30 transition"
                                >
                                  Activate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between px-4 py-3 border-t border-neutral-800 bg-neutral-950/60 text-xs text-neutral-400">
              <span>
                Showing {customers.length} of {pagination.total} Astrology Customer(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded border border-neutral-700 hover:bg-neutral-800 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span>
                  Page {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className="p-1.5 rounded border border-neutral-700 hover:bg-neutral-800 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Detail Modal */}
      {(detailLoading || detailError || selectedDetail) && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            setSelectedDetail(null);
            setDetailError(null);
          }}
        >
          <div
            className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-950">
              <div className="flex items-center gap-3">
                {selectedDetail?.customer.profile_photo_url ? (
                  <img
                    src={selectedDetail.customer.profile_photo_url}
                    alt={selectedDetail.customer.full_name}
                    className="w-11 h-11 rounded-full object-cover border border-amber-500/40"
                  />
                ) : selectedDetail ? (
                  <div className="w-11 h-11 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-sm font-bold flex items-center justify-center">
                    {getInitials(selectedDetail.customer.full_name)}
                  </div>
                ) : null}
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {selectedDetail ? selectedDetail.customer.full_name : 'Astrology Customer Details'}
                  </h2>
                  {selectedDetail && (
                    <p className="text-xs font-mono text-neutral-400 mt-0.5">
                      {selectedDetail.customer.customer_id} · Registered{' '}
                      {formatDateTime(selectedDetail.customer.created_at)}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedDetail(null);
                  setDetailError(null);
                }}
                className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedDetail && (
              <div className="px-6 py-2.5 bg-neutral-950/70 border-b border-neutral-800 flex flex-wrap gap-1.5">
                {([
                  ['profile', 'A. Profile & Addresses', <Users className="w-3.5 h-3.5" key="p" />],
                  ['activity', `B. Activity Timeline (${selectedDetail.activities.length})`, <Activity className="w-3.5 h-3.5" key="a" />],
                  ['wallet', `Wallet Ledger (${selectedDetail.wallet.transactions.length})`, <Wallet className="w-3.5 h-3.5" key="w" />],
                  ['consultations', `Consultations (${selectedDetail.consultations.length})`, <CalendarClock className="w-3.5 h-3.5" key="c" />],
                  ['orders', `Product Orders (${selectedDetail.orders.length})`, <Package className="w-3.5 h-3.5" key="o" />],
                ] as Array<[typeof detailSection, string, React.ReactNode]>).map(([key, label, icon]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDetailSection(key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      detailSection === key
                        ? 'bg-amber-600 text-white'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                    }`}
                  >
                    {icon}
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="p-6 overflow-y-auto space-y-6 text-sm">
              {detailLoading ? (
                <div className="py-12 text-center text-neutral-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-500" />
                  Loading customer record...
                </div>
              ) : detailError ? (
                <div className="bg-rose-950/60 border border-rose-500/40 rounded-xl p-4 text-rose-200">
                  {detailError}
                </div>
              ) : selectedDetail ? (
                <>
                  {detailSection === 'profile' && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                            Personal Details
                          </h3>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <span className="text-neutral-500">Email</span>
                            <span className="text-neutral-200 break-all">{selectedDetail.customer.email}</span>
                            <span className="text-neutral-500">Mobile</span>
                            <span className="text-neutral-200">{selectedDetail.customer.mobile_number}</span>
                            <span className="text-neutral-500">Gender</span>
                            <span className="text-neutral-200">{selectedDetail.customer.gender || '—'}</span>
                            <span className="text-neutral-500">Date of Birth</span>
                            <span className="text-neutral-200">{selectedDetail.customer.date_of_birth || '—'}</span>
                            <span className="text-neutral-500">Marital Status</span>
                            <span className="text-neutral-200">{selectedDetail.customer.marital_status || '—'}</span>
                            <span className="text-neutral-500">Occupation</span>
                            <span className="text-neutral-200">{selectedDetail.customer.occupation || '—'}</span>
                            <span className="text-neutral-500">Account Status</span>
                            <span>{renderStatusBadge(selectedDetail.customer.account_status)}</span>
                            <span className="text-neutral-500">Profile Completion</span>
                            <span>
                              {renderCompletionBadge(
                                selectedDetail.customer.profile_completion_status,
                                selectedDetail.customer.profile_completion_percent
                              )}
                            </span>
                            <span className="text-neutral-500">Current Address</span>
                            <span className="text-neutral-200">
                              {[
                                selectedDetail.customer.complete_address,
                                selectedDetail.customer.city,
                                selectedDetail.customer.state,
                                selectedDetail.customer.postal_code,
                                selectedDetail.customer.country,
                              ]
                                .filter(Boolean)
                                .join(', ') || '—'}
                            </span>
                          </div>
                        </div>

                        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                            Birth & Kundli Details
                          </h3>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <span className="text-neutral-500">Birth Date</span>
                            <span className="text-neutral-200">{selectedDetail.customer.birth_date || '—'}</span>
                            <span className="text-neutral-500">Birth Time</span>
                            <span className="text-neutral-200">{selectedDetail.customer.birth_time || '—'}</span>
                            <span className="text-neutral-500">Birth Place</span>
                            <span className="text-neutral-200">{selectedDetail.customer.birth_place || '—'}</span>
                            <span className="text-neutral-500">Coordinates</span>
                            <span className="text-neutral-200">
                              {selectedDetail.customer.birth_latitude != null &&
                              selectedDetail.customer.birth_longitude != null
                                ? `${selectedDetail.customer.birth_latitude.toFixed(4)}, ${selectedDetail.customer.birth_longitude.toFixed(4)}`
                                : '—'}
                            </span>
                            <span className="text-neutral-500">Rashi</span>
                            <span className="text-amber-300">{selectedDetail.customer.moon_sign_rashi || '—'}</span>
                            <span className="text-neutral-500">Nakshatra</span>
                            <span className="text-amber-300">{selectedDetail.customer.nakshatra || '—'}</span>
                            <span className="text-neutral-500">Ascendant / Lagna</span>
                            <span className="text-amber-300">{selectedDetail.customer.ascendant_lagna || '—'}</span>
                            <span className="text-neutral-500">Wallet Balance</span>
                            <span className="text-emerald-300 font-semibold">
                              {formatCurrency(selectedDetail.wallet.availableBalance)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" /> Saved Addresses ({selectedDetail.savedAddresses.length})
                        </h3>
                        {selectedDetail.savedAddresses.length === 0 ? (
                          <p className="text-xs text-neutral-500">No saved delivery addresses yet.</p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {selectedDetail.savedAddresses.map((addr) => (
                              <div
                                key={addr.id}
                                className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-white">{addr.fullName}</span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300">
                                    {addr.addressType}
                                    {addr.isDefault ? ' · Default' : ''}
                                  </span>
                                </div>
                                <p className="text-neutral-400">
                                  {addr.houseFlatBuilding}, {addr.streetArea}
                                  {addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city}, {addr.state} -{' '}
                                  {addr.pinCode}, {addr.country}
                                </p>
                                <p className="text-neutral-500">{addr.mobile}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {detailSection === 'activity' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                          Chronological Customer Activity Timeline
                        </h3>
                        <span className="text-[11px] text-neutral-500">
                          Genuine persisted MongoDB events only
                        </span>
                      </div>
                      {selectedDetail.activities.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-8 text-center">
                          No recorded activities yet for this customer.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {selectedDetail.activities.map((ev) => (
                            <div
                              key={ev.id}
                              className="bg-neutral-950 border border-neutral-800 rounded-xl p-3.5 flex items-start justify-between gap-4"
                            >
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-semibold text-white">{ev.title}</span>
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-800 text-amber-300">
                                    {ev.eventType}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-neutral-400 capitalize">
                                    {ev.actorRole}
                                  </span>
                                </div>
                                {ev.description && (
                                  <p className="text-xs text-neutral-400">{ev.description}</p>
                                )}
                                {ev.referenceId && (
                                  <p className="text-[10px] font-mono text-neutral-500">
                                    Ref: {ev.referenceId}
                                  </p>
                                )}
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-[11px] text-neutral-400 whitespace-nowrap">
                                  {formatDateTime(ev.timestamp)}
                                </div>
                                <div className="text-[10px] text-neutral-600 mt-0.5">
                                  {ev.source === 'activity_log' ? 'Activity Log' : 'DB Record'}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {detailSection === 'wallet' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-3">
                          <div className="text-neutral-500">Available Balance</div>
                          <div className="text-lg font-bold text-amber-300 mt-1">
                            {formatCurrency(selectedDetail.wallet.availableBalance)}
                          </div>
                        </div>
                        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-3">
                          <div className="text-neutral-500">Total Added</div>
                          <div className="text-lg font-bold text-emerald-400 mt-1">
                            {formatCurrency(selectedDetail.wallet.totalAdded)}
                          </div>
                        </div>
                        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-3">
                          <div className="text-neutral-500">Total Spent</div>
                          <div className="text-lg font-bold text-rose-400 mt-1">
                            {formatCurrency(selectedDetail.wallet.totalUsed)}
                          </div>
                        </div>
                        <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-3">
                          <div className="text-neutral-500">Transactions</div>
                          <div className="text-lg font-bold text-white mt-1">
                            {selectedDetail.wallet.transactions.length}
                          </div>
                        </div>
                      </div>

                      {selectedDetail.wallet.transactions.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-6 text-center">
                          No wallet transactions recorded yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {selectedDetail.wallet.transactions.map((tx) => {
                            const isTest = tx.isTestMode === true || tx.paymentGateway === 'test_mode_gateway';
                            return (
                              <div
                                key={tx.id}
                                className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                              >
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-medium text-neutral-200">{tx.description}</span>
                                    {isTest && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                        <FlaskConical className="w-2.5 h-2.5" /> TEST MODE
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-mono text-neutral-500 mt-0.5">
                                    {tx.id} · {formatDateTime(tx.createdAt)} · {tx.referenceId || tx.orderId || '—'}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div
                                    className={`font-semibold ${
                                      tx.type === 'credit' ? 'text-emerald-400' : 'text-rose-400'
                                    }`}
                                  >
                                    {tx.type === 'credit'
                                      ? `+${formatCurrency(tx.totalCreditedAmount ?? tx.amount)}`
                                      : `-${formatCurrency(tx.amount)}`}
                                  </div>
                                  <div className="text-[11px] text-neutral-400 capitalize">{tx.status}</div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {detailSection === 'consultations' && (
                    <div className="space-y-2">
                      {selectedDetail.consultations.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-6 text-center">
                          No consultations booked yet.
                        </p>
                      ) : (
                        selectedDetail.consultations.map((c) => (
                          <div
                            key={c.id}
                            className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-semibold text-white">{c.astrologerName}</span>{' '}
                              <span className="text-neutral-400">({c.type.toUpperCase()})</span>
                              <div className="text-neutral-500 mt-0.5">
                                {c.scheduledDate} · {c.scheduledTimeSlot} · {c.durationMinutes} mins
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-neutral-200 font-medium">{formatCurrency(c.amount)}</div>
                              <div className="text-neutral-400 capitalize">{c.bookingStatus}</div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {detailSection === 'orders' && (
                    <div className="space-y-2">
                      {selectedDetail.orders.length === 0 ? (
                        <p className="text-xs text-neutral-500 py-6 text-center">
                          No Astrology Store orders yet.
                        </p>
                      ) : (
                        selectedDetail.orders.map((o) => (
                          <div
                            key={o.id}
                            className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-mono font-semibold text-white">{o.id}</span>
                              <div className="text-neutral-500 mt-0.5">
                                {formatDateTime(o.createdAt)} · Tracking: {o.trackingNumber}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-neutral-200 font-medium">{formatCurrency(o.totalAmount)}</div>
                              <div className="text-neutral-400">
                                {o.orderStatus} · {o.paymentStatus}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Activate / Suspend Confirmation Modal */}
      {statusActionTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !updatingStatus && setStatusActionTarget(null)}
        >
          <div
            className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-white">
              {statusActionTarget.nextStatus === 'suspended'
                ? 'Suspend Astrology Customer?'
                : 'Activate Astrology Customer?'}
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              {statusActionTarget.nextStatus === 'suspended'
                ? `Suspending ${statusActionTarget.customer.full_name} (${statusActionTarget.customer.customer_id}) will immediately revoke all active Astrology Customer sessions.`
                : `Re-activating ${statusActionTarget.customer.full_name} (${statusActionTarget.customer.customer_id}) will restore their ability to sign in to the Astrology Customer portal.`}
            </p>
            <div>
              <label className="block text-xs font-medium text-neutral-400 mb-1">
                Audit Reason (optional)
              </label>
              <textarea
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                rows={2}
                placeholder="Reason logged in Admin audit trail"
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                disabled={updatingStatus}
                onClick={() => setStatusActionTarget(null)}
                className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg text-xs font-medium"
              >
                Cancel
              </button>
              <button
                disabled={updatingStatus}
                onClick={confirmStatusUpdate}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white transition ${
                  statusActionTarget.nextStatus === 'suspended'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {updatingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {statusActionTarget.nextStatus === 'suspended'
                  ? 'Confirm Suspend'
                  : 'Confirm Activate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
