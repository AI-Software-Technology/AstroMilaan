import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Search,
  Loader2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  X,
  MessageSquare,
  Phone,
  Video,
} from 'lucide-react';
import {
  astrologyCustomerApi,
  type AdminAstrologyConsultationRow,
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

export const AdminAstrologyConsultationsTab: React.FC<Props> = ({
  refreshSignal,
  onOpenCustomer,
}) => {
  const [rows, setRows] = useState<AdminAstrologyConsultationRow[]>([]);
  const [unlinkedCount, setUnlinkedCount] = useState(0);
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
  const [selected, setSelected] = useState<AdminAstrologyConsultationRow | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadConsultations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await astrologyCustomerApi.adminListConsultations({
        page,
        limit: 20,
        search,
        type: typeFilter,
        status: statusFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setRows(res.consultations);
      setUnlinkedCount(res.unlinkedConsultationCount || 0);
      setTotalPages(res.pagination.totalPages);
      setTotal(res.pagination.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load consultations.');
    } finally {
      setLoading(false);
    }
  }, [page, search, typeFilter, statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadConsultations();
  }, [loadConsultations, refreshSignal]);

  const typeBadge = (type: string) => {
    if (type === 'video') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/30 text-[11px]">
          <Video className="w-3 h-3" /> Video
        </span>
      );
    }
    if (type === 'audio') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[11px]">
          <Phone className="w-3 h-3" /> Audio
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px]">
        <MessageSquare className="w-3 h-3" /> Chat
      </span>
    );
  };

  const statusBadge = (status: string) => {
    const cls =
      status === 'completed'
        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
        : status === 'cancelled' || status === 'declined'
          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
          : 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    return (
      <span className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium border capitalize ${cls}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {unlinkedCount > 0 && (
        <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            {unlinkedCount} legacy consultation record(s) without an <code>astro_cust_</code> link are excluded from Astrology Customer totals.
          </span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search booking ID, customer, astrologer..."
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
          <option value="chat">Chat</option>
          <option value="audio">Audio</option>
          <option value="video">Video</option>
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
          <option value="requested">Requested</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="declined">Declined</option>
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
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Astrologer</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Scheduled</th>
                <th className="py-3 px-4">Duration & Amount</th>
                <th className="py-3 px-4">Payment / Status</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-500" />
                    Loading consultations...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400">
                    <Calendar className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                    No Astrology Customer consultations found for the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id} className="hover:bg-neutral-800/40 transition">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-white">{c.id}</div>
                      <div className="text-[11px] text-neutral-500">{formatDateTime(c.createdAt)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenCustomer(c.customerId)}
                        className="text-left hover:underline"
                      >
                        <div className="text-neutral-200 font-medium">{c.customerName}</div>
                        <div className="text-[11px] font-mono text-neutral-500">{c.customerId}</div>
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-neutral-200">{c.astrologerName}</div>
                      <div className="text-[11px] text-neutral-500">{c.astrologerTitle}</div>
                    </td>
                    <td className="py-3 px-4">{typeBadge(c.type)}</td>
                    <td className="py-3 px-4 text-xs text-neutral-300">
                      <div>{c.scheduledDate}</div>
                      <div className="text-neutral-500">{c.scheduledTimeSlot}</div>
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums">
                      <div className="text-white font-semibold">{formatInr(c.amount)}</div>
                      <div className="text-neutral-500">{c.durationMinutes} mins</div>
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      <div>{statusBadge(c.bookingStatus)}</div>
                      <div className="text-[11px] text-neutral-400">
                        Pay: {c.paymentStatus} · {c.completionStatus}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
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
            Showing {rows.length} of {total} consultation(s)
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

      {/* Consultation Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-neutral-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Consultation Booking</h3>
                <div className="font-mono text-xs text-neutral-400 mt-0.5">{selected.id}</div>
              </div>
              <button onClick={() => setSelected(null)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Customer</div>
                <div className="text-white font-medium mt-0.5">{selected.customerName}</div>
                <div className="text-neutral-400 font-mono">{selected.customerId}</div>
                <div className="text-neutral-500 mt-0.5">{selected.customerMobile || selected.customerEmail || ''}</div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Astrologer</div>
                <div className="text-white font-medium mt-0.5">{selected.astrologerName}</div>
                <div className="text-neutral-400">{selected.astrologerTitle}</div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Type / Duration</div>
                <div className="mt-1 flex items-center gap-2">
                  {typeBadge(selected.type)}
                  <span className="text-neutral-200">{selected.durationMinutes} mins</span>
                </div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Fee / Payment</div>
                <div className="text-white font-semibold mt-0.5">{formatInr(selected.amount)}</div>
                <div className="text-neutral-400">{selected.paymentStatus}</div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Scheduled Slot</div>
                <div className="text-neutral-200 mt-0.5">{selected.scheduledDate}</div>
                <div className="text-neutral-400">{selected.scheduledTimeSlot}</div>
              </div>
              <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3">
                <div className="text-neutral-500">Booking / Completion</div>
                <div className="mt-1">{statusBadge(selected.bookingStatus)}</div>
                <div className="text-neutral-400 capitalize mt-0.5">{selected.completionStatus}</div>
              </div>
              {selected.notes && (
                <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 col-span-2">
                  <div className="text-neutral-500">Notes</div>
                  <div className="text-neutral-200 mt-0.5">{selected.notes}</div>
                </div>
              )}
              {selected.birthDetails && (
                <div className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 col-span-2">
                  <div className="text-neutral-500 mb-1">Birth Details Shared</div>
                  <div className="grid grid-cols-2 gap-1 text-neutral-300">
                    {Object.entries(selected.birthDetails).map(([k, v]) => (
                      <div key={k}>
                        <span className="text-neutral-500 capitalize">{k}: </span>
                        <span>{String(v ?? '—')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
