import React from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstroCartDrawer: React.FC = () => {
  const { 
    isAstroCartOpen, 
    setIsAstroCartOpen, 
    astroCart, 
    updateAstroCartItemQty, 
    removeFromAstroCart, 
    clearAstroCart,
    astroCartTotal, 
    setIsAstroCheckoutOpen 
  } = useApp();

  if (!isAstroCartOpen) return null;

  const FREE_SHIPPING_THRESHOLD = 2500;
  const isFreeShipping = astroCartTotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = isFreeShipping ? 0 : 200;
  const gst = Math.round(astroCartTotal * 0.03); // 3% GST on sacred metals/gems

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-neutral-900/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-md h-full flex flex-col justify-between shadow-2xl relative animate-in slide-in-from-right duration-300"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-neutral-200 bg-[#FFFDF9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-serif text-lg font-medium text-neutral-900">
              Astrology Store Cart
            </span>
            <span className="text-xs bg-[#FFF6DF] border border-[#FFC43D]/50 text-[#85420E] px-2 py-0.5 rounded font-mono font-bold">
              {astroCart.length} {astroCart.length === 1 ? 'Item' : 'Items'}
            </span>
          </div>
          <button
            onClick={() => setIsAstroCartOpen(false)}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-md cursor-pointer"
            aria-label="Close Cart"
          >
            ✕
          </button>
        </div>

        {/* Free Shipping Alert Bar */}
        <div className="px-5 py-2.5 bg-[#FFF6DF]/80 border-b border-[#FFE5A3] text-xs text-[#85420E]">
          {isFreeShipping ? (
            <span>✓ Eligible for <strong>Free Express Insured Delivery</strong>!</span>
          ) : (
            <span>
              Add <strong>₹{(FREE_SHIPPING_THRESHOLD - astroCartTotal).toLocaleString()}</strong> more for free insured shipping!
            </span>
          )}
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {astroCart.length > 0 ? (
            astroCart.map(item => (
              <div 
                key={item.id}
                className="flex items-start gap-4 p-3 rounded-xl border border-neutral-200 bg-[#FAF8F5]"
              >
                <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-neutral-200 bg-white">
                  <ImageWithFallback
                    src={item.product.photoUrl}
                    alt={item.product.name}
                    fallbackTitle={item.product.name}
                    fallbackCategory={item.product.category}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-serif text-xs font-semibold text-neutral-900 truncate">
                      {item.product.name}
                    </h4>
                    <button
                      onClick={() => removeFromAstroCart(item.id)}
                      className="text-neutral-400 hover:text-rose-600 text-xs cursor-pointer"
                      title="Remove item"
                    >
                      ✕
                    </button>
                  </div>

                  {item.selectedOption && (
                    <span className="text-[11px] text-neutral-500 block">
                      Variant: {item.selectedOption}
                    </span>
                  )}

                  <div className="flex items-center justify-between mt-3">
                    {/* Qty Controls */}
                    <div className="flex items-center border border-neutral-300 rounded-md bg-white">
                      <button
                        onClick={() => updateAstroCartItemQty(item.id, item.quantity - 1)}
                        className="px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2 py-0.5 text-xs font-mono font-medium text-neutral-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateAstroCartItemQty(item.id, item.quantity + 1)}
                        className="px-2 py-0.5 text-xs text-neutral-600 hover:bg-neutral-100 cursor-pointer"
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
          ) : (
            <div className="text-center py-16 space-y-3">
              <span className="text-3xl block">✦</span>
              <p className="font-serif text-base text-neutral-700">Your Astrology Cart is empty</p>
              <p className="text-xs text-neutral-500">
                Explore our certified gemstones, sacred rudraksha malas, and gold-plated Sri Yantras.
              </p>
            </div>
          )}
        </div>

        {/* Footer Checkout Summary */}
        {astroCart.length > 0 && (
          <div className="p-5 border-t border-neutral-200 bg-[#FFFDF9] space-y-3">
            <div className="space-y-1.5 text-xs text-neutral-600">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-mono text-neutral-900">₹{astroCartTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Insured Express Shipping:</span>
                <span className="font-mono text-neutral-900">
                  {isFreeShipping ? 'FREE' : `₹${shippingFee}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Vedic Energization & GST (3%):</span>
                <span className="font-mono text-neutral-900">₹{gst.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-neutral-200 text-sm font-semibold text-neutral-900">
                <span>Total Amount (Demo):</span>
                <span className="font-mono text-lg font-bold">
                  ₹{(astroCartTotal + shippingFee + gst).toLocaleString()}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setIsAstroCartOpen(false);
                setIsAstroCheckoutOpen(true);
              }}
              className="w-full py-3 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer shadow-xs text-center"
            >
              Proceed to Demo Checkout →
            </button>

            <button
              onClick={clearAstroCart}
              className="w-full text-center text-[11px] text-neutral-400 hover:text-neutral-600 cursor-pointer"
            >
              Clear Cart
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
