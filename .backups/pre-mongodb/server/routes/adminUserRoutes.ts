import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminUserRouter = Router();

// GET /api/admin/users
adminUserRouter.get('/', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { search, role, status, reported } = req.query;

    let query = 'SELECT * FROM customer_users WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR city LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (role && role !== 'all') {
      query += ' AND role = ?';
      params.push(role);
    }

    if (status && status !== 'all') {
      query += ' AND account_status = ?';
      params.push(status);
    }

    if (reported === 'true') {
      query += ' AND is_reported = 1';
    }

    query += ' ORDER BY created_at DESC';

    const users = db.prepare(query).all(...params);
    res.json({ users });
  } catch (error) {
    console.error('Failed to list users:', error);
    res.status(500).json({ error: 'Failed to retrieve users list' });
  }
});

// PATCH /api/admin/users/:id/status
adminUserRouter.patch('/:id/status', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'suspended'].includes(status)) {
      res.status(400).json({ error: 'Status must be active or suspended' });
      return;
    }

    const user = db.prepare('SELECT * FROM customer_users WHERE id = ?').get(id) as any;
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    db.prepare('UPDATE customer_users SET account_status = ?, updated_at = ? WHERE id = ?')
      .run(status, new Date().toISOString(), id);

    logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_USER_STATUS', 'customer_user', id, {
      previousStatus: user.account_status,
      newStatus: status
    });

    res.json({ success: true, message: `User status updated to ${status}` });
  } catch (error) {
    console.error('Failed to update user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// PATCH /api/admin/users/:id/report
adminUserRouter.patch('/:id/report', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response): void => {
  try {
    const { id } = req.params;
    const { isReported, reportReason } = req.body;

    db.prepare('UPDATE customer_users SET is_reported = ?, report_reason = ?, updated_at = ? WHERE id = ?')
      .run(isReported ? 1 : 0, reportReason || null, new Date().toISOString(), id);

    logAdminAction(req.admin!.id, req.admin!.email, 'MODERATE_USER_REPORT', 'customer_user', id, {
      isReported: Boolean(isReported),
      reportReason
    });

    res.json({ success: true, message: 'Report status updated' });
  } catch (error) {
    console.error('Failed to moderate user report:', error);
    res.status(500).json({ error: 'Failed to update report status' });
  }
});
