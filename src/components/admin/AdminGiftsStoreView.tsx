import React, { useEffect, useState } from 'react';
import { 
  Gift, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Tag, 
  Truck, 
  ShoppingBag, 
  Layers, 
  CheckCircle, 
  AlertTriangle, 
  RefreshCw,
  Package,
  ArrowUpDown,
  Percent,
  Check,
  X
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import { Product, Order } from '../../types';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AdminGiftsStoreView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'categories' | 'products' | 'coupons' | 'shipping'>('dashboard');
  const [stats, setStats] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [shippingRules, setShippingRules] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  // Form Modals / Edit State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);

  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<any | null>(null);

  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false);
  const [editingShipping, setEditingShipping] = useState<any | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'dashboard') {
        const s = await apiService.adminGetGiftsStats();
        setStats(s);
      } else if (activeTab === 'orders') {
        const o = await apiService.adminGetGiftsOrders();
        setOrders(o.orders);
      } else if (activeTab === 'categories') {
        const c = await apiService.adminGetGiftsCategories();
        setCategories(c.categories);
      } else if (activeTab === 'products') {
        const p = await apiService.adminGetGiftsProducts();
        setProducts(p.products);
      } else if (activeTab === 'coupons') {
        const cp = await apiService.adminGetCoupons();
        setCoupons(cp.coupons);
      } else if (activeTab === 'shipping') {
        const sh = await apiService.adminGetShippingRules();
        setShippingRules(sh.rules);
      }
    } catch (err: any) {
      console.error('Failed to load gifts store data:', err);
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

  // 1. Order Status Updates
  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      await apiService.adminUpdateGiftsOrderStatus(orderId, newStatus);
      showNotification(`Order ${orderId} updated to ${newStatus}`);
      loadData();
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    }
  };

  // 2. Product Save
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
        await apiService.adminUpdateGiftsProduct(editingProduct.id, data);
        showNotification('Product updated successfully');
      } else {
        await apiService.adminCreateGiftsProduct(data);
        showNotification('New product added to Gifts Store');
      }
      setIsProductModalOpen(false);
      setEditingProduct(null);
      loadData();
    } catch (err: any) {
      alert(`Product save failed: ${err.message}`);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      await apiService.adminDeleteGiftsProduct(id);
      showNotification('Product removed');
      loadData();
    } catch (err: any) {
      alert(`Deletion failed: ${err.message}`);
    }
  };

  // 3. Category Save
  const handleSaveCategory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      sortOrder: Number(formData.get('sortOrder') || 0),
      isActive: formData.get('isActive') === 'on'
    };

    try {
      if (editingCategory?.id) {
        await apiService.adminUpdateGiftsCategory(editingCategory.id, data);
        showNotification('Category updated');
      } else {
        await apiService.adminCreateGiftsCategory(data);
        showNotification('New category created');
      }
      setIsCategoryModalOpen(false);
      setEditingCategory(null);
      loadData();
    } catch (err: any) {
      alert(`Category save failed: ${err.message}`);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    try {
      await apiService.adminDeleteGiftsCategory(id);
      showNotification('Category deleted');
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 4. Coupon Save
  const handleSaveCoupon = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      code: formData.get('code') as string,
      description: formData.get('description') as string,
      discountType: formData.get('discountType') as string,
      discountValue: Number(formData.get('discountValue')),
      minOrderAmount: Number(formData.get('minOrderAmount') || 0),
      usageLimit: Number(formData.get('usageLimit') || 100),
      validFrom: formData.get('validFrom') as string,
      validUntil: formData.get('validUntil') as string,
      isActive: formData.get('isActive') === 'on'
    };

    try {
      if (editingCoupon?.id) {
        await apiService.adminUpdateCoupon(editingCoupon.id, data);
        showNotification('Coupon updated');
      } else {
        await apiService.adminCreateCoupon(data);
        showNotification('New coupon code created');
      }
      setIsCouponModalOpen(false);
      setEditingCoupon(null);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm('Delete this coupon?')) return;
    try {
      await apiService.adminDeleteCoupon(id);
      showNotification('Coupon deleted');
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 5. Shipping Rule Save
  const handleSaveShipping = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get('name') as string,
      zoneName: formData.get('zoneName') as string,
      baseFee: Number(formData.get('baseFee')),
      freeShippingThreshold: Number(formData.get('freeShippingThreshold')),
      estimatedDays: formData.get('estimatedDays') as string,
      isActive: formData.get('isActive') === 'on'
    };

    try {
      if (editingShipping?.id) {
        await apiService.adminUpdateShippingRule(editingShipping.id, data);
        showNotification('Shipping rule updated');
      } else {
        await apiService.adminCreateShippingRule(data);
        showNotification('Shipping rule created');
      }
      setIsShippingModalOpen(false);
      setEditingShipping(null);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteShipping = async (id: string) => {
    if (!confirm('Delete this shipping rule?')) return;
    try {
      await apiService.adminDeleteShippingRule(id);
      showNotification('Shipping rule deleted');
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold uppercase tracking-wider">
            <Gift className="w-4 h-4" />
            <span>Dedicated Gifts Store E-Commerce</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Gifts Store Full Management
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Manage orders, categories, catalog inventory, promotional coupons, and delivery shipping costs.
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

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-800 overflow-x-auto pb-2">
        {[
          { id: 'dashboard', label: 'E-Commerce Dashboard', icon: ShoppingBag },
          { id: 'orders', label: 'Manage Orders', icon: Package },
          { id: 'categories', label: 'All Categories', icon: Layers },
          { id: 'products', label: 'All Products', icon: Gift },
          { id: 'coupons', label: 'Manage Coupons', icon: Percent },
          { id: 'shipping', label: 'All Shipping Costs', icon: Truck },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                isActive ? 'bg-rose-600 text-white shadow-md' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. DASHBOARD */}
      {activeTab === 'dashboard' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Total Gift Orders</div>
              <div className="text-2xl font-bold text-white mt-1">{stats.totalOrders}</div>
              <div className="text-[10px] text-emerald-400 mt-1">{stats.deliveredOrders} Delivered</div>
            </div>
            <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Total Sales Volume</div>
              <div className="text-2xl font-bold text-rose-300 mt-1">₹{Number(stats.salesTotal).toLocaleString()}</div>
              <div className="text-[10px] text-neutral-500 mt-1">Simulated Checkout (Demo)</div>
            </div>
            <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Pending Fulfillment</div>
              <div className="text-2xl font-bold text-amber-400 mt-1">{stats.pendingOrders}</div>
              <div className="text-[10px] text-neutral-400 mt-1">Requires Processing</div>
            </div>
            <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Low Stock Alert</div>
              <div className={`text-2xl font-bold mt-1 ${stats.lowStockCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stats.lowStockCount}
              </div>
              <div className="text-[10px] text-neutral-400 mt-1">&lt; 10 units in stock</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
              <div className="font-semibold text-white text-sm">Coupon Usage Snapshot</div>
              <div className="text-xs text-neutral-400 leading-relaxed">
                {stats.activeCoupons} promotional coupons are active. Total customer redemptions logged: <span className="text-white font-bold">{stats.totalCouponUses}</span>.
              </div>
              <button
                onClick={() => setActiveTab('coupons')}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
              >
                Configure Discount Codes →
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
              <div className="font-semibold text-white text-sm">Shipping Threshold Policy</div>
              <div className="text-xs text-neutral-400 leading-relaxed">
                Gifts Store automatically grants free shipping when order value exceeds ₹2000. Orders under ₹2000 incur a standard ₹150 delivery charge.
              </div>
              <button
                onClick={() => setActiveTab('shipping')}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
              >
                Adjust Shipping Rates →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. MANAGE ORDERS */}
      {activeTab === 'orders' && (
        <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
              <tr>
                <th className="py-3.5 px-4">Order ID &amp; Tracking</th>
                <th className="py-3.5 px-4">Customer &amp; Address</th>
                <th className="py-3.5 px-4">Items Ordered</th>
                <th className="py-3.5 px-4">Total &amp; Payment</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-500">
                    No orders recorded yet.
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
                            {it.quantity}x {it.product?.name || 'Gift item'} (₹{it.product?.price})
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">₹{o.totalAmount}</div>
                      <div className="text-[10px] text-emerald-400">{o.paymentStatus || 'Paid (Demo)'}</div>
                      {o.couponCode && (
                        <div className="text-[10px] text-rose-300">Coupon: {o.couponCode}</div>
                      )}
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

      {/* 3. ALL CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-xs text-neutral-400">
              Manage product grouping, display ordering, and category activation.
            </div>
            <button
              onClick={() => { setEditingCategory(null); setIsCategoryModalOpen(true); }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Category Name</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Sort Order</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {categories.map((c) => (
                  <tr key={c.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {c.name}
                      {c.description && <div className="text-[10px] text-neutral-500 font-normal">{c.description}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-neutral-400">{c.slug}</td>
                    <td className="py-3.5 px-4">{c.sort_order}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                        c.is_active ? 'bg-emerald-950 text-emerald-300' : 'bg-neutral-800 text-neutral-500'
                      }`}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => { setEditingCategory(c); setIsCategoryModalOpen(true); }}
                          className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(c.id)}
                          className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ALL PRODUCTS */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-xs text-neutral-400">
              Inventory management, pricing, SKU codes, and stock levels.
            </div>
            <button
              onClick={() => { setEditingProduct(null); setIsProductModalOpen(true); }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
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
                    <div className="text-[11px] text-rose-400 font-medium truncate">{p.category}</div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">SKU: {p.sku || 'N/A'}</div>
                    <div className="text-xs font-bold text-white mt-1">₹{p.price}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-neutral-800 text-neutral-400">
                  <span>Stock: <strong className={p.stockQuantity < 10 ? 'text-rose-400' : 'text-white'}>{p.stockQuantity ?? 50} units</strong></span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                    p.inStock ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-400'
                  }`}>
                    {p.inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    onClick={() => { setEditingProduct(p); setIsProductModalOpen(true); }}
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

      {/* 5. MANAGE COUPONS */}
      {activeTab === 'coupons' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-xs text-neutral-400">
              Configure promotional coupons, minimum order constraints, discount rules, and usage ceilings.
            </div>
            <button
              onClick={() => { setEditingCoupon(null); setIsCouponModalOpen(true); }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Coupon</span>
            </button>
          </div>

          <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Coupon Code</th>
                  <th className="py-3.5 px-4">Discount</th>
                  <th className="py-3.5 px-4">Min Order</th>
                  <th className="py-3.5 px-4">Usage (Used / Limit)</th>
                  <th className="py-3.5 px-4">Validity</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-white text-sm tracking-wider">{c.code}</div>
                      <div className="text-[10px] text-neutral-400">{c.description}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-rose-300">
                      {c.discount_type === 'percentage' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
                    </td>
                    <td className="py-3.5 px-4">₹{c.min_order_amount}</td>
                    <td className="py-3.5 px-4 font-medium">
                      {c.times_used} / {c.usage_limit}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                      {c.valid_from} to {c.valid_until}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                        c.is_active ? 'bg-emerald-950 text-emerald-300' : 'bg-neutral-800 text-neutral-500'
                      }`}>
                        {c.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => { setEditingCoupon(c); setIsCouponModalOpen(true); }}
                          className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. ALL SHIPPING COSTS */}
      {activeTab === 'shipping' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-xs text-neutral-400">
              Manage delivery charges, transit zones, and free-shipping order thresholds.
            </div>
            <button
              onClick={() => { setEditingShipping(null); setIsShippingModalOpen(true); }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Shipping Rule</span>
            </button>
          </div>

          <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
            <table className="w-full text-left text-xs text-neutral-300">
              <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Rule Name</th>
                  <th className="py-3.5 px-4">Coverage Zone</th>
                  <th className="py-3.5 px-4">Base Fee</th>
                  <th className="py-3.5 px-4">Free Shipping Threshold</th>
                  <th className="py-3.5 px-4">Estimated Transit</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {shippingRules.map((s) => (
                  <tr key={s.id} className="hover:bg-neutral-900/40">
                    <td className="py-3.5 px-4 font-semibold text-white">{s.name}</td>
                    <td className="py-3.5 px-4 text-neutral-300">{s.zone_name}</td>
                    <td className="py-3.5 px-4 font-bold text-white">₹{s.base_fee}</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-medium">Free over ₹{s.free_shipping_threshold}</td>
                    <td className="py-3.5 px-4 text-neutral-400">{s.estimated_days}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                        s.is_active ? 'bg-emerald-950 text-emerald-300' : 'bg-neutral-800 text-neutral-500'
                      }`}>
                        {s.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => { setEditingShipping(s); setIsShippingModalOpen(true); }}
                          className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteShipping(s.id)}
                          className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODALS ================= */}

      {/* PRODUCT MODAL */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-800">
              <h3 className="text-sm font-bold text-white">
                {editingProduct ? 'Edit Gifts Product' : 'Add New Gifts Product'}
              </h3>
              <button onClick={() => setIsProductModalOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Product Name</label>
                <input
                  name="name"
                  defaultValue={editingProduct?.name || ''}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Category</label>
                  <select
                    name="category"
                    defaultValue={editingProduct?.category || 'Flowers & Bouquets'}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  >
                    <option value="Flowers & Bouquets">Flowers &amp; Bouquets</option>
                    <option value="Gourmet Gifts">Gourmet Gifts</option>
                    <option value="Personalized Keepsakes">Personalized Keepsakes</option>
                    <option value="Jewelry & Accessories">Jewelry &amp; Accessories</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">SKU</label>
                  <input
                    name="sku"
                    defaultValue={editingProduct?.sku || ''}
                    placeholder="e.g. SKU-ROSE-01"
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
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Stock Quantity</label>
                  <input
                    name="stockQuantity"
                    type="number"
                    defaultValue={editingProduct?.stockQuantity ?? 50}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Image URL</label>
                <input
                  name="photoUrl"
                  defaultValue={editingProduct?.photoUrl || '/images/gift_roses_jewelry_1792255735319.jpg'}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Description</label>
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
                  id="prodInStock"
                  defaultChecked={editingProduct ? Boolean(editingProduct.inStock) : true}
                  className="rounded text-rose-600"
                />
                <label htmlFor="prodInStock" className="text-neutral-300">In Stock and available for customer checkout</label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-800">
              <h3 className="text-sm font-bold text-white">
                {editingCategory ? 'Edit Category' : 'Create Category'}
              </h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Category Name</label>
                <input
                  name="name"
                  defaultValue={editingCategory?.name || ''}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Description</label>
                <input
                  name="description"
                  defaultValue={editingCategory?.description || ''}
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Sort Order</label>
                <input
                  name="sortOrder"
                  type="number"
                  defaultValue={editingCategory?.sort_order || 1}
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  name="isActive"
                  id="catActive"
                  defaultChecked={editingCategory ? Boolean(editingCategory.is_active) : true}
                  className="rounded text-rose-600"
                />
                <label htmlFor="catActive" className="text-neutral-300">Category Active</label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COUPON MODAL */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-800">
              <h3 className="text-sm font-bold text-white">
                {editingCoupon ? 'Edit Coupon' : 'Create Promotional Coupon'}
              </h3>
              <button onClick={() => setIsCouponModalOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Coupon Code</label>
                <input
                  name="code"
                  defaultValue={editingCoupon?.code || ''}
                  required
                  placeholder="e.g. LUXURY20"
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white uppercase font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Discount Type</label>
                  <select
                    name="discountType"
                    defaultValue={editingCoupon?.discount_type || 'percentage'}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Discount Value</label>
                  <input
                    name="discountValue"
                    type="number"
                    defaultValue={editingCoupon?.discount_value || ''}
                    required
                    placeholder="e.g. 10 or 500"
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Min Order (₹)</label>
                  <input
                    name="minOrderAmount"
                    type="number"
                    defaultValue={editingCoupon?.min_order_amount ?? 1000}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Usage Limit</label>
                  <input
                    name="usageLimit"
                    type="number"
                    defaultValue={editingCoupon?.usage_limit ?? 100}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Valid From</label>
                  <input
                    name="validFrom"
                    type="date"
                    defaultValue={editingCoupon?.valid_from || '2026-01-01'}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Valid Until</label>
                  <input
                    name="validUntil"
                    type="date"
                    defaultValue={editingCoupon?.valid_until || '2027-12-31'}
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  name="isActive"
                  id="couponActive"
                  defaultChecked={editingCoupon ? Boolean(editingCoupon.is_active) : true}
                  className="rounded text-rose-600"
                />
                <label htmlFor="couponActive" className="text-neutral-300">Coupon Active</label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHIPPING RULE MODAL */}
      {isShippingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-800">
              <h3 className="text-sm font-bold text-white">
                {editingShipping ? 'Edit Shipping Rule' : 'Add Shipping Rule'}
              </h3>
              <button onClick={() => setIsShippingModalOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveShipping} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Rule Name</label>
                <input
                  name="name"
                  defaultValue={editingShipping?.name || 'Standard Delivery'}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Coverage Zone</label>
                <input
                  name="zoneName"
                  defaultValue={editingShipping?.zone_name || 'All India'}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Base Delivery Fee (₹)</label>
                  <input
                    name="baseFee"
                    type="number"
                    defaultValue={editingShipping?.base_fee ?? 150}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 uppercase font-semibold mb-1">Free Over Threshold (₹)</label>
                  <input
                    name="freeShippingThreshold"
                    type="number"
                    defaultValue={editingShipping?.free_shipping_threshold ?? 2000}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 uppercase font-semibold mb-1">Estimated Transit Days</label>
                <input
                  name="estimatedDays"
                  defaultValue={editingShipping?.estimated_days || '2-4 Days'}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  name="isActive"
                  id="shipActive"
                  defaultChecked={editingShipping ? Boolean(editingShipping.is_active) : true}
                  className="rounded text-rose-600"
                />
                <label htmlFor="shipActive" className="text-neutral-300">Rule Active</label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsShippingModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Save Shipping Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
