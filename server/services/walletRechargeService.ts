/**
 * ASTRO MILAAN — Authoritative Wallet Recharge Configuration & Modular Payment Gateway
 *
 * Strictly computes recharge bonus & total wallet credits on the server.
 * Implements a clean `PaymentGatewayProvider` abstraction so a live gateway
 * (e.g., Razorpay / Stripe / Cashfree) can replace `testPaymentGateway` later
 * without changing route handlers, wallet ledger accounting, or UI flow.
 */
import crypto from 'node:crypto';

export const WALLET_RECHARGE_MIN_INR = 50;
export const WALLET_RECHARGE_MAX_INR = 100000;

export interface WalletRechargePreset {
  id: string;
  amount: number;
  bonusPercent: number;
  bonusAmount: number;
  totalCredit: number;
  label: string;
  isPopular?: boolean;
}

const RAW_PRESETS: Array<{ amount: number; bonusPercent: number; label: string; isPopular?: boolean }> = [
  { amount: 50, bonusPercent: 100, label: '100% Extra' },
  { amount: 100, bonusPercent: 100, label: '100% Extra' },
  { amount: 200, bonusPercent: 100, label: '100% Extra' },
  { amount: 500, bonusPercent: 100, label: '100% Extra', isPopular: true },
  { amount: 1000, bonusPercent: 10, label: '10% Extra' },
  { amount: 2000, bonusPercent: 10, label: '10% Extra' },
  { amount: 3000, bonusPercent: 10, label: '10% Extra' },
  { amount: 4000, bonusPercent: 12, label: '12% Extra', isPopular: true },
  { amount: 8000, bonusPercent: 12, label: '12% Extra' },
  { amount: 15000, bonusPercent: 15, label: '15% Extra' },
  { amount: 20000, bonusPercent: 15, label: '15% Extra' },
  { amount: 50000, bonusPercent: 20, label: '20% Extra' },
  { amount: 100000, bonusPercent: 20, label: '20% Extra' },
];

export const ASTROLOGY_WALLET_RECHARGE_PRESETS: readonly WalletRechargePreset[] = RAW_PRESETS.map(
  (item) => {
    const bonusAmount = Math.round((item.amount * item.bonusPercent) / 100);
    return {
      id: `pack_${item.amount}`,
      amount: item.amount,
      bonusPercent: item.bonusPercent,
      bonusAmount,
      totalCredit: item.amount + bonusAmount,
      label: item.label,
      isPopular: Boolean(item.isPopular),
    };
  }
);

const PRESET_BY_AMOUNT = new Map<number, WalletRechargePreset>(
  ASTROLOGY_WALLET_RECHARGE_PRESETS.map((p) => [p.amount, p])
);

export interface ComputedRechargeBreakdown {
  amount: number;
  bonusPercent: number;
  bonusAmount: number;
  totalCredit: number;
  presetId: string | null;
  isPreset: boolean;
}

/**
 * Validates and computes the authoritative server-side recharge breakdown.
 * - Rejects non-finite, negative, zero, decimal, or out-of-range amounts.
 * - Exact preset amounts receive their configured bonus percentage.
 * - Custom non-preset amounts are accepted (₹50–₹1,00,000) with 0% bonus to avoid cliff-gaming.
 */
export function validateAndComputeWalletRecharge(
  rawAmount: unknown
):
  | { valid: true; breakdown: ComputedRechargeBreakdown }
  | { valid: false; error: string; code: string } {
  if (rawAmount === undefined || rawAmount === null || rawAmount === '') {
    return {
      valid: false,
      error: 'Please enter or select a recharge amount.',
      code: 'AMOUNT_REQUIRED',
    };
  }

  const num = typeof rawAmount === 'number' ? rawAmount : Number(String(rawAmount).trim());
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return {
      valid: false,
      error: 'Recharge amount must be a valid number.',
      code: 'INVALID_AMOUNT',
    };
  }

  if (!Number.isInteger(num)) {
    return {
      valid: false,
      error: 'Recharge amount must be a whole rupee value.',
      code: 'DECIMAL_AMOUNT_NOT_ALLOWED',
    };
  }

  if (num < WALLET_RECHARGE_MIN_INR) {
    return {
      valid: false,
      error: `Minimum wallet recharge amount is ₹${WALLET_RECHARGE_MIN_INR.toLocaleString('en-IN')}.`,
      code: 'AMOUNT_BELOW_MINIMUM',
    };
  }

  if (num > WALLET_RECHARGE_MAX_INR) {
    return {
      valid: false,
      error: `Maximum single wallet recharge amount is ₹${WALLET_RECHARGE_MAX_INR.toLocaleString('en-IN')}.`,
      code: 'AMOUNT_ABOVE_MAXIMUM',
    };
  }

  const preset = PRESET_BY_AMOUNT.get(num);
  if (preset) {
    return {
      valid: true,
      breakdown: {
        amount: preset.amount,
        bonusPercent: preset.bonusPercent,
        bonusAmount: preset.bonusAmount,
        totalCredit: preset.totalCredit,
        presetId: preset.id,
        isPreset: true,
      },
    };
  }

  return {
    valid: true,
    breakdown: {
      amount: num,
      bonusPercent: 0,
      bonusAmount: 0,
      totalCredit: num,
      presetId: null,
      isPreset: false,
    },
  };
}

// ============================================================================
// Modular Payment Gateway Abstraction (TEST MODE implementation for Preview)
// ============================================================================
export type GatewayOutcome = 'success' | 'failed' | 'cancelled';

export interface GatewayOrderResult {
  orderId: string;
  gateway: string;
  isTestMode: boolean;
  paymentMethod: string;
  status: 'created';
  createdAt: string;
}

export interface GatewayVerifyResult {
  verified: boolean;
  status: GatewayOutcome;
  paymentReference: string;
  paymentMethod: string;
  failureReason: string | null;
}

export interface WalletPaymentGateway {
  readonly id: string;
  readonly isTestMode: boolean;
  isEnabled(): boolean;
  createOrder(input: {
    transactionId: string;
    customerId: string;
    amountInr: number;
    currency: 'INR';
    now: Date;
  }): Promise<GatewayOrderResult>;
  verifyPaymentOutcome(input: {
    transactionId: string;
    orderId: string;
    requestedOutcome: GatewayOutcome;
    failureReason?: string | null;
  }): Promise<GatewayVerifyResult>;
}

export function isTestPaymentGatewayAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV === 'production') {
    return env.WALLET_TEST_GATEWAY_ENABLED === 'true';
  }
  return env.WALLET_TEST_GATEWAY_ENABLED !== 'false';
}

export function createTestPaymentGateway(
  env: NodeJS.ProcessEnv = process.env
): WalletPaymentGateway {
  return {
    id: 'test_gateway',
    isTestMode: true,
    isEnabled() {
      return isTestPaymentGatewayAllowed(env);
    },
    async createOrder({ now }) {
      const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
      return {
        orderId: `ORD-TEST-${rand}`,
        gateway: 'test_gateway',
        isTestMode: true,
        paymentMethod: 'Test Payment Gateway (TEST MODE)',
        status: 'created',
        createdAt: now.toISOString(),
      };
    },
    async verifyPaymentOutcome({ orderId, requestedOutcome, failureReason }) {
      if (!isTestPaymentGatewayAllowed(env)) {
        return {
          verified: false,
          status: 'failed',
          paymentReference: orderId,
          paymentMethod: 'Test Payment Gateway (TEST MODE)',
          failureReason: 'Test payment gateway is disabled in this environment.',
        };
      }
      if (requestedOutcome === 'success') {
        return {
          verified: true,
          status: 'success',
          paymentReference: `PAY-TEST-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          paymentMethod: 'Simulated Payment (TEST MODE)',
          failureReason: null,
        };
      }
      if (requestedOutcome === 'cancelled') {
        return {
          verified: true,
          status: 'cancelled',
          paymentReference: orderId,
          paymentMethod: 'Simulated Payment (TEST MODE)',
          failureReason: 'Payment cancelled by customer during TEST MODE checkout.',
        };
      }
      return {
        verified: true,
        status: 'failed',
        paymentReference: orderId,
        paymentMethod: 'Simulated Payment (TEST MODE)',
        failureReason:
          (typeof failureReason === 'string' && failureReason.trim().slice(0, 200)) ||
          'Payment failed in TEST MODE simulation.',
      };
    },
  };
}

export const defaultWalletPaymentGateway: WalletPaymentGateway = createTestPaymentGateway();
