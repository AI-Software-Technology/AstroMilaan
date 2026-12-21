import React, { useEffect, useState } from 'react';
import { ScrollText, RefreshCw, Filter, ShieldCheck, Clock, User } from 'lucide-react';
import { apiService } from '../../services/apiService';

export const AdminAuditLogView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('all');
  const [targetTypeFilter, setTargetTypeFilter] = useState('all');

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const data = await apiService.adminGetAuditLogs({
        action: actionFilter,
        targetType: targetTypeFilter,
        limit: 150
      });
      setLogs(data.logs);
    } catch (err: any) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [actionFilter, targetTypeFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <ScrollText className="w-4 h-4" />
            <span>Administrative Governance</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Security &amp; Audit Trail
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Immutable chronicle of critical administrator actions: approvals, status changes, inventory edits, and moderation interventions.
          </p>
        </div>
        <button
          onClick={loadLogs}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 self-start border border-neutral-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Trail</span>
        </button>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <Filter className="w-3.5 h-3.5 text-neutral-500" />
          <span>Filter by:</span>
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 focus:outline-none"
        >
          <option value="all">All Actions</option>
          <option value="LOGIN">Login / Authentication</option>
          <option value="UPDATE_USER_STATUS">User Status Change</option>
          <option value="REVIEW_VERIFICATION">Verification Review</option>
          <option value="UPDATE_ASTROLOGER">Astrologer Approval/Update</option>
          <option value="UPDATE_GIFTS_ORDER_STATUS">Order Status Change</option>
          <option value="CREATE_PRODUCT">Product Creation</option>
          <option value="CREATE_COUPON">Coupon Management</option>
          <option value="UPDATE_HOMEPAGE_CONTENT">Homepage Copy Edit</option>
          <option value="MODERATE_FLAGGED_CHAT">Chat Moderation</option>
        </select>

        <select
          value={targetTypeFilter}
          onChange={(e) => setTargetTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 focus:outline-none"
        >
          <option value="all">All Entity Targets</option>
          <option value="admin_user">Admin Account</option>
          <option value="customer_user">Customer Account</option>
          <option value="verification">Verification Request</option>
          <option value="astrologer">Astrologer</option>
          <option value="order">Store Order</option>
          <option value="product">Store Product</option>
          <option value="coupon">Promotional Coupon</option>
          <option value="flagged_chat">Flagged Chat</option>
          <option value="content">Homepage Content</option>
        </select>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
        <table className="w-full text-left text-xs text-neutral-300">
          <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
            <tr>
              <th className="py-3.5 px-4">Timestamp</th>
              <th className="py-3.5 px-4">Admin Email</th>
              <th className="py-3.5 px-4">Action</th>
              <th className="py-3.5 px-4">Target Type &amp; ID</th>
              <th className="py-3.5 px-4">Audit Payload / Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/60 font-mono text-[11px]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500 font-sans">
                  No audit log entries matching filters recorded.
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id} className="hover:bg-neutral-900/40">
                  <td className="py-3 px-4 text-neutral-400 whitespace-nowrap">
                    {l.created_at?.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="py-3 px-4 text-white font-sans font-medium whitespace-nowrap">
                    {l.admin_email}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-block px-2 py-0.5 rounded-sm bg-neutral-900 border border-neutral-700 text-cyan-300 font-semibold text-[10px]">
                      {l.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-neutral-300">
                    <span className="text-neutral-500 uppercase text-[10px]">{l.target_type}:</span> {l.target_id}
                  </td>
                  <td className="py-3 px-4 text-neutral-400 max-w-md truncate">
                    {l.details ? JSON.stringify(l.details) : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
