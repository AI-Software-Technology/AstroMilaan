import { Router } from 'express';
import { getDatabaseStatus, requireDatabaseReady } from '../db/database';
import { adminAuthRouter } from './adminAuthRoutes';
import { adminDashboardRouter } from './adminDashboardRoutes';
import { adminUserRouter } from './adminUserRoutes';
import { adminMatrimonialRouter } from './adminMatrimonialRoutes';
import { adminAstrologyRouter } from './adminAstrologyRoutes';
import { adminGiftsStoreRouter } from './adminGiftsStoreRoutes';
import { adminAstrologyStoreRouter } from './adminAstrologyStoreRoutes';
import { adminAuditRouter } from './adminAuditRoutes';
import { customerRouter } from './customerRoutes';
import { walletConsultationRouter } from './walletConsultationRoutes';
import { kundliRouter } from './kundliRoutes';
import { kundliMatchingRouter } from './kundliMatchingRoutes';
import { panchangRouter } from './panchangRoutes';
import { choghadiyaRouter } from './choghadiyaRoutes';
import { rahuKaalRouter } from './rahuKaalRoutes';
import { tithiRouter } from './tithiRoutes';
import { vaarRouter } from './vaarRoutes';
import { shubhMuhuratRouter } from './shubhMuhuratRoutes';
import { numerologyRouter } from './numerologyRoutes';
import { calculatorsRouter } from './calculatorsRoutes';
import { birthProfilesRouter } from './birthProfilesRoutes';
import { devDemoRouter } from '../dev/devDemoSandbox';

export const apiRouter = Router();

// Health check (always available; reports live MongoDB Atlas connection status without exposing credentials)
apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: {
      provider: 'mongodb-atlas',
      ...getDatabaseStatus(),
    },
  });
});

// Free Kundli, Kundli Matching & Today Panchang Ephemeris APIs (stateless/cached, guest-accessible, rate-limited)
apiRouter.use('/kundli', kundliRouter);
apiRouter.use('/kundli-matching', kundliMatchingRouter);
apiRouter.use('/panchang', panchangRouter);
apiRouter.use('/choghadiya', choghadiyaRouter);
apiRouter.use('/rahu-kaal', rahuKaalRouter);
apiRouter.use('/tithi', tithiRouter);
apiRouter.use('/vaar', vaarRouter);
apiRouter.use('/shubh-muhurat', shubhMuhuratRouter);
apiRouter.use('/numerology', numerologyRouter);
apiRouter.use('/calculators', calculatorsRouter);
apiRouter.use('/birth-profiles', requireDatabaseReady, birthProfilesRouter);

// Admin Sub-routers (fail closed with HTTP 503 if MongoDB Atlas is unavailable)
apiRouter.use('/admin/auth', requireDatabaseReady, adminAuthRouter);
apiRouter.use('/admin/dashboard', requireDatabaseReady, adminDashboardRouter);
apiRouter.use('/admin/users', requireDatabaseReady, adminUserRouter);
apiRouter.use('/admin/matrimonial', requireDatabaseReady, adminMatrimonialRouter);
apiRouter.use('/admin/astrology', requireDatabaseReady, adminAstrologyRouter);
apiRouter.use('/admin/gifts-store', requireDatabaseReady, adminGiftsStoreRouter);
apiRouter.use('/admin/astrology-store', requireDatabaseReady, adminAstrologyStoreRouter);
apiRouter.use('/admin/audit-logs', requireDatabaseReady, adminAuditRouter);

// Development-only demo sandbox (NEVER mounted in production; does not replace MongoDB Atlas routes)
if (process.env.NODE_ENV !== 'production') {
  apiRouter.use('/dev-demo', devDemoRouter);
}

// Customer Auth, Wallet Eligibility & Full Astrologer Profile Sub-router (fail closed with HTTP 503 if MongoDB Atlas is unavailable)
apiRouter.use('/', requireDatabaseReady, walletConsultationRouter);

// Customer Platform Sub-router (fail closed with HTTP 503 if MongoDB Atlas is unavailable)
apiRouter.use('/', requireDatabaseReady, customerRouter);
