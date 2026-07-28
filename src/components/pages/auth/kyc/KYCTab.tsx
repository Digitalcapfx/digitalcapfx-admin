'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { toast } from 'sonner';

// Reusable Components
import { KycReviewModal } from '@/components/shared/KycReviewModal';
import { KycMetricsHeader } from './components/KycMetricsHeader';
import { KycFilterBar } from './components/KycFilterBar';
import { KycCardGrid } from './components/KycCardGrid';

export default function KYCTab() {
  const queryClient = useQueryClient();

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Active Review Detail Modal State
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Queries
  const pendingKycQuery = useQuery({
    queryKey: ['adminPendingKYC'],
    queryFn: () => adminService.getPendingKYC(),
  });

  const kycDetailQuery = useQuery({
    queryKey: ['adminKYCDetail', selectedUserId],
    queryFn: () => selectedUserId ? adminService.getKYCDetail(selectedUserId) : null,
    enabled: Boolean(selectedUserId),
  });

  // Mutations
  const approveKycMutation = useMutation({
    mutationFn: (id: string) => adminService.approveKYC(id),
    onSuccess: () => {
      toast.success('KYC/KYB manual verification approved successfully!');
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminKYCDetail', selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
      setSelectedUserId(null);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to approve KYC verification.';
      toast.error(msg);
    }
  });

  const rejectKycMutation = useMutation({
    mutationFn: (payload: { id: string; reason: string }) => adminService.rejectKYC(payload.id, payload.reason),
    onSuccess: () => {
      toast.success('KYC/KYB verification rejected.');
      setSelectedUserId(null);
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminKYCDetail'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to reject KYC.';
      toast.error(msg);
    }
  });

  const releaseKycMutation = useMutation({
    mutationFn: (id: string) => adminService.releaseKYC(id),
    onSuccess: () => {
      toast.success('KYC manual lock released. Returning to automated provider mode.');
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminKYCDetail', selectedUserId] });
    },
    onError: () => toast.error('Failed to release manual override lock.')
  });

  const resetKycMutation = useMutation({
    mutationFn: (id: string) => adminService.resetUserKYC(id),
    onSuccess: () => {
      toast.success('User KYC status reset to unverified.');
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminKYCDetail', selectedUserId] });
      setSelectedUserId(null);
    },
    onError: () => toast.error('Failed to reset user KYC status.')
  });

  const rawKycList = pendingKycQuery.data?.success && Array.isArray(pendingKycQuery.data.data) 
    ? pendingKycQuery.data.data 
    : Array.isArray(pendingKycQuery.data)
    ? pendingKycQuery.data
    : [];

  // Filter list by search term
  const filteredKycList = rawKycList.filter((kyc: any) => {
    const term = searchQuery.toLowerCase().trim();
    if (!term) return true;

    const firstName = kyc.firstName || kyc.first_name || '';
    const lastName = kyc.lastName || kyc.last_name || '';
    const companyName = kyc.companyName || kyc.company_name || '';
    const nameStr = `${firstName} ${lastName} ${companyName}`.toLowerCase();
    const emailStr = (kyc.email || '').toLowerCase();
    const phoneStr = (kyc.phone || kyc.phoneNumber || kyc.phone_number || '').toLowerCase();

    return nameStr.includes(term) || emailStr.includes(term) || phoneStr.includes(term);
  });

  const selectedUserFromList = rawKycList.find((k: any) => k.id === selectedUserId || k.userId === selectedUserId || k.user_id === selectedUserId);
  const detailData = kycDetailQuery.data?.data || kycDetailQuery.data || {};

  return (
    <div className="space-y-6 text-left font-sans">
      {/* 1. Metrics & Title Header */}
      <KycMetricsHeader
        totalPending={rawKycList.length}
        onRefresh={() => pendingKycQuery.refetch()}
        isFetching={pendingKycQuery.isFetching}
      />

      {/* 2. Filter & Search Bar */}
      <KycFilterBar
        searchQuery={searchQuery}
        onSearchChange={(q) => setSearchQuery(q)}
      />

      {/* 3. KYC Applications Grid */}
      <KycCardGrid
        kycList={filteredKycList}
        isLoading={pendingKycQuery.isLoading}
        onReview={(id) => setSelectedUserId(id)}
        onApprove={(id) => approveKycMutation.mutate(id)}
        isApprovePending={approveKycMutation.isPending}
        selectedUserId={selectedUserId}
        searchQuery={searchQuery}
      />

      {/* 4. Shared Detailed Review Modal */}
      <KycReviewModal
        selectedUserId={selectedUserId}
        detailData={detailData}
        selectedUserFromList={selectedUserFromList}
        isLoading={kycDetailQuery.isLoading}
        onClose={() => setSelectedUserId(null)}
        onApprove={(id) => approveKycMutation.mutate(id)}
        onReject={(payload) => rejectKycMutation.mutate(payload)}
        onReleaseManualLock={(id) => releaseKycMutation.mutate(id)}
        onResetUserKyc={(id) => resetKycMutation.mutate(id)}
        isApprovePending={approveKycMutation.isPending}
        isRejectPending={rejectKycMutation.isPending}
      />
    </div>
  );
}
