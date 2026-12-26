import React, { useCallback, useEffect, useState } from 'react';
import {
  ShoppingBag,
  Search,
  Loader2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  X,
  Truck,
  CheckCircle2,
  MapPin,
  Package,
} from 'lucide-react';
import {
  astrologyCustomerApi,
  type AdminAstrologyOrderRow,
} from '../../services/astrologyCustomerApi';

interface Props {
  refreshSignal: number;
  onOpenCustomer: (customerId: string) => void;
  onOrderUpdated?: () => void;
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

const ORDER_STATUS_OPTIONS = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
];

const PAYMENT_STATUS_OPTIONS = [
  'Pending Payment',
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
  'Cancelled',
];

export const AdminAstrologyOrdersTab: React.FC<Props> = ({
  refreshSignal,
  onOpenCustomer,
  onOrderUpdated,
}) => {
  const [orders, setOrders] = useState<AdminAstrologyOrderRow[]>([]);
  const [unlinkedCount, setUnlinkedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedOrder, setSelectedOrder] = useState<AdminAstrologyOrderRow | null>(null);
  const [editStatus, setEditStatus] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] = useState('');
  const [editTrackingNumber, setEditTrackingNumber] = useState('');
  const [editCarrier, setEditCarrier] = useState('');
  const [editEta, setEditEta] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await astrologyCustomerApi.adminListOrders({
        page,
        limit: 20,
        search,
        orderStatus: orderStatusFilter,
        paymentStatus: paymentStatusFilter,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setOrders(res.orders);
      setUnlinkedCount(res.unlinkedOrderCount || 0);
      setTotalPages(res.pagination.totalPages);
      setTotal(res.pagination.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load Astrology Store orders.');
    } finally {
      setLoading(false);
    }
  }, [page, search, orderStatusFilter, paymentStatusFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, refreshSignal]);

  const openOrderModal = (ord: AdminAstrologyOrderRow) => {
    setSelectedOrder(ord);
    setEditStatus(ord.orderStatus);
    setEditPaymentStatus(ord.paymentStatus);
    setEditTrackingNumber(ord.trackingNumber || '');
    setEditCarrier(ord.shippingCarrier || '');
    setEditEta(ord.estimatedDelivery || '');
    setEditNote('');
    setSaveMessage(null);
  };

  const handleSaveOrderUpdate = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await astrologyCustomerApi.adminUpdateOrderStatus(selectedOrder.id, {
        status: editStatus,
        paymentStatus: editPaymentStatus,
        trackingNumber: editTrackingNumber.trim(),
        shippingCarrier: editCarrier.trim(),
        estimatedDelivery: editEta.trim(),
        note: editNote.trim() || undefined,
      });
      if (res.order) {
        setSelectedOrder(res.order);
        setOrders((prev) => prev.map((o) => (o.id === res.order!.id ? res.order! : o)));
      } else {
        await loadOrders();
      }
      setEditNote('');
      setSaveMessage({ type: 'ok', text: 'Order status and tracking updated in MongoDB Atlas.' });
      onOrderUpdated?.();
    } catch (err: unknown) {
      setSaveMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update order.',
      });
    } finally {
      setSaving(false);
    }
  };

  const orderStatusBadge = (status: string) => {
    const cls =
      status === 'Delivered'
        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
        : status === 'Cancelled' || status === 'Returned'
          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
          : status === 'Shipped' || status === 'Out for Delivery'
            ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
            : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    return (
      <span className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium border ${cls}`}>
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
            {unlinkedCount} legacy Astrology Store order(s) without an <code>astro_cust_</code> link are excluded from Astrology Customer totals.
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
            placeholder="Search order ID, customer, email, tracking..."
            className="w-full pl-9 pr-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={orderStatusFilter}
          onChange={(e) => {
            setOrderStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
        >
          <option value="all">All Order Statuses</option>
          {ORDER_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={paymentStatusFilter}
          onChange={(e) => {
            setPaymentStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-neutral-950 border border-neutral-700 rounded-lg text-sm text-neutral-200 focus:outline-none focus:border-amber-500"
        >
          <option value="all">All Payment Statuses</option>
          {PAYMENT_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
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

      {/* Orders Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-neutral-950 border-b border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-400">
              <tr>
                <th className="py-3 px-4">Order ID & Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Product(s)</th>
                <th className="py-3 px-4">Final Amount</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Tracking</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-500" />
                    Loading Astrology Store orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400">
                    <ShoppingBag className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                    No Astrology Store orders match your filters.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const firstItem = ord.items[0];
                  const totalQty = ord.items.reduce((sum, i) => sum + (Number(i.quantity) || 1), 0);
                  return (
                    <tr key={ord.id} className="hover:bg-neutral-800/40 transition">
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs text-white font-medium">{ord.id}</div>
                        <div className="text-[11px] text-neutral-500">{formatDateTime(ord.createdAt)}</div>
                      </td>
                      <td className="py-3 px-4">
                        {ord.customerId ? (
                          <button
                            type="button"
                            onClick={() => onOpenCustomer(ord.customerId!)}
                            className="text-left hover:underline"
                          >
                            <div className="text-neutral-200 font-medium">{ord.customerName}</div>
                            <div className="text-[11px] font-mono text-neutral-500">{ord.customerId}</div>
                          </button>
                        ) : (
                          <div className="text-neutral-200">{ord.customerName}</div>
                        )}
                        <div className="text-[11px] text-neutral-500">
                          {ord.customerMobile || ord.customerEmail || ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {firstItem?.product?.photoUrl ? (
                            <img
                              src={firstItem.product.photoUrl}
                              alt={firstItem.product.name || 'Product'}
                              className="w-9 h-9 rounded-lg object-cover border border-neutral-700 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                              <Package className="w-4 h-4 text-neutral-500" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-neutral-200 text-xs font-medium truncate max-w-[180px]">
                              {firstItem?.product?.name || 'Astrology Product'}
                              {ord.items.length > 1 ? ` +${ord.items.length - 1} more` : ''}
                            </div>
                            <div className="text-[11px] text-neutral-500">Qty: {totalQty}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-white tabular-nums">
                        <div>{formatInr(ord.totalAmount)}</div>
                        <div className="text-[10px] font-normal text-neutral-500">
                          Ship: {ord.shippingFee > 0 ? formatInr(ord.shippingFee) : 'Free'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-300">{ord.paymentStatus}</td>
                      <td className="py-3 px-4">{orderStatusBadge(ord.orderStatus)}</td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs text-neutral-300">{ord.trackingNumber || '—'}</div>
                        <div className="text-[11px] text-neutral-500 truncate max-w-[140px]">
                          {ord.shippingCarrier || ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openOrderModal(ord)}
                          className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded-lg text-xs text-white"
                        >
                          Manage
                        </button>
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
            Showing {orders.length} of {total} order(s)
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

      {/* Order Detail & Status Update Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="bg-neutral-900 border border-neutral-700 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-neutral-950 border-b border-neutral-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Truck className="w-5 h-5 text-amber-400" />
                  Order {selectedOrder.id}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Placed {formatDateTime(selectedOrder.createdAt)} · Customer:{' '}
                  <span className="text-neutral-200">{selectedOrder.customerName}</span> ({selectedOrder.customerId || '—'})
                </p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {saveMessage && (
                <div
                  className={`rounded-xl px-4 py-2.5 border flex items-center gap-2 ${
                    saveMessage.type === 'ok'
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {saveMessage.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{saveMessage.text}</span>
                </div>
              )}

              {/* Items + Price Breakdown */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-3">
                <div className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">
                  Order Items & Totals
                </div>
                <div className="space-y-2">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={item.id || idx} className="flex items-center justify-between gap-3 border-b border-neutral-800/60 pb-2 last:border-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        {item.product?.photoUrl && (
                          <img
                            src={item.product.photoUrl}
                            alt={item.product.name || 'Item'}
                            className="w-10 h-10 rounded-lg object-cover border border-neutral-700"
                          />
                        )}
                        <div>
                          <div className="text-neutral-200 font-medium">{item.product?.name || 'Product'}</div>
                          <div className="text-neutral-500">
                            Qty: {item.quantity || 1}
                            {item.selectedOption ? ` · ${item.selectedOption}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="text-neutral-200 font-medium tabular-nums">
                        {formatInr((Number(item.product?.price) || 0) * (Number(item.quantity) || 1))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-neutral-800 text-neutral-300">
                  <div>Subtotal: <strong>{formatInr(selectedOrder.subtotal)}</strong></div>
                  <div>Discount: <strong>{formatInr(selectedOrder.discountAmount)}</strong></div>
                  <div>Delivery: <strong>{formatInr(selectedOrder.shippingFee)}</strong></div>
                  <div className="text-amber-300">Final: <strong>{formatInr(selectedOrder.totalAmount)}</strong></div>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-neutral-500 font-semibold mb-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Shipping Address & Contact
                </div>
                <div className="text-neutral-200">{selectedOrder.deliveryAddress}</div>
                <div className="text-neutral-500 mt-1">
                  {selectedOrder.customerMobile || '—'} · {selectedOrder.customerEmail || '—'}
                </div>
              </div>

              {/* Update Form */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 space-y-3">
                <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                  Update Order Status & Tracking (Syncs Directly With Customer Dashboard)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-neutral-400 mb-1">Order Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                    >
                      {ORDER_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Payment Status</label>
                    <select
                      value={editPaymentStatus}
                      onChange={(e) => setEditPaymentStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                    >
                      {PAYMENT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Tracking Number</label>
                    <input
                      type="text"
                      value={editTrackingNumber}
                      onChange={(e) => setEditTrackingNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Shipping Carrier</label>
                    <input
                      type="text"
                      value={editCarrier}
                      onChange={(e) => setEditCarrier(e.target.value)}
                      placeholder="e.g., BlueDart Insured"
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Estimated Delivery</label>
                    <input
                      type="text"
                      value={editEta}
                      onChange={(e) => setEditEta(e.target.value)}
                      placeholder="e.g., 3–4 Business Days"
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-neutral-400 mb-1">Timeline Note (Optional)</label>
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="e.g., Dispatched from Jaipur hub"
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveOrderUpdate}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save Order & Tracking
                  </button>
                </div>
              </div>

              {/* Status Timeline */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold mb-2">
                  Status Timeline ({selectedOrder.statusTimeline.length})
                </div>
                {selectedOrder.statusTimeline.length === 0 ? (
                  <p className="text-neutral-500">No timeline entries yet.</p>
                ) : (
                  <div className="space-y-2">
                    {[...selectedOrder.statusTimeline].reverse().map((ev, i) => (
                      <div key={i} className="flex items-start justify-between gap-3 border-l-2 border-amber-500/40 pl-3 py-0.5">
                        <div>
                          <div className="text-neutral-200 font-medium">{ev.status}</div>
                          {ev.note && <div className="text-neutral-400">{ev.note}</div>}
                        </div>
                        <div className="text-neutral-500 whitespace-nowrap">{formatDateTime(ev.timestamp)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
