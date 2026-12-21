import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminAstrologyStoreRouter = Router();

// GET /api/admin/astrology-store/products
adminAstrologyStoreRouter.get('/products', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const raw = db.prepare("SELECT * FROM products WHERE store_type = 'astrology' ORDER BY created_at DESC").all() as any[];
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
    console.error('Failed to get astrology products:', error);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// POST /api/admin/astrology-store/products
adminAstrologyStoreRouter.post('/products', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { name, category, sku, price, salePrice, stockQuantity, inStock, photoUrl, description, specifications } = req.body;

    if (!name?.trim() || !price) {
      res.status(400).json({ error: 'Name and price are required' });
      return;
    }

    const id = `astro_prod_${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO products (
        id, store_type, name, category, category_id, sku, price, sale_price,
        stock_quantity, in_stock, is_active, photo_url, description, rating,
        reviews_count, specifications, created_at, updated_at
      ) VALUES (?, 'astrology', ?, ?, 'cat_a_gemstones', ?, ?, ?, ?, ?, 1, ?, ?, 5.0, 0, ?, ?, ?)
    `).run(
      id,
      name.trim(),
      category || 'Gemstones',
      sku || `SKU-ASTRO-${Date.now().toString().slice(-6)}`,
      Number(price),
      salePrice ? Number(salePrice) : null,
      stockQuantity !== undefined ? Number(stockQuantity) : 30,
      inStock !== false ? 1 : 0,
      photoUrl || '/images/astro_gemstone_plate_1792255854529.jpg',
      description || '',
      JSON.stringify(specifications || {}),
      now,
      now
    );

    logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_ASTROLOGY_PRODUCT', 'product', id, { name, price });

    res.json({ success: true, message: 'Astrology product created', id });
  } catch (error) {
    console.error('Failed to create astrology product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/admin/astrology-store/products/:id
adminAstrologyStoreRouter.put('/products/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { name, category, sku, price, salePrice, stockQuantity, inStock, isActive, photoUrl, description, specifications } = req.body;

    const updates: string[] = [];
    const params: any[] = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (category !== undefined) { updates.push('category = ?'); params.push(category); }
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

    db.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ? AND store_type = 'astrology'`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_ASTROLOGY_PRODUCT', 'product', id, req.body);

    res.json({ success: true, message: 'Astrology product updated' });
  } catch (error) {
    console.error('Failed to update astrology product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/admin/astrology-store/products/:id
adminAstrologyStoreRouter.delete('/products/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    db.prepare("DELETE FROM products WHERE id = ? AND store_type = 'astrology'").run(id);

    logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_ASTROLOGY_PRODUCT', 'product', id);

    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    console.error('Failed to delete astrology product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// GET /api/admin/astrology-store/orders
adminAstrologyStoreRouter.get('/orders', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const raw = db.prepare("SELECT * FROM orders WHERE store_type = 'astrology' ORDER BY created_at DESC").all() as any[];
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
      paymentStatus: o.payment_status
    }));
    res.json({ orders });
  } catch (error) {
    console.error('Failed to get astrology orders:', error);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// PATCH /api/admin/astrology-store/orders/:id/status
adminAstrologyStoreRouter.patch('/orders/:id/status', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { status, paymentStatus } = req.body;

    const updates: string[] = [];
    const params: any[] = [];

    if (status) { updates.push('order_status = ?'); params.push(status); }
    if (paymentStatus) { updates.push('payment_status = ?'); params.push(paymentStatus); }

    updates.push('updated_at = ?');
    params.push(new Date().toISOString());
    params.push(id);

    db.prepare(`UPDATE orders SET ${updates.join(', ')} WHERE id = ? AND store_type = 'astrology'`).run(...params);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_ASTROLOGY_ORDER_STATUS', 'order', id, { status, paymentStatus });

    res.json({ success: true, message: 'Astrology order status updated' });
  } catch (error) {
    console.error('Failed to update astrology order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});
