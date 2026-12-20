'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  adminService,
  type AdminBalanceChangeRequest,
  type AdminUpdateBankingRequest,
  type UserLimitsOverridePayload,
} from '@/services/admin.service';
import { useT } from '@/i18n/I18nProvider';

type ApiError = { response?: { data?: { message?: string; error?: { message?: string } } } };
const apiMessage = (err: unknown, fallback: string) => {
  const data = (err as ApiError | null)?.response?.data;
  return data?.error?.message || data?.message || fallback;
};

/**
 * Queries and staff actions for one customer, shared by the customer profile
 * page and the management modal it opens.
 */
export function useUserAdmin(userId: string | null, opts: { txPage?: number; txLimit?: number; onDeleted?: () => void } = {}) {
  const queryClient = useQueryClient();
  const tt = useT().users.toast;
  const enabled = Boolean(userId);
  const txPage = opts.txPage ?? 1;
  const txLimit = opts.txLimit ?? 10;

  const userDetailQuery = useQuery({
    queryKey: ['adminUserDetail', userId],
    queryFn: () => adminService.getUserDetail(userId!),
    enabled,
  });
  const userTxQuery = useQuery({
    queryKey: ['adminUserTransactions', userId, txPage, txLimit],
    queryFn: () => adminService.getUserTransactions(userId!, txPage, txLimit),
    enabled,
  });
  const userLimitsQuery = useQuery({
    queryKey: ['adminUserLimits', userId],
    queryFn: () => adminService.getUserLimits(userId!),
    enabled,
  });
  const customerAccountsQuery = useQuery({
    queryKey: ['adminCustomerAccounts', userId],
    queryFn: () => adminService.getCustomerAccounts(userId!),
    enabled,
  });

  const refreshUser = () => {
    queryClient.invalidateQueries({ queryKey: ['adminUserDetail'] });
    queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    queryClient.invalidateQueries({ queryKey: ['adminUserAudit', userId] });
  };

  const toggleUser = useMutation({
    mutationFn: (p: { id: string; active: boolean }) => adminService.toggleUserStatus(p.id, p.active),
    onSuccess: (_, v) => {
      toast.success(tt.toggled(v.active));
      refreshUser();
    },
    onError: () => toast.error(tt.toggleFailed),
  });
  const changeAccountType = useMutation({
    mutationFn: (p: { id: string; accountType: string }) => adminService.updateUserAccountType(p.id, p.accountType),
    onSuccess: (_, v) => {
      toast.success(tt.accountType(v.accountType));
      refreshUser();
      queryClient.invalidateQueries({ queryKey: ['adminUserLimits', userId] });
    },
    onError: () => toast.error(tt.accountTypeFailed),
  });
  const resetKyc = useMutation({
    mutationFn: (id: string) => adminService.resetUserKYC(id),
    onSuccess: () => {
      toast.success(tt.kycReset);
      refreshUser();
    },
    onError: () => toast.error(tt.kycResetFailed),
  });
  const deleteUser = useMutation({
    mutationFn: (id: string) => adminService.deleteUser(id),
    onSuccess: () => {
      toast.success(tt.deleted);
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      opts.onDeleted?.();
    },
    onError: (err: unknown) => toast.error(apiMessage(err, tt.deleteFailed)),
  });
  const setLimits = useMutation({
    mutationFn: (p: UserLimitsOverridePayload) => adminService.setUserLimits(userId!, p),
    onSuccess: () => {
      toast.success(tt.limitsApplied);
      queryClient.invalidateQueries({ queryKey: ['adminUserLimits', userId] });
    },
    onError: () => toast.error(tt.limitsFailed),
  });
  const clearLimits = useMutation({
    mutationFn: () => adminService.clearUserLimits(userId!),
    onSuccess: () => {
      toast.success(tt.limitsCleared);
      queryClient.invalidateQueries({ queryKey: ['adminUserLimits', userId] });
    },
    onError: () => toast.error(tt.limitsClearFailed),
  });
  const updateBalance = useMutation({
    mutationFn: (p: { currency: string; data: AdminBalanceChangeRequest }) =>
      adminService.updateCustomerBalance(userId!, p.currency, p.data),
    onSuccess: () => {
      toast.success(tt.balanceUpdated);
      queryClient.invalidateQueries({ queryKey: ['adminCustomerAccounts', userId] });
      queryClient.invalidateQueries({ queryKey: ['adminUserDetail', userId] });
    },
    onError: (err: unknown) => toast.error(apiMessage(err, tt.balanceFailed)),
  });
  const updateBanking = useMutation({
    mutationFn: (p: { currency: string; data: AdminUpdateBankingRequest }) =>
      adminService.updateCustomerBanking(userId!, p.currency, p.data),
    onSuccess: () => {
      toast.success(tt.bankingUpdated);
      queryClient.invalidateQueries({ queryKey: ['adminCustomerAccounts', userId] });
    },
    onError: (err: unknown) => toast.error(apiMessage(err, tt.bankingFailed)),
  });
  const toggleAccountStatus = useMutation({
    mutationFn: (p: { currency: string; enabled: boolean }) =>
      adminService.toggleCustomerAccountStatus(userId!, p.currency, p.enabled),
    onSuccess: (_, v) => {
      toast.success(tt.accountStatus(v.enabled));
      queryClient.invalidateQueries({ queryKey: ['adminCustomerAccounts', userId] });
    },
    onError: (err: unknown) => toast.error(apiMessage(err, tt.accountStatusFailed)),
  });

  return {
    userDetailQuery,
    userTxQuery,
    userLimitsQuery,
    customerAccountsQuery,
    toggleUser,
    changeAccountType,
    resetKyc,
    deleteUser,
    setLimits,
    clearLimits,
    updateBalance,
    updateBanking,
    toggleAccountStatus,
  };
}
