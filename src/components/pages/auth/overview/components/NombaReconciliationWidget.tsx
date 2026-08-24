'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { formatCurrencyByLocale } from '@/lib/utils';
import { ShieldCheck, AlertTriangle, RefreshCw, Landmark } from 'lucide-react';
import { cn } from '@/lib/utils';

export function NombaReconciliationWidget() {
  const reconQuery = useQuery({
    queryKey: ['nombaReconciliation'],
    queryFn: () => adminService.getNombaReconciliation(),
    refetchInterval: 30000, // auto-refresh every 30 seconds
  });

  const rawData = reconQuery.data?.data || reconQuery.data || {};
  const merchantBal = rawData.merchant_balance ?? rawData.merchantBalance ?? 0;
  const ledgerBal = rawData.total_customer_ledger_balance ?? rawData.totalCustomerLedgerBalance ?? 0;
  const difference = rawData.difference ?? (merchantBal - ledgerBal);
  const isHealthy = difference === 0;

  return (
    <div className="bg-[#0C1224] border border-[#131B30] rounded-3xl p-5 shadow-xl space-y-4 text-left font-sans select-none">
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <h4 className="font-satoshi font-bold text-xs text-white tracking-wide">
              Nomba NGN Treasury Reconciliation
            </h4>
            <span className="text-[9.5px] text-slate-400 font-mono block">
              Parent Wallet vs Total Customer Ledger
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => reconQuery.refetch()}
            disabled={reconQuery.isFetching}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
            title="Recheck Nomba Treasury"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", reconQuery.isFetching && "animate-spin text-primary-400")} />
          </button>
        </div>
      </div>

      {reconQuery.isLoading ? (
        <div className="py-6 text-center text-xs text-slate-500 animate-pulse font-mono">
          Loading Treasury Audit...
        </div>
      ) : reconQuery.isError ? (
        <div className="py-4 text-center text-xs text-rose-400 font-semibold bg-rose-500/5 rounded-2xl border border-rose-500/10 p-3">
          Failed to fetch Nomba treasury status.
        </div>
      ) : (
        <div className="space-y-3">
          {/* Health Status Banner */}
          <div className={cn(
            "flex items-center justify-between p-3 rounded-2xl border text-xs font-semibold",
            isHealthy 
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              : "bg-amber-500/10 border-amber-500/20 text-amber-400"
          )}>
            <div className="flex items-center space-x-2">
              {isHealthy ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              )}
              <span>{isHealthy ? 'Treasury Balanced (Zero Drift)' : `Reconciliation Discrepancy Detected`}</span>
            </div>
            <span className="font-mono font-bold text-[10px] uppercase px-2 py-0.5 rounded bg-white/5 border border-white/5">
              {isHealthy ? 'BALANCED' : 'DRIFT FLAGGED'}
            </span>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 bg-black/20 border border-white/5 rounded-xl">
              <span className="text-[9px] text-slate-400 font-bold uppercase block font-mono">Nomba Parent Bal</span>
              <span className="font-mono text-xs font-bold text-white block mt-0.5">
                {formatCurrencyByLocale(merchantBal, 'NGN')}
              </span>
            </div>

            <div className="p-3 bg-black/20 border border-white/5 rounded-xl">
              <span className="text-[9px] text-slate-400 font-bold uppercase block font-mono">Customer Ledger</span>
              <span className="font-mono text-xs font-bold text-slate-200 block mt-0.5">
                {formatCurrencyByLocale(ledgerBal, 'NGN')}
              </span>
            </div>

            <div className="p-3 bg-black/20 border border-white/5 rounded-xl">
              <span className="text-[9px] text-slate-400 font-bold uppercase block font-mono">Drift Difference</span>
              <span className={cn(
                "font-mono text-xs font-bold block mt-0.5",
                isHealthy ? "text-emerald-400" : "text-rose-400"
              )}>
                {formatCurrencyByLocale(difference, 'NGN')}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default NombaReconciliationWidget;
