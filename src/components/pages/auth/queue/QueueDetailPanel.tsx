'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { useI18n } from '@/i18n/I18nProvider';
import { NumberInput } from '@/components/ui/NumberInput';
import { cn, formatCurrencyByLocale } from '@/lib/utils';
import { field, formatWait, type QueueItem } from './queueItems';

interface QueueDetailPanelProps {
  item: QueueItem;
  onClose: () => void;
  /** Called after the item was handled, so the parent can drop the selection. */
  onHandled: () => void;
  onOpenKyc: (userId: string) => void;
}

type ApiError = { response?: { data?: { message?: string; error?: { message?: string } } } };

export function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as ApiError | null)?.response?.data;
  return data?.error?.message || data?.message || fallback;
}

export function QueueDetailPanel({ item, onClose, onHandled, onOpenKyc }: QueueDetailPanelProps) {
  const { t, locale, intlLocale } = useI18n();
  const q = t.queue;
  const d = q.detail;
  const queryClient = useQueryClient();
  const raw = item.raw;
  const currency = item.currency || 'XOF';
  const amount = item.amount ?? 0;

  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [note, setNote] = useState('');
  const [credited, setCredited] = useState(item.kind === 'deposit' ? String(amount) : '');
  const [charge, setCharge] = useState('0');

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['momoAdminDeposits'] });
    queryClient.invalidateQueries({ queryKey: ['momoAdminWithdrawals'] });
    queryClient.invalidateQueries({ queryKey: ['adminStats'] });
  };
  const handlers = (message: string) => ({
    onSuccess: () => {
      toast.success(message);
      refresh();
      onHandled();
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, q.toast.failed)),
  });

  const confirmDeposit = useMutation({
    mutationFn: () => adminService.confirmMomoDeposit(item.id, { credited_amount: creditedValue, note: note || undefined }),
    ...handlers(q.toast.depositConfirmed),
  });
  const rejectDeposit = useMutation({
    mutationFn: () => adminService.rejectMomoDeposit(item.id, { note: rejectNote || undefined }),
    ...handlers(q.toast.depositRejected),
  });
  const completeWithdrawal = useMutation({
    mutationFn: () => adminService.completeMomoWithdrawal(item.id, { charge: chargeValue, note: note || undefined }),
    ...handlers(q.toast.withdrawalCompleted),
  });
  const rejectWithdrawal = useMutation({
    mutationFn: () => adminService.rejectMomoWithdrawal(item.id, { note: rejectNote || undefined }),
    ...handlers(q.toast.withdrawalRejected),
  });

  const creditedValue = parseFloat(credited);
  const isCreditedValid = Number.isFinite(creditedValue) && creditedValue > 0;
  const chargeValue = parseFloat(charge);
  const isChargeValid = Number.isFinite(chargeValue) && chargeValue >= 0 && chargeValue <= amount;
  const busy = confirmDeposit.isPending || rejectDeposit.isPending || completeWithdrawal.isPending || rejectWithdrawal.isPending;

  const money = (v: number, c = currency) => formatCurrencyByLocale(v, c);
  const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleString(intlLocale) : null;

  const fields: Array<[string, React.ReactNode]> = [];
  if (item.kind === 'deposit') {
    fields.push([d.customer, item.customerName]);
    fields.push([d.provider, field(raw, 'provider') || '—']);
    fields.push([d.reference, field(raw, 'reference') || '—']);
    fields.push([d.sender, field(raw, 'sender_phone', 'senderPhone') || '—']);
  } else if (item.kind === 'withdrawal') {
    fields.push([d.customer, item.customerName]);
    fields.push([d.provider, field(raw, 'provider') || '—']);
    fields.push([d.recipient, field(raw, 'recipient_phone', 'recipientPhone') || '—']);
  } else if (item.kind === 'kyc') {
    fields.push([d.phone, field(raw, 'phone_number', 'phoneNumber') || '—']);
    fields.push([d.email, field(raw, 'email') || '—']);
    fields.push([d.kycStatus, t.common.status(field(raw, 'kyc_status', 'kycStatus') || 'pending')]);
  }
  if (dateStr) fields.push([d.submittedAt, dateStr]);
  const customerId = item.kind === 'kyc' ? item.id : field(raw, 'userId', 'user_id');

  const inputCls =
    'w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-primary-500/70';

  return (
    <aside
      aria-label={d.label}
      className="bg-[#0C1224] border border-white/10 rounded-2xl p-5 space-y-4 xl:sticky xl:top-0"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className={cn(
              'text-xs font-bold',
              item.priority === 'late' ? 'text-rose-300' : item.priority === 'urgent' ? 'text-amber-300' : 'text-sky-300',
            )}
          >
            {q.kind[item.kind]} · {q.priority[item.priority]}
          </div>
          <h2 className="mt-1 text-xl font-bold text-white truncate">
            {item.amount !== null ? money(item.amount) : item.customerName}
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {item.waitMinutes !== null && (
            <span className="text-xs text-slate-300 bg-white/5 rounded-full px-2.5 py-1">
              {d.since(formatWait(item.waitMinutes, locale === 'fr' ? 'j' : 'd'))}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={d.close}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {fields.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          {fields.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="mt-0.5 text-white break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {item.treasury && (
        <div className="space-y-3">
          <dl className="grid grid-cols-1 gap-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-400">{d.wallet}</dt><dd className="text-white font-mono">{money(item.treasury.wallet)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-400">{d.ledger}</dt><dd className="text-white font-mono">{money(item.treasury.ledger)}</dd></div>
            <div className="flex justify-between gap-3 border-t border-white/10 pt-2"><dt className="text-slate-300 font-bold">{d.difference}</dt><dd className="text-amber-300 font-mono font-bold">{money(item.treasury.difference)}</dd></div>
          </dl>
          <p className="text-xs text-slate-400">{d.treasuryHint}</p>
          <Link href="/" className="block text-center text-sm font-bold text-cyan-300 hover:text-white">
            {d.openOverview} →
          </Link>
        </div>
      )}

      {item.kind === 'kyc' && (
        <button
          type="button"
          onClick={() => onOpenKyc(item.id)}
          className="w-full h-11 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-sm font-bold cursor-pointer"
        >
          {d.openKyc}
        </button>
      )}

      {(item.kind === 'deposit' || item.kind === 'withdrawal') && !rejecting && (
        <div className="space-y-3">
          {item.kind === 'deposit' && (
            <>
              <div className="flex gap-2 items-start rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-px" aria-hidden />
                <span>{d.checkRef}</span>
              </div>
              <NumberInput
                label={d.creditedAmount(currency)}
                value={credited}
                onChange={setCredited}
                error={credited !== '' && !isCreditedValid ? d.creditedInvalid : undefined}
              />
            </>
          )}
          {item.kind === 'withdrawal' && (
            <>
              <NumberInput
                label={d.charge(currency)}
                value={charge}
                onChange={setCharge}
                error={!isChargeValid ? d.chargeTooHigh : undefined}
              />
              {isChargeValid && (
                <p className="text-sm text-emerald-300 font-bold">{d.payout(money(amount - chargeValue))}</p>
              )}
            </>
          )}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-400">{d.note}</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={d.notePlaceholder} className={inputCls} />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || (item.kind === 'deposit' ? !isCreditedValid : !isChargeValid)}
              onClick={() => (item.kind === 'deposit' ? confirmDeposit.mutate() : completeWithdrawal.mutate())}
              className="flex-[1.4] h-11 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {item.kind === 'deposit' ? d.confirmDeposit : d.completeWithdrawal}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setRejecting(true)}
              className="flex-1 h-11 rounded-xl border border-rose-500/50 text-rose-300 hover:bg-rose-500/10 text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {item.kind === 'deposit' ? d.rejectDeposit : d.rejectWithdrawal}
            </button>
          </div>
        </div>
      )}

      {customerId && (
        <Link href={`/users/${customerId}`} className="block text-center text-sm font-bold text-cyan-300 hover:text-white">
          {d.openProfile} →
        </Link>
      )}

      {(item.kind === 'deposit' || item.kind === 'withdrawal') && rejecting && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (item.kind === 'deposit') rejectDeposit.mutate();
            else rejectWithdrawal.mutate();
          }}
        >
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-400">{d.rejectNote}</span>
            <input
              autoFocus
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder={d.rejectNotePlaceholder}
              className={inputCls}
            />
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-[1.4] h-11 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
            >
              {d.confirmReject}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setRejecting(false)}
              className="flex-1 h-11 rounded-xl border border-white/15 text-slate-200 hover:bg-white/5 text-sm font-bold cursor-pointer"
            >
              {d.cancel}
            </button>
          </div>
        </form>
      )}
    </aside>
  );
}
