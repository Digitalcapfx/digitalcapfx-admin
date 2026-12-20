'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Search, Inbox } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { useI18n } from '@/i18n/I18nProvider';
import { cn, formatCurrencyByLocale } from '@/lib/utils';
import { KycReviewModal } from '@/components/shared/KycReviewModal';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { buildQueue, field, formatWait, unwrapList, type ApiRecord, type QueueItem, type QueueKind } from './queueItems';
import { QueueDetailPanel, apiErrorMessage } from './QueueDetailPanel';

const REFRESH_MS = 30_000;
const FILTERS: Array<'all' | QueueKind> = ['all', 'withdrawal', 'deposit', 'kyc', 'treasury'];

const PRIORITY_STYLE = {
  late: { dot: 'bg-rose-500', text: 'text-rose-300' },
  urgent: { dot: 'bg-amber-500', text: 'text-amber-300' },
  normal: { dot: 'bg-primary-500', text: 'text-sky-300' },
} as const;

export default function WorkQueue() {
  const { t, locale } = useI18n();
  const q = t.queue;
  const queryClient = useQueryClient();
  const dayUnit = locale === 'fr' ? 'j' : 'd';

  const [filter, setFilter] = useState<'all' | QueueKind>('all');
  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [kycUserId, setKycUserId] = useState<string | null>(null);
  // Re-render every minute so waiting times stay current between refetches.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const live = { refetchInterval: REFRESH_MS, refetchOnWindowFocus: true };
  const depositsQuery = useQuery({
    queryKey: ['momoAdminDeposits', 'pending'],
    queryFn: () => adminService.getMomoDeposits({ status: 'pending', per_page: 100 }),
    ...live,
  });
  const withdrawalsQuery = useQuery({
    queryKey: ['momoAdminWithdrawals', 'pending'],
    queryFn: () => adminService.getMomoWithdrawals({ status: 'pending', per_page: 100 }),
    ...live,
  });
  const kycQuery = useQuery({
    queryKey: ['adminPendingKYC'],
    queryFn: () => adminService.getPendingKYC(),
    ...live,
  });
  // Treasury is optional: a server without Nomba answers 503, which is not a queue error.
  const reconQuery = useQuery({
    queryKey: ['nombaReconciliation'],
    queryFn: () => adminService.getNombaReconciliation(),
    retry: false,
    refetchInterval: REFRESH_MS * 4,
  });

  const items = useMemo(
    () =>
      buildQueue(
        {
          deposits: unwrapList(depositsQuery.data),
          withdrawals: unwrapList(withdrawalsQuery.data),
          kyc: unwrapList(kycQuery.data),
          recon: ((reconQuery.data as ApiRecord | undefined)?.data as ApiRecord | undefined) ?? null,
        },
        { customerId: q.customerId, ref: q.ref, system: q.system, nombaRecon: q.nombaRecon, kycManual: q.kycManual },
        now,
      ),
    [depositsQuery.data, withdrawalsQuery.data, kycQuery.data, reconQuery.data, q, now],
  );

  const counts = useMemo(() => {
    const c: Record<'all' | QueueKind, number> = { all: items.length, withdrawal: 0, deposit: 0, kyc: 0, treasury: 0 };
    for (const it of items) c[it.kind] += 1;
    return c;
  }, [items]);

  const term = search.trim().toLowerCase();
  const visible = items.filter(
    (it) => (filter === 'all' || it.kind === filter) && (!term || it.searchText.includes(term) || it.customerName.toLowerCase().includes(term)),
  );

  // Items handled elsewhere (or gone after a refetch) simply stop matching.
  const selected = items.find((it) => it.key === selectedKey) ?? null;
  const checkedItems = items.filter((it) => checked.has(it.key));

  const lateCount = items.filter((it) => it.priority === 'late').length;
  const momoItems = items.filter((it) => it.kind === 'deposit' || it.kind === 'withdrawal');
  const amountByCurrency = momoItems.reduce<Record<string, number>>((acc, it) => {
    acc[it.currency || 'XOF'] = (acc[it.currency || 'XOF'] || 0) + (it.amount || 0);
    return acc;
  }, {});
  const amountLines = Object.entries(amountByCurrency).map(([c, v]) => formatCurrencyByLocale(v, c));
  const oldest = momoItems.reduce<number | null>((m, it) => (it.waitMinutes !== null && (m === null || it.waitMinutes > m) ? it.waitMinutes : m), null);

  const failedSources = [
    kycQuery.isError && q.sources.kyc,
    depositsQuery.isError && q.sources.deposits,
    withdrawalsQuery.isError && q.sources.withdrawals,
  ].filter(Boolean) as string[];
  const isLoading = depositsQuery.isLoading || withdrawalsQuery.isLoading || kycQuery.isLoading;
  const isFetching = depositsQuery.isFetching || withdrawalsQuery.isFetching || kycQuery.isFetching || reconQuery.isFetching;

  const refetchAll = () => {
    depositsQuery.refetch();
    withdrawalsQuery.refetch();
    kycQuery.refetch();
    reconQuery.refetch();
  };

  // Bulk: only MoMo deposits can be confirmed together, each with its declared amount.
  const checkedDeposits = checkedItems.filter((it) => it.kind === 'deposit');
  const checkedOther = checkedItems.length - checkedDeposits.length;
  const bulkTotals = Object.entries(
    checkedDeposits.reduce<Record<string, number>>((acc, it) => {
      acc[it.currency || 'XOF'] = (acc[it.currency || 'XOF'] || 0) + (it.amount || 0);
      return acc;
    }, {}),
  )
    .map(([c, v]) => formatCurrencyByLocale(v, c))
    .join(' + ');

  const bulkConfirm = useMutation({
    mutationFn: async (deposits: QueueItem[]) => {
      const results = await Promise.allSettled(
        deposits.map((it) => adminService.confirmMomoDeposit(it.id, { credited_amount: it.amount || 0 })),
      );
      return {
        ok: results.filter((r) => r.status === 'fulfilled').length,
        failed: results.filter((r) => r.status === 'rejected') as PromiseRejectedResult[],
      };
    },
    onSuccess: ({ ok, failed }) => {
      if (failed.length) toast.error(`${q.bulk.done(ok, failed.length)} ${apiErrorMessage(failed[0].reason, '')}`.trim());
      else toast.success(q.bulk.done(ok, 0));
      setBulkOpen(false);
      setChecked(new Set());
      queryClient.invalidateQueries({ queryKey: ['momoAdminDeposits'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
  });

  const toggleChecked = (key: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const allVisibleChecked = visible.length > 0 && visible.every((it) => checked.has(it.key));
  const toggleAllVisible = () =>
    setChecked((prev) => {
      const next = new Set(prev);
      for (const it of visible) {
        if (allVisibleChecked) next.delete(it.key);
        else next.add(it.key);
      }
      return next;
    });

  // KYC review reuses the KYC hub's modal and actions.
  const kycDetailQuery = useQuery({
    queryKey: ['adminKYCDetail', kycUserId],
    queryFn: () => (kycUserId ? adminService.getKYCDetail(kycUserId) : null),
    enabled: Boolean(kycUserId),
  });
  const tt = t.kyc.toast;
  const afterKyc = (message: string, close = true) => {
    toast.success(message);
    queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
    queryClient.invalidateQueries({ queryKey: ['adminKYCDetail'] });
    queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    if (close) setKycUserId(null);
  };
  const approveKyc = useMutation({
    mutationFn: (id: string) => adminService.approveKYC(id),
    onSuccess: () => afterKyc(tt.approved),
    onError: (err: unknown) => toast.error(apiErrorMessage(err, tt.approveFailed)),
  });
  const rejectKyc = useMutation({
    mutationFn: (p: { id: string; reason: string }) => adminService.rejectKYC(p.id, p.reason),
    onSuccess: () => afterKyc(tt.rejected),
    onError: (err: unknown) => toast.error(apiErrorMessage(err, tt.rejectFailed)),
  });
  const releaseKyc = useMutation({
    mutationFn: (id: string) => adminService.releaseKYC(id),
    onSuccess: () => afterKyc(tt.released, false),
    onError: () => toast.error(tt.releaseFailed),
  });
  const resetKyc = useMutation({
    mutationFn: (id: string) => adminService.resetUserKYC(id),
    onSuccess: () => afterKyc(tt.reset),
    onError: () => toast.error(tt.resetFailed),
  });
  const kycFromList = unwrapList(kycQuery.data).find((k) => field(k, 'id', 'user_id', 'userId') === kycUserId);

  const kpis = [
    { label: q.kpi.pending, value: String(items.length), hint: q.kpi.pendingHint(lateCount), alert: false },
    { label: q.kpi.late, value: String(lateCount), hint: q.kpi.lateHint, alert: lateCount > 0 },
    { label: q.kpi.amount, value: amountLines[0] ?? '—', hint: amountLines.slice(1).join(' · ') || q.kpi.amountHint, alert: false },
    { label: q.kpi.oldest, value: formatWait(oldest, dayUnit), hint: q.kpi.oldestHint, alert: false },
  ];

  return (
    <div className="space-y-6 text-left font-sans select-text">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{q.title}</h1>
          <p className="mt-1 text-sm text-slate-400">{q.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 h-11 min-w-[260px] bg-[#0C1224] border border-white/10 rounded-xl px-3 focus-within:border-primary-500/70">
            <Search className="h-4 w-4 text-slate-400" aria-hidden />
            <span className="sr-only">{q.searchLabel}</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={q.searchPlaceholder}
              className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={refetchAll}
            title={q.autoRefresh}
            className="h-11 px-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0C1224] text-sm font-bold text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} aria-hidden />
            {q.refresh}
          </button>
        </div>
      </header>

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={cn(
              'rounded-2xl border p-4',
              k.alert ? 'border-rose-500/40 bg-rose-500/10' : 'border-white/5 bg-[#131B30]/70',
            )}
          >
            <div className={cn('text-xs', k.alert ? 'text-rose-200' : 'text-slate-400')}>{k.label}</div>
            <div className="mt-1 text-2xl font-bold text-white truncate">{k.value}</div>
            <div className={cn('mt-0.5 text-xs truncate', k.alert ? 'text-rose-200' : 'text-slate-400')}>{k.hint}</div>
          </div>
        ))}
      </section>

      <div role="group" aria-label={q.filters.label} className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'h-9 px-3.5 rounded-full text-sm transition cursor-pointer',
              filter === f ? 'bg-white text-[#050816] font-bold' : 'border border-white/15 text-slate-300 hover:text-white',
            )}
          >
            {q.filters[f]} · {counts[f]}
          </button>
        ))}
      </div>

      {failedSources.length > 0 && (
        <div role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {q.partialError(failedSources.join(', '))}
        </div>
      )}

      <div className="flex flex-col xl:flex-row gap-5 items-start">
        <div className="flex-1 min-w-0 w-full space-y-2">
          {checkedItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary-500/40 bg-primary-500/10 px-3 py-2 text-sm">
              <span className="font-bold text-white">{q.bulk.selected(checkedItems.length)}</span>
              {checkedDeposits.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="h-9 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold cursor-pointer"
                >
                  {q.bulk.confirmDeposits(checkedDeposits.length)}
                </button>
              )}
              <button
                type="button"
                onClick={() => setChecked(new Set())}
                className="h-9 px-3 rounded-lg border border-white/15 text-slate-200 text-xs font-bold hover:bg-white/5 cursor-pointer"
              >
                {q.bulk.clear}
              </button>
              {checkedOther > 0 && <span className="text-xs text-slate-400">{q.bulk.onlyDeposits}</span>}
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#0C1224] text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th scope="col" className="p-3 w-10">
                    <input
                      type="checkbox"
                      aria-label={q.selectAll}
                      checked={allVisibleChecked}
                      onChange={toggleAllVisible}
                      className="h-4 w-4 accent-primary-500 cursor-pointer"
                    />
                  </th>
                  <th scope="col" className="p-3">{q.col.priority}</th>
                  <th scope="col" className="p-3">{q.col.type}</th>
                  <th scope="col" className="p-3">{q.col.customer}</th>
                  <th scope="col" className="p-3 text-right">{q.col.amount}</th>
                  <th scope="col" className="p-3">{q.col.waiting}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">{q.loading}</td>
                  </tr>
                ) : visible.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-400">
                      <Inbox className="h-7 w-7 mx-auto mb-2 text-slate-500" aria-hidden />
                      {items.length === 0 ? q.empty : q.noMatch}
                    </td>
                  </tr>
                ) : (
                  visible.map((it) => {
                    const ps = PRIORITY_STYLE[it.priority];
                    const isSelected = it.key === selectedKey;
                    return (
                      <tr
                        key={it.key}
                        onClick={() => setSelectedKey(it.key)}
                        className={cn(
                          'cursor-pointer transition hover:bg-primary-500/5',
                          isSelected && 'bg-primary-500/10 outline outline-2 -outline-offset-2 outline-primary-500',
                        )}
                      >
                        <td className="p-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={q.selectRow}
                            checked={checked.has(it.key)}
                            onChange={() => toggleChecked(it.key)}
                            className="h-4 w-4 accent-primary-500 cursor-pointer"
                          />
                        </td>
                        <td className="p-3">
                          <span className={cn('inline-flex items-center gap-2 text-xs font-bold', ps.text)}>
                            <span className={cn('h-2 w-2 rounded-full', ps.dot)} aria-hidden />
                            {q.priority[it.priority]}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedKey(it.key);
                            }}
                            className="text-left font-bold text-white hover:underline cursor-pointer"
                          >
                            {q.kind[it.kind]}
                          </button>
                          <span className="block text-xs text-slate-400">{it.subtitle}</span>
                        </td>
                        <td className="p-3">
                          <span className="block text-slate-100">{it.customerName}</span>
                          <span className="block text-xs text-slate-400">{it.customerSub}</span>
                        </td>
                        <td className={cn('p-3 text-right font-mono tabular-nums', it.kind === 'treasury' ? 'text-amber-300' : 'text-slate-100')}>
                          {it.amount !== null ? formatCurrencyByLocale(it.amount, it.currency || 'XOF') : '—'}
                        </td>
                        <td className={cn('p-3', it.priority === 'late' && it.waitMinutes !== null ? 'text-rose-300' : 'text-slate-300')}>
                          {formatWait(it.waitMinutes, dayUnit)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">{q.autoRefresh}</p>
        </div>

        <div className="w-full xl:w-[380px] shrink-0">
          {selected ? (
            <QueueDetailPanel
              key={selected.key}
              item={selected}
              onClose={() => setSelectedKey(null)}
              onHandled={() => setSelectedKey(null)}
              onOpenKyc={(id) => setKycUserId(id)}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
              {q.detail.placeholder}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onConfirm={() => bulkConfirm.mutate(checkedDeposits)}
        title={q.bulk.modalTitle}
        description={q.bulk.modalBody(checkedDeposits.length, bulkTotals)}
        confirmText={q.bulk.confirmDeposits(checkedDeposits.length)}
        variant="success"
        isLoading={bulkConfirm.isPending}
      />

      <KycReviewModal
        selectedUserId={kycUserId}
        detailData={kycDetailQuery.data?.data || kycDetailQuery.data || {}}
        selectedUserFromList={kycFromList}
        isLoading={kycDetailQuery.isLoading}
        onClose={() => setKycUserId(null)}
        onApprove={(id) => approveKyc.mutate(id)}
        onReject={(p) => rejectKyc.mutate(p)}
        onReleaseManualLock={(id) => releaseKyc.mutate(id)}
        onResetUserKyc={(id) => resetKyc.mutate(id)}
        isApprovePending={approveKyc.isPending}
        isRejectPending={rejectKyc.isPending}
      />
    </div>
  );
}
