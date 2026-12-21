import React, { useEffect, useState } from 'react';
import { 
  Gem, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Package, 
  CheckCircle, 
  RefreshCw,
  ShoppingBag,
  X
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import { Product, Order } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AdminAstrologyStoreView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  // Edit Product Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'products') {
        const p = await apiService.adminGetAstrologyProducts();
        setProducts(p.products);
      } else {
        const o = await apiService.adminGetAstrologyOrders();
        setOrders(o.orders);
      }
    } catch (err: any) {
      console.error('Failed to load astrology store data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const showNotification = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSaveProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name') as string,
      category: formData.get('category') as string,
      sku: formData.get('sku') as string,
      price: Number(formData.get('price')),
      salePrice: formData.get('salePrice') ? Number(formData.get('salePrice')) : null,
      stockQuantity: Number(formData.get('stockQuantity')),
      photoUrl: formData.get('photoUrl') as string,
      description: formData.get('description') as string,
      inStock: formData.get('inStock') === 'on'
    };

    try {
      if (editingProduct?.id) {
        await apiService.adminUpdateAstrologyProduct(editingProduct.id, data);
        showNotification('Sacred product updated');
      } else {
        await apiService.adminCreateAstrologyProduct(data);
        showNotification('New sacred product added');
      }
      setIsModalOpen(false);
      setEditingProduct(null);
      loadData();
    } catch (err: any) {
      alert(`Save failed: ${err.message}`);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    try {
      await apiService.adminDeleteAstrologyProduct(id);
      showNotification('Product removed');
      loadData();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      await apiService.adminUpdateAstrologyOrderStatus(orderId, newStatus);
      showNotification(`Order ${orderId} updated to ${newStatus}`);
      loadData();
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
            <Gem className="w-4 h-4" />
            <span>Dedicated Astrology Store</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Astrology Store Products &amp; Sacred Orders
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Segregated from Gifts Store. Manage lab-certified gemstones, energized yantras, rudraksha beads, and sacred orders.
          </p>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 self-start border border-neutral-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-800 pb-2">
        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'products' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Gem className="w-3.5 h-3.5" />
          <span>Sacred Products Inventory ({products.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'orders' ? 'bg-amber-600 text-white' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Astrology Orders ({orders.length})</span>
        </button>
      </div>

      {/* TAB 1: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-xs text-neutral-400">
              Lab-certified natural gemstones, sanctified copper yantras, and energization protocols.
            </div>
            <button
              onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Sacred Product</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p: any) => (
              <div key={p.id} className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-neutral-800 shrink-0 border border-neutral-700">
                    <ImageWithFallback src={p.photoUrl} alt={p.name} fallbackTitle={p.name} className="w-16 h-16 object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white text-sm truncate">{p.name}</div>
                    <div className="text-[11px] text-amber-400 font-medium truncate">{p.category}</div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">SKU: {p.sku || 'N/A'}</div>
                    <div className="text-xs font-bold text-white mt-1">₹{p.price}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-neutral-800 text-neutral-400">
                  <span>Stock: <strong className="text-white">{p.stockQuantity ?? 30} units</strong></span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                    p.inStock ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-400'
                  }`}>
                    {p.inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    onClick={() => { setEditingProduct(p); setIsModalOpen(true); }}
                    className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs flex items-center gap-1 border border-neutral-800"
                  >
                    <Edit className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 text-xs border border-rose-800"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS */}
      {activeTab === 'orders' && (
        <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
              <tr>
                <th className="py-3.5 px-4">Order &amp; Tracking</th>
                <th className="py-3.5 px-4">Customer &amp; Address</th>
                <th className="py-3.5 px-4">Sacred Items</th>
                <th className="py-3.5 px-4">Total Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-500">
                    No astrology orders logged yet.
                  </td>
                </tr>
              ) : (
                orders.map((o: any) => (
                  <tr key={o.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-white">{o.id}</div>
                      <div className="text-[10px] text-neutral-400 font-mono mt-0.5">{o.trackingNumber}</div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">{o.orderDate}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{o.customerName || 'Arjun Mehra'}</div>
                      <div className="text-[11px] text-neutral-400">{o.customerPhone}</div>
                      <div className="text-[11px] text-neutral-500 truncate max-w-xs">{o.shippingAddress}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        {o.items?.map((it: any, idx: number) => (
                          <div key={idx} className="text-[11px] text-neutral-300 truncate max-w-xs">
                            {it.quantity}x {it.product?.name || 'Sacred product'} (₹{it.product?.price})
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">₹{o.totalAmount}</div>
                      <div className="text-[10px] text-emerald-400">{o.paymentStatus || 'Paid (Demo)'}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                        o.status === 'Delivered'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : o.status === 'Shipped'
                          ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                          : o.status === 'Processing'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-rose-950 text-rose-300 border border-rose-800'
                      }`}>
                        {o.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <select
                        value={o.status}
                        onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-xs text-neutral-200"
                      >
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                        <option value="Returned">Returned</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* PRODUCT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-800">
              <h3 className="text-sm font-bold text-white">
                {editingProduct ? 'Edit Sacred Product' : 'Add New Sacred Product'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Product Title</label>
                <input
                  name="name"
                  defaultValue={editingProduct?.name || ''}
                  required
                  placeholder="e.g. Certified Blue Sapphire (Neelam)"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Category</label>
                  <select
                    name="category"
                    defaultValue={editingProduct?.category || 'Gemstones'}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  >
                    <option value="Gemstones">Gemstones</option>
                    <option value="Yantras & Idols">Yantras &amp; Idols</option>
                    <option value="Rudraksha & Malas">Rudraksha &amp; Malas</option>
                    <option value="Astrological Bracelets">Astrological Bracelets</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">SKU</label>
                  <input
                    name="sku"
                    defaultValue={editingProduct?.sku || ''}
                    placeholder="e.g. SKU-GEM-01"
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Price (₹)</label>
                  <input
                    name="price"
                    type="number"
                    defaultValue={editingProduct?.price || ''}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Stock Units</label>
                  <input
                    name="stockQuantity"
                    type="number"
                    defaultValue={editingProduct?.stockQuantity ?? 30}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Image URL</label>
                <input
                  name="photoUrl"
                  defaultValue={editingProduct?.photoUrl || '/images/astro_gemstone_plate_1792255854529.jpg'}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Authenticity &amp; Description</label>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={editingProduct?.description || ''}
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  name="inStock"
                  id="astroInStock"
                  defaultChecked={editingProduct ? Boolean(editingProduct.inStock) : true}
                  className="rounded text-amber-500"
                />
                <label htmlFor="astroInStock" className="text-neutral-300">In Stock and visible in Astrology Store</label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
