import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AccountSubTab } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const MyAccountView: React.FC = () => {
  const { 
    user, 
    accountSubTab, 
    setAccountSubTab, 
    profiles, 
    setSelectedProfile,
    setIsEditProfileOpen,
    setIsVerificationModalOpen,
    setIsMembershipModalOpen,
    setIsCallingPackageModalOpen,
    callLogs,
    orders,
    addWalletFunds,
    showToast,
    logout,
    switchRole,
    setCurrentTab
  } = useApp();

  const [walletAddAmount, setWalletAddAmount] = useState('1000');

  const tabs: { id: AccountSubTab; label: string; icon: string }[] = [
    { id: 'profile', label: 'Customer Profile', icon: '👤' },
    { id: 'preferences', label: 'Partner Preferences', icon: '💍' },
    { id: 'verification', label: 'Verification Journey', icon: '🛡️' },
    { id: 'connections', label: 'Connections & Requests', icon: '💌' },
    { id: 'calls', label: 'Call & Message Logs', icon: '📞' },
    { id: 'memberships', label: 'Connection Memberships', icon: '⭐' },
    { id: 'calling_packages', label: 'Partner Calling Minutes', icon: '🎙️' },
    { id: 'orders', label: 'Orders & Tracking', icon: '📦' },
    { id: 'wallet', label: 'Demo Wallet & Funds', icon: '💳' },
    { id: 'addresses', label: 'Saved Addresses', icon: '📍' },
    { id: 'privacy', label: 'Privacy & Block List', icon: '🔒' }
  ];

  // Matrimonial stats
  const acceptedConnections = profiles.filter(p => p.connectionStatus === 'accepted');
  const requestsSent = profiles.filter(p => p.connectionStatus === 'request_sent');
  const requestsReceived = profiles.filter(p => p.connectionStatus === 'request_received');
  const shortlisted = profiles.filter(p => p.isShortlisted);

  return (
    <div className="w-full bg-[#FAF9F8] min-h-[calc(100vh-140px)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        
        {/* User Profile Header Card */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 p-6 sm:p-8 mb-8 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <ImageWithFallback
              src={user.avatarUrl}
              alt={`Profile photo of ${user.fullName}`}
              fallbackTitle={user.fullName}
              className="w-20 h-20 rounded-full object-cover border-2 border-neutral-200 shadow-xs shrink-0"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
                  {user.fullName}
                </h1>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-rose-50 text-[#BB0647] font-semibold border border-rose-200/60">
                  {user.connectionMembership.tier}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                <span>{user.city}</span>
                <span>·</span>
                <span>{user.email}</span>
                <span>·</span>
                <span>{user.phone}</span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar & Role Switcher */}
          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-center min-w-24">
                <span className="text-neutral-500 text-[10px] uppercase font-bold block">Requests Left</span>
                <span className="font-mono text-base font-bold text-[#BB0647]">
                  {user.connectionMembership.requestAllowance - user.connectionMembership.requestsUsed}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-center min-w-24">
                <span className="text-neutral-500 text-[10px] uppercase font-bold block">Calling Minutes</span>
                <span className="font-mono text-base font-bold text-neutral-800">
                  {user.partnerCallingMinutesRemaining} Mins
                </span>
              </div>

              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-center min-w-24">
                <span className="text-neutral-500 text-[10px] uppercase font-bold block">Demo Wallet</span>
                <span className="font-mono text-base font-bold text-emerald-700">
                  ₹{user.walletBalance.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Role switch & logout button */}
            <div className="flex items-center gap-2 pt-1 sm:pt-0 sm:border-l sm:border-neutral-200 sm:pl-4">
              <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-lg">
                {(['member', 'astrologer', 'admin'] as const).map(r => (
                  <button
                    key={r}
                    onClick={() => switchRole(r)}
                    className={`px-2 py-1 rounded text-[11px] capitalize font-medium transition-colors cursor-pointer ${
                      user.role === r 
                        ? 'bg-white shadow-2xs font-bold text-neutral-900' 
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                onClick={logout}
                className="px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 font-semibold text-xs transition-colors cursor-pointer"
                title="Log out and clear session"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* 2-Column Layout: Sidebar Navigation + Sub-Tab View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Sub-Tabs Navigation Sidebar */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-neutral-200/80 p-2 space-y-1 shadow-2xs">
            {tabs.map(t => {
              const isActive = accountSubTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setAccountSubTab(t.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium text-left transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-[#FCE5ED] text-[#BB0647] font-semibold' 
                      : 'text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <span className="text-sm shrink-0">{t.icon}</span>
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-Tab View Container */}
          <div className="lg:col-span-9 bg-white rounded-2xl border border-neutral-200/80 p-6 sm:p-8 shadow-2xs min-h-[500px]">
            
            {/* SUBTAB: CUSTOMER PROFILE */}
            {accountSubTab === 'profile' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center pb-4 border-b border-neutral-100">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-neutral-900">Personal & Account Information</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">Manage your authenticated account details and matrimonial profile readiness.</p>
                  </div>
                  <button
                    onClick={() => setIsEditProfileOpen(true)}
                    className="px-4 py-2 rounded-lg bg-[#E90058] text-white text-xs font-semibold hover:bg-[#BB0647] cursor-pointer"
                  >
                    Edit Profile
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-1">
                    <span className="text-neutral-500 font-medium">Full Name</span>
                    <p className="font-semibold text-neutral-900 text-sm">{user.fullName}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-neutral-500 font-medium">Email Address</span>
                    <p className="font-semibold text-neutral-900 text-sm">{user.email}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-neutral-500 font-medium">Mobile Phone</span>
                    <p className="font-semibold text-neutral-900 text-sm">{user.phone}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-neutral-500 font-medium">City & Country</span>
                    <p className="font-semibold text-neutral-900 text-sm">{user.city}, {user.country}</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-neutral-800">Profile Readiness Index:</span>
                    <span className="font-mono font-bold text-[#BB0647]">{user.matrimonialProfileCompletedPercent}%</span>
                  </div>
                  <div className="w-full bg-neutral-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-[#E90058] h-full rounded-full" style={{ width: `${user.matrimonialProfileCompletedPercent}%` }} />
                  </div>
                  <p className="text-[11px] text-neutral-500">Profiles with over 80% completeness receive 3x higher match interactions.</p>
                </div>
              </div>
            )}

            {/* SUBTAB: PARTNER PREFERENCES */}
            {accountSubTab === 'preferences' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center pb-4 border-b border-neutral-100">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-neutral-900">Partner Matching Preferences</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">Define criteria for automated compatibility scoring across matrimonial listings.</p>
                  </div>
                  <button
                    onClick={() => setIsEditProfileOpen(true)}
                    className="px-4 py-2 rounded-lg border border-neutral-300 text-xs font-medium hover:bg-neutral-50 cursor-pointer"
                  >
                    Update Criteria
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-1">
                    <span className="text-neutral-500 font-medium">Preferred Age Range</span>
                    <p className="font-semibold text-neutral-900">{user.partnerPreferences.ageRange[0]} to {user.partnerPreferences.ageRange[1]} years</p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-1">
                    <span className="text-neutral-500 font-medium">Preferred Height Range</span>
                    <p className="font-semibold text-neutral-900">{user.partnerPreferences.heightRange[0]} to {user.partnerPreferences.heightRange[1]}</p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-1">
                    <span className="text-neutral-500 font-medium">Dietary Habits</span>
                    <p className="font-semibold text-neutral-900">{user.partnerPreferences.diet.join(', ')}</p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-1">
                    <span className="text-neutral-500 font-medium">Manglik Alignment</span>
                    <p className="font-semibold text-neutral-900">{user.partnerPreferences.manglik}</p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-1 sm:col-span-2">
                    <span className="text-neutral-500 font-medium">Preferred Target Cities</span>
                    <p className="font-semibold text-neutral-900">{user.partnerPreferences.locations.join(', ')}</p>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: VERIFICATION */}
            {accountSubTab === 'verification' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-neutral-100">
                  <h3 className="font-serif text-xl font-medium text-neutral-900">Identity Verification Status</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">Review your simulated trust verification submission.</p>
                </div>

                <div className="p-5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-800">Current Verification Status:</span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                      Demo: Pending Review
                    </span>
                  </div>

                  <div className="text-xs text-neutral-600 space-y-1.5 pt-2 border-t border-neutral-200">
                    <p><strong>Issuing Country:</strong> {user.identityVerification.issuingCountry || 'India'}</p>
                    <p><strong>Document Standard:</strong> {user.identityVerification.documentType || 'Aadhaar (Simulated)'}</p>
                    <p><strong>Submission Date:</strong> {user.identityVerification.submittedAt || '2026-10-15'}</p>
                    <p><strong>System Note:</strong> {user.identityVerification.notes}</p>
                  </div>

                  <button
                    onClick={() => setIsVerificationModalOpen(true)}
                    className="w-full py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Re-Run Verification Journey Demo
                  </button>
                </div>
              </div>
            )}

            {/* SUBTAB: CONNECTIONS */}
            {accountSubTab === 'connections' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-neutral-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-neutral-900">Connections & Requests</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">Manage your accepted partners, pending requests, and shortlist.</p>
                  </div>
                  <span className="text-xs font-semibold text-[#BB0647]">
                    {acceptedConnections.length} Accepted Connections
                  </span>
                </div>

                {/* Accepted Connections */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
                    Accepted Connections (Chat & Calling Enabled)
                  </h4>
                  {acceptedConnections.length > 0 ? (
                    acceptedConnections.map(p => (
                      <div key={p.id} className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <ImageWithFallback src={p.photoUrl} alt={`Portrait of ${p.name}`} fallbackTitle={p.name} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                          <div>
                            <h5 className="font-serif text-sm font-semibold text-neutral-900">{p.name}</h5>
                            <p className="text-xs text-neutral-600">{p.occupation} · {p.location.split(',')[0]}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setSelectedProfile(p)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#E90058] text-white text-xs font-medium cursor-pointer"
                        >
                          Open Profile
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-neutral-500">No accepted connections yet.</p>
                  )}
                </div>

                {/* Shortlisted */}
                <div className="space-y-3 pt-4 border-t border-neutral-100">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
                    Shortlisted Matches ({shortlisted.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {shortlisted.map(p => (
                      <div key={p.id} className="p-3 rounded-lg border border-neutral-200 bg-neutral-50 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <ImageWithFallback src={p.photoUrl} alt={`Portrait of ${p.name}`} fallbackTitle={p.name} className="w-10 h-10 rounded-md object-cover shrink-0" />
                          <div>
                            <span className="text-xs font-semibold text-neutral-900 block">{p.name}</span>
                            <span className="text-[11px] text-neutral-500">{p.age} yrs · {p.location.split(',')[0]}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => setSelectedProfile(p)}
                          className="text-xs text-[#BB0647] font-medium hover:underline cursor-pointer"
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: CALLS & MESSAGES */}
            {accountSubTab === 'calls' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-neutral-100">
                  <h3 className="font-serif text-xl font-medium text-neutral-900">Partner Voice & Video Call History</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">Review encrypted calling records and introductory trial session logs.</p>
                </div>

                <div className="space-y-3">
                  {callLogs.map(log => (
                    <div key={log.id} className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 flex items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-3">
                        <ImageWithFallback src={log.profilePhoto} alt={`Portrait of ${log.profileName}`} fallbackTitle={log.profileName} className="w-10 h-10 rounded-full object-cover shrink-0" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-neutral-900">{log.profileName}</span>
                            <span className="px-2 py-0.5 rounded bg-neutral-200 text-neutral-800 text-[10px] uppercase font-bold">
                              {log.callType}
                            </span>
                          </div>
                          <p className="text-neutral-500 text-[11px]">{log.timestamp} · {log.direction === 'outgoing' ? 'Outgoing Call' : log.direction === 'incoming' ? 'Incoming Call' : 'Missed Call'}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-mono font-semibold text-neutral-900 block">
                          {Math.floor(log.durationSeconds / 60)}m {log.durationSeconds % 60}s
                        </span>
                        <span className="text-[10px] text-neutral-500">2-Min Free Trial Demo</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUBTAB: MEMBERSHIPS */}
            {accountSubTab === 'memberships' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center pb-4 border-b border-neutral-100">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-neutral-900">Connection Memberships</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">Connection requests for partner contact unlocks (strictly separate from Calling Plans).</p>
                  </div>
                  <button
                    onClick={() => setIsMembershipModalOpen(true)}
                    className="px-4 py-2 rounded-lg bg-[#E90058] text-white text-xs font-semibold hover:bg-[#BB0647] cursor-pointer"
                  >
                    Upgrade Tier (Demo)
                  </button>
                </div>

                <div className="p-5 rounded-xl border border-rose-200 bg-[#FCE5ED]/30 space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-bold text-[#BB0647]">Current Active Plan</span>
                      <h4 className="font-serif text-2xl font-medium text-neutral-900 mt-0.5">{user.connectionMembership.tier}</h4>
                    </div>
                    <span className="font-mono text-xl font-bold text-neutral-900">₹{user.connectionMembership.price}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs pt-2 border-t border-rose-200/60">
                    <div>
                      <span className="text-neutral-500">Used Requests:</span>
                      <p className="font-mono font-bold text-neutral-900">{user.connectionMembership.requestsUsed} of {user.connectionMembership.requestAllowance}</p>
                    </div>
                    <div>
                      <span className="text-neutral-500">Validity Expiration:</span>
                      <p className="font-mono font-bold text-neutral-900">{user.connectionMembership.expiresAt}</p>
                    </div>
                  </div>

                  <div className="pt-2 text-xs text-neutral-700">
                    <span className="font-semibold block mb-1">Included Tier Privileges:</span>
                    <ul className="space-y-1 list-disc list-inside text-neutral-600">
                      {user.connectionMembership.benefits.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: CALLING PACKAGES */}
            {accountSubTab === 'calling_packages' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center pb-4 border-b border-neutral-100">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-neutral-900">Partner Voice & Video Minutes</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">Encrypted calling minutes dedicated to conversations with accepted partners.</p>
                  </div>
                  <button
                    onClick={() => setIsCallingPackageModalOpen(true)}
                    className="px-4 py-2 rounded-lg bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
                  >
                    Recharge Minutes (Demo)
                  </button>
                </div>

                <div className="p-5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs text-neutral-500 font-medium">Available Calling Balance</span>
                      <h4 className="font-mono text-3xl font-bold text-neutral-900 mt-1">{user.partnerCallingMinutesRemaining} Minutes</h4>
                    </div>
                    <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 font-medium">
                      Active
                    </span>
                  </div>

                  <p className="text-xs text-neutral-600 leading-relaxed pt-2 border-t border-neutral-200">
                    Calls include a 2-minute free trial demo per conversation. When the trial elapses, additional conversation duration draws from this dedicated calling minute balance.
                  </p>
                </div>
              </div>
            )}


            {/* SUBTAB: ORDERS & TRACKING */}
            {accountSubTab === 'orders' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-neutral-100">
                  <h3 className="font-serif text-xl font-medium text-neutral-900">Store Orders & Tracking</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">Dispatches from the Partner Gifts Store and Astrology Products Store.</p>
                </div>

                <div className="space-y-4">
                  {orders.map(order => (
                    <div key={order.id} className="p-5 rounded-xl border border-neutral-200 bg-neutral-50 text-xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-200">
                        <div>
                          <span className="font-mono font-bold text-neutral-900 text-sm">Order #{order.id}</span>
                          <span className="text-neutral-500 block text-[11px]">{order.date} · {order.storeType === 'gifts' ? 'Partner Gifts' : order.storeType === 'astrology' ? 'Astrology Artifacts' : 'Mixed Order'}</span>
                        </div>
                        <div className="text-right">
                          <span className="px-2.5 py-1 rounded bg-rose-50 border border-rose-200 text-[#BB0647] font-semibold text-[11px]">
                            {order.status} (Demo)
                          </span>
                          <span className="block font-mono text-[10px] text-neutral-500 mt-0.5">{order.trackingNumber}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {order.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-neutral-700">
                            <span>{it.quantity}x {it.product.name}</span>
                            <span className="font-mono">₹{(it.product.price * it.quantity).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-neutral-200 flex justify-between text-neutral-600">
                        <span>Recipient: {order.recipientName}</span>
                        <span className="font-mono font-bold text-neutral-900">Total: ₹{order.totalAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUBTAB: WALLET & FUNDS */}
            {accountSubTab === 'wallet' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-neutral-100">
                  <h3 className="font-serif text-xl font-medium text-neutral-900">Demo Customer Wallet</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">Simulated prepaid balance for astrologer consultations and gift orders.</p>
                </div>

                <div className="p-6 rounded-xl border border-neutral-200 bg-neutral-900 text-white space-y-4">
                  <div>
                    <span className="text-xs text-neutral-400 font-medium">Current Balance</span>
                    <h4 className="font-mono text-3xl font-bold mt-1">₹{user.walletBalance.toLocaleString()}</h4>
                  </div>

                  <div className="pt-4 border-t border-neutral-800 space-y-3">
                    <span className="text-xs font-semibold text-neutral-300 block">Add Demo Balance:</span>
                    <div className="flex items-center gap-2">
                      {['500', '1000', '2500'].map(amt => (
                        <button
                          key={amt}
                          onClick={() => addWalletFunds(Number(amt))}
                          className="px-3.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-mono font-semibold transition-colors cursor-pointer"
                        >
                          + ₹{amt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: ADDRESSES */}
            {accountSubTab === 'addresses' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-neutral-100">
                  <h3 className="font-serif text-xl font-medium text-neutral-900">Saved Delivery Addresses</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">Manage delivery locations for partner gift boxes and astrology items.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  {user.savedAddresses.map(addr => (
                    <div key={addr.id} className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 space-y-2">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-neutral-900">{addr.name}</span>
                        {addr.isDefault && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-200 font-semibold text-neutral-700">Default</span>
                        )}
                      </div>
                      <p className="text-neutral-600 leading-relaxed">{addr.street}, {addr.city} - {addr.postalCode}</p>
                      <p className="text-neutral-500">Phone: {addr.phone}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUBTAB: PRIVACY & BLOCK LIST */}
            {accountSubTab === 'privacy' && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-neutral-100">
                  <h3 className="font-serif text-xl font-medium text-neutral-900">Privacy & Profile Security</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">Control profile discovery visibility and review blocked contacts.</p>
                </div>

                <div className="space-y-4 text-xs">
                  <label className="flex items-center justify-between p-4 rounded-xl border border-neutral-200 bg-neutral-50 cursor-pointer">
                    <div>
                      <span className="font-semibold text-neutral-900 block">Show Profile in Search Directory</span>
                      <p className="text-[11px] text-neutral-500">Allows compatible members to discover and send connection requests.</p>
                    </div>
                    <input type="checkbox" defaultChecked className="text-[#BB0647] w-4 h-4" />
                  </label>

                  <label className="flex items-center justify-between p-4 rounded-xl border border-neutral-200 bg-neutral-50 cursor-pointer">
                    <div>
                      <span className="font-semibold text-neutral-900 block">Hide Contact Numbers until Mutual Accept</span>
                      <p className="text-[11px] text-neutral-500">Ensures phone and email remain masked during initial discovery.</p>
                    </div>
                    <input type="checkbox" defaultChecked disabled className="text-[#BB0647] w-4 h-4" />
                  </label>

                  <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50">
                    <span className="font-semibold text-neutral-900 block mb-1">Blocked Members (Demo List)</span>
                    <p className="text-neutral-500 text-[11px]">Zero blocked profiles currently in active list.</p>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};
