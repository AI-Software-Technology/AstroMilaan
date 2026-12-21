import { Router, Response } from 'express';
import { asCleanString } from '../db/database';
import { AdminAuditLogModel } from '../db/models';
import { requireAdminAuth, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminAuditRouter = Router();

// GET /api/admin/audit-logs
adminAuditRouter.get('/', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const action = asCleanString(req.query.action);
    const targetType = asCleanString(req.query.targetType);
    const parsedLimit = parseInt(String(req.query.limit ?? '100'), 10);
    const safeLimit = Number.isNaN(parsedLimit) ? 100 : Math.max(1, Math.min(500, parsedLimit));

    const filter: Record<string, unknown> = {};
    if (action && action !== 'all') {
      filter.action = action;
    }
    if (targetType && targetType !== 'all') {
      filter.target_type = targetType;
    }

    const logs = await AdminAuditLogModel.find(filter)
      .sort({ created_at: -1 })
      .limit(safeLimit)
      .select('-_id')
      .lean();

    res.json({ logs });
  } catch (error) {
    console.error('Failed to get audit logs:', error);
    res.status(500).json({ error: 'Failed to retrieve audit logs' });
  }
});
