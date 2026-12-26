import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  User,
  Compass,
  Package,
  Wallet,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  LogIn,
  UserPlus,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AstroAccountSubTab } from '../../types';
import {
  apiService,
  type CustomerAddressRecord,
  type CustomerConsultationItem,
  type CustomerOrderRecord,
  type CustomerProfileCompletionInfo,
  type CustomerWalletSummary,
  type SafeCustomerProfile,
} from '../../services/apiService';
import {
  CustomerBirthDetailsTab,
  CustomerProfileTab,
} from './CustomerProfileAndBirthTabs';
import {
  CustomerAddressesTab,
  CustomerConsultationsTab,
  CustomerOrdersTab,
  CustomerWalletTab,
} from './CustomerActivityAndAddressTabs';

const ACCOUNT_TABS: { id: AstroAccountSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'consultations', label: 'My Consultations', icon: Calendar },
  { id: 'profile', label: 'Customer Profile', icon: User },
  { id: 'birth_chart', label: 'Birth Details & Kundli', icon: Compass },
  { id: 'orders', label: 'Product Orders & Tracking', icon: Package },
  { id: 'wallet', label: 'My Wallet', icon: Wallet },
  { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
];

export const AstrologyAccountView: React.FC = () => {
  const {
    user,
    currentTab,
    setCurrentTab,
    astroAccountSubTab,
    setAstroAccountSubTab,
    hasServerCustomerSession,
    isCustomerSessionHydrating,
    hydrateAuthenticatedCustomer,
    openAuthModal,
    showToast,
  } = useApp();

  const [customerProfile, setCustomerProfile] = useState<SafeCustomerProfile | null>(null);
  const [completion, setCompletion] = useState<CustomerProfileCompletionInfo | null>(null);
  const [consultations, setConsultations] = useState<CustomerConsultationItem[]>([]);
  const [orders, setOrders] = useState<CustomerOrderRecord[]>([]);
  const [wallet, setWallet] = useState<CustomerWalletSummary | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddressRecord[]>([]);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingConsultations, setLoadingConsultations] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (currentTab === 'my_consultations') {
      setAstroAccountSubTab('consultations');
    }
  }, [currentTab, setAstroAccountSubTab]);

  // Ensure active sub-tab always belongs to the 6 valid Milestone B tabs
  useEffect(() => {
    const validIds = new Set<AstroAccountSubTab>(ACCOUNT_TABS.map((t) => t.id));
    if (!validIds.has(astroAccountSubTab)) {
      setAstroAccountSubTab('profile');
    }
  }, [astroAccountSubTab, setAstroAccountSubTab]);

  const loadAccountOverview = useCallback(async () => {
    if (!hasServerCustomerSession) {
      setCustomerProfile(null);
      setCompletion(null);
      setConsultations([]);
      setOrders([]);
      setWallet(null);
      setAddresses([]);
      return;
    }

    setLoadingProfile(true);
    setLoadingConsultations(true);
    setLoadingOrders(true);
    setLoadingWallet(true);
    setLoadingAddresses(true);
    setLoadError(null);

    try {
      const [meRes, consRes, ordRes, walRes, addrRes] = await Promise.all([
        apiService.getCustomerAccountMe(),
        apiService.getCustomerConsultations(),
        apiService.getCustomerOrders(),
        apiService.getCustomerWalletSummary(),
        apiService.getCustomerAddresses(),
      ]);

      setCustomerProfile(meRes.customer);
      setCompletion(meRes.profileCompletion || null);
      hydrateAuthenticatedCustomer(meRes.customer);
      setConsultations(consRes.consultations || []);
      setOrders(ordRes.orders || []);
      setWallet(walRes.wallet || null);
      setAddresses(addrRes.addresses || []);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load your customer account data.');
    } finally {
      setLoadingProfile(false);
      setLoadingConsultations(false);
      setLoadingOrders(false);
      setLoadingWallet(false);
      setLoadingAddresses(false);
    }
  }, [hasServerCustomerSession, hydrateAuthenticatedCustomer]);

  useEffect(() => {
    void loadAccountOverview();
  }, [loadAccountOverview, user.id]);

  // Refresh active tab's live resource when switching tabs so newly placed orders/bookings appear immediately
  useEffect(() => {
    if (!hasServerCustomerSession) return;
    if (astroAccountSubTab === 'consultations') {
      apiService
        .getCustomerConsultations()
        .then((res) => setConsultations(res.consultations || []))
        .catch(() => undefined);
    } else if (astroAccountSubTab === 'orders') {
      apiService
        .getCustomerOrders()
        .then((res) => setOrders(res.orders || []))
        .catch(() => undefined);
    } else if (astroAccountSubTab === 'wallet') {
      apiService
        .getCustomerWalletSummary()
        .then((res) => setWallet(res.wallet || null))
        .catch(() => undefined);
    } else if (astroAccountSubTab === 'addresses') {
      apiService
        .getCustomerAddresses()
        .then((res) => setAddresses(res.addresses || []))
        .catch(() => undefined);
    }
  }, [astroAccountSubTab, hasServerCustomerSession]);

  const handleProfileUpdated = useCallback(
    (updated: SafeCustomerProfile, nextCompletion?: CustomerProfileCompletionInfo) => {
      setCustomerProfile(updated);
      if (nextCompletion) {
        setCompletion(nextCompletion);
      } else {
        setCompletion({
          percent: updated.profileCompletionPercent,
          completed: updated.profileCompleted,
          completedFields: 0,
          totalFields: 12,
          missingFields: [],
        });
      }
      hydrateAuthenticatedCustomer(updated);
    },
    [hydrateAuthenticatedCustomer]
  );

  // Unauthenticated Guard
  if (isCustomerSessionHydrating) {
    return (
      <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-16 px-4 flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-[#F0E2C5] px-8 py-6 text-center text-sm text-[#6B4A35] shadow-xs">
          Verifying your ASTRO MILAAN session...
        </div>
      </div>
    );
  }

  if (!hasServerCustomerSession) {
    return (
      <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-16 px-4 flex items-center justify-center">
        <div
          data-testid="account-auth-required"
          className="max-w-md w-full bg-white rounded-2xl border border-[#E8C067] p-8 text-center shadow-sm space-y-5"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#FFF6DF] border border-[#E8C067] text-[#6B2B12] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl font-bold text-[#3B180A]">
              Sign In to Your Customer Account
            </h1>
            <p className="text-xs text-[#6B4A35] leading-relaxed">
              Access your ASTRO MILAAN consultations, personal astrology biodata, Vedic Kundli coordinates, store orders, wallet balance, and saved delivery addresses.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => openAuthModal('login', 'astro_account')}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('signup', 'astro_account')}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#3B180A] border border-[#D99B26] text-xs font-bold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Sign Up</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const effectiveProfile: SafeCustomerProfile = customerProfile || {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    mobile: user.phone,
    phone: user.phone,
    role: 'CUSTOMER',
    mobileVerified: Boolean(user.mobileVerified),
    emailVerified: Boolean(user.emailVerified),
    profileCompleted: Boolean(user.profileCompleted),
    profileCompletionPercent: user.profileCompletionPercent ?? 0,
    registrationSource: 'WEB',
    accountStatus: user.accountStatus || 'ACTIVE',
    walletBalance: user.walletBalance ?? 0,
    createdAt: user.createdAt || new Date().toISOString(),
    updatedAt: user.createdAt || new Date().toISOString(),
    lastLoginAt: user.lastLoginAt || null,
    gender: (user.gender as 'Male' | 'Female' | 'Other' | null) || null,
    dateOfBirth: user.birthDetails?.dob || '',
    timeOfBirth: user.birthDetails?.time || '',
    placeOfBirth: user.birthDetails?.place || '',
    birthCountry: user.birthCountry || '',
    birthState: user.birthState || user.state || '',
    birthCity: user.birthCity || user.city || '',
    state: user.state || user.birthState || '',
    city: user.city || user.birthCity || '',
    currentLocation: user.currentLocation || '',
    maritalStatus: user.maritalStatus || '',
    occupation: user.occupation || '',
    profilePhotoUrl: user.profilePhotoUrl || null,
    birthCoordinates: user.birthCoordinates || {
      latitude: null,
      longitude: null,
      timezone: null,
      timezoneOffset: null,
      moonSignRashi: null,
      moonSignSanskrit: null,
      moonSignEnglish: null,
      nakshatra: null,
      nakshatraPada: null,
      ascendantLagna: null,
      ayanamshaSystem: 'Standard Lahiri (Chitra Paksha)',
      ayanamshaValueDeg: null,
      status: 'PENDING',
      calculatedAt: null,
    },
    savedAddressCount: addresses.length,
  };

  const initials = (effectiveProfile.fullName || 'AM')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const pct = completion ? completion.percent : effectiveProfile.profileCompletionPercent ?? 0;
  const isComplete = completion ? completion.completed : Boolean(effectiveProfile.profileCompleted);
  const walletBalanceValue = wallet?.availableBalance ?? effectiveProfile.walletBalance ?? 0;
  const moonSignDisplay =
    effectiveProfile.birthCoordinates?.status === 'CALCULATED' &&
    effectiveProfile.birthCoordinates?.moonSignRashi
      ? effectiveProfile.birthCoordinates.moonSignRashi
      : 'Pending';

  return (
    <div
      className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-8 lg:py-10"
      data-testid="astrology-account-view"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Account Summary Header */}
        <div className="bg-white rounded-2xl border border-[#E8C067]/70 p-5 sm:p-7 shadow-2xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#FFC43D] shadow-xs shrink-0 bg-[#6B2B12] text-[#FFC43D] flex items-center justify-center font-serif text-xl sm:text-2xl font-bold">
              {effectiveProfile.profilePhotoUrl ? (
                <img
                  src={effectiveProfile.profilePhotoUrl}
                  alt={effectiveProfile.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#3B180A] truncate">
                  {effectiveProfile.fullName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    effectiveProfile.mobileVerified
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {effectiveProfile.mobileVerified ? 'Mobile Verified' : 'Mobile Unverified'}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full tabular-nums ${
                    isComplete
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-[#FFF6DF] text-[#85420E] border border-[#F2D590]'
                  }`}
                >
                  Profile {pct}%
                </span>
              </div>

              <p className="text-xs text-[#6B4A35] truncate">
                {effectiveProfile.email} • +91 {effectiveProfile.mobile || effectiveProfile.phone}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B4A35] pt-0.5">
                <span>
                  Vedic Moon Sign (Rashi):{' '}
                  <strong className="text-[#3B180A]">{moonSignDisplay}</strong>
                </span>
                {effectiveProfile.birthCoordinates?.status === 'CALCULATED' &&
                  effectiveProfile.birthCoordinates?.nakshatra && (
                    <>
                      <span>•</span>
                      <span>
                        Nakshatra:{' '}
                        <strong className="text-[#3B180A]">
                          {effectiveProfile.birthCoordinates.nakshatra}
                        </strong>
                      </span>
                    </>
                  )}
              </div>
            </div>
          </div>

          {/* Real Account Metrics (NO Demo Wallet shortcuts) */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-start lg:justify-end">
            <button
              type="button"
              onClick={() => setAstroAccountSubTab('wallet')}
              className="bg-[#FFFDF8] hover:bg-[#FFF8E6] border border-[#E8C067] px-4 py-2.5 rounded-xl text-left transition-colors cursor-pointer"
            >
              <span className="text-[#7A5B47] block text-[10px] uppercase tracking-wider font-semibold">
                My Wallet
              </span>
              <span className="font-serif font-bold text-lg text-[#3B180A] tabular-nums">
                ₹{walletBalanceValue.toLocaleString('en-IN')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAstroAccountSubTab('consultations')}
              className="bg-[#FFFDF8] hover:bg-[#FFF8E6] border border-[#F0E2C5] px-4 py-2.5 rounded-xl text-left transition-colors cursor-pointer"
            >
              <span className="text-[#7A5B47] block text-[10px] uppercase tracking-wider font-semibold">
                Consultations
              </span>
              <span className="font-serif font-bold text-lg text-[#3B180A] tabular-nums">
                {consultations.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAstroAccountSubTab('orders')}
              className="bg-[#FFFDF8] hover:bg-[#FFF8E6] border border-[#F0E2C5] px-4 py-2.5 rounded-xl text-left transition-colors cursor-pointer"
            >
              <span className="text-[#7A5B47] block text-[10px] uppercase tracking-wider font-semibold">
                Store Orders
              </span>
              <span className="font-serif font-bold text-lg text-[#3B180A] tabular-nums">
                {orders.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void loadAccountOverview()}
              disabled={loadingProfile}
              title="Refresh account data"
              className="p-2.5 rounded-xl border border-[#F0E2C5] bg-white hover:bg-[#FFF8E6] text-[#6B2B12] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loadingProfile ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {loadError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-3"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadAccountOverview()}
              className="px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-900 font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Sidebar Navigation (STRICTLY 6 Milestone B Tabs) + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <nav
            aria-label="Customer Account Sections"
            data-testid="account-sidebar-nav"
            className="lg:col-span-3 bg-white rounded-2xl border border-[#F0E2C5] p-2.5 shadow-2xs flex lg:flex-col gap-1 overflow-x-auto"
          >
            {ACCOUNT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = astroAccountSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`account-tab-${tab.id}`}
                  onClick={() => setAstroAccountSubTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-left whitespace-nowrap lg:w-full ${
                    isActive
                      ? 'bg-[#6B2B12] text-white shadow-2xs'
                      : 'text-[#5A3A28] hover:bg-[#FFF8E6] hover:text-[#3B180A]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FFC43D]' : 'text-[#85420E]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="lg:col-span-9 min-w-0">
            {astroAccountSubTab === 'consultations' && (
              <CustomerConsultationsTab
                consultations={consultations}
                loading={loadingConsultations}
                onExploreAstrologers={() => setCurrentTab('astrologers')}
              />
            )}

            {astroAccountSubTab === 'profile' && (
              <CustomerProfileTab
                customer={effectiveProfile}
                completion={completion}
                onProfileUpdated={handleProfileUpdated}
                showToast={showToast}
              />
            )}

            {astroAccountSubTab === 'birth_chart' && (
              <CustomerBirthDetailsTab
                customer={effectiveProfile}
                onProfileUpdated={handleProfileUpdated}
                showToast={showToast}
              />
            )}

            {astroAccountSubTab === 'orders' && (
              <CustomerOrdersTab
                orders={orders}
                loading={loadingOrders}
                onExploreStore={() => setCurrentTab('astro_store')}
              />
            )}

            {astroAccountSubTab === 'wallet' && (
              <CustomerWalletTab wallet={wallet} loading={loadingWallet} />
            )}

            {astroAccountSubTab === 'addresses' && (
              <CustomerAddressesTab
                addresses={addresses}
                loading={loadingAddresses}
                defaultCustomerName={effectiveProfile.fullName}
                defaultCustomerMobile={effectiveProfile.mobile || effectiveProfile.phone}
                onAddressesChanged={(nextList) => setAddresses(nextList)}
                showToast={showToast}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
