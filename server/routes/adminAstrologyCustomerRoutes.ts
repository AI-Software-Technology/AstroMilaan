/**
 * ASTRO MILAAN — Admin Astrology Management Routes (`/api/admin/astrology-customers`)
 *
 * Strictly protected by existing Admin authentication (`requireAdminAuth`) + Admin RBAC (`super_admin | admin`).
 * Queries ONLY the dedicated `astrology_customers` collection and genuinely linked
 * consultations, Astrology Store (`store_type: 'astrology'`) orders, wallet transactions,
 * and persistent `astrology_customer_activities`.
 * Never mixes Matrimonial Customers. Never exposes password_hash, password_salt, OTP hashes,
 * session tokens, or payment credentials.
 */
import { Router, type Response, type NextFunction } from 'express';
import {
  AstrologyCustomerActivityModel,
  AstrologyCustomerModel,
  AstrologyCustomerSessionModel,
  ConsultationModel,
  OrderModel,
  WalletTransactionModel,
  type IAstrologyCustomer,
  type IConsultation,
  type IOrder,
  type IWalletTransaction,
  type WalletTransactionStatus,
} from '../db/models';
import { escapeRegex } from '../db/database';
import {
  logAdminAction,
  requireAdminAuth,
  type AuthenticatedAdminRequest,
} from '../auth/adminAuth';
import { serializeSafeAstrologyCustomer } from '../auth/astrologyCustomerAuth';
import {
  buildAstrologyWalletSummary,
  getAuthorizedCustomerIds,
  serializeCustomerAddress,
  serializeCustomerConsultation,
  serializeCustomerOrder,
} from '../services/astrologyCustomerPortalService';
import {
  buildCustomerActivityTimeline,
  type AstrologyActivityTimelineItem,
} from '../services/astrologyActivityService';

export interface AdminAstrologyCustomerStats {
  totalCustomers: number;
  activeCustomers: number;
  suspendedCustomers: number;
  pendingVerificationCustomers: number;
  newRegistrations7d: number;
  todayRegistrations: number;
  verifiedCustomers: number;
  incompleteProfiles: number;
}

export interface AdminAstrologyOverviewMetrics {
  range: 'all' | 'today' | '7d' | '30d' | 'custom';
  dateFrom: string | null;
  dateTo: string | null;
  totalRegisteredCustomers: number;
  activeCustomers: number;
  newRegistrations: number;
  totalProductOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalWalletRecharge: number;
  totalWalletSpending: number;
  totalWalletBalance: number;
  totalConsultations: number;
  upcomingConsultations: number;
  completedConsultations: number;
  ambiguousReferences: {
    unlinkedOrdersCount: number;
    unlinkedConsultationsCount: number;
    unlinkedWalletTxCount: number;
  };
}

export interface AdminAstrologyCustomerAggregates {
  totalConsultations: number;
  totalOrders: number;
  totalWalletRecharge: number;
  totalWalletSpending: number;
  lastActivity: string | null;
}

export interface AdminAstrologyWalletLedgerRow {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  currentWalletBalance: number;
  type: 'credit' | 'debit';
  status: WalletTransactionStatus;
  rechargeAmount: number;
  bonusAmount: number;
  totalCreditedAmount: number;
  amount: number;
  balanceAfter: number | null;
  description: string;
  referenceId: string | null;
  orderId: string | null;
  paymentProvider: string | null;
  paymentMethod: string | null;
  paymentReference: string | null;
  isTestMode: boolean;
  failureReason: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface AdminAstrologyWalletSummaryTotals {
  totalRecharged: number;
  totalSpent: number;
  totalBonusCredited: number;
  totalWalletBalance: number;
  completedCount: number;
  pendingCount: number;
  failedCount: number;
  cancelledCount: number;
}

export interface AdminAstrologyOrderRow {
  id: string;
  storeType: 'astrology';
  trackingNumber: string;
  shippingCarrier: string | null;
  estimatedDelivery: string | null;
  customerId: string | null;
  isLinkedAstrologyCustomer: boolean;
  customerName: string;
  customerEmail: string | null;
  customerMobile: string | null;
  deliveryAddress: string;
  items: unknown[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  deliveryStatus: string;
  statusTimeline: Array<{ status: string; timestamp: string; note?: string | null }>;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAstrologyConsultationRow {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string | null;
  customerMobile: string | null;
  customerPhotoUrl: string | null;
  astrologerId: string;
  astrologerName: string;
  astrologerPhoto: string;
  astrologerTitle: string;
  type: 'chat' | 'audio' | 'video';
  scheduledDate: string;
  scheduledTimeSlot: string;
  durationMinutes: number;
  amount: number;
  paymentStatus: string;
  bookingStatus: string;
  completionStatus: 'completed' | 'upcoming' | 'cancelled' | 'declined';
  notes: string | null;
  birthDetails: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAstrologyCustomerStore {
  getStats: () => Promise<AdminAstrologyCustomerStats>;
  getOverview: (query: {
    range?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => Promise<AdminAstrologyOverviewMetrics>;
  listCustomers: (query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    verification?: string;
    completion?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => Promise<{
    items: IAstrologyCustomer[];
    aggregatesByCustomerId: Record<string, AdminAstrologyCustomerAggregates>;
    total: number;
    page: number;
    limit: number;
  }>;
  listWalletTransactions: (query: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => Promise<{
    items: AdminAstrologyWalletLedgerRow[];
    totals: AdminAstrologyWalletSummaryTotals;
    total: number;
    page: number;
    limit: number;
  }>;
  listOrders: (query: {
    page?: number;
    limit?: number;
    search?: string;
    orderStatus?: string;
    paymentStatus?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => Promise<{
    items: AdminAstrologyOrderRow[];
    unlinkedOrderCount: number;
    total: number;
    page: number;
    limit: number;
  }>;
  listConsultations: (query: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => Promise<{
    items: AdminAstrologyConsultationRow[];
    unlinkedConsultationCount: number;
    total: number;
    page: number;
    limit: number;
  }>;
  findCustomerById: (customerId: string) => Promise<IAstrologyCustomer | null>;
  updateCustomerAccountStatus: (
    customerId: string,
    status: 'active' | 'suspended',
    isoNow: string
  ) => Promise<IAstrologyCustomer | null>;
  revokeAllCustomerSessions: (customerId: string, revokedAt: Date) => Promise<number>;
  getCustomerActivitySummary: (customer: IAstrologyCustomer) => Promise<{
    consultations: ReturnType<typeof serializeCustomerConsultation>[];
    orders: ReturnType<typeof serializeCustomerOrder>[];
    wallet: ReturnType<typeof buildAstrologyWalletSummary>;
    activities: AstrologyActivityTimelineItem[];
  }>;
}

const PENDING_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
];

function resolveDateRange(query: { range?: string; dateFrom?: string; dateTo?: string }): {
  range: 'all' | 'today' | '7d' | '30d' | 'custom';
  startIso: string | null;
  endIso: string | null;
  dateFrom: string | null;
  dateTo: string | null;
} {
  const now = new Date();
  const normalizedRange = (query.range || 'all').trim().toLowerCase();
  const cleanFrom = typeof query.dateFrom === 'string' && /^\d{4}-\d{2}-\d{2}/.test(query.dateFrom.trim())
    ? query.dateFrom.trim().slice(0, 10)
    : null;
  const cleanTo = typeof query.dateTo === 'string' && /^\d{4}-\d{2}-\d{2}/.test(query.dateTo.trim())
    ? query.dateTo.trim().slice(0, 10)
    : null;

  if (normalizedRange === 'today') {
    const day = now.toISOString().slice(0, 10);
    return {
      range: 'today',
      startIso: `${day}T00:00:00.000Z`,
      endIso: `${day}T23:59:59.999Z`,
      dateFrom: day,
      dateTo: day,
    };
  }
  if (normalizedRange === '7d') {
    const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return {
      range: '7d',
      startIso: start.toISOString(),
      endIso: now.toISOString(),
      dateFrom: start.toISOString().slice(0, 10),
      dateTo: now.toISOString().slice(0, 10),
    };
  }
  if (normalizedRange === '30d') {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return {
      range: '30d',
      startIso: start.toISOString(),
      endIso: now.toISOString(),
      dateFrom: start.toISOString().slice(0, 10),
      dateTo: now.toISOString().slice(0, 10),
    };
  }
  if (normalizedRange === 'custom' && (cleanFrom || cleanTo)) {
    return {
      range: 'custom',
      startIso: cleanFrom ? `${cleanFrom}T00:00:00.000Z` : null,
      endIso: cleanTo ? `${cleanTo}T23:59:59.999Z` : null,
      dateFrom: cleanFrom,
      dateTo: cleanTo,
    };
  }
  if (cleanFrom || cleanTo) {
    return {
      range: 'custom',
      startIso: cleanFrom ? `${cleanFrom}T00:00:00.000Z` : null,
      endIso: cleanTo ? `${cleanTo}T23:59:59.999Z` : null,
      dateFrom: cleanFrom,
      dateTo: cleanTo,
    };
  }
  return { range: 'all', startIso: null, endIso: null, dateFrom: null, dateTo: null };
}

function buildIsoDateFilter(startIso: string | null, endIso: string | null): Record<string, string> | null {
  if (!startIso && !endIso) return null;
  const f: Record<string, string> = {};
  if (startIso) f.$gte = startIso;
  if (endIso) f.$lte = endIso;
  return f;
}

function pickLatestIso(values: Array<string | null | undefined>): string | null {
  let latestMs = -1;
  let latestIso: string | null = null;
  for (const v of values) {
    if (!v) continue;
    const ms = new Date(v).getTime();
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      latestIso = v;
    }
  }
  return latestIso;
}

async function buildCustomerIdMap(): Promise<{
  customers: Array<Pick<IAstrologyCustomer, 'customer_id' | 'verified_legacy_customer_id' | 'full_name' | 'email' | 'mobile_number' | 'wallet_balance' | 'profile_photo_url'>>;
  ownerByAnyId: Map<string, Pick<IAstrologyCustomer, 'customer_id' | 'verified_legacy_customer_id' | 'full_name' | 'email' | 'mobile_number' | 'wallet_balance' | 'profile_photo_url'>>;
  allAuthorizedIds: string[];
}> {
  const customers = await AstrologyCustomerModel.find({})
    .select('-_id customer_id verified_legacy_customer_id full_name email mobile_number wallet_balance profile_photo_url')
    .lean();
  const ownerByAnyId = new Map<string, (typeof customers)[number]>();
  const allAuthorizedIds: string[] = [];
  for (const c of customers) {
    ownerByAnyId.set(c.customer_id, c);
    allAuthorizedIds.push(c.customer_id);
    if (c.verified_legacy_customer_id && !ownerByAnyId.has(c.verified_legacy_customer_id)) {
      ownerByAnyId.set(c.verified_legacy_customer_id, c);
      allAuthorizedIds.push(c.verified_legacy_customer_id);
    }
  }
  return { customers, ownerByAnyId, allAuthorizedIds };
}

function roundMoney(v: number): number {
  return Math.round((Number(v) || 0) * 100) / 100;
}

export const mongoAdminAstrologyCustomerStore: AdminAstrologyCustomerStore = {
  async getStats(): Promise<AdminAstrologyCustomerStats> {
    const now = new Date();
    const startOfTodayIso = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
    ).toISOString();
    const sevenDaysAgoIso = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [
      totalCustomers,
      activeCustomers,
      suspendedCustomers,
      pendingVerificationCustomers,
      newRegistrations7d,
      todayRegistrations,
      verifiedCustomers,
      incompleteProfiles,
    ] = await Promise.all([
      AstrologyCustomerModel.countDocuments({}),
      AstrologyCustomerModel.countDocuments({ account_status: 'active' }),
      AstrologyCustomerModel.countDocuments({ account_status: { $in: ['suspended', 'deactivated'] } }),
      AstrologyCustomerModel.countDocuments({ account_status: 'pending_verification' }),
      AstrologyCustomerModel.countDocuments({ created_at: { $gte: sevenDaysAgoIso } }),
      AstrologyCustomerModel.countDocuments({ created_at: { $gte: startOfTodayIso } }),
      AstrologyCustomerModel.countDocuments({
        $or: [{ mobile_verified: true }, { email_verified: true }],
      }),
      AstrologyCustomerModel.countDocuments({
        profile_completion_status: { $ne: 'complete' },
      }),
    ]);

    return {
      totalCustomers,
      activeCustomers,
      suspendedCustomers,
      pendingVerificationCustomers,
      newRegistrations7d,
      todayRegistrations,
      verifiedCustomers,
      incompleteProfiles,
    };
  },

  async getOverview(query): Promise<AdminAstrologyOverviewMetrics> {
    const resolved = resolveDateRange(query);
    const dateFilter = buildIsoDateFilter(resolved.startIso, resolved.endIso);

    const [{ customers, allAuthorizedIds }, totalRegisteredCustomers, activeCustomers, newRegistrations] =
      await Promise.all([
        buildCustomerIdMap(),
        AstrologyCustomerModel.countDocuments({}),
        AstrologyCustomerModel.countDocuments({ account_status: 'active' }),
        AstrologyCustomerModel.countDocuments(dateFilter ? { created_at: dateFilter } : {}),
      ]);

    const totalWalletBalance = roundMoney(
      customers.reduce((acc, c) => acc + Math.max(0, Number(c.wallet_balance) || 0), 0)
    );

    const ownerMatch = allAuthorizedIds.length > 0 ? { customer_id: { $in: allAuthorizedIds } } : { customer_id: '__none__' };
    const orderFilter: Record<string, unknown> = {
      store_type: 'astrology',
      ...ownerMatch,
      ...(dateFilter ? { created_at: dateFilter } : {}),
    };
    const consultationFilter: Record<string, unknown> = {
      ...ownerMatch,
      ...(dateFilter ? { created_at: dateFilter } : {}),
    };
    const walletTxFilter: Record<string, unknown> = {
      ...ownerMatch,
      status: 'completed',
      ...(dateFilter ? { created_at: dateFilter } : {}),
    };

    const [
      totalProductOrders,
      pendingOrders,
      completedOrders,
      totalConsultations,
      upcomingConsultations,
      completedConsultations,
      completedWalletTxs,
      unlinkedOrdersCount,
      unlinkedConsultationsCount,
      unlinkedWalletTxCount,
    ] = await Promise.all([
      OrderModel.countDocuments(orderFilter),
      OrderModel.countDocuments({ ...orderFilter, order_status: { $in: PENDING_ORDER_STATUSES } } as Record<string, any>),
      OrderModel.countDocuments({ ...orderFilter, order_status: 'Delivered' } as Record<string, any>),
      ConsultationModel.countDocuments(consultationFilter),
      ConsultationModel.countDocuments({ ...consultationFilter, status: { $in: ['requested', 'scheduled'] } } as Record<string, any>),
      ConsultationModel.countDocuments({ ...consultationFilter, status: 'completed' } as Record<string, any>),
      WalletTransactionModel.find(walletTxFilter)
        .select('-_id type amount total_credited_amount')
        .lean(),
      OrderModel.countDocuments({
        store_type: 'astrology',
        customer_id: allAuthorizedIds.length > 0 ? { $nin: allAuthorizedIds } : { $exists: true },
      }),
      ConsultationModel.countDocuments({
        customer_id: allAuthorizedIds.length > 0 ? { $nin: allAuthorizedIds } : { $exists: true },
      }),
      WalletTransactionModel.countDocuments({
        customer_id: allAuthorizedIds.length > 0 ? { $nin: allAuthorizedIds } : { $exists: true },
      }),
    ]);

    let totalWalletRecharge = 0;
    let totalWalletSpending = 0;
    for (const tx of completedWalletTxs) {
      if (tx.type === 'credit') {
        totalWalletRecharge += Math.max(0, Number(tx.total_credited_amount ?? tx.amount) || 0);
      } else if (tx.type === 'debit') {
        totalWalletSpending += Math.max(0, Number(tx.amount) || 0);
      }
    }

    return {
      range: resolved.range,
      dateFrom: resolved.dateFrom,
      dateTo: resolved.dateTo,
      totalRegisteredCustomers,
      activeCustomers,
      newRegistrations,
      totalProductOrders,
      pendingOrders,
      completedOrders,
      totalWalletRecharge: roundMoney(totalWalletRecharge),
      totalWalletSpending: roundMoney(totalWalletSpending),
      totalWalletBalance,
      totalConsultations,
      upcomingConsultations,
      completedConsultations,
      ambiguousReferences: {
        unlinkedOrdersCount,
        unlinkedConsultationsCount,
        unlinkedWalletTxCount,
      },
    };
  },

  async listCustomers(query) {
    const page = Math.max(1, Math.floor(Number(query.page) || 1));
    const limit = Math.max(1, Math.min(50, Math.floor(Number(query.limit) || 20)));
    const conditions: Record<string, unknown>[] = [];

    if (query.search && query.search.trim()) {
      const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
      conditions.push({
        $or: [
          { customer_id: regex },
          { full_name: regex },
          { email: regex },
          { mobile_number: regex },
          { city: regex },
          { state: regex },
        ],
      });
    }

    if (query.status && query.status !== 'all') {
      const normalized = query.status.trim().toLowerCase();
      if (['active', 'suspended', 'pending_verification', 'deactivated'].includes(normalized)) {
        conditions.push({ account_status: normalized });
      }
    }

    if (query.verification && query.verification !== 'all') {
      const v = query.verification.trim().toLowerCase();
      if (v === 'verified') {
        conditions.push({ $or: [{ mobile_verified: true }, { email_verified: true }] });
      } else if (v === 'unverified') {
        conditions.push({ mobile_verified: false, email_verified: false });
      }
    }

    if (query.completion && query.completion !== 'all') {
      const c = query.completion.trim().toLowerCase();
      if (['incomplete', 'partial', 'complete'].includes(c)) {
        conditions.push({ profile_completion_status: c });
      }
    }

    if (query.dateFrom || query.dateTo) {
      const resolved = resolveDateRange({ range: 'custom', dateFrom: query.dateFrom, dateTo: query.dateTo });
      const dateFilter = buildIsoDateFilter(resolved.startIso, resolved.endIso);
      if (dateFilter) {
        conditions.push({ created_at: dateFilter });
      }
    }

    const filter: Record<string, unknown> = conditions.length > 0 ? { $and: conditions } : {};

    const [items, total] = await Promise.all([
      AstrologyCustomerModel.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-_id -password_hash -password_salt')
        .lean(),
      AstrologyCustomerModel.countDocuments(filter),
    ]);

    const aggregatesByCustomerId: Record<string, AdminAstrologyCustomerAggregates> = {};
    if (items.length > 0) {
      const ownerById = new Map<string, string>();
      const allIds: string[] = [];
      for (const c of items) {
        aggregatesByCustomerId[c.customer_id] = {
          totalConsultations: 0,
          totalOrders: 0,
          totalWalletRecharge: 0,
          totalWalletSpending: 0,
          lastActivity: pickLatestIso([c.last_login_at, c.updated_at, c.created_at]),
        };
        ownerById.set(c.customer_id, c.customer_id);
        allIds.push(c.customer_id);
        if (c.verified_legacy_customer_id) {
          ownerById.set(c.verified_legacy_customer_id, c.customer_id);
          allIds.push(c.verified_legacy_customer_id);
        }
      }

      const [consultations, orders, walletTxs, recentActs] = await Promise.all([
        ConsultationModel.find({ customer_id: { $in: allIds } })
          .select('-_id customer_id created_at updated_at')
          .lean(),
        OrderModel.find({ customer_id: { $in: allIds }, store_type: 'astrology' })
          .select('-_id customer_id created_at updated_at')
          .lean(),
        WalletTransactionModel.find({ customer_id: { $in: allIds } })
          .select('-_id customer_id type status amount total_credited_amount created_at completed_at')
          .lean(),
        AstrologyCustomerActivityModel.find({ customer_id: { $in: items.map((c) => c.customer_id) } })
          .sort({ created_at: -1 })
          .select('-_id customer_id created_at')
          .lean(),
      ]);

      for (const cons of consultations) {
        const ownerId = ownerById.get(cons.customer_id);
        if (!ownerId) continue;
        const agg = aggregatesByCustomerId[ownerId];
        agg.totalConsultations += 1;
        agg.lastActivity = pickLatestIso([agg.lastActivity, cons.updated_at, cons.created_at]);
      }

      for (const ord of orders) {
        const ownerId = ownerById.get(ord.customer_id || '');
        if (!ownerId) continue;
        const agg = aggregatesByCustomerId[ownerId];
        agg.totalOrders += 1;
        agg.lastActivity = pickLatestIso([agg.lastActivity, ord.updated_at, ord.created_at]);
      }

      for (const tx of walletTxs) {
        const ownerId = ownerById.get(tx.customer_id);
        if (!ownerId) continue;
        const agg = aggregatesByCustomerId[ownerId];
        if (tx.status === 'completed') {
          if (tx.type === 'credit') {
            agg.totalWalletRecharge = roundMoney(
              agg.totalWalletRecharge + Math.max(0, Number(tx.total_credited_amount ?? tx.amount) || 0)
            );
          } else if (tx.type === 'debit') {
            agg.totalWalletSpending = roundMoney(
              agg.totalWalletSpending + Math.max(0, Number(tx.amount) || 0)
            );
          }
        }
        agg.lastActivity = pickLatestIso([agg.lastActivity, tx.completed_at, tx.created_at]);
      }

      for (const act of recentActs) {
        const agg = aggregatesByCustomerId[act.customer_id];
        if (!agg) continue;
        agg.lastActivity = pickLatestIso([agg.lastActivity, act.created_at]);
      }
    }

    return { items, aggregatesByCustomerId, total, page, limit };
  },

  async listWalletTransactions(query) {
    const page = Math.max(1, Math.floor(Number(query.page) || 1));
    const limit = Math.max(1, Math.min(100, Math.floor(Number(query.limit) || 25)));
    const { customers, ownerByAnyId, allAuthorizedIds } = await buildCustomerIdMap();

    const totalWalletBalance = roundMoney(
      customers.reduce((acc, c) => acc + Math.max(0, Number(c.wallet_balance) || 0), 0)
    );

    if (allAuthorizedIds.length === 0) {
      return {
        items: [],
        totals: {
          totalRecharged: 0,
          totalSpent: 0,
          totalBonusCredited: 0,
          totalWalletBalance,
          completedCount: 0,
          pendingCount: 0,
          failedCount: 0,
          cancelledCount: 0,
        },
        total: 0,
        page,
        limit,
      };
    }

    const baseFilter: Record<string, unknown> = { customer_id: { $in: allAuthorizedIds } };
    if (query.type === 'credit' || query.type === 'debit') {
      baseFilter.type = query.type;
    }
    if (query.status && ['pending', 'completed', 'failed', 'cancelled'].includes(query.status)) {
      baseFilter.status = query.status;
    }
    if (query.dateFrom || query.dateTo) {
      const resolved = resolveDateRange({ range: 'custom', dateFrom: query.dateFrom, dateTo: query.dateTo });
      const dateFilter = buildIsoDateFilter(resolved.startIso, resolved.endIso);
      if (dateFilter) baseFilter.created_at = dateFilter;
    }

    const [allPlatformTxs, filteredTxs] = await Promise.all([
      WalletTransactionModel.find({ customer_id: { $in: allAuthorizedIds } })
        .select('-_id type status amount bonus_amount total_credited_amount')
        .lean(),
      WalletTransactionModel.find(baseFilter)
        .sort({ created_at: -1 })
        .select('-_id')
        .lean(),
    ]);

    const totals: AdminAstrologyWalletSummaryTotals = {
      totalRecharged: 0,
      totalSpent: 0,
      totalBonusCredited: 0,
      totalWalletBalance,
      completedCount: 0,
      pendingCount: 0,
      failedCount: 0,
      cancelledCount: 0,
    };

    for (const tx of allPlatformTxs) {
      if (tx.status === 'completed') {
        totals.completedCount += 1;
        if (tx.type === 'credit') {
          totals.totalRecharged = roundMoney(
            totals.totalRecharged + Math.max(0, Number(tx.total_credited_amount ?? tx.amount) || 0)
          );
          totals.totalBonusCredited = roundMoney(
            totals.totalBonusCredited + Math.max(0, Number(tx.bonus_amount) || 0)
          );
        } else if (tx.type === 'debit') {
          totals.totalSpent = roundMoney(totals.totalSpent + Math.max(0, Number(tx.amount) || 0));
        }
      } else if (tx.status === 'pending') {
        totals.pendingCount += 1;
      } else if (tx.status === 'failed') {
        totals.failedCount += 1;
      } else if (tx.status === 'cancelled') {
        totals.cancelledCount += 1;
      }
    }

    const mapped: AdminAstrologyWalletLedgerRow[] = filteredTxs.map((tx: IWalletTransaction) => {
      const owner = ownerByAnyId.get(tx.customer_id);
      const isTestMode = tx.is_test_mode === true || tx.payment_gateway === 'test_mode_gateway';
      return {
        id: tx.id,
        customerId: owner?.customer_id || tx.customer_id,
        customerName: owner?.full_name || 'Astrology Customer',
        customerEmail: owner?.email || '',
        customerMobile: owner?.mobile_number || '',
        currentWalletBalance: roundMoney(Math.max(0, Number(owner?.wallet_balance) || 0)),
        type: tx.type,
        status: tx.status,
        rechargeAmount: roundMoney(Math.max(0, Number(tx.recharge_amount ?? (tx.type === 'credit' ? tx.amount : 0)) || 0)),
        bonusAmount: roundMoney(Math.max(0, Number(tx.bonus_amount) || 0)),
        totalCreditedAmount: roundMoney(
          Math.max(0, Number(tx.type === 'credit' ? (tx.total_credited_amount ?? tx.amount) : 0) || 0)
        ),
        amount: roundMoney(Math.max(0, Number(tx.amount) || 0)),
        balanceAfter: null,
        description: tx.description || '',
        referenceId: tx.reference_id ?? null,
        orderId: tx.order_id ?? null,
        paymentProvider: tx.payment_gateway ?? null,
        paymentMethod: tx.payment_method ?? null,
        paymentReference: tx.reference_id ?? null,
        isTestMode,
        failureReason: tx.failure_reason ?? null,
        createdAt: tx.created_at,
        completedAt: tx.completed_at ?? null,
      };
    });

    const search = (query.search || '').trim().toLowerCase();
    const searched = search
      ? mapped.filter(
          (row) =>
            row.id.toLowerCase().includes(search) ||
            row.customerId.toLowerCase().includes(search) ||
            row.customerName.toLowerCase().includes(search) ||
            row.customerEmail.toLowerCase().includes(search) ||
            row.customerMobile.toLowerCase().includes(search) ||
            (row.paymentReference || '').toLowerCase().includes(search) ||
            (row.orderId || '').toLowerCase().includes(search)
        )
      : mapped;

    const total = searched.length;
    const paged = searched.slice((page - 1) * limit, page * limit);
    return { items: paged, totals, total, page, limit };
  },

  async listOrders(query) {
    const page = Math.max(1, Math.floor(Number(query.page) || 1));
    const limit = Math.max(1, Math.min(100, Math.floor(Number(query.limit) || 25)));
    const { ownerByAnyId, allAuthorizedIds } = await buildCustomerIdMap();

    const filter: Record<string, unknown> = {
      store_type: 'astrology',
      customer_id: allAuthorizedIds.length > 0 ? { $in: allAuthorizedIds } : '__none__',
    };
    if (query.orderStatus && query.orderStatus !== 'all') {
      filter.order_status = query.orderStatus;
    }
    if (query.paymentStatus && query.paymentStatus !== 'all') {
      filter.payment_status = query.paymentStatus;
    }
    if (query.dateFrom || query.dateTo) {
      const resolved = resolveDateRange({ range: 'custom', dateFrom: query.dateFrom, dateTo: query.dateTo });
      const dateFilter = buildIsoDateFilter(resolved.startIso, resolved.endIso);
      if (dateFilter) filter.created_at = dateFilter;
    }

    const [docs, unlinkedOrderCount] = await Promise.all([
      OrderModel.find(filter).sort({ created_at: -1 }).select('-_id').lean(),
      OrderModel.countDocuments({
        store_type: 'astrology',
        customer_id: allAuthorizedIds.length > 0 ? { $nin: allAuthorizedIds } : { $exists: true },
      }),
    ]);

    const mapped: AdminAstrologyOrderRow[] = docs.map((o: IOrder) => {
      const owner = o.customer_id ? ownerByAnyId.get(o.customer_id) : undefined;
      return {
        id: o.id,
        storeType: 'astrology',
        trackingNumber: o.tracking_number,
        shippingCarrier: o.shipping_carrier ?? null,
        estimatedDelivery: o.estimated_delivery ?? null,
        customerId: owner?.customer_id || o.customer_id || null,
        isLinkedAstrologyCustomer: Boolean(owner),
        customerName: o.customer_name || owner?.full_name || 'Customer',
        customerEmail: o.customer_email || owner?.email || null,
        customerMobile: o.customer_phone || owner?.mobile_number || null,
        deliveryAddress: o.delivery_address,
        items: Array.isArray(o.items) ? o.items : [],
        subtotal: roundMoney(Number(o.subtotal ?? o.total_amount ?? 0)),
        discountAmount: roundMoney(Number(o.discount_amount ?? 0)),
        shippingFee: roundMoney(Number(o.shipping_fee ?? 0)),
        totalAmount: roundMoney(Number(o.total_amount ?? 0)),
        paymentStatus: o.payment_status,
        orderStatus: o.order_status,
        deliveryStatus: o.delivery_status || o.order_status,
        statusTimeline: Array.isArray(o.status_timeline) ? o.status_timeline : [],
        createdAt: o.created_at,
        updatedAt: o.updated_at,
      };
    });

    const search = (query.search || '').trim().toLowerCase();
    const searched = search
      ? mapped.filter(
          (row) =>
            row.id.toLowerCase().includes(search) ||
            (row.customerId || '').toLowerCase().includes(search) ||
            row.customerName.toLowerCase().includes(search) ||
            (row.customerEmail || '').toLowerCase().includes(search) ||
            (row.customerMobile || '').toLowerCase().includes(search) ||
            (row.trackingNumber || '').toLowerCase().includes(search)
        )
      : mapped;

    const total = searched.length;
    const paged = searched.slice((page - 1) * limit, page * limit);
    return { items: paged, unlinkedOrderCount, total, page, limit };
  },

  async listConsultations(query) {
    const page = Math.max(1, Math.floor(Number(query.page) || 1));
    const limit = Math.max(1, Math.min(100, Math.floor(Number(query.limit) || 25)));
    const { ownerByAnyId, allAuthorizedIds } = await buildCustomerIdMap();

    const filter: Record<string, unknown> = {
      customer_id: allAuthorizedIds.length > 0 ? { $in: allAuthorizedIds } : '__none__',
    };
    if (query.type && ['chat', 'audio', 'video'].includes(query.type.toLowerCase())) {
      filter.type = query.type.toLowerCase();
    }
    if (query.status && query.status !== 'all') {
      filter.status = query.status;
    }
    if (query.dateFrom || query.dateTo) {
      const resolved = resolveDateRange({ range: 'custom', dateFrom: query.dateFrom, dateTo: query.dateTo });
      const dateFilter = buildIsoDateFilter(resolved.startIso, resolved.endIso);
      if (dateFilter) filter.created_at = dateFilter;
    }

    const [docs, unlinkedConsultationCount] = await Promise.all([
      ConsultationModel.find(filter).sort({ created_at: -1 }).select('-_id').lean(),
      ConsultationModel.countDocuments({
        customer_id: allAuthorizedIds.length > 0 ? { $nin: allAuthorizedIds } : { $exists: true },
      }),
    ]);

    const mapped: AdminAstrologyConsultationRow[] = docs.map((c: IConsultation) => {
      const owner = ownerByAnyId.get(c.customer_id);
      const completionStatus: AdminAstrologyConsultationRow['completionStatus'] =
        c.status === 'completed'
          ? 'completed'
          : c.status === 'cancelled'
            ? 'cancelled'
            : c.status === 'declined'
              ? 'declined'
              : 'upcoming';

      return {
        id: c.id,
        customerId: owner?.customer_id || c.customer_id,
        customerName: owner?.full_name || c.customer_name,
        customerEmail: owner?.email || null,
        customerMobile: owner?.mobile_number || null,
        customerPhotoUrl: owner?.profile_photo_url || null,
        astrologerId: c.astrologer_id,
        astrologerName: c.astrologer_name,
        astrologerPhoto: c.astrologer_photo || '',
        astrologerTitle: c.astrologer_title || '',
        type: c.type,
        scheduledDate: c.scheduled_date,
        scheduledTimeSlot: c.scheduled_time_slot,
        durationMinutes: Number(c.duration_minutes) || 0,
        amount: roundMoney(Number(c.fee) || 0),
        paymentStatus: c.payment_status || 'Pending',
        bookingStatus: c.status,
        completionStatus,
        notes: c.notes ?? null,
        birthDetails: c.birth_details ?? null,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      };
    });

    const search = (query.search || '').trim().toLowerCase();
    const searched = search
      ? mapped.filter(
          (row) =>
            row.id.toLowerCase().includes(search) ||
            row.customerId.toLowerCase().includes(search) ||
            row.customerName.toLowerCase().includes(search) ||
            (row.customerEmail || '').toLowerCase().includes(search) ||
            (row.customerMobile || '').toLowerCase().includes(search) ||
            row.astrologerName.toLowerCase().includes(search)
        )
      : mapped;

    const total = searched.length;
    const paged = searched.slice((page - 1) * limit, page * limit);
    return { items: paged, unlinkedConsultationCount, total, page, limit };
  },

  async findCustomerById(customerId: string) {
    return AstrologyCustomerModel.findOne({ customer_id: customerId })
      .select('-_id -password_hash -password_salt')
      .lean();
  },

  async updateCustomerAccountStatus(customerId, status, isoNow) {
    return AstrologyCustomerModel.findOneAndUpdate(
      { customer_id: customerId },
      { $set: { account_status: status, updated_at: isoNow } },
      { new: true }
    )
      .select('-_id -password_hash -password_salt')
      .lean();
  },

  async revokeAllCustomerSessions(customerId: string, revokedAt: Date) {
    const res = await AstrologyCustomerSessionModel.updateMany(
      { customer_id: customerId, revoked_at: null },
      { $set: { revoked_at: revokedAt } }
    );
    return res.modifiedCount;
  },

  async getCustomerActivitySummary(customer: IAstrologyCustomer) {
    const ids = getAuthorizedCustomerIds(customer);
    const [consultations, orders, txDocs, persistedActivities] = await Promise.all([
      ConsultationModel.find({ customer_id: { $in: ids } })
        .sort({ created_at: -1 })
        .limit(50)
        .select('-_id')
        .lean(),
      OrderModel.find({ customer_id: { $in: ids }, store_type: 'astrology' })
        .sort({ created_at: -1 })
        .limit(50)
        .select('-_id')
        .lean(),
      WalletTransactionModel.find({ customer_id: { $in: ids } })
        .sort({ created_at: -1 })
        .limit(100)
        .select('-_id')
        .lean(),
      AstrologyCustomerActivityModel.find({ customer_id: customer.customer_id })
        .sort({ created_at: -1 })
        .limit(150)
        .select('-_id')
        .lean(),
    ]);

    return {
      consultations: consultations.map(serializeCustomerConsultation),
      orders: orders.map(serializeCustomerOrder),
      wallet: buildAstrologyWalletSummary(customer.wallet_balance, txDocs),
      activities: buildCustomerActivityTimeline({
        customer,
        persistedActivities,
        consultations,
        orders,
        walletTransactions: txDocs,
      }),
    };
  },
};

function requireAdminManageRole(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): void {
  const role = req.admin?.role;
  if (role !== 'super_admin' && role !== 'admin') {
    res.status(403).json({
      error: 'Forbidden: Admin or Super Admin role required to manage Astrology Customers.',
    });
    return;
  }
  next();
}

export interface AdminAstrologyCustomerRouterDeps {
  store?: AdminAstrologyCustomerStore;
  adminAuthMiddleware?: (req: AuthenticatedAdminRequest, res: Response, next: NextFunction) => void | Promise<void>;
  auditLogger?: typeof logAdminAction;
}

export function createAdminAstrologyCustomerRouter(
  deps: AdminAstrologyCustomerRouterDeps = {}
): Router {
  const router = Router();
  const store = deps.store || mongoAdminAstrologyCustomerStore;
  const authMiddleware = deps.adminAuthMiddleware || requireAdminAuth;
  const auditLogger = deps.auditLogger || logAdminAction;

  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.use(authMiddleware);
  router.use(requireAdminManageRole);

  // GET /api/admin/astrology-customers/overview (12 live KPI cards + date range filter)
  router.get('/overview', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const overview = await store.getOverview({
        range: typeof req.query.range === 'string' ? req.query.range : undefined,
        dateFrom: typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
        dateTo: typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined,
      });
      res.json({ overview });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology Management overview metrics.' });
    }
  });

  // GET /api/admin/astrology-customers/stats
  router.get('/stats', async (_req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const stats = await store.getStats();
      res.json({ stats });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology Customer statistics.' });
    }
  });

  // GET /api/admin/astrology-customers/wallet-transactions
  router.get('/wallet-transactions', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const result = await store.listWalletTransactions({
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 25,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        type: typeof req.query.type === 'string' ? req.query.type : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        dateFrom: typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
        dateTo: typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined,
      });
      res.json({
        transactions: result.items,
        totals: result.totals,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
        },
      });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology wallet transactions.' });
    }
  });

  // GET /api/admin/astrology-customers/orders
  router.get('/orders', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const result = await store.listOrders({
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 25,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        orderStatus: typeof req.query.orderStatus === 'string' ? req.query.orderStatus : undefined,
        paymentStatus: typeof req.query.paymentStatus === 'string' ? req.query.paymentStatus : undefined,
        dateFrom: typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
        dateTo: typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined,
      });
      res.json({
        orders: result.items,
        unlinkedOrderCount: result.unlinkedOrderCount,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
        },
      });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology Store orders.' });
    }
  });

  // GET /api/admin/astrology-customers/consultations
  router.get('/consultations', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const result = await store.listConsultations({
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 25,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        type: typeof req.query.type === 'string' ? req.query.type : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        dateFrom: typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined,
        dateTo: typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined,
      });
      res.json({
        consultations: result.items,
        unlinkedConsultationCount: result.unlinkedConsultationCount,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
        },
      });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology Customer consultations.' });
    }
  });

  // GET /api/admin/astrology-customers
  router.get('/', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const verification = typeof req.query.verification === 'string' ? req.query.verification : undefined;
      const completion = typeof req.query.completion === 'string' ? req.query.completion : undefined;
      const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
      const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

      const result = await store.listCustomers({
        page,
        limit,
        search,
        status,
        verification,
        completion,
        dateFrom,
        dateTo,
      });

      const customers = result.items.map((item) => ({
        ...serializeSafeAstrologyCustomer(item),
        aggregates: result.aggregatesByCustomerId[item.customer_id] || {
          totalConsultations: 0,
          totalOrders: 0,
          totalWalletRecharge: 0,
          totalWalletSpending: 0,
          lastActivity: item.last_login_at || item.updated_at || item.created_at || null,
        },
      }));

      res.json({
        customers,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
        },
      });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology Customers list.' });
    }
  });

  // GET /api/admin/astrology-customers/:customerId
  router.get('/:customerId', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const customerId = String(req.params.customerId || '').trim();
      if (!customerId) {
        res.status(400).json({ error: 'Customer ID is required.' });
        return;
      }

      const customer = await store.findCustomerById(customerId);
      if (!customer) {
        res.status(404).json({ error: 'Astrology Customer not found.' });
        return;
      }

      const activity = await store.getCustomerActivitySummary(customer);
      const savedAddresses = Array.isArray(customer.saved_addresses)
        ? customer.saved_addresses.map(serializeCustomerAddress)
        : [];

      res.json({
        customer: serializeSafeAstrologyCustomer(customer),
        savedAddresses,
        consultations: activity.consultations,
        orders: activity.orders,
        wallet: activity.wallet,
        activities: activity.activities,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load Astrology Customer details.' });
    }
  });

  // PATCH /api/admin/astrology-customers/:customerId/status
  router.patch('/:customerId/status', async (req: AuthenticatedAdminRequest, res: Response): Promise<void> => {
    try {
      const customerId = String(req.params.customerId || '').trim();
      const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : null;

      if (!customerId || (rawStatus !== 'active' && rawStatus !== 'suspended')) {
        res.status(400).json({ error: 'Valid customerId and status ("active" or "suspended") are required.' });
        return;
      }

      const existing = await store.findCustomerById(customerId);
      if (!existing) {
        res.status(404).json({ error: 'Astrology Customer not found.' });
        return;
      }

      const now = new Date();
      const updated = await store.updateCustomerAccountStatus(customerId, rawStatus, now.toISOString());
      if (!updated) {
        res.status(404).json({ error: 'Astrology Customer not found.' });
        return;
      }

      let revokedSessions = 0;
      if (rawStatus === 'suspended') {
        revokedSessions = await store.revokeAllCustomerSessions(customerId, now);
      }

      if (req.admin) {
        await auditLogger(
          req.admin.id,
          req.admin.email,
          rawStatus === 'suspended' ? 'SUSPEND_ASTROLOGY_CUSTOMER' : 'ACTIVATE_ASTROLOGY_CUSTOMER',
          'astrology_customer',
          customerId,
          {
            previousStatus: existing.account_status,
            newStatus: rawStatus,
            revokedSessions,
            reason,
          }
        );
      }

      res.json({
        success: true,
        message:
          rawStatus === 'suspended'
            ? 'Astrology Customer account suspended and active sessions revoked.'
            : 'Astrology Customer account activated.',
        customer: serializeSafeAstrologyCustomer(updated),
      });
    } catch {
      res.status(500).json({ error: 'Unable to update Astrology Customer status.' });
    }
  });

  return router;
}

export const adminAstrologyCustomerRouter = createAdminAstrologyCustomerRouter();
