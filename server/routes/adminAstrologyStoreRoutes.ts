import { Router, Response } from 'express';
import { asCleanString } from '../db/database';
import { ProductModel, OrderModel } from '../db/models';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminAstrologyStoreRouter = Router();

// GET /api/admin/astrology-store/products
adminAstrologyStoreRouter.get('/products', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const raw = await ProductModel.find({ store_type: 'astrology' })
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();
    const products = raw.map(p => ({
      ...p,
      inStock: Boolean(p.in_stock),
      isActive: Boolean(p.is_active),
      salePrice: p.sale_price,
      stockQuantity: p.stock_quantity,
      photoUrl: p.photo_url,
      reviewsCount: p.reviews_count,
      specifications: p.specifications && typeof p.specifications === 'object' ? p.specifications : {},
    }));
    res.json({ products });
  } catch (error) {
    console.error('Failed to get astrology products:', error);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// POST /api/admin/astrology-store/products
adminAstrologyStoreRouter.post('/products', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const { name, category, sku, price, salePrice, stockQuantity, inStock, photoUrl, description, specifications } = req.body || {};

    const cleanName = asCleanString(name);
    if (!cleanName || !price) {
      res.status(400).json({ error: 'Name and price are required' });
      return;
    }

    const id = `astro_prod_${Date.now()}`;
    const now = new Date().toISOString();

    await ProductModel.create({
      id,
      store_type: 'astrology',
      name: cleanName,
      category: asCleanString(category) || 'Gemstones',
      category_id: 'cat_a_gemstones',
      sku: asCleanString(sku) || `SKU-ASTRO-${Date.now().toString().slice(-6)}`,
      price: Number(price),
      sale_price: salePrice ? Number(salePrice) : null,
      stock_quantity: stockQuantity !== undefined ? Number(stockQuantity) : 30,
      in_stock: inStock !== false,
      is_active: true,
      photo_url: asCleanString(photoUrl) || '/images/astro_gemstone_plate_1792255854529.jpg',
      description: typeof description === 'string' ? description : '',
      rating: 5.0,
      reviews_count: 0,
      specifications: specifications && typeof specifications === 'object' ? specifications : {},
      created_at: now,
      updated_at: now,
    });

    await logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_ASTROLOGY_PRODUCT', 'product', id, { name: cleanName, price });

    res.json({ success: true, message: 'Astrology product created', id });
  } catch (error) {
    console.error('Failed to create astrology product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/admin/astrology-store/products/:id
adminAstrologyStoreRouter.put('/products/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid product ID is required' });
      return;
    }

    const { name, category, sku, price, salePrice, stockQuantity, inStock, isActive, photoUrl, description, specifications } = req.body || {};

    const updateSet: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (name !== undefined) updateSet.name = String(name);
    if (category !== undefined) updateSet.category = String(category);
    if (sku !== undefined) updateSet.sku = sku ?? null;
    if (price !== undefined) updateSet.price = Number(price);
    if (salePrice !== undefined) updateSet.sale_price = salePrice ? Number(salePrice) : null;
    if (stockQuantity !== undefined) updateSet.stock_quantity = Number(stockQuantity);
    if (inStock !== undefined) updateSet.in_stock = Boolean(inStock);
    if (isActive !== undefined) updateSet.is_active = Boolean(isActive);
    if (photoUrl !== undefined) updateSet.photo_url = String(photoUrl);
    if (description !== undefined) updateSet.description = String(description);
    if (specifications !== undefined && typeof specifications === 'object') {
      updateSet.specifications = specifications;
    }

    await ProductModel.updateOne({ id, store_type: 'astrology' }, { $set: updateSet });

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_ASTROLOGY_PRODUCT', 'product', id, req.body);

    res.json({ success: true, message: 'Astrology product updated' });
  } catch (error) {
    console.error('Failed to update astrology product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/admin/astrology-store/products/:id
adminAstrologyStoreRouter.delete('/products/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid product ID is required' });
      return;
    }

    await ProductModel.deleteOne({ id, store_type: 'astrology' });

    await logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_ASTROLOGY_PRODUCT', 'product', id);

    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    console.error('Failed to delete astrology product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// GET /api/admin/astrology-store/orders
adminAstrologyStoreRouter.get('/orders', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const raw = await OrderModel.find({ store_type: 'astrology' })
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();
    const orders = raw.map(o => ({
      ...o,
      items: Array.isArray(o.items) ? o.items : [],
      orderDate: o.created_at,
      status: o.order_status,
      totalAmount: o.total_amount,
      shippingAddress: o.delivery_address,
      trackingNumber: o.tracking_number,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      paymentStatus: o.payment_status,
    }));
    res.json({ orders });
  } catch (error) {
    console.error('Failed to get astrology orders:', error);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// PATCH /api/admin/astrology-store/orders/:id/status
adminAstrologyStoreRouter.patch('/orders/:id/status', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid order ID is required' });
      return;
    }

    const status = asCleanString(req.body?.status);
    const paymentStatus = asCleanString(req.body?.paymentStatus);

    const validStatuses = ['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
      return;
    }

    const updateSet: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (status) updateSet.order_status = status;
    if (paymentStatus) updateSet.payment_status = paymentStatus;

    await OrderModel.updateOne({ id, store_type: 'astrology' }, { $set: updateSet });

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_ASTROLOGY_ORDER_STATUS', 'order', id, {
      status,
      paymentStatus,
    });

    res.json({ success: true, message: 'Astrology order status updated' });
  } catch (error) {
    console.error('Failed to update astrology order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});
