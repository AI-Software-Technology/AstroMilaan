/**
 * ASTRO MILAAN — Dedicated Astrology Customer Portal Service
 *
 * Strictly scoped to `astrology_customers` and authenticated server-side `customer_id`.
 * Reuses validated astronomical calculation, photo magic-byte validation, and address
 * validation utilities without sharing or mutating legacy Matrimonial/User records.
 */
import {
  AstrologerModel,
  AstrologyCustomerModel,
  ConsultationModel,
  OrderModel,
  ProductModel,
  WalletTransactionModel,
  type AstrologyProfileCompletionStatus,
  type IAstrologer,
  type IAstrologyCustomer,
  type IConsultation,
  type ICustomerAddress,
  type IOrder,
  type IProduct,
  type IWalletTransaction,
} from '../db/models';
import {
  ALLOWED_GENDERS,
  ALLOWED_MARITAL_STATUSES,
  buildWalletSummary,
  calculateCustomerBirthChart,
  createAddressId,
  formatAddressSingleLine,
  normalizeAddressesSingleDefault,
  serializeCustomerAddress,
  serializeCustomerConsultation,
  serializeCustomerOrder,
  validateCustomerAddressInput,
  validateProfilePhotoDataUrl,
} from './customerAccountPortalService';
import {
  ASTROLOGY_WALLET_RECHARGE_PRESETS,
  WALLET_RECHARGE_MAX_INR,
  WALLET_RECHARGE_MIN_INR,
  isTestPaymentGatewayAllowed,
  type WalletRechargePreset,
} from './walletRechargeService';

export interface AstrologyProfileCompletionResult {
  percent: number;
  status: AstrologyProfileCompletionStatus;
  completedFields: number;
  totalFields: number;
  missingFields: string[];
}

/**
 * Computes profile completion across Personal Information, Birth Details, and Current Location.
 */
export function computeAstrologyProfileCompletion(
  doc: Partial<IAstrologyCustomer>
): AstrologyProfileCompletionResult {
  const checks: Array<{ key: string; present: boolean }> = [
    { key: 'full_name', present: Boolean(doc.full_name && doc.full_name.trim().length >= 2) },
    { key: 'profile_photo_url', present: Boolean(doc.profile_photo_url && doc.profile_photo_url.trim().length > 0) },
    { key: 'gender', present: Boolean(doc.gender && (ALLOWED_GENDERS as readonly string[]).includes(doc.gender)) },
    { key: 'date_of_birth', present: Boolean(doc.date_of_birth && /^\d{4}-\d{2}-\d{2}$/.test(doc.date_of_birth)) },
    { key: 'marital_status', present: Boolean(doc.marital_status && doc.marital_status.trim().length >= 2) },
    { key: 'occupation', present: Boolean(doc.occupation && doc.occupation.trim().length >= 2) },
    { key: 'birth_date', present: Boolean((doc.birth_date || doc.date_of_birth) && /^\d{4}-\d{2}-\d{2}$/.test(String(doc.birth_date || doc.date_of_birth))) },
    { key: 'birth_time', present: Boolean(doc.birth_time && /^\d{1,2}:\d{2}(:\d{2})?$/.test(doc.birth_time)) },
    { key: 'birth_country', present: Boolean(doc.birth_country && doc.birth_country.trim().length >= 2) },
    { key: 'birth_state', present: Boolean(doc.birth_state && doc.birth_state.trim().length >= 2) },
    { key: 'birth_city', present: Boolean(doc.birth_city && doc.birth_city.trim().length >= 2) },
    { key: 'birth_place', present: Boolean(doc.birth_place && doc.birth_place.trim().length >= 2) },
    { key: 'country', present: Boolean(doc.country && doc.country.trim().length >= 2) },
    { key: 'state', present: Boolean(doc.state && doc.state.trim().length >= 2) },
    { key: 'city', present: Boolean(doc.city && doc.city.trim().length >= 2) },
    { key: 'complete_address', present: Boolean(doc.complete_address && doc.complete_address.trim().length >= 5) },
    { key: 'postal_code', present: Boolean(doc.postal_code && doc.postal_code.trim().length >= 4) },
  ];

  const completedFields = checks.filter((c) => c.present).length;
  const totalFields = checks.length;
  const percent = Math.round((completedFields / totalFields) * 100);
  const status: AstrologyProfileCompletionStatus =
    completedFields === totalFields ? 'complete' : completedFields >= 7 ? 'partial' : 'incomplete';

  return {
    percent,
    status,
    completedFields,
    totalFields,
    missingFields: checks.filter((c) => !c.present).map((c) => c.key),
  };
}

/**
 * Returns the strict set of customer IDs owned by this authenticated Astrology Customer.
 * Includes a legacy ID ONLY when `legacy_link_status === 'verified'` and `verified_legacy_customer_id`
 * is explicitly verified — NEVER guesses by name or unverified email/mobile.
 */
export function getAuthorizedCustomerIds(customer: Pick<IAstrologyCustomer, 'customer_id' | 'legacy_link_status' | 'verified_legacy_customer_id'>): string[] {
  const ids = [customer.customer_id];
  if (
    customer.legacy_link_status === 'verified' &&
    typeof customer.verified_legacy_customer_id === 'string' &&
    customer.verified_legacy_customer_id.trim().length > 0 &&
    customer.verified_legacy_customer_id.trim() !== customer.customer_id
  ) {
    ids.push(customer.verified_legacy_customer_id.trim());
  }
  return ids;
}

export interface AstrologyWalletTransactionDto {
  id: string;
  orderId: string | null;
  type: 'credit' | 'debit';
  amount: number;
  rechargeAmount: number | null;
  bonusPercent: number;
  bonusAmount: number;
  totalCreditedAmount: number | null;
  debitAmount: number | null;
  paymentMethod: string;
  paymentGateway: string | null;
  isTestMode: boolean;
  description: string;
  status: 'completed' | 'pending' | 'failed' | 'cancelled' | 'reversed';
  statusLabel: 'SUCCESS' | 'PENDING' | 'FAILED' | 'CANCELLED' | 'REVERSED';
  failureReason: string | null;
  referenceId: string | null;
  createdAt: string;
  completedAt: string | null;
  // Backward-compatibility alias for older consumers
  date: string;
}

export interface AstrologyWalletSummaryDto {
  availableBalance: number;
  totalAdded: number;
  totalBonusEarned: number;
  totalUsed: number;
  // Backward-compatibility aliases
  totalAmountAdded: number;
  totalAmountUsed: number;
  currency: 'INR';
  paymentGatewayEnabled: boolean;
  testMode: boolean;
  minRechargeAmount: number;
  maxRechargeAmount: number;
  rechargeNotice: string;
  presets: readonly WalletRechargePreset[];
  transactions: AstrologyWalletTransactionDto[];
}

function mapWalletStatusLabel(
  status: IWalletTransaction['status']
): AstrologyWalletTransactionDto['statusLabel'] {
  if (status === 'completed') return 'SUCCESS';
  if (status === 'pending') return 'PENDING';
  if (status === 'failed') return 'FAILED';
  if (status === 'cancelled') return 'CANCELLED';
  return 'REVERSED';
}

export function serializeAstrologyWalletTransaction(
  tx: IWalletTransaction
): AstrologyWalletTransactionDto {
  const numericAmount = Math.max(0, Number(tx.amount) || 0);
  const isCredit = tx.type === 'credit';
  const rechargeAmount = isCredit
    ? Math.max(0, Number(tx.recharge_amount ?? numericAmount) || 0)
    : null;
  const bonusAmount = isCredit ? Math.max(0, Number(tx.bonus_amount) || 0) : 0;
  const bonusPercent = isCredit ? Math.max(0, Number(tx.bonus_percent) || 0) : 0;
  const totalCreditedAmount = isCredit
    ? tx.total_credited_amount !== null && tx.total_credited_amount !== undefined
      ? Math.max(0, Number(tx.total_credited_amount) || 0)
      : Math.max(0, numericAmount)
    : null;
  const debitAmount = !isCredit
    ? Math.max(0, Number(tx.debit_amount ?? numericAmount) || 0)
    : null;

  return {
    id: tx.id,
    orderId: tx.order_id ?? null,
    type: tx.type,
    amount: isCredit ? (tx.status === 'completed' ? totalCreditedAmount ?? numericAmount : numericAmount) : numericAmount,
    rechargeAmount,
    bonusPercent,
    bonusAmount,
    totalCreditedAmount,
    debitAmount,
    paymentMethod:
      tx.payment_method ||
      (tx.is_test_mode
        ? 'Simulated Payment (TEST MODE)'
        : isCredit
          ? 'Wallet Credit'
          : 'Wallet Debit'),
    paymentGateway: tx.payment_gateway ?? null,
    isTestMode: Boolean(tx.is_test_mode),
    description: tx.description,
    status: tx.status,
    statusLabel: mapWalletStatusLabel(tx.status),
    failureReason: tx.failure_reason ?? null,
    referenceId: tx.reference_id ?? null,
    createdAt: tx.created_at,
    completedAt: tx.completed_at ?? null,
    date: tx.created_at,
  };
}

export function buildAstrologyWalletSummary(
  availableBalance: number,
  txDocs: IWalletTransaction[],
  env: NodeJS.ProcessEnv = process.env
): AstrologyWalletSummaryDto {
  const sorted = [...txDocs].sort((a, b) => b.created_at.localeCompare(a.created_at));
  let totalAdded = 0;
  let totalBonusEarned = 0;
  let totalUsed = 0;

  for (const tx of sorted) {
    if (tx.status === 'completed') {
      if (tx.type === 'credit') {
        const credited =
          tx.total_credited_amount !== null && tx.total_credited_amount !== undefined
            ? Number(tx.total_credited_amount) || 0
            : Number(tx.amount) || 0;
        totalAdded += credited;
        totalBonusEarned += Number(tx.bonus_amount) || 0;
      } else if (tx.type === 'debit') {
        totalUsed += Number(tx.debit_amount ?? tx.amount) || 0;
      }
    }
  }

  const testGatewayEnabled = isTestPaymentGatewayAllowed(env);

  return {
    availableBalance: Math.max(0, Math.round((Number(availableBalance) || 0) * 100) / 100),
    totalAdded: Math.round(totalAdded * 100) / 100,
    totalBonusEarned: Math.round(totalBonusEarned * 100) / 100,
    totalUsed: Math.round(totalUsed * 100) / 100,
    totalAmountAdded: Math.round(totalAdded * 100) / 100,
    totalAmountUsed: Math.round(totalUsed * 100) / 100,
    currency: 'INR',
    paymentGatewayEnabled: testGatewayEnabled,
    testMode: testGatewayEnabled,
    minRechargeAmount: WALLET_RECHARGE_MIN_INR,
    maxRechargeAmount: WALLET_RECHARGE_MAX_INR,
    rechargeNotice: testGatewayEnabled
      ? 'TEST MODE payment gateway active for Preview verification. No real money is charged.'
      : 'Online wallet recharge is currently unavailable.',
    presets: ASTROLOGY_WALLET_RECHARGE_PRESETS,
    transactions: sorted.map(serializeAstrologyWalletTransaction),
  };
}

export interface AstrologyCustomerPortalStore {
  findCustomerById: (customerId: string) => Promise<IAstrologyCustomer | null>;
  updateCustomerFields: (
    customerId: string,
    patch: Partial<IAstrologyCustomer>
  ) => Promise<IAstrologyCustomer | null>;
  listConsultationsForCustomerIds: (
    customerIds: string[],
    options?: { page?: number; limit?: number }
  ) => Promise<{ items: IConsultation[]; total: number; page: number; limit: number }>;
  findConsultationForCustomerIds: (
    customerIds: string[],
    consultationId: string
  ) => Promise<IConsultation | null>;
  findDuplicateActiveConsultation: (params: {
    customerId: string;
    astrologerId: string;
    type: 'chat' | 'audio' | 'video';
    scheduledDate: string;
    scheduledTimeSlot: string;
  }) => Promise<IConsultation | null>;
  createConsultation: (doc: IConsultation) => Promise<IConsultation>;
  findAstrologerById: (astrologerId: string) => Promise<IAstrologer | null>;
  listAstrologyOrdersForCustomerIds: (
    customerIds: string[],
    options?: { page?: number; limit?: number }
  ) => Promise<{ items: IOrder[]; total: number; page: number; limit: number }>;
  findAstrologyOrderForCustomerIds: (
    customerIds: string[],
    orderId: string
  ) => Promise<IOrder | null>;
  createAstrologyOrder: (doc: IOrder) => Promise<IOrder>;
  findAstrologyProductById: (productId: string) => Promise<IProduct | null>;
  listWalletTransactionsForCustomerIds: (
    customerIds: string[],
    limit?: number
  ) => Promise<IWalletTransaction[]>;
  findWalletTransactionByIdForCustomer: (
    customerId: string,
    transactionId: string
  ) => Promise<IWalletTransaction | null>;
  findWalletTransactionByIdempotencyKey: (
    customerId: string,
    idempotencyKey: string
  ) => Promise<IWalletTransaction | null>;
  createWalletTransaction: (doc: IWalletTransaction) => Promise<IWalletTransaction>;
  finalizePendingWalletRechargeAtomic: (params: {
    customerId: string;
    transactionId: string;
    outcome: 'success' | 'failed' | 'cancelled';
    paymentReference: string;
    paymentMethod: string;
    failureReason: string | null;
    nowIso: string;
  }) => Promise<
    | { ok: true; transaction: IWalletTransaction; customer: IAstrologyCustomer }
    | { ok: false; code: 'NOT_FOUND' | 'ALREADY_FINALIZED' | 'CUSTOMER_NOT_FOUND'; existing?: IWalletTransaction }
  >;
}

export const mongoAstrologyCustomerPortalStore: AstrologyCustomerPortalStore = {
  async findCustomerById(customerId: string) {
    return AstrologyCustomerModel.findOne({ customer_id: customerId }).select('-_id').lean();
  },

  async updateCustomerFields(customerId: string, patch: Partial<IAstrologyCustomer>) {
    // Strip protected identity/auth/financial fields defensively
    const safePatch: Record<string, unknown> = { ...patch };
    delete safePatch.customer_id;
    delete safePatch.email;
    delete safePatch.mobile_number;
    delete safePatch.password_hash;
    delete safePatch.password_salt;
    delete safePatch.wallet_balance;
    delete safePatch.account_status;
    delete safePatch.email_verified;
    delete safePatch.mobile_verified;
    delete safePatch.legacy_link_status;
    delete safePatch.verified_legacy_customer_id;

    return AstrologyCustomerModel.findOneAndUpdate(
      { customer_id: customerId },
      { $set: safePatch },
      { new: true }
    )
      .select('-_id')
      .lean();
  },

  async listConsultationsForCustomerIds(customerIds: string[], options = {}) {
    const page = Math.max(1, Math.floor(Number(options.page) || 1));
    const limit = Math.max(1, Math.min(50, Math.floor(Number(options.limit) || 20)));
    const filter = { customer_id: { $in: customerIds } };
    const [items, total] = await Promise.all([
      ConsultationModel.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-_id')
        .lean(),
      ConsultationModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  },

  async findConsultationForCustomerIds(customerIds: string[], consultationId: string) {
    return ConsultationModel.findOne({
      id: consultationId,
      customer_id: { $in: customerIds },
    })
      .select('-_id')
      .lean();
  },

  async findDuplicateActiveConsultation({
    customerId,
    astrologerId,
    type,
    scheduledDate,
    scheduledTimeSlot,
  }) {
    return ConsultationModel.findOne({
      customer_id: customerId,
      astrologer_id: astrologerId,
      type,
      scheduled_date: scheduledDate,
      scheduled_time_slot: scheduledTimeSlot,
      status: { $in: ['requested', 'scheduled', 'in_progress'] },
    })
      .select('-_id')
      .lean();
  },

  async createConsultation(doc: IConsultation) {
    const created = await ConsultationModel.create(doc);
    const plain = created.toObject();
    delete (plain as unknown as Record<string, unknown>)._id;
    return plain;
  },

  async findAstrologerById(astrologerId: string) {
    return AstrologerModel.findOne({ id: astrologerId, status: 'approved', visibility: 'visible' })
      .select('-_id')
      .lean();
  },

  async listAstrologyOrdersForCustomerIds(customerIds: string[], options = {}) {
    const page = Math.max(1, Math.floor(Number(options.page) || 1));
    const limit = Math.max(1, Math.min(50, Math.floor(Number(options.limit) || 20)));
    // STRICTLY filter to store_type: 'astrology' — NEVER mix Matrimonial Gifts Store orders
    const filter = {
      customer_id: { $in: customerIds },
      store_type: 'astrology' as const,
    };
    const [items, total] = await Promise.all([
      OrderModel.find(filter)
        .sort({ created_at: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-_id')
        .lean(),
      OrderModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  },

  async findAstrologyOrderForCustomerIds(customerIds: string[], orderId: string) {
    return OrderModel.findOne({
      id: orderId,
      customer_id: { $in: customerIds },
      store_type: 'astrology',
    })
      .select('-_id')
      .lean();
  },

  async createAstrologyOrder(doc: IOrder) {
    const created = await OrderModel.create(doc);
    const plain = created.toObject();
    delete (plain as unknown as Record<string, unknown>)._id;
    return plain;
  },

  async findAstrologyProductById(productId: string) {
    return ProductModel.findOne({
      id: productId,
      store_type: 'astrology',
      is_active: true,
    })
      .select('-_id')
      .lean();
  },

  async listWalletTransactionsForCustomerIds(customerIds: string[], limit = 100) {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    return WalletTransactionModel.find({ customer_id: { $in: customerIds } })
      .sort({ created_at: -1 })
      .limit(safeLimit)
      .select('-_id')
      .lean();
  },

  async findWalletTransactionByIdForCustomer(customerId: string, transactionId: string) {
    return WalletTransactionModel.findOne({
      id: transactionId,
      customer_id: customerId,
    })
      .select('-_id')
      .lean();
  },

  async findWalletTransactionByIdempotencyKey(customerId: string, idempotencyKey: string) {
    return WalletTransactionModel.findOne({
      customer_id: customerId,
      idempotency_key: idempotencyKey,
    })
      .select('-_id')
      .lean();
  },

  async createWalletTransaction(doc: IWalletTransaction) {
    const created = await WalletTransactionModel.create(doc);
    const plain = created.toObject();
    delete (plain as unknown as Record<string, unknown>)._id;
    return plain;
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
    const nextStatus =
      outcome === 'success' ? 'completed' : outcome === 'cancelled' ? 'cancelled' : 'failed';

    // 1. Atomic compare-and-swap on PENDING credit transaction.
    //    Guarantees at most ONE concurrent request can ever transition pending -> completed.
    const claimedTx = await WalletTransactionModel.findOneAndUpdate(
      {
        id: transactionId,
        customer_id: customerId,
        status: 'pending',
        type: 'credit',
      },
      {
        $set: {
          status: nextStatus,
          reference_id: paymentReference,
          payment_method: paymentMethod,
          failure_reason: outcome === 'success' ? null : failureReason,
          completed_at: nowIso,
          updated_at: nowIso,
        },
      },
      { new: true }
    )
      .select('-_id')
      .lean();

    if (!claimedTx) {
      const existing = await WalletTransactionModel.findOne({
        id: transactionId,
        customer_id: customerId,
      })
        .select('-_id')
        .lean();
      if (!existing) return { ok: false, code: 'NOT_FOUND' };
      return { ok: false, code: 'ALREADY_FINALIZED', existing };
    }

    // 2. For FAILED or CANCELLED, NEVER credit the wallet balance.
    if (outcome !== 'success') {
      const customer = await AstrologyCustomerModel.findOne({ customer_id: customerId })
        .select('-_id')
        .lean();
      if (!customer) return { ok: false, code: 'CUSTOMER_NOT_FOUND' };
      return { ok: true, transaction: claimedTx, customer };
    }

    // 3. Credit the SERVER-STORED total_credited_amount atomically using $inc.
    const creditAmount = Math.max(
      0,
      Number(claimedTx.total_credited_amount ?? claimedTx.amount) || 0
    );

    const updatedCustomer = await AstrologyCustomerModel.findOneAndUpdate(
      { customer_id: customerId },
      {
        $inc: { wallet_balance: creditAmount },
        $set: { updated_at: nowIso },
      },
      { new: true }
    )
      .select('-_id')
      .lean();

    if (!updatedCustomer) {
      // Compensating rollback so transaction never claims completed if customer missing
      await WalletTransactionModel.updateOne(
        { id: transactionId, customer_id: customerId, status: 'completed' },
        {
          $set: {
            status: 'failed',
            failure_reason: 'Customer wallet record could not be updated.',
            updated_at: nowIso,
          },
        }
      ).catch(() => undefined);
      return { ok: false, code: 'CUSTOMER_NOT_FOUND' };
    }

    return { ok: true, transaction: claimedTx, customer: updatedCustomer };
  },
};

export {
  ALLOWED_GENDERS,
  ALLOWED_MARITAL_STATUSES,
  buildWalletSummary,
  calculateCustomerBirthChart,
  createAddressId,
  formatAddressSingleLine,
  normalizeAddressesSingleDefault,
  serializeCustomerAddress,
  serializeCustomerConsultation,
  serializeCustomerOrder,
  validateCustomerAddressInput,
  validateProfilePhotoDataUrl,
  type ICustomerAddress,
};
