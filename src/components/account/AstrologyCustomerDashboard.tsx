import React, { useEffect, useState, useCallback } from 'react';
import {
  User,
  CalendarClock,
  Wallet,
  Package,
  LogOut,
  Loader2,
  Eye,
  X,
  Truck,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAstrologyAuth } from '../../context/AstrologyAuthContext';
import {
  astrologyCustomerApi,
  type AstrologyConsultationItem,
  type AstrologyProfileCompletion,
  type AstrologyWalletSummary,
  type AstrologyStoreOrderItem,
} from '../../services/astrologyCustomerApi';
import { AstrologyMyProfileSection } from './AstrologyMyProfileSection';
import { AstrologyWalletSection } from './AstrologyWalletSection';

type DashboardTab = 'profile' | 'consultations' | 'wallet' | 'orders';

function mapSubTabToDashboardTab(subTab?: string): DashboardTab {
  if (subTab === 'consultations') return 'consultations';
  if (subTab === 'wallet') return 'wallet';
  if (subTab === 'orders') return 'orders';
  return 'profile';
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

function formatCurrency(amount: number): string {
  return `₹${Math.max(0, Number(amount) || 0).toLocaleString('en-IN')}`;
}

export const AstrologyCustomerDashboard: React.FC = () => {
  const { currentTab, astroAccountSubTab, setAstroAccountSubTab, setCurrentTab } = useApp();
  const { customer, setAuthenticatedCustomer, logout } = useAstrologyAuth();
  const [profileCompletion, setProfileCompletion] = useState<AstrologyProfileCompletion | null>(null);

  const [activeTab, setActiveTab] = useState<DashboardTab>(() =>
    currentTab === 'my_consultations' ? 'consultations' : mapSubTabToDashboardTab(astroAccountSubTab)
  );

  // Consultations state
  const [consultations, setConsultations] = useState<AstrologyConsultationItem[]>([]);
  const [loadingConsultations, setLoadingConsultations] = useState(false);
  const [consultationsError, setConsultationsError] = useState<string | null>(null);
  const [consultationFilter, setConsultationFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [selectedConsultation, setSelectedConsultation] = useState<AstrologyConsultationItem | null>(null);

  // Wallet state
  const [wallet, setWallet] = useState<AstrologyWalletSummary | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  // Astrology Store Orders state
  const [orders, setOrders] = useState<AstrologyStoreOrderItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AstrologyStoreOrderItem | null>(null);

  // Sync external navigation (e.g. Navbar menu -> My Wallet / My Consultations / Orders)
  useEffect(() => {
    if (currentTab === 'my_consultations') {
      setActiveTab('consultations');
    } else if (astroAccountSubTab) {
      setActiveTab(mapSubTabToDashboardTab(astroAccountSubTab));
    }
  }, [currentTab, astroAccountSubTab]);

  const selectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setAstroAccountSubTab(tab);
    if (currentTab === 'my_consultations' && tab !== 'consultations') {
      setCurrentTab('astro_account');
    }
  };

  const loadConsultations = useCallback(async () => {
    setLoadingConsultations(true);
    setConsultationsError(null);
    try {
      const res = await astrologyCustomerApi.getConsultations(1, 50);
      setConsultations(res.consultations || []);
    } catch (err: unknown) {
      setConsultationsError(err instanceof Error ? err.message : 'Unable to load consultations.');
    } finally {
      setLoadingConsultations(false);
    }
  }, []);

  const loadWallet = useCallback(async () => {
    setLoadingWallet(true);
    setWalletError(null);
    try {
      const res = await astrologyCustomerApi.getWallet();
      setWallet(res.wallet);
    } catch (err: unknown) {
      setWalletError(err instanceof Error ? err.message : 'Unable to load wallet details.');
    } finally {
      setLoadingWallet(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await astrologyCustomerApi.getOrders(1, 50);
      setOrders(res.orders || []);
    } catch (err: unknown) {
      setOrdersError(err instanceof Error ? err.message : 'Unable to load product orders.');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!customer) return;
    if (activeTab === 'consultations') {
      void loadConsultations();
    } else if (activeTab === 'wallet') {
      void loadWallet();
    } else if (activeTab === 'orders') {
      void loadOrders();
    }
  }, [activeTab, customer, loadConsultations, loadWallet, loadOrders]);

  useEffect(() => {
    if (!customer) return;
    const handleConsultationsUpdated = () => {
      void loadConsultations();
    };
    window.addEventListener('astrology:consultations-updated', handleConsultationsUpdated);
    return () => {
      window.removeEventListener('astrology:consultations-updated', handleConsultationsUpdated);
    };
  }, [customer, loadConsultations]);

  if (!customer) {
    return null;
  }

  const navItems: Array<{ id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'consultations', label: 'My Consultations', icon: CalendarClock },
    { id: 'wallet', label: 'My Wallet', icon: Wallet },
    { id: 'orders', label: 'Product Orders & Tracking', icon: Package },
  ];

  const filteredConsultations = consultations.filter((c) => {
    const st = c.bookingStatus || c.status || 'requested';
    if (consultationFilter === 'upcoming') {
      return st === 'requested' || st === 'scheduled' || st === 'in_progress';
    }
    if (consultationFilter === 'completed') {
      return st === 'completed' || st === 'cancelled' || st === 'declined';
    }
    return true;
  });

  const handleLogout = async () => {
    await logout();
    setCurrentTab('astro_home');
  };

  return (
    <div className="min-h-screen bg-[#FAF6EE] py-6 sm:py-8 px-4 sm:px-6 lg:px-8" data-testid="astrology-customer-dashboard">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Welcome Header */}
        <header className="bg-white rounded-2xl border border-[#ECE1CE] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {customer.profile_photo_url ? (
              <img
                src={customer.profile_photo_url}
                alt={customer.full_name}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#E8C067] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#6B2B12] text-[#FFC43D] border-2 border-[#E8C067] flex items-center justify-center font-bold text-lg shrink-0">
                {(customer.full_name || 'AM')
                  .trim()
                  .split(/\s+/)
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#85420E]">
                Astrology Customer Account
              </p>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#3B180A] truncate">
                Welcome, {customer.full_name}
              </h1>
              <p className="text-xs text-[#6B4A35] truncate">
                {customer.email} · {customer.city}, {customer.state}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right pr-3 border-r border-[#EFE5D1]">
              <span className="block text-[11px] text-[#7A5B47]">Wallet Balance</span>
              <span className="text-base font-bold text-[#3B180A] tabular-nums">
                {formatCurrency(wallet?.availableBalance ?? customer.wallet_balance)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              data-testid="astrology-dashboard-logout-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </header>

        {/* Mobile Horizontal 4-Section Tab Bar */}
        <nav
          aria-label="Astrology Account Sections"
          className="lg:hidden flex overflow-x-auto gap-2 pb-1"
          data-testid="astrology-dashboard-mobile-nav"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#6B2B12] text-white border-[#6B2B12]'
                    : 'bg-white text-[#3B180A] border-[#ECE1CE] hover:bg-[#FFF8E6]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Sidebar + Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop 4-Item Sidebar ONLY */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-[#ECE1CE] p-3 sticky top-24">
            <nav aria-label="Astrology Customer Menu" className="space-y-1" data-testid="astrology-dashboard-sidebar">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    data-testid={`astrology-nav-${item.id}`}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#6B2B12] text-white'
                        : 'text-[#3B180A] hover:bg-[#FFF8E6]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FFC43D]' : 'text-[#85420E]'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Active Section Content */}
          <div className="lg:col-span-9 min-w-0">
            {/* SECTION 1: MY PROFILE */}
            {activeTab === 'profile' && (
              <AstrologyMyProfileSection
                customer={customer}
                completion={profileCompletion}
                onProfileUpdated={(updated, nextCompletion) => {
                  setAuthenticatedCustomer(updated);
                  if (nextCompletion !== undefined) {
                    setProfileCompletion(nextCompletion);
                  }
                }}
              />
            )}

            {/* SECTION 2: MY CONSULTATIONS */}
            {activeTab === 'consultations' && (
              <section
                className="bg-white rounded-2xl border border-[#ECE1CE] overflow-hidden"
                data-testid="astrology-my-consultations-section"
              >
                <div className="p-5 border-b border-[#F2E9D9] bg-[#FFFDF9] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-[#3B180A]">My Consultations</h2>
                    <p className="text-xs text-[#7A5B47]">
                      Your booked and completed Chat, Audio, and Video consultations
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {(['all', 'upcoming', 'completed'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setConsultationFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          consultationFilter === f
                            ? 'bg-[#6B2B12] text-white'
                            : 'bg-[#FFF6DF] text-[#6B2B12] hover:bg-[#FFECBC]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={loadConsultations}
                      aria-label="Refresh consultations"
                      className="p-2 rounded-lg border border-[#ECE1CE] text-[#6B2B12] hover:bg-[#FFF8E6] cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingConsultations ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="p-5">
                  {consultationsError && (
                    <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 mb-4">
                      {consultationsError}
                    </div>
                  )}

                  {loadingConsultations ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-xs text-neutral-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#85420E]" />
                      Loading your consultations...
                    </div>
                  ) : filteredConsultations.length === 0 ? (
                    <div className="py-12 px-4 text-center space-y-3">
                      <CalendarClock className="w-9 h-9 text-[#C49A52] mx-auto" />
                      <h3 className="font-serif text-base font-bold text-[#3B180A]">
                        No consultations found
                      </h3>
                      <p className="text-xs text-[#7A5B47] max-w-sm mx-auto">
                        When you book a Vedic astrology consultation, your schedule, mode, and fee summary will appear here.
                      </p>
                      <button
                        type="button"
                        onClick={() => setCurrentTab('astrologers')}
                        className="inline-flex items-center px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer"
                      >
                        Browse Astrologers
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F2E9D9]">
                      {filteredConsultations.map((item) => {
                        const rawStatus = item.bookingStatus || item.status || 'requested';
                        const isUpcoming =
                          rawStatus === 'requested' ||
                          rawStatus === 'scheduled' ||
                          rawStatus === 'in_progress';
                        const groupLabel = isUpcoming ? 'Upcoming' : rawStatus === 'completed' ? 'Completed' : 'Closed';
                        const typeLabel =
                          item.type === 'video'
                            ? 'Video Call'
                            : item.type === 'audio'
                              ? 'Audio Call'
                              : 'Chat';
                        return (
                          <div
                            key={item.id}
                            data-testid={`consultation-row-${item.id}`}
                            className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              {item.astrologerPhoto ? (
                                <img
                                  src={item.astrologerPhoto}
                                  alt={item.astrologerName}
                                  className="w-12 h-12 rounded-full object-cover border border-[#E8C067] shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-full bg-[#FFF6DF] text-[#6B2B12] font-bold text-xs flex items-center justify-center shrink-0">
                                  {item.astrologerName.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-bold text-sm text-[#3B180A] truncate">
                                    {item.astrologerName}
                                  </p>
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      isUpcoming
                                        ? 'bg-amber-50 text-amber-900 border-amber-200'
                                        : rawStatus === 'completed'
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                          : 'bg-neutral-100 text-neutral-700 border-neutral-300'
                                    }`}
                                  >
                                    {groupLabel}
                                  </span>
                                </div>
                                <p className="text-xs text-[#6B4A35]">
                                  <strong>{typeLabel}</strong> · {item.durationMinutes} min · Scheduled:{' '}
                                  <strong className="text-[#3B180A]">
                                    {item.scheduledDate} {item.scheduledTimeSlot}
                                  </strong>
                                </p>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#7A5B47]">
                                  <span>
                                    Booking ID:{' '}
                                    <strong className="font-mono text-[#3B180A]">{item.id}</strong>
                                  </span>
                                  <span>
                                    Booked: <strong className="text-[#3B180A]">{formatDateTime(item.bookingDate || item.createdAt)}</strong>
                                  </span>
                                  <span>
                                    Status:{' '}
                                    <strong className="capitalize text-[#3B180A]">
                                      {rawStatus.replace('_', ' ')}
                                    </strong>
                                  </span>
                                  <span>
                                    Payment:{' '}
                                    <strong className="text-[#3B180A]">
                                      {item.paymentStatus || 'Pending'}
                                    </strong>
                                  </span>
                                  <span>
                                    Fee:{' '}
                                    <strong className="text-[#3B180A] tabular-nums">
                                      {formatCurrency(item.amount ?? item.fee ?? 0)}
                                    </strong>
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedConsultation(item)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8C29D] bg-[#FFFDF8] hover:bg-[#FFF6DF] text-xs font-semibold text-[#3B180A] cursor-pointer shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Details
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* SECTION 3: MY WALLET */}
            {activeTab === 'wallet' && (
              <AstrologyWalletSection
                customer={customer}
                wallet={wallet}
                loading={loadingWallet}
                error={walletError}
                onRefresh={() => void loadWallet()}
                onWalletUpdated={(nextWallet) => setWallet(nextWallet)}
                onCustomerUpdated={(nextCustomer) => setAuthenticatedCustomer(nextCustomer)}
              />
            )}

            {/* SECTION 4: PRODUCT ORDERS & TRACKING (ASTROLOGY STORE ONLY) */}
            {activeTab === 'orders' && (
              <section
                className="bg-white rounded-2xl border border-[#ECE1CE] overflow-hidden"
                data-testid="astrology-my-orders-section"
              >
                <div className="p-5 border-b border-[#F2E9D9] bg-[#FFFDF9] flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-[#3B180A]">
                      Product Orders & Tracking
                    </h2>
                    <p className="text-xs text-[#7A5B47]">
                      Your Astrology Store orders, shipment carrier, and delivery status
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadOrders}
                    aria-label="Refresh orders"
                    className="p-2 rounded-lg border border-[#ECE1CE] text-[#6B2B12] hover:bg-[#FFF8E6] cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="p-5">
                  {ordersError && (
                    <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 mb-4">
                      {ordersError}
                    </div>
                  )}

                  {loadingOrders ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-xs text-neutral-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#85420E]" />
                      Loading your Astrology Store orders...
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="py-12 px-4 text-center space-y-3">
                      <Package className="w-9 h-9 text-[#C49A52] mx-auto" />
                      <h3 className="font-serif text-base font-bold text-[#3B180A]">
                        No Astrology Store orders yet
                      </h3>
                      <p className="text-xs text-[#7A5B47] max-w-sm mx-auto">
                        Explore Rudraksha, gemstones, yantras, and Vedic remedies in our Astrology Store.
                      </p>
                      <button
                        type="button"
                        onClick={() => setCurrentTab('astro_store')}
                        className="inline-flex items-center px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer"
                      >
                        Visit Astrology Store
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => {
                        const firstItemName =
                          order.items?.[0]?.product?.name || 'Astrology Store Item';
                        const extraCount = Math.max(0, (order.items?.length || 0) - 1);
                        return (
                          <div
                            key={order.id}
                            className="p-4 rounded-xl border border-[#ECE1CE] hover:border-[#D8B67A] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="font-mono text-xs font-bold text-[#6B2B12]">
                                  #{order.id}
                                </span>
                                <span className="text-xs text-[#7A5B47]">
                                  {formatDateTime(order.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-[#3B180A] truncate">
                                {firstItemName}
                                {extraCount > 0 ? ` + ${extraCount} more item${extraCount > 1 ? 's' : ''}` : ''}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B4A35]">
                                <span>
                                  Order Status: <strong className="text-[#3B180A]">{order.orderStatus}</strong>
                                </span>
                                <span>
                                  Delivery: <strong className="text-[#3B180A]">{order.deliveryStatus}</strong>
                                </span>
                                <span className="tabular-nums">
                                  Total: <strong className="text-[#3B180A]">{formatCurrency(order.totalAmount)}</strong>
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8C29D] bg-[#FFFDF8] hover:bg-[#FFF6DF] text-xs font-semibold text-[#3B180A] cursor-pointer shrink-0"
                            >
                              <Truck className="w-3.5 h-3.5 text-[#85420E]" />
                              Track & View Details
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Consultation Detail Modal */}
      {selectedConsultation && (
        <div
          className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedConsultation(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-lg w-full border border-[#E8D5B0] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#F2E9D9] bg-[#FFFDF9] flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#3B180A]">Consultation Details</h3>
              <button
                type="button"
                onClick={() => setSelectedConsultation(null)}
                aria-label="Close consultation details"
                className="p-1 text-neutral-500 hover:text-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-[#3B180A]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[#7A5B47] block">Consultation ID</span>
                  <span className="font-mono font-bold">{selectedConsultation.id}</span>
                </div>
                <div>
                  <span className="text-[#7A5B47] block">Astrologer</span>
                  <span className="font-bold">{selectedConsultation.astrologerName}</span>
                </div>
                <div>
                  <span className="text-[#7A5B47] block">Mode</span>
                  <span className="capitalize font-semibold">{selectedConsultation.type}</span>
                </div>
                <div>
                  <span className="text-[#7A5B47] block">Duration</span>
                  <span className="font-semibold">{selectedConsultation.durationMinutes} minutes</span>
                </div>
                <div>
                  <span className="text-[#7A5B47] block">Schedule</span>
                  <span className="font-semibold">
                    {selectedConsultation.scheduledDate} · {selectedConsultation.scheduledTimeSlot}
                  </span>
                </div>
                <div>
                  <span className="text-[#7A5B47] block">Fee & Payment</span>
                  <span className="font-bold tabular-nums">
                    {formatCurrency(selectedConsultation.amount ?? selectedConsultation.fee ?? 0)} ({selectedConsultation.paymentStatus})
                  </span>
                </div>
                <div>
                  <span className="text-[#7A5B47] block">Status</span>
                  <span className="capitalize font-bold">
                    {(selectedConsultation.bookingStatus || selectedConsultation.status || 'requested').replace('_', ' ')}
                  </span>
                </div>
                <div>
                  <span className="text-[#7A5B47] block">Booked On</span>
                  <span>{formatDateTime(selectedConsultation.createdAt)}</span>
                </div>
              </div>
              {selectedConsultation.notes && (
                <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F0E2C5]">
                  <span className="text-[#7A5B47] block mb-1">Consultation Notes</span>
                  <p className="text-[#3B180A]">{selectedConsultation.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Order Tracking & Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-y-auto border border-[#E8D5B0] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#F2E9D9] bg-[#FFFDF9] flex items-center justify-between sticky top-0">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#3B180A]">
                  Order #{selectedOrder.id}
                </h3>
                <p className="text-[11px] text-[#7A5B47]">
                  Tracking: {selectedOrder.trackingNumber || 'Pending assignment'} ·{' '}
                  {selectedOrder.shippingCarrier}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="p-1 text-neutral-500 hover:text-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs text-[#3B180A]">
              {/* Items */}
              <div className="space-y-2">
                <h4 className="font-bold text-[#6B2B12] uppercase tracking-wider text-[11px]">
                  Items Ordered
                </h4>
                <div className="divide-y divide-[#F2E9D9] border border-[#ECE1CE] rounded-xl">
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div key={`${item.productId || idx}`} className="p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#3B180A] truncate">
                          {item.product?.name || item.productId || 'Astrology Product'}
                        </p>
                        <p className="text-[11px] text-[#7A5B47]">
                          Qty: {item.quantity || 1}
                          {item.selectedOption ? ` · ${item.selectedOption}` : ''}
                        </p>
                      </div>
                      <span className="font-bold tabular-nums shrink-0">
                        {formatCurrency((item.product?.price || 0) * (item.quantity || 1))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery Info */}
              <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F0E2C5] space-y-1">
                <span className="font-bold text-[#6B2B12] block">Delivery Address</span>
                <p className="text-[#3B180A]">{selectedOrder.customerName} ({selectedOrder.customerPhone})</p>
                <p className="text-[#6B4A35]">{selectedOrder.deliveryAddress}</p>
                <p className="text-[11px] text-[#7A5B47] pt-1">
                  Estimated Delivery: <strong>{selectedOrder.estimatedDelivery || 'TBD'}</strong>
                </p>
              </div>

              {/* Tracking Timeline */}
              {selectedOrder.statusTimeline && selectedOrder.statusTimeline.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-[#6B2B12] uppercase tracking-wider text-[11px]">
                    Order Timeline
                  </h4>
                  <ol className="space-y-2.5 border-l-2 border-[#E8C067] pl-4 ml-1">
                    {selectedOrder.statusTimeline.map((step, i) => (
                      <li key={i} className="space-y-0.5">
                        <p className="font-bold text-[#3B180A]">{step.status}</p>
                        {step.note && <p className="text-[#6B4A35]">{step.note}</p>}
                        <p className="text-[11px] text-[#7A5B47]">{formatDateTime(step.timestamp)}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Totals */}
              <div className="pt-3 border-t border-[#ECE1CE] space-y-1">
                <div className="flex justify-between text-[#6B4A35]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#6B4A35]">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {selectedOrder.shippingFee === 0 ? 'FREE' : formatCurrency(selectedOrder.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#3B180A] pt-1">
                  <span>Total Amount</span>
                  <span className="tabular-nums">{formatCurrency(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
