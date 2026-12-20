'use client';

import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Landmark, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/utils';

type Outcome = 'ok' | 'already' | 'skipped' | 'error';

/** Maps the backend's per-currency status ("provisioned", "skipped: …", "error: …"). */
function classify(status: string): { outcome: Outcome; reason: string } {
  const s = status.trim();
  if (s === 'provisioned') return { outcome: 'ok', reason: '' };
  if (s === 'already provisioned') return { outcome: 'already', reason: '' };
  const [head, ...rest] = s.split(':');
  const reason = rest.join(':').trim() || s;
  if (head === 'skipped') return { outcome: 'skipped', reason };
  return { outcome: 'error', reason: head === 'error' ? reason : s };
}

const OUTCOME_STYLE: Record<Outcome, string> = {
  ok: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  already: 'text-slate-300 border-white/10 bg-white/5',
  skipped: 'text-amber-200 border-amber-500/30 bg-amber-500/10',
  error: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
};

interface ReprovisionFiatPanelProps {
  userId: string;
  kycApproved: boolean;
}

export function ReprovisionFiatPanel({ userId, kycApproved }: ReprovisionFiatPanelProps) {
  const { t } = useI18n();
  const r = t.users.detail.reprovision;
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => adminService.reprovisionFiat(userId),
    onSuccess: (res) => {
      const results = toResults(res);
      const failed = results.filter((x) => x.outcome === 'error').length;
      if (failed) toast.error(r.toastPartial(failed));
      else toast.success(r.toastDone);
      queryClient.invalidateQueries({ queryKey: ['adminCustomerAccounts', userId] });
      queryClient.invalidateQueries({ queryKey: ['adminUserDetail'] });
    },
    onError: (err: unknown) => {
      const data = (err as { response?: { data?: { error?: { message?: string } } } } | null)?.response?.data;
      toast.error(data?.error?.message || r.toastFailed);
    },
  });

  const results = mutation.data ? toResults(mutation.data) : null;

  const label = (outcome: Outcome, reason: string) =>
    outcome === 'ok' ? r.provisioned : outcome === 'already' ? r.already : outcome === 'skipped' ? r.skipped(reason) : r.error(reason);

  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Landmark className="h-4 w-4 mt-0.5 text-primary-400 shrink-0" aria-hidden />
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-white">{r.title}</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{r.hint}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={!kycApproved || mutation.isPending}
          title={kycApproved ? undefined : r.needsKyc}
          className="h-10 px-3.5 inline-flex items-center gap-2 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
        >
          {mutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
          {mutation.isPending ? r.running : r.button}
        </button>
      </div>

      {!kycApproved && <p className="text-[11px] text-amber-300">{r.needsKyc}</p>}

      {results && (
        <div aria-live="polite" className="space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{r.resultTitle}</span>
          {results.length === 0 ? (
            <p className="text-xs text-slate-400">{r.noAccounts}</p>
          ) : (
            <ul className="space-y-1.5">
              {results.map(({ currency, outcome, reason }) => (
                <li key={currency} className={cn('flex items-start gap-3 rounded-lg border px-3 py-2 text-xs', OUTCOME_STYLE[outcome])}>
                  <span className="font-mono font-bold w-10 shrink-0">{currency}</span>
                  <span className="break-words">{label(outcome, reason)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function toResults(res: unknown): Array<{ currency: string; outcome: Outcome; reason: string }> {
  const body = res as { data?: unknown } | null;
  const map = (body && typeof body === 'object' && 'data' in body ? body.data : body) as Record<string, unknown> | null;
  if (!map || typeof map !== 'object') return [];
  return Object.entries(map)
    .filter(([, v]) => typeof v === 'string')
    .map(([currency, v]) => ({ currency: currency.toUpperCase(), ...classify(v as string) }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}
