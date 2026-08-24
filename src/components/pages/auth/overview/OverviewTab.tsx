'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, CurrencyRatePayload } from '@/services/admin.service';
import { RefreshCw, Activity } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Modular Sub-components
import { OverviewMetrics } from './components/OverviewMetrics';
import { RecentKycQueue } from './components/RecentKycQueue';
import { CurrencyRatesWidget } from './components/CurrencyRatesWidget';
import { NombaReconciliationWidget } from './components/NombaReconciliationWidget';
import { KycReviewModal } from '@/components/shared/KycReviewModal';
import { CurrencyRateEditModal } from './components/CurrencyRateEditModal';

export default function OverviewTab() {
  const queryClient = useQueryClient();

  // Active Review & Edit State
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [editingCurrencyRate, setEditingCurrencyRate] = useState<any | null>(null);

  // Queries
  const statsQuery = useQuery({
    queryKey: ['adminStats'],
    queryFn: () => adminService.getStats(),
  });

  const pendingKycQuery = useQuery({
    queryKey: ['adminPendingKYC'],
    queryFn: () => adminService.getPendingKYC(),
  });

  const currencyRatesQuery = useQuery({
    queryKey: ['adminCurrencyRates'],
    queryFn: () => adminService.getCurrencyRates(),
  });

  const kycDetailQuery = useQuery({
    queryKey: ['adminKYCDetail', selectedUserId],
    queryFn: () => selectedUserId ? adminService.getKYCDetail(selectedUserId) : null,
    enabled: Boolean(selectedUserId),
  });

  // Mutations
  const setCurrencyRateMutation = useMutation({
    mutationFn: (payload: { currency: string; data: CurrencyRatePayload }) =>
      adminService.setCurrencyRate(payload.currency, payload.data),
    onSuccess: () => {
      toast.success('Base currency exchange rates updated!');
      setEditingCurrencyRate(null);
      queryClient.invalidateQueries({ queryKey: ['adminCurrencyRates'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to update currency rates.';
      toast.error(msg);
    }
  });

  const approveKycMutation = useMutation({
    mutationFn: (id: string) => adminService.approveKYC(id),
    onSuccess: () => {
      toast.success('KYC/KYB manual verification approved!');
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      queryClient.invalidateQueries({ queryKey: ['adminKYCDetail', selectedUserId] });
      setSelectedUserId(null);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to approve KYC.';
      toast.error(msg);
    }
  });

  const rejectKycMutation = useMutation({
    mutationFn: (payload: { id: string; reason: string }) => adminService.rejectKYC(payload.id, payload.reason),
    onSuccess: () => {
      toast.success('KYC verification rejected.');
      setSelectedUserId(null);
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to reject KYC.';
      toast.error(msg);
    }
  });

  // Data Resolvers
  const rawStatsData = statsQuery.data?.data || statsQuery.data || {};
  const stats = rawStatsData.stats || rawStatsData;
  const updatedAt = rawStatsData.updatedAt || rawStatsData.updated_at || null;

  const rawKycList = pendingKycQuery.data?.success && Array.isArray(pendingKycQuery.data.data) 
    ? pendingKycQuery.data.data 
    : Array.isArray(pendingKycQuery.data)
    ? pendingKycQuery.data
    : [];

  const rawRatesData = currencyRatesQuery.data?.data || currencyRatesQuery.data;
  const currentCurrencyRates: any[] = Array.isArray(rawRatesData) ? rawRatesData : [];

  const selectedUserFromList = rawKycList.find((k: any) => (k.id || k.userId || k.user_id) === selectedUserId);
  const detailData = kycDetailQuery.data?.data || kycDetailQuery.data || {};

  return (
    <div className="space-y-8 text-left font-sans">
      {/* Top Header & Refresh Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h3 className="font-satoshi font-black text-lg text-white flex items-center space-x-2">
            <Activity className="h-5 w-5 text-primary-400" />
            <span>Console Executive Dashboard</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Real-time platform overview, recent KYC verification queue, and daily exchange rate controls.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {updatedAt && (
            <span className="text-[10px] text-slate-500 font-mono hidden md:inline-block">
              Updated {new Date(updatedAt).toLocaleTimeString()}
            </span>
          )}

          <button
            onClick={() => {
              statsQuery.refetch();
              pendingKycQuery.refetch();
              currencyRatesQuery.refetch();
            }}
            disabled={statsQuery.isFetching || pendingKycQuery.isFetching || currencyRatesQuery.isFetching}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer select-none"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", (statsQuery.isFetching || pendingKycQuery.isFetching || currencyRatesQuery.isFetching) && "animate-spin text-primary-400")} />
            <span>Refresh Workspace</span>
          </button>
        </div>
      </div>

      {/* 1. Executive Metrics Overview (Flex Wrap) */}
      <OverviewMetrics stats={stats} />

      {/* 2. Nomba Treasury Reconciliation Audit */}
      <NombaReconciliationWidget />

      {/* 3. Operational Core Grid (KYC Queue & Exchange Rates) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <RecentKycQueue
          kycList={rawKycList}
          totalCount={rawKycList.length}
          isLoading={pendingKycQuery.isLoading}
          onReview={(id) => setSelectedUserId(id)}
          onApprove={(id) => approveKycMutation.mutate(id)}
          isApprovePending={approveKycMutation.isPending}
          selectedUserId={selectedUserId}
        />

        <CurrencyRatesWidget
          ratesList={currentCurrencyRates}
          isLoading={currencyRatesQuery.isLoading}
          onEditRate={(rate) => setEditingCurrencyRate(rate)}
        />
      </div>

      {/* 3. Reusable KycReviewModal */}
      <KycReviewModal
        selectedUserId={selectedUserId}
        detailData={detailData}
        selectedUserFromList={selectedUserFromList}
        isLoading={kycDetailQuery.isLoading}
        onClose={() => setSelectedUserId(null)}
        onApprove={(id) => approveKycMutation.mutate(id)}
        onReject={(payload) => rejectKycMutation.mutate(payload)}
        isApprovePending={approveKycMutation.isPending}
        isRejectPending={rejectKycMutation.isPending}
      />

      {/* 4. Reusable CurrencyRateEditModal */}
      <CurrencyRateEditModal
        currency={editingCurrencyRate?.currency || null}
        initialRate={editingCurrencyRate}
        onClose={() => setEditingCurrencyRate(null)}
        onSubmit={(payload) => setCurrencyRateMutation.mutate(payload)}
        isPending={setCurrencyRateMutation.isPending}
      />
    </div>
  );
}
