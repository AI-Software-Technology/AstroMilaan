import { Router, Request, Response, NextFunction } from 'express';
import { asCleanString } from '../db/database';
import {
  AuthenticatedAdminRequest,
  logAdminAction,
  requireAdminAuth,
} from '../auth/adminAuth';
import {
  mongoCustomerAccountStore,
  serializeSafeCustomer,
  type CustomerAccountStore,
} from '../services/customerAccountService';

export interface AdminCustomerRouterDeps {
  store?: CustomerAccountStore;
  adminAuthMiddleware?: (req: AuthenticatedAdminRequest, res: Response, next: NextFunction) => void | Promise<void>;
  auditLogger?: typeof logAdminAction;
  dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
}

function requireAdminRole(req: AuthenticatedAdminRequest, res: Response, next: NextFunction): void {
  const role = req.admin?.role;
  if (role !== 'super_admin' && role !== 'admin') {
    res.status(403).json({ error: 'Forbidden: ADMIN role required.' });
    return;
  }
  next();
}

export function createAdminCustomerRouter(deps: AdminCustomerRouterDeps = {}): Router {
  const router = Router();
  const store = deps.store || mongoCustomerAccountStore;
  const authMiddleware = deps.adminAuthMiddleware || requireAdminAuth;
  const recordAudit = deps.auditLogger || logAdminAction;
  const dataSource = deps.dataSource || 'mongodb-atlas';

  // Enforce Admin Auth + ADMIN role across every route in this router
  router.use(authMiddleware);
  router.use(requireAdminRole);

  // --------------------------------------------------------------------------
  // GET /api/admin/customers/stats
  // --------------------------------------------------------------------------
  router.get('/stats', async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const stats = await store.getCustomerStats();
      res.json({
        stats,
        dataSource,
      });
    } catch (err) {
      console.error('[AdminCustomers] Failed to load stats:', err);
      res.status(500).json({ error: 'Failed to retrieve customer registration statistics.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/admin/customers
  // Query params: page, limit, search, status (all|ACTIVE|INACTIVE|active|suspended),
  //               registrationDate (YYYY-MM-DD), dateFrom (YYYY-MM-DD), dateTo (YYYY-MM-DD)
  // --------------------------------------------------------------------------
  router.get('/', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const rawPage = req.query.page !== undefined ? Number(req.query.page) : 1;
      const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 20;

      if (!Number.isFinite(rawPage) || rawPage < 1 || !Number.isFinite(rawLimit) || rawLimit < 1 || rawLimit > 100) {
        res.status(400).json({ error: 'Invalid pagination parameters. Page must be >= 1 and limit between 1 and 100.' });
        return;
      }

      const search = asCleanString(req.query.search);
      const status = asCleanString(req.query.status);
      const registrationDate = asCleanString(req.query.registrationDate);
      const dateFrom = asCleanString(req.query.dateFrom);
      const dateTo = asCleanString(req.query.dateTo);

      if (status && !['all', 'active', 'inactive', 'suspended'].includes(status.toLowerCase())) {
        res.status(400).json({ error: 'Invalid status filter. Use all, ACTIVE, or INACTIVE.' });
        return;
      }

      for (const [label, val] of [
        ['registrationDate', registrationDate],
        ['dateFrom', dateFrom],
        ['dateTo', dateTo],
      ] as const) {
        if (val && !/^\d{4}-\d{2}-\d{2}$/.test(val)) {
          res.status(400).json({ error: `Invalid ${label} format. Expected YYYY-MM-DD.` });
          return;
        }
      }

      const result = await store.listCustomers({
        page: Math.floor(rawPage),
        limit: Math.floor(rawLimit),
        search,
        status,
        registrationDate,
        dateFrom,
        dateTo,
      });

      const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

      res.json({
        customers: result.items.map(serializeSafeCustomer),
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages,
          hasNextPage: result.page < totalPages,
          hasPrevPage: result.page > 1,
        },
        dataSource,
      });
    } catch (err) {
      console.error('[AdminCustomers] Failed to list customers:', err);
      res.status(500).json({ error: 'Failed to retrieve customers.' });
    }
  });

  // --------------------------------------------------------------------------
  // GET /api/admin/customers/:id
  // --------------------------------------------------------------------------
  router.get('/:id', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const id = asCleanString(req.params.id);
      if (!id || id.length > 100) {
        res.status(400).json({ error: 'Valid customer ID is required.' });
        return;
      }

      const customer = await store.findCustomerById(id);
      if (!customer) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }

      res.json({
        customer: serializeSafeCustomer(customer),
        dataSource,
      });
    } catch (err) {
      console.error('[AdminCustomers] Failed to load customer detail:', err);
      res.status(500).json({ error: 'Failed to retrieve customer details.' });
    }
  });

  // --------------------------------------------------------------------------
  // PATCH /api/admin/customers/:id/status
  // Accepts { status: 'ACTIVE' | 'INACTIVE' | 'active' | 'suspended' }
  // --------------------------------------------------------------------------
  router.patch('/:id/status', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const id = asCleanString(req.params.id);
      const rawStatus = asCleanString(req.body?.status) || asCleanString(req.body?.accountStatus);

      if (!id || id.length > 100) {
        res.status(400).json({ error: 'Valid customer ID is required.' });
        return;
      }

      if (!rawStatus) {
        res.status(400).json({ error: 'Account status is required (ACTIVE or INACTIVE).' });
        return;
      }

      const lower = rawStatus.toLowerCase();
      let dbStatus: 'active' | 'suspended' | null = null;
      if (lower === 'active') {
        dbStatus = 'active';
      } else if (lower === 'inactive' || lower === 'suspended') {
        dbStatus = 'suspended';
      }

      if (!dbStatus) {
        res.status(400).json({ error: 'Invalid status. Allowed values: ACTIVE or INACTIVE.' });
        return;
      }

      const existing = await store.findCustomerById(id);
      if (!existing) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }

      const updated = await store.updateCustomerStatus(id, dbStatus, new Date().toISOString());
      if (!updated) {
        res.status(404).json({ error: 'Customer not found.' });
        return;
      }

      // Revoke all active customer sessions immediately if account is deactivated
      if (dbStatus === 'suspended') {
        await store.deleteAllSessionsForCustomer(id);
      }

      await recordAudit(
        req.admin!.id,
        req.admin!.email,
        dbStatus === 'active' ? 'ACTIVATE_CUSTOMER' : 'DEACTIVATE_CUSTOMER',
        'customer',
        id,
        {
          previousStatus: existing.account_status,
          newStatus: dbStatus,
        }
      );

      res.json({
        success: true,
        customer: serializeSafeCustomer(updated),
        message: `Customer account ${dbStatus === 'active' ? 'activated' : 'deactivated'} successfully.`,
        dataSource,
      });
    } catch (err) {
      console.error('[AdminCustomers] Status update failed:', err);
      res.status(500).json({ error: 'Failed to update customer status.' });
    }
  });

  return router;
}

export const adminCustomerRouter = createAdminCustomerRouter();
