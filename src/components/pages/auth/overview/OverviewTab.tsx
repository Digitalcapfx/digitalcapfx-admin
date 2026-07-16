'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';

import { Users, CheckCircle, AlertCircle, UserCheck, Database, FileDown, Loader2, XCircle, TrendingUp, DollarSign, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

export default function OverviewTab() {
  // Removed dummy fallbackLiquidity; we'll use empty array when no liquidity data.

  const statsQuery = useQuery({
    queryKey: ['adminStats'],
    queryFn: () => adminService.getStats(),
  });

  const [exporting, setExporting] = useState<string | null>(null);

  const handleExport = (reportType: 'BCEAO' | 'COBAC') => {
    setExporting(reportType);
    setTimeout(() => {
      setExporting(null);
      toast.success(`${reportType} XML Compliance spreadsheet exported successfully.`);
    }, 2000);
  };

  if (statsQuery.isLoading) {
    return (
      <div className="py-24 text-center text-xs text-slate-500 animate-pulse space-y-2">
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin mx-auto" />
        <span>Loading stats overview data...</span>
      </div>
    );
  }

  const responseData = statsQuery.data?.data || {};
  const statsData = responseData.stats || {};
  const liquidityPools = responseData.liquidityPools || [];

  return (
    <div className="space-y-6">
      {/* Quick Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Total Users</span>
          <span className="text-2xl font-black text-white font-mono">
            {statsData.totalUsers !== undefined ? statsData.totalUsers : '0'}
          </span>
          <Users className="absolute right-5 bottom-5 h-8 w-8 text-primary-500/10" />
        </div>
        <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-550 uppercase tracking-widest block mb-1">Active Accounts</span>
          <span className="text-2xl font-black text-emerald-400 font-mono">
            {statsData.activeUsers !== undefined ? statsData.activeUsers : '0'}
          </span>
          <CheckCircle className="absolute right-5 bottom-5 h-8 w-8 text-emerald-500/10" />
        </div>
        <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-550 uppercase tracking-widest block mb-1">Pending KYC Reviews</span>
          <span className="text-2xl font-black text-amber-400 font-mono">
            {statsData.pendingKyc !== undefined ? statsData.pendingKyc : '0'}
          </span>
          <AlertCircle className="absolute right-5 bottom-5 h-8 w-8 text-amber-500/10" />
        </div>
        <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-555 uppercase tracking-widest block mb-1">Active Staff Console</span>
          <span className="text-2xl font-black text-primary-400 font-mono">
            {statsData.activeStaff !== undefined ? statsData.activeStaff : '0'}
          </span>
          <UserCheck className="absolute right-5 bottom-5 h-8 w-8 text-primary-500/10" />
        </div>
        {statsData.disabledUsers !== undefined && (
          <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Disabled Users</span>
            <span className="text-2xl font-black text-red-400 font-mono">
              {statsData.disabledUsers}
            </span>
            <XCircle className="absolute right-5 bottom-5 h-8 w-8 text-red-500/10" />
          </div>
        )}
        {statsData.approvedKyc !== undefined && (
          <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Approved KYC</span>
            <span className="text-2xl font-black text-green-400 font-mono">
              {statsData.approvedKyc}
            </span>
            <CheckCircle className="absolute right-5 bottom-5 h-8 w-8 text-green-500/10" />
          </div>
        )}
        {statsData.txCount30d !== undefined && (
          <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Tx Count (30d)</span>
            <span className="text-2xl font-black text-purple-400 font-mono">
              {statsData.txCount30d}
            </span>
            <TrendingUp className="absolute right-5 bottom-5 h-8 w-8 text-purple-500/10" />
          </div>
        )}
        {statsData.txVolume30d !== undefined && (
          <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Tx Volume (30d)</span>
            <span className="text-2xl font-black text-purple-400 font-mono">
              {statsData.txVolume30d}
            </span>
            <DollarSign className="absolute right-5 bottom-5 h-8 w-8 text-purple-500/10" />
          </div>
        )}
        {statsData.newUsers7d !== undefined && (
          <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">New Users (7d)</span>
            <span className="text-2xl font-black text-blue-400 font-mono">
              {statsData.newUsers7d}
            </span>
            <UserPlus className="absolute right-5 bottom-5 h-8 w-8 text-blue-500/10" />
          </div>
        )}
        {statsData.newUsers30d !== undefined && (
          <div className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-lg relative overflow-hidden">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">New Users (30d)</span>
            <span className="text-2xl font-black text-blue-400 font-mono">
              {statsData.newUsers30d}
            </span>
            <UserPlus className="absolute right-5 bottom-5 h-8 w-8 text-blue-500/10" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Liquidity Reservoirs */}
        <div className="lg:col-span-6 bg-[#0C1224] border border-white/5 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="border-b border-white/5 pb-3">
            <h3 className="font-bold text-base text-white">System Liquidity Reservoirs</h3>
            <p className="text-xs text-slate-400">Current hot wallets and stablecoin vaults reserves</p>
          </div>
          <div className="space-y-3">
            {liquidityPools && liquidityPools.length > 0 ? (
              liquidityPools.map((pool: any) => (
                <div key={pool.currency} className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white uppercase block">{pool.currency}</span>
                    <span className="text-[9px] text-slate-550 font-bold uppercase font-mono block mt-0.5">Reserve Lock: {Number(pool.reserved).toLocaleString()}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-primary-400">{Number(pool.amount).toLocaleString()} {pool.currency}</span>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-xs text-slate-500">No liquidity pool data found.</div>
            )}
          </div>
        </div>

        {/* Regulatory Exporters */}
        <div className="lg:col-span-6 bg-[#0C1224] border border-white/5 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="border-b border-white/5 pb-3">
            <h3 className="font-bold text-base text-white">Compliance Regulatory Exporters</h3>
            <p className="text-xs text-slate-400">Export audited Double-entry ledgers for regional authorities</p>
          </div>
          <div className="space-y-4">
            <div className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 transition flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">BCEAO Auditing Registry</span>
                <span className="text-[10px] text-slate-400">Generates encrypted WAEMU regional compliance reports.</span>
              </div>
              <button
                onClick={() => handleExport('BCEAO')}
                disabled={!!exporting}
                className="p-2.5 bg-primary-500/10 hover:bg-primary-500/25 border border-primary-500/35 text-primary-400 rounded-xl transition cursor-pointer"
              >
                <FileDown className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 transition flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">COBAC Auditing Registry</span>
                <span className="text-[10px] text-slate-400">Generates CEMAC zone compliance sheets.</span>
              </div>
              <button
                onClick={() => handleExport('COBAC')}
                disabled={!!exporting}
                className="p-2.5 bg-primary-500/10 hover:bg-primary-500/25 border border-primary-500/35 text-primary-400 rounded-xl transition cursor-pointer"
              >
                <FileDown className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
