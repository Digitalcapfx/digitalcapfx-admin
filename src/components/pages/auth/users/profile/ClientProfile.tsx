'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Copy, ShieldCheck, Wallet, Sliders, Power, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/i18n/I18nProvider';
import { cn, formatCurrencyByLocale } from '@/lib/utils';
import { field, unwrapData, type ApiRecord } from '@/lib/apiRecord';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { KycReviewModal } from '@/components/shared/KycReviewModal';
import { useKycReview } from '@/components/shared/useKycReview';
import { UserDetailModal, type UserDetailTab } from '../components/UserDetailModal';
import { DeleteUserModal } from '../components/DeleteUserModal';
import { ReprovisionFiatPanel } from '../components/ReprovisionFiatPanel';
import { useUserAdmin } from '../useUserAdmin';
import { HistoryList, ProfileTransactions, TransactionsTable, txList, useCustomerAudit } from './ProfileTables';

type Tab = 'overview' | 'transactions' | 'kyc' | 'history';

const KYC_STYLE: Record<string, string> = {
  approved: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  rejected: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  submitted: 'text-sky-300 bg-sky-500/10 border-sky-500/30',
  under_review: 'text-sky-300 bg-sky-500/10 border-sky-500/30',
  processing: 'text-sky-300 bg-sky-500/10 border-sky-500/30',
};

const card = 'rounded-2xl border border-white/5 bg-[#0C1224] p-5';

export default function ClientProfile({ userId }: { userId: string }) {
  const { t, intlLocale } = useI18n();
  const p = t.users.profile;
  const router = useRouter();

  const [tab, setTab] = useState<Tab>('overview');
  const [manageTab, setManageTab] = useState<UserDetailTab | null>(null);
  const [confirm, setConfirm] = useState<'toggle' | 'resetKyc' | null>(null);
  const [deleting, setDeleting] = useState(false);

  const admin = useUserAdmin(userId, { txLimit: 5, onDeleted: () => router.push('/users') });
  const kyc = useKycReview();
  const audit = useCustomerAudit(userId);

  const user = unwrapData<ApiRecord>(admin.userDetailQuery.data) ?? {};
  const limitsView = unwrapData<ApiRecord>(admin.userLimitsQuery.data) ?? {};
  const accountsRaw = unwrapData<unknown>(admin.customerAccountsQuery.data);
  const accounts: ApiRecord[] = Array.isArray(accountsRaw)
    ? (accountsRaw as ApiRecord[])
    : Array.isArray(user.fiatAccounts)
      ? (user.fiatAccounts as ApiRecord[])
      : [];

  if (admin.userDetailQuery.isLoading) {
    return <p className="py-16 text-center text-sm text-slate-400">{p.loading}</p>;
  }
  if (admin.userDetailQuery.isError || !field(user, 'id')) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm text-slate-300">{p.notFound}</p>
        <Link href="/users" className="text-sm text-cyan-300 hover:text-white">← {p.back}</Link>
      </div>
    );
  }

  const first = field(user, 'firstName', 'first_name');
  const last = field(user, 'lastName', 'last_name');
  const name = field(user, 'fullName', 'full_name') || `${first} ${last}`.trim() || field(user, 'phoneNumber', 'phone_number');
  const initials = (`${first[0] ?? ''}${last[0] ?? ''}` || name.slice(0, 2)).toUpperCase();
  const kycStatus = field(user, 'kycStatus', 'kyc_status') || 'unverified';
  const isActive = user.isActive !== false && user.is_active !== false;
  const accountType = field(limitsView, 'accountType', 'account_type');
  const createdAt = field(user, 'createdAt', 'created_at');
  const lastLogin = field(user, 'lastLoginAt', 'last_login_at');
  const fmtDate = (iso: string, withTime = false) =>
    iso ? (withTime ? new Date(iso).toLocaleString(intlLocale) : new Date(iso).toLocaleDateString(intlLocale, { dateStyle: 'long' })) : '';

  const effective = (limitsView.effective ?? {}) as ApiRecord;
  const hasOverride = Boolean(limitsView.override);
  const usd = (k: string, s: string) => {
    const v = field(effective, k, s);
    return v ? formatCurrencyByLocale(Number(v), 'USD') : '—';
  };
  const limitRows: Array<[string, string]> = [
    [p.limitLabels.dailyWithdrawal, usd('dailyWithdrawalUsd', 'daily_withdrawal_usd')],
    [p.limitLabels.perTransaction, usd('perTransactionUsd', 'per_transaction_usd')],
    [p.limitLabels.monthlyVolume, usd('monthlyVolumeUsd', 'monthly_volume_usd')],
    [p.limitLabels.maxHolding, usd('maxHoldingBalanceUsd', 'max_holding_balance_usd')],
    [p.limitLabels.dailyCount, field(effective, 'dailyTransactionCount', 'daily_transaction_count') || '—'],
  ];

  // The user detail's tx_count / tx_volume are never filled by the backend:
  // count from the transactions list total instead, and show no volume.
  const txTotal = field(unwrapData<ApiRecord>(admin.userTxQuery.data), 'total');
  const stats: Array<[string, string]> = [
    [p.stats.txCount, admin.userTxQuery.isLoading ? '…' : txTotal || String(txList(admin.userTxQuery.data).length)],
    [p.stats.memberSince, createdAt ? fmtDate(createdAt) : '—'],
    [p.stats.accounts, String(accounts.length)],
    [p.stats.lastLogin, lastLogin ? fmtDate(lastLogin, true) : p.neverLoggedIn],
  ];

  const copyId = () => {
    navigator.clipboard?.writeText(userId).then(() => toast.success(p.copied), () => undefined);
  };

  const actionBtn =
    'h-10 px-3.5 inline-flex items-center gap-2 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-50';

  const tabs: Array<[Tab, string]> = [
    ['overview', p.tabs.overview],
    ['transactions', p.tabs.transactions],
    ['kyc', p.tabs.kyc],
    ['history', p.tabs.history],
  ];

  return (
    <div className="space-y-6 text-left font-sans select-text">
      <Link href="/users" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {p.back}
      </Link>

      {/* Identity + actions */}
      <header className={cn(card, 'flex flex-wrap items-center justify-between gap-5')}>
        <div className="flex items-center gap-4 min-w-0">
          <div aria-hidden className="h-14 w-14 shrink-0 rounded-full bg-primary-700 text-white flex items-center justify-center text-lg font-bold">
            {initials}
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-white truncate">{name}</h1>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
              <span>{field(user, 'phoneNumber', 'phone_number') || '—'}</span>
              {field(user, 'email') && <span>{field(user, 'email')}</span>}
              <button type="button" onClick={copyId} title={p.copyId} className="inline-flex items-center gap-1 font-mono text-xs text-slate-500 hover:text-white cursor-pointer">
                {userId.slice(0, 8)} <Copy className="h-3 w-3" aria-hidden /><span className="sr-only">{p.copyId}</span>
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className={cn('text-xs font-bold rounded-full border px-2.5 py-0.5', KYC_STYLE[kycStatus] ?? 'text-amber-300 bg-amber-500/10 border-amber-500/30')}>
                KYC · {t.common.status(kycStatus)}
              </span>
              <span className={cn('text-xs font-bold rounded-full border px-2.5 py-0.5', isActive ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' : 'text-rose-300 bg-rose-500/10 border-rose-500/30')}>
                {isActive ? p.active : p.disabled}
              </span>
              {accountType && (
                <span className="text-xs font-bold rounded-full border px-2.5 py-0.5 text-sky-300 bg-sky-500/10 border-sky-500/30">
                  {p.accountType[accountType] ?? accountType}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setManageTab('wallets')} className={cn(actionBtn, 'border-transparent bg-primary-500 hover:bg-primary-600 text-white')}>
            <Wallet className="h-4 w-4" aria-hidden /> {p.actions.manageWallets}
          </button>
          <button type="button" onClick={() => setManageTab('limits')} className={cn(actionBtn, 'border-white/15 text-slate-200 hover:bg-white/5')}>
            <Sliders className="h-4 w-4" aria-hidden /> {p.actions.manageLimits}
          </button>
          <button type="button" onClick={() => setConfirm('toggle')} className={cn(actionBtn, isActive ? 'border-amber-500/40 text-amber-200 hover:bg-amber-500/10' : 'border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10')}>
            <Power className="h-4 w-4" aria-hidden /> {isActive ? p.actions.disable : p.actions.enable}
          </button>
          <button type="button" onClick={() => setDeleting(true)} className={cn(actionBtn, 'border-rose-500/40 text-rose-300 hover:bg-rose-500/10')}>
            <Trash2 className="h-4 w-4" aria-hidden /> {p.actions.delete}
          </button>
        </div>
      </header>

      {/* Stats */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-white/5 bg-[#131B30]/70 p-4 min-w-0">
            <div className="text-xs text-slate-400">{label}</div>
            <div className="mt-1 text-xl font-bold text-white truncate">{value}</div>
          </div>
        ))}
      </section>

      {/* Tabs */}
      <div role="tablist" aria-label={name} className="flex flex-wrap gap-1 border-b border-white/10">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'h-11 px-4 text-sm border-b-2 -mb-px cursor-pointer',
              tab === id ? 'border-primary-500 text-white font-bold' : 'border-transparent text-slate-400 hover:text-white',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="flex flex-col xl:flex-row gap-5 items-start">
          <div className="flex-1 min-w-0 w-full space-y-5">
            <section className="space-y-3">
              <h2 className="text-base font-bold text-white">{p.wallets}</h2>
              {accounts.length === 0 ? (
                <p className="text-sm text-slate-400">{p.noWallets}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {accounts.map((acc, i) => {
                    const currency = field(acc, 'currency') || 'USD';
                    const status = (field(acc, 'status') || (acc.isActive === false ? 'inactive' : 'active')).toLowerCase();
                    const number = field(acc, 'accountNumber', 'account_number', 'nombaBankAccountNumber', 'nomba_bank_account_number');
                    return (
                      <div key={field(acc, 'id') || `${currency}-${i}`} className="rounded-2xl border border-white/5 bg-[#131B30]/70 p-4">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-slate-300">{currency}</span>
                          <span className={status === 'active' ? 'text-emerald-300' : 'text-amber-300'}>{t.common.status(status)}</span>
                        </div>
                        <div className="mt-2 text-xl font-bold text-white font-mono tabular-nums">
                          {formatCurrencyByLocale(Number(field(acc, 'balance')) || 0, currency)}
                        </div>
                        {number && <div className="mt-1 text-xs text-slate-500 font-mono">{p.accountNumber(number)}</div>}
                      </div>
                    );
                  })}
                </div>
              )}
              <ReprovisionFiatPanel userId={userId} kycApproved={kycStatus === 'approved'} />
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">{p.recentTx}</h2>
                <button type="button" onClick={() => setTab('transactions')} className="text-sm text-cyan-300 hover:text-white cursor-pointer">{p.seeAllTx}</button>
              </div>
              <TransactionsTable rows={txList(admin.userTxQuery.data)} compact />
            </section>
          </div>

          <aside className="w-full xl:w-[360px] shrink-0 space-y-4">
            <section className={card}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">{p.limits}</h2>
                <span className={cn('text-[11px] font-bold rounded-full px-2 py-0.5', hasOverride ? 'bg-violet-500/15 text-violet-300' : 'bg-white/5 text-slate-400')}>
                  {hasOverride ? p.limitsOverride : p.limitsTier}
                </span>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                {limitRows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <dt className="text-slate-400">{label}</dt>
                    <dd className="text-white font-mono">{value}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" onClick={() => setManageTab('limits')} className="mt-4 text-sm text-cyan-300 hover:text-white cursor-pointer">{p.actions.manageLimits} →</button>
            </section>

            <section className={card}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">{p.recentHistory}</h2>
                <button type="button" onClick={() => setTab('history')} className="text-sm text-cyan-300 hover:text-white cursor-pointer">{p.seeAllHistory}</button>
              </div>
              <div className="mt-3">
                {audit.isLoading ? <p className="text-sm text-slate-400">{p.loading}</p> : <HistoryList rows={audit.data ?? []} limit={5} />}
              </div>
            </section>
          </aside>
        </div>
      )}

      {tab === 'transactions' && <ProfileTransactions userId={userId} />}

      {tab === 'kyc' && (
        <section className={cn(card, 'max-w-2xl space-y-4')}>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-primary-400" aria-hidden />
            <div>
              <div className="text-xs text-slate-400">{p.kycStatus}</div>
              <div className="text-lg font-bold text-white">{t.common.status(kycStatus)}</div>
            </div>
          </div>
          <p className="text-sm text-slate-400">{p.kycHint}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => kyc.open(userId)} className={cn(actionBtn, 'border-transparent bg-primary-500 hover:bg-primary-600 text-white')}>
              <ShieldCheck className="h-4 w-4" aria-hidden /> {p.actions.reviewKyc}
            </button>
            <button type="button" onClick={() => setConfirm('resetKyc')} className={cn(actionBtn, 'border-amber-500/40 text-amber-200 hover:bg-amber-500/10')}>
              <RotateCcw className="h-4 w-4" aria-hidden /> {p.actions.resetKyc}
            </button>
          </div>
        </section>
      )}

      {tab === 'history' && (
        <section className={cn(card, 'space-y-3')}>
          {audit.isLoading ? <p className="text-sm text-slate-400">{p.loading}</p> : <HistoryList rows={audit.data ?? []} />}
          <p className="text-xs text-slate-500">{p.historyNote}</p>
        </section>
      )}

      {/* Management modal (balances, banking details, limits): same tools as before */}
      {manageTab && (
        <UserDetailModal
          key={manageTab}
          selectedUserId={userId}
          initialTab={manageTab}
          userDetailQuery={admin.userDetailQuery}
          userTxQuery={admin.userTxQuery}
          userLimitsQuery={admin.userLimitsQuery}
          customerAccountsQuery={admin.customerAccountsQuery}
          onClose={() => setManageTab(null)}
          onToggleUser={(v) => admin.toggleUser.mutate(v)}
          onChangeAccountType={(v) => admin.changeAccountType.mutate(v)}
          onResetKyc={(id) => admin.resetKyc.mutate(id)}
          onDeleteUser={() => {
            setManageTab(null);
            setDeleting(true);
          }}
          onUpdateLimitsOverride={(v) => admin.setLimits.mutate(v)}
          onClearLimitsOverride={() => admin.clearLimits.mutate()}
          onUpdateBalance={(currency, data) => admin.updateBalance.mutate({ currency, data })}
          onUpdateBanking={(currency, data) => admin.updateBanking.mutate({ currency, data })}
          onToggleAccountStatus={(currency, enabled) => admin.toggleAccountStatus.mutate({ currency, enabled })}
          isTogglePending={admin.toggleUser.isPending}
          isAccountTypePending={admin.changeAccountType.isPending}
          isResetKycPending={admin.resetKyc.isPending}
          isUpdateLimitsPending={admin.setLimits.isPending}
          isClearLimitsPending={admin.clearLimits.isPending}
          isUpdateBalancePending={admin.updateBalance.isPending}
          isUpdateBankingPending={admin.updateBanking.isPending}
          isToggleAccountStatusPending={admin.toggleAccountStatus.isPending}
        />
      )}

      <ConfirmModal
        open={confirm === 'toggle'}
        onClose={() => setConfirm(null)}
        onConfirm={() => admin.toggleUser.mutate({ id: userId, active: !isActive }, { onSettled: () => setConfirm(null) })}
        title={isActive ? p.confirm.disableTitle : p.confirm.enableTitle}
        description={isActive ? p.confirm.disableBody : p.confirm.enableBody}
        confirmText={isActive ? p.actions.disable : p.actions.enable}
        variant={isActive ? 'warning' : 'success'}
        isLoading={admin.toggleUser.isPending}
      />
      <ConfirmModal
        open={confirm === 'resetKyc'}
        onClose={() => setConfirm(null)}
        onConfirm={() => admin.resetKyc.mutate(userId, { onSettled: () => setConfirm(null) })}
        title={p.confirm.resetKycTitle}
        description={p.confirm.resetKycBody}
        confirmText={p.actions.resetKyc}
        variant="warning"
        isLoading={admin.resetKyc.isPending}
      />
      <DeleteUserModal
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={() => admin.deleteUser.mutate(userId)}
        user={{ id: userId, name, email: field(user, 'email') || undefined }}
        isLoading={admin.deleteUser.isPending}
      />
      <KycReviewModal {...kyc.modalProps(user)} />
    </div>
  );
}
