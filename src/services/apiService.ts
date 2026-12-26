import { 
  MatrimonialProfile, 
  Product, 
  Order, 
  CustomerUser,
  Astrologer,
  ConsultationRecord,
  LiveStreamSession,
  HoroscopeEntryRecord,
  HoroscopePeriod,
  HoroscopeDayVariant,
  ZodiacSignSlug,
  AstrologerFullProfileResponse,
  ConsultationBillingPolicy,
  ConsultationMode,
  RechargePackagePreview,
  WalletEligibilityResult,
} from '../types';

// Admin Token Storage Helper
const ADMIN_TOKEN_KEY = 'platform_admin_session_token';
const CUSTOMER_TOKEN_KEY = 'platform_customer_session_token';

export function getStoredAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch (e) {
    console.warn('Failed to persist admin token:', e);
  }
}

// Customer session Bearer token kept strictly in JS memory (never written to localStorage/sessionStorage)
let inMemoryCustomerToken: string | null = null;

export function getStoredCustomerToken(): string | null {
  return inMemoryCustomerToken;
}

export function setStoredCustomerToken(token: string | null): void {
  inMemoryCustomerToken = token;
  try {
    // Proactively clear any legacy token entry from localStorage
    localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  } catch {
    // ignore storage access errors in restricted environments
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  authScope: 'admin' | 'customer' | 'none' = 'admin'
): Promise<T> {
  const headers = new Headers(options.headers || {});
  
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }

  if (authScope === 'admin') {
    const adminToken = getStoredAdminToken();
    if (adminToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${adminToken}`);
    }
  } else if (authScope === 'customer') {
    const customerToken = getStoredCustomerToken();
    if (customerToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${customerToken}`);
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: options.credentials ?? 'include',
  });
  
  if (!response.ok) {
    let errorMsg = `Request failed (${response.status})`;
    let errorPayload: any = null;
    try {
      errorPayload = await response.json();
      errorMsg = errorPayload.error || errorPayload.message || errorMsg;
    } catch {
      // fallback
    }
    const err = new Error(errorMsg) as Error & { status?: number; payload?: any };
    err.status = response.status;
    err.payload = errorPayload;
    throw err;
  }

  return response.json() as Promise<T>;
}

export interface SafeCustomerBirthCoordinates {
  status: 'CALCULATED' | 'PENDING';
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  timezoneOffset: number | null;
  moonSignRashi: string | null;
  moonSignSanskrit: string | null;
  moonSignEnglish: string | null;
  nakshatra: string | null;
  nakshatraPada: number | null;
  ascendantLagna: string | null;
  ayanamshaSystem: string | null;
  ayanamshaValueDeg: number | null;
  calculatedAt: string | null;
}

export interface SafeCustomerProfile {
  id: string;
  fullName: string;
  mobile: string;
  phone: string;
  email: string;
  role: 'CUSTOMER';
  accountStatus: 'ACTIVE' | 'INACTIVE';
  mobileVerified: boolean;
  emailVerified: boolean;
  profileCompleted: boolean;
  profileCompletionPercent: number;
  registrationSource: string;
  walletBalance: number;
  profilePhotoUrl?: string | null;
  gender?: 'Male' | 'Female' | 'Other' | null;
  dateOfBirth?: string | null;
  timeOfBirth?: string | null;
  placeOfBirth?: string | null;
  birthCountry?: string | null;
  birthState?: string | null;
  birthCity?: string | null;
  state?: string | null;
  city?: string | null;
  currentLocation?: string | null;
  maritalStatus?: string | null;
  occupation?: string | null;
  birthCoordinates?: SafeCustomerBirthCoordinates;
  savedAddressCount?: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface CustomerProfileCompletionInfo {
  percent: number;
  completed: boolean;
  completedFields: number;
  totalFields: number;
  missingFields: string[];
}

export interface CustomerAddressRecord {
  id: string;
  fullName: string;
  mobile: string;
  houseFlatBuilding: string;
  streetArea: string;
  landmark: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  addressType: 'Home' | 'Office' | 'Other';
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerConsultationItem {
  id: string;
  customerId: string;
  customerName: string;
  astrologerId: string;
  astrologerName: string;
  astrologerPhoto: string;
  astrologerTitle: string;
  type: 'chat' | 'audio' | 'video';
  bookingDate: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  durationMinutes: number;
  amount: number;
  bookingStatus: string;
  paymentStatus: string;
  birthDetails: Record<string, unknown> | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerOrderItemRecord {
  id: string;
  productId: string;
  name: string;
  category: string;
  price: number;
  photoUrl: string;
  quantity: number;
  selectedOption?: string;
}

export interface CustomerOrderTimelineStep {
  status: string;
  timestamp: string;
  note?: string | null;
}

export interface CustomerOrderRecord {
  id: string;
  customerId: string;
  storeType: 'gifts' | 'astrology';
  orderDate: string;
  trackingNumber: string;
  items: CustomerOrderItemRecord[];
  totalQuantity: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  deliveryStatus: string;
  shippingCarrier: string;
  estimatedDelivery: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
  deliveryAddressId: string | null;
  statusTimeline: CustomerOrderTimelineStep[];
  createdAt: string;
  updatedAt: string;
}

export interface WalletTransactionRecord {
  id: string;
  date: string;
  description: string;
  type: 'credit' | 'debit';
  amount: number;
  status: 'completed' | 'pending' | 'failed' | 'reversed';
  referenceId: string | null;
}

export interface CustomerWalletSummary {
  availableBalance: number;
  totalAmountAdded: number;
  totalAmountUsed: number;
  currency: 'INR';
  transactions: WalletTransactionRecord[];
}

export interface GeocodedCityOption {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  source?: string;
}

export interface AdminCustomerStats {
  totalCustomers: number;
  todayRegistrations: number;
  profileCompleted: number;
  profileIncomplete: number;
  mobileVerified: number;
  mobileUnverified: number;
}

class ApiService {
  private async requestAdminWithDevDemoFallback<T>(
    primaryPath: string,
    devDemoPath: string,
    options: RequestInit = {},
    authScope: 'admin' | 'none' = 'admin'
  ): Promise<T> {
    try {
      return await request<T>(primaryPath, options, authScope);
    } catch (err: any) {
      if (import.meta.env.DEV && err?.status === 503) {
        return request<T>(devDemoPath, options, authScope);
      }
      throw err;
    }
  }

  // ================= ADMIN AUTH ================= //
  async adminLogin(email: string, password: string) {
    const data = await this.requestAdminWithDevDemoFallback<{ token: string; expiresAt: string; admin: any; dataSource?: string }>(
      '/api/admin/auth/login',
      '/api/dev-demo/admin/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      'none'
    );
    setStoredAdminToken(data.token);
    return data;
  }

  async adminGetMe() {
    return this.requestAdminWithDevDemoFallback<{ admin: any; dataSource?: string }>(
      '/api/admin/auth/me',
      '/api/dev-demo/admin/auth/me'
    );
  }

  async adminLogout() {
    try {
      await this.requestAdminWithDevDemoFallback(
        '/api/admin/auth/logout',
        '/api/dev-demo/admin/auth/logout',
        { method: 'POST' }
      );
    } finally {
      setStoredAdminToken(null);
    }
  }

  async adminSetupDemo(email?: string, password?: string) {
    return this.requestAdminWithDevDemoFallback<{ success: boolean; message: string; email: string; temporaryPassword?: string }>(
      '/api/admin/auth/setup-demo',
      '/api/dev-demo/admin/auth/setup-demo',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      'none'
    );
  }

  // ================= ADMIN CUSTOMER MANAGEMENT (MILESTONE A) ================= //
  async adminGetCustomerStats() {
    return this.requestAdminWithDevDemoFallback<{
      stats: AdminCustomerStats;
      dataSource?: string;
    }>('/api/admin/customers/stats', '/api/dev-demo/admin/customers/stats');
  }

  async adminGetCustomers(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    registrationDate?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.registrationDate) query.set('registrationDate', params.registrationDate);
    if (params.dateFrom) query.set('dateFrom', params.dateFrom);
    if (params.dateTo) query.set('dateTo', params.dateTo);
    const qs = query.toString();
    const suffix = qs ? `?${qs}` : '';
    return this.requestAdminWithDevDemoFallback<{
      customers: SafeCustomerProfile[];
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
      };
      dataSource?: string;
    }>(`/api/admin/customers${suffix}`, `/api/dev-demo/admin/customers${suffix}`);
  }

  async adminGetCustomerById(id: string) {
    const encoded = encodeURIComponent(id);
    return this.requestAdminWithDevDemoFallback<{
      customer: SafeCustomerProfile;
      dataSource?: string;
    }>(`/api/admin/customers/${encoded}`, `/api/dev-demo/admin/customers/${encoded}`);
  }

  async adminUpdateCustomerAccountStatus(id: string, status: 'ACTIVE' | 'INACTIVE') {
    const encoded = encodeURIComponent(id);
    return this.requestAdminWithDevDemoFallback<{
      success: boolean;
      customer: SafeCustomerProfile;
      message: string;
      dataSource?: string;
    }>(
      `/api/admin/customers/${encoded}/status`,
      `/api/dev-demo/admin/customers/${encoded}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  }

  // ================= ADMIN DASHBOARD ================= //
  async adminGetDashboardStats() {
    return request<{
      matrimonial: any;
      astrology: any;
      astrologerPortal: any;
      giftsStore: any;
      astrologyStore: any;
      moderation: any;
    }>('/api/admin/dashboard/stats');
  }

  // ================= ADMIN USER MANAGEMENT ================= //
  async adminGetUsers(params: { search?: string; role?: string; status?: string; reported?: boolean } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.role) query.set('role', params.role);
    if (params.status) query.set('status', params.status);
    if (params.reported) query.set('reported', 'true');
    return request<{ users: any[] }>(`/api/admin/users?${query.toString()}`);
  }

  async adminUpdateUserStatus(id: string, status: 'active' | 'suspended') {
    return request<{ success: boolean; message: string }>(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  async adminModerateUserReport(id: string, isReported: boolean, reportReason?: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/users/${id}/report`, {
      method: 'PATCH',
      body: JSON.stringify({ isReported, reportReason })
    });
  }

  // ================= ADMIN MATRIMONIAL ================= //
  async adminGetMatrimonialProfiles(params: { search?: string; visibility?: string; verified?: string; reported?: string } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.visibility) query.set('visibility', params.visibility);
    if (params.verified) query.set('verified', params.verified);
    if (params.reported) query.set('reported', params.reported);
    return request<{ profiles: MatrimonialProfile[] }>(`/api/admin/matrimonial/profiles?${query.toString()}`);
  }

  async adminUpdateMatrimonialProfile(id: string, updates: Partial<{
    visibility: 'visible' | 'hidden';
    verified: boolean;
    featured: boolean;
    isReported: boolean;
    reportReason: string;
  }>) {
    return request<{ success: boolean; message: string }>(`/api/admin/matrimonial/profiles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  }

  async adminGetVerifications() {
    return request<{ verifications: any[] }>('/api/admin/matrimonial/verifications');
  }

  async adminReviewVerification(id: string, status: 'verified' | 'rejected' | 'pending_review', rejectionReason?: string, notes?: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/matrimonial/verifications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, rejectionReason, notes })
    });
  }

  async adminGetConnections() {
    return request<{ connections: any[] }>('/api/admin/matrimonial/connections');
  }

  async adminGetMatrimonialContent() {
    return request<{ content: any }>('/api/admin/matrimonial/content');
  }

  async adminUpdateMatrimonialContent(content: any) {
    return request<{ success: boolean; message: string }>('/api/admin/matrimonial/content', {
      method: 'PUT',
      body: JSON.stringify(content)
    });
  }

  async adminGetMatrimonialReportedChats() {
    return request<{ chats: any[] }>('/api/admin/matrimonial/reported-chats');
  }

  async adminModerateMatrimonialChat(id: string, status: 'resolved' | 'dismissed', adminNotes?: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/matrimonial/reported-chats/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes })
    });
  }

  // ================= ADMIN ASTROLOGY ================= //
  async adminGetAstrologers(params: { search?: string; status?: string; visibility?: string } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.status) query.set('status', params.status);
    if (params.visibility) query.set('visibility', params.visibility);
    return request<{ astrologers: Astrologer[] }>(`/api/admin/astrology/astrologers?${query.toString()}`);
  }

  async adminUpdateAstrologer(id: string, updates: any) {
    return request<{ success: boolean; message: string }>(`/api/admin/astrology/astrologers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  }

  async adminGetConsultations(params: { status?: string; astrologerId?: string } = {}) {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.astrologerId) query.set('astrologerId', params.astrologerId);
    return request<{ consultations: ConsultationRecord[] }>(`/api/admin/astrology/consultations?${query.toString()}`);
  }

  async adminUpdateConsultation(id: string, updates: { status: string; notes?: string }) {
    return request<{ success: boolean; message: string }>(`/api/admin/astrology/consultations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  }

  async adminGetLiveSessions() {
    return request<{ sessions: LiveStreamSession[] }>('/api/admin/astrology/live-sessions');
  }

  async adminUpdateLiveSession(id: string, updates: { status?: string; isFeatured?: boolean }) {
    return request<{ success: boolean; message: string }>(`/api/admin/astrology/live-sessions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  }

  async adminGetAstrologyContent() {
    return request<{ content: any }>('/api/admin/astrology/content');
  }

  async adminUpdateAstrologyContent(content: any) {
    return request<{ success: boolean; message: string }>('/api/admin/astrology/content', {
      method: 'PUT',
      body: JSON.stringify(content)
    });
  }

  async adminGetAstrologyReportedChats() {
    return request<{ chats: any[] }>('/api/admin/astrology/reported-chats');
  }

  async adminModerateAstrologyChat(id: string, status: 'resolved' | 'dismissed', adminNotes?: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/astrology/reported-chats/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes })
    });
  }

  async adminGetBillingPolicy() {
    return request<{ policy: ConsultationBillingPolicy }>('/api/admin/astrology/billing-policy');
  }

  async adminUpdateBillingPolicy(payload: {
    minimumStartingMinutes: number;
    minimumFlatFloorInr: number;
    allowFreeTrialWithoutWallet: boolean;
    rechargePackages: RechargePackagePreview[];
  }) {
    return request<{ success: boolean; policy: ConsultationBillingPolicy }>('/api/admin/astrology/billing-policy', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  // ================= ADMIN GIFTS STORE ================= //
  async adminGetGiftsStats() {
    return request<any>('/api/admin/gifts-store/stats');
  }

  async adminGetGiftsOrders(params: { status?: string; search?: string } = {}) {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    return request<{ orders: Order[] }>(`/api/admin/gifts-store/orders?${query.toString()}`);
  }

  async adminUpdateGiftsOrderStatus(id: string, status?: string, paymentStatus?: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, paymentStatus })
    });
  }

  async adminGetGiftsCategories() {
    return request<{ categories: any[] }>('/api/admin/gifts-store/categories');
  }

  async adminCreateGiftsCategory(data: { name: string; slug?: string; description?: string; sortOrder?: number; isActive?: boolean }) {
    return request<{ success: boolean; message: string; id: string }>('/api/admin/gifts-store/categories', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async adminUpdateGiftsCategory(id: string, data: any) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async adminDeleteGiftsCategory(id: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/categories/${id}`, {
      method: 'DELETE'
    });
  }

  async adminGetGiftsProducts(params: { search?: string; category?: string; inStock?: string; lowStock?: string } = {}) {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.inStock) query.set('inStock', params.inStock);
    if (params.lowStock) query.set('lowStock', params.lowStock);
    return request<{ products: Product[] }>(`/api/admin/gifts-store/products?${query.toString()}`);
  }

  async adminCreateGiftsProduct(product: Partial<Product> & { stockQuantity?: number }) {
    return request<{ success: boolean; message: string; id: string }>('/api/admin/gifts-store/products', {
      method: 'POST',
      body: JSON.stringify(product)
    });
  }

  async adminUpdateGiftsProduct(id: string, updates: any) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  async adminDeleteGiftsProduct(id: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/products/${id}`, {
      method: 'DELETE'
    });
  }

  async adminGetCoupons() {
    return request<{ coupons: any[] }>('/api/admin/gifts-store/coupons');
  }

  async adminCreateCoupon(coupon: any) {
    return request<{ success: boolean; message: string; id: string }>('/api/admin/gifts-store/coupons', {
      method: 'POST',
      body: JSON.stringify(coupon)
    });
  }

  async adminUpdateCoupon(id: string, updates: any) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/coupons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  async adminDeleteCoupon(id: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/coupons/${id}`, {
      method: 'DELETE'
    });
  }

  async adminGetShippingRules() {
    return request<{ rules: any[] }>('/api/admin/gifts-store/shipping');
  }

  async adminCreateShippingRule(rule: any) {
    return request<{ success: boolean; message: string; id: string }>('/api/admin/gifts-store/shipping', {
      method: 'POST',
      body: JSON.stringify(rule)
    });
  }

  async adminUpdateShippingRule(id: string, updates: any) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/shipping/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  async adminDeleteShippingRule(id: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/gifts-store/shipping/${id}`, {
      method: 'DELETE'
    });
  }

  // ================= ADMIN ASTROLOGY STORE ================= //
  async adminGetAstrologyProducts() {
    return request<{ products: Product[] }>('/api/admin/astrology-store/products');
  }

  async adminCreateAstrologyProduct(product: any) {
    return request<{ success: boolean; message: string; id: string }>('/api/admin/astrology-store/products', {
      method: 'POST',
      body: JSON.stringify(product)
    });
  }

  async adminUpdateAstrologyProduct(id: string, updates: any) {
    return request<{ success: boolean; message: string }>(`/api/admin/astrology-store/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  async adminDeleteAstrologyProduct(id: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/astrology-store/products/${id}`, {
      method: 'DELETE'
    });
  }

  async adminGetAstrologyOrders() {
    return request<{ orders: Order[] }>('/api/admin/astrology-store/orders');
  }

  async adminUpdateAstrologyOrderStatus(id: string, status?: string, paymentStatus?: string) {
    return request<{ success: boolean; message: string }>(`/api/admin/astrology-store/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, paymentStatus })
    });
  }

  // ================= ADMIN AUDIT LOGS ================= //
  async adminGetAuditLogs(params: { action?: string; targetType?: string; limit?: number } = {}) {
    const query = new URLSearchParams();
    if (params.action) query.set('action', params.action);
    if (params.targetType) query.set('targetType', params.targetType);
    if (params.limit) query.set('limit', String(params.limit));
    return request<{ logs: any[] }>(`/api/admin/audit-logs?${query.toString()}`);
  }

  // ================= CUSTOMER API METHODS ================= //
  async getProfiles(): Promise<MatrimonialProfile[]> {
    const data = await request<{ profiles: MatrimonialProfile[] }>('/api/matrimonial/profiles');
    return data.profiles;
  }

  async toggleShortlist(id: string): Promise<boolean> {
    const data = await request<{ success: boolean; isShortlisted: boolean }>(`/api/matrimonial/profiles/${id}/shortlist`, {
      method: 'POST'
    });
    return data.isShortlisted;
  }

  async updateConnectionStatus(id: string, status: MatrimonialProfile['connectionStatus'], note?: string): Promise<MatrimonialProfile['connectionStatus']> {
    const data = await request<{ success: boolean; connectionStatus: MatrimonialProfile['connectionStatus'] }>(`/api/matrimonial/profiles/${id}/connection`, {
      method: 'POST',
      body: JSON.stringify({ status, note })
    });
    return data.connectionStatus;
  }

  async submitIdentityVerification(country: string, docType: string): Promise<CustomerUser['identityVerification']> {
    const data = await request<{ success: boolean; verification: any }>('/api/matrimonial/verification/submit', {
      method: 'POST',
      body: JSON.stringify({ country, documentType: docType })
    });
    return data.verification;
  }

  async getAstrologers(): Promise<Astrologer[]> {
    const data = await request<{ astrologers: Astrologer[] }>('/api/astrology/astrologers');
    return data.astrologers;
  }

  async getConsultations(astrologerId?: string, customerId?: string): Promise<ConsultationRecord[]> {
    const query = new URLSearchParams();
    if (astrologerId) query.set('astrologerId', astrologerId);
    if (customerId) query.set('customerId', customerId);
    const data = await request<{ consultations: ConsultationRecord[] }>(`/api/astrology/consultations?${query.toString()}`);
    return data.consultations;
  }

  async bookConsultation(booking: {
    astrologerId: string;
    type: 'chat' | 'video';
    scheduledDate: string;
    scheduledTimeSlot: string;
    durationMinutes: number;
    fee: number;
    birthDetails: any;
    customerId?: string;
    customerName?: string;
  }): Promise<ConsultationRecord> {
    const data = await request<{ success: boolean; consultation: ConsultationRecord }>('/api/astrology/consultations', {
      method: 'POST',
      body: JSON.stringify(booking)
    });
    return data.consultation;
  }

  async updateConsultationStatus(id: string, status: string, declinedReason?: string): Promise<void> {
    await request(`/api/astrology/consultations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, declinedReason })
    });
  }

  async getLiveSessions(): Promise<LiveStreamSession[]> {
    const data = await request<{ sessions: LiveStreamSession[] }>('/api/astrology/live-sessions');
    return data.sessions;
  }

  async getProducts(storeType: 'gifts' | 'astrology' = 'gifts'): Promise<Product[]> {
    const data = await request<{ products: Product[] }>(`/api/store/products?storeType=${storeType}`);
    return data.products;
  }

  async validateCoupon(code: string, storeType: 'gifts' | 'astrology' = 'gifts', subtotal: number = 0) {
    return request<{
      valid: boolean;
      code: string;
      discountType: string;
      discountValue: number;
      discountAmount: number;
      description?: string;
    }>('/api/store/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, storeType, subtotal })
    });
  }

  async getShippingRules(storeType: 'gifts' | 'astrology' = 'gifts') {
    return request<{ rules: any[] }>(`/api/store/shipping/rules?storeType=${storeType}`);
  }

  async createOrder(orderData: {
    storeType: 'gifts' | 'astrology';
    items: any[];
    deliveryAddress: string;
    customerPhone: string;
    customerName?: string;
    customerEmail?: string;
    couponCode?: string;
  }): Promise<Order> {
    const data = await request<{ success: boolean; order: Order }>('/api/store/orders', {
      method: 'POST',
      body: JSON.stringify(orderData)
    });
    return data.order;
  }

  async getOrders(storeType: 'gifts' | 'astrology' = 'gifts'): Promise<Order[]> {
    const data = await request<{ orders: Order[] }>(`/api/store/orders?storeType=${storeType}`);
    return data.orders;
  }

  async getHomepageContent(section: 'matrimonial' | 'astrology') {
    return request<{ content: any }>(`/api/content/${section}`);
  }

  async getHoroscope(params: {
    sign: ZodiacSignSlug;
    period?: HoroscopePeriod;
    dayVariant?: HoroscopeDayVariant;
    offset?: number;
    date?: string;
  }): Promise<{ horoscope: HoroscopeEntryRecord }> {
    const query = new URLSearchParams();
    query.set('sign', params.sign);
    if (params.period) query.set('period', params.period);
    if (params.dayVariant) query.set('dayVariant', params.dayVariant);
    if (params.offset !== undefined) query.set('offset', String(params.offset));
    if (params.date) query.set('date', params.date);
    return request<{ horoscope: HoroscopeEntryRecord }>(`/api/astrology/horoscope?${query.toString()}`);
  }

  async getHoroscopeStatus(): Promise<{
    timezone: string;
    publishTimeIst: string;
    effectiveTodayIst: string;
  }> {
    return request('/api/astrology/horoscope/status');
  }

  // ================= CUSTOMER AUTH, FULL PROFILE & WALLET ELIGIBILITY ================= //
  private async requestCustomerWithDevDemoFallback<T>(
    primaryPath: string,
    devDemoPath: string,
    options: RequestInit = {},
    authScope: 'customer' | 'none' = 'customer'
  ): Promise<T> {
    try {
      return await request<T>(primaryPath, options, authScope);
    } catch (err: any) {
      // ONLY in local Vite dev mode, when MongoDB Atlas is unavailable (HTTP 503),
      // route to the isolated development-only demo sandbox (/api/dev-demo/*).
      // Server-side auth, wallet eligibility, and atomic lock checks still run authoritatively.
      if (import.meta.env.DEV && err?.status === 503) {
        return request<T>(devDemoPath, options, authScope);
      }
      throw err;
    }
  }

  async customerLogin(email: string, password: string) {
    const data = await this.requestCustomerWithDevDemoFallback<{
      token: string;
      expiresAt: string;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
      customer: { id: string; fullName: string; email: string; phone: string; role: string; walletBalance: number };
    }>(
      '/api/auth/customer/login',
      '/api/dev-demo/auth/customer/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      'none'
    );
    setStoredCustomerToken(data.token);
    return data;
  }

  async customerRegister(payload: {
    fullName: string;
    email: string;
    phone: string;
    city?: string;
    password: string;
  }) {
    const data = await request<{
      token: string;
      expiresAt: string;
      customer: { id: string; fullName: string; email: string; phone: string; role: string; walletBalance: number };
    }>(
      '/api/auth/customer/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'none'
    );
    setStoredCustomerToken(data.token);
    return data;
  }

  async customerLogout() {
    try {
      await this.requestCustomerWithDevDemoFallback(
        '/api/auth/customer/logout',
        '/api/dev-demo/auth/customer/logout',
        { method: 'POST' },
        'customer'
      );
    } finally {
      setStoredCustomerToken(null);
    }
  }

  async getAstrologerFullProfile(
    astrologerId: string,
    params: { sort?: 'helpful' | 'latest' | 'highest'; page?: number; limit?: number } = {}
  ): Promise<AstrologerFullProfileResponse> {
    const query = new URLSearchParams();
    if (params.sort) query.set('sort', params.sort);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    const encodedId = encodeURIComponent(astrologerId);
    const suffix = `/astrology/astrologers/${encodedId}/profile${qs ? `?${qs}` : ''}`;
    return this.requestCustomerWithDevDemoFallback<AstrologerFullProfileResponse>(
      `/api${suffix}`,
      `/api/dev-demo${suffix}`,
      {},
      'none'
    );
  }

  async getCustomerWalletMe() {
    return this.requestCustomerWithDevDemoFallback<{
      walletBalance: number;
      currency: string;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
      billingPolicy: {
        minimumStartingMinutes: number;
        minimumFlatFloorInr: number;
        allowFreeTrialWithoutWallet: boolean;
      };
      rechargePackages: RechargePackagePreview[];
    }>('/api/wallet/me', '/api/dev-demo/wallet/me', {}, 'customer');
  }

  async getRechargePackages() {
    return this.requestCustomerWithDevDemoFallback<{
      packages: RechargePackagePreview[];
      paymentGatewayEnabled: boolean;
      phaseNotice: string;
    }>('/api/wallet/recharge-packages', '/api/dev-demo/wallet/recharge-packages', {}, 'none');
  }

  async checkConsultationWalletEligibility(payload: {
    astrologerId: string;
    mode: ConsultationMode;
  }): Promise<WalletEligibilityResult> {
    return this.requestCustomerWithDevDemoFallback<WalletEligibilityResult>(
      '/api/astrology/consultations/check-eligibility',
      '/api/dev-demo/astrology/consultations/check-eligibility',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'customer'
    );
  }

  // ================= MILESTONE A: CUSTOMER ACCOUNT & DEV OTP ================= //
  async sendCustomerDevOtp(mobile: string) {
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      mobile: string;
      expiresInSeconds: number;
      expiresAt: string;
      isDevelopmentOtp: boolean;
      devOtp?: string;
      message: string;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/otp/send',
      '/api/dev-demo/customers/otp/send',
      {
        method: 'POST',
        body: JSON.stringify({ mobile }),
      },
      'none'
    );
  }

  async verifyCustomerOtp(mobile: string, otp: string) {
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      verified: boolean;
      mobile: string;
      message: string;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/otp/verify',
      '/api/dev-demo/customers/otp/verify',
      {
        method: 'POST',
        body: JSON.stringify({ mobile, otp }),
      },
      'none'
    );
  }

  async registerCustomerAccount(payload: {
    fullName: string;
    mobile: string;
    email: string;
    password: string;
    confirmPassword: string;
    otp: string;
  }) {
    setStoredCustomerToken(null);
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      expiresAt: string;
      customer: SafeCustomerProfile;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/register',
      '/api/dev-demo/customers/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'none'
    );
  }

  async loginCustomerAccount(identifier: string, password: string) {
    setStoredCustomerToken(null);
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      expiresAt: string;
      customer: SafeCustomerProfile;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/login',
      '/api/dev-demo/customers/login',
      {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      },
      'none'
    );
  }

  async getCustomerAccountMe() {
    return this.requestCustomerWithDevDemoFallback<{
      customer: SafeCustomerProfile;
      profileCompletion?: CustomerProfileCompletionInfo;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>('/api/customers/me', '/api/dev-demo/customers/me', {}, 'customer');
  }

  async logoutCustomerAccount() {
    try {
      await this.requestCustomerWithDevDemoFallback<{
        success: boolean;
        message: string;
        dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
      }>(
        '/api/customers/logout',
        '/api/dev-demo/customers/logout',
        { method: 'POST' },
        'customer'
      );
    } finally {
      setStoredCustomerToken(null);
    }
  }

  // ================= MILESTONE B: CUSTOMER ACCOUNT PORTAL ================= //
  async updateCustomerProfile(payload: {
    fullName?: string;
    gender?: 'Male' | 'Female' | 'Other' | '';
    dateOfBirth?: string;
    timeOfBirth?: string;
    placeOfBirth?: string;
    birthCountry?: string;
    birthState?: string;
    birthCity?: string;
    currentLocation?: string;
    maritalStatus?: string;
    occupation?: string;
  }) {
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      customer: SafeCustomerProfile;
      profileCompletion: CustomerProfileCompletionInfo;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/me/profile',
      '/api/dev-demo/customers/me/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      'customer'
    );
  }

  async uploadCustomerPhoto(photoDataUrl: string) {
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      customer: SafeCustomerProfile;
      profileCompletion: CustomerProfileCompletionInfo;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/me/photo',
      '/api/dev-demo/customers/me/photo',
      {
        method: 'POST',
        body: JSON.stringify({ photoDataUrl }),
      },
      'customer'
    );
  }

  async saveCustomerBirthDetails(payload: {
    dateOfBirth: string;
    timeOfBirth: string;
    placeOfBirth: string;
    country: string;
    state: string;
    city: string;
    latitude?: number | null;
    longitude?: number | null;
    timezone?: string | null;
  }) {
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      customer: SafeCustomerProfile;
      birthChart: SafeCustomerBirthCoordinates & { reason?: string };
      profileCompletion: CustomerProfileCompletionInfo;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/me/birth-details',
      '/api/dev-demo/customers/me/birth-details',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      'customer'
    );
  }

  async searchKundliCities(query: string): Promise<GeocodedCityOption[]> {
    const data = await request<{ cities: GeocodedCityOption[] }>(
      `/api/kundli/cities?q=${encodeURIComponent(query)}`,
      {},
      'none'
    );
    return data.cities || [];
  }

  async getCustomerConsultations() {
    return this.requestCustomerWithDevDemoFallback<{
      consultations: CustomerConsultationItem[];
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>('/api/customers/me/consultations', '/api/dev-demo/customers/me/consultations', {}, 'customer');
  }

  async getCustomerConsultationById(consultationId: string) {
    const encoded = encodeURIComponent(consultationId);
    return this.requestCustomerWithDevDemoFallback<{
      consultation: CustomerConsultationItem;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      `/api/customers/me/consultations/${encoded}`,
      `/api/dev-demo/customers/me/consultations/${encoded}`,
      {},
      'customer'
    );
  }

  async createCustomerConsultation(payload: {
    astrologerId: string;
    astrologerName?: string;
    astrologerPhoto?: string;
    astrologerTitle?: string;
    type: 'chat' | 'audio' | 'video';
    scheduledDate: string;
    scheduledTimeSlot: string;
    durationMinutes: number;
    fee: number;
    birthDetails?: Record<string, unknown>;
    notes?: string;
  }) {
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      consultation: CustomerConsultationItem;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/me/consultations',
      '/api/dev-demo/customers/me/consultations',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'customer'
    );
  }

  async getCustomerOrders() {
    return this.requestCustomerWithDevDemoFallback<{
      orders: CustomerOrderRecord[];
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>('/api/customers/me/orders', '/api/dev-demo/customers/me/orders', {}, 'customer');
  }

  async getCustomerOrderById(orderId: string) {
    const encoded = encodeURIComponent(orderId);
    return this.requestCustomerWithDevDemoFallback<{
      order: CustomerOrderRecord;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      `/api/customers/me/orders/${encoded}`,
      `/api/dev-demo/customers/me/orders/${encoded}`,
      {},
      'customer'
    );
  }

  async createCustomerOrder(payload: {
    storeType?: 'gifts' | 'astrology';
    deliveryAddressId?: string;
    recipientName?: string;
    recipientPhone?: string;
    deliveryAddress?: string;
    items: Array<{
      id?: string;
      productId: string;
      quantity: number;
      selectedOption?: string;
      product?: {
        id: string;
        name: string;
        category: string;
        price: number;
        photoUrl: string;
      };
    }>;
  }) {
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      order: CustomerOrderRecord;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/me/orders',
      '/api/dev-demo/customers/me/orders',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'customer'
    );
  }

  async getCustomerWalletSummary() {
    return this.requestCustomerWithDevDemoFallback<{
      wallet: CustomerWalletSummary;
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>('/api/customers/me/wallet', '/api/dev-demo/customers/me/wallet', {}, 'customer');
  }

  async getCustomerAddresses() {
    return this.requestCustomerWithDevDemoFallback<{
      addresses: CustomerAddressRecord[];
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>('/api/customers/me/addresses', '/api/dev-demo/customers/me/addresses', {}, 'customer');
  }

  async addCustomerAddress(payload: {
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
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      address: CustomerAddressRecord;
      addresses: CustomerAddressRecord[];
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      '/api/customers/me/addresses',
      '/api/dev-demo/customers/me/addresses',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      'customer'
    );
  }

  async updateCustomerAddress(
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
    const encoded = encodeURIComponent(addressId);
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      address: CustomerAddressRecord;
      addresses: CustomerAddressRecord[];
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      `/api/customers/me/addresses/${encoded}`,
      `/api/dev-demo/customers/me/addresses/${encoded}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      'customer'
    );
  }

  async deleteCustomerAddress(addressId: string) {
    const encoded = encodeURIComponent(addressId);
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      addresses: CustomerAddressRecord[];
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      `/api/customers/me/addresses/${encoded}`,
      `/api/dev-demo/customers/me/addresses/${encoded}`,
      { method: 'DELETE' },
      'customer'
    );
  }

  async setDefaultCustomerAddress(addressId: string) {
    const encoded = encodeURIComponent(addressId);
    return this.requestCustomerWithDevDemoFallback<{
      success: boolean;
      message: string;
      addresses: CustomerAddressRecord[];
      dataSource?: 'mongodb-atlas' | 'dev-demo-sandbox';
    }>(
      `/api/customers/me/addresses/${encoded}/default`,
      `/api/dev-demo/customers/me/addresses/${encoded}/default`,
      { method: 'PATCH' },
      'customer'
    );
  }
}

export const apiService = new ApiService();
