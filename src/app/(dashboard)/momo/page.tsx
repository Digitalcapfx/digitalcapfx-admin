'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import {
  Smartphone,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Search,
  Check,
  X,
  AlertCircle,
  DollarSign,
  Copy,
  Info
} from 'lucide-react';
import { cn, formatCurrencyByLocale } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import { toast } from 'sonner';

export default function MomoOperationsPage() {
  const queryClient = useQueryClient();
  const { t, intlLocale } = useI18n();
  const m = t.momo;

  const [activeTab, setActiveTab] = useState<'deposits' | 'withdrawals' | 'accounts'>('deposits');
  const [depositStatusFilter, setDepositStatusFilter] = useState<string>('all');
  const [withdrawalStatusFilter, setWithdrawalStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modals state
  const [confirmModalDeposit, setConfirmModalDeposit] = useState<any | null>(null);
  const [rejectModalDeposit, setRejectModalDeposit] = useState<any | null>(null);
  const [completeModalWithdrawal, setCompleteModalWithdrawal] = useState<any | null>(null);
  const [rejectModalWithdrawal, setRejectModalWithdrawal] = useState<any | null>(null);
  const [deleteModalAccount, setDeleteModalAccount] = useState<any | null>(null);
  const [accountModal, setAccountModal] = useState<{ open: boolean; item?: any }>({ open: false });

  // Form states for Confirm Deposit
  const [creditedAmount, setCreditedAmount] = useState<string>('');
  const [confirmNote, setConfirmNote] = useState<string>('');

  // Form states for Reject Deposit / Withdrawal
  const [rejectNote, setRejectNote] = useState<string>('');
  const [withdrawalRejectNote, setWithdrawalRejectNote] = useState<string>('');

  // Form states for Complete Withdrawal
  const [withdrawalCharge, setWithdrawalCharge] = useState<string>('0');
  const [completeNote, setCompleteNote] = useState<string>('');

  // Form states for Collection Account Add/Edit
  const [accProvider, setAccProvider] = useState<string>('wave');
  const [accDisplayName, setAccDisplayName] = useState<string>('Wave');
  const [accPhoneNumber, setAccPhoneNumber] = useState<string>('');
  const [accAccountName, setAccAccountName] = useState<string>('DigitalCapFX SARL');
  const [accCurrency, setAccCurrency] = useState<'XOF' | 'XAF'>('XOF');
  const [accCountry, setAccCountry] = useState<string>('CI');
  const [accInstructions, setAccInstructions] = useState<string>('Send exact amount then enter reference.');
  const [accIsActive, setAccIsActive] = useState<boolean>(true);
  const [accSortOrder, setAccSortOrder] = useState<number>(1);

  // QUERIES
  const depositsQuery = useQuery({
    queryKey: ['momoAdminDeposits', depositStatusFilter],
    queryFn: () => adminService.getMomoDeposits({ status: depositStatusFilter === 'all' ? undefined : depositStatusFilter }),
  });

  const withdrawalsQuery = useQuery({
    queryKey: ['momoAdminWithdrawals', withdrawalStatusFilter],
    queryFn: () => adminService.getMomoWithdrawals({ status: withdrawalStatusFilter === 'all' ? undefined : withdrawalStatusFilter }),
  });

  const accountsQuery = useQuery({
    queryKey: ['momoAdminAccounts'],
    queryFn: () => adminService.getMomoAccounts(),
  });

  // MUTATIONS
  const confirmDepositMutation = useMutation({
    mutationFn: ({ id, credited_amount, note }: { id: string; credited_amount: number; note?: string }) =>
      adminService.confirmMomoDeposit(id, { credited_amount, note }),
    onSuccess: () => {
      toast.success(m.toastDepositConfirmed);
      setConfirmModalDeposit(null);
      setCreditedAmount('');
      setConfirmNote('');
      queryClient.invalidateQueries({ queryKey: ['momoAdminDeposits'] });
    },
    onError: (err: any) => toast.error(apiErrorMessage(err)),
  });

  const rejectDepositMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      adminService.rejectMomoDeposit(id, { note }),
    onSuccess: () => {
      toast.success(m.toastDepositRejected);
      setRejectModalDeposit(null);
      setRejectNote('');
      queryClient.invalidateQueries({ queryKey: ['momoAdminDeposits'] });
    },
    onError: (err: any) => toast.error(apiErrorMessage(err)),
  });

  const completeWithdrawalMutation = useMutation({
    mutationFn: ({ id, charge, note }: { id: string; charge: number; note?: string }) =>
      adminService.completeMomoWithdrawal(id, { charge, note }),
    onSuccess: () => {
      toast.success(m.toastCompleted);
      setCompleteModalWithdrawal(null);
      setWithdrawalCharge('0');
      setCompleteNote('');
      queryClient.invalidateQueries({ queryKey: ['momoAdminWithdrawals'] });
    },
    onError: (err: any) => toast.error(apiErrorMessage(err)),
  });

  const rejectWithdrawalMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      adminService.rejectMomoWithdrawal(id, { note }),
    onSuccess: () => {
      toast.success(m.toastWithdrawalRejected);
      setRejectModalWithdrawal(null);
      setWithdrawalRejectNote('');
      queryClient.invalidateQueries({ queryKey: ['momoAdminWithdrawals'] });
    },
    onError: (err: any) => toast.error(apiErrorMessage(err)),
  });

  const saveAccountMutation = useMutation({
    mutationFn: (payload: any) => {
      if (accountModal.item?.id) {
        return adminService.updateMomoAccount(accountModal.item.id, payload);
      }
      return adminService.createMomoAccount(payload);
    },
    onSuccess: () => {
      setAccountModal({ open: false });
      queryClient.invalidateQueries({ queryKey: ['momoAdminAccounts'] });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteMomoAccount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['momoAdminAccounts'] });
    },
  });

  const apiErrorMessage = (err: any): string =>
    err?.response?.data?.error?.message || err?.response?.data?.message || m.toastActionFailed;

  // Handlers
  const openCompleteModal = (w: any) => {
    setCompleteModalWithdrawal(w);
    setWithdrawalCharge('0');
    setCompleteNote('');
  };

  const openRejectWithdrawalModal = (w: any) => {
    setRejectModalWithdrawal(w);
    setWithdrawalRejectNote('');
  };

  const withdrawalAmount = Number(completeModalWithdrawal?.amount) || 0;
  const chargeValue = parseFloat(withdrawalCharge);
  const isChargeValid = !isNaN(chargeValue) && chargeValue >= 0 && chargeValue <= withdrawalAmount;

  const handleCompleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeModalWithdrawal || !isChargeValid) return;
    completeWithdrawalMutation.mutate({
      id: completeModalWithdrawal.id,
      charge: chargeValue,
      note: completeNote || undefined,
    });
  };

  const handleRejectWithdrawalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalWithdrawal) return;
    rejectWithdrawalMutation.mutate({
      id: rejectModalWithdrawal.id,
      note: withdrawalRejectNote,
    });
  };

  const openRejectDepositModal = (dep: any) => {
    setRejectModalDeposit(dep);
    setRejectNote('');
  };

  const openConfirmModal = (dep: any) => {
    setConfirmModalDeposit(dep);
    setCreditedAmount(dep.amount ? String(dep.amount) : '');
    setConfirmNote('');
  };

  const handleConfirmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmModalDeposit) return;
    const netAmt = parseFloat(creditedAmount);
    if (isNaN(netAmt) || netAmt < 0) return;
    confirmDepositMutation.mutate({
      id: confirmModalDeposit.id,
      credited_amount: netAmt,
      note: confirmNote,
    });
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalDeposit) return;
    rejectDepositMutation.mutate({
      id: rejectModalDeposit.id,
      note: rejectNote,
    });
  };

  const openAccountModal = (item?: any) => {
    if (item) {
      setAccProvider(item.provider || 'wave');
      setAccDisplayName(item.displayName || item.display_name || 'Wave');
      setAccPhoneNumber(item.phoneNumber || item.phone_number || '');
      setAccAccountName(item.accountName || item.account_name || '');
      setAccCurrency(item.currency || 'XOF');
      setAccCountry(item.country || 'CI');
      setAccInstructions(item.instructions || '');
      setAccIsActive(item.isActive !== undefined ? item.isActive : (item.is_active !== undefined ? item.is_active : true));
      setAccSortOrder(item.sortOrder || item.sort_order || 1);
    } else {
      setAccProvider('wave');
      setAccDisplayName('Wave');
      setAccPhoneNumber('');
      setAccAccountName('DigitalCapFX SARL');
      setAccCurrency('XOF');
      setAccCountry('CI');
      setAccInstructions('Send exact amount then submit your reference.');
      setAccIsActive(true);
      setAccSortOrder(1);
    }
    setAccountModal({ open: true, item });
  };

  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveAccountMutation.mutate({
      provider: accProvider,
      display_name: accDisplayName,
      phone_number: accPhoneNumber,
      account_name: accAccountName,
      currency: accCurrency,
      country: accCountry,
      instructions: accInstructions,
      is_active: accIsActive,
      sort_order: Number(accSortOrder),
    });
  };

  const rawDeposits = depositsQuery.data?.data || depositsQuery.data || [];
  const depositsList = Array.isArray(rawDeposits) ? rawDeposits : [];

  const rawWithdrawals = withdrawalsQuery.data?.data || withdrawalsQuery.data || [];
  const withdrawalsList = Array.isArray(rawWithdrawals) ? rawWithdrawals : [];

  const rawAccounts = accountsQuery.data?.data || accountsQuery.data || [];
  const accountsList = Array.isArray(rawAccounts) ? rawAccounts : [];

  const pendingDepositsCount = depositsList.filter((d: any) => d.status === 'pending').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">{m.title}</h1>
              <p className="text-xs text-slate-400">
                {m.subtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              depositsQuery.refetch();
              withdrawalsQuery.refetch();
              accountsQuery.refetch();
            }}
            className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-slate-300 hover:text-white transition"
            title={m.refresh}
            aria-label={m.refresh}
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => openAccountModal()}
            className="flex items-center space-x-2 px-4 py-2.5 bg-primary-500 hover:bg-primary-600 rounded-xl text-xs font-bold text-white transition shadow-lg shadow-primary-500/20 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{m.addNumber}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-2 border-b border-white/10 pb-3">
        <button
          onClick={() => setActiveTab('deposits')}
          className={cn(
            "px-4 py-2 text-xs font-bold rounded-xl transition flex items-center space-x-2 cursor-pointer select-none",
            activeTab === 'deposits'
              ? "bg-primary-500 text-white shadow-md"
              : "text-slate-400 hover:text-white hover:bg-white/5"
          )}
        >
          <DollarSign className="h-4 w-4" />
          <span>{m.tabDeposits}</span>
          {pendingDepositsCount > 0 && (
            <span className="bg-amber-500 text-black text-[10px] font-black px-1.5 py-0.5 rounded-full">
              {pendingDepositsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('withdrawals')}
          className={cn(
            "px-4 py-2 text-xs font-bold rounded-xl transition flex items-center space-x-2 cursor-pointer select-none",
            activeTab === 'withdrawals'
              ? "bg-primary-500 text-white shadow-md"
              : "text-slate-400 hover:text-white hover:bg-white/5"
          )}
        >
          <Smartphone className="h-4 w-4" />
          <span>{m.tabWithdrawals}</span>
        </button>

        <button
          onClick={() => setActiveTab('accounts')}
          className={cn(
            "px-4 py-2 text-xs font-bold rounded-xl transition flex items-center space-x-2 cursor-pointer select-none",
            activeTab === 'accounts'
              ? "bg-primary-500 text-white shadow-md"
              : "text-slate-400 hover:text-white hover:bg-white/5"
          )}
        >
          <Smartphone className="h-4 w-4" />
          <span>{m.tabAccounts(accountsList.length)}</span>
        </button>
      </div>

      {/* TAB 1: MANUAL DEPOSITS QUEUE */}
      {activeTab === 'deposits' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            {/* Status Filter */}
            <div className="flex space-x-1.5 bg-black/40 border border-white/10 p-1 rounded-xl">
              {['all', 'pending', 'confirmed', 'rejected'].map((st) => (
                <button
                  key={st}
                  onClick={() => setDepositStatusFilter(st)}
                  className={cn(
                    "px-3 py-1.5 text-[11px] font-bold rounded-lg uppercase tracking-wider transition cursor-pointer select-none",
                    depositStatusFilter === st
                      ? "bg-white/10 text-white border border-white/15"
                      : "text-slate-400 hover:text-white"
                  )}
                >
                  {st === 'all' ? t.common.all : t.common.status(st)}
                </button>
              ))}
            </div>
          </div>

          {/* Deposits Table */}
          <div className="bg-[#0C1224] border border-white/5 rounded-2xl overflow-hidden shadow-xl">
            {depositsQuery.isLoading ? (
              <div className="p-12 text-center text-xs text-slate-400 font-mono">
                {m.depositsLoading}
              </div>
            ) : depositsList.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <AlertCircle className="h-8 w-8 text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-slate-400">{m.depositsEmpty}</p>
                <p className="text-xs text-slate-500">{m.filterStatus(depositStatusFilter === 'all' ? t.common.all : t.common.status(depositStatusFilter))}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.02] border-b border-white/5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    <tr>
                      <th className="p-4">{m.colClaim}</th>
                      <th className="p-4">{m.colAmount}</th>
                      <th className="p-4">{m.colSender}</th>
                      <th className="p-4">{m.colRef}</th>
                      <th className="p-4">{m.colStatus}</th>
                      <th className="p-4">{m.colDate}</th>
                      <th className="p-4 text-right">{m.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {depositsList.map((dep: any) => {
                      const isPending = dep.status === 'pending';
                      const userId = dep.userId || dep.user_id;
                      const senderPhone = dep.senderPhone || dep.sender_phone;
                      const senderName = dep.senderName || dep.sender_name;
                      const creditedAmount = dep.creditedAmount !== undefined ? dep.creditedAmount : dep.credited_amount;
                      const createdAt = dep.createdAt || dep.created_at;

                      return (
                        <tr key={dep.id} className="hover:bg-white/[0.01] transition">
                          <td className="p-4">
                            <span className="font-mono font-bold text-white block">
                              {userId ? `${userId.slice(0, 8)}...` : dep.id.slice(0, 8)}
                            </span>
                            <span className="text-[10px] text-slate-400 block font-mono">{m.id(dep.id.slice(0, 10))}</span>
                          </td>
                          <td className="p-4">
                            <span className="text-sm font-bold font-mono text-white block">
                              {dep.amount ? formatCurrencyByLocale(dep.amount, dep.currency || 'XOF') : '—'}
                            </span>
                            {creditedAmount !== undefined && creditedAmount !== dep.amount && (
                              <span className="text-[10px] text-emerald-400 font-mono block">
                                {m.credited(formatCurrencyByLocale(creditedAmount, dep.currency || 'XOF'))}
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <span className="font-bold text-slate-200 block">{senderPhone || '—'}</span>
                            <span className="text-[10px] text-slate-400 block">{senderName || dep.note || m.noName}</span>
                          </td>
                          <td className="p-4">
                            <span className="font-mono text-xs bg-white/5 px-2 py-1 rounded-md text-slate-300 inline-block">
                              {dep.reference || t.common.notAvailable}
                            </span>
                          </td>
                          <td className="p-4">
                            <span
                              className={cn(
                                "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1.5",
                                dep.status === 'confirmed' && "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
                                dep.status === 'rejected' && "bg-rose-500/10 text-rose-400 border border-rose-500/20",
                                dep.status === 'pending' && "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                              )}
                            >
                              <span>{t.common.status(dep.status)}</span>
                            </span>
                          </td>
                          <td className="p-4 text-slate-400 font-mono text-[11px]">
                            {createdAt ? new Date(createdAt).toLocaleString(intlLocale) : '—'}
                          </td>
                          <td className="p-4 text-right">
                            {isPending ? (
                              <div className="flex items-center justify-end space-x-2">
                                <button
                                  onClick={() => openConfirmModal(dep)}
                                  className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold rounded-lg transition shadow-md cursor-pointer"
                                >
                                  {m.confirm}
                                </button>
                                <button
                                  onClick={() => openRejectDepositModal(dep)}
                                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold rounded-lg transition cursor-pointer"
                                >
                                  {m.reject}
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-500 text-xs font-mono">{m.processed}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CASH-OUT REQUESTS QUEUE */}
      {activeTab === 'withdrawals' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex space-x-1.5 bg-black/40 border border-white/10 p-1 rounded-xl">
              {['all', 'pending', 'completed', 'rejected'].map((st) => (
                <button
                  key={st}
                  onClick={() => setWithdrawalStatusFilter(st)}
                  className={cn(
                    "px-3 py-1.5 text-[11px] font-bold rounded-lg uppercase tracking-wider transition cursor-pointer select-none",
                    withdrawalStatusFilter === st
                      ? "bg-white/10 text-white border border-white/15"
                      : "text-slate-400 hover:text-white"
                  )}
                >
                  {st === 'all' ? t.common.all : t.common.status(st)}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#0C1224] border border-white/5 rounded-2xl overflow-hidden shadow-xl">
            {withdrawalsQuery.isLoading ? (
              <div className="p-12 text-center text-xs text-slate-400 font-mono">
                {m.withdrawalsLoading}
              </div>
            ) : withdrawalsList.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <AlertCircle className="h-8 w-8 text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-slate-400">{m.withdrawalsEmpty}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.02] border-b border-white/5 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    <tr>
                      <th className="p-4">{m.colCustomer}</th>
                      <th className="p-4">{m.colProvider}</th>
                      <th className="p-4">{m.colWAmount}</th>
                      <th className="p-4">{m.colRecipient}</th>
                      <th className="p-4">{m.colStatus}</th>
                      <th className="p-4">{m.colDate}</th>
                      <th className="p-4 text-right">{m.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {withdrawalsList.map((w: any) => {
                      const isPending = w.status === 'pending';
                      return (
                        <tr key={w.id} className="hover:bg-white/[0.01] transition">
                          <td className="p-4 font-mono font-bold text-white">
                            {w.user_id ? `${w.user_id.slice(0, 8)}...` : w.id.slice(0, 8)}
                          </td>
                          <td className="p-4 font-bold text-slate-200">
                            {w.provider} ({w.currency})
                          </td>
                          <td className="p-4 font-mono font-bold text-white">
                            {formatCurrencyByLocale(w.amount, w.currency || 'XOF')}
                          </td>
                          <td className="p-4 font-mono text-slate-200">
                            {w.recipient_phone} {w.recipient_name ? `(${w.recipient_name})` : ''}
                          </td>
                          <td className="p-4">
                            <span
                              className={cn(
                                "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1.5",
                                w.status === 'completed' && "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
                                w.status === 'rejected' && "bg-rose-500/10 text-rose-400 border border-rose-500/20",
                                w.status === 'pending' && "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                              )}
                            >
                              <span>{t.common.status(w.status)}</span>
                            </span>
                          </td>
                          <td className="p-4 text-slate-400 font-mono text-[11px]">
                            {w.created_at ? new Date(w.created_at).toLocaleString(intlLocale) : '—'}
                          </td>
                          <td className="p-4 text-right">
                            {isPending ? (
                              <div className="flex items-center justify-end space-x-2">
                                <button
                                  onClick={() => openCompleteModal(w)}
                                  className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold rounded-lg transition shadow-md cursor-pointer"
                                >
                                  {m.markSent}
                                </button>
                                <button
                                  onClick={() => openRejectWithdrawalModal(w)}
                                  className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold rounded-lg transition cursor-pointer"
                                >
                                  {m.rejectRefund}
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-500 text-xs font-mono">{m.processed}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: COLLECTION NUMBERS MANAGER */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accountsList.map((acc: any) => {
              const isActive = acc.isActive !== undefined ? acc.isActive : (acc.is_active !== undefined ? acc.is_active : true);
              const displayName = acc.displayName || acc.display_name || acc.provider;
              const phoneNumber = acc.phoneNumber || acc.phone_number || '';
              const accountName = acc.accountName || acc.account_name;
              const instructions = acc.instructions;

              return (
                <div
                  key={acc.id}
                  className={cn(
                    "p-5 rounded-2xl border transition flex flex-col justify-between space-y-4",
                    isActive
                      ? "bg-[#0C1224] border-white/10 hover:border-white/20"
                      : "bg-black/40 border-white/5 opacity-60"
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{displayName}</span>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-mono font-bold bg-primary-500/10 border border-primary-500/20 text-primary-400 px-2 py-0.5 rounded-md">
                          {acc.currency}
                        </span>
                        <span
                          className={cn(
                            "w-2 h-2 rounded-full",
                            isActive ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                          )}
                        />
                      </div>
                    </div>

                    <div className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-1">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">{m.phoneNumber}</span>
                      <span className="text-sm font-mono font-bold text-white tracking-wider block">
                        {phoneNumber || '—'}
                      </span>
                      {accountName && (
                        <span className="text-[10px] text-slate-400 block font-medium">
                          {m.holder(accountName)}
                        </span>
                      )}
                    </div>

                    {instructions && (
                      <p className="text-[11px] text-slate-400 italic bg-white/[0.02] p-2 rounded-lg">
                        💡 {instructions}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/5">
                    <button
                      onClick={() =>
                        saveAccountMutation.mutate({
                          ...acc,
                          is_active: !isActive,
                          isActive: !isActive
                        })
                      }
                      className={cn(
                        "text-[10px] font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer",
                        isActive
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                      )}
                    >
                      {isActive ? m.disable : m.enable}
                    </button>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => openAccountModal(acc)}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition cursor-pointer"
                        title={t.common.edit}
                        aria-label={t.common.edit}
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteModalAccount(acc)}
                        className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                        title={t.common.delete}
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CONFIRM DEPOSIT MODAL */}
      {confirmModalDeposit && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0C1224] border border-white/10 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-base font-bold text-white">{m.confirmTitle}</h3>
              <button onClick={() => setConfirmModalDeposit(null)} className="text-slate-400 hover:text-white" aria-label={t.common.close}>
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">{m.claimDetails}</span>
              <div className="text-sm font-mono font-bold text-white">
                {m.claimed(formatCurrencyByLocale(confirmModalDeposit.amount, confirmModalDeposit.currency || 'XOF'))}
              </div>
              <div className="text-xs text-slate-300">
                {m.sender(confirmModalDeposit.sender_phone || t.common.notAvailable, confirmModalDeposit.sender_name || m.noName)}
              </div>
              <div className="text-xs font-mono text-slate-400">
                {m.ref(confirmModalDeposit.reference || t.common.notAvailable)}
              </div>
            </div>

            <form onSubmit={handleConfirmSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">
                  {m.netAmount(confirmModalDeposit.currency || 'XOF')}
                </label>
                <input
                  type="number"
                  required
                  step="any"
                  value={creditedAmount}
                  onChange={(e) => setCreditedAmount(e.target.value)}
                  placeholder={m.netAmountPlaceholder}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white font-mono focus:outline-none focus:border-primary-500"
                />
                <span className="text-[10px] text-slate-400 block">
                  {m.netAmountHint}
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">{m.reviewNote}</label>
                <input
                  type="text"
                  value={confirmNote}
                  onChange={(e) => setConfirmNote(e.target.value)}
                  placeholder={m.reviewNotePlaceholder}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmModalDeposit(null)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-300 transition"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={confirmDepositMutation.isPending}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 rounded-xl text-xs font-bold text-black transition shadow-lg shadow-emerald-500/20"
                >
                  {confirmDepositMutation.isPending ? m.confirming : m.confirmCredit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REJECT DEPOSIT MODAL */}
      {rejectModalDeposit && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0C1224] border border-white/10 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-base font-bold text-white">{m.rejectTitle}</h3>
              <button onClick={() => setRejectModalDeposit(null)} className="text-slate-400 hover:text-white" aria-label={t.common.close}>
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">{m.rejectReason}</label>
                <input
                  type="text"
                  required
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  placeholder={m.rejectPlaceholder}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModalDeposit(null)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-300 transition"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={rejectDepositMutation.isPending}
                  className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 rounded-xl text-xs font-bold text-white transition shadow-lg shadow-rose-500/20"
                >
                  {rejectDepositMutation.isPending ? m.rejecting : m.rejectDeposit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPLETE WITHDRAWAL MODAL */}
      {completeModalWithdrawal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0C1224] border border-white/10 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-base font-bold text-white">{m.completeTitle}</h3>
              <button onClick={() => setCompleteModalWithdrawal(null)} className="text-slate-400 hover:text-white" aria-label={t.common.close}>
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">{m.withdrawalDetails}</span>
              <div className="text-sm font-mono font-bold text-white">
                {m.requested(formatCurrencyByLocale(completeModalWithdrawal.amount, completeModalWithdrawal.currency || 'XOF'))}
              </div>
              <div className="text-xs text-slate-300">
                {m.recipient(completeModalWithdrawal.recipient_phone || t.common.notAvailable, completeModalWithdrawal.recipient_name || '')}
              </div>
              {completeModalWithdrawal.provider && (
                <div className="text-xs font-mono text-slate-400">{m.provider(completeModalWithdrawal.provider)}</div>
              )}
            </div>

            <form onSubmit={handleCompleteSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">
                  {m.charge(completeModalWithdrawal.currency || 'XOF')}
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={withdrawalCharge}
                  onChange={(e) => setWithdrawalCharge(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white font-mono focus:outline-none focus:border-primary-500"
                />
                <span className={cn("text-[10px] block", isChargeValid ? "text-slate-400" : "text-rose-400")}>
                  {isChargeValid ? m.chargeHint : m.chargeTooHigh}
                </span>
              </div>

              {isChargeValid && (
                <div className="text-xs font-bold font-mono text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-3">
                  {m.payout(formatCurrencyByLocale(withdrawalAmount - chargeValue, completeModalWithdrawal.currency || 'XOF'))}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">{m.sentNote}</label>
                <input
                  type="text"
                  value={completeNote}
                  onChange={(e) => setCompleteNote(e.target.value)}
                  placeholder={m.sentNotePlaceholder}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCompleteModalWithdrawal(null)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-300 transition"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={completeWithdrawalMutation.isPending || !isChargeValid}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-xs font-bold text-black transition shadow-lg shadow-emerald-500/20"
                >
                  {completeWithdrawalMutation.isPending ? m.completing : m.completeSubmit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REJECT WITHDRAWAL MODAL */}
      {rejectModalWithdrawal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0C1224] border border-white/10 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-base font-bold text-white">{m.rejectWithdrawalTitle}</h3>
              <button onClick={() => setRejectModalWithdrawal(null)} className="text-slate-400 hover:text-white" aria-label={t.common.close}>
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <p className="text-xs text-slate-300 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
              {m.rejectWithdrawalHint(formatCurrencyByLocale(rejectModalWithdrawal.amount, rejectModalWithdrawal.currency || 'XOF'))}
            </p>

            <form onSubmit={handleRejectWithdrawalSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">{m.rejectReason}</label>
                <input
                  type="text"
                  required
                  value={withdrawalRejectNote}
                  onChange={(e) => setWithdrawalRejectNote(e.target.value)}
                  placeholder={m.rejectWithdrawalPlaceholder}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModalWithdrawal(null)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-300 transition"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={rejectWithdrawalMutation.isPending}
                  className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 rounded-xl text-xs font-bold text-white transition shadow-lg shadow-rose-500/20"
                >
                  {rejectWithdrawalMutation.isPending ? m.rejecting : m.rejectWithdrawalSubmit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COLLECTION ACCOUNT MODAL (ADD / EDIT) */}
      {accountModal.open && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0C1224] border border-white/10 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-base font-bold text-white">
                {accountModal.item ? m.editNumber : m.addNumber}
              </h3>
              <button onClick={() => setAccountModal({ open: false })} className="text-slate-400 hover:text-white" aria-label={t.common.close}>
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <form onSubmit={handleAccountSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">{m.providerId}</label>
                  <input
                    type="text"
                    required
                    value={accProvider}
                    onChange={(e) => setAccProvider(e.target.value)}
                    placeholder="wave / orange / mtn"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">{m.displayName}</label>
                  <input
                    type="text"
                    required
                    value={accDisplayName}
                    onChange={(e) => setAccDisplayName(e.target.value)}
                    placeholder="Wave Money"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">{m.phoneRequired}</label>
                  <input
                    type="text"
                    required
                    value={accPhoneNumber}
                    onChange={(e) => setAccPhoneNumber(e.target.value)}
                    placeholder="+225 01 04 88 56 42"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">{m.holderName}</label>
                  <input
                    type="text"
                    required
                    value={accAccountName}
                    onChange={(e) => setAccAccountName(e.target.value)}
                    placeholder="DigitalCapFX SARL"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">{m.currency}</label>
                  <select
                    value={accCurrency}
                    onChange={(e) => setAccCurrency(e.target.value as 'XOF' | 'XAF')}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  >
                    <option value="XOF">{m.xof}</option>
                    <option value="XAF">{m.xaf}</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">{m.countryCode}</label>
                  <input
                    type="text"
                    value={accCountry}
                    onChange={(e) => setAccCountry(e.target.value)}
                    placeholder="CI / CM / SN"
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">{m.instructions}</label>
                <textarea
                  rows={2}
                  value={accInstructions}
                  onChange={(e) => setAccInstructions(e.target.value)}
                  placeholder={m.instructionsPlaceholder}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="accIsActive"
                  checked={accIsActive}
                  onChange={(e) => setAccIsActive(e.target.checked)}
                  className="rounded bg-black/40 border-white/10 text-primary-500"
                />
                <label htmlFor="accIsActive" className="text-xs text-slate-300 font-bold cursor-pointer">
                  {m.activeVisible}
                </label>
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAccountModal({ open: false })}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-300 transition"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saveAccountMutation.isPending}
                  className="flex-1 py-3 bg-primary-500 hover:bg-primary-600 rounded-xl text-xs font-bold text-white transition shadow-lg shadow-primary-500/20"
                >
                  {saveAccountMutation.isPending ? m.saving : m.saveNumber}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE COLLECTION NUMBER CONFIRMATION MODAL */}
      {deleteModalAccount && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#0C1224] border border-white/10 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-base font-bold text-white">{m.deleteTitle}</h3>
              <button onClick={() => setDeleteModalAccount(null)} className="text-slate-400 hover:text-white cursor-pointer" aria-label={t.common.close}>
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="space-y-3 text-left">
              <p className="text-xs text-slate-300 leading-relaxed">
                {m.deleteBefore} <span className="font-bold text-white">{deleteModalAccount.displayName || deleteModalAccount.display_name || deleteModalAccount.provider}</span> (<span className="font-mono text-white">{deleteModalAccount.phoneNumber || deleteModalAccount.phone_number}</span>)?
              </p>
              <p className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 leading-relaxed">
                {m.deleteTip}
              </p>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalAccount(null)}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-300 transition cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deleteAccountMutation.isPending}
                onClick={() => {
                  deleteAccountMutation.mutate(deleteModalAccount.id, {
                    onSuccess: () => setDeleteModalAccount(null),
                  });
                }}
                className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 rounded-xl text-xs font-bold text-white transition shadow-lg shadow-rose-500/20 cursor-pointer"
              >
                {deleteAccountMutation.isPending ? m.deleting : m.deleteNumber}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
