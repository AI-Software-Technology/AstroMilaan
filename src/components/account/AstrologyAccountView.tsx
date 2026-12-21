import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AstroAccountSubTab } from '../../types';
import { ASTROLOGY_PACKAGES } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstrologyAccountView: React.FC = () => {
  const { 
    user, 
    currentTab,
    astroAccountSubTab, 
    setAstroAccountSubTab, 
    consultations, 
    astroOrders, 
    addWalletFunds,
    astrologers,
    startAstroTrial,
    showToast
  } = useApp();

  const [walletAmount, setWalletAmount] = useState('1000');

  React.useEffect(() => {
    if (currentTab === 'my_consultations') {
      setAstroAccountSubTab('consultations');
    }
  }, [currentTab, setAstroAccountSubTab]);

  const tabs: { id: AstroAccountSubTab; label: string; icon: string }[] = [
    { id: 'consultations', label: 'My Consultations', icon: '🔮' },
    { id: 'profile', label: 'Customer Profile', icon: '👤' },
    { id: 'birth_chart', label: 'Birth Details & Kundli', icon: '🪐' },
    { id: 'packages', label: 'Astrology Packages & Minutes', icon: '⏳' },
    { id: 'orders', label: 'Product Orders & Tracking', icon: '📦' },
    { id: 'wallet', label: 'Demo Wallet & Balance', icon: '💳' },
    { id: 'addresses', label: 'Saved Addresses', icon: '📍' },
    { id: 'preferences', label: 'Preferences & Privacy', icon: '🛡️' }
  ];

  const upcomingConsultations = consultations.filter(c => c.status === 'scheduled');
  const pastConsultations = consultations.filter(c => c.status === 'completed');

  return (
    <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)] py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Profile Summary Header */}
        <div className="bg-white rounded-2xl border border-amber-200/80 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#FFC43D] shadow-xs shrink-0">
              <ImageWithFallback
                src={user.avatarUrl}
                alt={`Profile photo of ${user.fullName}`}
                fallbackTitle={user.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900">
                  {user.fullName}
                </h1>
                <span className="text-[11px] font-bold text-[#85420E] bg-[#FFF6DF] border border-[#FFC43D]/50 px-2 py-0.5 rounded">
                  Astrology Member
                </span>
              </div>
              <p className="text-xs text-neutral-500">
                {user.email} · {user.phone}
              </p>
              <div className="flex items-center gap-2 text-xs text-neutral-600 pt-1">
                <span>Rashi: <strong>{user.birthDetails?.rashi || 'Simha (Leo)'}</strong></span>
                <span>·</span>
                <span>Nakshatra: <strong>{user.birthDetails?.nakshatra || 'Purva Phalguni'}</strong></span>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="bg-[#FAF8F5] border border-neutral-200 px-4 py-2.5 rounded-xl">
              <span className="text-neutral-500 block text-[10px] uppercase tracking-wider">Consultation Time</span>
              <span className="font-mono font-bold text-base text-[#85420E]">
                {user.astrologyConsultationMinutesRemaining} Mins Available
              </span>
            </div>
            <div className="bg-[#FAF8F5] border border-neutral-200 px-4 py-2.5 rounded-xl">
              <span className="text-neutral-500 block text-[10px] uppercase tracking-wider">Demo Wallet</span>
              <span className="font-mono font-bold text-base text-neutral-900">
                ₹{user.walletBalance.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Tabbed Navigation + Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Subtabs Menu */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-neutral-200/80 p-3 shadow-2xs space-y-1">
            {tabs.map(tab => {
              const isActive = astroAccountSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setAstroAccountSubTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer text-left ${
                    isActive
                      ? 'bg-[#FFF6DF] text-[#85420E] font-semibold border border-[#FFC43D]/40 shadow-2xs'
                      : 'text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <span className="text-base">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Panel */}
          <div className="lg:col-span-9 bg-white rounded-2xl border border-neutral-200/80 p-6 sm:p-8 shadow-2xs">
            
            {/* SUBTAB: MY CONSULTATIONS */}
            {astroAccountSubTab === 'consultations' && (
              <div className="space-y-8">
                <div>
                  <h3 className="font-serif text-xl font-medium text-neutral-900">
                    My Astrology Consultations
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    History of scheduled, upcoming, and completed chat and video sessions with certified scholars.
                  </p>
                </div>

                {/* Upcoming Appointments */}
                <div className="space-y-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Upcoming Scheduled Sessions ({upcomingConsultations.length})
                  </span>

                  {upcomingConsultations.length > 0 ? (
                    upcomingConsultations.map(cons => {
                      const astro = astrologers.find(a => a.id === cons.astrologerId) || astrologers[0];
                      return (
                        <div key={cons.id} className="p-5 rounded-xl border border-emerald-200 bg-emerald-50/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-emerald-200 bg-white">
                              <ImageWithFallback src={cons.astrologerPhoto} alt={`Portrait of ${cons.astrologerName}`} fallbackTitle={cons.astrologerName} className="w-14 h-14 object-cover" />
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <h4 className="font-serif text-base font-semibold text-neutral-900">{cons.astrologerName}</h4>
                                <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-emerald-200 text-emerald-900">SCHEDULED</span>
                              </div>
                              <p className="text-xs text-neutral-600">{cons.astrologerTitle} · {cons.type === 'video' ? '1-on-1 Video' : 'Private Chat'}</p>
                              <p className="text-xs text-neutral-800 font-medium">🗓 {cons.scheduledDate} at {cons.scheduledTimeSlot} ({cons.durationMinutes} mins)</p>
                            </div>
                          </div>

                          <button
                            onClick={() => startAstroTrial(astro, cons.type)}
                            className="px-4 py-2 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs self-stretch sm:self-auto text-center"
                          >
                            Launch Session (Demo) →
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-4 rounded-xl border border-neutral-200 text-center text-xs text-neutral-500">
                      No upcoming consultations scheduled right now.
                    </div>
                  )}
                </div>

                {/* Past Completed Consultations & Suggested Remedies */}
                <div className="space-y-4 pt-4 border-t border-neutral-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                    Completed Consultations & Remedies Log ({pastConsultations.length})
                  </span>

                  {pastConsultations.length > 0 ? (
                    pastConsultations.map(cons => (
                      <div key={cons.id} className="p-5 rounded-xl border border-neutral-200 bg-[#FAF8F5] space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-serif text-base font-semibold text-neutral-900">{cons.astrologerName}</h4>
                            <p className="text-xs text-neutral-500">{cons.astrologerTitle} · {cons.type === 'chat' ? 'Private Chat' : 'Video Call'}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-200 text-neutral-700">COMPLETED</span>
                        </div>

                        {cons.birthDetails && (
                          <div className="text-xs text-neutral-600 bg-white p-3 rounded-lg border border-neutral-100">
                            <strong>Query Topic:</strong> {cons.birthDetails.topic}
                          </div>
                        )}

                        {cons.summaryNotes && (
                          <div className="space-y-1">
                            <span className="text-xs font-semibold text-neutral-800">Astrological Summary Notes:</span>
                            <p className="text-xs text-neutral-700 italic bg-amber-50/50 p-3 rounded-lg border border-amber-200/60">
                              “{cons.summaryNotes}”
                            </p>
                          </div>
                        )}

                        {cons.remediesRecommended && cons.remediesRecommended.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <span className="text-xs font-semibold text-[#85420E]">Recommended Remedies:</span>
                            <ul className="text-xs text-neutral-700 space-y-1 list-disc list-inside">
                              {cons.remediesRecommended.map((rem, idx) => (
                                <li key={idx}>{rem}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-4 rounded-xl border border-neutral-200 text-center text-xs text-neutral-500">
                      No completed consultations logged yet.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SUBTAB: BIRTH DETAILS & KUNDLI */}
            {astroAccountSubTab === 'birth_chart' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-xl font-medium text-neutral-900">
                    Birth Details & Astronomical Chart Coordinates
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Your saved birth coordinates used automatically during astrologer consultations.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border border-neutral-200 bg-[#FAF8F5] space-y-1">
                    <span className="text-neutral-500 uppercase tracking-wider text-[10px]">Date of Birth</span>
                    <span className="font-mono text-sm font-semibold text-neutral-900 block">{user.birthDetails?.dob || '1995-08-24'}</span>
                  </div>
                  <div className="p-4 rounded-xl border border-neutral-200 bg-[#FAF8F5] space-y-1">
                    <span className="text-neutral-500 uppercase tracking-wider text-[10px]">Time of Birth</span>
                    <span className="font-mono text-sm font-semibold text-neutral-900 block">{user.birthDetails?.time || '06:45 AM'}</span>
                  </div>
                  <div className="p-4 rounded-xl border border-neutral-200 bg-[#FAF8F5] space-y-1">
                    <span className="text-neutral-500 uppercase tracking-wider text-[10px]">Place of Birth</span>
                    <span className="font-medium text-sm text-neutral-900 block">{user.birthDetails?.place || 'Mumbai, Maharashtra, India'}</span>
                  </div>
                  <div className="p-4 rounded-xl border border-neutral-200 bg-[#FAF8F5] space-y-1">
                    <span className="text-neutral-500 uppercase tracking-wider text-[10px]">Vedic Moon Sign (Rashi)</span>
                    <span className="font-medium text-sm text-[#85420E] block">{user.birthDetails?.rashi || 'Simha (Leo)'}</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-[#FFF6DF]/60 text-xs text-[#85420E] space-y-1">
                  <strong>Digital Kundli Integration:</strong>
                  <p className="leading-relaxed">Your charts are generated using standard Lahiri Ayanamsha (Chitra Paksha). Birth coordinates remain private to you and your consulting astrologer.</p>
                </div>
              </div>
            )}

            {/* SUBTAB: PACKAGES & MINUTES */}
            {astroAccountSubTab === 'packages' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-xl font-medium text-neutral-900">
                    Astrology Consultation Packages & Minutes
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Prepaid minutes strictly reserved for astrologer chat and video sessions.
                  </p>
                </div>

                <div className="p-5 rounded-xl border border-amber-200 bg-[#FFF6DF]/70 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">Current Active Balance</span>
                    <span className="font-mono text-2xl font-bold text-neutral-900 block mt-0.5">
                      {user.astrologyConsultationMinutesRemaining} Minutes
                    </span>
                    <span className="text-xs text-neutral-600">Package: {user.astrologyActivePackage || 'Welcome Consultation Bundle'}</span>
                  </div>
                  <button
                    onClick={() => {
                      showToast('Demo packages can be topped up via wallet.', 'info');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#FFC43D] text-[#29252A] text-xs font-semibold cursor-pointer shadow-2xs"
                  >
                    Recharge Minutes
                  </button>
                </div>

                <div className="space-y-3">
                  <h4 className="font-serif text-sm font-semibold text-neutral-900">Available Consultation Bundles</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {ASTROLOGY_PACKAGES.map(pkg => (
                      <div key={pkg.id} className="p-4 rounded-xl border border-neutral-200 bg-white space-y-2 text-xs">
                        <span className="font-semibold text-neutral-900 block truncate">{pkg.name}</span>
                        <div className="flex justify-between items-baseline">
                          <span className="font-mono text-lg font-bold text-[#85420E]">₹{pkg.price}</span>
                          <span className="text-neutral-500">{pkg.durationMinutes} Mins</span>
                        </div>
                        <p className="text-[11px] text-neutral-500">{pkg.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: ORDERS & TRACKING */}
            {astroAccountSubTab === 'orders' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-xl font-medium text-neutral-900">
                    Astrology Store Orders & Tracking
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Track packaging, Vedic energization status, and express courier dispatch.
                  </p>
                </div>

                {astroOrders.length > 0 ? (
                  <div className="space-y-4">
                    {astroOrders.map(order => (
                      <div key={order.id} className="p-5 rounded-xl border border-neutral-200 bg-[#FAF8F5] space-y-3 text-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-neutral-200">
                          <div>
                            <span className="font-mono font-bold text-sm text-neutral-900">#{order.id}</span>
                            <span className="text-neutral-500 block text-[11px]">Placed on {order.date} · Tracking: {order.trackingNumber}</span>
                          </div>
                          <span className="px-2.5 py-1 rounded bg-[#FFF6DF] text-[#85420E] font-bold self-start sm:self-auto">
                            {order.status.toUpperCase()} (ENERGIZED)
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {order.items.map(it => (
                            <div key={it.id} className="flex justify-between items-center text-neutral-800">
                              <span>{it.quantity}x {it.product.name} {it.selectedOption ? `(${it.selectedOption})` : ''}</span>
                              <span className="font-mono">₹{(it.product.price * it.quantity).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-neutral-200 flex justify-between items-center text-neutral-700">
                          <span>Recipient: {order.recipientName} ({order.deliveryAddress})</span>
                          <span className="font-mono font-bold text-neutral-900">Total: ₹{order.totalAmount.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center border border-neutral-200 rounded-xl space-y-2">
                    <p className="text-xs text-neutral-500">No Astrology store orders placed yet.</p>
                  </div>
                )}
              </div>
            )}

            {/* SUBTAB: WALLET */}
            {astroAccountSubTab === 'wallet' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-xl font-medium text-neutral-900">Demo Wallet & Funds</h3>
                  <p className="text-xs text-neutral-500 mt-0.5">Manage simulated funds for consultation bookings and sacred items.</p>
                </div>

                <div className="p-6 rounded-xl border border-amber-200 bg-[#FFF6DF]/60 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-neutral-500 block">Available Balance</span>
                    <span className="font-mono text-3xl font-bold text-neutral-900">₹{user.walletBalance.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={walletAmount}
                      onChange={e => setWalletAmount(e.target.value)}
                      className="w-24 px-3 py-2 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 font-mono"
                    />
                    <button
                      onClick={() => addWalletFunds(Number(walletAmount) || 1000)}
                      className="px-4 py-2 rounded-lg bg-[#FFC43D] text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs"
                    >
                      + Add Funds (Demo)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SUBTAB: PROFILE */}
            {astroAccountSubTab === 'profile' && (
              <div className="space-y-4 text-xs">
                <h3 className="font-serif text-xl font-medium text-neutral-900">Astrology Customer Profile</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div><strong>Full Name:</strong> {user.fullName}</div>
                  <div><strong>Email:</strong> {user.email}</div>
                  <div><strong>Phone:</strong> {user.phone}</div>
                  <div><strong>City:</strong> {user.city}</div>
                </div>
              </div>
            )}

            {/* SUBTAB: ADDRESSES */}
            {astroAccountSubTab === 'addresses' && (
              <div className="space-y-4 text-xs">
                <h3 className="font-serif text-xl font-medium text-neutral-900">Saved Delivery Addresses</h3>
                <div className="space-y-2">
                  {user.savedAddresses.map(addr => (
                    <div key={addr.id} className="p-3 border rounded-lg bg-neutral-50">
                      <strong>{addr.name}</strong>: {addr.street}, {addr.city} {addr.postalCode}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUBTAB: PREFERENCES */}
            {astroAccountSubTab === 'preferences' && (
              <div className="space-y-4 text-xs">
                <h3 className="font-serif text-xl font-medium text-neutral-900">Privacy & Notification Preferences</h3>
                <p className="text-neutral-600">All consultations are strictly encrypted and anonymized during demo sessions.</p>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
};
