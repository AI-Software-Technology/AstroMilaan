import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import express from 'express';
import http from 'node:http';
import { createAstrologyAuthRouter } from '../../server/routes/astrologyAuthRoutes';
import { createAstrologyCustomerPortalRouter } from '../../server/routes/astrologyCustomerPortalRoutes';
import {
  createAdminAstrologyCustomerRouter,
  type AdminAstrologyCustomerStore,
} from '../../server/routes/adminAstrologyCustomerRoutes';
import type { AstrologyCustomerAuthStore } from '../../server/services/astrologyCustomerAuthService';
import {
  buildAstrologyWalletSummary,
  getAuthorizedCustomerIds,
  serializeCustomerConsultation,
  serializeCustomerOrder,
  type AstrologyCustomerPortalStore,
} from '../../server/services/astrologyCustomerPortalService';
import { buildCustomerActivityTimeline } from '../../server/services/astrologyActivityService';
import {
  createEnvAstrologyOtpDeliveryProvider,
  type AstrologyOtpDeliveryProvider,
  type OtpDeliveryResult,
} from '../../server/services/astrologyOtpDelivery';
import {
  ASTROLOGY_WALLET_RECHARGE_PRESETS,
  validateAndComputeWalletRecharge,
  createTestPaymentGateway,
} from '../../server/services/walletRechargeService';
import { SlidingWindowRateLimiter } from '../../server/services/rateLimitService';
import { ASTROLOGY_SESSION_COOKIE_NAME } from '../../server/auth/astrologyCustomerAuth';
import type {
  IAstrologer,
  IAstrologyCustomer,
  IAstrologyCustomerOtp,
  IAstrologyCustomerSession,
  IConsultation,
  IOrder,
  IProduct,
  IWalletTransaction,
} from '../../server/db/models';
import type { AuthenticatedAdminRequest } from '../../server/auth/adminAuth';

const VALID_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const FAKE_PNG_SVG_DATA_URL = `data:image/png;base64,${Buffer.from('<svg onload="alert(1)"></svg>').toString('base64')}`;

interface CookieJar {
  cookies: Map<string, string>;
  rawSetCookies: string[];
  applySetCookie: (headers: Headers) => void;
  headerValue: () => string;
}

function createCookieJar(): CookieJar {
  const cookies = new Map<string, string>();
  const rawSetCookies: string[] = [];
  return {
    cookies,
    rawSetCookies,
    applySetCookie(headers: Headers) {
      const list =
        typeof (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === 'function'
          ? (headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
          : headers.get('set-cookie')
          ? [headers.get('set-cookie')!]
          : [];
      for (const raw of list) {
        rawSetCookies.push(raw);
        const pair = raw.split(';')[0];
        const eqIdx = pair.indexOf('=');
        if (eqIdx > 0) {
          const name = pair.slice(0, eqIdx).trim();
          const val = pair.slice(eqIdx + 1).trim();
          if (!val || /Max-Age=0/i.test(raw)) cookies.delete(name);
          else cookies.set(name, val);
        }
      }
    },
    headerValue() {
      return Array.from(cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join('; ');
    },
  };
}

interface CapturedOtp {
  channel: 'mobile' | 'email';
  destination: string;
  otp: string;
  purpose: string;
}

function createInMemoryHarness() {
  const customers: IAstrologyCustomer[] = [];
  const sessions: IAstrologyCustomerSession[] = [];
  const otps: IAstrologyCustomerOtp[] = [];
  const consultations: IConsultation[] = [];
  const orders: IOrder[] = [];
  const walletTransactions: IWalletTransaction[] = [];
  const auditLogs: Array<Record<string, unknown>> = [];

  const astrologers: IAstrologer[] = [
    {
      id: 'astro_vedic_1',
      name: 'Pandit Raghav Sharma',
      title: 'Vedic Jyotish Acharya',
      photoUrl: 'https://example.com/astro1.jpg',
      specializations: ['Vedic Astrology', 'Kundli'],
      languages: ['Hindi', 'English'],
      experienceYears: 14,
      rating: 4.9,
      reviewsCount: 180,
      chat_rate_per_min: 25,
      audio_rate_per_min: 30,
      video_rate_per_min: 40,
      photo_url: 'https://example.com/astro1.jpg',
      status: 'approved',
      visibility: 'visible',
      isOnline: true,
      availability: 'Online',
      createdAt: new Date().toISOString(),
    } as unknown as IAstrologer,
  ];

  const products: IProduct[] = [
    {
      id: 'prod_rudraksha_5mukhi',
      name: 'Certified 5 Mukhi Nepali Rudraksha',
      category: 'Rudraksha',
      store_type: 'astrology',
      price: 1500, // Authoritative DB price
      stock_quantity: 25,
      in_stock: true,
      photo_url: 'https://example.com/rudraksha.jpg',
      description: 'Lab certified Rudraksha',
    } as unknown as IProduct,
    {
      id: 'prod_gift_bouquet',
      name: 'Matrimonial Welcome Gift Box',
      category: 'Gifts',
      store_type: 'gifts',
      price: 999,
      stock_quantity: 10,
      in_stock: true,
    } as unknown as IProduct,
  ];

  let clock = new Date('2026-06-15T10:00:00.000Z');
  const getNow = () => new Date(clock.getTime());
  const advanceMs = (ms: number) => {
    clock = new Date(clock.getTime() + ms);
  };

  let otpProviderMode: 'configured' | 'unconfigured' | 'fail_delivery' = 'configured';
  const capturedOtps: CapturedOtp[] = [];

  const otpDeliveryProvider: AstrologyOtpDeliveryProvider = {
    isChannelConfigured(channel) {
      if (otpProviderMode === 'unconfigured') return false;
      return channel === 'mobile' || channel === 'email';
    },
    getConfigStatus() {
      const configured = otpProviderMode !== 'unconfigured';
      return {
        otpMode: 'provider',
        localModeRejectedInProduction: false,
        email: {
          configured,
          provider: configured ? 'gmail_smtp' : 'none',
          missingEnvVars: configured
            ? []
            : ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'],
        },
        sms: {
          configured,
          provider: configured ? 'twilio' : 'none',
          missingEnvVars: configured ? [] : ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM_NUMBER'],
        },
      };
    },
    async sendOtp({ channel, destination, otpCode, purpose }): Promise<OtpDeliveryResult> {
      if (otpProviderMode === 'unconfigured') {
        return {
          delivered: false,
          status: 'PROVIDER_NOT_CONFIGURED',
          provider: 'none',
          channel,
          error: 'OTP delivery provider is not configured.',
        };
      }
      if (otpProviderMode === 'fail_delivery') {
        return {
          delivered: false,
          status: 'DELIVERY_FAILED',
          provider: channel === 'email' ? 'gmail_smtp' : 'twilio',
          channel,
          error: 'Upstream OTP provider rejected delivery.',
        };
      }
      capturedOtps.push({ channel, destination, otp: otpCode, purpose });
      return {
        delivered: true,
        status: 'DELIVERED',
        provider: channel === 'email' ? 'gmail_smtp' : 'twilio',
        channel,
      };
    },
  };

  const authStore: AstrologyCustomerAuthStore = {
    async findCustomerById(customerId) {
      return customers.find((c) => c.customer_id === customerId) || null;
    },
    async findCustomerByEmail(email) {
      const normalized = email.toLowerCase();
      return customers.find((c) => c.email.toLowerCase() === normalized) || null;
    },
    async findCustomerByMobile(mobile) {
      return customers.find((c) => c.mobile_number === mobile) || null;
    },
    async createCustomer(doc) {
      const clone = structuredClone(doc);
      customers.push(clone);
      return structuredClone(clone);
    },
    async deleteCustomerById(customerId) {
      const idx = customers.findIndex((c) => c.customer_id === customerId);
      if (idx >= 0) customers.splice(idx, 1);
    },
    async updateCustomerVerification(customerId, patch) {
      const target = customers.find((c) => c.customer_id === customerId);
      if (!target) return null;
      Object.assign(target, patch);
      return structuredClone(target);
    },
    async updateCustomerLastLogin(customerId, isoNow) {
      const target = customers.find((c) => c.customer_id === customerId);
      if (target) {
        target.last_login_at = isoNow;
        target.updated_at = isoNow;
      }
    },
    async updateCustomerPassword(customerId, passwordHash, passwordSalt, isoNow) {
      const target = customers.find((c) => c.customer_id === customerId);
      if (target) {
        target.password_hash = passwordHash;
        target.password_salt = passwordSalt;
        target.updated_at = isoNow;
      }
    },
    async createSession(session) {
      sessions.push(structuredClone(session));
    },
    async findActiveSessionByTokenHash(tokenHash, now) {
      return (
        sessions.find(
          (s) =>
            s.token_hash === tokenHash &&
            !s.revoked_at &&
            new Date(s.expires_at).getTime() > now.getTime()
        ) || null
      );
    },
    async touchSessionActivity(sessionId, now) {
      const s = sessions.find((item) => item.session_id === sessionId);
      if (s) s.last_activity_at = now;
    },
    async revokeSessionByTokenHash(tokenHash, revokedAt) {
      const s = sessions.find((item) => item.token_hash === tokenHash && !item.revoked_at);
      if (!s) return false;
      s.revoked_at = revokedAt;
      return true;
    },
    async revokeAllSessionsForCustomer(customerId, revokedAt) {
      let count = 0;
      for (const s of sessions) {
        if (s.customer_id === customerId && !s.revoked_at) {
          s.revoked_at = revokedAt;
          count++;
        }
      }
      return count;
    },
    async createOtp(otp) {
      otps.push(structuredClone(otp));
    },
    async deleteOtpById(otpId) {
      const idx = otps.findIndex((o) => o.otp_id === otpId);
      if (idx >= 0) otps.splice(idx, 1);
    },
    async deleteOtpsForCustomer(customerId) {
      for (let i = otps.length - 1; i >= 0; i--) {
        if (otps[i].customer_id === customerId) otps.splice(i, 1);
      }
    },
    async findLatestActiveOtp(destination, purpose) {
      const matches = otps
        .filter(
          (o) =>
            o.destination === destination &&
            o.purpose === purpose &&
            !o.verified_at &&
            !o.invalidated_at
        )
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return matches[0] || null;
    },
    async findLatestOtpForDestination(destination, purpose) {
      const matches = otps
        .filter((o) => o.destination === destination && o.purpose === purpose)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return matches[0] || null;
    },
    async countRecentOtps(destination, purpose, since) {
      return otps.filter(
        (o) =>
          o.destination === destination &&
          o.purpose === purpose &&
          new Date(o.created_at).getTime() >= since.getTime()
      ).length;
    },
    async incrementOtpAttempts(otpId) {
      const o = otps.find((item) => item.otp_id === otpId);
      if (!o) return 0;
      o.attempts += 1;
      return o.attempts;
    },
    async markOtpVerified(otpId, verifiedAt) {
      const o = otps.find(
        (item) => item.otp_id === otpId && !item.verified_at && !item.invalidated_at
      );
      if (!o) return false;
      o.verified_at = verifiedAt;
      return true;
    },
    async invalidateActiveOtps(destination, purpose, invalidatedAt) {
      for (const o of otps) {
        if (
          o.destination === destination &&
          o.purpose === purpose &&
          !o.verified_at &&
          !o.invalidated_at
        ) {
          o.invalidated_at = invalidatedAt;
        }
      }
    },
  };

  const portalStore: AstrologyCustomerPortalStore = {
    async findCustomerById(customerId) {
      const c = customers.find((item) => item.customer_id === customerId);
      return c ? structuredClone(c) : null;
    },
    async updateCustomerFields(customerId, patch) {
      const target = customers.find((item) => item.customer_id === customerId);
      if (!target) return null;
      Object.assign(target, structuredClone(patch));
      return structuredClone(target);
    },
    async listConsultationsForCustomerIds(customerIds, options) {
      const page = options?.page || 1;
      const limit = options?.limit || 20;
      const filtered = consultations.filter((c) => customerIds.includes(c.customer_id));
      return {
        items: filtered.slice((page - 1) * limit, page * limit),
        total: filtered.length,
        page,
        limit,
      };
    },
    async findConsultationForCustomerIds(customerIds, consultationId) {
      return (
        consultations.find((c) => c.id === consultationId && customerIds.includes(c.customer_id)) ||
        null
      );
    },
    async findDuplicateActiveConsultation({
      customerId,
      astrologerId,
      type,
      scheduledDate,
      scheduledTimeSlot,
    }) {
      return (
        consultations.find(
          (c) =>
            c.customer_id === customerId &&
            c.astrologer_id === astrologerId &&
            c.type === type &&
            c.scheduled_date === scheduledDate &&
            c.scheduled_time_slot === scheduledTimeSlot &&
            ['requested', 'scheduled', 'in_progress'].includes(c.status)
        ) || null
      );
    },
    async createConsultation(doc) {
      const clone = structuredClone(doc);
      consultations.push(clone);
      return structuredClone(clone);
    },
    async findAstrologerById(astrologerId) {
      return astrologers.find((a) => a.id === astrologerId) || null;
    },
    async listAstrologyOrdersForCustomerIds(customerIds, options) {
      const page = options?.page || 1;
      const limit = options?.limit || 20;
      // Strict store_type === 'astrology' filter (NEVER includes 'gifts')
      const filtered = orders.filter(
        (o) => customerIds.includes(o.customer_id) && o.store_type === 'astrology'
      );
      return {
        items: filtered.slice((page - 1) * limit, page * limit),
        total: filtered.length,
        page,
        limit,
      };
    },
    async findAstrologyOrderForCustomerIds(customerIds, orderId) {
      return (
        orders.find(
          (o) =>
            o.id === orderId &&
            customerIds.includes(o.customer_id) &&
            o.store_type === 'astrology'
        ) || null
      );
    },
    async createAstrologyOrder(doc) {
      const clone = structuredClone(doc);
      orders.push(clone);
      return structuredClone(clone);
    },
    async findAstrologyProductById(productId) {
      return (
        products.find((p) => p.id === productId && p.store_type === 'astrology') || null
      );
    },
    async listWalletTransactionsForCustomerIds(customerIds, limit = 50) {
      return walletTransactions
        .filter((tx) => customerIds.includes(tx.customer_id))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, limit)
        .map((tx) => structuredClone(tx));
    },
    async findWalletTransactionByIdForCustomer(customerId, transactionId) {
      const found = walletTransactions.find(
        (tx) => tx.id === transactionId && tx.customer_id === customerId
      );
      return found ? structuredClone(found) : null;
    },
    async findWalletTransactionByIdempotencyKey(customerId, idempotencyKey) {
      const found = walletTransactions.find(
        (tx) => tx.customer_id === customerId && tx.idempotency_key === idempotencyKey
      );
      return found ? structuredClone(found) : null;
    },
    async createWalletTransaction(doc) {
      const clone = structuredClone(doc);
      walletTransactions.push(clone);
      return structuredClone(clone);
    },
    async finalizePendingWalletRechargeAtomic({
      customerId,
      transactionId,
      outcome,
      paymentReference,
      paymentMethod,
      failureReason,
      nowIso,
    }) {
      const tx = walletTransactions.find(
        (item) => item.id === transactionId && item.customer_id === customerId
      );
      if (!tx) return { ok: false, code: 'NOT_FOUND' };
      if (tx.status !== 'pending' || tx.type !== 'credit') {
        return { ok: false, code: 'ALREADY_FINALIZED', existing: structuredClone(tx) };
      }

      const nextStatus =
        outcome === 'success' ? 'completed' : outcome === 'cancelled' ? 'cancelled' : 'failed';
      tx.status = nextStatus;
      tx.reference_id = paymentReference;
      tx.payment_method = paymentMethod;
      tx.failure_reason = outcome === 'success' ? null : failureReason;
      tx.completed_at = nowIso;
      tx.updated_at = nowIso;

      const customer = customers.find((c) => c.customer_id === customerId);
      if (!customer) return { ok: false, code: 'CUSTOMER_NOT_FOUND' };

      if (outcome === 'success') {
        const creditAmount = Math.max(0, Number(tx.total_credited_amount ?? tx.amount) || 0);
        customer.wallet_balance = Math.round(((customer.wallet_balance || 0) + creditAmount) * 100) / 100;
        customer.updated_at = nowIso;
      }

      return { ok: true, transaction: structuredClone(tx), customer: structuredClone(customer) };
    },
  };

  const adminStore: AdminAstrologyCustomerStore = {
    async getStats() {
      return {
        totalCustomers: customers.length,
        activeCustomers: customers.filter((c) => c.account_status === 'active').length,
        suspendedCustomers: customers.filter(
          (c) => c.account_status === 'suspended' || c.account_status === 'deactivated'
        ).length,
        pendingVerificationCustomers: customers.filter(
          (c) => c.account_status === 'pending_verification'
        ).length,
        newRegistrations7d: customers.length,
        todayRegistrations: customers.length,
        verifiedCustomers: customers.filter((c) => c.mobile_verified || c.email_verified).length,
        incompleteProfiles: customers.filter((c) => c.profile_completion_status !== 'complete').length,
      };
    },
    async getOverview(query) {
      const allIds = customers.map((c) => c.customer_id);
      const linkedOrders = orders.filter(
        (o) => o.store_type === 'astrology' && allIds.includes(o.customer_id || '')
      );
      const linkedConsults = consultations.filter((c) => allIds.includes(c.customer_id));
      const linkedWallet = walletTransactions.filter(
        (t) => allIds.includes(t.customer_id) && t.status === 'completed'
      );
      const totalWalletRecharge = linkedWallet
        .filter((t) => t.type === 'credit')
        .reduce((s, t) => s + Number(t.total_credited_amount ?? t.amount ?? 0), 0);
      const totalWalletSpending = linkedWallet
        .filter((t) => t.type === 'debit')
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      return {
        range: (query.range as 'all' | 'today' | '7d' | '30d' | 'custom') || 'all',
        dateFrom: query.dateFrom || null,
        dateTo: query.dateTo || null,
        totalRegisteredCustomers: customers.length,
        activeCustomers: customers.filter((c) => c.account_status === 'active').length,
        newRegistrations: customers.length,
        totalProductOrders: linkedOrders.length,
        pendingOrders: linkedOrders.filter((o) => o.order_status !== 'Delivered' && o.order_status !== 'Cancelled').length,
        completedOrders: linkedOrders.filter((o) => o.order_status === 'Delivered').length,
        totalWalletRecharge,
        totalWalletSpending,
        totalWalletBalance: customers.reduce((s, c) => s + Number(c.wallet_balance || 0), 0),
        totalConsultations: linkedConsults.length,
        upcomingConsultations: linkedConsults.filter((c) => ['requested', 'scheduled'].includes(c.status)).length,
        completedConsultations: linkedConsults.filter((c) => c.status === 'completed').length,
        ambiguousReferences: {
          unlinkedOrdersCount: orders.filter(
            (o) => o.store_type === 'astrology' && !allIds.includes(o.customer_id || '')
          ).length,
          unlinkedConsultationsCount: consultations.filter((c) => !allIds.includes(c.customer_id)).length,
          unlinkedWalletTxCount: walletTransactions.filter((t) => !allIds.includes(t.customer_id)).length,
        },
      };
    },
    async listCustomers(query) {
      let list = [...customers];
      if (query.status && query.status !== 'all') {
        list = list.filter((c) => c.account_status === query.status);
      }
      if (query.verification === 'verified') {
        list = list.filter((c) => c.mobile_verified || c.email_verified);
      } else if (query.verification === 'unverified') {
        list = list.filter((c) => !c.mobile_verified && !c.email_verified);
      }
      if (query.completion && query.completion !== 'all') {
        list = list.filter((c) => c.profile_completion_status === query.completion);
      }
      if (query.search) {
        const s = query.search.toLowerCase();
        list = list.filter(
          (c) =>
            c.customer_id.toLowerCase().includes(s) ||
            c.full_name.toLowerCase().includes(s) ||
            c.email.toLowerCase().includes(s) ||
            c.mobile_number.includes(s) ||
            c.city.toLowerCase().includes(s)
        );
      }
      const page = query.page || 1;
      const limit = query.limit || 20;
      const sliced = list.slice((page - 1) * limit, page * limit);
      const aggregatesByCustomerId: Record<string, {
        totalConsultations: number;
        totalOrders: number;
        totalWalletRecharge: number;
        totalWalletSpending: number;
        lastActivity: string | null;
      }> = {};
      for (const c of sliced) {
        const ids = getAuthorizedCustomerIds(c);
        const custTxs = walletTransactions.filter((t) => ids.includes(t.customer_id) && t.status === 'completed');
        aggregatesByCustomerId[c.customer_id] = {
          totalConsultations: consultations.filter((x) => ids.includes(x.customer_id)).length,
          totalOrders: orders.filter((x) => ids.includes(x.customer_id) && x.store_type === 'astrology').length,
          totalWalletRecharge: custTxs
            .filter((t) => t.type === 'credit')
            .reduce((s, t) => s + Number(t.total_credited_amount ?? t.amount ?? 0), 0),
          totalWalletSpending: custTxs
            .filter((t) => t.type === 'debit')
            .reduce((s, t) => s + Number(t.amount || 0), 0),
          lastActivity: c.last_login_at || c.updated_at || c.created_at,
        };
      }
      return {
        items: sliced,
        aggregatesByCustomerId,
        total: list.length,
        page,
        limit,
      };
    },
    async listWalletTransactions(query) {
      const allIds = customers.map((c) => c.customer_id);
      const relevant = walletTransactions.filter((t) => allIds.includes(t.customer_id));
      const items = relevant
        .filter((t) => (!query.type || query.type === 'all' ? true : t.type === query.type))
        .filter((t) => (!query.status || query.status === 'all' ? true : t.status === query.status))
        .map((t) => {
          const owner = customers.find((c) => c.customer_id === t.customer_id)!;
          return {
            id: t.id,
            customerId: owner.customer_id,
            customerName: owner.full_name,
            customerEmail: owner.email,
            customerMobile: owner.mobile_number,
            currentWalletBalance: owner.wallet_balance,
            type: t.type,
            status: t.status,
            rechargeAmount: Number(t.recharge_amount ?? (t.type === 'credit' ? t.amount : 0)),
            bonusAmount: Number(t.bonus_amount || 0),
            totalCreditedAmount: Number(t.type === 'credit' ? (t.total_credited_amount ?? t.amount) : 0),
            amount: Number(t.amount || 0),
            balanceAfter: null,
            description: t.description || '',
            referenceId: t.reference_id ?? null,
            orderId: t.order_id ?? null,
            paymentProvider: t.payment_gateway ?? null,
            paymentMethod: t.payment_method ?? null,
            paymentReference: t.reference_id ?? null,
            isTestMode: t.is_test_mode === true || t.payment_gateway === 'test_mode_gateway',
            failureReason: t.failure_reason ?? null,
            createdAt: t.created_at,
            completedAt: t.completed_at ?? null,
          };
        });
      return {
        items,
        totals: {
          totalRecharged: relevant
            .filter((t) => t.status === 'completed' && t.type === 'credit')
            .reduce((s, t) => s + Number(t.total_credited_amount ?? t.amount ?? 0), 0),
          totalSpent: relevant
            .filter((t) => t.status === 'completed' && t.type === 'debit')
            .reduce((s, t) => s + Number(t.amount || 0), 0),
          totalBonusCredited: relevant
            .filter((t) => t.status === 'completed' && t.type === 'credit')
            .reduce((s, t) => s + Number(t.bonus_amount || 0), 0),
          totalWalletBalance: customers.reduce((s, c) => s + Number(c.wallet_balance || 0), 0),
          completedCount: relevant.filter((t) => t.status === 'completed').length,
          pendingCount: relevant.filter((t) => t.status === 'pending').length,
          failedCount: relevant.filter((t) => t.status === 'failed').length,
          cancelledCount: relevant.filter((t) => t.status === 'cancelled').length,
        },
        total: items.length,
        page: query.page || 1,
        limit: query.limit || 25,
      };
    },
    async listOrders(query) {
      const allIds = customers.map((c) => c.customer_id);
      const linked = orders.filter((o) => o.store_type === 'astrology' && allIds.includes(o.customer_id || ''));
      const items = linked.map((o) => ({
        id: o.id,
        storeType: 'astrology' as const,
        trackingNumber: o.tracking_number,
        shippingCarrier: o.shipping_carrier ?? null,
        estimatedDelivery: o.estimated_delivery ?? null,
        customerId: o.customer_id || null,
        isLinkedAstrologyCustomer: true,
        customerName: o.customer_name,
        customerEmail: o.customer_email ?? null,
        customerMobile: o.customer_phone ?? null,
        deliveryAddress: o.delivery_address,
        items: o.items,
        subtotal: Number(o.subtotal ?? o.total_amount ?? 0),
        discountAmount: Number(o.discount_amount ?? 0),
        shippingFee: Number(o.shipping_fee ?? 0),
        totalAmount: Number(o.total_amount ?? 0),
        paymentStatus: o.payment_status,
        orderStatus: o.order_status,
        deliveryStatus: o.delivery_status || o.order_status,
        statusTimeline: o.status_timeline || [],
        createdAt: o.created_at,
        updatedAt: o.updated_at,
      }));
      return {
        items,
        unlinkedOrderCount: orders.filter(
          (o) => o.store_type === 'astrology' && !allIds.includes(o.customer_id || '')
        ).length,
        total: items.length,
        page: query.page || 1,
        limit: query.limit || 25,
      };
    },
    async listConsultations(query) {
      const allIds = customers.map((c) => c.customer_id);
      const linked = consultations.filter((c) => allIds.includes(c.customer_id));
      const items = linked.map((c) => {
        const owner = customers.find((u) => u.customer_id === c.customer_id)!;
        return {
          id: c.id,
          customerId: owner.customer_id,
          customerName: owner.full_name,
          customerEmail: owner.email,
          customerMobile: owner.mobile_number,
          customerPhotoUrl: owner.profile_photo_url ?? null,
          astrologerId: c.astrologer_id,
          astrologerName: c.astrologer_name,
          astrologerPhoto: c.astrologer_photo || '',
          astrologerTitle: c.astrologer_title || '',
          type: c.type,
          scheduledDate: c.scheduled_date,
          scheduledTimeSlot: c.scheduled_time_slot,
          durationMinutes: c.duration_minutes,
          amount: Number(c.fee || 0),
          paymentStatus: c.payment_status || 'Pending',
          bookingStatus: c.status,
          completionStatus: c.status === 'completed' ? 'completed' as const : c.status === 'cancelled' ? 'cancelled' as const : c.status === 'declined' ? 'declined' as const : 'upcoming' as const,
          notes: c.notes ?? null,
          birthDetails: c.birth_details ?? null,
          createdAt: c.created_at,
          updatedAt: c.updated_at,
        };
      });
      return {
        items,
        unlinkedConsultationCount: consultations.filter((c) => !allIds.includes(c.customer_id)).length,
        total: items.length,
        page: query.page || 1,
        limit: query.limit || 25,
      };
    },
    async findCustomerById(customerId) {
      return customers.find((c) => c.customer_id === customerId) || null;
    },
    async updateCustomerAccountStatus(customerId, status, isoNow) {
      const target = customers.find((c) => c.customer_id === customerId);
      if (!target) return null;
      target.account_status = status;
      target.updated_at = isoNow;
      return structuredClone(target);
    },
    async revokeAllCustomerSessions(customerId, revokedAt) {
      return authStore.revokeAllSessionsForCustomer(customerId, revokedAt);
    },
    async getCustomerActivitySummary(customer) {
      const ids = getAuthorizedCustomerIds(customer);
      const rawConsults = consultations.filter((c) => ids.includes(c.customer_id));
      const rawOrders = orders.filter((o) => ids.includes(o.customer_id) && o.store_type === 'astrology');
      const txs = walletTransactions.filter((t) => ids.includes(t.customer_id));
      return {
        consultations: rawConsults.map(serializeCustomerConsultation),
        orders: rawOrders.map(serializeCustomerOrder),
        wallet: buildAstrologyWalletSummary(customer.wallet_balance, txs),
        activities: buildCustomerActivityTimeline({
          customer,
          persistedActivities: [],
          consultations: rawConsults,
          orders: rawOrders,
          walletTransactions: txs,
        }),
      };
    },
  };

  return {
    customers,
    sessions,
    otps,
    consultations,
    orders,
    walletTransactions,
    auditLogs,
    capturedOtps,
    getNow,
    advanceMs,
    setOtpProviderMode: (m: 'configured' | 'unconfigured' | 'fail_delivery') => {
      otpProviderMode = m;
    },
    otpDeliveryProvider,
    authStore,
    portalStore,
    adminStore,
  };
}

describe('ASTRO MILAAN — Dedicated Astrology Customer Module (End-to-End Integration & Security)', () => {
  let server: http.Server;
  let baseUrl = '';
  let harness: ReturnType<typeof createInMemoryHarness>;
  let activeAdminHeader = 'valid-super-admin';

  beforeEach(async () => {
    harness = createInMemoryHarness();
    const app = express();
    app.use(express.json({ limit: '5mb' }));

    app.use(
      '/api/astrology/auth',
      createAstrologyAuthRouter({
        store: harness.authStore,
        otpDeliveryProvider: harness.otpDeliveryProvider,
        rateLimiter: new SlidingWindowRateLimiter(),
        getNow: harness.getNow,
      })
    );

    app.use(
      '/api/astrology/customer',
      createAstrologyCustomerPortalRouter({
        authStore: {
          findActiveSessionByTokenHash: (h, now) => harness.authStore.findActiveSessionByTokenHash(h, now),
          findCustomerById: (id) => harness.authStore.findCustomerById(id),
          touchSessionActivity: (id, now) => harness.authStore.touchSessionActivity(id, now),
        },
        portalStore: harness.portalStore,
        getNow: harness.getNow,
      })
    );

    app.use(
      '/api/admin/astrology-customers',
      createAdminAstrologyCustomerRouter({
        store: harness.adminStore,
        adminAuthMiddleware: (req: AuthenticatedAdminRequest, res, next) => {
          const auth = req.headers.authorization;
          if (auth === `Bearer ${activeAdminHeader}`) {
            req.admin = {
              id: 'adm_test_1',
              email: 'admin@astromilaan.test',
              name: 'Super Admin',
              role: 'super_admin',
              status: 'active',
              created_at: new Date().toISOString(),
            };
            next();
            return;
          }
          res.status(401).json({ error: 'Unauthorized: Missing or invalid admin session.' });
        },
        auditLogger: async (adminId, adminEmail, action, entityType, entityId, details) => {
          harness.auditLogs.push({ adminId, adminEmail, action, entityType, entityId, details });
        },
      })
    );

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function req(
    path: string,
    opts: {
      method?: string;
      body?: unknown;
      jar?: CookieJar;
      headers?: Record<string, string>;
      omitCsrfHeader?: boolean;
    } = {}
  ) {
    const method = (opts.method || 'GET').toUpperCase();
    const headers: Record<string, string> = { ...(opts.headers || {}) };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (method !== 'GET' && method !== 'HEAD' && !opts.omitCsrfHeader) {
      headers['X-Requested-With'] = 'XMLHttpRequest';
    }
    if (opts.jar) {
      const cookieVal = opts.jar.headerValue();
      if (cookieVal) headers['Cookie'] = cookieVal;
    }
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    if (opts.jar) {
      opts.jar.applySetCookie(response.headers);
    }
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: response.status, data, headers: response.headers };
  }

  async function registerVerifyAndLoginCustomer(
    info: {
      full_name: string;
      mobile_number: string;
      email: string;
      password: string;
      channel?: 'mobile' | 'email';
    },
    jar: CookieJar
  ) {
    const reg = await req('/api/astrology/auth/register', {
      method: 'POST',
      body: {
        full_name: info.full_name,
        mobile_number: info.mobile_number,
        email: info.email,
        country: 'India',
        state: 'Rajasthan',
        city: 'Jaipur',
        password: info.password,
        confirm_password: info.password,
        verification_channel: info.channel || 'mobile',
      },
    });
    expect(reg.status).toBe(201);
    const latestOtp = harness.capturedOtps[harness.capturedOtps.length - 1];
    expect(latestOtp).toBeDefined();

    const verify = await req('/api/astrology/auth/verify-otp', {
      method: 'POST',
      body: {
        identifier: info.channel === 'email' ? info.email : info.mobile_number,
        otp: latestOtp.otp,
        purpose: 'registration',
      },
    });
    expect(verify.status).toBe(200);

    const login = await req('/api/astrology/auth/login', {
      method: 'POST',
      jar,
      body: {
        identifier: info.email,
        password: info.password,
      },
    });
    expect(login.status).toBe(200);
    return login.data.customer as Record<string, unknown>;
  }

  // 1. Registration Failure Recovery & 503 Pre-flight Guard
  it('prevents orphaned accounts on 503 OTP_PROVIDER_NOT_CONFIGURED and rolls back cleanly on delivery failure', async () => {
    harness.setOtpProviderMode('unconfigured');
    const res503 = await req('/api/astrology/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Aarav Sharma',
        mobile_number: '9876543210',
        email: 'aarav@example.com',
        country: 'India',
        state: 'Rajasthan',
        city: 'Jaipur',
        password: 'StrongPassword#2026',
        confirm_password: 'StrongPassword#2026',
      },
    });
    expect(res503.status).toBe(503);
    expect(res503.data.code).toBe('OTP_PROVIDER_NOT_CONFIGURED');
    expect(harness.customers.length).toBe(0);
    expect(harness.otps.length).toBe(0);

    // Mid-delivery failure triggers atomic rollback so user is never stuck in duplicate-registration dead end
    harness.setOtpProviderMode('fail_delivery');
    const resFail = await req('/api/astrology/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Aarav Sharma',
        mobile_number: '9876543210',
        email: 'aarav@example.com',
        country: 'India',
        state: 'Rajasthan',
        city: 'Jaipur',
        password: 'StrongPassword#2026',
        confirm_password: 'StrongPassword#2026',
      },
    });
    expect(resFail.status).toBe(502);
    expect(harness.customers.length).toBe(0);
    expect(harness.otps.length).toBe(0);

    // Retrying once provider is configured succeeds immediately with zero conflict
    harness.setOtpProviderMode('configured');
    const resRetry = await req('/api/astrology/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Aarav Sharma',
        mobile_number: '9876543210',
        email: 'aarav@example.com',
        country: 'India',
        state: 'Rajasthan',
        city: 'Jaipur',
        password: 'StrongPassword#2026',
        confirm_password: 'StrongPassword#2026',
      },
    });
    expect(resRetry.status).toBe(201);
    expect(harness.customers.length).toBe(1);
    expect(harness.customers[0].account_status).toBe('pending_verification');
    expect(harness.customers[0].mobile_verified).toBe(false);
    expect(harness.customers[0].email_verified).toBe(false);
  });

  // 2. Single-Channel OTP Verification, Replay Prevention, Attempts, Expiry, Anti-Enumeration Conflicts
  it('enforces single-channel verification policy, OTP single-use, attempt limits, and anti-enumeration duplicate conflict', async () => {
    const reg = await req('/api/astrology/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Meera Joshi',
        mobile_number: '9876500001',
        email: 'meera@example.com',
        country: 'India',
        state: 'Maharashtra',
        city: 'Pune',
        password: 'StrongPassword#2026',
        confirm_password: 'StrongPassword#2026',
        verification_channel: 'mobile',
      },
    });
    expect(reg.status).toBe(201);

    // Login MUST fail while pending_verification
    const blockedLogin = await req('/api/astrology/auth/login', {
      method: 'POST',
      body: { identifier: 'meera@example.com', password: 'StrongPassword#2026' },
    });
    expect(blockedLogin.status).toBe(403);
    expect(blockedLogin.data.verificationRequired).toBe(true);

    // Duplicate email OR mobile returns uniform 409 without revealing which field matched
    const dupEmail = await req('/api/astrology/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Other Person',
        mobile_number: '9999988888',
        email: 'meera@example.com',
        country: 'India',
        state: 'Delhi',
        city: 'New Delhi',
        password: 'OtherPassword#2026',
        confirm_password: 'OtherPassword#2026',
      },
    });
    expect(dupEmail.status).toBe(409);
    expect(dupEmail.data.code).toBe('REGISTRATION_CONFLICT');
    expect(String(dupEmail.data.error)).not.toMatch(/email already|mobile already/i);

    // Wrong OTP increments attempts
    const badOtp = await req('/api/astrology/auth/verify-otp', {
      method: 'POST',
      body: { identifier: '9876500001', otp: '000000', purpose: 'registration' },
    });
    expect(badOtp.status).toBe(400);

    // Valid OTP verifies ONLY mobile channel & activates account
    const otpCode = harness.capturedOtps[0].otp;
    const verified = await req('/api/astrology/auth/verify-otp', {
      method: 'POST',
      body: { identifier: '9876500001', otp: otpCode, purpose: 'registration' },
    });
    expect(verified.status).toBe(200);
    expect(verified.data.account_status).toBe('active');
    expect(verified.data.mobile_verified).toBe(true);
    expect(verified.data.email_verified).toBe(false);

    // Replaying the same OTP fails
    const replay = await req('/api/astrology/auth/verify-otp', {
      method: 'POST',
      body: { identifier: '9876500001', otp: otpCode, purpose: 'registration' },
    });
    expect(replay.status).toBe(400);
  });

  // 3. Resend OTP Cooldown & Pending Verification Resume
  it('enforces 60s resend cooldown and allows resuming pending verification without leaking account existence', async () => {
    await req('/api/astrology/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Rohan Verma',
        mobile_number: '9876500002',
        email: 'rohan@example.com',
        country: 'India',
        state: 'Gujarat',
        city: 'Ahmedabad',
        password: 'StrongPassword#2026',
        confirm_password: 'StrongPassword#2026',
      },
    });

    // Immediate resend triggers 429 cooldown
    const tooFast = await req('/api/astrology/auth/resend-otp', {
      method: 'POST',
      body: { identifier: '9876500002', purpose: 'registration' },
    });
    expect(tooFast.status).toBe(429);

    // After 61 seconds, resend succeeds and issues fresh OTP
    harness.advanceMs(61_000);
    const okResend = await req('/api/astrology/auth/resend-otp', {
      method: 'POST',
      body: { identifier: 'rohan@example.com', purpose: 'registration', channel: 'mobile' },
    });
    expect(okResend.status).toBe(200);
    expect(harness.capturedOtps.length).toBe(2);

    // Unknown account resend returns uniform 200 (anti-enumeration)
    const unknownResend = await req('/api/astrology/auth/resend-otp', {
      method: 'POST',
      body: { identifier: 'nobody@example.com', purpose: 'registration' },
    });
    expect(unknownResend.status).toBe(200);
  });

  // 4. Login (Email & Mobile), Cookie Security, CSRF, /me, Logout & Session Revocation
  it('authenticates via email or mobile with HttpOnly cookie, enforces CSRF, and revokes session on logout', async () => {
    const jar = createCookieJar();
    await registerVerifyAndLoginCustomer(
      {
        full_name: 'Ananya Kulkarni',
        mobile_number: '9876500003',
        email: 'ananya@example.com',
        password: 'StrongPassword#2026',
      },
      jar
    );

    // Verify HttpOnly cookie flags and isolated cookie name
    const setCookieHeader = jar.rawSetCookies.find((c) =>
      c.startsWith(`${ASTROLOGY_SESSION_COOKIE_NAME}=`)
    );
    expect(setCookieHeader).toBeDefined();
    expect(setCookieHeader).toMatch(/HttpOnly/i);
    expect(setCookieHeader).toMatch(/SameSite=/i);
    expect(setCookieHeader).toMatch(/Path=\//i);

    // /me works and never returns password_hash or password_salt
    const me = await req('/api/astrology/auth/me', { jar });
    expect(me.status).toBe(200);
    const meCust = me.data.customer as Record<string, unknown>;
    expect(meCust.email).toBe('ananya@example.com');
    expect(meCust.password_hash).toBeUndefined();
    expect(meCust.password_salt).toBeUndefined();

    // Mutating request WITHOUT CSRF header/Origin is rejected with 403
    const csrfBlocked = await req('/api/astrology/customer/profile', {
      method: 'PATCH',
      jar,
      omitCsrfHeader: true,
      body: { city: 'Mumbai' },
    });
    expect(csrfBlocked.status).toBe(403);

    // Login also works with mobile number
    const mobileJar = createCookieJar();
    const mobileLogin = await req('/api/astrology/auth/login', {
      method: 'POST',
      jar: mobileJar,
      body: { identifier: '9876500003', password: 'StrongPassword#2026' },
    });
    expect(mobileLogin.status).toBe(200);

    // Wrong password rejected with 401
    const wrongPass = await req('/api/astrology/auth/login', {
      method: 'POST',
      body: { identifier: 'ananya@example.com', password: 'WrongPassword#2026' },
    });
    expect(wrongPass.status).toBe(401);

    // Logout revokes ONLY this session and clears ONLY astro_customer_session cookie
    const logoutRes = await req('/api/astrology/auth/logout', { method: 'POST', jar });
    expect(logoutRes.status).toBe(200);
    const meAfterLogout = await req('/api/astrology/auth/me', { jar });
    expect(meAfterLogout.status).toBe(401);
  });

  // 5. Forgot Password & Reset Password revokes all existing sessions
  it('supports forgot/reset password flow and revokes all active customer sessions upon reset', async () => {
    const jar = createCookieJar();
    await registerVerifyAndLoginCustomer(
      {
        full_name: 'Vikram Nair',
        mobile_number: '9876500004',
        email: 'vikram@example.com',
        password: 'OldPassword#2026',
      },
      jar
    );

    const forgot = await req('/api/astrology/auth/forgot-password', {
      method: 'POST',
      body: { identifier: 'vikram@example.com', channel: 'email' },
    });
    expect(forgot.status).toBe(200);
    const resetOtp = harness.capturedOtps[harness.capturedOtps.length - 1].otp;

    const reset = await req('/api/astrology/auth/reset-password', {
      method: 'POST',
      body: {
        identifier: 'vikram@example.com',
        otp: resetOtp,
        new_password: 'NewStrongPassword#2026',
        confirm_password: 'NewStrongPassword#2026',
      },
    });
    expect(reset.status).toBe(200);

    // Existing session cookie must now be revoked (401)
    const oldSessionMe = await req('/api/astrology/auth/me', { jar });
    expect(oldSessionMe.status).toBe(401);

    // Old password fails, new password succeeds
    const oldPassLogin = await req('/api/astrology/auth/login', {
      method: 'POST',
      body: { identifier: 'vikram@example.com', password: 'OldPassword#2026' },
    });
    expect(oldPassLogin.status).toBe(401);

    const newPassLogin = await req('/api/astrology/auth/login', {
      method: 'POST',
      body: { identifier: 'vikram@example.com', password: 'NewStrongPassword#2026' },
    });
    expect(newPassLogin.status).toBe(200);
  });

  // 6. Profile Updates, Protected Field Stripping, Photo Magic-Byte Validation & Saved Addresses CRUD
  it('updates profile & saved addresses, blocks protected-field tampering, and validates uploaded photo magic bytes', async () => {
    const jar = createCookieJar();
    await registerVerifyAndLoginCustomer(
      {
        full_name: 'Kavya Iyer',
        mobile_number: '9876500005',
        email: 'kavya@example.com',
        password: 'StrongPassword#2026',
      },
      jar
    );

    // Attempt mass-assignment tampering alongside legitimate updates
    const patchRes = await req('/api/astrology/customer/profile', {
      method: 'PATCH',
      jar,
      body: {
        full_name: 'Kavya Iyer',
        gender: 'Female',
        occupation: 'Architect',
        birth_date: '1994-05-12',
        birth_time: '08:45',
        birth_city: 'Chennai',
        birth_state: 'Tamil Nadu',
        birth_country: 'India',
        wallet_balance: 999999, // MUST BE IGNORED
        account_status: 'suspended', // MUST BE IGNORED
        email_verified: true, // MUST BE IGNORED
      },
    });
    expect(patchRes.status).toBe(200);
    const updated = patchRes.data.customer as Record<string, unknown>;
    expect(updated.occupation).toBe('Architect');
    expect(updated.birth_city).toBe('Chennai');
    expect(updated.wallet_balance).toBe(0);
    expect(updated.account_status).toBe('active');
    expect(updated.email_verified).toBe(false);

    // Spoofed SVG/HTML masquerading as PNG is rejected
    const badPhoto = await req('/api/astrology/customer/profile/photo', {
      method: 'POST',
      jar,
      body: { photoDataUrl: FAKE_PNG_SVG_DATA_URL },
    });
    expect(badPhoto.status).toBe(400);

    // Valid PNG magic bytes accepted
    const okPhoto = await req('/api/astrology/customer/profile/photo', {
      method: 'POST',
      jar,
      body: { photoDataUrl: VALID_PNG_DATA_URL },
    });
    expect(okPhoto.status).toBe(200);

    // Saved Addresses CRUD (add -> edit -> set default -> delete)
    const addAddr1 = await req('/api/astrology/customer/addresses', {
      method: 'POST',
      jar,
      body: {
        fullName: 'Kavya Iyer',
        mobile: '9876500005',
        houseFlatBuilding: 'Flat 301',
        streetArea: 'Adyar Main Road',
        country: 'India',
        state: 'Tamil Nadu',
        city: 'Chennai',
        pinCode: '600020',
        addressType: 'Home',
      },
    });
    expect(addAddr1.status).toBe(201);
    const addr1Id = (addAddr1.data.address as Record<string, string>).id;

    const addAddr2 = await req('/api/astrology/customer/addresses', {
      method: 'POST',
      jar,
      body: {
        fullName: 'Kavya Office',
        mobile: '9876500005',
        houseFlatBuilding: 'Tower B',
        streetArea: 'OMR IT Park',
        country: 'India',
        state: 'Tamil Nadu',
        city: 'Chennai',
        pinCode: '600096',
        addressType: 'Office',
      },
    });
    expect(addAddr2.status).toBe(201);
    const addr2Id = (addAddr2.data.address as Record<string, string>).id;

    const setDef = await req(`/api/astrology/customer/addresses/${addr2Id}/default`, {
      method: 'PATCH',
      jar,
    });
    expect(setDef.status).toBe(200);
    const addrList = setDef.data.addresses as Array<{ id: string; isDefault: boolean }>;
    expect(addrList.find((a) => a.id === addr2Id)?.isDefault).toBe(true);
    expect(addrList.find((a) => a.id === addr1Id)?.isDefault).toBe(false);

    const delAddr = await req(`/api/astrology/customer/addresses/${addr1Id}`, {
      method: 'DELETE',
      jar,
    });
    expect(delAddr.status).toBe(200);
    expect((delAddr.data.addresses as unknown[]).length).toBe(1);
  });

  // 7. Strict Customer A vs Customer B Isolation, Astrology-Only Store Orders & Server-Side Pricing
  it('enforces strict cross-customer isolation, Astrology-only order filtering, and authoritative server pricing', async () => {
    const jarA = createCookieJar();
    const jarB = createCookieJar();

    const custA = await registerVerifyAndLoginCustomer(
      {
        full_name: 'Customer Alpha',
        mobile_number: '9876500010',
        email: 'alpha@example.com',
        password: 'StrongPassword#2026',
      },
      jarA
    );
    await registerVerifyAndLoginCustomer(
      {
        full_name: 'Customer Beta',
        mobile_number: '9876500011',
        email: 'beta@example.com',
        password: 'StrongPassword#2026',
      },
      jarB
    );

    const customerAId = String(custA.customer_id);

    // Seed a Matrimonial Gifts Store order under customerAId to prove Astrology Orders endpoint excludes it
    harness.orders.push({
      id: 'ord_gifts_leak_check',
      store_type: 'gifts',
      tracking_number: 'GIFT-123',
      customer_id: customerAId,
      customer_name: 'Customer Alpha',
      customer_phone: '9876500010',
      delivery_address: 'Jaipur',
      items: [],
      subtotal: 999,
      discount_amount: 0,
      shipping_fee: 0,
      total_amount: 999,
      payment_status: 'Paid',
      order_status: 'Processing',
      delivery_status: 'Processing',
      shipping_carrier: 'BlueDart',
      estimated_delivery: '3 days',
      status_timeline: [],
      created_at: harness.getNow().toISOString(),
      updated_at: harness.getNow().toISOString(),
    } as unknown as IOrder);

    // Customer A books a consultation (client attempts to spoof fee = 1, server enforces 30 * 15 = 450)
    const createConsult = await req('/api/astrology/customer/consultations', {
      method: 'POST',
      jar: jarA,
      body: {
        astrologerId: 'astro_vedic_1',
        type: 'audio',
        scheduledDate: '2026-07-01',
        scheduledTimeSlot: '11:00 AM',
        durationMinutes: 15,
        fee: 1, // MUST BE IGNORED
      },
    });
    expect(createConsult.status).toBe(201);
    const consultA = createConsult.data.consultation as Record<string, unknown>;
    expect(consultA.amount).toBe(450);

    // Customer A places an Astrology Store order (server computes authoritative ₹1500 * 2 = ₹3000 + free shipping)
    const createOrder = await req('/api/astrology/customer/orders', {
      method: 'POST',
      jar: jarA,
      body: {
        items: [{ productId: 'prod_rudraksha_5mukhi', quantity: 2 }],
        recipientName: 'Customer Alpha',
        recipientPhone: '9876500010',
        deliveryAddress: '12 Johari Bazaar, Jaipur, Rajasthan 302003, India',
      },
    });
    expect(createOrder.status).toBe(201);
    const orderA = createOrder.data.order as Record<string, unknown>;
    expect(orderA.subtotal).toBe(3000);
    expect(orderA.storeType).toBe('astrology');

    // Customer A's /orders list returns ONLY Astrology Store order (Gifts Store order excluded!)
    const ordersA = await req('/api/astrology/customer/orders', { jar: jarA });
    expect(ordersA.status).toBe(200);
    const listA = ordersA.data.orders as Array<Record<string, unknown>>;
    expect(listA.length).toBe(1);
    expect(listA[0].id).toBe(orderA.id);

    // Customer B CANNOT view Customer A's consultation or order
    const idorConsult = await req(`/api/astrology/customer/consultations/${consultA.id}`, {
      jar: jarB,
    });
    expect(idorConsult.status).toBe(404);

    const idorOrder = await req(`/api/astrology/customer/orders/${orderA.id}`, {
      jar: jarB,
    });
    expect(idorOrder.status).toBe(404);

    const listBOrders = await req('/api/astrology/customer/orders', { jar: jarB });
    expect((listBOrders.data.orders as unknown[]).length).toBe(0);
  });

  // 8. Cross-Portal Isolation & Admin Astrology Customer Management + Suspend Session Revocation + Audit Log
  it('enforces cross-portal isolation and allows Admin to view, filter, and suspend Astrology Customers with audit logging', async () => {
    const custJar = createCookieJar();
    const cust = await registerVerifyAndLoginCustomer(
      {
        full_name: 'Devika Menon',
        mobile_number: '9876500020',
        email: 'devika@example.com',
        password: 'StrongPassword#2026',
      },
      custJar
    );
    const customerId = String(cust.customer_id);

    // Matrimonial `customer_session` cookie CANNOT access Astrology Customer API
    const fakeMatrimonialJar = createCookieJar();
    fakeMatrimonialJar.cookies.set('customer_session', 'some_matrimonial_token');
    const crossPortalRes = await req('/api/astrology/customer/profile', {
      jar: fakeMatrimonialJar,
    });
    expect(crossPortalRes.status).toBe(401);

    // Astrology Customer cookie CANNOT access Admin API
    const custToAdmin = await req('/api/admin/astrology-customers/stats', { jar: custJar });
    expect(custToAdmin.status).toBe(401);

    // Authenticated Admin accesses stats, list, and customer detail (zero password_hash leaks)
    const adminHeaders = { Authorization: `Bearer ${activeAdminHeader}` };
    const statsRes = await req('/api/admin/astrology-customers/stats', { headers: adminHeaders });
    expect(statsRes.status).toBe(200);
    expect((statsRes.data.stats as Record<string, number>).totalCustomers).toBe(1);

    const listRes = await req('/api/admin/astrology-customers?search=Devika&status=active', {
      headers: adminHeaders,
    });
    expect(listRes.status).toBe(200);
    expect((listRes.data.customers as unknown[]).length).toBe(1);

    const detailRes = await req(`/api/admin/astrology-customers/${customerId}`, {
      headers: adminHeaders,
    });
    expect(detailRes.status).toBe(200);
    const detailCust = detailRes.data.customer as Record<string, unknown>;
    expect(detailCust.password_hash).toBeUndefined();
    expect(detailCust.password_salt).toBeUndefined();

    // Admin suspends customer -> revokes active Astrology Customer session + writes Admin audit log
    const suspendRes = await req(`/api/admin/astrology-customers/${customerId}/status`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: { status: 'suspended', reason: 'Policy review' },
    });
    expect(suspendRes.status).toBe(200);
    expect(harness.auditLogs.length).toBe(1);
    expect(harness.auditLogs[0].action).toBe('SUSPEND_ASTROLOGY_CUSTOMER');

    // Suspended customer's active session is immediately rejected (401) and re-login blocked (403)
    const meAfterSuspend = await req('/api/astrology/auth/me', { jar: custJar });
    expect(meAfterSuspend.status).toBe(401);

    const loginAfterSuspend = await req('/api/astrology/auth/login', {
      method: 'POST',
      body: { identifier: 'devika@example.com', password: 'StrongPassword#2026' },
    });
    expect(loginAfterSuspend.status).toBe(403);
  });

  // 9. Real OTP Provider Adapters (Gmail SMTP & Twilio SMS) verified with mocked transport/fetch
  it('validates Gmail SMTP Email & Twilio SMS adapter behavior without sending live external messages', async () => {
    // Unconfigured env returns honest PROVIDER_NOT_CONFIGURED
    const unconfigured = createEnvAstrologyOtpDeliveryProvider({});
    expect(unconfigured.isChannelConfigured('email')).toBe(false);
    expect(unconfigured.isChannelConfigured('mobile')).toBe(false);
    const resNone = await unconfigured.sendOtp({
      channel: 'email',
      destination: 'test@example.com',
      otpCode: '123456',
      purpose: 'registration',
      expiresInMinutes: 10,
    });
    expect(resNone.delivered).toBe(false);
    expect(resNone.status).toBe('PROVIDER_NOT_CONFIGURED');

    // Configured adapters call Gmail SMTP (mocked Nodemailer) & Twilio (mocked fetch) — zero live messages sent
    const mockSendMail = vi.fn().mockResolvedValue({
      messageId: '<smtp_test_123@astromilaan.test>',
      accepted: ['test@example.com'],
      rejected: [],
    });
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ sid: 'SM123' }),
    });

    const configured = createEnvAstrologyOtpDeliveryProvider(
      {
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_PORT: '587',
        SMTP_SECURE: 'false',
        SMTP_USER: 'mailer@astromilaan.test',
        SMTP_PASS: 'test-app-password-value',
        SMTP_FROM: 'AstroMilaan <mailer@astromilaan.test>',
        TWILIO_ACCOUNT_SID: 'AC1234567890',
        TWILIO_AUTH_TOKEN: 'twilio_test_token',
        TWILIO_FROM_NUMBER: '+15005550006',
      },
      mockFetch as unknown as typeof fetch,
      () => ({
        sendMail: mockSendMail,
        verify: vi.fn().mockResolvedValue(true),
      })
    );

    expect(configured.isChannelConfigured('email')).toBe(true);
    expect(configured.isChannelConfigured('mobile')).toBe(true);

    const emailResult = await configured.sendOtp({
      channel: 'email',
      destination: 'test@example.com',
      otpCode: '654321',
      purpose: 'registration',
      expiresInMinutes: 10,
    });
    expect(emailResult.delivered).toBe(true);
    expect(emailResult.status).toBe('DELIVERED');
    expect(emailResult.provider).toBe('gmail_smtp');
    expect(mockSendMail).toHaveBeenCalledTimes(1);

    const smsResult = await configured.sendOtp({
      channel: 'mobile',
      destination: '9876543210',
      otpCode: '654321',
      purpose: 'registration',
      expiresInMinutes: 10,
    });
    expect(smsResult.delivered).toBe(true);
    expect(smsResult.status).toBe('DELIVERED');
    expect(smsResult.provider).toBe('twilio');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  // 10. Local OTP Development Mode (Email & Mobile SMS) + Strict Production Rejection Guard
  it('supports separate Email & Mobile local dev OTP channels (10-min TTL, no external calls) and rejects local mode in production', async () => {
    const mockFetch = vi.fn();

    // A. Non-production local mode provider
    const localProvider = createEnvAstrologyOtpDeliveryProvider(
      { NODE_ENV: 'development', ASTROLOGY_OTP_MODE: 'local' },
      mockFetch as unknown as typeof fetch
    );
    expect(localProvider.isChannelConfigured('email')).toBe(true);
    expect(localProvider.isChannelConfigured('mobile')).toBe(true);
    expect(localProvider.isLocalModeRejectedInProduction?.()).toBe(false);
    const localCfg = localProvider.getConfigStatus();
    expect(localCfg.otpMode).toBe('local');
    expect(localCfg.email.provider).toBe('local_email_dev');
    expect(localCfg.sms.provider).toBe('local_sms_dev');

    const localHarness = createInMemoryHarness();
    const localApp = express();
    localApp.use(express.json());
    localApp.use(
      '/api/astrology/auth',
      createAstrologyAuthRouter({
        store: localHarness.authStore,
        otpDeliveryProvider: localProvider,
        rateLimiter: new SlidingWindowRateLimiter(),
        getNow: localHarness.getNow,
      })
    );
    const localServer = await new Promise<http.Server>((resolve) => {
      const s = localApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    const localPort = (localServer.address() as { port: number }).port;
    const localReq = async (path: string, body: unknown) => {
      const r = await fetch(`http://127.0.0.1:${localPort}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify(body),
      });
      return { status: r.status, data: (await r.json()) as Record<string, unknown> };
    };

    try {
      // 1. Local Email OTP signup & verification
      const emailReg = await localReq('/api/astrology/auth/register', {
        full_name: 'Email Local Dev',
        mobile_number: '9876511111',
        email: 'email.local@example.com',
        country: 'India',
        state: 'Rajasthan',
        city: 'Jaipur',
        password: 'StrongPassword#2026',
        confirm_password: 'StrongPassword#2026',
        verification_channel: 'email',
      });
      expect(emailReg.status).toBe(201);
      expect(emailReg.data.expiresInSeconds).toBe(600); // 10 minutes
      const emailDevOtp = emailReg.data.devOtp as Record<string, unknown>;
      expect(emailDevOtp).toBeDefined();
      expect(emailDevOtp.channel).toBe('email');
      expect(emailDevOtp.code).toMatch(/^\d{6}$/);
      expect(mockFetch).not.toHaveBeenCalled();

      // Stored OTP must be salted hash only (never plaintext code)
      expect(localHarness.otps[0].otp_hash).not.toContain(String(emailDevOtp.code));

      const emailVerify = await localReq('/api/astrology/auth/verify-otp', {
        identifier: 'email.local@example.com',
        otp: String(emailDevOtp.code),
        purpose: 'registration',
      });
      expect(emailVerify.status).toBe(200);
      expect(emailVerify.data.email_verified).toBe(true);
      expect(emailVerify.data.mobile_verified).toBe(false);
      expect(emailVerify.data.account_status).toBe('active');

      // 2. Local Mobile SMS OTP signup & verification
      const mobileReg = await localReq('/api/astrology/auth/register', {
        full_name: 'Mobile Local Dev',
        mobile_number: '9876522222',
        email: 'mobile.local@example.com',
        country: 'India',
        state: 'Maharashtra',
        city: 'Mumbai',
        password: 'StrongPassword#2026',
        confirm_password: 'StrongPassword#2026',
        verification_channel: 'mobile',
      });
      expect(mobileReg.status).toBe(201);
      expect(mobileReg.data.expiresInSeconds).toBe(600);
      const mobileDevOtp = mobileReg.data.devOtp as Record<string, unknown>;
      expect(mobileDevOtp).toBeDefined();
      expect(mobileDevOtp.channel).toBe('mobile');
      expect(mobileDevOtp.code).toMatch(/^\d{6}$/);
      expect(mockFetch).not.toHaveBeenCalled();

      const mobileVerify = await localReq('/api/astrology/auth/verify-otp', {
        identifier: '9876522222',
        otp: String(mobileDevOtp.code),
        purpose: 'registration',
      });
      expect(mobileVerify.status).toBe(200);
      expect(mobileVerify.data.mobile_verified).toBe(true);
      expect(mobileVerify.data.email_verified).toBe(false);
      expect(mobileVerify.data.account_status).toBe('active');
    } finally {
      await new Promise<void>((resolve) => localServer.close(() => resolve()));
    }

    // B. Strict production rejection when NODE_ENV=production & ASTROLOGY_OTP_MODE=local
    const prodRejectedProvider = createEnvAstrologyOtpDeliveryProvider(
      { NODE_ENV: 'production', ASTROLOGY_OTP_MODE: 'local' },
      mockFetch as unknown as typeof fetch
    );
    expect(prodRejectedProvider.isChannelConfigured('email')).toBe(false);
    expect(prodRejectedProvider.isChannelConfigured('mobile')).toBe(false);
    expect(prodRejectedProvider.isLocalModeRejectedInProduction?.()).toBe(true);
    const prodSend = await prodRejectedProvider.sendOtp({
      channel: 'email',
      destination: 'prod@example.com',
      otpCode: '123456',
      purpose: 'registration',
      expiresInMinutes: 10,
    });
    expect(prodSend.delivered).toBe(false);
    expect(prodSend.status).toBe('LOCAL_MODE_REJECTED_IN_PRODUCTION');
    expect(prodSend.localDevOtp).toBeUndefined();

    const prodHarness = createInMemoryHarness();
    const prodApp = express();
    prodApp.use(express.json());
    prodApp.use(
      '/api/astrology/auth',
      createAstrologyAuthRouter({
        store: prodHarness.authStore,
        otpDeliveryProvider: prodRejectedProvider,
        rateLimiter: new SlidingWindowRateLimiter(),
        getNow: prodHarness.getNow,
      })
    );
    const prodServer = await new Promise<http.Server>((resolve) => {
      const s = prodApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    const prodPort = (prodServer.address() as { port: number }).port;
    try {
      const prodReg = await fetch(`http://127.0.0.1:${prodPort}/api/astrology/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          full_name: 'Prod Guard Test',
          mobile_number: '9876533333',
          email: 'prodguard@example.com',
          country: 'India',
          state: 'Delhi',
          city: 'New Delhi',
          password: 'StrongPassword#2026',
          confirm_password: 'StrongPassword#2026',
          verification_channel: 'email',
        }),
      });
      const prodData = (await prodReg.json()) as Record<string, unknown>;
      expect(prodReg.status).toBe(503);
      expect(prodData.code).toBe('LOCAL_OTP_FORBIDDEN_IN_PRODUCTION');
      expect(prodData.devOtp).toBeUndefined();
      expect(prodHarness.customers.length).toBe(0);
    } finally {
      await new Promise<void>((resolve) => prodServer.close(() => resolve()));
    }
  });

  it('validates all 13 exact wallet recharge presets, bonus math, custom amounts, and rejects invalid inputs', () => {
    const expected: Array<[number, number, number, number]> = [
      [50, 100, 50, 100],
      [100, 100, 100, 200],
      [200, 100, 200, 400],
      [500, 100, 500, 1000],
      [1000, 10, 100, 1100],
      [2000, 10, 200, 2200],
      [3000, 10, 300, 3300],
      [4000, 12, 480, 4480],
      [8000, 12, 960, 8960],
      [15000, 15, 2250, 17250],
      [20000, 15, 3000, 23000],
      [50000, 20, 10000, 60000],
      [100000, 20, 20000, 120000],
    ];

    expect(ASTROLOGY_WALLET_RECHARGE_PRESETS.length).toBe(13);
    for (const [amount, bonusPct, bonusAmt, total] of expected) {
      const result = validateAndComputeWalletRecharge(amount);
      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.breakdown.amount).toBe(amount);
        expect(result.breakdown.bonusPercent).toBe(bonusPct);
        expect(result.breakdown.bonusAmount).toBe(bonusAmt);
        expect(result.breakdown.totalCredit).toBe(total);
        expect(result.breakdown.isPreset).toBe(true);
      }
    }

    // Custom non-preset amount gets 0% bonus
    const custom = validateAndComputeWalletRecharge(250);
    expect(custom.valid).toBe(true);
    if (custom.valid) {
      expect(custom.breakdown.bonusPercent).toBe(0);
      expect(custom.breakdown.bonusAmount).toBe(0);
      expect(custom.breakdown.totalCredit).toBe(250);
      expect(custom.breakdown.isPreset).toBe(false);
    }

    // Invalid inputs strictly rejected
    expect(validateAndComputeWalletRecharge(0).valid).toBe(false);
    expect(validateAndComputeWalletRecharge(-500).valid).toBe(false);
    expect(validateAndComputeWalletRecharge(49).valid).toBe(false);
    expect(validateAndComputeWalletRecharge(100001).valid).toBe(false);
    expect(validateAndComputeWalletRecharge(100.5).valid).toBe(false);
    expect(validateAndComputeWalletRecharge('abc').valid).toBe(false);
    expect(validateAndComputeWalletRecharge(null).valid).toBe(false);
  });

  it('enforces TEST MODE wallet recharge lifecycle, atomic idempotent credits, tamper rejection, and duplicate booking guard', async () => {
    const jarA = createCookieJar();
    const custA = await registerVerifyAndLoginCustomer(
      {
        full_name: 'Wallet Alpha',
        mobile_number: '9876544001',
        email: 'walletalpha@example.com',
        password: 'StrongPassword#2026',
      },
      jarA
    );
    const jarB = createCookieJar();
    await registerVerifyAndLoginCustomer(
      {
        full_name: 'Wallet Beta',
        mobile_number: '9876544002',
        email: 'walletbeta@example.com',
        password: 'StrongPassword#2026',
      },
      jarB
    );

    // 1. Unauthenticated wallet recharge rejected
    const unauthInit = await req('/api/astrology/customer/wallet/recharge/initiate', {
      method: 'POST',
      body: { amount: 500 },
    });
    expect(unauthInit.status).toBe(401);

    // 2. Initiate ₹500 preset while attempting to tamper bonusAmount/totalCredit/customerId
    const init500 = await req('/api/astrology/customer/wallet/recharge/initiate', {
      method: 'POST',
      jar: jarA,
      body: {
        amount: 500,
        bonusAmount: 999999,
        totalCredit: 1000499,
        customerId: 'astro_cust_attacker',
        idempotencyKey: 'idem_test_500',
      },
    });
    expect(init500.status).toBe(201);
    const order500 = init500.data.order as Record<string, unknown>;
    expect(order500.rechargeAmount).toBe(500);
    expect(order500.bonusPercent).toBe(100);
    expect(order500.bonusAmount).toBe(500);
    expect(order500.totalCredit).toBe(1000);
    expect(order500.status).toBe('pending');
    expect(order500.isTestMode).toBe(true);

    // Balance must STILL be 0 before payment confirmation
    const walletBefore = await req('/api/astrology/customer/wallet', { jar: jarA });
    expect((walletBefore.data.wallet as Record<string, unknown>).availableBalance).toBe(0);

    // Reusing same idempotencyKey returns existing pending transaction without duplicating
    const initDup = await req('/api/astrology/customer/wallet/recharge/initiate', {
      method: 'POST',
      jar: jarA,
      body: { amount: 500, idempotencyKey: 'idem_test_500' },
    });
    expect(initDup.status).toBe(200);
    expect(initDup.data.reused).toBe(true);
    expect((initDup.data.order as Record<string, unknown>).transactionId).toBe(order500.transactionId);

    // Cross-customer completion attempt rejected with 404
    const crossComplete = await req(
      `/api/astrology/customer/wallet/recharge/${order500.transactionId}/complete`,
      { method: 'POST', jar: jarB, body: { outcome: 'success' } }
    );
    expect(crossComplete.status).toBe(404);

    // Complete payment as SUCCESS -> credits ₹1,000 (₹500 + ₹500 bonus) atomically
    const completeOk = await req(
      `/api/astrology/customer/wallet/recharge/${order500.transactionId}/complete`,
      { method: 'POST', jar: jarA, body: { outcome: 'success' } }
    );
    expect(completeOk.status).toBe(200);
    expect(completeOk.data.credited).toBe(true);
    expect(completeOk.data.creditedAmount).toBe(1000);
    expect((completeOk.data.wallet as Record<string, unknown>).availableBalance).toBe(1000);
    expect((completeOk.data.wallet as Record<string, unknown>).totalBonusEarned).toBe(500);

    // Replay attempt returns 409 and does NOT double-credit
    const replayOk = await req(
      `/api/astrology/customer/wallet/recharge/${order500.transactionId}/complete`,
      { method: 'POST', jar: jarA, body: { outcome: 'success' } }
    );
    expect(replayOk.status).toBe(409);
    const walletAfterReplay = await req('/api/astrology/customer/wallet', { jar: jarA });
    expect((walletAfterReplay.data.wallet as Record<string, unknown>).availableBalance).toBe(1000);

    // 3. FAILED simulation credits ₹0
    const initFail = await req('/api/astrology/customer/wallet/recharge/initiate', {
      method: 'POST',
      jar: jarA,
      body: { amount: 1000 },
    });
    expect(initFail.status).toBe(201);
    const failTxId = (initFail.data.order as Record<string, unknown>).transactionId as string;
    const completeFail = await req(`/api/astrology/customer/wallet/recharge/${failTxId}/complete`, {
      method: 'POST',
      jar: jarA,
      body: { outcome: 'failed' },
    });
    expect(completeFail.status).toBe(200);
    expect(completeFail.data.credited).toBe(false);
    expect((completeFail.data.transaction as Record<string, unknown>).statusLabel).toBe('FAILED');
    expect((completeFail.data.wallet as Record<string, unknown>).availableBalance).toBe(1000);

    // 4. CANCELLED simulation credits ₹0
    const initCancel = await req('/api/astrology/customer/wallet/recharge/initiate', {
      method: 'POST',
      jar: jarA,
      body: { amount: 250 },
    });
    expect(initCancel.status).toBe(201);
    const cancelTxId = (initCancel.data.order as Record<string, unknown>).transactionId as string;
    const completeCancel = await req(
      `/api/astrology/customer/wallet/recharge/${cancelTxId}/complete`,
      { method: 'POST', jar: jarA, body: { outcome: 'cancelled' } }
    );
    expect(completeCancel.status).toBe(200);
    expect(completeCancel.data.credited).toBe(false);
    expect((completeCancel.data.transaction as Record<string, unknown>).statusLabel).toBe('CANCELLED');
    expect((completeCancel.data.wallet as Record<string, unknown>).availableBalance).toBe(1000);

    // 5. Duplicate active consultation booking returns 409 DUPLICATE_CONSULTATION & 30m applies 10% package discount
    const book1 = await req('/api/astrology/customer/consultations', {
      method: 'POST',
      jar: jarA,
      body: {
        astrologerId: 'astro_vedic_1',
        type: 'video',
        scheduledDate: '2026-08-15',
        scheduledTimeSlot: '11:30 AM - 12:00 PM',
        durationMinutes: 30,
      },
    });
    expect(book1.status).toBe(201);
    // 30 mins * ₹40/min = 1200, 10% discount => 1080
    expect((book1.data.consultation as Record<string, unknown>).amount).toBe(1080);
    expect((book1.data.consultation as Record<string, unknown>).customerId).toBe(custA.customer_id);

    const bookDup = await req('/api/astrology/customer/consultations', {
      method: 'POST',
      jar: jarA,
      body: {
        astrologerId: 'astro_vedic_1',
        type: 'video',
        scheduledDate: '2026-08-15',
        scheduledTimeSlot: '11:30 AM - 12:00 PM',
        durationMinutes: 30,
      },
    });
    expect(bookDup.status).toBe(409);
    expect(bookDup.data.code).toBe('DUPLICATE_CONSULTATION');

    // 6. Test gateway refuses execution in production unless explicitly enabled
    const prodGw = createTestPaymentGateway({ NODE_ENV: 'production' });
    expect(prodGw.isEnabled()).toBe(false);
  });

  // 13. Admin Astrology Management — Live 12 KPIs, Customer Aggregates, Activity Timeline, Wallet Ledger, Orders & Consultations
  it('exposes live Admin Astrology Management KPIs, wallet ledger with TEST MODE tags, orders, consultations, and factual activity timeline with strict RBAC', async () => {
    const jar = createCookieJar();
    const cust = await registerVerifyAndLoginCustomer(
      {
        full_name: 'Meera Joshi',
        mobile_number: '9876599901',
        email: 'meera.admin@example.com',
        password: 'StrongPassword#2026',
      },
      jar
    );
    const customerId = String(cust.customer_id);

    // Seed an unlinked legacy Astrology order to verify it is reported separately and NOT arbitrarily assigned
    harness.orders.push({
      id: 'ord_legacy_unlinked',
      store_type: 'astrology',
      tracking_number: 'LEG-001',
      customer_id: 'legacy_unlinked_user',
      customer_name: 'Legacy User',
      customer_phone: '9999999999',
      delivery_address: 'Pune',
      items: [],
      subtotal: 500,
      discount_amount: 0,
      shipping_fee: 0,
      total_amount: 500,
      payment_status: 'Paid',
      order_status: 'Delivered',
      delivery_status: 'Delivered',
      shipping_carrier: 'Courier',
      estimated_delivery: 'Delivered',
      status_timeline: [],
      created_at: harness.getNow().toISOString(),
      updated_at: harness.getNow().toISOString(),
    } as unknown as IOrder);

    // Real customer order + consultation + TEST MODE wallet recharge
    await req('/api/astrology/customer/orders', {
      method: 'POST',
      jar,
      body: {
        items: [{ productId: 'prod_rudraksha_5mukhi', quantity: 1 }],
        recipientName: 'Meera Joshi',
        recipientPhone: '9876599901',
        deliveryAddress: '10 MG Road, Pune, Maharashtra 411001, India',
      },
    });
    await req('/api/astrology/customer/consultations', {
      method: 'POST',
      jar,
      body: {
        astrologerId: 'astro_vedic_1',
        type: 'chat',
        scheduledDate: '2026-09-01',
        scheduledTimeSlot: '10:00 AM',
        durationMinutes: 15,
      },
    });
    const init = await req('/api/astrology/customer/wallet/recharge/initiate', {
      method: 'POST',
      jar,
      body: { amount: 500 },
    });
    const txId = (init.data.order as Record<string, unknown>).transactionId as string;
    await req(`/api/astrology/customer/wallet/recharge/${txId}/complete`, {
      method: 'POST',
      jar,
      body: { outcome: 'success' },
    });

    // Non-admin/unauthenticated blocked
    expect((await req('/api/admin/astrology-customers/overview', { jar })).status).toBe(401);
    expect((await req('/api/admin/astrology-customers/wallet-transactions', { jar })).status).toBe(401);
    expect((await req('/api/admin/astrology-customers/orders', { jar })).status).toBe(401);
    expect((await req('/api/admin/astrology-customers/consultations', { jar })).status).toBe(401);

    const adminHeaders = { Authorization: `Bearer ${activeAdminHeader}` };

    // Overview KPIs (strictly scoped + unlinked reported transparently)
    const ov = await req('/api/admin/astrology-customers/overview?range=all', { headers: adminHeaders });
    expect(ov.status).toBe(200);
    const overview = ov.data.overview as Record<string, any>;
    expect(overview.totalRegisteredCustomers).toBe(1);
    expect(overview.activeCustomers).toBe(1);
    expect(overview.totalProductOrders).toBe(1);
    expect(overview.pendingOrders).toBe(1);
    expect(overview.totalConsultations).toBe(1);
    expect(overview.upcomingConsultations).toBe(1);
    // ₹500 recharge preset awards +₹500 bonus => ₹1,000 total credited
    expect(overview.totalWalletRecharge).toBe(1000);
    expect(overview.totalWalletBalance).toBe(1000);
    expect(overview.ambiguousReferences.unlinkedOrdersCount).toBe(1);

    // Customers list includes aggregates and zero sensitive fields
    const listRes = await req('/api/admin/astrology-customers?search=Meera&verification=verified', {
      headers: adminHeaders,
    });
    expect(listRes.status).toBe(200);
    const row = (listRes.data.customers as Array<Record<string, any>>)[0];
    expect(row.aggregates.totalOrders).toBe(1);
    expect(row.aggregates.totalConsultations).toBe(1);
    expect(row.aggregates.totalWalletRecharge).toBe(1000);
    expect(row.password_hash).toBeUndefined();
    expect(row.password_salt).toBeUndefined();

    // Wallet ledger marks simulated payments clearly as TEST MODE
    const walletRes = await req('/api/admin/astrology-customers/wallet-transactions', { headers: adminHeaders });
    expect(walletRes.status).toBe(200);
    const txRow = (walletRes.data.transactions as Array<Record<string, any>>)[0];
    expect(txRow.isTestMode).toBe(true);
    expect((walletRes.data.totals as Record<string, number>).totalRecharged).toBe(1000);
    expect((walletRes.data.totals as Record<string, number>).totalBonusCredited).toBe(500);

    // Orders & Consultations tabs return linked records and unlinked counts
    const ordersRes = await req('/api/admin/astrology-customers/orders', { headers: adminHeaders });
    expect(ordersRes.status).toBe(200);
    expect((ordersRes.data.orders as unknown[]).length).toBe(1);
    expect(ordersRes.data.unlinkedOrderCount).toBe(1);

    const consRes = await req('/api/admin/astrology-customers/consultations', { headers: adminHeaders });
    expect(consRes.status).toBe(200);
    expect((consRes.data.consultations as unknown[]).length).toBe(1);

    // Customer detail returns factual chronological activities timeline (no duplicate/fabricated events)
    const detailRes = await req(`/api/admin/astrology-customers/${customerId}`, { headers: adminHeaders });
    expect(detailRes.status).toBe(200);
    const activities = detailRes.data.activities as Array<Record<string, any>>;
    const eventTypes = new Set(activities.map((a) => a.eventType));
    expect(eventTypes.has('customer_registered')).toBe(true);
    expect(eventTypes.has('product_ordered')).toBe(true);
    expect(eventTypes.has('consultation_booked')).toBe(true);
    expect(eventTypes.has('wallet_recharged')).toBe(true);
    expect(activities.length).toBe(4);
  });
});
