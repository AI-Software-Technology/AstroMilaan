import { Router, Response } from 'express';
import mongoose from 'mongoose';
import {
  ALL_MODELS,
  CustomerUserModel,
  MatrimonialProfileModel,
  IdentityVerificationModel,
  ConnectionRequestModel,
  AstrologerModel,
  ConsultationModel,
  LiveSessionModel,
  OrderModel,
  ProductModel,
  CouponModel,
  CategoryModel,
  FlaggedChatModel,
} from '../db/models';
import { requireAdminAuth, requireSuperAdmin, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminDashboardRouter = Router();

// GET /api/admin/dashboard/db-status (Super Admin only — live MongoDB Atlas collection counts & ping, zero credentials)
adminDashboardRouter.get('/db-status', requireSuperAdmin, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const db = mongoose.connection.db;
    if (!db) {
      res.status(503).json({ error: 'MongoDB Atlas connection handle unavailable' });
      return;
    }

    const ping = await db.admin().ping();
    const existingCollections = (await db.listCollections().toArray()).map((c) => c.name).sort();
    const collectionCounts = await Promise.all(
      ALL_MODELS.map(async (model) => ({
        model: model.modelName,
        collection: model.collection.name,
        count: await (model as mongoose.Model<any>).countDocuments({}),
      }))
    );

    res.json({
      provider: 'mongodb-atlas',
      connected: mongoose.connection.readyState === 1,
      host: mongoose.connection.host,
      dbName: db.databaseName,
      pingOk: ping?.ok === 1,
      existingCollections,
      collectionCounts,
      totalDocuments: collectionCounts.reduce((sum, c) => sum + c.count, 0),
    });
  } catch (error) {
    console.error('Failed to get MongoDB Atlas status:', error);
    res.status(500).json({ error: 'Failed to retrieve MongoDB Atlas status' });
  }
});

adminDashboardRouter.get('/stats', requireAdminAuth, async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const [
      totalMembers,
      verifiedMembers,
      pendingVerifications,
      totalProfiles,
      reportedProfiles,
      activeConnections,
      pendingConnections,
      totalAstrologers,
      activeAstrologers,
      onlineAstrologers,
      pendingAstrologerApplications,
      totalConsultations,
      scheduledConsultations,
      completedConsultations,
      activeLiveSessions,
      approvedApplicants,
      rejectedApplicants,
      giftsOrdersCount,
      giftsPendingOrders,
      giftsCompletedOrders,
      giftsRevenueAgg,
      giftsProductsCount,
      giftsLowStockCount,
      activeCouponsCount,
      giftsCategoriesCount,
      astroOrdersCount,
      astroPendingOrders,
      astroRevenueAgg,
      astroProductsCount,
      pendingFlaggedChats,
    ] = await Promise.all([
      CustomerUserModel.countDocuments({ role: 'member' }),
      MatrimonialProfileModel.countDocuments({ verified: true }),
      IdentityVerificationModel.countDocuments({ status: 'pending_review' }),
      MatrimonialProfileModel.countDocuments({}),
      MatrimonialProfileModel.countDocuments({ is_reported: true }),
      ConnectionRequestModel.countDocuments({ status: 'accepted' }),
      ConnectionRequestModel.countDocuments({ status: 'pending' }),
      AstrologerModel.countDocuments({}),
      AstrologerModel.countDocuments({ status: 'approved', visibility: 'visible' }),
      AstrologerModel.countDocuments({ is_online: true, status: 'approved' }),
      AstrologerModel.countDocuments({ status: 'pending_review' }),
      ConsultationModel.countDocuments({}),
      ConsultationModel.countDocuments({ status: { $in: ['scheduled', 'requested'] } }),
      ConsultationModel.countDocuments({ status: 'completed' }),
      LiveSessionModel.countDocuments({ status: 'live' }),
      AstrologerModel.countDocuments({ status: 'approved' }),
      AstrologerModel.countDocuments({ status: 'rejected' }),
      OrderModel.countDocuments({ store_type: 'gifts' }),
      OrderModel.countDocuments({ store_type: 'gifts', order_status: 'Processing' }),
      OrderModel.countDocuments({ store_type: 'gifts', order_status: 'Delivered' }),
      OrderModel.aggregate<{ total: number }>([
        { $match: { store_type: 'gifts' } },
        { $group: { _id: null, total: { $sum: '$total_amount' } } },
      ]),
      ProductModel.countDocuments({ store_type: 'gifts' }),
      ProductModel.countDocuments({ store_type: 'gifts', stock_quantity: { $lt: 10 } }),
      CouponModel.countDocuments({ store_type: 'gifts', is_active: true }),
      CategoryModel.countDocuments({ store_type: 'gifts', is_active: true }),
      OrderModel.countDocuments({ store_type: 'astrology' }),
      OrderModel.countDocuments({ store_type: 'astrology', order_status: 'Processing' }),
      OrderModel.aggregate<{ total: number }>([
        { $match: { store_type: 'astrology' } },
        { $group: { _id: null, total: { $sum: '$total_amount' } } },
      ]),
      ProductModel.countDocuments({ store_type: 'astrology' }),
      FlaggedChatModel.countDocuments({ status: 'pending' }),
    ]);

    const giftsRevenue = giftsRevenueAgg[0]?.total ?? 0;
    const astroRevenue = astroRevenueAgg[0]?.total ?? 0;

    res.json({
      matrimonial: {
        totalMembers,
        verifiedMembers,
        pendingVerifications,
        totalProfiles,
        reportedProfiles,
        activeConnections,
        pendingConnections,
      },
      astrology: {
        totalAstrologers,
        activeAstrologers,
        onlineAstrologers,
        pendingAstrologerApplications,
        totalConsultations,
        scheduledConsultations,
        completedConsultations,
        activeLiveSessions,
      },
      astrologerPortal: {
        totalApplications: totalAstrologers,
        approvedApplicants,
        pendingApplicants: pendingAstrologerApplications,
        rejectedApplicants,
        isDemoEarnings: true,
      },
      giftsStore: {
        ordersCount: giftsOrdersCount,
        pendingOrders: giftsPendingOrders,
        completedOrders: giftsCompletedOrders,
        salesTotal: giftsRevenue,
        productsCount: giftsProductsCount,
        lowStockCount: giftsLowStockCount,
        activeCouponsCount,
        categoriesCount: giftsCategoriesCount,
        isDemoPayment: true,
      },
      astrologyStore: {
        ordersCount: astroOrdersCount,
        pendingOrders: astroPendingOrders,
        salesTotal: astroRevenue,
        productsCount: astroProductsCount,
        isDemoPayment: true,
      },
      moderation: {
        pendingFlaggedChats,
        reportedProfiles,
      },
    });
  } catch (error) {
    console.error('Failed to get dashboard stats:', error);
    res.status(500).json({ error: 'Failed to retrieve dashboard statistics' });
  }
});
