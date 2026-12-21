import React from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const CartDrawer: React.FC = () => {
  const { 
    isCartOpen, 
    setIsCartOpen, 
    cart, 
    updateCartItemQty, 
    removeFromCart, 
    clearCart,
    cartTotal, 
    cartItemCount,
    setIsCheckoutOpen 
  } = useApp();

  if (!isCartOpen) return null;

  const freeShippingThreshold = 2000;
  const progressToFreeShipping = Math.min(100, Math.round((cartTotal / freeShippingThreshold) * 100));
  const amountNeededForFreeShipping = Math.max(0, freeShippingThreshold - cartTotal);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-900/50 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-md h-full flex flex-col justify-between shadow-2xl relative animate-in slide-in-from-right duration-300"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between bg-neutral-50 shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-serif text-xl font-medium text-neutral-900">
              Shopping Cart
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-200 text-neutral-800 font-mono">
              {cartItemCount}
            </span>
          </div>

          <button
            onClick={() => setIsCartOpen(false)}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close Cart"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="px-6 py-3 bg-[#FAF8F9] border-b border-neutral-200/80 text-xs text-neutral-600 shrink-0">
          {amountNeededForFreeShipping === 0 ? (
            <span className="text-emerald-700 font-medium">
              🎉 Congratulations! You have unlocked Free Standard Shipping.
            </span>
          ) : (
            <span>
              Add <strong className="text-neutral-900 font-mono">₹{amountNeededForFreeShipping.toLocaleString()}</strong> more for Free Shipping
            </span>
          )}
          <div className="w-full bg-neutral-200 h-1.5 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-[#BB0647] h-full rounded-full transition-all duration-300"
              style={{ width: `${progressToFreeShipping}%` }}
            />
          </div>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <h4 className="font-serif text-lg font-medium text-neutral-900">Your cart is empty</h4>
              <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                Explore the Partner Gifts Store or sacred Astrology Products Store to add items.
              </p>
            </div>
          ) : (
            cart.map(item => (
              <div 
                key={item.id} 
                className="flex items-start gap-4 pb-4 border-b border-neutral-100 last:border-0"
              >
                <ImageWithFallback
                  src={item.product.photoUrl}
                  alt={item.product.name}
                  fallbackTitle={item.product.name}
                  className="w-16 h-16 rounded-lg object-cover border border-neutral-200 shrink-0"
                />

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <h5 className="text-xs font-semibold text-neutral-900 line-clamp-1">
                      {item.product.name}
                    </h5>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-neutral-400 hover:text-rose-600 transition-colors p-0.5 cursor-pointer"
                      title="Remove Item"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="text-[11px] text-neutral-500 space-y-0.5">
                    {item.selectedOption && (
                      <p>Option: {item.selectedOption}</p>
                    )}
                    {item.customizationNote && (
                      <p className="italic">“{item.customizationNote}”</p>
                    )}
                    {item.giftWrap && (
                      <p className="text-[#BB0647]">Deluxe Gift Wrap Included</p>
                    )}
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <div className="flex items-center border border-neutral-200 rounded overflow-hidden text-xs font-mono">
                      <button
                        onClick={() => updateCartItemQty(item.id, item.quantity - 1)}
                        className="px-2 py-0.5 text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2 py-0.5 font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateCartItemQty(item.id, item.quantity + 1)}
                        className="px-2 py-0.5 text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <span className="font-mono text-xs font-bold text-neutral-900">
                      ₹{(item.product.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer & Checkout Trigger */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-neutral-200 bg-neutral-50 shrink-0 space-y-3">
            <div className="space-y-1.5 text-xs text-neutral-600">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-mono font-medium text-neutral-900">₹{cartTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Standard Delivery:</span>
                <span className="font-mono">
                  {amountNeededForFreeShipping === 0 ? 'FREE' : '₹150'}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-200 flex justify-between items-baseline">
              <span className="text-xs font-semibold text-neutral-900">Estimated Total:</span>
              <span className="font-mono text-xl font-bold text-neutral-900">
                ₹{(cartTotal + (amountNeededForFreeShipping === 0 ? 0 : 150)).toLocaleString()}
              </span>
            </div>

            <button
              onClick={() => {
                setIsCartOpen(false);
                setIsCheckoutOpen(true);
              }}
              className="w-full py-3 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer text-center shadow-xs"
            >
              Proceed to Demo Checkout
            </button>

            <button
              onClick={clearCart}
              className="w-full text-center text-[11px] text-neutral-400 hover:text-neutral-700 cursor-pointer pt-1"
            >
              Clear Cart
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
