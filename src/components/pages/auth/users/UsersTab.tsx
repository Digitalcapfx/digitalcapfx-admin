'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, UserLimitsOverridePayload } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Switch } from '@/components/ui/Switch';
import { Search, Loader2, Users, AlertCircle, CheckCircle, ExternalLink, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

export default function UsersTab() {
  const queryClient = useQueryClient();

  // Search & filter states
  const [userSearch, setUserSearch] = useState('');
  const [userKycFilter, setUserKycFilter] = useState('');
  const [userActiveFilter, setUserActiveFilter] = useState('');
  const [userPage, setUserPage] = useState(1);

  // Selected user for detail modal
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  
  // Modal sub-tab state: 'profile' | 'wallets' | 'transactions' | 'limits'
  const [modalTab, setModalTab] = useState<'profile' | 'wallets' | 'transactions' | 'limits'>('profile');

  // User transaction list page
  const [txPage, setTxPage] = useState(1);

  // User limits overrides form states
  const [limitDailyTxCount, setLimitDailyTxCount] = useState('');
  const [limitDailyWithdrawalUsd, setLimitDailyWithdrawalUsd] = useState('');
  const [limitMaxHoldingUsd, setLimitMaxHoldingUsd] = useState('');
  const [limitMonthlyVolumeUsd, setLimitMonthlyVolumeUsd] = useState('');
  const [limitPerTxUsd, setLimitPerTxUsd] = useState('');
  const [limitNote, setLimitNote] = useState('');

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
    queryKey: ['adminUserTransactions', selectedUserId, txPage],
    queryFn: () => adminService.getUserTransactions(selectedUserId!, txPage, 5),
    enabled: !!selectedUserId && modalTab === 'transactions',
  });

  const userLimitsQuery = useQuery({
    queryKey: ['adminUserLimits', selectedUserId],
    queryFn: async () => {
      const res = await adminService.getUserLimits(selectedUserId!);
      if (res?.success && res?.data) {
        const limits = res.data.override || {};
        setLimitDailyTxCount(limits.dailyTransactionCount !== undefined && limits.dailyTransactionCount !== null ? String(limits.dailyTransactionCount) : '');
        setLimitDailyWithdrawalUsd(limits.dailyWithdrawalUsd !== undefined && limits.dailyWithdrawalUsd !== null ? String(limits.dailyWithdrawalUsd) : '');
        setLimitMaxHoldingUsd(limits.maxHoldingBalanceUsd !== undefined && limits.maxHoldingBalanceUsd !== null ? String(limits.maxHoldingBalanceUsd) : '');
        setLimitMonthlyVolumeUsd(limits.monthlyVolumeUsd !== undefined && limits.monthlyVolumeUsd !== null ? String(limits.monthlyVolumeUsd) : '');
        setLimitPerTxUsd(limits.perTransactionUsd !== undefined && limits.perTransactionUsd !== null ? String(limits.perTransactionUsd) : '');
        setLimitNote(limits.note || '');
      }
      return res;
    },
    enabled: !!selectedUserId && modalTab === 'limits',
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

  const handleApplyOverridesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateLimitsOverrideMutation.mutate({
      dailyTransactionCount: limitDailyTxCount ? Number(limitDailyTxCount) : null,
      dailyWithdrawalUsd: limitDailyWithdrawalUsd ? Number(limitDailyWithdrawalUsd) : null,
      maxHoldingBalanceUsd: limitMaxHoldingUsd ? Number(limitMaxHoldingUsd) : null,
      monthlyVolumeUsd: limitMonthlyVolumeUsd ? Number(limitMonthlyVolumeUsd) : null,
      perTransactionUsd: limitPerTxUsd ? Number(limitPerTxUsd) : null,
      note: limitNote || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-bold text-base text-white">Consolidated Users Directory</h3>
        <p className="text-xs text-slate-400">Search profiles, view wallets, and perform manual status overrides</p>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div className="md:col-span-2">
          <Input 
            label="Search user directory" 
            placeholder="Enter name, email, or phone..." 
            value={userSearch}
            onChange={(e) => { setUserSearch(e.target.value); setUserPage(1); }}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="space-y-1.5 text-left">
          <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">KYC Status</label>
          <select
            value={userKycFilter}
            onChange={(e) => { setUserKycFilter(e.target.value); setUserPage(1); }}
            className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer"
          >
            <option value="">All Verification States</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="space-y-1.5 text-left">
          <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Account Status</label>
          <select
            value={userActiveFilter}
            onChange={(e) => { setUserActiveFilter(e.target.value); setUserPage(1); }}
            className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer"
          >
            <option value="">All Toggles</option>
            <option value="true">Active Only</option>
            <option value="false">Disabled Only</option>
          </select>
        </div>
      </div>

      {/* Users list table */}
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
        {usersQuery.isLoading ? (
          <div className="py-24 text-center text-xs text-slate-500 animate-pulse">Loading directory entries...</div>
        ) : !usersQuery.data?.success || !Array.isArray(usersQuery.data.data) || usersQuery.data.data.length === 0 ? (
          <div className="py-24 text-center text-xs text-slate-500">No users match query specifications.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01] text-slate-450 uppercase font-bold text-[9px] tracking-wider select-none">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email / Phone</th>
                  <th className="px-6 py-4">Country</th>
                  <th className="px-6 py-4">Account Type</th>
                  <th className="px-6 py-4">KYC State</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {usersQuery.data.data.map((user: any) => (
                  <tr key={user.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="px-6 py-4 font-bold text-white">{user.firstName} {user.lastName}</td>
                    <td className="px-6 py-4 font-mono text-slate-400">
                      <div>{user.email}</div>
                      <div className="text-[10px] text-slate-550">{user.phone}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{user.country || 'N/A'}</td>
                    <td className="px-6 py-4 font-semibold text-slate-400 capitalize">{user.accountType}</td>
                    <td className="px-6 py-4">
                      <Badge variant={user.kycStatus === 'approved' ? 'verified' : user.kycStatus === 'rejected' ? 'rejected' : 'processing'}>
                        {user.kycStatus}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={user.status === 'active' ? 'active' : 'inactive'}>
                        {user.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => { setSelectedUserId(user.id); setModalTab('profile'); setTxPage(1); }}
                        className="text-[10px] font-bold text-primary-400 hover:text-primary-350 hover:underline cursor-pointer"
                      >
                        Inspect Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs px-2 select-none">
        <span className="text-slate-500 font-mono">Page {userPage}</span>
        <div className="flex space-x-2">
          <Button 
            size="small" 
            variant="ghost" 
            disabled={userPage <= 1}
            onClick={() => setUserPage(userPage - 1)}
          >
            Previous
          </Button>
          <Button 
            size="small" 
            variant="ghost"
            disabled={!usersQuery.data?.data || usersQuery.data.data.length < 10}
            onClick={() => setUserPage(userPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {/* USER PROFILE DETAILS INSPECTOR MODAL */}
      {selectedUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-[#0C1224] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-5 text-left max-h-[85vh] overflow-y-auto scrollbar-thin select-none flex flex-col">
            
            {userDetailQuery.isLoading ? (
              <div className="py-24 text-center text-xs text-slate-500 animate-pulse space-y-2">
                <Loader2 className="h-8 w-8 text-primary-500 animate-spin mx-auto" />
                <span>Fetching user credentials profiles...</span>
              </div>
            ) : !userDetailQuery.data?.success || !userDetailQuery.data.data ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                <p>Failed to retrieve detailed user profile record.</p>
                <Button 
                  size="small" 
                  variant="ghost" 
                  className="mt-3" 
                  onClick={() => setSelectedUserId(null)}
                >
                  Close Window
                </Button>
              </div>
            ) : (() => {
              const u = userDetailQuery.data.data;
              return (
                <>
                  <div className="flex items-start justify-between border-b border-white/5 pb-3">
                    <div>
                      <h4 className="font-bold text-base text-white">{u.firstName} {u.lastName}</h4>
                      <span className="text-[10px] text-slate-550 font-mono">{u.email} • {u.phone}</span>
                    </div>
                    <button 
                      onClick={() => setSelectedUserId(null)}
                      className="text-xs text-slate-500 hover:text-white"
                    >
                      Close
                    </button>
                  </div>

                  {/* Sub-tabs menu inside inspector */}
                  <div className="flex space-x-4 border-b border-white/5 pb-2">
                    {([
                      { id: 'profile', label: 'Profile' },
                      { id: 'wallets', label: 'Wallets' },
                      { id: 'transactions', label: 'Transactions' },
                      { id: 'limits', label: 'Limits Override' }
                    ] as const).map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setModalTab(tab.id)}
                        className={`text-xs font-semibold pb-2 border-b-2 transition ${
                          modalTab === tab.id 
                            ? 'border-primary-500 text-white' 
                            : 'border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Sub-tab Content Area */}
                  <div className="flex-1 space-y-5 pt-3">
                    {/* SUB-TAB 1: PROFILE INFO & OVERRIDES */}
                    {modalTab === 'profile' && (
                      <div className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-1">
                            <span className="text-[9px] text-slate-550 font-bold uppercase block">Nationality</span>
                            <span className="font-semibold text-slate-200">{u.nationality || 'N/A'}</span>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[9px] text-slate-550 font-bold uppercase block">Date of Birth</span>
                            <span className="font-semibold text-slate-200">{u.dob ? new Date(u.dob).toLocaleDateString() : 'N/A'}</span>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[9px] text-slate-550 font-bold uppercase block">KYC Status Check</span>
                            <Badge variant={u.kycStatus === 'approved' ? 'verified' : u.kycStatus === 'rejected' ? 'rejected' : 'processing'}>
                              {u.kycStatus || 'pending'}
                            </Badge>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[9px] text-slate-550 font-bold uppercase block">Current Tier</span>
                            <span className="font-semibold text-primary-400 capitalize">{u.tier || 'Tier 1'}</span>
                          </div>
                        </div>

                        {/* Operational Override Toggles */}
                        <div className="space-y-3.5 border-t border-white/5 pt-4">
                          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Administrative Overrides</span>
                          
                          <div className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-2xl text-xs">
                            <div>
                              <span className="font-bold text-white block">Status Access Toggle</span>
                              <span className="text-[10px] text-slate-450 block">Enables or blocks user's entry session to the platform</span>
                            </div>
                            <Switch 
                              checked={u.status === 'active'}
                              onChange={(chk) => toggleUserMutation.mutate({ id: u.id, active: chk })}
                            />
                          </div>

                          <div className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-2xl text-xs">
                            <div>
                              <span className="font-bold text-white block">Business Profile Toggle</span>
                              <span className="text-[10px] text-slate-450 block">Upgrades user account level limits to Business tier</span>
                            </div>
                            <Switch 
                              checked={u.accountType === 'business'}
                              onChange={(chk) => changeAccountTypeMutation.mutate({ id: u.id, accountType: chk ? 'business' : 'individual' })}
                            />
                          </div>
                        </div>

                        {/* Reset KYC Button */}
                        <div className="border-t border-white/5 pt-4 flex justify-between items-center bg-red-500/5 p-4 rounded-2xl border border-red-500/10">
                          <div>
                            <span className="font-bold text-red-400 text-xs block">Danger Zone: Reset KYC</span>
                            <span className="text-[10px] text-slate-400 block">Deletes current documents so the user can re-upload them.</span>
                          </div>
                          <Button 
                            variant="destructive" 
                            size="small" 
                            isLoading={resetKycMutation.isPending}
                            onClick={() => {
                              if (confirm('Are you sure you want to completely reset this user\'s KYC files? This action is irreversible.')) {
                                resetKycMutation.mutate(u.id);
                              }
                            }}
                          >
                            Reset KYC
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* SUB-TAB 2: WALLETS */}
                    {modalTab === 'wallets' && (
                      <div className="space-y-4">
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Wallet Balance Ledger</span>
                        {u.accounts && u.accounts.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {u.accounts.map((acc: any) => (
                              <div key={acc.id} className="p-3 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between text-xs">
                                <div>
                                  <span className="font-bold text-white block uppercase">{acc.currency} Wallet</span>
                                  <span className="text-[9px] text-slate-550 block font-mono font-bold">{acc.accountNumber}</span>
                                </div>
                                <span className="font-mono font-bold text-white">
                                  {Number(acc.balance).toLocaleString()} {acc.currency}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[10px] text-slate-500 italic">No wallets initialized for this account.</p>
                        )}
                      </div>
                    )}

                    {/* SUB-TAB 3: TRANSACTIONS HISTORY */}
                    {modalTab === 'transactions' && (
                      <div className="space-y-4">
                        {userTxQuery.isLoading ? (
                          <div className="py-12 text-center text-xs text-slate-500 animate-pulse">Loading transaction records...</div>
                        ) : !userTxQuery.data?.success || !Array.isArray(userTxQuery.data.data) || userTxQuery.data.data.length === 0 ? (
                          <p className="text-[10px] text-slate-500 italic text-center py-6">No transaction history recorded for this user.</p>
                        ) : (
                          <div className="space-y-4">
                            <div className="bg-black/30 border border-white/5 rounded-2xl overflow-hidden">
                              <table className="w-full text-left text-[11px]">
                                <thead>
                                  <tr className="border-b border-white/5 bg-white/[0.01] text-slate-450 uppercase font-bold text-[9px] tracking-wider select-none">
                                    <th className="px-4 py-3">Time</th>
                                    <th className="px-4 py-3">Type</th>
                                    <th className="px-4 py-3">Amount</th>
                                    <th className="px-4 py-3">Status</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-white/[0.02]">
                                  {userTxQuery.data.data.map((tx: any) => (
                                    <tr key={tx.id} className="hover:bg-white/[0.01]">
                                      <td className="px-4 py-2.5 font-mono text-slate-400">{new Date(tx.createdAt).toLocaleString()}</td>
                                      <td className="px-4 py-2.5 font-bold text-white capitalize">{tx.type}</td>
                                      <td className="px-4 py-2.5 font-mono font-bold text-slate-200">
                                        {Number(tx.amount).toLocaleString()} {tx.currency}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        <Badge variant={tx.status === 'completed' ? 'verified' : tx.status === 'failed' ? 'rejected' : 'processing'}>
                                          {tx.status}
                                        </Badge>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            {/* Pagination controls for modal transactions */}
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-slate-500">Page {txPage}</span>
                              <div className="flex space-x-2">
                                <Button 
                                  size="small" 
                                  variant="ghost" 
                                  disabled={txPage <= 1}
                                  onClick={() => setTxPage(txPage - 1)}
                                  className="h-7 text-[10px]"
                                >
                                  Prev
                                </Button>
                                <Button 
                                  size="small" 
                                  variant="ghost"
                                  disabled={userTxQuery.data.data.length < 5}
                                  onClick={() => setTxPage(txPage + 1)}
                                  className="h-7 text-[10px]"
                                >
                                  Next
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-TAB 4: INDIVIDUAL LIMITS OVERRIDE */}
                    {modalTab === 'limits' && (
                      <div className="space-y-4">
                        {userLimitsQuery.isLoading ? (
                          <div className="py-12 text-center text-xs text-slate-500 animate-pulse">Loading effective user limits...</div>
                        ) : (
                          <form onSubmit={handleApplyOverridesSubmit} className="space-y-4">
                            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-3.5">
                              <span className="text-[10px] font-bold text-white uppercase block tracking-wider">Effective Constraints & Overrides</span>
                              
                              <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-black/20 rounded-xl">
                                  <span className="text-[9px] text-slate-550 block">Effective Daily Vol</span>
                                  <span className="font-mono text-xs font-bold text-white">
                                    ${Number(userLimitsQuery.data?.data?.effectiveLimits?.dailyWithdrawalUsd || 0).toLocaleString()}
                                  </span>
                                </div>
                                <div className="p-3 bg-black/20 rounded-xl">
                                  <span className="text-[9px] text-slate-550 block">Effective Per-Tx limit</span>
                                  <span className="font-mono text-xs font-bold text-white">
                                    ${Number(userLimitsQuery.data?.data?.effectiveLimits?.perTransactionUsd || 0).toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Overrides form inputs */}
                            <div className="grid grid-cols-2 gap-4">
                              <Input 
                                label="Daily Transaction Count" 
                                type="number" 
                                placeholder="Inherited"
                                value={limitDailyTxCount}
                                onChange={(e) => setLimitDailyTxCount(e.target.value)}
                              />
                              <Input 
                                label="Daily Withdrawal ($)" 
                                type="number" 
                                placeholder="Inherited"
                                value={limitDailyWithdrawalUsd}
                                onChange={(e) => setLimitDailyWithdrawalUsd(e.target.value)}
                              />
                              <Input 
                                label="Max Balance Cap ($)" 
                                type="number" 
                                placeholder="Inherited"
                                value={limitMaxHoldingUsd}
                                onChange={(e) => setLimitMaxHoldingUsd(e.target.value)}
                              />
                              <Input 
                                label="Monthly Volume Cap ($)" 
                                type="number" 
                                placeholder="Inherited"
                                value={limitMonthlyVolumeUsd}
                                onChange={(e) => setLimitMonthlyVolumeUsd(e.target.value)}
                              />
                              <div className="col-span-2">
                                <Input 
                                  label="Per-Transaction Max Limit ($)" 
                                  type="number" 
                                  placeholder="Inherited"
                                  value={limitPerTxUsd}
                                  onChange={(e) => setLimitPerTxUsd(e.target.value)}
                                />
                              </div>
                              <div className="col-span-2">
                                <Input 
                                  label="Audit Note (Reason)" 
                                  placeholder="Provide override rationale details..."
                                  value={limitNote}
                                  onChange={(e) => setLimitNote(e.target.value)}
                                />
                              </div>
                            </div>

                            <div className="flex justify-between items-center pt-2">
                              {userLimitsQuery.data?.data?.override ? (
                                <Button 
                                  type="button" 
                                  variant="destructive" 
                                  size="small"
                                  isLoading={clearLimitsOverrideMutation.isPending}
                                  onClick={() => {
                                    if (confirm('Clear custom overrides? Account will fall back to tier defaults.')) {
                                      clearLimitsOverrideMutation.mutate();
                                    }
                                  }}
                                >
                                  Clear Override
                                </Button>
                              ) : <div />}

                              <div className="flex space-x-2">
                                <Button 
                                  type="submit" 
                                  size="small"
                                  isLoading={updateLimitsOverrideMutation.isPending}
                                >
                                  Apply Overrides
                                </Button>
                              </div>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}

          </div>
        </div>
      )}
    </div>
  );
}
