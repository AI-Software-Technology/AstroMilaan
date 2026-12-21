import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminAuditRouter = Router();

// GET /api/admin/audit-logs
adminAuditRouter.get('/', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { action, targetType, limit = 100 } = req.query;

    let query = 'SELECT * FROM admin_audit_logs WHERE 1=1';
    const params: any[] = [];

    if (action && action !== 'all') {
      query += ' AND action = ?';
      params.push(action);
    }

    if (targetType && targetType !== 'all') {
      query += ' AND target_type = ?';
      params.push(targetType);
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(Number(limit));

    const raw = db.prepare(query).all(...params) as any[];
    const logs = raw.map(l => ({
      ...l,
      details: l.details ? JSON.parse(l.details) : null
    }));

    res.json({ logs });
  } catch (error) {
    console.error('Failed to get audit logs:', error);
    res.status(500).json({ error: 'Failed to retrieve audit logs' });
  }
});
