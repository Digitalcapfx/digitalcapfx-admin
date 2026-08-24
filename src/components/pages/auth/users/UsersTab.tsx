'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  adminService,
  UserLimitsOverridePayload,
  AdminBalanceChangeRequest,
  AdminUpdateBankingRequest,
} from '@/services/admin.service';
import { toast } from 'sonner';

// Modular Components
import { UserFilterBar } from './components/UserFilterBar';
import { UserTable } from './components/UserTable';
import { UserDetailModal } from './components/UserDetailModal';
import { DeleteUserModal } from './components/DeleteUserModal';

export default function UsersTab() {
  const queryClient = useQueryClient();

  // Search & filter states
  const [userSearch, setUserSearch] = useState('');
  const [userKycFilter, setUserKycFilter] = useState('');
  const [userActiveFilter, setUserActiveFilter] = useState('');
  const [userPage, setUserPage] = useState(1);

  // Selected user for detail modal & user scheduled for deletion modal
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [deletingUser, setDeletingUser] = useState<{ id: string; name?: string; email?: string } | null>(null);

  // Queries
  const usersQuery = useQuery({
    queryKey: ['adminUsers', userSearch, userKycFilter, userActiveFilter, userPage],
    queryFn: () => adminService.getUsers({
      search: userSearch,
      kycStatus: userKycFilter || undefined,
      active: userActiveFilter || undefined,
      page: userPage,
      limit: 10
    }),
  });

  const userDetailQuery = useQuery({
    queryKey: ['adminUserDetail', selectedUserId],
    queryFn: () => adminService.getUserDetail(selectedUserId!),
    enabled: !!selectedUserId,
  });

  const userTxQuery = useQuery({
    queryKey: ['adminUserTransactions', selectedUserId],
    queryFn: () => adminService.getUserTransactions(selectedUserId!, 1, 10),
    enabled: !!selectedUserId,
  });

  const userLimitsQuery = useQuery({
    queryKey: ['adminUserLimits', selectedUserId],
    queryFn: () => adminService.getUserLimits(selectedUserId!),
    enabled: !!selectedUserId,
  });

  const customerAccountsQuery = useQuery({
    queryKey: ['adminCustomerAccounts', selectedUserId],
    queryFn: () => adminService.getCustomerAccounts(selectedUserId!),
    enabled: !!selectedUserId,
  });

  // Mutations
  const toggleUserMutation = useMutation({
    mutationFn: (payload: { id: string; active: boolean }) => adminService.toggleUserStatus(payload.id, payload.active),
    onSuccess: (_, variables) => {
      toast.success(`User successfully ${variables.active ? 'enabled' : 'disabled'}!`);
      queryClient.invalidateQueries({ queryKey: ['adminUserDetail'] });
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
    onError: () => toast.error('Failed to change user status.')
  });

  const changeAccountTypeMutation = useMutation({
    mutationFn: (payload: { id: string; accountType: string }) => adminService.updateUserAccountType(payload.id, payload.accountType),
    onSuccess: (_, variables) => {
      toast.success(`Account type updated to ${variables.accountType}.`);
      queryClient.invalidateQueries({ queryKey: ['adminUserDetail'] });
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
    onError: () => toast.error('Failed to change user account type.')
  });

  const resetKycMutation = useMutation({
    mutationFn: (id: string) => adminService.resetUserKYC(id),
    onSuccess: () => {
      toast.success('KYC status successfully reset to unsubmitted state!');
      queryClient.invalidateQueries({ queryKey: ['adminUserDetail'] });
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
    onError: () => toast.error('Failed to reset user KYC status.')
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteUser(id),
    onSuccess: () => {
      toast.success('User and all associated data permanently deleted!');
      setDeletingUser(null);
      setSelectedUserId(null);
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || err.response?.data?.message || 'Failed to delete user account.';
      toast.error(msg);
    }
  });

  const updateLimitsOverrideMutation = useMutation({
    mutationFn: (payload: UserLimitsOverridePayload) => adminService.setUserLimits(selectedUserId!, payload),
    onSuccess: () => {
      toast.success('User limits override applied successfully.');
      queryClient.invalidateQueries({ queryKey: ['adminUserLimits', selectedUserId] });
    },
    onError: () => toast.error('Failed to update user limits override.')
  });

  const clearLimitsOverrideMutation = useMutation({
    mutationFn: () => adminService.clearUserLimits(selectedUserId!),
    onSuccess: () => {
      toast.success('User limits overrides cleared successfully.');
      queryClient.invalidateQueries({ queryKey: ['adminUserLimits', selectedUserId] });
    },
    onError: () => toast.error('Failed to clear user limits overrides.')
  });

  const updateBalanceMutation = useMutation({
    mutationFn: (payload: { currency: string; data: AdminBalanceChangeRequest }) =>
      adminService.updateCustomerBalance(selectedUserId!, payload.currency, payload.data),
    onSuccess: () => {
      toast.success('Customer ledger balance updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['adminCustomerAccounts', selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ['adminUserDetail', selectedUserId] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to update ledger balance.';
      toast.error(msg);
    }
  });

  const updateBankingMutation = useMutation({
    mutationFn: (payload: { currency: string; data: AdminUpdateBankingRequest }) =>
      adminService.updateCustomerBanking(selectedUserId!, payload.currency, payload.data),
    onSuccess: () => {
      toast.success('Banking details updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['adminCustomerAccounts', selectedUserId] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to update banking details.';
      toast.error(msg);
    }
  });

  const toggleAccountStatusMutation = useMutation({
    mutationFn: (payload: { currency: string; enabled: boolean }) =>
      adminService.toggleCustomerAccountStatus(selectedUserId!, payload.currency, payload.enabled),
    onSuccess: (_, vars) => {
      toast.success(`Account status set to ${vars.enabled ? 'active' : 'inactive'}.`);
      queryClient.invalidateQueries({ queryKey: ['adminCustomerAccounts', selectedUserId] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to change account status.';
      toast.error(msg);
    }
  });

  const usersResponse = usersQuery.data?.data || usersQuery.data || {};
  const usersList = usersResponse.users || (Array.isArray(usersResponse) ? usersResponse : []);
  const totalUsers = usersResponse.total !== undefined ? usersResponse.total : usersList.length;

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Header Bar */}
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-satoshi font-black text-lg text-white">Consolidated Users Directory</h3>
        <p className="text-xs text-slate-400 mt-1">Search profiles, view wallets, and perform manual status overrides</p>
      </div>

      {/* 1. Filters Row */}
      <UserFilterBar
        userSearch={userSearch}
        onSearchChange={(s) => { setUserSearch(s); setUserPage(1); }}
        userKycFilter={userKycFilter}
        onKycFilterChange={(k) => { setUserKycFilter(k); setUserPage(1); }}
        userActiveFilter={userActiveFilter}
        onActiveFilterChange={(a) => { setUserActiveFilter(a); setUserPage(1); }}
      />

      {/* 2. Users Directory Table */}
      <UserTable
        usersList={usersList}
        total={totalUsers}
        page={userPage}
        isLoading={usersQuery.isLoading}
        onPageChange={(p) => setUserPage(p)}
        onSelectUser={(id) => setSelectedUserId(id)}
      />

      {/* 3. User Detail Modal */}
      <UserDetailModal
        selectedUserId={selectedUserId}
        userDetailQuery={userDetailQuery}
        userTxQuery={userTxQuery}
        userLimitsQuery={userLimitsQuery}
        customerAccountsQuery={customerAccountsQuery}
        onClose={() => setSelectedUserId(null)}
        onToggleUser={(p) => toggleUserMutation.mutate(p)}
        onChangeAccountType={(p) => changeAccountTypeMutation.mutate(p)}
        onResetKyc={(id) => resetKycMutation.mutate(id)}
        onDeleteUser={(u) => setDeletingUser(u)}
        onUpdateLimitsOverride={(p) => updateLimitsOverrideMutation.mutate(p)}
        onClearLimitsOverride={() => clearLimitsOverrideMutation.mutate()}
        onUpdateBalance={(currency, data) => updateBalanceMutation.mutate({ currency, data })}
        onUpdateBanking={(currency, data) => updateBankingMutation.mutate({ currency, data })}
        onToggleAccountStatus={(currency, enabled) => toggleAccountStatusMutation.mutate({ currency, enabled })}
        isTogglePending={toggleUserMutation.isPending}
        isAccountTypePending={changeAccountTypeMutation.isPending}
        isResetKycPending={resetKycMutation.isPending}
        isUpdateLimitsPending={updateLimitsOverrideMutation.isPending}
        isClearLimitsPending={clearLimitsOverrideMutation.isPending}
        isUpdateBalancePending={updateBalanceMutation.isPending}
        isUpdateBankingPending={updateBankingMutation.isPending}
        isToggleAccountStatusPending={toggleAccountStatusMutation.isPending}
      />

      {/* 4. Delete User Confirmation Modal */}
      <DeleteUserModal
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={() => deletingUser && deleteUserMutation.mutate(deletingUser.id)}
        user={deletingUser}
        isLoading={deleteUserMutation.isPending}
      />
    </div>
  );
}
