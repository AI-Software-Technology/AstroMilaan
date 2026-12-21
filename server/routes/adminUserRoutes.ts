import { Router, Response } from 'express';
import { asCleanString, escapeRegex } from '../db/database';
import { CustomerUserModel } from '../db/models';
import { requireAdminAuth, logAdminAction, AuthenticatedAdminRequest } from '../auth/adminAuth';

export const adminUserRouter = Router();

// GET /api/admin/users
adminUserRouter.get('/', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const search = asCleanString(req.query.search);
    const role = asCleanString(req.query.role);
    const status = asCleanString(req.query.status);
    const reported = asCleanString(req.query.reported);

    const filter: Record<string, unknown> = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { full_name: regex },
        { email: regex },
        { phone: regex },
        { city: regex },
      ];
    }

    if (role && role !== 'all') {
      filter.role = role;
    }

    if (status && status !== 'all') {
      filter.account_status = status;
    }

    if (reported === 'true') {
      filter.is_reported = 1;
    }

    const users = await CustomerUserModel.find(filter).sort({ created_at: -1 }).select('-_id').lean();
    res.json({ users });
  } catch (error) {
    console.error('Failed to list users:', error);
    res.status(500).json({ error: 'Failed to retrieve users list' });
  }
});

// PATCH /api/admin/users/:id/status
adminUserRouter.patch('/:id/status', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    const status = asCleanString(req.body?.status);

    if (!id) {
      res.status(400).json({ error: 'Valid user ID is required' });
      return;
    }

    if (!status || !['active', 'suspended'].includes(status)) {
      res.status(400).json({ error: 'Status must be active or suspended' });
      return;
    }

    const user = await CustomerUserModel.findOne({ id }).select('-_id').lean();
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await CustomerUserModel.updateOne(
      { id },
      { $set: { account_status: status, updated_at: new Date().toISOString() } }
    );

    await logAdminAction(req.admin!.id, req.admin!.email, 'UPDATE_USER_STATUS', 'customer_user', id, {
      previousStatus: user.account_status,
      newStatus: status,
    });

    res.json({ success: true, message: `User status updated to ${status}` });
  } catch (error) {
    console.error('Failed to update user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// PATCH /api/admin/users/:id/report
adminUserRouter.patch('/:id/report', requireAdminAuth, async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
  try {
    const id = asCleanString(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Valid user ID is required' });
      return;
    }

    const isReported = Boolean(req.body?.isReported);
    const reportReason = asCleanString(req.body?.reportReason) ?? null;

    await CustomerUserModel.updateOne(
      { id },
      {
        $set: {
          is_reported: isReported ? 1 : 0,
          report_reason: reportReason,
          updated_at: new Date().toISOString(),
        },
      }
    );

    await logAdminAction(req.admin!.id, req.admin!.email, 'MODERATE_USER_REPORT', 'customer_user', id, {
      isReported,
      reportReason,
    });

    res.json({ success: true, message: 'Report status updated' });
  } catch (error) {
    console.error('Failed to moderate user report:', error);
    res.status(500).json({ error: 'Failed to update report status' });
  }
});
