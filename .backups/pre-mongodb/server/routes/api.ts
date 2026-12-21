import { Router } from 'express';
import { adminAuthRouter } from './adminAuthRoutes';
import { adminDashboardRouter } from './adminDashboardRoutes';
import { adminUserRouter } from './adminUserRoutes';
import { adminMatrimonialRouter } from './adminMatrimonialRoutes';
import { adminAstrologyRouter } from './adminAstrologyRoutes';
import { adminGiftsStoreRouter } from './adminGiftsStoreRoutes';
import { adminAstrologyStoreRouter } from './adminAstrologyStoreRoutes';
import { adminAuditRouter } from './adminAuditRoutes';
import { customerRouter } from './customerRoutes';
import { kundliRouter } from './kundliRoutes';

export const apiRouter = Router();

// Health check
apiRouter.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Free Kundli Ephemeris & PDF API (guest-accessible, rate-limited, no PII stored)
apiRouter.use('/kundli', kundliRouter);

// Admin Sub-routers
apiRouter.use('/admin/auth', adminAuthRouter);
apiRouter.use('/admin/dashboard', adminDashboardRouter);
apiRouter.use('/admin/users', adminUserRouter);
apiRouter.use('/admin/matrimonial', adminMatrimonialRouter);
apiRouter.use('/admin/astrology', adminAstrologyRouter);
apiRouter.use('/admin/gifts-store', adminGiftsStoreRouter);
apiRouter.use('/admin/astrology-store', adminAstrologyStoreRouter);
apiRouter.use('/admin/audit-logs', adminAuditRouter);

// Customer Platform Sub-router
apiRouter.use('/', customerRouter);
