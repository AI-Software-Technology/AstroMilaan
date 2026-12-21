import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstrologyStore: React.FC = () => {
  const { 
    products, 
    setSelectedProduct, 
    addToAstroCart, 
    setIsAstroCartOpen 
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Pure Astrology products only
  const astroProducts = useMemo(() => {
    return products.filter(p => p.storeType === 'astrology');
  }, [products]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    astroProducts.forEach(p => set.add(p.category));
    return ['All', ...Array.from(set)];
  }, [astroProducts]);

  const filteredProducts = useMemo(() => {
    return astroProducts.filter(p => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesCat = p.category.toLowerCase().includes(q);
        const matchesDesc = p.description.toLowerCase().includes(q);
        if (!matchesName && !matchesCat && !matchesDesc) return false;
      }
      return true;
    });
  }, [astroProducts, selectedCategory, searchQuery]);

  return (
    <div className="w-full bg-[#FAF8F5] min-h-[calc(100vh-140px)]">
      {/* Header Banner */}
      <section className="bg-white border-b border-[#FFE5A3]/60 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#85420E] mb-1">
                <span>Sacred Remedial Store</span>
                <span className="text-neutral-300">·</span>
                <span>Astrology Section Only</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-neutral-900 tracking-tight">
                Astrological Gemstones & Sacred Pendants
              </h1>
              <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-2xl leading-relaxed">
                Hand-selected natural gemstones, certified Indonesian Rudraksha beads, and precision-etched geometric gold Sri Yantras. Each item includes laboratory authenticity certification and traditional Vedic energization.
              </p>
            </div>

            <button
              onClick={() => setIsAstroCartOpen(true)}
              className="px-4 py-2.5 rounded-lg border border-[#FFC43D] bg-[#FFF6DF] hover:bg-[#ffeec2] text-[#85420E] text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-2xs self-start md:self-auto"
            >
              <span>🛒 View Astrology Cart</span>
            </button>
          </div>

          {/* Search & Category Pills */}
          <div className="mt-8 pt-6 border-t border-neutral-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Categories */}
            <div className="flex flex-wrap items-center gap-2">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#FFC43D] text-[#29252A] font-semibold shadow-2xs'
                      : 'bg-[#FAF8F5] border border-neutral-200 text-neutral-700 hover:border-neutral-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search Box */}
            <div className="relative w-full md:w-72">
              <input
                type="text"
                placeholder="Search gemstones, yantras..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 bg-[#FAF8F5] text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FFC43D] text-neutral-900"
              />
              <svg className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between text-xs text-neutral-500 mb-6">
          <span>Showing <strong>{filteredProducts.length}</strong> authenticated items</span>
          <span className="text-[#85420E]">Free insured express shipping on orders over ₹2,500</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map(prod => (
            <div 
              key={prod.id}
              className="group rounded-2xl border border-neutral-200 bg-white p-4 flex flex-col justify-between hover:shadow-lg hover:border-[#FFC43D] transition-all duration-300"
            >
              <div>
                {/* Photo */}
                <div 
                  onClick={() => setSelectedProduct(prod)}
                  className="relative aspect-square rounded-xl overflow-hidden mb-4 bg-neutral-100 cursor-pointer"
                >
                  <ImageWithFallback
                    src={prod.photoUrl}
                    alt={prod.name}
                    fallbackTitle={prod.name}
                    fallbackCategory={prod.category}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {prod.isBestseller && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-bold bg-[#FFC43D] text-[#29252A] shadow-xs">
                      Bestseller
                    </span>
                  )}
                </div>

                {/* Information */}
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">
                  {prod.category}
                </span>

                <h3 
                  onClick={() => setSelectedProduct(prod)}
                  className="font-serif text-base font-medium text-neutral-900 mt-1 hover:text-[#85420E] transition-colors cursor-pointer line-clamp-1"
                >
                  {prod.name}
                </h3>

                <p className="text-xs text-neutral-500 line-clamp-2 mt-1">
                  {prod.description}
                </p>

                {/* Rating */}
                <div className="flex items-center gap-1.5 mt-2 text-[11px] text-neutral-600">
                  <span className="text-amber-500">★</span>
                  <span>{prod.rating}</span>
                  <span className="text-neutral-400">({prod.reviewsCount} reviews)</span>
                </div>
              </div>

              {/* Price & Actions */}
              <div className="pt-4 border-t border-neutral-100 mt-4 space-y-2">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="font-mono text-lg font-bold text-neutral-900">
                      ₹{prod.price.toLocaleString()}
                    </span>
                    {prod.originalPrice && (
                      <span className="text-xs text-neutral-400 line-through ml-2 font-mono">
                        ₹{prod.originalPrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-emerald-700 font-medium">In Stock (Demo)</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => setSelectedProduct(prod)}
                    className="py-2 px-3 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-neutral-700 text-xs font-medium cursor-pointer text-center"
                  >
                    Details
                  </button>
                  <button
                    onClick={() => {
                      addToAstroCart(prod, 1, prod.options?.[0]);
                      setIsAstroCartOpen(true);
                    }}
                    className="py-2 px-3 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] text-xs font-semibold cursor-pointer text-center shadow-2xs"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      </section>

      {/* Authenticity Pledge */}
      <section className="py-10 bg-white border-t border-neutral-200">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          <div className="space-y-1">
            <span className="text-2xl block">🔬</span>
            <h4 className="font-serif text-sm font-semibold text-neutral-900">Lab Certified Authenticity</h4>
            <p className="text-xs text-neutral-500">Each gemstone specimen includes a recognized gemological testing report.</p>
          </div>
          <div className="space-y-1">
            <span className="text-2xl block">✦</span>
            <h4 className="font-serif text-sm font-semibold text-neutral-900">Traditional Vedic Energization</h4>
            <p className="text-xs text-neutral-500">Purified and charged with planetary mantras prior to packaging.</p>
          </div>
          <div className="space-y-1">
            <span className="text-2xl block">📦</span>
            <h4 className="font-serif text-sm font-semibold text-neutral-900">Insured Safe Delivery</h4>
            <p className="text-xs text-neutral-500">Secure tamper-evident luxury casket presentation.</p>
          </div>
        </div>
      </section>
    </div>
  );
};
