/**
 * ASTRO MILAAN — Astrology Customer Real Activity Logging Service
 *
 * Records genuine Astrology Customer events into MongoDB (`astrology_customer_activities`)
 * and builds a strictly real chronological timeline merging logged events with actual
 * persisted database records (`consultations`, `orders`, `wallet_transactions`, `created_at`).
 * Zero fabricated or hardcoded events. Never stores passwords, OTPs, tokens, or payment secrets.
 */
import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  AstrologyCustomerActivityModel,
  type AstrologyCustomerActivityType,
  type IAstrologyCustomer,
  type IAstrologyCustomerActivity,
  type IConsultation,
  type IOrder,
  type IWalletTransaction,
} from '../db/models';

export interface RecordAstrologyActivityInput {
  customerId: string;
  eventType: AstrologyCustomerActivityType;
  title: string;
  description?: string | null;
  referenceType?: IAstrologyCustomerActivity['reference_type'];
  referenceId?: string | null;
  actorRole?: IAstrologyCustomerActivity['actor_role'];
  metadata?: Record<string, unknown> | null;
  createdAt?: string;
}

export interface AstrologyActivityTimelineItem {
  id: string;
  eventType: AstrologyCustomerActivityType;
  title: string;
  description: string | null;
  referenceType: IAstrologyCustomerActivity['reference_type'];
  referenceId: string | null;
  actorRole: IAstrologyCustomerActivity['actor_role'];
  metadata: Record<string, unknown> | null;
  timestamp: string;
  source: 'activity_log' | 'database_record';
}

const SENSITIVE_META_KEY_RE = /(password|salt|otp|token|secret|hash|authorization|cookie|card|cvv)/i;

function sanitizeActivityMetadata(
  raw?: Record<string, unknown> | null
): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (SENSITIVE_META_KEY_RE.test(key)) continue;
    if (value === undefined) continue;
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      clean[key] = typeof value === 'string' ? value.slice(0, 240) : value;
    }
  }
  return Object.keys(clean).length > 0 ? clean : null;
}

/**
 * Best-effort persistent activity recorder.
 * Never throws or blocks primary customer/admin transactions if logging fails
 * or when unit tests run without a MongoDB connection.
 */
export async function recordAstrologyCustomerActivity(
  input: RecordAstrologyActivityInput
): Promise<IAstrologyCustomerActivity | null> {
  try {
    if (!input.customerId || !input.customerId.startsWith('astro_cust_')) {
      return null;
    }
    if (mongoose.connection.readyState !== 1) {
      return null;
    }

    const doc: IAstrologyCustomerActivity = {
      activity_id: `act_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      customer_id: input.customerId,
      event_type: input.eventType,
      title: input.title.trim().slice(0, 180),
      description: input.description ? input.description.trim().slice(0, 500) : null,
      reference_type: input.referenceType ?? null,
      reference_id: input.referenceId ? String(input.referenceId).trim().slice(0, 120) : null,
      actor_role: input.actorRole ?? 'customer',
      metadata: sanitizeActivityMetadata(input.metadata),
      created_at: input.createdAt || new Date().toISOString(),
    };

    await AstrologyCustomerActivityModel.create(doc);
    return doc;
  } catch (err) {
    console.warn(
      '[AstrologyActivity] Failed to persist activity:',
      err instanceof Error ? err.message : 'unknown'
    );
    return null;
  }
}

/**
 * Builds a strictly factual chronological activity timeline by combining:
 * 1) Persisted `astrology_customer_activities` docs
 * 2) Actual MongoDB record timestamps (`customer.created_at`, `consultations`, `orders`, `wallet_transactions`)
 * Deduplicates by `(eventType, referenceId)` so pre-existing records appear truthfully without doubles.
 */
export function buildCustomerActivityTimeline(params: {
  customer: Pick<IAstrologyCustomer, 'customer_id' | 'full_name' | 'created_at'>;
  persistedActivities: IAstrologyCustomerActivity[];
  consultations: IConsultation[];
  orders: IOrder[];
  walletTransactions: IWalletTransaction[];
}): AstrologyActivityTimelineItem[] {
  const { customer, persistedActivities, consultations, orders, walletTransactions } = params;
  const items: AstrologyActivityTimelineItem[] = [];
  const seenKeys = new Set<string>();

  const makeDedupKey = (eventType: AstrologyCustomerActivityType, referenceId: string | null) =>
    referenceId ? `${eventType}:${referenceId}` : null;

  for (const act of persistedActivities) {
    const key = makeDedupKey(act.event_type, act.reference_id ?? null);
    if (key && act.event_type !== 'order_status_updated') {
      seenKeys.add(key);
    }
    items.push({
      id: act.activity_id,
      eventType: act.event_type,
      title: act.title,
      description: act.description ?? null,
      referenceType: act.reference_type ?? null,
      referenceId: act.reference_id ?? null,
      actorRole: act.actor_role,
      metadata: sanitizeActivityMetadata(act.metadata ?? null),
      timestamp: act.created_at,
      source: 'activity_log',
    });
  }

  // Fallback derived from real customer registration document timestamp (for accounts created before activity logger)
  const regKey = makeDedupKey('customer_registered', customer.customer_id);
  if (customer.created_at && regKey && !seenKeys.has(regKey)) {
    seenKeys.add(regKey);
    items.push({
      id: `derived_reg_${customer.customer_id}`,
      eventType: 'customer_registered',
      title: 'Registered Astrology Customer account',
      description: customer.full_name
        ? `Account created for ${customer.full_name}.`
        : 'Account created on Astro Milaan.',
      referenceType: 'customer',
      referenceId: customer.customer_id,
      actorRole: 'customer',
      metadata: null,
      timestamp: customer.created_at,
      source: 'database_record',
    });
  }

  // Derive real consultation booking / completion entries if not already logged
  for (const c of consultations) {
    const bookKey = makeDedupKey('consultation_booked', c.id);
    if (bookKey && !seenKeys.has(bookKey) && c.created_at) {
      seenKeys.add(bookKey);
      items.push({
        id: `derived_cons_book_${c.id}`,
        eventType: 'consultation_booked',
        title: `Booked ${String(c.type || '').toUpperCase()} consultation with ${c.astrologer_name}`,
        description: `Scheduled ${c.scheduled_date} · ${c.scheduled_time_slot} (${c.duration_minutes} mins) · ₹${Number(c.fee || 0).toLocaleString('en-IN')}`,
        referenceType: 'consultation',
        referenceId: c.id,
        actorRole: 'customer',
        metadata: { status: c.status, fee: Number(c.fee || 0), type: c.type },
        timestamp: c.created_at,
        source: 'database_record',
      });
    }

    if (c.status === 'completed') {
      const doneKey = makeDedupKey('consultation_completed', c.id);
      if (doneKey && !seenKeys.has(doneKey)) {
        seenKeys.add(doneKey);
        items.push({
          id: `derived_cons_done_${c.id}`,
          eventType: 'consultation_completed',
          title: `Consultation completed with ${c.astrologer_name}`,
          description: `${String(c.type || '').toUpperCase()} · ${c.duration_minutes} mins`,
          referenceType: 'consultation',
          referenceId: c.id,
          actorRole: 'system',
          metadata: { status: c.status, fee: Number(c.fee || 0) },
          timestamp: c.updated_at || c.created_at,
          source: 'database_record',
        });
      }
    }
  }

  // Derive real Astrology Store order entries if not already logged
  for (const o of orders) {
    const orderKey = makeDedupKey('product_ordered', o.id);
    if (orderKey && !seenKeys.has(orderKey) && o.created_at) {
      seenKeys.add(orderKey);
      items.push({
        id: `derived_ord_${o.id}`,
        eventType: 'product_ordered',
        title: `Placed Astrology Store order ${o.id}`,
        description: `Total ₹${Number(o.total_amount || 0).toLocaleString('en-IN')} · ${o.order_status} · ${o.payment_status}`,
        referenceType: 'order',
        referenceId: o.id,
        actorRole: 'customer',
        metadata: {
          orderStatus: o.order_status,
          paymentStatus: o.payment_status,
          totalAmount: Number(o.total_amount || 0),
        },
        timestamp: o.created_at,
        source: 'database_record',
      });
    }
  }

  // Derive real wallet credit / debit entries if not already logged
  for (const tx of walletTransactions) {
    if (tx.status !== 'completed') continue;
    const eventType: AstrologyCustomerActivityType =
      tx.type === 'credit' ? 'wallet_recharged' : 'wallet_spent';
    const key = makeDedupKey(eventType, tx.id);
    if (key && !seenKeys.has(key)) {
      seenKeys.add(key);
      const isTest = tx.is_test_mode === true || tx.payment_gateway === 'test_mode_gateway';
      items.push({
        id: `derived_tx_${tx.id}`,
        eventType,
        title:
          tx.type === 'credit'
            ? `Wallet recharged ₹${Number(tx.total_credited_amount ?? tx.amount ?? 0).toLocaleString('en-IN')}${isTest ? ' (TEST MODE)' : ''}`
            : `Wallet spent ₹${Number(tx.amount || 0).toLocaleString('en-IN')}`,
        description: tx.description || null,
        referenceType: 'wallet',
        referenceId: tx.id,
        actorRole: 'customer',
        metadata: {
          type: tx.type,
          amount: Number(tx.amount || 0),
          bonusAmount: Number(tx.bonus_amount || 0),
          totalCreditedAmount: Number(tx.total_credited_amount ?? tx.amount ?? 0),
          testMode: isTest,
        },
        timestamp: tx.completed_at || tx.created_at,
        source: 'database_record',
      });
    }
  }

  return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}
