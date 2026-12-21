import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminGiftsStoreRouter = Router();

// GET /api/admin/gifts-store/stats
adminGiftsStoreRouter.get('/stats', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const totalOrders = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'gifts'").get() as any).count;
    const pendingOrders = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'gifts' AND order_status IN ('Processing')").get() as any).count;
    const deliveredOrders = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'gifts' AND order_status = 'Delivered'").get() as any).count;
    const cancelledOrders = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'gifts' AND order_status IN ('Cancelled', 'Returned')").get() as any).count;
    const salesTotal = (db.prepare("SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE store_type = 'gifts'").get() as any).total;
    const lowStockCount = (db.prepare("SELECT COUNT(*) as count FROM products WHERE store_type = 'gifts' AND stock_quantity < 10").get() as any).count;
    const totalProducts = (db.prepare("SELECT COUNT(*) as count FROM products WHERE store_type = 'gifts'").get() as any).count;
    const activeCoupons = (db.prepare("SELECT COUNT(*) as count FROM coupons WHERE store_type = 'gifts' AND is_active = 1").get() as any).count;
    const totalCouponUses = (db.prepare("SELECT COALESCE(SUM(times_used), 0) as uses FROM coupons WHERE store_type = 'gifts'").get() as any).uses;

    res.json({
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      salesTotal,
      lowStockCount,
      totalProducts,
      activeCoupons,
      totalCouponUses,
      isDemoPayment: true
    });
  } catch (error) {
    console.error('Failed to get gifts store stats:', error);
    res.status(500).json({ error: 'Failed to retrieve stats' });
  }
});

// GET /api/admin/gifts-store/orders
adminGiftsStoreRouter.get('/orders', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { status, search } = req.query;

    let query = "SELECT * FROM orders WHERE store_type = 'gifts'";
    const params: any[] = [];

    if (status && status !== 'all') {
      query += ' AND order_status = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (id LIKE ? OR tracking_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    query += ' ORDER BY created_at DESC';

    const raw = db.prepare(query).all(...params) as any[];
    const orders = raw.map(o => ({
      ...o,
      items: JSON.parse(o.items),
      orderDate: o.created_at,
      status: o.order_status,
      totalAmount: o.total_amount,
      shippingAddress: o.delivery_address,
      trackingNumber: o.tracking_number,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      customerEmail: o.customer_email,
      paymentStatus: o.payment_status,
      shippingFee: o.shipping_fee,
      discountAmount: o.discount_amount,
      couponCode: o.coupon_code
    }));

    res.json({ orders });
  } catch (error) {
    console.error('Failed to get gifts orders:', error);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// PATCH /api/admin/gifts-store/orders/:id/status
adminGiftsStoreRouter.patch('/orders/:id/status', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, paymentStatus } = req.body;

    const validStatuses = ['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
      return;
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (status) {
      updates.push('order_status = ?');
      params.push(status);
    }
    if (paymentStatus) {
      updates.push('payment_status = ?');
      params.push(paymentStatus);
    }

    updates.push('updated_at = ?');
    params.push(new Date().toISOString());
    params.push(id);

    db.prepare(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_GIFTS_ORDER_STATUS', 'order', id, { status, paymentStatus });

    res.json({ success: true, message: 'Order status updated' });
  } catch (error) {
    console.error('Failed to update order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// ================= CATEGORIES ================= //

// GET /api/admin/gifts-store/categories
adminGiftsStoreRouter.get('/categories', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const categories = db.prepare("SELECT * FROM categories WHERE store_type = 'gifts' ORDER BY sort_order ASC, created_at ASC").all();
    res.json({ categories });
  } catch (error) {
    console.error('Failed to get categories:', error);
    res.status(500).json({ error: 'Failed to retrieve categories' });
  }
});

// POST /api/admin/gifts-store/categories
adminGiftsStoreRouter.post('/categories', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { name, slug, description, sortOrder, isActive } = req.body;
    if (!name?.trim()) {
      res.status(400).json({ error: 'Category name is required' });
      return;
    }

    const id = `cat_g_${Date.now()}`;
    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO categories (id, store_type, name, slug, description, sort_order, is_active, created_at)
      VALUES (?, 'gifts', ?, ?, ?, ?, ?, ?)
    `).run(id, name.trim(), cleanSlug, description || null, sortOrder || 0, isActive !== false ? 1 : 0, now);

    logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_CATEGORY', 'category', id, { name });

    res.json({ success: true, message: 'Category created', id });
  } catch (error) {
    console.error('Failed to create category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// PUT /api/admin/gifts-store/categories/:id
adminGiftsStoreRouter.put('/categories/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { name, slug, description, sortOrder, isActive } = req.body;

    const cleanSlug = slug ? slug.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined;

    db.prepare(`
      UPDATE categories
      SET name = COALESCE(?, name),
          slug = COALESCE(?, slug),
          description = COALESCE(?, description),
          sort_order = COALESCE(?, sort_order),
          is_active = COALESCE(?, is_active)
      WHERE id = ? AND store_type = 'gifts'
    `).run(name ?? null, cleanSlug ?? null, description ?? null, sortOrder ?? null, isActive !== undefined ? (isActive ? 1 : 0) : null, id);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_CATEGORY', 'category', id, req.body);

    res.json({ success: true, message: 'Category updated' });
  } catch (error) {
    console.error('Failed to update category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// DELETE /api/admin/gifts-store/categories/:id
adminGiftsStoreRouter.delete('/categories/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;

    // Check if products exist in category
    const count = (db.prepare("SELECT COUNT(*) as count FROM products WHERE category_id = ?").get(id) as any).count;
    if (count > 0) {
      res.status(400).json({ error: `Cannot delete category: ${count} products are assigned to it. Reassign or delete those products first.` });
      return;
    }

    db.prepare("DELETE FROM categories WHERE id = ? AND store_type = 'gifts'").run(id);

    logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_CATEGORY', 'category', id);

    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    console.error('Failed to delete category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// ================= PRODUCTS ================= //

// GET /api/admin/gifts-store/products
adminGiftsStoreRouter.get('/products', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { search, category, inStock, lowStock } = req.query;

    let query = "SELECT * FROM products WHERE store_type = 'gifts'";
    const params: any[] = [];

    if (search) {
      query += ' AND (name LIKE ? OR sku LIKE ? OR description LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (inStock === 'true') {
      query += ' AND in_stock = 1';
    } else if (inStock === 'false') {
      query += ' AND in_stock = 0';
    }

    if (lowStock === 'true') {
      query += ' AND stock_quantity < 10';
    }

    query += ' ORDER BY created_at DESC';

    const raw = db.prepare(query).all(...params) as any[];
    const products = raw.map(p => ({
      ...p,
      inStock: Boolean(p.in_stock),
      isActive: Boolean(p.is_active),
      salePrice: p.sale_price,
      stockQuantity: p.stock_quantity,
      photoUrl: p.photo_url,
      reviewsCount: p.reviews_count,
      specifications: p.specifications ? JSON.parse(p.specifications) : {}
    }));

    res.json({ products });
  } catch (error) {
    console.error('Failed to get products:', error);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// POST /api/admin/gifts-store/products
adminGiftsStoreRouter.post('/products', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { name, category, categoryId, sku, price, salePrice, stockQuantity, inStock, photoUrl, description, specifications } = req.body;

    if (!name?.trim() || !price) {
      res.status(400).json({ error: 'Name and price are required' });
      return;
    }

    const id = `gift_${Date.now()}`;
    const now = new Date().toISOString();
    const finalSku = sku?.trim() || `SKU-${Date.now().toString().slice(-6)}`;

    db.prepare(`
      INSERT INTO products (
        id, store_type, name, category, category_id, sku, price, sale_price,
        stock_quantity, in_stock, is_active, photo_url, description, rating,
        reviews_count, specifications, created_at, updated_at
      ) VALUES (?, 'gifts', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 5.0, 0, ?, ?, ?)
    `).run(
      id,
      name.trim(),
      category || 'Flowers & Bouquets',
      categoryId || null,
      finalSku,
      Number(price),
      salePrice ? Number(salePrice) : null,
      stockQuantity !== undefined ? Number(stockQuantity) : 50,
      inStock !== false ? 1 : 0,
      photoUrl || '/images/gift_roses_jewelry_1792255735319.jpg',
      description || '',
      JSON.stringify(specifications || {}),
      now,
      now
    );

    logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_PRODUCT', 'product', id, { name, price });

    res.json({ success: true, message: 'Product created successfully', id });
  } catch (error) {
    console.error('Failed to create product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/admin/gifts-store/products/:id
adminGiftsStoreRouter.put('/products/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { name, category, categoryId, sku, price, salePrice, stockQuantity, inStock, isActive, photoUrl, description, specifications } = req.body;

    const existing = db.prepare("SELECT * FROM products WHERE id = ? AND store_type = 'gifts'").get(id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const updates: string[] = [];
    const params: any[] = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (category !== undefined) { updates.push('category = ?'); params.push(category); }
    if (categoryId !== undefined) { updates.push('category_id = ?'); params.push(categoryId); }
    if (sku !== undefined) { updates.push('sku = ?'); params.push(sku); }
    if (price !== undefined) { updates.push('price = ?'); params.push(Number(price)); }
    if (salePrice !== undefined) { updates.push('sale_price = ?'); params.push(salePrice ? Number(salePrice) : null); }
    if (stockQuantity !== undefined) { updates.push('stock_quantity = ?'); params.push(Number(stockQuantity)); }
    if (inStock !== undefined) { updates.push('in_stock = ?'); params.push(inStock ? 1 : 0); }
    if (isActive !== undefined) { updates.push('is_active = ?'); params.push(isActive ? 1 : 0); }
    if (photoUrl !== undefined) { updates.push('photo_url = ?'); params.push(photoUrl); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (specifications !== undefined) { updates.push('specifications = ?'); params.push(JSON.stringify(specifications)); }

    updates.push('updated_at = ?');
    params.push(new Date().toISOString());
    params.push(id);

    db.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_PRODUCT', 'product', id, req.body);

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (error) {
    console.error('Failed to update product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/admin/gifts-store/products/:id
adminGiftsStoreRouter.delete('/products/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    db.prepare("DELETE FROM products WHERE id = ? AND store_type = 'gifts'").run(id);

    logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_PRODUCT', 'product', id);

    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    console.error('Failed to delete product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// ================= COUPONS ================= //

// GET /api/admin/gifts-store/coupons
adminGiftsStoreRouter.get('/coupons', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const coupons = db.prepare("SELECT * FROM coupons WHERE store_type = 'gifts' ORDER BY created_at DESC").all();
    res.json({ coupons });
  } catch (error) {
    console.error('Failed to get coupons:', error);
    res.status(500).json({ error: 'Failed to retrieve coupons' });
  }
});

// POST /api/admin/gifts-store/coupons
adminGiftsStoreRouter.post('/coupons', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, validFrom, validUntil, isActive } = req.body;

    if (!code?.trim() || !discountValue || !discountType) {
      res.status(400).json({ error: 'Code, discount type, and discount value are required' });
      return;
    }

    const cleanCode = code.trim().toUpperCase();
    const existing = db.prepare('SELECT id FROM coupons WHERE code = ?').get(cleanCode);
    if (existing) {
      res.status(400).json({ error: `Coupon code '${cleanCode}' already exists` });
      return;
    }

    const id = `cpn_${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO coupons (
        id, store_type, code, description, discount_type, discount_value,
        min_order_amount, max_discount_amount, usage_limit, times_used,
        valid_from, valid_until, is_active, created_at
      ) VALUES (?, 'gifts', ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    `).run(
      id,
      cleanCode,
      description || null,
      discountType,
      Number(discountValue),
      minOrderAmount ? Number(minOrderAmount) : 0,
      maxDiscountAmount ? Number(maxDiscountAmount) : null,
      usageLimit ? Number(usageLimit) : 100,
      validFrom || now.split('T')[0],
      validUntil || '2027-12-31',
      isActive !== false ? 1 : 0,
      now
    );

    logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_COUPON', 'coupon', id, { code: cleanCode });

    res.json({ success: true, message: 'Coupon created successfully', id });
  } catch (error) {
    console.error('Failed to create coupon:', error);
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

// PUT /api/admin/gifts-store/coupons/:id
adminGiftsStoreRouter.put('/coupons/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, validFrom, validUntil, isActive } = req.body;

    const updates: string[] = [];
    const params: any[] = [];

    if (code !== undefined) { updates.push('code = ?'); params.push(code.trim().toUpperCase()); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (discountType !== undefined) { updates.push('discount_type = ?'); params.push(discountType); }
    if (discountValue !== undefined) { updates.push('discount_value = ?'); params.push(Number(discountValue)); }
    if (minOrderAmount !== undefined) { updates.push('min_order_amount = ?'); params.push(Number(minOrderAmount)); }
    if (maxDiscountAmount !== undefined) { updates.push('max_discount_amount = ?'); params.push(maxDiscountAmount ? Number(maxDiscountAmount) : null); }
    if (usageLimit !== undefined) { updates.push('usage_limit = ?'); params.push(Number(usageLimit)); }
    if (validFrom !== undefined) { updates.push('valid_from = ?'); params.push(validFrom); }
    if (validUntil !== undefined) { updates.push('valid_until = ?'); params.push(validUntil); }
    if (isActive !== undefined) { updates.push('is_active = ?'); params.push(isActive ? 1 : 0); }

    params.push(id);

    db.prepare(`UPDATE coupons SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_COUPON', 'coupon', id, req.body);

    res.json({ success: true, message: 'Coupon updated' });
  } catch (error) {
    console.error('Failed to update coupon:', error);
    res.status(500).json({ error: 'Failed to update coupon' });
  }
});

// DELETE /api/admin/gifts-store/coupons/:id
adminGiftsStoreRouter.delete('/coupons/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    db.prepare("DELETE FROM coupons WHERE id = ? AND store_type = 'gifts'").run(id);

    logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_COUPON', 'coupon', id);

    res.json({ success: true, message: 'Coupon deleted' });
  } catch (error) {
    console.error('Failed to delete coupon:', error);
    res.status(500).json({ error: 'Failed to delete coupon' });
  }
});

// ================= SHIPPING COSTS ================= //

// GET /api/admin/gifts-store/shipping
adminGiftsStoreRouter.get('/shipping', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const rules = db.prepare("SELECT * FROM shipping_rules WHERE store_type = 'gifts'").all();
    res.json({ rules });
  } catch (error) {
    console.error('Failed to get shipping rules:', error);
    res.status(500).json({ error: 'Failed to retrieve shipping rules' });
  }
});

// POST /api/admin/gifts-store/shipping
adminGiftsStoreRouter.post('/shipping', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { name, zoneName, baseFee, freeShippingThreshold, estimatedDays, isActive } = req.body;

    if (!name?.trim() || baseFee === undefined) {
      res.status(400).json({ error: 'Rule name and base fee are required' });
      return;
    }

    const id = `ship_g_${Date.now()}`;
    db.prepare(`
      INSERT INTO shipping_rules (id, store_type, name, zone_name, base_fee, free_shipping_threshold, estimated_days, is_active)
      VALUES (?, 'gifts', ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      name.trim(),
      zoneName || 'All India',
      Number(baseFee),
      freeShippingThreshold !== undefined ? Number(freeShippingThreshold) : 2000,
      estimatedDays || '2-4 Days',
      isActive !== false ? 1 : 0
    );

    logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_SHIPPING_RULE', 'shipping_rule', id, { name });

    res.json({ success: true, message: 'Shipping rule created', id });
  } catch (error) {
    console.error('Failed to create shipping rule:', error);
    res.status(500).json({ error: 'Failed to create shipping rule' });
  }
});

// PUT /api/admin/gifts-store/shipping/:id
adminGiftsStoreRouter.put('/shipping/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { name, zoneName, baseFee, freeShippingThreshold, estimatedDays, isActive } = req.body;

    const updates: string[] = [];
    const params: any[] = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (zoneName !== undefined) { updates.push('zone_name = ?'); params.push(zoneName); }
    if (baseFee !== undefined) { updates.push('base_fee = ?'); params.push(Number(baseFee)); }
    if (freeShippingThreshold !== undefined) { updates.push('free_shipping_threshold = ?'); params.push(Number(freeShippingThreshold)); }
    if (estimatedDays !== undefined) { updates.push('estimated_days = ?'); params.push(estimatedDays); }
    if (isActive !== undefined) { updates.push('is_active = ?'); params.push(isActive ? 1 : 0); }

    params.push(id);

    db.prepare(`UPDATE shipping_rules SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_SHIPPING_RULE', 'shipping_rule', id, req.body);

    res.json({ success: true, message: 'Shipping rule updated' });
  } catch (error) {
    console.error('Failed to update shipping rule:', error);
    res.status(500).json({ error: 'Failed to update shipping rule' });
  }
});

// DELETE /api/admin/gifts-store/shipping/:id
adminGiftsStoreRouter.delete('/shipping/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    db.prepare("DELETE FROM shipping_rules WHERE id = ? AND store_type = 'gifts'").run(id);

    logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_SHIPPING_RULE', 'shipping_rule', id);

    res.json({ success: true, message: 'Shipping rule deleted' });
  } catch (error) {
    console.error('Failed to delete shipping rule:', error);
    res.status(500).json({ error: 'Failed to delete shipping rule' });
  }
});
