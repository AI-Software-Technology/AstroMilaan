import React, { useEffect, useState } from 'react';
import { MapPin, Plus, CheckCircle2, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAstrologyAuth } from '../../context/AstrologyAuthContext';
import {
  astrologyCustomerApi,
  type AstrologySavedAddress,
} from '../../services/astrologyCustomerApi';

function formatSavedAddress(addr: AstrologySavedAddress): string {
  return [
    addr.houseFlatBuilding,
    addr.streetArea,
    addr.landmark ? `Near ${addr.landmark}` : '',
    addr.city,
    addr.state,
    addr.pinCode,
    addr.country,
  ]
    .filter(Boolean)
    .join(', ');
}

export const AstroCheckoutModal: React.FC = () => {
  const {
    isAstroCheckoutOpen,
    setIsAstroCheckoutOpen,
    astroCart,
    astroCartTotal,
    clearAstroCart,
    placeAstroOrder,
    setCurrentTab,
    setAstroAccountSubTab,
    showToast,
  } = useApp();

  const {
    customer: astroCustomer,
    isAuthenticated: isAstroCustomerAuthenticated,
    openAuthModal: openAstroAuthModal,
  } = useAstrologyAuth();

  const [savedAddresses, setSavedAddresses] = useState<AstrologySavedAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');

  // New / manual address fields
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [houseFlatBuilding, setHouseFlatBuilding] = useState('');
  const [streetArea, setStreetArea] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [country, setCountry] = useState('India');
  const [addressType, setAddressType] = useState<'Home' | 'Office' | 'Other'>('Home');
  const [saveToAccount, setSaveToAccount] = useState(true);
  const [energizationNote, setEnergizationNote] = useState('');

  const [isSuccess, setIsSuccess] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState('');
  const [confirmedAddressText, setConfirmedAddressText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasServerCustomerSession = Boolean(isAstroCustomerAuthenticated && astroCustomer);

  useEffect(() => {
    if (!isAstroCheckoutOpen) return;
    setErrorMsg(null);
    setRecipientName(astroCustomer?.full_name || '');
    setPhone((astroCustomer?.mobile_number || '').replace(/\D/g, '').slice(-10));
    setCity(astroCustomer?.city || '');
    setState(astroCustomer?.state || '');
    setCountry(astroCustomer?.country || 'India');

    if (!hasServerCustomerSession) {
      setSavedAddresses([]);
      setSelectedAddressId('new');
      return;
    }

    let active = true;
    setLoadingAddresses(true);
    astrologyCustomerApi
      .getAddresses()
      .then((res) => {
        if (!active) return;
        const list = res.addresses || [];
        setSavedAddresses(list);
        if (list.length > 0) {
          const defaultAddr = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(defaultAddr.id);
        } else {
          setSelectedAddressId('new');
        }
      })
      .catch(() => {
        if (!active) return;
        setSavedAddresses([]);
        setSelectedAddressId('new');
      })
      .finally(() => {
        if (active) setLoadingAddresses(false);
      });

    return () => {
      active = false;
    };
  }, [
    isAstroCheckoutOpen,
    hasServerCustomerSession,
    astroCustomer?.full_name,
    astroCustomer?.mobile_number,
    astroCustomer?.city,
    astroCustomer?.state,
    astroCustomer?.country,
  ]);

  if (!isAstroCheckoutOpen) return null;

  const isFreeShipping = astroCartTotal >= 2500;
  const shippingFee = isFreeShipping ? 0 : 200;
  const tax = Math.round(astroCartTotal * 0.03);
  const total = astroCartTotal + shippingFee + tax;

  const selectedSaved =
    selectedAddressId !== 'new'
      ? savedAddresses.find((a) => a.id === selectedAddressId) || null
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (astroCart.length === 0 || isSubmitting) return;
    setErrorMsg(null);

    if (!hasServerCustomerSession) {
      setErrorMsg('Please log in to your Astrology Customer account to place an Astrology Store order.');
      openAstroAuthModal('login');
      return;
    }

    setIsSubmitting(true);
    try {
      let finalRecipientName = recipientName.trim();
      let finalPhone = phone.trim();
      let finalAddressLine = '';
      let finalDeliveryAddressId: string | undefined = undefined;

      if (selectedSaved) {
        finalRecipientName = selectedSaved.fullName;
        finalPhone = selectedSaved.mobile;
        finalAddressLine = formatSavedAddress(selectedSaved);
        finalDeliveryAddressId = selectedSaved.id;
      } else {
        if (finalRecipientName.length < 2) {
          setErrorMsg('Please enter the recipient full name.');
          return;
        }
        if (!/^[6-9]\d{9}$/.test(finalPhone.replace(/\D/g, '').slice(-10))) {
          setErrorMsg('Please enter a valid 10-digit mobile number.');
          return;
        }
        if (!houseFlatBuilding.trim() || !streetArea.trim() || !city.trim() || !state.trim() || !pinCode.trim()) {
          setErrorMsg('Please fill in all required delivery address fields.');
          return;
        }

        finalAddressLine = [
          houseFlatBuilding.trim(),
          streetArea.trim(),
          landmark.trim() ? `Near ${landmark.trim()}` : '',
          city.trim(),
          state.trim(),
          pinCode.trim(),
          country.trim() || 'India',
        ]
          .filter(Boolean)
          .join(', ');

        if (saveToAccount) {
          try {
            const addrRes = await astrologyCustomerApi.addAddress({
              fullName: finalRecipientName,
              mobile: finalPhone.replace(/\D/g, '').slice(-10),
              houseFlatBuilding: houseFlatBuilding.trim(),
              streetArea: streetArea.trim(),
              landmark: landmark.trim() || undefined,
              country: country.trim() || 'India',
              state: state.trim(),
              city: city.trim(),
              pinCode: pinCode.trim(),
              addressType,
              isDefault: savedAddresses.length === 0,
            });
            finalDeliveryAddressId = addrRes.address.id;
            setSavedAddresses(addrRes.addresses);
          } catch (addrErr: unknown) {
            showToast(
              addrErr instanceof Error
                ? addrErr.message
                : 'Address could not be saved, proceeding with order.',
              'warning'
            );
          }
        }
      }

      try {
        const res = await astrologyCustomerApi.createAstrologyOrder({
          items: astroCart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
            selectedOption: c.selectedOption,
          })),
          deliveryAddressId: finalDeliveryAddressId,
          recipientName: finalRecipientName,
          recipientPhone: finalPhone,
          deliveryAddress: finalAddressLine,
        });
        clearAstroCart();
        setConfirmedOrderId(res.order.id);
        setConfirmedAddressText(finalAddressLine);
        setIsSuccess(true);
      } catch (serverErr: unknown) {
        setErrorMsg(
          serverErr instanceof Error && serverErr.message
            ? serverErr.message
            : 'Unable to place your Astrology Store order right now. Please try again.'
        );
        return;
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    setIsAstroCheckoutOpen(false);
    setIsSuccess(false);
    setIsSubmitting(false);
    setAstroAccountSubTab('orders');
    setCurrentTab('astro_account');
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      onClick={() => setIsAstroCheckoutOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        data-testid="astro-checkout-modal"
        className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto border border-amber-200 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {!isSuccess ? (
          <div>
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-neutral-200 bg-[#FFFDF9] flex items-center justify-between sticky top-0 z-10">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">
                  ASTRO MILAAN Store Checkout
                </span>
                <h3 className="font-serif text-xl font-bold text-[#3B180A]">
                  Delivery Address & Order Summary
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAstroCheckoutOpen(false)}
                aria-label="Close checkout"
                className="text-neutral-400 hover:text-neutral-700 text-sm cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
              {errorMsg && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              {/* Saved Addresses Selector for Authenticated Customers */}
              {hasServerCustomerSession && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#3B180A] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#85420E]" />
                      Select Delivery Address
                    </span>
                    {savedAddresses.length > 0 && (
                      <button
                        type="button"
                        data-testid="checkout-use-new-address-btn"
                        onClick={() => setSelectedAddressId('new')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#85420E] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add / Use New Address
                      </button>
                    )}
                  </div>

                  {loadingAddresses ? (
                    <div className="p-3 rounded-xl border border-neutral-200 text-xs text-neutral-500">
                      Loading your saved delivery addresses...
                    </div>
                  ) : savedAddresses.length > 0 ? (
                    <div className="space-y-2" data-testid="checkout-saved-addresses">
                      {savedAddresses.map((addr) => {
                        const isPicked = selectedAddressId === addr.id;
                        return (
                          <label
                            key={addr.id}
                            data-testid={`checkout-address-option-${addr.id}`}
                            className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors text-xs ${
                              isPicked
                                ? 'border-[#6B2B12] bg-[#FFF8E6]'
                                : 'border-neutral-200 bg-white hover:border-[#E8C067]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="savedDeliveryAddress"
                              checked={isPicked}
                              onChange={() => setSelectedAddressId(addr.id)}
                              className="mt-0.5 accent-[#6B2B12]"
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#3B180A]">{addr.fullName}</span>
                                <span className="px-1.5 py-0.5 rounded bg-neutral-100 text-[10px] font-semibold text-neutral-700">
                                  {addr.addressType}
                                </span>
                                {addr.isDefault && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                    <Star className="w-2.5 h-2.5 fill-emerald-600" /> Default
                                  </span>
                                )}
                              </div>
                              <p className="text-[#6B4A35] leading-relaxed">{formatSavedAddress(addr)}</p>
                              <p className="text-[11px] text-[#7A5B47] tabular-nums">Mobile: +91 {addr.mobile}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              )}

              {/* Manual / New Delivery Address Fields */}
              {selectedAddressId === 'new' && (
                <div className="space-y-3 p-4 rounded-xl bg-[#FFFDF8] border border-[#F0E2C5] text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#3B180A]">New Delivery Address</span>
                    {savedAddresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedAddressId(savedAddresses[0].id)}
                        className="text-[11px] font-semibold text-[#85420E] hover:underline cursor-pointer"
                      >
                        Use Saved Address
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        placeholder="10-digit mobile"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-[#3B180A] mb-1">House / Flat / Building *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Flat 402, Surya Residency"
                        value={houseFlatBuilding}
                        onChange={(e) => setHouseFlatBuilding(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-[#3B180A] mb-1">Street / Area *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Malviya Nagar Main Road"
                        value={streetArea}
                        onChange={(e) => setStreetArea(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">Landmark</label>
                      <input
                        type="text"
                        placeholder="Optional"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">City *</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">State *</label>
                      <input
                        type="text"
                        required
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">PIN Code *</label>
                      <input
                        type="text"
                        required
                        maxLength={10}
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value.trim())}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">Country *</label>
                      <input
                        type="text"
                        required
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3B180A] mb-1">Address Type</label>
                      <select
                        value={addressType}
                        onChange={(e) => setAddressType(e.target.value as 'Home' | 'Office' | 'Other')}
                        className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                      >
                        <option value="Home">Home</option>
                        <option value="Office">Office</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  {hasServerCustomerSession && (
                    <label className="inline-flex items-center gap-2 pt-1 cursor-pointer text-[#3B180A] font-medium">
                      <input
                        type="checkbox"
                        checked={saveToAccount}
                        onChange={(e) => setSaveToAccount(e.target.checked)}
                        className="rounded accent-[#6B2B12]"
                      />
                      <span>Save this address to my Saved Addresses</span>
                    </label>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-800">
                  Vedic Energization & Sankalpa Note (Optional)
                </label>
                <input
                  type="text"
                  value={energizationNote}
                  onChange={(e) => setEnergizationNote(e.target.value)}
                  placeholder="e.g., Include Gotra or name on energization card"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs text-neutral-900"
                />
              </div>

              {/* Order Breakdown */}
              <div className="pt-3 border-t border-neutral-200 text-xs space-y-1 text-neutral-600">
                <div className="flex justify-between">
                  <span>Cart Items ({astroCart.length}):</span>
                  <span className="font-mono text-neutral-900">₹{astroCartTotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Insured Express Shipping:</span>
                  <span className="font-mono text-neutral-900">
                    {isFreeShipping ? 'FREE' : `₹${shippingFee}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GST & Energization Protocol (3%):</span>
                  <span className="font-mono text-neutral-900">₹{tax.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-neutral-200 text-sm font-semibold text-neutral-900">
                  <span>Total Amount:</span>
                  <span className="font-mono text-lg font-bold">₹{total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  data-testid="confirm-checkout-order-btn"
                  disabled={isSubmitting || astroCart.length === 0}
                  className={`w-full py-3 rounded-xl text-xs font-bold cursor-pointer shadow-xs text-center transition-colors ${
                    isSubmitting || astroCart.length === 0
                      ? 'bg-neutral-300 text-neutral-500 cursor-not-allowed'
                      : 'bg-[#6B2B12] hover:bg-[#54200C] text-white'
                  }`}
                >
                  {isSubmitting
                    ? 'Placing Order...'
                    : `Confirm & Place Order (₹${total.toLocaleString('en-IN')})`}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-8 text-center space-y-4" data-testid="checkout-order-success">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E]">
                Order Confirmed
              </span>
              <h3 className="font-serif text-2xl font-bold text-[#3B180A]">
                Thank You for Your Order!
              </h3>
              <p className="text-xs font-mono font-bold text-neutral-700">
                Order ID: #{confirmedOrderId}
              </p>
            </div>
            <p className="text-xs text-neutral-600 max-w-sm mx-auto leading-relaxed">
              Your items are scheduled for Vedic energization and insured delivery to{' '}
              <strong>{confirmedAddressText}</strong>.
            </p>
            <div className="pt-4">
              <button
                type="button"
                data-testid="view-my-orders-after-checkout-btn"
                onClick={handleFinish}
                className="w-full py-3 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#3B180A] border border-[#D99B26] text-xs font-bold cursor-pointer shadow-xs"
              >
                View in Product Orders & Tracking →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
