'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { useI18n } from '@/i18n/I18nProvider';
import { cn, formatCurrencyByLocale } from '@/lib/utils';
import { field, type ApiRecord } from '@/lib/apiRecord';

const STATUS_STYLE: Record<string, string> = {
  completed: 'text-emerald-300',
  success: 'text-emerald-300',
  confirmed: 'text-emerald-300',
  failed: 'text-rose-300',
  rejected: 'text-rose-300',
  reversed: 'text-violet-300',
};

export function txList(res: unknown): ApiRecord[] {
  const body = (res as ApiRecord | null)?.data ?? res;
  const list = (body as ApiRecord | null)?.transactions ?? body;
  return Array.isArray(list) ? (list as ApiRecord[]) : [];
}

export function TransactionsTable({ rows, compact = false }: { rows: ApiRecord[]; compact?: boolean }) {
  const { t, intlLocale } = useI18n();
  const p = t.users.profile;
  if (rows.length === 0) return <p className="text-sm text-slate-400 py-6 text-center">{p.noTx}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-[#0C1224] text-[11px] uppercase tracking-wider text-slate-400">
          <tr>
            <th scope="col" className="p-3">{p.col.date}</th>
            <th scope="col" className="p-3">{p.col.type}</th>
            <th scope="col" className="p-3 text-right">{p.col.amount}</th>
            {!compact && <th scope="col" className="p-3 text-right">{p.col.fee}</th>}
            <th scope="col" className="p-3">{p.col.status}</th>
            {!compact && <th scope="col" className="p-3">{p.col.reference}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((tx, i) => {
            const type = field(tx, 'type');
            const status = field(tx, 'status');
            const currency = field(tx, 'currency') || 'USD';
            const created = field(tx, 'createdAt', 'created_at');
            const description = field(tx, 'description');
            return (
              <tr key={field(tx, 'id') || i}>
                <td className="p-3 text-slate-300 whitespace-nowrap">{created ? new Date(created).toLocaleString(intlLocale) : '—'}</td>
                <td className="p-3">
                  <span className="font-bold text-white">{p.txTypes[type] ?? type}</span>
                  {description && <span className="block text-xs text-slate-400 truncate max-w-[260px]">{description}</span>}
                </td>
                <td className="p-3 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                  {formatCurrencyByLocale(Number(tx.amount) || 0, currency)}
                </td>
                {!compact && (
                  <td className="p-3 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                    {Number(tx.fee) ? formatCurrencyByLocale(Number(tx.fee), currency) : '—'}
                  </td>
                )}
                <td className={cn('p-3 font-bold text-xs', STATUS_STYLE[status] ?? 'text-amber-300')}>{t.common.status(status)}</td>
                {!compact && <td className="p-3 font-mono text-xs text-slate-400">{field(tx, 'reference') || '—'}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const TX_PAGE = 20;

export function ProfileTransactions({ userId }: { userId: string }) {
  const { t } = useI18n();
  const p = t.users.profile;
  const [page, setPage] = React.useState(1);
  const query = useQuery({
    queryKey: ['adminUserTransactions', userId, page, TX_PAGE],
    queryFn: () => adminService.getUserTransactions(userId, page, TX_PAGE),
  });
  const rows = txList(query.data);
  const total = Number(((query.data as ApiRecord | undefined)?.data as ApiRecord | undefined)?.total ?? 0);
  const hasNext = total ? page * TX_PAGE < total : rows.length === TX_PAGE;

  return (
    <div className="space-y-3">
      {query.isLoading ? <p className="text-sm text-slate-400 py-6 text-center">{p.loading}</p> : <TransactionsTable rows={rows} />}
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>{p.page(page)}{total ? ` · ${total}` : ''}</span>
        <div className="flex gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((x) => x - 1)} className="h-9 px-3 rounded-lg border border-white/15 text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">{p.prev}</button>
          <button type="button" disabled={!hasNext} onClick={() => setPage((x) => x + 1)} className="h-9 px-3 rounded-lg border border-white/15 text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">{p.next}</button>
        </div>
      </div>
    </div>
  );
}

/** Staff actions recorded against this customer (resource "user") and their KYC (resource "kyc"). */
export function useCustomerAudit(userId: string) {
  return useQuery({
    queryKey: ['adminUserAudit', userId],
    queryFn: async () => {
      // "accounts" covers balance, banking and status changes on the customer's
      // currency accounts, "momo" the review of their deposits and cash-outs. The
      // backend files both under the user id since migrations 000036 and 000037.
      const [user, kyc, accounts, momo] = await Promise.all([
        adminService.getResourceAuditLog({ resource: 'user', resourceId: userId, limit: 50 }),
        adminService.getResourceAuditLog({ resource: 'kyc', resourceId: userId, limit: 50 }),
        adminService.getResourceAuditLog({ resource: 'accounts', resourceId: userId, limit: 50 }),
        adminService.getResourceAuditLog({ resource: 'momo', resourceId: userId, limit: 50 }),
      ]);
      const logs = (res: unknown) => {
        const body = (res as ApiRecord | null)?.data ?? res;
        const l = (body as ApiRecord | null)?.logs;
        return Array.isArray(l) ? (l as ApiRecord[]) : [];
      };
      return [...logs(user), ...logs(kyc), ...logs(accounts), ...logs(momo)].sort((a, b) =>
        field(b, 'createdAt', 'created_at').localeCompare(field(a, 'createdAt', 'created_at')),
      );
    },
  });
}

/** Audit details arrive as base64-encoded JSON. */
function auditDetails(log: ApiRecord): ApiRecord {
  const raw = log.details;
  if (typeof raw !== 'string' || !raw) return {};
  try {
    const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return parsed && typeof parsed === 'object' ? (parsed as ApiRecord) : {};
  } catch {
    return {};
  }
}

type ProfileMessages = ReturnType<typeof useI18n>['t']['users']['profile'];

const asNumber = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

/** A short line for money entries: what changed, on which currency. */
function entrySummary(action: string, d: ApiRecord, p: ProfileMessages, intlLocale: string): string {
  const currency = typeof d.currency === 'string' ? d.currency : '';
  const fmt = (v: unknown) => {
    const n = asNumber(v);
    return n === null ? '' : new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 }).format(n);
  };
  const note = typeof d.note === 'string' && d.note ? ` · ${d.note}` : '';
  if (action === 'momo.deposit_confirm') {
    const charge = asNumber(d.charge) ? ` · ${p.momoCharge(fmt(d.charge))}` : '';
    return `${currency} ${fmt(d.credited)}${charge}`;
  }
  if (action === 'momo.deposit_reject') return `${currency} ${fmt(d.claimed)}${note}`;
  if (action === 'momo.withdrawal_complete') {
    const charge = asNumber(d.charge) ? ` · ${p.momoCharge(fmt(d.charge))}` : '';
    return `${currency} ${fmt(d.payout ?? d.amount)}${charge}`;
  }
  if (action === 'momo.withdrawal_reject') return `${currency} ${fmt(d.amount)} · ${p.momoRefunded}${note}`;
  if (action === 'account.balance' && typeof d.delta === 'number') {
    const amount = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2, signDisplay: 'always' }).format(d.delta);
    const reason = typeof d.reason === 'string' && d.reason ? ` · ${d.reason}` : '';
    return `${currency} ${amount}${reason}`;
  }
  if (action === 'account.status') {
    return `${currency} · ${d.status === 'active' ? p.active : p.disabled}`;
  }
  if (action === 'account.banking') {
    return Array.isArray(d.fields) && d.fields.length ? `${currency} · ${d.fields.join(', ')}` : currency;
  }
  return '';
}

export function HistoryList({ rows, limit }: { rows: ApiRecord[]; limit?: number }) {
  const { t, intlLocale } = useI18n();
  const p = t.users.profile;
  const shown = limit ? rows.slice(0, limit) : rows;
  if (shown.length === 0) return <p className="text-sm text-slate-400 py-4">{p.noHistory}</p>;
  return (
    <ol className="space-y-2.5">
      {shown.map((log, i) => {
        const action = field(log, 'action');
        const created = field(log, 'createdAt', 'created_at');
        const actor = field(log, 'staffName', 'staff_name', 'staffEmail', 'staff_email') || p.system;
        const summary = /^(account|momo)\./.test(action) ? entrySummary(action, auditDetails(log), p, intlLocale) : '';
        return (
          <li key={field(log, 'id') || i} className="flex gap-3 text-sm">
            <span className="text-slate-500 w-36 shrink-0 whitespace-nowrap">{created ? new Date(created).toLocaleString(intlLocale) : '—'}</span>
            <span className="min-w-0">
              <span className="text-slate-100">{p.auditActions[action] ?? action}</span>
              <span className="text-slate-400"> · {actor}</span>
              {summary && <span className="block text-xs text-slate-400 break-words">{summary}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
