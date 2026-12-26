import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Phone,
  Mail,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Edit3,
  Calendar,
  Clock,
  MapPin,
  Briefcase,
  Heart,
  Camera,
  Sparkles,
  LogOut,
  Wallet,
  Compass,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiService, type SafeCustomerProfile } from '../../services/apiService';

interface BiodataFieldRow {
  label: string;
  value: string | null;
  icon: React.ReactNode;
}

export const CustomerProfileModal: React.FC = () => {
  const {
    isProfileModalOpen,
    closeProfileModal,
    hasServerCustomerSession,
    user,
    hydrateAuthenticatedCustomer,
    openAuthModal,
    logout,
    setCurrentTab,
    setAstroAccountSubTab,
  } = useApp();

  const [profile, setProfile] = useState<SafeCustomerProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<string | undefined>(undefined);

  // Lock background scroll & close on Escape
  useEffect(() => {
    if (!isProfileModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProfileModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isProfileModalOpen, closeProfileModal]);

  // Load authoritative profile from backend GET /api/customers/me whenever modal opens
  useEffect(() => {
    if (!isProfileModalOpen) return;
    if (!hasServerCustomerSession) {
      setProfile(null);
      return;
    }

    let active = true;
    setLoading(true);
    setErrorMsg(null);

    apiService
      .getCustomerAccountMe()
      .then((res) => {
        if (!active) return;
        setProfile(res.customer);
        setDataSource(res.dataSource);
        hydrateAuthenticatedCustomer(res.customer);
      })
      .catch((err: any) => {
        if (!active) return;
        setErrorMsg(err?.message || 'Unable to refresh customer profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isProfileModalOpen, hasServerCustomerSession]);

  if (!isProfileModalOpen) return null;

  const openFullAccountTab = (tab: 'profile' | 'birth_chart' | 'consultations' | 'orders' | 'wallet' | 'addresses') => {
    setAstroAccountSubTab(tab);
    setCurrentTab('astro_account');
    closeProfileModal();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Unauthenticated guard inside popup
  if (!hasServerCustomerSession) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-profile-modal-title"
        data-testid="customer-profile-modal"
        onClick={closeProfileModal}
      >
        <div
          className="relative w-full max-w-md rounded-2xl bg-[#FFFDF8] border border-[#E8C067] shadow-2xl p-6 text-center space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={closeProfileModal}
            aria-label="Close profile popup"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-[#FFF6DF] hover:bg-[#FFE5A3] text-[#6B2B12] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-14 h-14 mx-auto rounded-full bg-[#FFF6DF] border border-[#FFC43D] flex items-center justify-center text-[#6B2B12]">
            <User className="w-7 h-7" />
          </div>

          <h2 id="customer-profile-modal-title" className="font-serif text-xl font-bold text-[#3B180A]">
            Sign in to view your Customer Profile
          </h2>
          <p className="text-xs text-[#6B4A35]">
            Log in or create a customer account to access your verified profile, astrology biodata, birth coordinates, and wallet balance.
          </p>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                closeProfileModal();
                openAuthModal('login');
              }}
              className="flex-1 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                closeProfileModal();
                openAuthModal('signup');
              }}
              className="flex-1 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#ebb12e] text-[#3B180A] border border-[#D99B26] text-xs font-bold cursor-pointer"
            >
              Sign Up
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayName = profile?.fullName || user.fullName;
  const displayEmail = profile?.email || user.email;
  const displayMobile = profile?.mobile || user.mobile || user.phone;
  const mobileVerified = profile ? profile.mobileVerified : Boolean(user.mobileVerified);
  const accountStatus: 'ACTIVE' | 'INACTIVE' = profile?.accountStatus || user.accountStatus || 'ACTIVE';
  const completionPct = profile ? profile.profileCompletionPercent : user.profileCompletionPercent ?? 0;
  const profileCompleted = profile ? profile.profileCompleted : Boolean(user.profileCompleted);
  const walletBalance = profile ? profile.walletBalance : user.walletBalance ?? 0;
  const photoUrl = profile?.profilePhotoUrl ?? user.profilePhotoUrl ?? null;
  const birthCoords = profile?.birthCoordinates ?? user.birthCoordinates;

  const initials = (displayName || 'AM')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const biodataFields: BiodataFieldRow[] = [
    { label: 'Full Name', value: displayName || null, icon: <User className="w-3.5 h-3.5" /> },
    { label: 'Gender', value: profile?.gender ?? user.gender ?? null, icon: <User className="w-3.5 h-3.5" /> },
    { label: 'Date of Birth', value: profile?.dateOfBirth ?? user.dateOfBirth ?? null, icon: <Calendar className="w-3.5 h-3.5" /> },
    { label: 'Time of Birth', value: profile?.timeOfBirth ?? user.timeOfBirth ?? null, icon: <Clock className="w-3.5 h-3.5" /> },
    { label: 'Place of Birth', value: profile?.placeOfBirth ?? user.placeOfBirth ?? null, icon: <MapPin className="w-3.5 h-3.5" /> },
    { label: 'Country', value: profile?.birthCountry ?? user.birthCountry ?? null, icon: <MapPin className="w-3.5 h-3.5" /> },
    { label: 'State', value: profile?.birthState ?? profile?.state ?? user.birthState ?? user.state ?? null, icon: <MapPin className="w-3.5 h-3.5" /> },
    { label: 'City', value: profile?.birthCity ?? profile?.city ?? user.birthCity ?? null, icon: <MapPin className="w-3.5 h-3.5" /> },
    { label: 'Current Location', value: profile?.currentLocation ?? user.currentLocation ?? null, icon: <MapPin className="w-3.5 h-3.5" /> },
    { label: 'Profile Photo', value: photoUrl ? 'Uploaded' : null, icon: <Camera className="w-3.5 h-3.5" /> },
    { label: 'Marital Status', value: profile?.maritalStatus ?? user.maritalStatus ?? null, icon: <Heart className="w-3.5 h-3.5" /> },
    { label: 'Occupation', value: profile?.occupation ?? null, icon: <Briefcase className="w-3.5 h-3.5" /> },
  ];

  const handleLogoutClick = () => {
    closeProfileModal();
    logout();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-xs animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-profile-modal-title"
      data-testid="customer-profile-modal"
      onClick={closeProfileModal}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto overscroll-contain rounded-2xl bg-[#FFFDF8] border border-[#E8C067] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#591F0B] via-[#6B2B12] to-[#8C3B1A] px-5 sm:px-6 py-5 text-[#FFFDF7]">
          <button
            type="button"
            onClick={closeProfileModal}
            aria-label="Close customer profile popup"
            data-testid="profile-modal-close-btn"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pr-8">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={displayName}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#FFC43D] shrink-0 shadow-md"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#FFC43D] text-[#3B180A] border-2 border-[#FFF6DF] flex items-center justify-center font-serif text-xl font-bold shrink-0 shadow-md">
                {initials}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="customer-profile-modal-title"
                  className="font-serif text-xl sm:text-2xl font-bold text-white truncate"
                >
                  {displayName}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/15 border border-white/25 text-[#FFE5A3]">
                  Customer
                </span>
                <span
                  data-testid="profile-modal-account-status"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    accountStatus === 'ACTIVE'
                      ? 'bg-emerald-500/20 border border-emerald-300/40 text-emerald-100'
                      : 'bg-red-500/20 border border-red-300/40 text-red-100'
                  }`}
                >
                  {accountStatus === 'ACTIVE' ? 'Active Account' : 'Inactive Account'}
                </span>
              </div>
              <p className="text-xs text-[#FDE8B8] mt-1 truncate">
                {displayEmail} • +91 {displayMobile}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <div className="px-3 py-1.5 rounded-xl bg-black/25 border border-white/15 text-right">
                <div className="text-[10px] uppercase tracking-wider text-[#FDE8B8] flex items-center gap-1 justify-end">
                  <Wallet className="w-3 h-3" />
                  <span>My Wallet</span>
                </div>
                <div className="text-sm font-bold text-white tabular-nums">
                  ₹{walletBalance.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {loading && (
            <div className="text-xs text-[#85420E] flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-[#85420E] border-t-transparent animate-spin" />
              Refreshing account details...
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Profile Completion Banner */}
          <div className="rounded-xl border border-[#F2D590] bg-[#FFF8E6] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#B45309]" />
                  <h3 className="text-sm font-bold text-[#3B180A]">Profile Completion</h3>
                  <span
                    data-testid="profile-modal-completion-badge"
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      profileCompleted
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                    }`}
                  >
                    {profileCompleted ? 'Complete (100%)' : `${completionPct}% Complete`}
                  </span>
                </div>
                <p className="text-xs text-[#6B4A35] mt-1">
                  {profileCompleted
                    ? 'Your personal profile & astrology biodata are complete and ready for consultations.'
                    : 'Complete your personal & astrology biodata for accurate Vedic Moon Sign and consultation guidance.'}
                </p>
              </div>
              <button
                type="button"
                data-testid="profile-modal-complete-btn"
                onClick={() => openFullAccountTab('profile')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{profileCompleted ? 'Edit Profile' : 'Complete Your Profile'}</span>
              </button>
            </div>

            <div className="w-full h-2 rounded-full bg-[#F5E2B8] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  profileCompleted ? 'bg-emerald-600' : 'bg-[#D97706]'
                }`}
                style={{ width: `${Math.max(4, Math.min(100, completionPct))}%` }}
              />
            </div>
          </div>

          {/* Account Information */}
          <div className="rounded-xl border border-[#F0E2C5] bg-white p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
              Account Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F3E8D2]">
                <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#A16207]" />
                  Customer Name
                </div>
                <div className="font-semibold text-[#3B180A] mt-1">{displayName}</div>
              </div>

              <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F3E8D2]">
                <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#A16207]" />
                  Mobile Number & Verification
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="font-semibold text-[#3B180A] tabular-nums">+91 {displayMobile}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      mobileVerified
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {mobileVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F3E8D2]">
                <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#A16207]" />
                  Email Address
                </div>
                <div className="font-semibold text-[#3B180A] mt-1 break-all">{displayEmail}</div>
              </div>

              <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F3E8D2]">
                <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#A16207]" />
                  Account Status
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span
                    className={`font-semibold ${
                      accountStatus === 'ACTIVE' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {accountStatus === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </span>
                  {birthCoords?.status === 'CALCULATED' && birthCoords.moonSignRashi && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#85420E]">
                      <Compass className="w-3 h-3" />
                      {birthCoords.moonSignRashi}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Astrology & Personal Biodata */}
          <div className="rounded-xl border border-[#F0E2C5] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
                Personal & Astrology Biodata
              </h3>
              <button
                type="button"
                data-testid="profile-modal-edit-btn"
                onClick={() => openFullAccountTab('profile')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B2B12] hover:text-[#4A1C0A] hover:underline cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Profile
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {biodataFields.map((field) => (
                <div
                  key={field.label}
                  className="p-2.5 rounded-lg bg-[#FFFDF8] border border-[#F3E8D2]"
                >
                  <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
                    <span className="text-[#A16207]">{field.icon}</span>
                    {field.label}
                  </div>
                  <div
                    className={`mt-1 text-xs font-medium truncate ${
                      field.value ? 'text-[#3B180A]' : 'text-neutral-400 italic'
                    }`}
                    title={field.value || 'Not added yet'}
                  >
                    {field.value || 'Not added yet'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Account Navigation & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0E2C5]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="profile-modal-open-account-btn"
                onClick={() => openFullAccountTab('profile')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFF6DF] hover:bg-[#FFEAB6] text-[#6B2B12] border border-[#E8C067] text-xs font-bold transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Full Customer Account</span>
              </button>
              <button
                type="button"
                onClick={() => openFullAccountTab('birth_chart')}
                className="px-3 py-2 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                Birth Details & Kundli
              </button>
              <button
                type="button"
                onClick={() => openFullAccountTab('addresses')}
                className="px-3 py-2 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                Saved Addresses
              </button>
            </div>

            <button
              type="button"
              data-testid="profile-modal-logout-btn"
              onClick={handleLogoutClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>

          {dataSource === 'dev-demo-sandbox' && (
            <p className="text-[11px] text-[#7A5B47] text-center">
              Development Preview Sandbox active (MongoDB Atlas IP allowlisting pending).
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
