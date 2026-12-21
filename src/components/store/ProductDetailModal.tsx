import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const ProductDetailModal: React.FC = () => {
  const { 
    selectedProduct, 
    setSelectedProduct, 
    addToCart, 
    setIsCartOpen,
    addToAstroCart,
    setIsAstroCartOpen
  } = useApp();

  const [quantity, setQuantity] = useState(1);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [customizationNote, setCustomizationNote] = useState('');
  const [giftWrap, setGiftWrap] = useState(false);

  if (!selectedProduct) return null;

  const p = selectedProduct;
  const isAstro = p.storeType === 'astrology';

  const handleAddToCart = () => {
    if (isAstro) {
      addToAstroCart(
        p, 
        quantity, 
        selectedOption || p.options?.[0], 
        customizationNote
      );
      setSelectedProduct(null);
      setIsAstroCartOpen(true);
    } else {
      addToCart(
        p, 
        quantity, 
        selectedOption || p.options?.[0], 
        customizationNote, 
        giftWrap
      );
      setSelectedProduct(null);
      setIsCartOpen(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-neutral-200 shadow-2xl relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={() => setSelectedProduct(null)}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 border border-neutral-200 flex items-center justify-center text-neutral-600 hover:text-neutral-900 transition-colors shadow-xs cursor-pointer"
          aria-label="Close Product View"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Photo Column */}
          <div className="relative aspect-square bg-neutral-100 flex items-center justify-center p-6">
            <ImageWithFallback
              src={p.photoUrl}
              alt={p.name}
              fallbackTitle={p.name}
              fallbackCategory={p.category}
              className="w-full h-full object-cover rounded-xl shadow-xs"
            />
            {p.isBestseller && (
              <span className={`absolute top-4 left-4 px-2.5 py-1 rounded text-[11px] font-bold shadow-xs ${
                isAstro ? 'bg-[#FFC43D] text-[#29252A]' : 'bg-[#E90058] text-white'
              }`}>
                {isAstro ? 'Authenticity Certified' : 'Curated Bestseller'}
              </span>
            )}
          </div>

          {/* Details Column */}
          <div className="p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${
                isAstro ? 'text-[#85420E]' : 'text-[#BB0647]'
              }`}>
                {p.category}
              </span>

              <h2 className="font-serif text-2xl font-medium text-neutral-900 mt-1 leading-snug">
                {p.name}
              </h2>

              {/* Price & Rating */}
              <div className="mt-3 flex items-center gap-3">
                <span className="font-mono text-2xl font-bold text-neutral-900">
                  ₹{p.price.toLocaleString()}
                </span>
                {p.originalPrice && (
                  <span className="text-xs text-neutral-400 line-through font-mono">
                    ₹{p.originalPrice.toLocaleString()}
                  </span>
                )}
                <span className="text-xs text-neutral-500">
                  ★ {p.rating} ({p.reviewsCount} reviews)
                </span>
              </div>

              {/* Description */}
              <p className="mt-3 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {p.description}
              </p>

              {/* Astrology Specific Energization / Certificate note */}
              {isAstro && p.energizationNote && (
                <div className="mt-3 p-3 rounded-lg bg-[#FFF6DF] border border-[#FFC43D]/50 text-xs text-[#85420E] space-y-1">
                  <strong>Vedic Energization Protocol:</strong>
                  <p className="text-[11px]">{p.energizationNote}</p>
                </div>
              )}

              {/* Disclaimer if present */}
              {p.disclaimer && (
                <div className="mt-3 p-2.5 rounded bg-amber-50/70 border border-amber-200 text-[11px] text-[#85420E] leading-normal">
                  <strong>Notice:</strong> {p.disclaimer}
                </div>
              )}

              {/* Variants / Options */}
              {p.options && p.options.length > 0 && (
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
                    Select Option / Size:
                  </label>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {p.options.map(opt => (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => setSelectedOption(opt)}
                        className={`px-3 py-1.5 rounded-lg border font-medium transition-all cursor-pointer ${
                          (selectedOption || p.options?.[0]) === opt
                            ? isAstro 
                              ? 'border-[#85420E] bg-[#FFF6DF] text-[#85420E]' 
                              : 'border-[#BB0647] bg-[#FCE5ED] text-[#BB0647]'
                            : 'border-neutral-200 text-neutral-700 hover:border-neutral-300'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Matrimonial Gift wrap option */}
              {!isAstro && (
                <div className="mt-4 pt-4 border-t border-neutral-100 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="modalGiftWrap"
                    checked={giftWrap}
                    onChange={e => setGiftWrap(e.target.checked)}
                    className="w-4 h-4 rounded text-[#E90058] focus:ring-[#E90058]"
                  />
                  <label htmlFor="modalGiftWrap" className="text-xs text-neutral-700 font-medium cursor-pointer">
                    Add signature velvet gift wrapping with hand-calligraphed note card (+₹150)
                  </label>
                </div>
              )}
            </div>

            {/* Quantity and Actions */}
            <div className="pt-4 border-t border-neutral-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-700">Quantity</span>
                <div className="flex items-center border border-neutral-300 rounded-lg overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-1 text-neutral-600 hover:bg-neutral-100 text-sm cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-3 py-1 font-mono text-xs font-medium text-neutral-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-3 py-1 text-neutral-600 hover:bg-neutral-100 text-sm cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Add to Cart CTA */}
              <button
                onClick={handleAddToCart}
                className={`w-full py-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center shadow-xs ${
                  isAstro
                    ? 'bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A]'
                    : 'bg-[#E90058] hover:bg-[#BB0647] text-white'
                }`}
              >
                Add to Cart (₹{(p.price * quantity).toLocaleString()})
              </button>
            </div>
          </div>
        </div>

        {/* Specifications Tab */}
        <div className="p-6 sm:p-8 bg-neutral-50 border-t border-neutral-200">
          <h3 className="font-serif text-base font-semibold text-neutral-900 mb-3">
            Product Specifications & Authenticity Details
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
            {Object.entries(p.specifications).map(([key, val]) => (
              <div key={key} className="flex justify-between border-b border-neutral-200 py-1.5">
                <dt className="text-neutral-500">{key}:</dt>
                <dd className="font-medium text-neutral-800 text-right">{val}</dd>
              </div>
            ))}
          </dl>
        </div>

      </div>
    </div>
  );
};
