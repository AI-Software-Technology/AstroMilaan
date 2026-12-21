import React, { useEffect, useState } from 'react';
import { 
  Heart, 
  Sparkles, 
  GraduationCap, 
  Gift, 
  Gem, 
  Users, 
  ShieldCheck, 
  AlertTriangle, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  RefreshCw,
  ShoppingBag,
  ArrowRight
} from 'lucide-react';
import { apiService } from '../../services/apiService';
import { AdminRoute } from './AdminLayout';

interface AdminDashboardViewProps {
  navigate: (route: AdminRoute) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ navigate }) => {
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiService.adminGetDashboardStats();
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard statistics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-neutral-400 space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-rose-500" />
        <p className="text-sm">Fetching real-time platform metrics from database...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
        <h3 className="text-sm font-semibold text-white">Dashboard Load Error</h3>
        <p className="text-xs text-rose-200">{error || 'Unable to connect to server statistics'}</p>
        <button
          onClick={fetchStats}
          className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">Executive Dashboard</h1>
          <p className="text-xs text-neutral-400 mt-1">
            Live database-persisted analytics across Matrimonial, Astrology Customer, Astrologer Portal, and Stores.
          </p>
        </div>
        <button
          onClick={fetchStats}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 transition-colors self-start cursor-pointer border border-neutral-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Action Required Alert Banner if Pending Tasks Exist */}
      {(stats.matrimonial.pendingVerifications > 0 || stats.astrology.pendingAstrologerApplications > 0 || stats.giftsStore.pendingOrders > 0) && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/50 to-neutral-900 border border-amber-800/60 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Pending Operational Reviews</div>
              <div className="text-[11px] text-amber-200/80">
                {stats.matrimonial.pendingVerifications} verification submissions, {stats.astrology.pendingAstrologerApplications} astrologer applications, and {stats.giftsStore.pendingOrders} pending orders await action.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {stats.matrimonial.pendingVerifications > 0 && (
              <button
                onClick={() => navigate('/admin/matrimonial')}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Review Verifications
              </button>
            )}
            {stats.astrology.pendingAstrologerApplications > 0 && (
              <button
                onClick={() => navigate('/admin/astrologer-portal')}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Review Astrologers
              </button>
            )}
          </div>
        </div>
      )}

      {/* 5 Distinct Experience Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* 1. Matrimonial Platform */}
        <div className="rounded-2xl bg-neutral-950 border border-rose-900/40 p-5 space-y-4 hover:border-rose-800/80 transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
              <Heart className="w-4 h-4 fill-rose-500/30 text-rose-400" />
              <span>Matrimonial Experience</span>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-rose-500/10 text-rose-300 border border-rose-500/20">
              Live DB
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Total Members</div>
              <div className="text-xl font-bold text-white mt-1">{stats.matrimonial.totalMembers}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Verified Profiles</div>
              <div className="text-xl font-bold text-rose-300 mt-1">{stats.matrimonial.verifiedMembers}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Pending Verif.</div>
              <div className="text-xl font-bold text-amber-400 mt-1">{stats.matrimonial.pendingVerifications}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Active Connections</div>
              <div className="text-xl font-bold text-white mt-1">{stats.matrimonial.activeConnections}</div>
            </div>
          </div>

          <button
            onClick={() => navigate('/admin/matrimonial')}
            className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-300 hover:text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Manage Matrimonial Profiles & Content</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
          </button>
        </div>

        {/* 2. Astrology Customer Platform */}
        <div className="rounded-2xl bg-neutral-950 border border-amber-900/40 p-5 space-y-4 hover:border-amber-800/80 transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Astrology Customer Platform</span>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-amber-500/10 text-amber-300 border border-amber-500/20">
              Live DB
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Total Astrologers</div>
              <div className="text-xl font-bold text-white mt-1">{stats.astrology.totalAstrologers}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Online Now</div>
              <div className="text-xl font-bold text-emerald-400 mt-1">{stats.astrology.onlineAstrologers}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Consultations</div>
              <div className="text-xl font-bold text-white mt-1">{stats.astrology.totalConsultations}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Active Live Sessions</div>
              <div className="text-xl font-bold text-amber-300 mt-1">{stats.astrology.activeLiveSessions}</div>
            </div>
          </div>

          <button
            onClick={() => navigate('/admin/astrology')}
            className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-300 hover:text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Manage Consultations & Live Streams</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
          </button>
        </div>

        {/* 3. Astrologer Portal Experience */}
        <div className="rounded-2xl bg-neutral-950 border border-neutral-800 p-5 space-y-4 hover:border-neutral-700 transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm">
              <GraduationCap className="w-4 h-4 text-indigo-400" />
              <span>Astrologer Portal Management</span>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              Dedicated
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Approved Astrologers</div>
              <div className="text-xl font-bold text-emerald-400 mt-1">{stats.astrologerPortal.approvedApplicants}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Pending Review</div>
              <div className="text-xl font-bold text-amber-400 mt-1">{stats.astrologerPortal.pendingApplicants}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Rejected Applications</div>
              <div className="text-xl font-bold text-neutral-400 mt-1">{stats.astrologerPortal.rejectedApplicants}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Payout Model</div>
              <div className="text-xs font-semibold text-neutral-300 mt-2">85% Split (Demo)</div>
            </div>
          </div>

          <button
            onClick={() => navigate('/admin/astrologer-portal')}
            className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-300 hover:text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Review Applications & Practitioner Rates</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
          </button>
        </div>

        {/* 4. Gifts Store E-Commerce (Full Management) */}
        <div className="rounded-2xl bg-neutral-950 border border-rose-900/40 p-5 space-y-4 hover:border-rose-800/80 transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
              <Gift className="w-4 h-4 text-rose-400" />
              <span>Gifts Store E-Commerce</span>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-rose-500/10 text-rose-300 border border-rose-500/20">
              Separate Store
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Total Orders</div>
              <div className="text-xl font-bold text-white mt-1">{stats.giftsStore.ordersCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Sales Volume</div>
              <div className="text-xl font-bold text-rose-300 mt-1">₹{Number(stats.giftsStore.salesTotal).toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Pending Orders</div>
              <div className="text-xl font-bold text-amber-400 mt-1">{stats.giftsStore.pendingOrders}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Low Stock (&lt;10)</div>
              <div className={`text-xl font-bold mt-1 ${stats.giftsStore.lowStockCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stats.giftsStore.lowStockCount}
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/admin/gifts-store')}
            className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-300 hover:text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Orders, Products, Coupons &amp; Shipping</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
          </button>
        </div>

        {/* 5. Astrology Store */}
        <div className="rounded-2xl bg-neutral-950 border border-amber-900/40 p-5 space-y-4 hover:border-amber-800/80 transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
              <Gem className="w-4 h-4 text-amber-400" />
              <span>Astrology Store</span>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-amber-500/10 text-amber-300 border border-amber-500/20">
              Separate Store
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Total Orders</div>
              <div className="text-xl font-bold text-white mt-1">{stats.astrologyStore.ordersCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Sales Volume</div>
              <div className="text-xl font-bold text-amber-300 mt-1">₹{Number(stats.astrologyStore.salesTotal).toLocaleString()}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Pending Orders</div>
              <div className="text-xl font-bold text-amber-400 mt-1">{stats.astrologyStore.pendingOrders}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Relics &amp; Gems</div>
              <div className="text-xl font-bold text-white mt-1">{stats.astrologyStore.productsCount}</div>
            </div>
          </div>

          <button
            onClick={() => navigate('/admin/astrology-store')}
            className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-300 hover:text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Manage Sacred Products &amp; Orders</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
          </button>
        </div>

        {/* 6. Moderation & Trust Center */}
        <div className="rounded-2xl bg-neutral-950 border border-neutral-800 p-5 space-y-4 hover:border-neutral-700 transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Trust &amp; Moderation</span>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Security
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Reported Profiles</div>
              <div className="text-xl font-bold text-rose-400 mt-1">{stats.moderation.reportedProfiles}</div>
            </div>
            <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
              <div className="text-[11px] text-neutral-400">Flagged Chats</div>
              <div className="text-xl font-bold text-amber-400 mt-1">{stats.moderation.pendingFlaggedChats}</div>
            </div>
          </div>

          <p className="text-[11px] text-neutral-400 leading-relaxed">
            Admin access to user communication is restricted exclusively to user-flagged safety reports. Private chats remain uninspected.
          </p>

          <button
            onClick={() => navigate('/admin/users')}
            className="w-full py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-300 hover:text-white flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Open User Directory &amp; Moderation</span>
            <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
          </button>
        </div>

      </div>
    </div>
  );
};
