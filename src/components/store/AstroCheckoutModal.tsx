import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const AstroCheckoutModal: React.FC = () => {
  const { 
    isAstroCheckoutOpen, 
    setIsAstroCheckoutOpen, 
    astroCart, 
    astroCartTotal, 
    placeAstroOrder, 
    user,
    setCurrentTab 
  } = useApp();

  const [recipientName, setRecipientName] = useState(user.fullName || 'Arjun Mehra');
  const [phone, setPhone] = useState(user.phone || '+91 98200 45892');
  const [address, setAddress] = useState(user.savedAddresses[0]?.street + ', ' + user.savedAddresses[0]?.city || '402 Sunset Heights, Bandra West, Mumbai, 400050');
  const [energizationNote, setEnergizationNote] = useState('Include Brihaspati mantra energization sankalpa card');
  const [isSuccess, setIsSuccess] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAstroCheckoutOpen) return null;

  const isFreeShipping = astroCartTotal >= 2500;
  const shippingFee = isFreeShipping ? 0 : 200;
  const tax = Math.round(astroCartTotal * 0.03);
  const total = astroCartTotal + shippingFee + tax;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (astroCart.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const order = placeAstroOrder({
        recipientName: recipientName.trim(),
        address: address.trim(),
        phone: phone.trim()
      });
      setConfirmedOrderId(order.id);
      setIsSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    setIsAstroCheckoutOpen(false);
    setIsSuccess(false);
    setIsSubmitting(false);
    setCurrentTab('astro_account');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-xl w-full border border-amber-200 shadow-2xl relative overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {!isSuccess ? (
          <div>
            {/* Header */}
            <div className="p-6 border-b border-neutral-200 bg-[#FFFDF9] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">
                  Astrology Store Checkout
                </span>
                <h3 className="font-serif text-xl font-medium text-neutral-900">
                  Secure Demo Order & Delivery
                </h3>
              </div>
              <button
                onClick={() => setIsAstroCheckoutOpen(false)}
                className="text-neutral-400 hover:text-neutral-700 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="p-3 bg-[#FFF6DF] border border-[#FFC43D]/50 rounded-lg text-xs text-[#85420E]">
                ✦ Simulated Checkout: No real credit card or bank details are required. Your order will be logged in your Astrology Account for tracking.
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-800">Recipient Full Name</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={e => setRecipientName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs text-neutral-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-800">Contact Phone Number</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs text-neutral-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-800">Complete Delivery Address</label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs text-neutral-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-800">Vedic Energization & Sankalpa Instructions</label>
                <input
                  type="text"
                  value={energizationNote}
                  onChange={e => setEnergizationNote(e.target.value)}
                  placeholder="e.g. Inscribe gotra or name on energization certificate"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-xs text-neutral-900"
                />
              </div>

              {/* Order Breakdown */}
              <div className="pt-3 border-t border-neutral-200 text-xs space-y-1 text-neutral-600">
                <div className="flex justify-between">
                  <span>Cart Items ({astroCart.length}):</span>
                  <span className="font-mono text-neutral-900">₹{astroCartTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Insured Express Shipping:</span>
                  <span className="font-mono text-neutral-900">{isFreeShipping ? 'FREE' : `₹${shippingFee}`}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST & Energization Protocol (3%):</span>
                  <span className="font-mono text-neutral-900">₹{tax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-neutral-200 text-sm font-semibold text-neutral-900">
                  <span>Total Amount (Demo):</span>
                  <span className="font-mono text-lg font-bold">₹{total.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting || astroCart.length === 0}
                  className={`w-full py-3 rounded-lg text-xs font-semibold cursor-pointer shadow-xs text-center transition-colors ${
                    isSubmitting || astroCart.length === 0
                      ? 'bg-neutral-300 text-neutral-500 cursor-not-allowed'
                      : 'bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A]'
                  }`}
                >
                  {isSubmitting ? 'Processing Sacred Order...' : `Confirm & Place Demo Order (₹${total.toLocaleString()}) ✓`}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-2xl mx-auto">
              ✓
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#85420E]">
                Order Confirmed (Demo Simulation)
              </span>
              <h3 className="font-serif text-2xl font-medium text-neutral-900">
                Thank You for Your Order!
              </h3>
              <p className="text-xs font-mono font-bold text-neutral-700">
                Order ID: #{confirmedOrderId}
              </p>
            </div>
            <p className="text-xs text-neutral-600 max-w-sm mx-auto leading-relaxed">
              Your items have entered our simulated Vedic energization protocol and are scheduled for insured dispatch to <strong>{address}</strong>.
            </p>
            <div className="pt-4">
              <button
                onClick={handleFinish}
                className="w-full py-3 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs"
              >
                View in My Astrology Orders →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
