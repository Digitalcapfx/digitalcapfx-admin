import api from '@/lib/axios';

export interface StaffInviteRequest {
  name: string;
  email: string;
  role: string;
  departmentId?: string;
  customPermissions?: string[];
  revokedPermissions?: string[];
}

export interface LimitsPayload {
  dailyWithdrawalUsd: number;
  perTransactionUsd: number;
  maxHoldingBalanceUsd: number;
}

export interface UserLimitsOverridePayload {
  dailyTransactionCount?: number | null;
  dailyWithdrawalUsd?: number | null;
  maxHoldingBalanceUsd?: number | null;
  monthlyVolumeUsd?: number | null;
  perTransactionUsd?: number | null;
  note?: string;
}

export interface UpdateStaffRequest {
  role?: string;
  customPermissions?: string[];
  revokedPermissions?: string[];
}

export interface WithdrawalRatePayload {
  sourceCurrency: string;
  targetCurrency: string;
  rate: number;
  feePercent: number;
  flatFee: number;
}

export interface CurrencyRatePayload {
  buy_rate: number;
  sell_rate: number;
  standard_rate: number;
}

export interface CurrencyRateResponse {
  currency: string;
  buy_rate: number;
  sell_rate: number;
  standard_rate: number;
  updated_at: string;
}

export interface AdminBalanceChangeRequest {
  amount: number;
  mode: 'set' | 'adjust';
  reason: string;
}

export interface AdminUpdateBankingRequest {
  account_number?: string;
  account_number_uk?: string;
  sort_code?: string;
  iban?: string;
  bic?: string;
  nomba_bank_name?: string;
  nomba_bank_account_number?: string;
  nomba_bank_account_name?: string;
}

export interface AdminAccountStatusRequest {
  enabled: boolean;
}

/**
 * GET /admin/reconciliation/nomba, as the app receives it: the axios layer
 * camelCases the backend's nomba_wallet_balance / ledger_total_ngn.
 */
export interface NombaReconciliationResponse {
  currency?: string;
  nombaWalletBalance?: number;
  ledgerTotalNgn?: number;
  difference?: number;
}

export class AdminService {
  async getStats() {
    const res = await api.get('/admin/dashboard');
    return res.data;
  }

  async getPendingKYC() {
    const res = await api.get('/admin/kyc/pending');
    return res.data;
  }

  async getKYCDetail(id: string) {
    const res = await api.get(`/admin/kyc/${id}`);
    return res.data;
  }

  async approveKYC(id: string) {
    const res = await api.post(`/admin/kyc/${id}/approve`);
    return res.data;
  }

  async rejectKYC(id: string, reason: string) {
    const res = await api.post(`/admin/kyc/${id}/reject`, { reason });
    return res.data;
  }

  async releaseKYC(id: string) {
    const res = await api.post(`/admin/kyc/${id}/release`);
    return res.data;
  }

  async getUsers(params: { search?: string; kycStatus?: string; active?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.kycStatus) query.append('kyc_status', params.kycStatus);
    if (params.active !== undefined && params.active !== '') query.append('active', String(params.active));
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));

    const endpoint = `/admin/users${query.toString() ? '?' + query.toString() : ''}`;
    const res = await api.get(endpoint);
    return res.data;
  }

  async getUserDetail(id: string) {
    const res = await api.get(`/admin/users/${id}`);
    return res.data;
  }

  async toggleUserStatus(id: string, active: boolean) {
    const endpoint = `/admin/users/${id}/${active ? 'enable' : 'disable'}`;
    const res = await api.post(endpoint);
    return res.data;
  }

  async updateUserAccountType(id: string, accountType: string) {
    const res = await api.post(`/admin/users/${id}/account-type`, { account_type: accountType });
    return res.data;
  }

  async deleteUser(id: string) {
    const res = await api.delete(`/admin/users/${id}`);
    return res.data;
  }

  // --- CUSTOMER ACCOUNTS, BALANCE ADJUSTMENTS & BANKING (NEW) ---
  async getCustomerAccounts(id: string) {
    const res = await api.get(`/admin/customers/${id}/accounts`);
    return res.data;
  }

  async updateCustomerBalance(id: string, currency: string, payload: AdminBalanceChangeRequest) {
    const res = await api.post(`/admin/customers/${id}/accounts/${currency}/balance`, payload);
    return res.data;
  }

  async updateCustomerBanking(id: string, currency: string, payload: AdminUpdateBankingRequest) {
    const res = await api.patch(`/admin/customers/${id}/accounts/${currency}/banking`, payload);
    return res.data;
  }

  async toggleCustomerAccountStatus(id: string, currency: string, enabled: boolean) {
    const res = await api.post(`/admin/customers/${id}/accounts/${currency}/status`, { enabled });
    return res.data;
  }

  // --- NGN TREASURY RECONCILIATION (NEW) ---
  async getNombaReconciliation() {
    const res = await api.get('/admin/reconciliation/nomba');
    return res.data;
  }

  // --- USER SPECIFIC TRANSACTIONS, KYC RESET, LIMITS OVERRIDES ---
  async getUserTransactions(id: string, page = 1, limit = 10) {
    const res = await api.get(`/admin/users/${id}/transactions?page=${page}&limit=${limit}`);
    return res.data;
  }

  /** Re-runs fiat account provisioning (Nomba NGN, Nilos EUR/GBP/USD). Idempotent. */
  async reprovisionFiat(id: string) {
    const res = await api.post(`/admin/users/${id}/reprovision-fiat`, {});
    return res.data;
  }

  async resetUserKYC(id: string) {
    const res = await api.post(`/admin/users/${id}/kyc/reset`);
    return res.data;
  }

  async getUserLimits(id: string) {
    const res = await api.get(`/admin/users/${id}/limits`);
    return res.data;
  }

  async setUserLimits(id: string, payload: UserLimitsOverridePayload) {
    const res = await api.put(`/admin/users/${id}/limits`, payload);
    return res.data;
  }

  async clearUserLimits(id: string) {
    const res = await api.delete(`/admin/users/${id}/limits`);
    return res.data;
  }

  // --- TIER LIMITS ---
  async getLimits() {
    const res = await api.get('/admin/limits');
    return res.data;
  }

  async updateLimits(tier: string, payload: LimitsPayload) {
    const res = await api.patch(`/admin/limits/${tier}`, payload);
    return res.data;
  }

  // --- STAFF LIFE CYCLE & RBAC ---
  async getStaff() {
    const res = await api.get('/admin/staff');
    return res.data;
  }

  async inviteStaff(payload: StaffInviteRequest) {
    const res = await api.post('/admin/staff/invite', payload);
    return res.data;
  }

  async acceptStaffInvite(payload: { email: string; otp: string }) {
    const headers: Record<string, string> = {};
    if (payload.otp) {
      headers['Authorization'] = `Bearer ${payload.otp}`;
    }
    const res = await api.post('/admin/staff/invite/accept', payload, { headers });
    return res.data;
  }

  async getStaffDetail(id: string) {
    const res = await api.get(`/admin/staff/${id}`);
    return res.data;
  }

  async updateStaff(id: string, payload: UpdateStaffRequest) {
    const res = await api.patch(`/admin/staff/${id}`, payload);
    return res.data;
  }

  async disableStaff(id: string) {
    const res = await api.post(`/admin/staff/${id}/disable`);
    return res.data;
  }

  async enableStaff(id: string) {
    const res = await api.post(`/admin/staff/${id}/enable`);
    return res.data;
  }

  async removeStaff(id: string) {
    const res = await api.delete(`/admin/staff/${id}`);
    return res.data;
  }

  async resendStaffInvite(id: string) {
    const res = await api.post(`/admin/staff/${id}/resend-invite`);
    return res.data;
  }

  async revokeStaffInvite(id: string) {
    const res = await api.post(`/admin/staff/${id}/revoke`);
    return res.data;
  }

  async updateStaffDepartment(id: string, department: string) {
    const res = await api.put(`/admin/staff/${id}/department`, { department });
    return res.data;
  }

  async getRoles() {
    const res = await api.get('/admin/roles');
    return res.data;
  }

  async getPermissions() {
    const res = await api.get('/admin/permissions');
    return res.data;
  }

  async getRoleDetail(name: string) {
    const res = await api.get(`/admin/roles/${name}`);
    return res.data;
  }

  // --- DEPARTMENTS MODULE ---
  async getDepartments() {
    const res = await api.get('/admin/departments');
    return res.data;
  }

  async createDepartment(payload: { name: string; description?: string }) {
    const res = await api.post('/admin/departments', payload);
    return res.data;
  }

  async getDepartmentDetail(id: string) {
    const res = await api.get(`/admin/departments/${id}`);
    return res.data;
  }

  async updateDepartment(id: string, payload: { name?: string; description?: string }) {
    const res = await api.patch(`/admin/departments/${id}`, payload);
    return res.data;
  }

  async deleteDepartment(id: string) {
    const res = await api.delete(`/admin/departments/${id}`);
    return res.data;
  }

  // --- FX WITHDRAWAL RATES MODULE ---
  async getWithdrawalRates() {
    const res = await api.get('/admin/withdrawal-rates');
    return res.data;
  }

  async setWithdrawalRate(payload: WithdrawalRatePayload) {
    const res = await api.post('/admin/withdrawal-rates', payload);
    return res.data;
  }

  // --- CURRENCY RATES MODULE ---
  async getCurrencyRates() {
    const res = await api.get('/admin/currency-rates');
    return res.data;
  }

  async setCurrencyRate(currency: string, payload: CurrencyRatePayload) {
    const res = await api.put(`/admin/currency-rates/${currency}`, payload);
    return res.data;
  }

  // --- AUDIT TRAIL & COMPLIANCE ---
  /** The backend filters on staff_id (a UUID), resource and resource_id only. */
  async getAuditLogs(params: { staffId?: string; resource?: string; resourceId?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params.staffId) query.append('staff_id', params.staffId);
    if (params.resource) query.append('resource', params.resource);
    if (params.resourceId) query.append('resource_id', params.resourceId);
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));

    const endpoint = `/admin/audit-log${query.toString() ? '?' + query.toString() : ''}`;
    const res = await api.get(endpoint);
    return res.data;
  }

  /** Audit entries about one resource (e.g. resource "user" + the user's id). */
  async getResourceAuditLog(params: { resource: string; resourceId: string; page?: number; limit?: number }) {
    const query = new URLSearchParams({ resource: params.resource, resource_id: params.resourceId });
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    const res = await api.get(`/admin/audit-log?${query.toString()}`);
    return res.data;
  }

  // --- MANUAL MOBILE MONEY (MOMO) MODULE ---
  async getMomoAccounts() {
    const res = await api.get('/admin/momo/accounts');
    return res.data;
  }

  async createMomoAccount(payload: {
    provider: string;
    display_name: string;
    phone_number: string;
    account_name: string;
    currency: 'XOF' | 'XAF';
    country?: string;
    instructions?: string;
    is_active?: boolean;
    sort_order?: number;
  }) {
    const res = await api.post('/admin/momo/accounts', payload);
    return res.data;
  }

  async updateMomoAccount(id: string, payload: any) {
    const res = await api.put(`/admin/momo/accounts/${id}`, payload);
    return res.data;
  }

  async deleteMomoAccount(id: string) {
    const res = await api.delete(`/admin/momo/accounts/${id}`);
    return res.data;
  }

  async getMomoDeposits(params: { status?: string; page?: number; per_page?: number }) {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.page) query.append('page', String(params.page));
    if (params.per_page) query.append('per_page', String(params.per_page));

    const endpoint = `/admin/momo/deposits${query.toString() ? '?' + query.toString() : ''}`;
    const res = await api.get(endpoint);
    return res.data;
  }

  async confirmMomoDeposit(id: string, payload: { credited_amount: number; note?: string }) {
    const res = await api.post(`/admin/momo/deposits/${id}/confirm`, payload);
    return res.data;
  }

  async rejectMomoDeposit(id: string, payload?: { note?: string }) {
    const res = await api.post(`/admin/momo/deposits/${id}/reject`, payload || {});
    return res.data;
  }

  async getMomoWithdrawals(params: { status?: string; page?: number; per_page?: number }) {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.page) query.append('page', String(params.page));
    if (params.per_page) query.append('per_page', String(params.per_page));

    const endpoint = `/admin/momo/withdrawals${query.toString() ? '?' + query.toString() : ''}`;
    const res = await api.get(endpoint);
    return res.data;
  }

  async completeMomoWithdrawal(id: string, payload: { charge: number; note?: string }) {
    const res = await api.post(`/admin/momo/withdrawals/${id}/complete`, payload);
    return res.data;
  }

  async rejectMomoWithdrawal(id: string, payload?: { note?: string }) {
    const res = await api.post(`/admin/momo/withdrawals/${id}/reject`, payload || {});
    return res.data;
  }

  async login(payload: { phone: string; pin: string }) {
    const res = await api.post('/auth/login', payload);
    return res.data;
  }

  async completeTotpLogin(payload: { ref: string; code: string }) {
    const res = await api.post('/auth/2fa/login', payload);
    return res.data;
  }

  async setupTotp() {
    const res = await api.post('/security/2fa/setup', {});
    return res.data;
  }

  async confirmTotp(payload: { code: string }) {
    const res = await api.post('/security/2fa/confirm', payload);
    return res.data;
  }

  async logout() {
    const res = await api.post('/auth/logout');
    return res.data;
  }
}

export const adminService = new AdminService();
