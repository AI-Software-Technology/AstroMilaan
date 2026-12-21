import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import { ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const GiftsStore: React.FC = () => {
  const { products, setSelectedProduct, addToCart, setIsCartOpen } = useApp();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const giftProducts = useMemo(() => {
    return products.filter(p => p.storeType === 'gifts');
  }, [products]);

  const categories = ['All', 'Rings & Keepsakes', 'Bouquets & Chocolates', 'Pendants & Jewelry'];

  const filteredProducts = useMemo(() => {
    return giftProducts.filter(p => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [giftProducts, selectedCategory, searchQuery]);

  return (
    <div className="w-full bg-[#FAF9F8]">
      {/* Store Hero Banner */}
      <section className="bg-white border-b border-rose-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
                Curated Partner Gifting
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-neutral-900 leading-tight">
                Celebrate Milestone Encounters with Thoughtful Gifts
              </h1>
              <p className="text-xs sm:text-sm text-neutral-600 max-w-xl leading-relaxed">
                Whether celebrating an accepted connection, an anniversary of your first conversation, or extending warm wishes, choose from luxury preserved bouquets, artisan chocolates, and keepsake jewelry.
              </p>
              
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-600">
                <span>Free delivery on orders over ₹2,000</span>
                <span>·</span>
                <span>Handwritten gift cards</span>
                <span>·</span>
                <span>Discreet partner gifting</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-4/3 rounded-2xl overflow-hidden border border-rose-200/80 shadow-md">
                <ImageWithFallback
                  src={ASSETS.giftRosesJewelry}
                  alt="Luxury roses and fine jewelry"
                  fallbackTitle="Gift Collection"
                  fallbackCategory="Partner Gifts"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Products & Filters */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* Filter Bar */}
        <div className="bg-white rounded-xl border border-neutral-200/80 p-4 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Categories */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#FCE5ED] text-[#BB0647] font-semibold'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full md:w-72">
            <input
              type="text"
              placeholder="Search gifts..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
            />
            <svg className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map(product => (
            <div 
              key={product.id}
              className="group bg-white rounded-xl border border-neutral-200/80 overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div 
                  onClick={() => setSelectedProduct(product)}
                  className="relative aspect-4/3 w-full overflow-hidden bg-neutral-100 cursor-pointer"
                >
                  <ImageWithFallback
                    src={product.photoUrl}
                    alt={product.name}
                    fallbackTitle={product.name}
                    fallbackCategory={product.category}
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                  />
                  {product.isBestseller && (
                    <span className="absolute top-2.5 left-2.5 bg-[#E90058] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      Bestseller
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-[#BB0647] tracking-wider block">
                        {product.category}
                      </span>
                      <h3 
                        onClick={() => setSelectedProduct(product)}
                        className="font-serif text-base font-medium text-neutral-900 group-hover:text-[#BB0647] transition-colors cursor-pointer line-clamp-1"
                      >
                        {product.name}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed">
                    {product.description}
                  </p>

                  <div className="pt-2 flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-base font-bold text-neutral-900">
                        ₹{product.price.toLocaleString()}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-neutral-400 line-through font-mono">
                          ₹{product.originalPrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-neutral-500">
                      ★ {product.rating} ({product.reviewsCount})
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSelectedProduct(product)}
                  className="py-2 px-3 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-xs font-medium text-neutral-700 transition-colors cursor-pointer text-center"
                >
                  View Details
                </button>
                <button
                  onClick={() => {
                    addToCart(product, 1);
                    setIsCartOpen(true);
                  }}
                  className="py-2 px-3 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer text-center shadow-2xs"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
