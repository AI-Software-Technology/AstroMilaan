import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Wallet
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AdminUsersView: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [reportedOnly, setReportedOnly] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const data = await apiService.adminGetUsers({
        search,
        role: roleFilter,
        status: statusFilter,
        reported: reportedOnly
      });
      setUsers(data.users);
    } catch (err: any) {
      console.error('Failed to load users:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter, reportedOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  const handleStatusToggle = async (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await apiService.adminUpdateUserStatus(userId, newStatus as any);
      setActionMessage(`User account successfully set to ${newStatus}.`);
      setTimeout(() => setActionMessage(null), 3500);
      loadUsers();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  const handleClearReport = async (userId: string) => {
    try {
      await apiService.adminModerateUserReport(userId, false);
      setActionMessage('Report cleared and resolved.');
      setTimeout(() => setActionMessage(null), 3500);
      loadUsers();
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">User &amp; Profile Directory</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Search, inspect, and moderate accounts across Matrimonial members and Astrology customers.
          </p>
        </div>
        <button
          onClick={loadUsers}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 self-start border border-neutral-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {actionMessage && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Filters & Search */}
      <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or city..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 focus:outline-none"
          >
            <option value="all">All Roles</option>
            <option value="member">Matrimonial Member</option>
            <option value="astrologer">Astrologer</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>

          <button
            type="button"
            onClick={() => setReportedOnly(!reportedOnly)}
            className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
              reportedOnly
                ? 'bg-rose-950/80 text-rose-300 border-rose-700'
                : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Reported Cases</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-300">
            <thead className="bg-neutral-900/80 text-neutral-400 uppercase tracking-wider text-[10px] border-b border-neutral-800 font-semibold">
              <tr>
                <th className="py-3.5 px-4">User Details</th>
                <th className="py-3.5 px-4">Role &amp; Tier</th>
                <th className="py-3.5 px-4">Contact &amp; Location</th>
                <th className="py-3.5 px-4">Balance / Minutes</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-500">
                    No users matching the selected filters found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-neutral-900/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-neutral-800 border border-neutral-700 overflow-hidden flex items-center justify-center font-bold text-white shrink-0">
                          {u.avatar_url ? (
                            <ImageWithFallback src={u.avatar_url} alt={`Avatar of ${u.full_name}`} fallbackTitle={u.full_name} className="w-9 h-9 rounded-full object-cover" />
                          ) : (
                            u.full_name?.charAt(0) || 'U'
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-white flex items-center gap-1.5">
                            <span>{u.full_name}</span>
                            {Boolean(u.is_reported) && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded-sm bg-rose-950 text-rose-300 border border-rose-800 flex items-center gap-1">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                Reported
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-neutral-400">{u.email}</div>
                          {u.report_reason && (
                            <div className="text-[10px] text-rose-400 mt-0.5">
                              Report reason: {u.report_reason}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <span className="inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-neutral-800 text-neutral-200 border border-neutral-700">
                          {u.role}
                        </span>
                        <div className="text-[11px] text-neutral-400">{u.membership_tier}</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5 text-[11px]">
                        <div className="flex items-center gap-1.5 text-neutral-300">
                          <Phone className="w-3 h-3 text-neutral-500" />
                          <span>{u.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-neutral-400">
                          <MapPin className="w-3 h-3 text-neutral-500" />
                          <span>{u.city || 'Not specified'}, {u.state || ''}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5 text-[11px]">
                        <div className="text-white font-medium">₹{u.wallet_balance} Wallet</div>
                        <div className="text-neutral-400">{u.calling_minutes} min calls</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        u.account_status === 'active'
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                          : 'bg-rose-950/80 text-rose-300 border border-rose-800/60'
                      }`}>
                        {u.account_status === 'active' ? (
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3 h-3 text-rose-400" />
                        )}
                        <span className="capitalize">{u.account_status}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {Boolean(u.is_reported) && (
                          <button
                            onClick={() => handleClearReport(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 transition-colors"
                          >
                            Resolve Report
                          </button>
                        )}
                        <button
                          onClick={() => handleStatusToggle(u.id, u.account_status)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            u.account_status === 'active'
                              ? 'bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800'
                              : 'bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-800'
                          }`}
                        >
                          {u.account_status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
