import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminDashboardRouter = Router();

adminDashboardRouter.get('/stats', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    // 1. Matrimonial Summary
    const totalMembers = (db.prepare("SELECT COUNT(*) as count FROM customer_users WHERE role = 'member'").get() as any).count;
    const verifiedMembers = (db.prepare("SELECT COUNT(*) as count FROM matrimonial_profiles WHERE verified = 1").get() as any).count;
    const pendingVerifications = (db.prepare("SELECT COUNT(*) as count FROM identity_verifications WHERE status = 'pending_review'").get() as any).count;
    const totalProfiles = (db.prepare("SELECT COUNT(*) as count FROM matrimonial_profiles").get() as any).count;
    const reportedProfiles = (db.prepare("SELECT COUNT(*) as count FROM matrimonial_profiles WHERE is_reported = 1").get() as any).count;
    const activeConnections = (db.prepare("SELECT COUNT(*) as count FROM connection_requests WHERE status = 'accepted'").get() as any).count;
    const pendingConnections = (db.prepare("SELECT COUNT(*) as count FROM connection_requests WHERE status = 'pending'").get() as any).count;

    // 2. Astrology Customer Summary
    const totalAstrologers = (db.prepare("SELECT COUNT(*) as count FROM astrologers").get() as any).count;
    const activeAstrologers = (db.prepare("SELECT COUNT(*) as count FROM astrologers WHERE status = 'approved' AND visibility = 'visible'").get() as any).count;
    const onlineAstrologers = (db.prepare("SELECT COUNT(*) as count FROM astrologers WHERE is_online = 1 AND status = 'approved'").get() as any).count;
    const pendingAstrologerApplications = (db.prepare("SELECT COUNT(*) as count FROM astrologers WHERE status = 'pending_review'").get() as any).count;
    const totalConsultations = (db.prepare("SELECT COUNT(*) as count FROM consultations").get() as any).count;
    const scheduledConsultations = (db.prepare("SELECT COUNT(*) as count FROM consultations WHERE status IN ('scheduled', 'requested')").get() as any).count;
    const completedConsultations = (db.prepare("SELECT COUNT(*) as count FROM consultations WHERE status = 'completed'").get() as any).count;
    const activeLiveSessions = (db.prepare("SELECT COUNT(*) as count FROM live_sessions WHERE status = 'live'").get() as any).count;

    // 3. Astrologer Portal Metrics
    const totalApplications = (db.prepare("SELECT COUNT(*) as count FROM astrologers").get() as any).count;
    const approvedApplicants = (db.prepare("SELECT COUNT(*) as count FROM astrologers WHERE status = 'approved'").get() as any).count;
    const pendingApplicants = (db.prepare("SELECT COUNT(*) as count FROM astrologers WHERE status = 'pending_review'").get() as any).count;
    const rejectedApplicants = (db.prepare("SELECT COUNT(*) as count FROM astrologers WHERE status = 'rejected'").get() as any).count;

    // 4. Gifts Store E-Commerce Metrics
    const giftsOrdersCount = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'gifts'").get() as any).count;
    const giftsPendingOrders = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'gifts' AND order_status IN ('Processing')").get() as any).count;
    const giftsCompletedOrders = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'gifts' AND order_status IN ('Delivered')").get() as any).count;
    const giftsRevenue = (db.prepare("SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE store_type = 'gifts'").get() as any).total;
    const giftsProductsCount = (db.prepare("SELECT COUNT(*) as count FROM products WHERE store_type = 'gifts'").get() as any).count;
    const giftsLowStockCount = (db.prepare("SELECT COUNT(*) as count FROM products WHERE store_type = 'gifts' AND stock_quantity < 10").get() as any).count;
    const activeCouponsCount = (db.prepare("SELECT COUNT(*) as count FROM coupons WHERE store_type = 'gifts' AND is_active = 1").get() as any).count;
    const giftsCategoriesCount = (db.prepare("SELECT COUNT(*) as count FROM categories WHERE store_type = 'gifts' AND is_active = 1").get() as any).count;

    // 5. Astrology Store Metrics
    const astroOrdersCount = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'astrology'").get() as any).count;
    const astroPendingOrders = (db.prepare("SELECT COUNT(*) as count FROM orders WHERE store_type = 'astrology' AND order_status IN ('Processing')").get() as any).count;
    const astroRevenue = (db.prepare("SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE store_type = 'astrology'").get() as any).total;
    const astroProductsCount = (db.prepare("SELECT COUNT(*) as count FROM products WHERE store_type = 'astrology'").get() as any).count;

    // 6. Flagged Moderation Counts
    const pendingFlaggedChats = (db.prepare("SELECT COUNT(*) as count FROM flagged_chats WHERE status = 'pending'").get() as any).count;

    res.json({
      matrimonial: {
        totalMembers,
        verifiedMembers,
        pendingVerifications,
        totalProfiles,
        reportedProfiles,
        activeConnections,
        pendingConnections
      },
      astrology: {
        totalAstrologers,
        activeAstrologers,
        onlineAstrologers,
        pendingAstrologerApplications,
        totalConsultations,
        scheduledConsultations,
        completedConsultations,
        activeLiveSessions
      },
      astrologerPortal: {
        totalApplications,
        approvedApplicants,
        pendingApplicants,
        rejectedApplicants,
        isDemoEarnings: true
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
        isDemoPayment: true
      },
      astrologyStore: {
        ordersCount: astroOrdersCount,
        pendingOrders: astroPendingOrders,
        salesTotal: astroRevenue,
        productsCount: astroProductsCount,
        isDemoPayment: true
      },
      moderation: {
        pendingFlaggedChats,
        reportedProfiles
      }
    });
  } catch (error) {
    console.error('Failed to get dashboard stats:', error);
    res.status(500).json({ error: 'Failed to retrieve dashboard statistics' });
  }
});
