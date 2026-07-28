'use client';

import React from 'react';
import { Shield, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KycMetricsHeaderProps {
  totalPending: number;
  onRefresh: () => void;
  isFetching: boolean;
}

export function KycMetricsHeader({
  totalPending,
  onRefresh,
  isFetching
}: KycMetricsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4 text-left font-sans">
      <div>
        <div className="flex items-center space-x-2.5">
          <h3 className="font-satoshi font-black text-lg text-white flex items-center space-x-2">
            <Shield className="h-5 w-5 text-primary-400" />
            <span>KYC & KYB Verification Pipeline</span>
          </h3>

          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold font-mono">
            {totalPending} Pending
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Review customer intake requirements, documents, and manage verification approvals.
        </p>
      </div>

      <button
        onClick={onRefresh}
        disabled={isFetching}
        className="inline-flex items-center space-x-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer select-none shrink-0"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-primary-400")} />
        <span>Refresh Queue</span>
      </button>
    </div>
  );
}
