import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  X,
  Package,
  Truck,
  CheckCircle2,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  MapPin,
  Plus,
  Edit3,
  Trash2,
  Star,
  AlertCircle,
  MessageSquare,
  Phone,
  Video,
  ShoppingBag,
} from 'lucide-react';
import {
  apiService,
  type CustomerAddressRecord,
  type CustomerConsultationItem,
  type CustomerOrderRecord,
  type CustomerWalletSummary,
} from '../../services/apiService';
import { ImageWithFallback } from '../common/ImageWithFallback';

function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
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

function formatDateOnly(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ============================================================================
// 1. My Consultations Tab (Actual authenticated customer consultations only)
// ============================================================================
export const CustomerConsultationsTab: React.FC<{
  consultations: CustomerConsultationItem[];
  loading: boolean;
  onExploreAstrologers: () => void;
}> = ({ consultations, loading, onExploreAstrologers }) => {
  const [selected, setSelected] = useState<CustomerConsultationItem | null>(null);

  const typeBadge = (type: 'chat' | 'audio' | 'video') => {
    if (type === 'video') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200 text-[11px] font-semibold">
          <Video className="w-3 h-3" /> Video
        </span>
      );
    }
    if (type === 'audio') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-[11px] font-semibold">
          <Phone className="w-3 h-3" /> Audio
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-[#85420E] border border-amber-200 text-[11px] font-semibold">
        <MessageSquare className="w-3 h-3" /> Chat
      </span>
    );
  };

  return (
    <div className="space-y-5" data-testid="customer-consultations-tab">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#3B180A]">My Consultations</h2>
          <p className="text-xs text-[#6B4A35] mt-0.5">
            Your actual booked Chat, Audio, and Video sessions with verified ASTRO MILAAN astrologers.
          </p>
        </div>
        <button
          type="button"
          onClick={onExploreAstrologers}
          className="px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer self-start sm:self-center"
        >
          Book Consultation
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#F0E2C5] p-10 text-center text-xs text-[#7A5B47]">
          Loading your consultations...
        </div>
      ) : consultations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#F0E2C5] p-10 text-center space-y-3">
          <Calendar className="w-10 h-10 text-[#C49646] mx-auto" />
          <h3 className="font-serif text-lg font-bold text-[#3B180A]">No Consultations Yet</h3>
          <p className="text-xs text-[#6B4A35] max-w-md mx-auto">
            You haven&apos;t booked any astrology consultations under this account yet. Browse verified astrologers to schedule a session.
          </p>
          <button
            type="button"
            onClick={onExploreAstrologers}
            className="px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#3B180A] border border-[#D99B26] text-xs font-bold cursor-pointer"
          >
            Browse Astrologers
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {consultations.map((item) => (
            <div
              key={item.id}
              data-testid={`consultation-card-${item.id}`}
              className="bg-white rounded-2xl border border-[#F0E2C5] p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <ImageWithFallback
                  src={item.astrologerPhoto}
                  alt={item.astrologerName}
                  fallbackTitle={item.astrologerName}
                  className="w-12 h-12 rounded-full object-cover border border-[#E8C067] shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-sm text-[#3B180A]">{item.astrologerName}</h3>
                    {typeBadge(item.type)}
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize bg-[#FFF8E6] text-[#85420E] border border-[#F2D590]">
                      {item.bookingStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#6B4A35]">
                    <span>Booked: {formatDateOnly(item.bookingDate)}</span>
                    <span>
                      Scheduled: <strong>{item.scheduledDate}</strong> ({item.scheduledTimeSlot})
                    </span>
                    <span>Duration: {item.durationMinutes} min</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-4 pt-3 md:pt-0 border-t md:border-t-0 border-[#F3E8D2] shrink-0">
                <div className="text-left md:text-right">
                  <div className="text-sm font-bold text-[#3B180A] tabular-nums">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-[#7A5B47]">Payment: {item.paymentStatus}</div>
                </div>
                <button
                  type="button"
                  data-testid={`view-consultation-${item.id}`}
                  onClick={() => setSelected(item)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E8C067] bg-[#FFF8E6] hover:bg-[#FFF0CC] text-[#6B2B12] text-xs font-bold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Consultation Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            data-testid="consultation-details-modal"
            className="w-full max-w-lg rounded-2xl bg-[#FFFDF8] border border-[#E8C067] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#6B2B12] text-white flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold">Consultation Booking Details</h3>
                <p className="text-[11px] text-[#FDE8B8] font-mono">{selected.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close consultation details"
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center gap-3 pb-3 border-b border-[#F3E8D2]">
                <ImageWithFallback
                  src={selected.astrologerPhoto}
                  alt={selected.astrologerName}
                  fallbackTitle={selected.astrologerName}
                  className="w-12 h-12 rounded-full object-cover border border-[#E8C067]"
                />
                <div>
                  <div className="font-bold text-sm text-[#3B180A]">{selected.astrologerName}</div>
                  <div className="text-[#7A5B47]">{selected.astrologerTitle}</div>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-[#7A5B47]">Consultation Type</dt>
                  <dd className="font-semibold text-[#3B180A] capitalize mt-0.5">{selected.type}</dd>
                </div>
                <div>
                  <dt className="text-[#7A5B47]">Booking Status</dt>
                  <dd className="font-semibold text-[#3B180A] capitalize mt-0.5">{selected.bookingStatus.replace('_', ' ')}</dd>
                </div>
                <div>
                  <dt className="text-[#7A5B47]">Booking Date</dt>
                  <dd className="font-semibold text-[#3B180A] mt-0.5">{formatDateTime(selected.bookingDate)}</dd>
                </div>
                <div>
                  <dt className="text-[#7A5B47]">Scheduled Date & Time</dt>
                  <dd className="font-semibold text-[#3B180A] mt-0.5">
                    {selected.scheduledDate} • {selected.scheduledTimeSlot}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#7A5B47]">Duration</dt>
                  <dd className="font-semibold text-[#3B180A] mt-0.5">{selected.durationMinutes} minutes</dd>
                </div>
                <div>
                  <dt className="text-[#7A5B47]">Amount & Payment</dt>
                  <dd className="font-semibold text-[#3B180A] mt-0.5 tabular-nums">
                    ₹{selected.amount.toLocaleString('en-IN')} ({selected.paymentStatus})
                  </dd>
                </div>
              </dl>

              {selected.birthDetails && (
                <div className="p-3 rounded-xl bg-[#FFF8E6] border border-[#F2D590] space-y-1">
                  <div className="font-bold text-[#85420E]">Shared Birth Details / Topic</div>
                  <div className="text-[#3B180A]">
                    {Object.entries(selected.birthDetails)
                      .filter(([, v]) => Boolean(v))
                      .map(([k, v]) => `${k}: ${String(v)}`)
                      .join(' • ')}
                  </div>
                </div>
              )}

              {selected.notes && (
                <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200">
                  <div className="font-semibold text-neutral-700">Notes</div>
                  <p className="text-neutral-600 mt-0.5">{selected.notes}</p>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-lg bg-[#6B2B12] text-white font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. Product Orders & Tracking Tab (Actual customer store orders only)
// ============================================================================
export const CustomerOrdersTab: React.FC<{
  orders: CustomerOrderRecord[];
  loading: boolean;
  onExploreStore: () => void;
}> = ({ orders, loading, onExploreStore }) => {
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrderRecord | null>(null);

  return (
    <div className="space-y-5" data-testid="customer-orders-tab">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#3B180A]">Product Orders & Tracking</h2>
          <p className="text-xs text-[#6B4A35] mt-0.5">
            Track authentic gemstones, Rudraksha, yantras, and store orders placed from your account.
          </p>
        </div>
        <button
          type="button"
          onClick={onExploreStore}
          className="px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer self-start sm:self-center"
        >
          Visit Astrology Store
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#F0E2C5] p-10 text-center text-xs text-[#7A5B47]">
          Loading your store orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#F0E2C5] p-10 text-center space-y-3">
          <ShoppingBag className="w-10 h-10 text-[#C49646] mx-auto" />
          <h3 className="font-serif text-lg font-bold text-[#3B180A]">No Store Orders Yet</h3>
          <p className="text-xs text-[#6B4A35] max-w-md mx-auto">
            Orders you place in the ASTRO MILAAN Store will appear here with real-time tracking details and delivery status timelines.
          </p>
          <button
            type="button"
            onClick={onExploreStore}
            className="px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#3B180A] border border-[#D99B26] text-xs font-bold cursor-pointer"
          >
            Explore Astrology Store
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const primaryItem = order.items[0];
            return (
              <div
                key={order.id}
                data-testid={`order-card-${order.id}`}
                className="bg-white rounded-2xl border border-[#F0E2C5] p-4 sm:p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F3E8D2] text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-[#3B180A]">{order.id}</span>
                    <span className="text-[#7A5B47]">Ordered: {formatDateOnly(order.orderDate)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF8E6] text-[#85420E] border border-[#F2D590]">
                      {order.orderStatus}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Delivery: {order.deliveryStatus}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {primaryItem?.photoUrl ? (
                      <ImageWithFallback
                        src={primaryItem.photoUrl}
                        alt={primaryItem.name}
                        fallbackTitle={primaryItem.name}
                        className="w-14 h-14 rounded-xl object-cover border border-[#EFE3CE] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#FFF8E6] border border-[#EFE3CE] flex items-center justify-center shrink-0">
                        <Package className="w-6 h-6 text-[#85420E]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#3B180A] truncate">
                        {primaryItem?.name || 'ASTRO MILAAN Order'}
                        {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}
                      </div>
                      <div className="text-xs text-[#6B4A35] mt-0.5">
                        Qty: <strong>{order.totalQuantity}</strong> • Payment: {order.paymentStatus}
                      </div>
                      <div className="text-[11px] text-[#7A5B47] font-mono mt-0.5">
                        Tracking: {order.trackingNumber}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F3E8D2] shrink-0">
                    <div className="text-left sm:text-right">
                      <div className="text-[11px] text-[#7A5B47]">Total Amount</div>
                      <div className="text-base font-bold text-[#3B180A] tabular-nums">
                        ₹{order.totalAmount.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`view-order-${order.id}`}
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E8C067] bg-[#FFF8E6] hover:bg-[#FFF0CC] text-[#6B2B12] text-xs font-bold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Details</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Details & Tracking Timeline Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            data-testid="order-details-modal"
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FFFDF8] border border-[#E8C067] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#6B2B12] text-white flex items-center justify-between sticky top-0 z-10">
              <div>
                <h3 className="font-serif text-lg font-bold">Order & Tracking Details</h3>
                <p className="text-[11px] text-[#FDE8B8] font-mono">
                  {selectedOrder.id} • {selectedOrder.trackingNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              {/* Product Items */}
              <div className="space-y-2.5">
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-[#85420E]">
                  Product Information
                </h4>
                <div className="divide-y divide-[#F3E8D2] rounded-xl border border-[#F0E2C5] bg-white">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ImageWithFallback
                          src={item.photoUrl}
                          alt={item.name}
                          fallbackTitle={item.name}
                          className="w-11 h-11 rounded-lg object-cover border border-[#EFE3CE] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#3B180A] truncate">{item.name}</div>
                          <div className="text-[11px] text-[#7A5B47]">
                            Qty: {item.quantity} × ₹{item.price.toLocaleString('en-IN')}
                            {item.selectedOption ? ` • ${item.selectedOption}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="font-bold text-[#3B180A] tabular-nums shrink-0">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery, Shipping & Payment Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-white border border-[#F0E2C5] space-y-1">
                  <div className="font-bold text-[#85420E] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Delivery Address
                  </div>
                  <div className="font-semibold text-[#3B180A]">{selectedOrder.recipientName}</div>
                  <div className="text-[#6B4A35] leading-relaxed">{selectedOrder.deliveryAddress}</div>
                  <div className="text-[11px] text-[#7A5B47] tabular-nums">Phone: {selectedOrder.recipientPhone}</div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-[#F0E2C5] space-y-1">
                  <div className="font-bold text-[#85420E] flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" /> Shipping & Tracking
                  </div>
                  <div className="text-[#3B180A]">
                    Carrier: <strong>{selectedOrder.shippingCarrier}</strong>
                  </div>
                  <div className="text-[#3B180A] font-mono">Tracking: {selectedOrder.trackingNumber}</div>
                  <div className="text-[#6B4A35]">Delivery Status: {selectedOrder.deliveryStatus}</div>
                  <div className="text-[#6B4A35]">Estimated: {selectedOrder.estimatedDelivery}</div>
                </div>
              </div>

              {/* Order Summary & Payment */}
              <div className="p-4 rounded-xl bg-[#FFF8E6] border border-[#F2D590] space-y-1.5">
                <div className="flex justify-between text-[#6B4A35]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{selectedOrder.subtotal.toLocaleString('en-IN')}</span>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-nums">-₹{selectedOrder.discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#6B4A35]">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {selectedOrder.shippingFee === 0 ? 'Free' : `₹${selectedOrder.shippingFee.toLocaleString('en-IN')}`}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#3B180A] pt-1.5 border-t border-[#E8C067]">
                  <span>Total Amount ({selectedOrder.paymentStatus})</span>
                  <span className="tabular-nums">₹{selectedOrder.totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Order Status Timeline */}
              <div className="space-y-2.5">
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-[#85420E]">
                  Order Status Timeline
                </h4>
                <ol className="space-y-3 pl-2 border-l-2 border-[#E8C067]">
                  {selectedOrder.statusTimeline.map((step, idx) => (
                    <li key={`${step.status}-${idx}`} className="relative pl-4">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#6B2B12] absolute -left-[6px] top-1" />
                      <div className="font-bold text-[#3B180A]">{step.status}</div>
                      <div className="text-[11px] text-[#7A5B47] tabular-nums">{formatDateTime(step.timestamp)}</div>
                      {step.note && <p className="text-[#6B4A35] mt-0.5">{step.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 rounded-lg bg-[#6B2B12] text-white font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. My Wallet Tab (Renamed from Demo Wallet — ZERO demo balance shortcuts!)
// ============================================================================
export const CustomerWalletTab: React.FC<{
  wallet: CustomerWalletSummary | null;
  loading: boolean;
}> = ({ wallet, loading }) => {
  const available = wallet?.availableBalance ?? 0;
  const totalAdded = wallet?.totalAmountAdded ?? 0;
  const totalUsed = wallet?.totalAmountUsed ?? 0;
  const transactions = wallet?.transactions ?? [];

  return (
    <div className="space-y-6" data-testid="customer-wallet-tab">
      <div>
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#3B180A]">My Wallet</h2>
        <p className="text-xs text-[#6B4A35] mt-0.5">
          View your authoritative ASTRO MILAAN wallet balance and verified transaction ledger.
        </p>
      </div>

      {/* 3 Authoritative Wallet Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#591F0B] to-[#8C3B1A] text-white p-5 shadow-sm">
          <div className="text-[11px] uppercase tracking-wider text-[#FDE8B8] flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" /> Available Wallet Balance
          </div>
          <div data-testid="wallet-available-balance" className="font-serif text-3xl font-bold mt-2 tabular-nums">
            ₹{available.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-[#FDE8B8]/90 mt-2">
            Online wallet recharge & payment gateway will be enabled in the next phase.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#F0E2C5] p-5 shadow-2xs">
          <div className="text-[11px] uppercase tracking-wider text-[#7A5B47] flex items-center gap-1.5">
            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" /> Total Amount Added
          </div>
          <div data-testid="wallet-total-added" className="font-serif text-2xl font-bold text-[#3B180A] mt-2 tabular-nums">
            ₹{totalAdded.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-[#7A5B47] mt-1">Sum of completed wallet credits</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#F0E2C5] p-5 shadow-2xs">
          <div className="text-[11px] uppercase tracking-wider text-[#7A5B47] flex items-center gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#B45309]" /> Total Amount Used
          </div>
          <div data-testid="wallet-total-used" className="font-serif text-2xl font-bold text-[#3B180A] mt-2 tabular-nums">
            ₹{totalUsed.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-[#7A5B47] mt-1">Sum of completed consultation debits</p>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-2xl border border-[#F0E2C5] overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-[#F3E8D2] flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
            Transaction History
          </h3>
          <span className="text-xs text-[#7A5B47] tabular-nums">
            {transactions.length} record{transactions.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#7A5B47]">Loading wallet transactions...</div>
        ) : transactions.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Wallet className="w-8 h-8 text-[#C49646] mx-auto" />
            <p className="text-sm font-semibold text-[#3B180A]">No Wallet Transactions Yet</p>
            <p className="text-xs text-[#6B4A35] max-w-md mx-auto">
              Credits and consultation deductions linked to your account will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[640px]">
              <thead>
                <tr className="bg-[#FFFDF8] border-b border-[#F3E8D2] text-[11px] font-bold text-[#7A5B47]">
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5ECDB]">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FFFDF8]">
                    <td className="py-3 px-4 font-mono text-[11px] text-[#6B4A35]">{tx.id}</td>
                    <td className="py-3 px-4 text-[#6B4A35] tabular-nums whitespace-nowrap">
                      {formatDateTime(tx.date)}
                    </td>
                    <td className="py-3 px-4 text-[#3B180A] font-medium">{tx.description}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          tx.type === 'credit'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap ${
                        tx.type === 'credit' ? 'text-emerald-700' : 'text-[#3B180A]'
                      }`}
                    >
                      {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 capitalize font-semibold text-[#6B4A35]">{tx.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. Saved Addresses Tab (Full CRUD + Set Default + Checkout Integration)
// ============================================================================
const EMPTY_ADDRESS_FORM = {
  fullName: '',
  mobile: '',
  houseFlatBuilding: '',
  streetArea: '',
  landmark: '',
  country: 'India',
  state: '',
  city: '',
  pinCode: '',
  addressType: 'Home' as 'Home' | 'Office' | 'Other',
  isDefault: false,
};

export const CustomerAddressesTab: React.FC<{
  addresses: CustomerAddressRecord[];
  loading: boolean;
  defaultCustomerName: string;
  defaultCustomerMobile: string;
  onAddressesChanged: (list: CustomerAddressRecord[]) => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}> = ({
  addresses,
  loading,
  defaultCustomerName,
  defaultCustomerMobile,
  onAddressesChanged,
  showToast,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_ADDRESS_FORM });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openAddForm = () => {
    setEditingId(null);
    setErrorMsg(null);
    setForm({
      ...EMPTY_ADDRESS_FORM,
      fullName: defaultCustomerName || '',
      mobile: defaultCustomerMobile || '',
      isDefault: addresses.length === 0,
    });
    setShowForm(true);
  };

  const openEditForm = (addr: CustomerAddressRecord) => {
    setEditingId(addr.id);
    setErrorMsg(null);
    setForm({
      fullName: addr.fullName,
      mobile: addr.mobile,
      houseFlatBuilding: addr.houseFlatBuilding,
      streetArea: addr.streetArea,
      landmark: addr.landmark || '',
      country: addr.country,
      state: addr.state,
      city: addr.city,
      pinCode: addr.pinCode,
      addressType: addr.addressType,
      isDefault: addr.isDefault,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const res = editingId
        ? await apiService.updateCustomerAddress(editingId, form)
        : await apiService.addCustomerAddress(form);
      onAddressesChanged(res.addresses);
      setShowForm(false);
      setEditingId(null);
      showToast(res.message || 'Address saved successfully.', 'success');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save delivery address.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await apiService.deleteCustomerAddress(id);
      onAddressesChanged(res.addresses);
      showToast('Delivery address removed.', 'info');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to delete address.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSetDefault = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const res = await apiService.setDefaultCustomerAddress(id);
      onAddressesChanged(res.addresses);
      showToast('Default delivery address updated.', 'success');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to update default address.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5" data-testid="customer-addresses-tab">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#3B180A]">Saved Addresses</h2>
          <p className="text-xs text-[#6B4A35] mt-0.5">
            Manage delivery addresses for fast checkout in the ASTRO MILAAN Store.
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            data-testid="add-address-btn"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Address</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          data-testid="address-form"
          className="bg-white rounded-2xl border border-[#E8C067] p-5 sm:p-6 shadow-sm space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-[#3B180A]">
              {editingId ? 'Edit Delivery Address' : 'Add Delivery Address'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="text-neutral-500 hover:text-neutral-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                data-testid="addr-input-fullname"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">Mobile Number *</label>
              <input
                type="tel"
                required
                maxLength={10}
                placeholder="10-digit mobile"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                data-testid="addr-input-mobile"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">Address Type *</label>
              <select
                value={form.addressType}
                onChange={(e) => setForm({ ...form, addressType: e.target.value as 'Home' | 'Office' | 'Other' })}
                data-testid="addr-input-type"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              >
                <option value="Home">Home</option>
                <option value="Office">Office</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold text-[#3B180A] mb-1">House / Flat / Building *</label>
              <input
                type="text"
                required
                placeholder="e.g., Flat 402, Surya Residency"
                value={form.houseFlatBuilding}
                onChange={(e) => setForm({ ...form, houseFlatBuilding: e.target.value })}
                data-testid="addr-input-house"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-[#3B180A] mb-1">Street / Area *</label>
              <input
                type="text"
                required
                placeholder="e.g., Malviya Nagar Main Road"
                value={form.streetArea}
                onChange={(e) => setForm({ ...form, streetArea: e.target.value })}
                data-testid="addr-input-street"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">Landmark</label>
              <input
                type="text"
                placeholder="Near City Park (optional)"
                value={form.landmark}
                onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                data-testid="addr-input-landmark"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">City *</label>
              <input
                type="text"
                required
                placeholder="e.g., Jaipur"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                data-testid="addr-input-city"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">State *</label>
              <input
                type="text"
                required
                placeholder="e.g., Rajasthan"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                data-testid="addr-input-state"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">PIN Code *</label>
              <input
                type="text"
                required
                maxLength={10}
                placeholder="e.g., 302017"
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value.trim() })}
                data-testid="addr-input-pincode"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">Country *</label>
              <input
                type="text"
                required
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                data-testid="addr-input-country"
                className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
              />
            </div>
            <div className="sm:col-span-2 flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#3B180A] font-medium">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  data-testid="addr-input-default"
                  className="rounded border-[#C49646]"
                />
                <span>Set as my default delivery address</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F3E8D2]">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-700 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="save-address-btn"
              className="px-5 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#F0E2C5] p-10 text-center text-xs text-[#7A5B47]">
          Loading saved addresses...
        </div>
      ) : addresses.length === 0 && !showForm ? (
        <div className="bg-white rounded-2xl border border-[#F0E2C5] p-10 text-center space-y-3">
          <MapPin className="w-10 h-10 text-[#C49646] mx-auto" />
          <h3 className="font-serif text-lg font-bold text-[#3B180A]">No Saved Addresses</h3>
          <p className="text-xs text-[#6B4A35] max-w-md mx-auto">
            Add your home or office delivery address so you can select it in one click during ASTRO MILAAN Store checkout.
          </p>
          <button
            type="button"
            onClick={openAddForm}
            className="px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#3B180A] border border-[#D99B26] text-xs font-bold cursor-pointer"
          >
            + Add Your First Address
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              data-testid={`saved-address-card-${addr.id}`}
              className={`rounded-2xl border p-5 bg-white shadow-2xs flex flex-col justify-between gap-4 ${
                addr.isDefault ? 'border-[#C49646] ring-1 ring-[#FFC43D]/50' : 'border-[#F0E2C5]'
              }`}
            >
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#3B180A]">{addr.fullName}</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#FFF8E6] text-[#85420E] border border-[#F2D590] text-[10px] font-bold">
                      {addr.addressType}
                    </span>
                  </div>
                  {addr.isDefault && (
                    <span
                      data-testid={`default-address-badge-${addr.id}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Default
                    </span>
                  )}
                </div>

                <p className="text-[#4A3222] leading-relaxed">
                  {addr.houseFlatBuilding}, {addr.streetArea}
                  {addr.landmark ? `, Near ${addr.landmark}` : ''}
                </p>
                <p className="text-[#4A3222]">
                  {addr.city}, {addr.state} — <strong>{addr.pinCode}</strong>, {addr.country}
                </p>
                <p className="text-[#7A5B47] tabular-nums">Mobile: +91 {addr.mobile}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F3E8D2] text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={`edit-address-${addr.id}`}
                    onClick={() => openEditForm(addr)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-neutral-700 font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === addr.id}
                    data-testid={`delete-address-${addr.id}`}
                    onClick={() => void handleDelete(addr.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-50 text-red-700 font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>

                {!addr.isDefault && (
                  <button
                    type="button"
                    disabled={busyId === addr.id}
                    data-testid={`set-default-address-${addr.id}`}
                    onClick={() => void handleSetDefault(addr.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFF8E6] hover:bg-[#FFF0CC] text-[#6B2B12] border border-[#E8C067] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Star className="w-3 h-3" /> Set Default
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
