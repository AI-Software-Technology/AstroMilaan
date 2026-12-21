import { Router, Response } from 'express';
import { asCleanString, escapeRegex } from '../db/database';
import {
  OrderModel,
  ProductModel,
  CouponModel,
  CategoryModel,
  ShippingRuleModel,
} from '../db/models';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminGiftsStoreRouter = Router();

// GET /api/admin/gifts-store/stats
adminGiftsStoreRouter.get('/stats', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      salesAgg,
      lowStockCount,
      totalProducts,
      activeCoupons,
      couponUsesAgg,
    ] = await Promise.all([
      OrderModel.countDocuments({ store_type: 'gifts' }),
      OrderModel.countDocuments({ store_type: 'gifts', order_status: 'Processing' }),
      OrderModel.countDocuments({ store_type: 'gifts', order_status: 'Delivered' }),
      OrderModel.countDocuments({ store_type: 'gifts', order_status: { $in: ['Cancelled', 'Returned'] } }),
      OrderModel.aggregate<{ total: number }>([
        { $match: { store_type: 'gifts' } },
        { $group: { _id: null, total: { $sum: '$total_amount' } } },
      ]),
      ProductModel.countDocuments({ store_type: 'gifts', stock_quantity: { $lt: 10 } }),
      ProductModel.countDocuments({ store_type: 'gifts' }),
      CouponModel.countDocuments({ store_type: 'gifts', is_active: true }),
      CouponModel.aggregate<{ uses: number }>([
        { $match: { store_type: 'gifts' } },
        { $group: { _id: null, uses: { $sum: '$times_used' } } },
      ]),
    ]);

    res.json({
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      salesTotal: salesAgg[0]?.total ?? 0,
      lowStockCount,
      totalProducts,
      activeCoupons,
      totalCouponUses: couponUsesAgg[0]?.uses ?? 0,
      isDemoPayment: true,
    });
  } catch (error) {
    console.error('Failed to get gifts store stats:', error);
    res.status(500).json({ error: 'Failed to retrieve stats' });
  }
});

// GET /api/admin/gifts-store/orders
adminGiftsStoreRouter.get('/orders', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const status = asCleanString(req.query.status);
    const search = asCleanString(req.query.search);

    const filter: Record<string, unknown> = { store_type: 'gifts' };

    if (status && status !== 'all') {
      filter.order_status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { id: regex },
        { tracking_number: regex },
        { customer_name: regex },
        { customer_phone: regex },
      ];
    }

    const raw = await OrderModel.find(filter).sort({ created_at: -1 }).select('-_id').lean();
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
      customerEmail: o.customer_email,
      paymentStatus: o.payment_status,
      shippingFee: o.shipping_fee,
      discountAmount: o.discount_amount,
      couponCode: o.coupon_code,
    }));

    res.json({ orders });
  } catch (error) {
    console.error('Failed to get gifts orders:', error);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// PATCH /api/admin/gifts-store/orders/:id/status
adminGiftsStoreRouter.patch('/orders/:id/status', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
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

    await OrderModel.updateOne({ id }, { $set: updateSet });

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_GIFTS_ORDER_STATUS', 'order', id, {
      status,
      paymentStatus,
    });

    res.json({ success: true, message: 'Order status updated' });
  } catch (error) {
    console.error('Failed to update order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// ================= CATEGORIES ================= //

// GET /api/admin/gifts-store/categories
adminGiftsStoreRouter.get('/categories', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const categories = await CategoryModel.find({ store_type: 'gifts' })
      .sort({ sort_order: 1, created_at: 1 })
      .select('-_id')
      .lean();
    res.json({ categories });
  } catch (error) {
    console.error('Failed to get categories:', error);
    res.status(500).json({ error: 'Failed to retrieve categories' });
  }
});

// POST /api/admin/gifts-store/categories
adminGiftsStoreRouter.post('/categories', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const name = asCleanString(req.body?.name);
    const slug = asCleanString(req.body?.slug);
    const description = asCleanString(req.body?.description) ?? null;
    const sortOrder = req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : 0;
    const isActive = req.body?.isActive !== false;

    if (!name) {
      res.status(400).json({ error: 'Category name is required' });
      return;
    }

    const id = `cat_g_${Date.now()}`;
    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const now = new Date().toISOString();

    await CategoryModel.create({
      id,
      store_type: 'gifts',
      name,
      slug: cleanSlug,
      description,
      sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
      is_active: isActive,
      created_at: now,
    });

    await logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_CATEGORY', 'category', id, { name });

    res.json({ success: true, message: 'Category created', id });
  } catch (error) {
    console.error('Failed to create category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// PUT /api/admin/gifts-store/categories/:id
adminGiftsStoreRouter.put('/categories/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid category ID is required' });
      return;
    }

    const { name, slug, description, sortOrder, isActive } = req.body || {};
    const updateSet: Record<string, unknown> = {};

    if (name !== undefined && typeof name === 'string') updateSet.name = name.trim();
    if (slug !== undefined && typeof slug === 'string') {
      updateSet.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }
    if (description !== undefined) updateSet.description = description;
    if (sortOrder !== undefined) updateSet.sort_order = Number(sortOrder);
    if (isActive !== undefined) updateSet.is_active = Boolean(isActive);

    if (Object.keys(updateSet).length > 0) {
      await CategoryModel.updateOne({ id, store_type: 'gifts' }, { $set: updateSet });
    }

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_CATEGORY', 'category', id, req.body);

    res.json({ success: true, message: 'Category updated' });
  } catch (error) {
    console.error('Failed to update category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// DELETE /api/admin/gifts-store/categories/:id
adminGiftsStoreRouter.delete('/categories/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid category ID is required' });
      return;
    }

    const count = await ProductModel.countDocuments({ category_id: id });
    if (count > 0) {
      res.status(400).json({
        error: `Cannot delete category: ${count} products are assigned to it. Reassign or delete those products first.`,
      });
      return;
    }

    await CategoryModel.deleteOne({ id, store_type: 'gifts' });

    await logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_CATEGORY', 'category', id);

    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    console.error('Failed to delete category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// ================= PRODUCTS ================= //

// GET /api/admin/gifts-store/products
adminGiftsStoreRouter.get('/products', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const search = asCleanString(req.query.search);
    const category = asCleanString(req.query.category);
    const inStock = asCleanString(req.query.inStock);
    const lowStock = asCleanString(req.query.lowStock);

    const filter: Record<string, unknown> = { store_type: 'gifts' };

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { sku: regex }, { description: regex }];
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (inStock === 'true') {
      filter.in_stock = true;
    } else if (inStock === 'false') {
      filter.in_stock = false;
    }

    if (lowStock === 'true') {
      filter.stock_quantity = { $lt: 10 };
    }

    const raw = await ProductModel.find(filter).sort({ created_at: -1 }).select('-_id').lean();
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
    console.error('Failed to get products:', error);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// POST /api/admin/gifts-store/products
adminGiftsStoreRouter.post('/products', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const { name, category, categoryId, sku, price, salePrice, stockQuantity, inStock, photoUrl, description, specifications } = req.body || {};

    const cleanName = asCleanString(name);
    if (!cleanName || !price) {
      res.status(400).json({ error: 'Name and price are required' });
      return;
    }

    const id = `gift_${Date.now()}`;
    const now = new Date().toISOString();
    const finalSku = asCleanString(sku) || `SKU-${Date.now().toString().slice(-6)}`;

    await ProductModel.create({
      id,
      store_type: 'gifts',
      name: cleanName,
      category: asCleanString(category) || 'Flowers & Bouquets',
      category_id: asCleanString(categoryId) ?? null,
      sku: finalSku,
      price: Number(price),
      sale_price: salePrice ? Number(salePrice) : null,
      stock_quantity: stockQuantity !== undefined ? Number(stockQuantity) : 50,
      in_stock: inStock !== false,
      is_active: true,
      photo_url: asCleanString(photoUrl) || '/images/gift_roses_jewelry_1792255735319.jpg',
      description: typeof description === 'string' ? description : '',
      rating: 5.0,
      reviews_count: 0,
      specifications: specifications && typeof specifications === 'object' ? specifications : {},
      created_at: now,
      updated_at: now,
    });

    await logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_PRODUCT', 'product', id, { name: cleanName, price });

    res.json({ success: true, message: 'Product created successfully', id });
  } catch (error) {
    console.error('Failed to create product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/admin/gifts-store/products/:id
adminGiftsStoreRouter.put('/products/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid product ID is required' });
      return;
    }

    const { name, category, categoryId, sku, price, salePrice, stockQuantity, inStock, isActive, photoUrl, description, specifications } = req.body || {};

    const existing = await ProductModel.findOne({ id, store_type: 'gifts' }).select('id').lean();
    if (!existing) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const updateSet: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (name !== undefined) updateSet.name = String(name);
    if (category !== undefined) updateSet.category = String(category);
    if (categoryId !== undefined) updateSet.category_id = categoryId ?? null;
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

    await ProductModel.updateOne({ id, store_type: 'gifts' }, { $set: updateSet });

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_PRODUCT', 'product', id, req.body);

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (error) {
    console.error('Failed to update product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/admin/gifts-store/products/:id
adminGiftsStoreRouter.delete('/products/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid product ID is required' });
      return;
    }

    await ProductModel.deleteOne({ id, store_type: 'gifts' });

    await logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_PRODUCT', 'product', id);

    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    console.error('Failed to delete product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// ================= COUPONS ================= //

// GET /api/admin/gifts-store/coupons
adminGiftsStoreRouter.get('/coupons', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const coupons = await CouponModel.find({ store_type: 'gifts' }).sort({ created_at: -1 }).select('-_id').lean();
    res.json({ coupons });
  } catch (error) {
    console.error('Failed to get coupons:', error);
    res.status(500).json({ error: 'Failed to retrieve coupons' });
  }
});

// POST /api/admin/gifts-store/coupons
adminGiftsStoreRouter.post('/coupons', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, validFrom, validUntil, isActive } = req.body || {};

    const cleanCodeRaw = asCleanString(code);
    const cleanDiscountType = asCleanString(discountType);

    if (!cleanCodeRaw || !discountValue || !cleanDiscountType || !['percentage', 'fixed'].includes(cleanDiscountType)) {
      res.status(400).json({ error: 'Code, discount type (percentage or fixed), and discount value are required' });
      return;
    }

    const cleanCode = cleanCodeRaw.toUpperCase();
    const existing = await CouponModel.findOne({ code: cleanCode }).select('id').lean();
    if (existing) {
      res.status(400).json({ error: `Coupon code '${cleanCode}' already exists` });
      return;
    }

    const id = `cpn_${Date.now()}`;
    const now = new Date().toISOString();

    await CouponModel.create({
      id,
      store_type: 'gifts',
      code: cleanCode,
      description: asCleanString(description) ?? null,
      discount_type: cleanDiscountType as 'percentage' | 'fixed',
      discount_value: Number(discountValue),
      min_order_amount: minOrderAmount ? Number(minOrderAmount) : 0,
      max_discount_amount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
      usage_limit: usageLimit ? Number(usageLimit) : 100,
      times_used: 0,
      valid_from: asCleanString(validFrom) || now.split('T')[0],
      valid_until: asCleanString(validUntil) || '2027-12-31',
      is_active: isActive !== false,
      created_at: now,
    });

    await logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_COUPON', 'coupon', id, { code: cleanCode });

    res.json({ success: true, message: 'Coupon created successfully', id });
  } catch (error) {
    console.error('Failed to create coupon:', error);
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

// PUT /api/admin/gifts-store/coupons/:id
adminGiftsStoreRouter.put('/coupons/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid coupon ID is required' });
      return;
    }

    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, validFrom, validUntil, isActive } = req.body || {};

    const updateSet: Record<string, unknown> = {};
    if (code !== undefined && typeof code === 'string') updateSet.code = code.trim().toUpperCase();
    if (description !== undefined) updateSet.description = description;
    if (discountType !== undefined) updateSet.discount_type = discountType;
    if (discountValue !== undefined) updateSet.discount_value = Number(discountValue);
    if (minOrderAmount !== undefined) updateSet.min_order_amount = Number(minOrderAmount);
    if (maxDiscountAmount !== undefined) updateSet.max_discount_amount = maxDiscountAmount ? Number(maxDiscountAmount) : null;
    if (usageLimit !== undefined) updateSet.usage_limit = Number(usageLimit);
    if (validFrom !== undefined) updateSet.valid_from = String(validFrom);
    if (validUntil !== undefined) updateSet.valid_until = String(validUntil);
    if (isActive !== undefined) updateSet.is_active = Boolean(isActive);

    if (Object.keys(updateSet).length > 0) {
      await CouponModel.updateOne({ id }, { $set: updateSet });
    }

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_COUPON', 'coupon', id, req.body);

    res.json({ success: true, message: 'Coupon updated' });
  } catch (error) {
    console.error('Failed to update coupon:', error);
    res.status(500).json({ error: 'Failed to update coupon' });
  }
});

// DELETE /api/admin/gifts-store/coupons/:id
adminGiftsStoreRouter.delete('/coupons/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid coupon ID is required' });
      return;
    }

    await CouponModel.deleteOne({ id, store_type: 'gifts' });

    await logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_COUPON', 'coupon', id);

    res.json({ success: true, message: 'Coupon deleted' });
  } catch (error) {
    console.error('Failed to delete coupon:', error);
    res.status(500).json({ error: 'Failed to delete coupon' });
  }
});

// ================= SHIPPING COSTS ================= //

// GET /api/admin/gifts-store/shipping
adminGiftsStoreRouter.get('/shipping', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const rules = await ShippingRuleModel.find({ store_type: 'gifts' }).select('-_id').lean();
    res.json({ rules });
  } catch (error) {
    console.error('Failed to get shipping rules:', error);
    res.status(500).json({ error: 'Failed to retrieve shipping rules' });
  }
});

// POST /api/admin/gifts-store/shipping
adminGiftsStoreRouter.post('/shipping', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const { name, zoneName, baseFee, freeShippingThreshold, estimatedDays, isActive } = req.body || {};

    const cleanName = asCleanString(name);
    if (!cleanName || baseFee === undefined) {
      res.status(400).json({ error: 'Rule name and base fee are required' });
      return;
    }

    const id = `ship_g_${Date.now()}`;
    await ShippingRuleModel.create({
      id,
      store_type: 'gifts',
      name: cleanName,
      zone_name: asCleanString(zoneName) || 'All India',
      base_fee: Number(baseFee),
      free_shipping_threshold: freeShippingThreshold !== undefined ? Number(freeShippingThreshold) : 2000,
      estimated_days: asCleanString(estimatedDays) || '2-4 Days',
      is_active: isActive !== false,
    });

    await logAdminAction(req.admin!.id, req.admin!.email, 'CREATE_SHIPPING_RULE', 'shipping_rule', id, { name: cleanName });

    res.json({ success: true, message: 'Shipping rule created', id });
  } catch (error) {
    console.error('Failed to create shipping rule:', error);
    res.status(500).json({ error: 'Failed to create shipping rule' });
  }
});

// PUT /api/admin/gifts-store/shipping/:id
adminGiftsStoreRouter.put('/shipping/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid shipping rule ID is required' });
      return;
    }

    const { name, zoneName, baseFee, freeShippingThreshold, estimatedDays, isActive } = req.body || {};
    const updateSet: Record<string, unknown> = {};

    if (name !== undefined) updateSet.name = String(name);
    if (zoneName !== undefined) updateSet.zone_name = String(zoneName);
    if (baseFee !== undefined) updateSet.base_fee = Number(baseFee);
    if (freeShippingThreshold !== undefined) updateSet.free_shipping_threshold = Number(freeShippingThreshold);
    if (estimatedDays !== undefined) updateSet.estimated_days = String(estimatedDays);
    if (isActive !== undefined) updateSet.is_active = Boolean(isActive);

    if (Object.keys(updateSet).length > 0) {
      await ShippingRuleModel.updateOne({ id }, { $set: updateSet });
    }

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_SHIPPING_RULE', 'shipping_rule', id, req.body);

    res.json({ success: true, message: 'Shipping rule updated' });
  } catch (error) {
    console.error('Failed to update shipping rule:', error);
    res.status(500).json({ error: 'Failed to update shipping rule' });
  }
});

// DELETE /api/admin/gifts-store/shipping/:id
adminGiftsStoreRouter.delete('/shipping/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid shipping rule ID is required' });
      return;
    }

    await ShippingRuleModel.deleteOne({ id, store_type: 'gifts' });

    await logAdminAction(req.admin!.id, req.admin!.email, 'DELETE_SHIPPING_RULE', 'shipping_rule', id);

    res.json({ success: true, message: 'Shipping rule deleted' });
  } catch (error) {
    console.error('Failed to delete shipping rule:', error);
    res.status(500).json({ error: 'Failed to delete shipping rule' });
  }
});
