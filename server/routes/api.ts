import { Router } from 'express';
import { getDatabaseStatus, requireDatabaseReady } from '../db/database';
import { adminAuthRouter } from './adminAuthRoutes';
import { adminDashboardRouter } from './adminDashboardRoutes';
import { adminUserRouter } from './adminUserRoutes';
import { adminCustomerRouter } from './adminCustomerRoutes';
import { adminMatrimonialRouter } from './adminMatrimonialRoutes';
import { adminAstrologyRouter } from './adminAstrologyRoutes';
import { adminAstrologyCustomerRouter } from './adminAstrologyCustomerRoutes';
import { adminGiftsStoreRouter } from './adminGiftsStoreRoutes';
import { adminAstrologyStoreRouter } from './adminAstrologyStoreRoutes';
import { adminAuditRouter } from './adminAuditRoutes';
import { customerRouter } from './customerRoutes';
import { customerAccountRouter } from './customerAccountRoutes';
import { astrologyAuthRouter } from './astrologyAuthRoutes';
import { astrologyCustomerPortalRouter } from './astrologyCustomerPortalRoutes';
import { astrologerPublicRouter } from './astrologerPublicRoutes';
import { astrologerAuthRouter } from './astrologerAuthRoutes';
import { astrologerPortalRouter } from './astrologerPortalRoutes';
import { walletConsultationRouter } from './walletConsultationRoutes';
import { emailSystemRouter } from './emailSystemRoutes';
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

// Centralized Gmail SMTP Diagnostics & Static Email Template Previews
apiRouter.use('/email', emailSystemRouter);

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
apiRouter.use('/admin/customers', requireDatabaseReady, adminCustomerRouter);
apiRouter.use('/admin/astrology-customers', requireDatabaseReady, adminAstrologyCustomerRouter);
apiRouter.use('/admin/matrimonial', requireDatabaseReady, adminMatrimonialRouter);
apiRouter.use('/admin/astrology', requireDatabaseReady, adminAstrologyRouter);
apiRouter.use('/admin/gifts-store', requireDatabaseReady, adminGiftsStoreRouter);
apiRouter.use('/admin/astrology-store', requireDatabaseReady, adminAstrologyStoreRouter);
apiRouter.use('/admin/audit-logs', requireDatabaseReady, adminAuditRouter);

// Development-only demo sandbox (NEVER mounted in production; does not replace MongoDB Atlas routes)
if (process.env.NODE_ENV !== 'production') {
  apiRouter.use('/dev-demo', devDemoRouter);
}

// Dedicated Astrology Customer Authentication & Portal Sub-routers (strictly isolated from Matrimonial/Astrologer/Admin)
apiRouter.use('/astrology/auth', requireDatabaseReady, astrologyAuthRouter);
apiRouter.use('/astrology/customer', requireDatabaseReady, astrologyCustomerPortalRouter);

// Dedicated Astrologer Onboarding, Authentication & Portal Sub-routers (strictly isolated from Customer/Matrimonial/Admin)
apiRouter.use('/astrologers', requireDatabaseReady, astrologerPublicRouter);
apiRouter.use('/astrologer/auth', requireDatabaseReady, astrologerAuthRouter);
apiRouter.use('/astrologer/portal', requireDatabaseReady, astrologerPortalRouter);

// Milestone A Customer Registration, Login, Session & Dev OTP Sub-router (fail closed with HTTP 503 if Atlas is unavailable)
apiRouter.use('/customers', requireDatabaseReady, customerAccountRouter);

// Customer Auth, Wallet Eligibility & Full Astrologer Profile Sub-router (fail closed with HTTP 503 if MongoDB Atlas is unavailable)
apiRouter.use('/', requireDatabaseReady, walletConsultationRouter);

// Customer Platform Sub-router (fail closed with HTTP 503 if MongoDB Atlas is unavailable)
apiRouter.use('/', requireDatabaseReady, customerRouter);
