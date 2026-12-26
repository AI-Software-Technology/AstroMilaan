import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Search,
  RefreshCw,
  Eye,
  UserCheck,
  UserX,
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Users,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  ClipboardCheck,
  ClipboardList,
} from 'lucide-react';
import {
  apiService,
  type AdminCustomerStats,
  type SafeCustomerProfile,
} from '../../services/apiService';

const POLL_INTERVAL_MS = 10_000;

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const AdminCustomersView: React.FC = () => {
  const [customers, setCustomers] = useState<SafeCustomerProfile[]>([]);
  const [stats, setStats] = useState<AdminCustomerStats>({
    totalCustomers: 0,
    todayRegistrations: 0,
    profileCompleted: 0,
    profileIncomplete: 0,
    mobileVerified: 0,
    mobileUnverified: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ACTIVE' | 'INACTIVE'>('all');
  const [registrationDate, setRegistrationDate] = useState('');
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dataSource, setDataSource] = useState<string | undefined>(undefined);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Customer Details modal state
  const [selectedCustomer, setSelectedCustomer] = useState<SafeCustomerProfile | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [mutatingCustomerId, setMutatingCustomerId] = useState<string | null>(null);

  const isFetchingRef = useRef(false);

  const fetchAll = useCallback(
    async (silent = false) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      if (!silent) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setErrorMsg(null);

      try {
        const [statsRes, listRes] = await Promise.all([
          apiService.adminGetCustomerStats(),
          apiService.adminGetCustomers({
            page,
            limit: pagination.limit,
            search: appliedSearch || undefined,
            status: statusFilter,
            registrationDate: registrationDate || undefined,
          }),
        ]);

        setStats(statsRes.stats);
        setCustomers(listRes.customers);
        setPagination(listRes.pagination);
        setDataSource(listRes.dataSource || statsRes.dataSource);
        setLastSyncedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to load customer management records.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        isFetchingRef.current = false;
      }
    },
    [appliedSearch, page, pagination.limit, registrationDate, statusFilter]
  );

  // Initial & filter-driven load
  useEffect(() => {
    void fetchAll(false);
  }, [fetchAll]);

  // Live updates via clean polling every 10 seconds (pauses when tab is hidden)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchAll(true);
      }
    }, POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchAll(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchAll]);

  // Close details modal on Escape
  useEffect(() => {
    if (!selectedCustomer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCustomer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedCustomer]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('all');
    setRegistrationDate('');
    setPage(1);
  };

  // Live-debounced search so typing immediately updates filtered results
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === appliedSearch) return;
    const timer = window.setTimeout(() => {
      setPage(1);
      setAppliedSearch(trimmed);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, appliedSearch]);

  const handleViewCustomer = async (customerId: string) => {
    setIsLoadingDetails(true);
    setErrorMsg(null);
    try {
      const res = await apiService.adminGetCustomerById(customerId);
      setSelectedCustomer(res.customer);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load customer details.');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleToggleStatus = async (customer: SafeCustomerProfile) => {
    const nextStatus: 'ACTIVE' | 'INACTIVE' = customer.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setMutatingCustomerId(customer.id);
    setErrorMsg(null);
    try {
      const res = await apiService.adminUpdateCustomerAccountStatus(customer.id, nextStatus);
      setFeedbackMsg(
        `${customer.fullName} is now ${res.customer.accountStatus === 'ACTIVE' ? 'Active' : 'Inactive'}.`
      );
      window.setTimeout(() => setFeedbackMsg(null), 4000);
      if (selectedCustomer?.id === customer.id) {
        setSelectedCustomer(res.customer);
      }
      await fetchAll(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update customer status.');
    } finally {
      setMutatingCustomerId(null);
    }
  };

  const statCards = [
    {
      label: 'Total Customers',
      value: stats.totalCustomers,
      icon: Users,
      accent: 'text-amber-300',
    },
    {
      label: "Today's Registrations",
      value: stats.todayRegistrations,
      icon: UserPlus,
      accent: 'text-emerald-400',
    },
    {
      label: 'Profile Completed',
      value: stats.profileCompleted,
      icon: ClipboardCheck,
      accent: 'text-emerald-300',
    },
    {
      label: 'Profile Incomplete',
      value: stats.profileIncomplete,
      icon: ClipboardList,
      accent: 'text-amber-400',
    },
    {
      label: 'Mobile Verified',
      value: stats.mobileVerified,
      icon: ShieldCheck,
      accent: 'text-sky-400',
    },
    {
      label: 'Mobile Unverified',
      value: stats.mobileUnverified,
      icon: ShieldAlert,
      accent: 'text-rose-400',
    },
  ];

  const hasActiveFilters = Boolean(appliedSearch || statusFilter !== 'all' || registrationDate);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Customer Management
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Live registry of ASTRO MILAAN customers, mobile verification state, profile completion, and account access.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {lastSyncedAt && (
            <span className="text-[11px] text-neutral-400 tabular-nums whitespace-nowrap">
              Updated {lastSyncedAt}
            </span>
          )}
          <button
            type="button"
            onClick={() => void fetchAll(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 border border-neutral-700 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Dev Sandbox Transparency Banner (shown ONLY when local preview falls back due to Atlas IP block) */}
      {dataSource === 'dev-demo-sandbox' && (
        <div className="px-4 py-3 rounded-xl bg-amber-950/50 border border-amber-800/70 text-amber-200 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Local Development Preview Sandbox active because MongoDB Atlas IP allowlisting is currently pending. New local registrations sync live here; production endpoints remain bound exclusively to MongoDB Atlas.
          </span>
        </div>
      )}

      {feedbackMsg && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 6 Real-Time Statistics Cards */}
      <section aria-label="Customer Registration Statistics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl bg-neutral-950 border border-neutral-800 p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-neutral-400 leading-tight">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${card.accent}`} aria-hidden="true" />
              </div>
              <div className="text-2xl font-bold text-white tabular-nums">
                {card.value.toLocaleString('en-IN')}
              </div>
            </div>
          );
        })}
      </section>

      {/* Search & Filters Bar */}
      <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" aria-hidden="true" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by full name, mobile number, email, or customer ID..."
              aria-label="Search customers"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by account status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'ACTIVE' | 'INACTIVE');
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <div className="relative flex items-center">
            <Calendar className="w-3.5 h-3.5 text-neutral-500 absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="date"
              aria-label="Filter by registration date"
              value={registrationDate}
              onChange={(e) => {
                setRegistrationDate(e.target.value);
                setPage(1);
              }}
              className="pl-8 pr-3 py-2 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3 py-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 border border-neutral-700 cursor-pointer whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Customer Table */}
      <div className="rounded-xl bg-neutral-950 border border-neutral-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead>
              <tr className="border-b border-neutral-800 bg-neutral-900/70 text-[11px] font-semibold text-neutral-400">
                <th className="py-3 px-3">Customer ID</th>
                <th className="py-3 px-3">Full Name</th>
                <th className="py-3 px-3">Mobile</th>
                <th className="py-3 px-3">Email Address</th>
                <th className="py-3 px-3">State</th>
                <th className="py-3 px-3">Registered</th>
                <th className="py-3 px-3">Mobile OTP</th>
                <th className="py-3 px-3">Profile</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80 text-xs">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    {Array.from({ length: 10 }).map((__, colIdx) => (
                      <td key={colIdx} className="py-3 px-3">
                        <div className="h-3.5 bg-neutral-800 rounded w-16" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 px-4 text-center text-neutral-400">
                    <p className="text-sm font-medium text-neutral-200">No customers found</p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {hasActiveFilters
                        ? 'Try adjusting your search query, status, or registration date filter.'
                        : 'New ASTRO MILAAN customer registrations will appear here automatically.'}
                    </p>
                  </td>
                </tr>
              ) : (
                customers.map((customer) => {
                  const isActive = customer.accountStatus === 'ACTIVE';
                  const isMutating = mutatingCustomerId === customer.id;
                  return (
                    <tr
                      key={customer.id}
                      className="hover:bg-neutral-900/60 transition-colors"
                    >
                      <td
                        className="py-3 px-3 font-mono text-[11px] text-neutral-400 whitespace-nowrap max-w-[115px] truncate"
                        title={customer.id}
                      >
                        {customer.id}
                      </td>
                      <td className="py-3 px-3 font-semibold text-white whitespace-nowrap max-w-[150px] truncate" title={customer.fullName}>
                        {customer.fullName}
                      </td>
                      <td className="py-3 px-3 text-neutral-300 tabular-nums whitespace-nowrap">
                        {customer.mobile || customer.phone}
                      </td>
                      <td
                        className="py-3 px-3 text-neutral-300 whitespace-nowrap max-w-[190px] truncate"
                        title={customer.email}
                      >
                        {customer.email}
                      </td>
                      <td
                        className="py-3 px-3 text-neutral-300 whitespace-nowrap max-w-[130px] truncate"
                        title={customer.state || customer.birthState || ''}
                      >
                        {customer.state || customer.birthState || '—'}
                      </td>
                      <td className="py-3 px-3 text-neutral-400 tabular-nums whitespace-nowrap">
                        {formatDateShort(customer.createdAt)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            customer.mobileVerified ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {customer.mobileVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium tabular-nums ${
                            customer.profileCompleted ? 'text-emerald-400' : 'text-neutral-300'
                          }`}
                        >
                          {customer.profileCompleted
                            ? 'Complete (100%)'
                            : `Incomplete (${customer.profileCompletionPercent}%)`}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            isActive ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => void handleViewCustomer(customer.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-medium border border-neutral-700 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => void handleToggleStatus(customer)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                              isActive
                                ? 'bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border-rose-800/70'
                                : 'bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 border-emerald-800/70'
                            }`}
                          >
                            {isActive ? (
                              <>
                                <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isMutating ? 'Updating...' : 'Deactivate'}</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isMutating ? 'Updating...' : 'Activate'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-neutral-800 bg-neutral-900/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
          <div className="tabular-nums">
            Showing {customers.length} of {pagination.total} customer{pagination.total === 1 ? '' : 's'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <span className="px-2 tabular-nums">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Customer Details Modal */}
      {(selectedCustomer || isLoadingDetails) && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-customer-detail-title"
            data-testid="admin-customer-details-modal"
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-neutral-950 border border-neutral-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between sticky top-0 bg-neutral-950 z-10">
              <div className="flex items-center gap-3">
                {selectedCustomer?.profilePhotoUrl && (
                  <img
                    src={selectedCustomer.profilePhotoUrl}
                    alt={selectedCustomer.fullName}
                    className="w-10 h-10 rounded-full object-cover border border-amber-500/70 shrink-0"
                  />
                )}
                <div>
                  <h2 id="admin-customer-detail-title" className="font-serif text-xl font-bold text-white">
                    Customer Details
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Account overview, astrology biodata, and verification state (private credentials are never exposed)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer details"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {isLoadingDetails && !selectedCustomer ? (
                <div className="py-8 text-center text-xs text-neutral-400">
                  Loading customer details...
                </div>
              ) : (
                selectedCustomer && (
                  <div className="space-y-6">
                    {/* Account Information */}
                    <div className="space-y-2.5">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                        Account Information
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                        <div>
                          <dt className="text-neutral-500">Customer ID</dt>
                          <dd className="font-mono text-neutral-200 mt-0.5 break-all">{selectedCustomer.id}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Full Name</dt>
                          <dd className="font-semibold text-white mt-0.5">{selectedCustomer.fullName}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Mobile Number</dt>
                          <dd className="text-neutral-200 tabular-nums mt-0.5">{selectedCustomer.mobile || selectedCustomer.phone}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Email Address</dt>
                          <dd className="text-neutral-200 mt-0.5 break-all">{selectedCustomer.email}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Registration Date</dt>
                          <dd className="text-neutral-200 tabular-nums mt-0.5">{formatDateTime(selectedCustomer.createdAt)}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Last Login</dt>
                          <dd className="text-neutral-200 tabular-nums mt-0.5">{formatDateTime(selectedCustomer.lastLoginAt)}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Mobile Verification</dt>
                          <dd className={`font-semibold mt-0.5 ${selectedCustomer.mobileVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {selectedCustomer.mobileVerified ? 'Verified' : 'Unverified'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Profile Completion</dt>
                          <dd className={`font-semibold mt-0.5 tabular-nums ${selectedCustomer.profileCompleted ? 'text-emerald-400' : 'text-amber-300'}`}>
                            {selectedCustomer.profileCompleted
                              ? 'Completed (100%)'
                              : `Incomplete (${selectedCustomer.profileCompletionPercent}%)`}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Account Status</dt>
                          <dd className={`font-semibold mt-0.5 ${selectedCustomer.accountStatus === 'ACTIVE' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {selectedCustomer.accountStatus === 'ACTIVE' ? 'Active' : 'Inactive'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Personal & Astrology Biodata */}
                    <div className="space-y-2.5">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                        Personal & Astrology Biodata
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                        <div>
                          <dt className="text-neutral-500">Gender</dt>
                          <dd className="text-neutral-200 mt-0.5">{selectedCustomer.gender || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Date of Birth</dt>
                          <dd className="text-neutral-200 tabular-nums mt-0.5">{selectedCustomer.dateOfBirth || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Time of Birth</dt>
                          <dd className="text-neutral-200 tabular-nums mt-0.5">{selectedCustomer.timeOfBirth || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Place of Birth</dt>
                          <dd className="text-neutral-200 mt-0.5">{selectedCustomer.placeOfBirth || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Country / State / City</dt>
                          <dd className="text-neutral-200 mt-0.5">
                            {[
                              selectedCustomer.birthCity || selectedCustomer.city,
                              selectedCustomer.birthState || selectedCustomer.state,
                              selectedCustomer.birthCountry,
                            ]
                              .filter(Boolean)
                              .join(', ') || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Current Location</dt>
                          <dd className="text-neutral-200 mt-0.5">{selectedCustomer.currentLocation || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Marital Status</dt>
                          <dd className="text-neutral-200 mt-0.5">{selectedCustomer.maritalStatus || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Occupation</dt>
                          <dd className="text-neutral-200 mt-0.5">{selectedCustomer.occupation || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Saved Addresses</dt>
                          <dd className="text-neutral-200 tabular-nums mt-0.5">
                            {selectedCustomer.savedAddressCount ?? 0}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Astronomical Birth Coordinates & Vedic Moon Sign */}
                    <div className="space-y-2.5">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                        Birth Coordinates & Vedic Moon Sign (Lahiri Ayanamsha)
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                        <div>
                          <dt className="text-neutral-500">Calculation Status</dt>
                          <dd
                            className={`font-semibold mt-0.5 ${
                              selectedCustomer.birthCoordinates?.status === 'CALCULATED'
                                ? 'text-emerald-400'
                                : 'text-amber-300'
                            }`}
                          >
                            {selectedCustomer.birthCoordinates?.status === 'CALCULATED'
                              ? 'Calculated'
                              : 'Pending'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Vedic Moon Sign (Rashi)</dt>
                          <dd className="text-white font-semibold mt-0.5">
                            {selectedCustomer.birthCoordinates?.moonSignRashi || 'Pending'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Nakshatra / Ascendant</dt>
                          <dd className="text-neutral-200 mt-0.5">
                            {selectedCustomer.birthCoordinates?.nakshatra
                              ? `${selectedCustomer.birthCoordinates.nakshatra}${
                                  selectedCustomer.birthCoordinates.ascendantLagna
                                    ? ` • ${selectedCustomer.birthCoordinates.ascendantLagna}`
                                    : ''
                                }`
                              : '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-neutral-500">Latitude & Longitude</dt>
                          <dd className="text-neutral-200 font-mono tabular-nums mt-0.5">
                            {selectedCustomer.birthCoordinates?.latitude !== null &&
                            selectedCustomer.birthCoordinates?.latitude !== undefined &&
                            selectedCustomer.birthCoordinates?.longitude !== null &&
                            selectedCustomer.birthCoordinates?.longitude !== undefined
                              ? `${selectedCustomer.birthCoordinates.latitude.toFixed(4)}°, ${selectedCustomer.birthCoordinates.longitude.toFixed(4)}°`
                              : '—'}
                          </dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-neutral-500">Timezone</dt>
                          <dd className="text-neutral-200 mt-0.5">
                            {selectedCustomer.birthCoordinates?.timezone || '—'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="pt-4 border-t border-neutral-800 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(null)}
                        className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 cursor-pointer"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        disabled={mutatingCustomerId === selectedCustomer.id}
                        onClick={() => void handleToggleStatus(selectedCustomer)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
                          selectedCustomer.accountStatus === 'ACTIVE'
                            ? 'bg-rose-600 hover:bg-rose-500 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {selectedCustomer.accountStatus === 'ACTIVE'
                          ? 'Deactivate Customer'
                          : 'Activate Customer'}
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
