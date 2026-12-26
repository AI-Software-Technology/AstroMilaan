/**
 * ASTRO MILAAN — Dedicated Astrology Customer & Admin Astrology Customer API Client
 *
 * Strictly uses HttpOnly cookies (`credentials: 'include'`) and CSRF header (`X-Requested-With`).
 * NEVER stores authentication tokens in localStorage or sessionStorage.
 */

import { getStoredAdminToken } from './apiService';

export interface AstrologyCustomerProfile {
  customer_id: string;
  full_name: string;
  email: string;
  mobile_number: string;
  country: string;
  state: string;
  city: string;
  complete_address: string | null;
  postal_code: string | null;
  profile_photo_url: string | null;
  gender: 'Male' | 'Female' | 'Other' | null;
  date_of_birth: string | null;
  marital_status: string | null;
  occupation: string | null;
  birth_date: string | null;
  birth_time: string | null;
  birth_country: string | null;
  birth_state: string | null;
  birth_city: string | null;
  birth_place: string | null;
  birth_latitude: number | null;
  birth_longitude: number | null;
  birth_timezone: string | null;
  moon_sign_rashi: string | null;
  nakshatra: string | null;
  ascendant_lagna: string | null;
  kundli_status: 'CALCULATED' | 'PENDING';
  wallet_balance: number;
  saved_address_count: number;
  account_status: 'pending_verification' | 'active' | 'suspended' | 'deactivated';
  email_verified: boolean;
  mobile_verified: boolean;
  profile_completion_status: 'incomplete' | 'partial' | 'complete';
  profile_completion_percent: number;
  legacy_link_status: 'none' | 'pending_verification' | 'verified';
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface AstrologyProfileCompletion {
  percent: number;
  status: 'incomplete' | 'partial' | 'complete';
  completedFields: number;
  totalFields: number;
  missingFields: string[];
}

export interface AstrologySavedAddress {
  id: string;
  fullName: string;
  mobile: string;
  houseFlatBuilding: string;
  streetArea: string;
  landmark: string | null;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  addressType: 'Home' | 'Office' | 'Other';
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AstrologyConsultationItem {
  id: string;
  customerId: string;
  customerName: string;
  astrologerId: string;
  astrologerName: string;
  astrologerPhoto: string;
  astrologerTitle: string;
  type: 'chat' | 'audio' | 'video';
  bookingDate?: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  durationMinutes: number;
  bookingStatus: 'requested' | 'scheduled' | 'in_progress' | 'completed' | 'declined' | 'cancelled';
  status?: 'requested' | 'scheduled' | 'in_progress' | 'completed' | 'declined' | 'cancelled';
  paymentStatus: string;
  amount: number;
  fee?: number;
  birthDetails: Record<string, unknown> | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WalletRechargePreset {
  id: string;
  amount: number;
  bonusPercent: number;
  bonusAmount: number;
  totalCredit: number;
  label: string;
  isPopular?: boolean;
}

export interface WalletRechargeOrder {
  orderId: string;
  transactionId: string;
  rechargeAmount: number;
  bonusPercent: number;
  bonusAmount: number;
  totalCredit: number;
  status: 'completed' | 'pending' | 'failed' | 'cancelled' | 'reversed';
  gateway: string;
  paymentMethod: string;
  isTestMode: boolean;
}

export interface AstrologyWalletTransaction {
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
}

export interface AstrologyWalletSummary {
  availableBalance: number;
  totalAdded: number;
  totalBonusEarned: number;
  totalUsed: number;
  currency: 'INR';
  paymentGatewayEnabled: boolean;
  testMode: boolean;
  minRechargeAmount: number;
  maxRechargeAmount: number;
  rechargeNotice: string;
  presets: WalletRechargePreset[];
  transactions: AstrologyWalletTransaction[];
}

export interface AstrologyOrderTimelineStep {
  status: string;
  timestamp: string;
  note?: string | null;
}

export interface AstrologyStoreOrderItem {
  id: string;
  storeType: 'astrology' | 'gifts';
  trackingNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  deliveryAddress: string;
  deliveryAddressId: string | null;
  items: Array<{
    id?: string;
    productId?: string;
    quantity?: number;
    selectedOption?: string;
    product?: {
      id?: string;
      name?: string;
      category?: string;
      price?: number;
      photoUrl?: string;
    };
  }>;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingFee: number;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned';
  deliveryStatus: string;
  shippingCarrier: string;
  estimatedDelivery: string;
  statusTimeline: AstrologyOrderTimelineStep[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminAstrologyCustomerStatsResponse {
  totalCustomers: number;
  activeCustomers: number;
  suspendedCustomers: number;
  pendingVerificationCustomers: number;
  newRegistrations7d: number;
  todayRegistrations: number;
  verifiedCustomers: number;
  incompleteProfiles: number;
}

export class AstrologyApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;
  verificationRequired?: boolean;
  canResumeVerification?: boolean;

  constructor(
    message: string,
    status: number,
    meta?: {
      code?: string;
      retryAfterSeconds?: number;
      verificationRequired?: boolean;
      canResumeVerification?: boolean;
    }
  ) {
    super(message);
    this.name = 'AstrologyApiError';
    this.status = status;
    this.code = meta?.code;
    this.retryAfterSeconds = meta?.retryAfterSeconds;
    this.verificationRequired = meta?.verificationRequired;
    this.canResumeVerification = meta?.canResumeVerification;
  }
}

async function astroRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (method !== 'GET' && method !== 'HEAD') {
    headers['X-Requested-With'] = 'XMLHttpRequest';
    if (options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
  }

  // Only Admin API routes use the existing Admin Console token fallback alongside admin_session cookie.
  // Astrology Customer routes strictly rely on HttpOnly `astro_customer_session` cookies.
  if (url.startsWith('/api/admin/')) {
    const adminToken = getStoredAdminToken();
    if (adminToken && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${adminToken}`;
    }
  }

  const res = await fetch(url, {
    ...options,
    method,
    credentials: 'include',
    headers,
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (!res.ok) {
    const message =
      (typeof data.error === 'string' && data.error) ||
      (typeof data.message === 'string' && data.message) ||
      `Request failed (${res.status})`;
    throw new AstrologyApiError(message, res.status, {
      code: typeof data.code === 'string' ? data.code : undefined,
      retryAfterSeconds: typeof data.retryAfterSeconds === 'number' ? data.retryAfterSeconds : undefined,
      verificationRequired: Boolean(data.verificationRequired),
      canResumeVerification: Boolean(data.canResumeVerification),
    });
  }

  return data as T;
}

export interface AstrologyDevOtpNotice {
  mode: 'local_development';
  channel: 'mobile' | 'email';
  channelLabel: string;
  code: string;
  expiresInSeconds: number;
  warning: string;
}

// ============================================================================
// 1. Dedicated Astrology Customer Auth Endpoints (`/api/astrology/auth/*`)
// ============================================================================
export const astrologyCustomerApi = {
  async register(payload: {
    full_name: string;
    mobile_number: string;
    email: string;
    country: string;
    state: string;
    city: string;
    password: string;
    confirm_password: string;
    verification_channel?: 'mobile' | 'email';
  }) {
    return astroRequest<{
      success: boolean;
      verificationRequired: boolean;
      channel: 'mobile' | 'email';
      maskedDestination: string;
      expiresInSeconds: number;
      message: string;
      customer: AstrologyCustomerProfile;
      devOtp?: AstrologyDevOtpNotice;
    }>('/api/astrology/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyOtp(payload: {
    identifier: string;
    otp: string;
    purpose?: 'registration' | 'email_verification' | 'mobile_verification';
  }) {
    return astroRequest<{
      success: boolean;
      verified: boolean;
      channel: 'mobile' | 'email';
      account_status: string;
      mobile_verified: boolean;
      email_verified: boolean;
      message: string;
    }>('/api/astrology/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async resendOtp(payload: {
    identifier: string;
    purpose?: 'registration' | 'email_verification' | 'mobile_verification' | 'password_reset';
    channel?: 'mobile' | 'email';
  }) {
    return astroRequest<{
      success: boolean;
      expiresInSeconds: number;
      cooldownSeconds: number;
      message: string;
      devOtp?: AstrologyDevOtpNotice;
    }>('/api/astrology/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async login(payload: { identifier: string; password: string }) {
    return astroRequest<{
      success: boolean;
      authenticated: boolean;
      expiresAt: string;
      customer: AstrologyCustomerProfile;
    }>('/api/astrology/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMe() {
    return astroRequest<{
      authenticated: boolean;
      customer: AstrologyCustomerProfile;
    }>('/api/astrology/auth/me');
  },

  async logout() {
    return astroRequest<{
      success: boolean;
      authenticated: boolean;
      message: string;
    }>('/api/astrology/auth/logout', {
      method: 'POST',
    });
  },

  async forgotPassword(payload: { identifier: string; channel?: 'mobile' | 'email' }) {
    return astroRequest<{
      success: boolean;
      expiresInSeconds: number;
      cooldownSeconds: number;
      message: string;
      devOtp?: AstrologyDevOtpNotice;
    }>('/api/astrology/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async resetPassword(payload: {
    identifier: string;
    otp: string;
    new_password: string;
    confirm_password: string;
  }) {
    return astroRequest<{
      success: boolean;
      message: string;
    }>('/api/astrology/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ==========================================================================
  // 2. Protected Astrology Customer Portal (`/api/astrology/customer/*`)
  // ==========================================================================
  async getProfile() {
    return astroRequest<{
      customer: AstrologyCustomerProfile;
      profileCompletion: AstrologyProfileCompletion;
      savedAddresses: AstrologySavedAddress[];
    }>('/api/astrology/customer/profile');
  },

  async updateProfile(payload: {
    full_name?: string;
    gender?: 'Male' | 'Female' | 'Other' | null;
    date_of_birth?: string | null;
    marital_status?: string | null;
    occupation?: string | null;
    birth_date?: string | null;
    birth_time?: string | null;
    birth_country?: string | null;
    birth_state?: string | null;
    birth_city?: string | null;
    birth_place?: string | null;
    country?: string;
    state?: string;
    city?: string;
    complete_address?: string | null;
    postal_code?: string | null;
  }) {
    return astroRequest<{
      success: boolean;
      message: string;
      customer: AstrologyCustomerProfile;
      profileCompletion: AstrologyProfileCompletion;
    }>('/api/astrology/customer/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async uploadProfilePhoto(photoDataUrl: string) {
    return astroRequest<{
      success: boolean;
      message: string;
      customer: AstrologyCustomerProfile;
      profileCompletion: AstrologyProfileCompletion;
    }>('/api/astrology/customer/profile/photo', {
      method: 'POST',
      body: JSON.stringify({ photoDataUrl }),
    });
  },

  async getAddresses() {
    return astroRequest<{ addresses: AstrologySavedAddress[] }>('/api/astrology/customer/addresses');
  },

  async addAddress(payload: {
    fullName: string;
    mobile: string;
    houseFlatBuilding: string;
    streetArea: string;
    landmark?: string;
    country: string;
    state: string;
    city: string;
    pinCode: string;
    addressType: 'Home' | 'Office' | 'Other';
    isDefault?: boolean;
  }) {
    return astroRequest<{
      success: boolean;
      message: string;
      address: AstrologySavedAddress;
      addresses: AstrologySavedAddress[];
    }>('/api/astrology/customer/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateAddress(
    addressId: string,
    payload: {
      fullName: string;
      mobile: string;
      houseFlatBuilding: string;
      streetArea: string;
      landmark?: string;
      country: string;
      state: string;
      city: string;
      pinCode: string;
      addressType: 'Home' | 'Office' | 'Other';
      isDefault?: boolean;
    }
  ) {
    return astroRequest<{
      success: boolean;
      message: string;
      address: AstrologySavedAddress;
      addresses: AstrologySavedAddress[];
    }>(`/api/astrology/customer/addresses/${encodeURIComponent(addressId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async setDefaultAddress(addressId: string) {
    return astroRequest<{
      success: boolean;
      message: string;
      addresses: AstrologySavedAddress[];
    }>(`/api/astrology/customer/addresses/${encodeURIComponent(addressId)}/default`, {
      method: 'PATCH',
    });
  },

  async deleteAddress(addressId: string) {
    return astroRequest<{
      success: boolean;
      message: string;
      addresses: AstrologySavedAddress[];
    }>(`/api/astrology/customer/addresses/${encodeURIComponent(addressId)}`, {
      method: 'DELETE',
    });
  },

  async getConsultations(page = 1, limit = 20) {
    return astroRequest<{
      consultations: AstrologyConsultationItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
      legacyLinkStatus: string;
    }>(`/api/astrology/customer/consultations?page=${page}&limit=${limit}`);
  },

  async getConsultationDetail(id: string) {
    return astroRequest<{ consultation: AstrologyConsultationItem }>(
      `/api/astrology/customer/consultations/${encodeURIComponent(id)}`
    );
  },

  async createConsultation(payload: {
    astrologerId: string;
    type: 'chat' | 'audio' | 'video';
    scheduledDate: string;
    scheduledTimeSlot: string;
    durationMinutes: number;
    birthDetails?: Record<string, unknown> | null;
    notes?: string | null;
  }) {
    return astroRequest<{
      success: boolean;
      consultation: AstrologyConsultationItem;
    }>('/api/astrology/customer/consultations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getWallet() {
    return astroRequest<{
      wallet: AstrologyWalletSummary;
      legacyLinkStatus: string;
    }>('/api/astrology/customer/wallet');
  },

  async getWalletRechargeConfig() {
    return astroRequest<{
      enabled: boolean;
      testMode: boolean;
      gateway: string;
      minAmount: number;
      maxAmount: number;
      presets: WalletRechargePreset[];
    }>('/api/astrology/customer/wallet/recharge/config');
  },

  async initiateWalletRecharge(payload: { amount: number; idempotencyKey?: string }) {
    return astroRequest<{
      success: boolean;
      reused?: boolean;
      testMode: boolean;
      order: WalletRechargeOrder;
      transaction: AstrologyWalletTransaction;
    }>('/api/astrology/customer/wallet/recharge/initiate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async completeWalletRecharge(
    txId: string,
    payload: { outcome: 'success' | 'failed' | 'cancelled'; failureReason?: string }
  ) {
    return astroRequest<{
      success: boolean;
      outcome: 'success' | 'failed' | 'cancelled';
      credited: boolean;
      creditedAmount: number;
      message: string;
      transaction: AstrologyWalletTransaction;
      customer: AstrologyCustomerProfile;
      wallet: AstrologyWalletSummary;
    }>(`/api/astrology/customer/wallet/recharge/${encodeURIComponent(txId)}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getOrders(page = 1, limit = 20) {
    return astroRequest<{
      orders: AstrologyStoreOrderItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
      legacyLinkStatus: string;
    }>(`/api/astrology/customer/orders?page=${page}&limit=${limit}`);
  },

  async getOrderDetail(id: string) {
    return astroRequest<{ order: AstrologyStoreOrderItem }>(
      `/api/astrology/customer/orders/${encodeURIComponent(id)}`
    );
  },

  async createAstrologyOrder(payload: {
    items: Array<{ productId: string; quantity: number; selectedOption?: string }>;
    deliveryAddressId?: string;
    recipientName?: string;
    recipientPhone?: string;
    deliveryAddress?: string;
  }) {
    return astroRequest<{
      success: boolean;
      order: AstrologyStoreOrderItem;
    }>('/api/astrology/customer/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // ==========================================================================
  // 3. Admin Astrology Management (`/api/admin/astrology-customers/*`)
  // ==========================================================================
  async adminGetOverview(params: {
    range?: 'all' | 'today' | '7d' | '30d' | 'custom';
    dateFrom?: string;
    dateTo?: string;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.range) qs.set('range', params.range);
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);
    return astroRequest<{ overview: AdminAstrologyOverviewResponse }>(
      `/api/admin/astrology-customers/overview${qs.toString() ? `?${qs.toString()}` : ''}`
    );
  },

  async adminGetStats() {
    return astroRequest<{ stats: AdminAstrologyCustomerStatsResponse }>(
      '/api/admin/astrology-customers/stats'
    );
  },

  async adminListCustomers(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    verification?: string;
    completion?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.search?.trim()) qs.set('search', params.search.trim());
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.verification && params.verification !== 'all') qs.set('verification', params.verification);
    if (params.completion && params.completion !== 'all') qs.set('completion', params.completion);
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);
    return astroRequest<{
      customers: AdminAstrologyCustomerRow[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/api/admin/astrology-customers?${qs.toString()}`);
  },

  async adminGetCustomerDetail(customerId: string) {
    return astroRequest<{
      customer: AstrologyCustomerProfile;
      savedAddresses: AstrologySavedAddress[];
      consultations: AstrologyConsultationItem[];
      orders: AstrologyStoreOrderItem[];
      wallet: AstrologyWalletSummary;
      activities: AdminAstrologyActivityItem[];
    }>(`/api/admin/astrology-customers/${encodeURIComponent(customerId)}`);
  },

  async adminUpdateCustomerStatus(customerId: string, status: 'active' | 'suspended', reason?: string) {
    return astroRequest<{
      success: boolean;
      message: string;
      customer: AstrologyCustomerProfile;
    }>(`/api/admin/astrology-customers/${encodeURIComponent(customerId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    });
  },

  async adminListWalletTransactions(params: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.search?.trim()) qs.set('search', params.search.trim());
    if (params.type && params.type !== 'all') qs.set('type', params.type);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);
    return astroRequest<{
      transactions: AdminAstrologyWalletLedgerRow[];
      totals: AdminAstrologyWalletTotals;
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/api/admin/astrology-customers/wallet-transactions?${qs.toString()}`);
  },

  async adminListOrders(params: {
    page?: number;
    limit?: number;
    search?: string;
    orderStatus?: string;
    paymentStatus?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.search?.trim()) qs.set('search', params.search.trim());
    if (params.orderStatus && params.orderStatus !== 'all') qs.set('orderStatus', params.orderStatus);
    if (params.paymentStatus && params.paymentStatus !== 'all') qs.set('paymentStatus', params.paymentStatus);
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);
    return astroRequest<{
      orders: AdminAstrologyOrderRow[];
      unlinkedOrderCount: number;
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/api/admin/astrology-customers/orders?${qs.toString()}`);
  },

  async adminUpdateOrderStatus(
    orderId: string,
    payload: {
      status?: string;
      paymentStatus?: string;
      trackingNumber?: string;
      shippingCarrier?: string;
      estimatedDelivery?: string;
      deliveryStatus?: string;
      note?: string;
    }
  ) {
    return astroRequest<{
      success: boolean;
      message: string;
      order?: AdminAstrologyOrderRow;
    }>(`/api/admin/astrology-store/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async adminListConsultations(params: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}) {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.search?.trim()) qs.set('search', params.search.trim());
    if (params.type && params.type !== 'all') qs.set('type', params.type);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);
    return astroRequest<{
      consultations: AdminAstrologyConsultationRow[];
      unlinkedConsultationCount: number;
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/api/admin/astrology-customers/consultations?${qs.toString()}`);
  },
};

export interface AdminAstrologyOverviewResponse {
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

export interface AdminAstrologyCustomerRow extends AstrologyCustomerProfile {
  aggregates: AdminAstrologyCustomerAggregates;
}

export interface AdminAstrologyActivityItem {
  id: string;
  eventType: string;
  title: string;
  description: string | null;
  referenceType: string | null;
  referenceId: string | null;
  actorRole: 'customer' | 'admin' | 'system';
  metadata: Record<string, unknown> | null;
  timestamp: string;
  source: 'activity_log' | 'database_record';
}

export interface AdminAstrologyWalletLedgerRow {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  currentWalletBalance: number;
  type: 'credit' | 'debit';
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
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

export interface AdminAstrologyWalletTotals {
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
  items: Array<{
    id?: string;
    productId?: string;
    quantity?: number;
    selectedOption?: string;
    product?: {
      id?: string;
      name?: string;
      category?: string;
      price?: number;
      photoUrl?: string;
    };
  }>;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  deliveryStatus: string;
  statusTimeline: Array<{ status: string; timestamp: string; note?: string }>;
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
