'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NumberInput } from '@/components/ui/NumberInput';
import { Badge } from '@/components/ui/Badge';
import { Switch } from '@/components/ui/Switch';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { Loader2, DollarSign, Edit, ShieldAlert, CheckCircle } from 'lucide-react';
import { formatCurrencyByLocale } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AdminBalanceChangeRequest, AdminUpdateBankingRequest } from '@/services/admin.service';

interface UserDetailModalProps {
  selectedUserId: string | null;
  userDetailQuery: any;
  userTxQuery: any;
  userLimitsQuery: any;
  customerAccountsQuery?: any;
  onClose: () => void;
  onToggleUser: (payload: { id: string; active: boolean }) => void;
  onChangeAccountType: (payload: { id: string; accountType: string }) => void;
  onResetKyc: (id: string) => void;
  onDeleteUser?: (user: { id: string; name?: string; email?: string }) => void;
  onUpdateLimitsOverride: (payload: any) => void;
  onClearLimitsOverride: () => void;
  onUpdateBalance?: (currency: string, data: AdminBalanceChangeRequest) => void;
  onUpdateBanking?: (currency: string, data: AdminUpdateBankingRequest) => void;
  onToggleAccountStatus?: (currency: string, enabled: boolean) => void;
  isTogglePending: boolean;
  isAccountTypePending: boolean;
  isResetKycPending: boolean;
  isUpdateLimitsPending: boolean;
  isClearLimitsPending: boolean;
  isUpdateBalancePending?: boolean;
  isUpdateBankingPending?: boolean;
  isToggleAccountStatusPending?: boolean;
}

export function UserDetailModal({
  selectedUserId,
  userDetailQuery,
  userTxQuery,
  userLimitsQuery,
  customerAccountsQuery,
  onClose,
  onToggleUser,
  onChangeAccountType,
  onResetKyc,
  onDeleteUser,
  onUpdateLimitsOverride,
  onClearLimitsOverride,
  onUpdateBalance,
  onUpdateBanking,
  onToggleAccountStatus,
  isTogglePending,
  isAccountTypePending,
  isResetKycPending,
  isUpdateLimitsPending,
  isClearLimitsPending,
  isUpdateBalancePending,
  isUpdateBankingPending,
  isToggleAccountStatusPending,
}: UserDetailModalProps) {
  const [modalTab, setModalTab] = useState<'profile' | 'wallets' | 'transactions' | 'limits'>('profile');
  const [txPage, setTxPage] = useState(1);

  // Confirmation Modal State
  const [confirmModalState, setConfirmModalState] = useState<{
    type: 'toggle' | 'accountType' | 'resetKyc' | 'clearLimits';
    title: string;
    description: string;
    variant: 'danger' | 'primary' | 'warning' | 'success';
    payload?: any;
  } | null>(null);

  // Balance Adjustment Modal State
  const [balanceModalState, setBalanceModalState] = useState<{
    currency: string;
    currentBalance: number;
  } | null>(null);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceMode, setBalanceMode] = useState<'set' | 'adjust'>('adjust');
  const [balanceReason, setBalanceReason] = useState('');

  // Banking Edit Modal State
  const [bankingModalState, setBankingModalState] = useState<{
    currency: string;
  } | null>(null);
  const [bankingForm, setBankingForm] = useState<AdminUpdateBankingRequest>({});

  // Limits overrides form states
  const [limitDailyTxCount, setLimitDailyTxCount] = useState('');
  const [limitDailyWithdrawalUsd, setLimitDailyWithdrawalUsd] = useState('');
  const [limitMaxHoldingUsd, setLimitMaxHoldingUsd] = useState('');
  const [limitMonthlyVolumeUsd, setLimitMonthlyVolumeUsd] = useState('');
  const [limitPerTxUsd, setLimitPerTxUsd] = useState('');
  const [limitNote, setLimitNote] = useState('');

  const rawLimitsResponse = userLimitsQuery.data;
  const limitsData = rawLimitsResponse?.data || rawLimitsResponse || {};

  useEffect(() => {
    const data = rawLimitsResponse?.data || rawLimitsResponse;
    if (data && data.override) {
      const o = data.override;
      const count = o.daily_transaction_count !== undefined ? o.daily_transaction_count : o.dailyTransactionCount;
      const dailyWd = o.daily_withdrawal_usd !== undefined ? o.daily_withdrawal_usd : o.dailyWithdrawalUsd;
      const maxHold = o.max_holding_balance_usd !== undefined ? o.max_holding_balance_usd : o.maxHoldingBalanceUsd;
      const monthlyVol = o.monthly_volume_usd !== undefined ? o.monthly_volume_usd : o.monthlyVolumeUsd;
      const perTx = o.per_transaction_usd !== undefined ? o.per_transaction_usd : o.perTransactionUsd;

      setLimitDailyTxCount(count !== undefined && count !== null ? String(count) : '');
      setLimitDailyWithdrawalUsd(dailyWd !== undefined && dailyWd !== null ? String(dailyWd) : '');
      setLimitMaxHoldingUsd(maxHold !== undefined && maxHold !== null ? String(maxHold) : '');
      setLimitMonthlyVolumeUsd(monthlyVol !== undefined && monthlyVol !== null ? String(monthlyVol) : '');
      setLimitPerTxUsd(perTx !== undefined && perTx !== null ? String(perTx) : '');
      setLimitNote(o.note || '');
    } else {
      setLimitDailyTxCount('');
      setLimitDailyWithdrawalUsd('');
      setLimitMaxHoldingUsd('');
      setLimitMonthlyVolumeUsd('');
      setLimitPerTxUsd('');
      setLimitNote('');
    }
  }, [rawLimitsResponse]);

  if (!selectedUserId) return null;

  const handleExecuteConfirm = () => {
    if (!confirmModalState) return;
    const { type, payload } = confirmModalState;

    if (type === 'toggle') {
      onToggleUser(payload);
    } else if (type === 'accountType') {
      onChangeAccountType(payload);
    } else if (type === 'resetKyc') {
      onResetKyc(payload);
    } else if (type === 'clearLimits') {
      onClearLimitsOverride();
    }

    setConfirmModalState(null);
  };

  const handleApplyOverridesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateLimitsOverride({
      dailyTransactionCount: limitDailyTxCount ? Number(limitDailyTxCount) : null,
      dailyWithdrawalUsd: limitDailyWithdrawalUsd ? Number(limitDailyWithdrawalUsd) : null,
      maxHoldingBalanceUsd: limitMaxHoldingUsd ? Number(limitMaxHoldingUsd) : null,
      monthlyVolumeUsd: limitMonthlyVolumeUsd ? Number(limitMonthlyVolumeUsd) : null,
      perTransactionUsd: limitPerTxUsd ? Number(limitPerTxUsd) : null,
      note: limitNote || undefined,
    });
  };

  const handleBalanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanceModalState || !onUpdateBalance) return;
    onUpdateBalance(balanceModalState.currency, {
      amount: Number(balanceAmount || 0),
      mode: balanceMode,
      reason: balanceReason,
    });
    setBalanceModalState(null);
    setBalanceAmount('');
    setBalanceReason('');
  };

  const handleBankingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankingModalState || !onUpdateBanking) return;
    onUpdateBanking(bankingModalState.currency, bankingForm);
    setBankingModalState(null);
  };

  const u = userDetailQuery.data?.data || userDetailQuery.data || {};
  const firstName = u.firstName || u.first_name || '';
  const lastName = u.lastName || u.last_name || '';
  const fullName = u.full_name || [firstName, lastName].filter(Boolean).join(' ') || 'User Profile';
  const email = u.email;
  const phone = u.phone_number || u.phoneNumber || u.phone;
  const contactStr = [email, phone].filter(Boolean).join(' • ');

  const kycStatus = u.kyc_status || u.kycStatus || 'pending';
  const isActive = u.is_active !== undefined ? u.is_active : u.isActive;
  
  const rawAccountType = limitsData.account_type || limitsData.accountType || u.account_type || u.accountType || 'individual';
  const isBizAccount = String(rawAccountType).toLowerCase() === 'business';

  // Accounts resolution: combine customerAccountsQuery with u.fiat_accounts
  const rawCustAccounts = customerAccountsQuery?.data?.data || customerAccountsQuery?.data || [];
  const accountsList = Array.isArray(rawCustAccounts) && rawCustAccounts.length > 0
    ? rawCustAccounts
    : (u.fiat_accounts || u.fiatAccounts || []);

  const effectiveLimits = limitsData.effective || {};
  const currentTier = effectiveLimits.tier || u.tier;

  return (
    <Dialog open={Boolean(selectedUserId)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto scrollbar-thin flex flex-col p-6 gap-5 select-none text-left font-sans z-[200]">
        {userDetailQuery.isLoading ? (
          <div className="py-24 text-center text-xs text-slate-400 animate-pulse space-y-2">
            <Loader2 className="h-8 w-8 text-primary-400 animate-spin mx-auto" />
            <span>Fetching user profile record...</span>
          </div>
        ) : !userDetailQuery.data ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            <p>Failed to retrieve detailed user profile record.</p>
            <Button 
              size="small" 
              variant="ghost" 
              className="mt-3" 
              onClick={onClose}
            >
              Close Window
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader className="border-b border-white/5 pb-3 pr-8 text-left">
              <DialogTitle className="text-base font-bold text-white leading-tight">
                {fullName}
              </DialogTitle>
              {contactStr && (
                <DialogDescription className="text-[10px] text-slate-400 font-mono">
                  {contactStr}
                </DialogDescription>
              )}
            </DialogHeader>

            {/* Sub-tabs menu inside inspector */}
            <div className="flex space-x-4 border-b border-white/5 pb-2">
              {([
                { id: 'profile', label: 'Profile' },
                { id: 'wallets', label: 'Wallets & Ledger Accounts' },
                { id: 'transactions', label: 'Transactions' },
                { id: 'limits', label: 'Limits Override' }
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setModalTab(tab.id)}
                  className={`text-xs font-semibold pb-2 border-b-2 transition cursor-pointer ${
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
            <div className="flex-grow space-y-5 pt-3">
              {/* SUB-TAB 1: PROFILE INFO & OVERRIDES */}
              {modalTab === 'profile' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs bg-black/20 p-4 rounded-2xl border border-white/5">
                    <div>
                      <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">KYC State</span>
                      <Badge variant={kycStatus === 'approved' ? 'verified' : kycStatus === 'rejected' ? 'rejected' : ['submitted', 'under_review', 'processing'].includes(String(kycStatus).toLowerCase()) ? 'processing' : 'pending'}>
                        {kycStatus}
                      </Badge>
                    </div>

                    <div>
                      <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">Account Status</span>
                      <Badge variant={isActive ? 'active' : 'inactive'}>
                        {isActive ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>

                    {currentTier && (
                      <div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">Effective Tier</span>
                        <span className="font-bold text-primary-400 uppercase text-xs">{currentTier}</span>
                      </div>
                    )}

                    {u.role && (
                      <div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">Role</span>
                        <span className="font-semibold text-slate-300 capitalize">{u.role}</span>
                      </div>
                    )}

                    {u.auth_provider && (
                      <div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">Auth Method</span>
                        <span className="font-semibold text-slate-300 uppercase">{u.auth_provider}</span>
                      </div>
                    )}

                    {u.created_at && (
                      <div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">Member Since</span>
                        <span className="font-semibold text-slate-300 font-mono text-[11px]">{new Date(u.created_at).toLocaleDateString()}</span>
                      </div>
                    )}

                    {u.tx_count !== undefined && (
                      <div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">Total Transactions</span>
                        <span className="font-semibold text-white font-mono text-xs">{u.tx_count}</span>
                      </div>
                    )}

                    {u.tx_volume !== undefined && (
                      <div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">Total Volume ($)</span>
                        <span className="font-bold text-emerald-400 font-mono text-xs">${u.tx_volume}</span>
                      </div>
                    )}

                    {u.has_caas_wallet !== undefined && (
                      <div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase block font-mono">CaaS Smart Wallet</span>
                        <span className={`font-bold text-xs uppercase ${u.has_caas_wallet ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {u.has_caas_wallet ? 'Provisioned' : 'Not Provisioned'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Operational Override Toggles */}
                  <div className="space-y-3.5 border-t border-white/5 pt-4">
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block font-mono">Administrative Overrides</span>
                    
                    <div className="flex items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-2xl text-xs">
                      <div>
                        <span className="font-bold text-white block">Status Access Toggle</span>
                        <span className="text-[10px] text-slate-400 block">Enables or blocks user's entry session to the platform</span>
                      </div>
                      <Switch 
                        checked={Boolean(isActive)}
                        onChange={(chk) => setConfirmModalState({
                          type: 'toggle',
                          title: chk ? 'Enable User Account' : 'Disable User Account',
                          description: chk 
                            ? `Are you sure you want to enable ${fullName}? The user will regain access to their account.`
                            : `Are you sure you want to disable ${fullName}? The user will be immediately logged out and blocked from accessing their account.`,
                          variant: chk ? 'primary' : 'danger',
                          payload: { id: u.id || selectedUserId, active: chk }
                        })}
                      />
                    </div>

                    <div className="flex items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-2xl text-xs">
                      <div>
                        <span className="font-bold text-white block">Business Profile Toggle</span>
                        <span className="text-[10px] text-slate-400 block">Upgrades user account level limits to Business tier</span>
                      </div>
                      <Switch 
                        checked={isBizAccount}
                        onChange={(chk) => setConfirmModalState({
                          type: 'accountType',
                          title: 'Change Account Type',
                          description: `Are you sure you want to change ${fullName}'s account type to ${chk ? 'Business' : 'Individual'}? This will modify their tier limits.`,
                          variant: 'warning',
                          payload: { id: u.id || selectedUserId, accountType: chk ? 'business' : 'individual' }
                        })}
                      />
                    </div>
                  </div>

                  {/* Danger Zone Actions */}
                  <div className="border-t border-white/5 pt-4 space-y-3">
                    <div className="flex justify-between items-center bg-rose-500/5 p-4 rounded-2xl border border-rose-500/10">
                      <div>
                        <span className="font-bold text-rose-400 text-xs block">Danger Zone: Reset KYC</span>
                        <span className="text-[10px] text-slate-400 block">Deletes current documents so the user can re-upload them.</span>
                      </div>
                      <Button 
                        variant="destructive" 
                        size="small" 
                        isLoading={isResetKycPending}
                        onClick={() => setConfirmModalState({
                          type: 'resetKyc',
                          title: 'Reset Customer KYC Status',
                          description: `Are you sure you want to completely reset KYC documents for ${fullName}? This action is irreversible.`,
                          variant: 'danger',
                          payload: u.id || selectedUserId
                        })}
                      >
                        Reset KYC
                      </Button>
                    </div>

                    {onDeleteUser && (
                      <div className="flex justify-between items-center bg-rose-500/10 p-4 rounded-2xl border border-rose-500/20">
                        <div>
                          <span className="font-bold text-rose-400 text-xs block">Danger Zone: Delete User Account</span>
                          <span className="text-[10px] text-slate-400 block">Hard-deletes user profile, wallets, KYC records, and transaction logs permanently.</span>
                        </div>
                        <Button 
                          variant="destructive" 
                          size="small" 
                          onClick={() => {
                            onClose();
                            onDeleteUser({ id: u.id || selectedUserId, name: fullName, email });
                          }}
                          className="bg-rose-600 hover:bg-rose-700 font-bold"
                        >
                          Delete User
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: WALLETS & LEDGER ACCOUNTS */}
              {modalTab === 'wallets' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block font-mono">
                      Customer Ledger Accounts & Banking Details
                    </span>
                    {customerAccountsQuery?.isFetching && (
                      <span className="text-[9px] text-primary-400 animate-pulse font-mono flex items-center space-x-1">
                        <Loader2 className="h-3 w-3 animate-spin inline" />
                        <span>Syncing...</span>
                      </span>
                    )}
                  </div>

                  {accountsList.length > 0 ? (
                    <div className="space-y-3">
                      {accountsList.map((acc: any, idx: number) => {
                        const accNo = acc.account_number || acc.accountNumber || acc.nomba_bank_account_number || 'N/A';
                        const bal = acc.balance !== undefined ? acc.balance : '0.00';
                        const curr = acc.currency || 'USD';
                        const statusStr = (acc.status || (acc.is_active !== false ? 'active' : 'inactive')).toLowerCase();
                        const isAccActive = statusStr === 'active';

                        return (
                          <div key={acc.id || idx} className="p-4 bg-white/5 border border-white/5 rounded-2xl space-y-3 text-xs">
                            <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                              <div className="flex items-center space-x-2.5">
                                <span className="font-bold text-white uppercase text-sm">{curr} Account</span>
                                <Badge variant={isAccActive ? 'active' : 'inactive'}>
                                  {isAccActive ? 'Active' : 'Disabled'}
                                </Badge>
                              </div>

                              <div className="flex items-center space-x-3">
                                <span className="font-mono font-black text-white text-base">
                                  {formatCurrencyByLocale(bal, curr)}
                                </span>
                                {onToggleAccountStatus && (
                                  <Switch 
                                    checked={isAccActive}
                                    onChange={(chk) => onToggleAccountStatus(curr, chk)}
                                  />
                                )}
                              </div>
                            </div>

                            {/* Banking metadata details */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10.5px] bg-black/20 p-2.5 rounded-xl">
                              <div>
                                <span className="text-[8.5px] text-slate-500 uppercase font-mono block">Account No</span>
                                <span className="font-mono font-bold text-slate-200">{accNo}</span>
                              </div>
                              {acc.iban && (
                                <div>
                                  <span className="text-[8.5px] text-slate-500 uppercase font-mono block">IBAN</span>
                                  <span className="font-mono font-bold text-slate-200 truncate block">{acc.iban}</span>
                                </div>
                              )}
                              {acc.sort_code && (
                                <div>
                                  <span className="text-[8.5px] text-slate-500 uppercase font-mono block">Sort Code</span>
                                  <span className="font-mono font-bold text-slate-200">{acc.sort_code}</span>
                                </div>
                              )}
                              {acc.nomba_bank_name && (
                                <div>
                                  <span className="text-[8.5px] text-slate-500 uppercase font-mono block">Bank Name</span>
                                  <span className="font-bold text-slate-200 truncate block">{acc.nomba_bank_name}</span>
                                </div>
                              )}
                            </div>

                            {/* Actions toolbar */}
                            <div className="flex justify-end space-x-2 pt-1">
                              {onUpdateBanking && (
                                <Button
                                  size="small"
                                  variant="secondary"
                                  className="h-7 text-[10px]"
                                  onClick={() => {
                                    setBankingModalState({ currency: curr });
                                    setBankingForm({
                                      account_number: acc.account_number || '',
                                      account_number_uk: acc.account_number_uk || '',
                                      sort_code: acc.sort_code || '',
                                      iban: acc.iban || '',
                                      bic: acc.bic || '',
                                      nomba_bank_name: acc.nomba_bank_name || '',
                                      nomba_bank_account_number: acc.nomba_bank_account_number || '',
                                      nomba_bank_account_name: acc.nomba_bank_account_name || '',
                                    });
                                  }}
                                >
                                  <Edit className="h-3 w-3 mr-1" />
                                  Edit Banking
                                </Button>
                              )}

                              {onUpdateBalance && (
                                <Button
                                  size="small"
                                  variant="primary"
                                  className="h-7 text-[10px]"
                                  onClick={() => {
                                    setBalanceModalState({ currency: curr, currentBalance: Number(bal) });
                                    setBalanceAmount('');
                                    setBalanceMode('adjust');
                                    setBalanceReason('');
                                  }}
                                >
                                  <DollarSign className="h-3 w-3 mr-1" />
                                  Adjust Balance
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-500 italic">No ledger accounts initialized for this customer.</p>
                  )}
                </div>
              )}

              {/* SUB-TAB 3: TRANSACTIONS HISTORY */}
              {modalTab === 'transactions' && (
                <div className="space-y-4">
                  {userTxQuery.isLoading ? (
                    <div className="py-12 text-center text-xs text-slate-400 animate-pulse">Loading transaction records...</div>
                  ) : (() => {
                    const txResponse = userTxQuery.data?.data || {};
                    const txList = txResponse.transactions || (Array.isArray(txResponse) ? txResponse : []);

                    if (!userTxQuery.data?.success || !Array.isArray(txList) || txList.length === 0) {
                      return <p className="text-[10px] text-slate-500 italic text-center py-6">No transaction history recorded for this user.</p>;
                    }

                    return (
                      <div className="space-y-4">
                        <div className="bg-black/30 border border-white/5 rounded-2xl overflow-hidden">
                          <table className="w-full text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-white/5 bg-white/[0.01] text-slate-400 uppercase font-bold text-[9px] tracking-wider select-none font-mono">
                                <th className="px-4 py-3">Time</th>
                                <th className="px-4 py-3">Type</th>
                                <th className="px-4 py-3">Amount</th>
                                <th className="px-4 py-3">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.02]">
                              {txList.map((tx: any) => (
                                <tr key={tx.id} className="hover:bg-white/[0.01]">
                                  <td className="px-4 py-2.5 font-mono text-slate-400">{new Date(tx.createdAt || tx.created_at).toLocaleString()}</td>
                                  <td className="px-4 py-2.5 font-bold text-white capitalize">{tx.type}</td>
                                  <td className="px-4 py-2.5 font-mono font-bold text-slate-200">
                                    {formatCurrencyByLocale(tx.amount, tx.currency || 'USD')}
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
                          <span className="text-slate-500 font-mono">Page {txPage}</span>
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
                              disabled={txList.length < 5}
                              onClick={() => setTxPage(txPage + 1)}
                              className="h-7 text-[10px]"
                            >
                              Next
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* SUB-TAB 4: INDIVIDUAL LIMITS OVERRIDE */}
              {modalTab === 'limits' && (
                <div className="space-y-4">
                  {userLimitsQuery.isLoading ? (
                    <div className="py-12 text-center text-xs text-slate-400 animate-pulse">Loading effective user limits...</div>
                  ) : (
                    <form onSubmit={handleApplyOverridesSubmit} className="space-y-4">
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-3.5">
                        <span className="text-[10px] font-bold text-white uppercase block tracking-wider font-mono">Effective Constraints & Tier Limits</span>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-3 bg-black/20 rounded-xl">
                            <span className="text-[9px] text-slate-500 block">Effective Daily Vol</span>
                            <span className="font-mono text-xs font-bold text-white">
                              {formatCurrencyByLocale(effectiveLimits.daily_withdrawal_usd !== undefined ? effectiveLimits.daily_withdrawal_usd : effectiveLimits.dailyWithdrawalUsd || 0, 'USD')}
                            </span>
                          </div>
                          <div className="p-3 bg-black/20 rounded-xl">
                            <span className="text-[9px] text-slate-500 block">Effective Per-Tx Limit</span>
                            <span className="font-mono text-xs font-bold text-white">
                              {formatCurrencyByLocale(effectiveLimits.per_transaction_usd !== undefined ? effectiveLimits.per_transaction_usd : effectiveLimits.perTransactionUsd || 0, 'USD')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Overrides form inputs with NumberInput */}
                      <div className="grid grid-cols-2 gap-4">
                        <NumberInput 
                          label="Daily Transaction Count" 
                          placeholder="Inherited"
                          value={limitDailyTxCount}
                          onChange={(val) => setLimitDailyTxCount(val)}
                        />
                        <NumberInput 
                          label="Daily Withdrawal ($)" 
                          placeholder="Inherited"
                          value={limitDailyWithdrawalUsd}
                          onChange={(val) => setLimitDailyWithdrawalUsd(val)}
                        />
                        <NumberInput 
                          label="Max Balance Cap ($)" 
                          placeholder="Inherited"
                          value={limitMaxHoldingUsd}
                          onChange={(val) => setLimitMaxHoldingUsd(val)}
                        />
                        <NumberInput 
                          label="Monthly Volume Cap ($)" 
                          placeholder="Inherited"
                          value={limitMonthlyVolumeUsd}
                          onChange={(val) => setLimitMonthlyVolumeUsd(val)}
                        />
                        <div className="col-span-2">
                          <NumberInput 
                            label="Per-Transaction Max Limit ($)" 
                            placeholder="Inherited"
                            value={limitPerTxUsd}
                            onChange={(val) => setLimitPerTxUsd(val)}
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

                      {/* Modal action buttons */}
                      <div className="flex justify-between items-center border-t border-white/5 pt-4">
                        {limitsData.override ? (
                          <Button 
                            type="button" 
                            variant="destructive" 
                            size="small"
                            isLoading={isClearLimitsPending}
                            onClick={() => setConfirmModalState({
                              type: 'clearLimits',
                              title: 'Clear Custom Limit Overrides',
                              description: `Are you sure you want to clear custom limit overrides for ${fullName}? Their account will revert to standard tier default limits.`,
                              variant: 'danger'
                            })}
                          >
                            Clear Override
                          </Button>
                        ) : <div />}

                        <div className="flex space-x-2">
                          <Button 
                            type="submit" 
                            size="small"
                            isLoading={isUpdateLimitsPending}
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
        )}
      </DialogContent>

      {/* BALANCE ADJUSTMENT SUB-MODAL */}
      {balanceModalState && (
        <Dialog open={Boolean(balanceModalState)} onOpenChange={(open) => { if (!open) setBalanceModalState(null); }}>
          <DialogContent className="max-w-md p-6 space-y-4 font-sans text-left z-[300]">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-white">
                Adjust {balanceModalState.currency} Balance
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Current Balance: <span className="font-mono font-bold text-white">{formatCurrencyByLocale(balanceModalState.currentBalance, balanceModalState.currency)}</span>
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleBalanceSubmit} className="space-y-4 text-xs">
              <div className="space-y-2">
                <label className="text-[10px] text-slate-400 font-bold uppercase block font-mono">Adjustment Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBalanceMode('adjust')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      balanceMode === 'adjust'
                        ? 'bg-primary-500/20 border-primary-500 text-white'
                        : 'bg-white/5 border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    Adjust (Delta)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBalanceMode('set')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      balanceMode === 'set'
                        ? 'bg-primary-500/20 border-primary-500 text-white'
                        : 'bg-white/5 border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    Set (Absolute)
                  </button>
                </div>
              </div>

              <NumberInput
                label={balanceMode === 'set' ? "New Absolute Balance Amount" : "Delta Amount (+ or -)"}
                placeholder="e.g. 500 or -50"
                value={balanceAmount}
                onChange={(val) => setBalanceAmount(val)}
              />

              <Input
                label="Audit Rationale / Reason (Required)"
                placeholder="e.g. Goodwill refund for support ticket #1024"
                value={balanceReason}
                onChange={(e) => setBalanceReason(e.target.value)}
              />

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="ghost" size="small" onClick={() => setBalanceModalState(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="small" isLoading={isUpdateBalancePending} disabled={!balanceReason.trim()}>
                  Confirm Adjustment
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* BANKING EDIT SUB-MODAL */}
      {bankingModalState && (
        <Dialog open={Boolean(bankingModalState)} onOpenChange={(open) => { if (!open) setBankingModalState(null); }}>
          <DialogContent className="max-w-md p-6 space-y-4 font-sans text-left z-[300]">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-white">
                Edit {bankingModalState.currency} Banking Details
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Update account routing and bank details for this customer's account.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleBankingSubmit} className="space-y-3.5 text-xs">
              <Input
                label="Account Number"
                value={bankingForm.account_number || ''}
                onChange={(e) => setBankingForm({ ...bankingForm, account_number: e.target.value })}
              />

              <Input
                label="IBAN"
                value={bankingForm.iban || ''}
                onChange={(e) => setBankingForm({ ...bankingForm, iban: e.target.value })}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Sort Code"
                  value={bankingForm.sort_code || ''}
                  onChange={(e) => setBankingForm({ ...bankingForm, sort_code: e.target.value })}
                />
                <Input
                  label="BIC"
                  value={bankingForm.bic || ''}
                  onChange={(e) => setBankingForm({ ...bankingForm, bic: e.target.value })}
                />
              </div>

              <Input
                label="Bank Name (Nomba/Partner)"
                value={bankingForm.nomba_bank_name || ''}
                onChange={(e) => setBankingForm({ ...bankingForm, nomba_bank_name: e.target.value })}
              />

              <div className="flex justify-end space-x-2 pt-2">
                <Button type="button" variant="ghost" size="small" onClick={() => setBankingModalState(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="small" isLoading={isUpdateBankingPending}>
                  Save Changes
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* CONFIRMATION MODAL */}
      {confirmModalState && (
        <ConfirmModal
          open={Boolean(confirmModalState)}
          onClose={() => setConfirmModalState(null)}
          onConfirm={handleExecuteConfirm}
          title={confirmModalState.title}
          description={confirmModalState.description}
          variant={confirmModalState.variant}
          confirmText="Confirm Action"
          isLoading={isTogglePending || isAccountTypePending || isResetKycPending || isClearLimitsPending}
        />
      )}
    </Dialog>
  );
}

