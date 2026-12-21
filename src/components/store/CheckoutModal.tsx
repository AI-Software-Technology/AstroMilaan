import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Order } from '../../types';

export const CheckoutModal: React.FC = () => {
  const { 
    isCheckoutOpen, 
    setIsCheckoutOpen, 
    cart, 
    cartTotal, 
    user, 
    placeOrder, 
    setCurrentTab, 
    setAccountSubTab 
  } = useApp();

  const [selectedAddressId, setSelectedAddressId] = useState(user.savedAddresses[0]?.id || '');
  const [recipientName, setRecipientName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [customAddress, setCustomAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'upi' | 'card'>('wallet');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isCheckoutOpen) return null;

  const currentAddress = user.savedAddresses.find(a => a.id === selectedAddressId);
  const finalAddressString = customAddress || (currentAddress ? `${currentAddress.street}, ${currentAddress.city} - ${currentAddress.postalCode}` : user.city);

  const shippingFee = cartTotal > 2000 ? 0 : 150;
  const tax = Math.round(cartTotal * 0.05);
  const grandTotal = cartTotal + shippingFee + tax;

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const order = placeOrder({
        recipientName: recipientName.trim(),
        address: finalAddressString.trim(),
        phone: phone.trim()
      });
      setConfirmedOrder(order);
    } finally {
      setIsSubmitting(false);
    }
  };

  const closeAndReset = () => {
    setConfirmedOrder(null);
    setIsSubmitting(false);
    setIsCheckoutOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-xl w-full border border-neutral-200 shadow-2xl overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
                Secure Demo Checkout
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                SIMULATED ORDER
              </span>
            </div>
            <h3 className="font-serif text-xl font-medium text-neutral-900 mt-0.5">
              {confirmedOrder ? 'Order Confirmed' : 'Delivery & Payment Details'}
            </h3>
          </div>

          <button
            onClick={closeAndReset}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close Checkout"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {confirmedOrder ? (
            /* Order Success State */
            <div className="text-center space-y-5 py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200 shadow-xs">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>

              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  Simulation Successful
                </span>
                <h4 className="font-serif text-2xl font-medium text-neutral-900 mt-1">
                  Thank You for Your Order!
                </h4>
                <p className="text-xs text-neutral-600 mt-1">
                  Order ID: <strong className="font-mono text-neutral-900">#{confirmedOrder.id}</strong>
                </p>
              </div>

              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Tracking Code:</span>
                  <span className="font-mono font-bold text-[#BB0647]">{confirmedOrder.trackingNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Recipient:</span>
                  <span className="font-medium text-neutral-900">{confirmedOrder.recipientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Estimated Delivery:</span>
                  <span className="font-medium text-neutral-900">{confirmedOrder.estimatedDeliveryDate}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-neutral-200">
                  <span className="text-neutral-500">Total Paid (Demo):</span>
                  <span className="font-mono font-bold text-neutral-900">₹{confirmedOrder.totalAmount.toLocaleString()}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => {
                    closeAndReset();
                    setAccountSubTab('orders');
                    setCurrentTab('account');
                  }}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer text-center"
                >
                  Track Order in My Account
                </button>
                <button
                  onClick={closeAndReset}
                  className="flex-1 py-2.5 px-4 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-100 text-xs font-medium transition-colors cursor-pointer text-center"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : (
            /* Checkout Form */
            <form onSubmit={handleConfirmOrder} className="space-y-5 text-xs">
              {/* Delivery Address Section */}
              <div className="space-y-3">
                <label className="block font-semibold text-neutral-800">
                  Select Delivery Address
                </label>
                <div className="space-y-2">
                  {user.savedAddresses.map(addr => (
                    <label 
                      key={addr.id}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        selectedAddressId === addr.id 
                          ? 'border-[#BB0647] bg-[#FCE5ED]/30' 
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === addr.id}
                        onChange={() => {
                          setSelectedAddressId(addr.id);
                          setCustomAddress('');
                        }}
                        className="mt-0.5 text-[#BB0647]"
                      />
                      <div className="space-y-0.5">
                        <span className="font-semibold text-neutral-900">{addr.name}</span>
                        <p className="text-neutral-600 text-[11px]">{addr.street}, {addr.city} {addr.postalCode}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Recipient Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Recipient Name</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={e => setRecipientName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2 pt-2 border-t border-neutral-100">
                <label className="block font-semibold text-neutral-800">
                  Simulated Payment Mode (No Real Money Charged)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wallet')}
                    className={`p-2.5 rounded-lg border text-center transition-all cursor-pointer ${
                      paymentMethod === 'wallet' 
                        ? 'border-[#BB0647] bg-[#FCE5ED]/40 text-[#BB0647] font-semibold' 
                        : 'border-neutral-200 text-neutral-700'
                    }`}
                  >
                    Demo Wallet (₹{user.walletBalance.toLocaleString()})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`p-2.5 rounded-lg border text-center transition-all cursor-pointer ${
                      paymentMethod === 'upi' 
                        ? 'border-[#BB0647] bg-[#FCE5ED]/40 text-[#BB0647] font-semibold' 
                        : 'border-neutral-200 text-neutral-700'
                    }`}
                  >
                    Simulated UPI
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-2.5 rounded-lg border text-center transition-all cursor-pointer ${
                      paymentMethod === 'card' 
                        ? 'border-[#BB0647] bg-[#FCE5ED]/40 text-[#BB0647] font-semibold' 
                        : 'border-neutral-200 text-neutral-700'
                    }`}
                  >
                    Simulated Card
                  </button>
                </div>
              </div>

              {/* Order Summary Summary */}
              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1.5 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>Cart Items ({cart.length}):</span>
                  <span className="font-mono text-neutral-900">₹{cartTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Courier Delivery:</span>
                  <span className="font-mono text-neutral-900">{shippingFee === 0 ? 'FREE (Over ₹2,000)' : `₹${shippingFee}`}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Tax (5% GST):</span>
                  <span className="font-mono text-neutral-900">₹{tax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-neutral-900 pt-2 border-t border-neutral-200">
                  <span>Grand Total (Demo):</span>
                  <span className="font-mono">
                    ₹{grandTotal.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting || cart.length === 0}
                className={`w-full py-3 rounded-lg font-semibold text-xs transition-colors cursor-pointer text-center shadow-xs ${
                  isSubmitting || cart.length === 0
                    ? 'bg-neutral-300 text-neutral-500 cursor-not-allowed'
                    : 'bg-[#E90058] hover:bg-[#BB0647] text-white'
                }`}
              >
                {isSubmitting ? 'Processing Order...' : `Confirm & Place Demo Order (₹${grandTotal.toLocaleString()})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
