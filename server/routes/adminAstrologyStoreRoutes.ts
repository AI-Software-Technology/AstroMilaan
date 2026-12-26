import { Router, Response, NextFunction } from 'express';
import { asCleanString, escapeRegex } from '../db/database';
import { ProductModel, OrderModel } from '../db/models';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';
import { recordAstrologyCustomerActivity } from '../services/astrologyActivityService';

export const adminAstrologyStoreRouter = Router();

function requireAstrologyAdminRole(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): void {
  const role = req.admin?.role;
  if (role !== 'super_admin' && role !== 'admin') {
    res.status(403).json({
      error: 'Forbidden: Admin or Super Admin role required for Astrology Store management.',
    });
    return;
  }
  next();
}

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
adminAstrologyStoreRouter.get('/orders', requireAdminAuth, requireAstrologyAdminRole, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const search = asCleanString(req.query.search);
    const status = asCleanString(req.query.status);
    const paymentStatus = asCleanString(req.query.paymentStatus);
    const dateFrom = asCleanString(req.query.dateFrom);
    const dateTo = asCleanString(req.query.dateTo);

    const filter: Record<string, unknown> = { store_type: 'astrology' };
    if (status && status !== 'all') {
      filter.order_status = status;
    }
    if (paymentStatus && paymentStatus !== 'all') {
      filter.payment_status = paymentStatus;
    }
    if (dateFrom || dateTo) {
      const range: Record<string, string> = {};
      if (dateFrom) range.$gte = new Date(`${dateFrom.slice(0, 10)}T00:00:00.000Z`).toISOString();
      if (dateTo) range.$lte = new Date(`${dateTo.slice(0, 10)}T23:59:59.999Z`).toISOString();
      filter.created_at = range;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { id: rx },
        { customer_id: rx },
        { customer_name: rx },
        { customer_email: rx },
        { customer_phone: rx },
        { tracking_number: rx },
      ];
    }

    const raw = await OrderModel.find(filter)
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();
    const orders = raw.map(o => ({
      ...o,
      items: Array.isArray(o.items) ? o.items : [],
      orderDate: o.created_at,
      status: o.order_status,
      orderStatus: o.order_status,
      deliveryStatus: o.delivery_status || o.order_status,
      subtotal: Number(o.subtotal ?? o.total_amount ?? 0),
      discountAmount: Number(o.discount_amount ?? 0),
      shippingFee: Number(o.shipping_fee ?? 0),
      totalAmount: Number(o.total_amount ?? 0),
      shippingAddress: o.delivery_address,
      trackingNumber: o.tracking_number,
      shippingCarrier: o.shipping_carrier || null,
      estimatedDelivery: o.estimated_delivery || null,
      statusTimeline: Array.isArray(o.status_timeline) ? o.status_timeline : [],
      customerId: o.customer_id || null,
      customerName: o.customer_name,
      customerEmail: o.customer_email || null,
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
adminAstrologyStoreRouter.patch('/orders/:id/status', requireAdminAuth, requireAstrologyAdminRole, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid order ID is required' });
      return;
    }

    const status = asCleanString(req.body?.status) || asCleanString(req.body?.orderStatus);
    const paymentStatus = asCleanString(req.body?.paymentStatus);
    const trackingNumber =
      req.body?.trackingNumber !== undefined ? asCleanString(req.body.trackingNumber) : undefined;
    const shippingCarrier =
      req.body?.shippingCarrier !== undefined ? asCleanString(req.body.shippingCarrier) : undefined;
    const estimatedDelivery =
      req.body?.estimatedDelivery !== undefined ? asCleanString(req.body.estimatedDelivery) : undefined;
    const deliveryStatus =
      req.body?.deliveryStatus !== undefined ? asCleanString(req.body.deliveryStatus) : undefined;
    const note = asCleanString(req.body?.note);

    const validStatuses = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned'];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
      return;
    }

    const validPaymentStatuses = ['Paid', 'Pending Payment', 'Pending', 'Failed', 'Refunded', 'Cancelled'];
    if (paymentStatus && !validPaymentStatuses.includes(paymentStatus)) {
      res.status(400).json({ error: `Invalid paymentStatus. Must be one of: ${validPaymentStatuses.join(', ')}` });
      return;
    }

    const existing = await OrderModel.findOne({ id, store_type: 'astrology' }).select('-_id').lean();
    if (!existing) {
      res.status(404).json({ error: 'Astrology Store order not found' });
      return;
    }

    const nowIso = new Date().toISOString();
    const updateSet: Record<string, unknown> = { updated_at: nowIso };
    if (status) {
      updateSet.order_status = status;
      if (!deliveryStatus) {
        updateSet.delivery_status = status;
      }
    }
    if (deliveryStatus) updateSet.delivery_status = deliveryStatus;
    if (paymentStatus) updateSet.payment_status = paymentStatus;
    if (trackingNumber !== undefined) updateSet.tracking_number = trackingNumber || existing.tracking_number;
    if (shippingCarrier !== undefined) updateSet.shipping_carrier = shippingCarrier || null;
    if (estimatedDelivery !== undefined) updateSet.estimated_delivery = estimatedDelivery || null;

    const currentTimeline = Array.isArray(existing.status_timeline) ? [...existing.status_timeline] : [];
    const timelineEntry = {
      status: status || deliveryStatus || (paymentStatus ? `Payment: ${paymentStatus}` : 'Tracking Updated'),
      timestamp: nowIso,
      note:
        note ||
        [
          status && status !== existing.order_status ? `Order status changed to ${status}` : null,
          paymentStatus && paymentStatus !== existing.payment_status ? `Payment marked ${paymentStatus}` : null,
          trackingNumber && trackingNumber !== existing.tracking_number ? `Tracking #${trackingNumber}` : null,
          shippingCarrier && shippingCarrier !== existing.shipping_carrier ? `Carrier: ${shippingCarrier}` : null,
        ]
          .filter(Boolean)
          .join(' · ') ||
        'Order details updated by Admin.',
    };
    currentTimeline.push(timelineEntry);
    updateSet.status_timeline = currentTimeline;

    const updated = await OrderModel.findOneAndUpdate(
      { id, store_type: 'astrology' },
      { $set: updateSet },
      { new: true }
    )
      .select('-_id')
      .lean();

    if (existing.customer_id && existing.customer_id.startsWith('astro_cust_')) {
      void recordAstrologyCustomerActivity({
        customerId: existing.customer_id,
        eventType: 'order_status_updated',
        title: `Order ${id} updated${status ? ` to ${status}` : ''}`,
        description: timelineEntry.note,
        referenceType: 'order',
        referenceId: id,
        actorRole: 'admin',
        metadata: {
          previousStatus: existing.order_status,
          newStatus: status || existing.order_status,
          paymentStatus: paymentStatus || existing.payment_status,
          trackingNumber: trackingNumber ?? existing.tracking_number,
        },
        createdAt: nowIso,
      });
    }

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_ASTROLOGY_ORDER_STATUS', 'order', id, {
      status,
      paymentStatus,
      trackingNumber,
      shippingCarrier,
      estimatedDelivery,
      note,
    });

    res.json({
      success: true,
      message: 'Astrology order updated successfully',
      order: updated
        ? {
            ...updated,
            items: Array.isArray(updated.items) ? updated.items : [],
            orderDate: updated.created_at,
            status: updated.order_status,
            orderStatus: updated.order_status,
            deliveryStatus: updated.delivery_status || updated.order_status,
            subtotal: Number(updated.subtotal ?? updated.total_amount ?? 0),
            discountAmount: Number(updated.discount_amount ?? 0),
            shippingFee: Number(updated.shipping_fee ?? 0),
            totalAmount: Number(updated.total_amount ?? 0),
            shippingAddress: updated.delivery_address,
            trackingNumber: updated.tracking_number,
            shippingCarrier: updated.shipping_carrier || null,
            estimatedDelivery: updated.estimated_delivery || null,
            statusTimeline: Array.isArray(updated.status_timeline) ? updated.status_timeline : [],
            customerId: updated.customer_id || null,
            customerName: updated.customer_name,
            customerEmail: updated.customer_email || null,
            customerPhone: updated.customer_phone,
            paymentStatus: updated.payment_status,
          }
        : undefined,
    });
  } catch (error) {
    console.error('Failed to update astrology order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});
