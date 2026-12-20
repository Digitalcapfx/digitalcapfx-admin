'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { useT } from '@/i18n/I18nProvider';
import type { KycReviewModalProps } from './KycReviewModal';

type ApiError = { response?: { data?: { message?: string; error?: { message?: string } } } };
const apiMessage = (err: unknown, fallback: string) => {
  const data = (err as ApiError | null)?.response?.data;
  return data?.error?.message || data?.message || fallback;
};

/**
 * State, detail query and actions behind <KycReviewModal>, so any page can open
 * a customer's KYC file without re-wiring approve / reject / release / reset.
 */
export function useKycReview() {
  const queryClient = useQueryClient();
  const tt = useT().kyc.toast;
  const [userId, setUserId] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ['adminKYCDetail', userId],
    queryFn: () => (userId ? adminService.getKYCDetail(userId) : null),
    enabled: Boolean(userId),
  });

  const after = (message: string, close = true) => {
    toast.success(message);
    queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
    queryClient.invalidateQueries({ queryKey: ['adminKYCDetail'] });
    queryClient.invalidateQueries({ queryKey: ['adminUserDetail'] });
    queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    if (close) setUserId(null);
  };

  const approve = useMutation({
    mutationFn: (id: string) => adminService.approveKYC(id),
    onSuccess: () => after(tt.approved),
    onError: (err: unknown) => toast.error(apiMessage(err, tt.approveFailed)),
  });
  const reject = useMutation({
    mutationFn: (p: { id: string; reason: string }) => adminService.rejectKYC(p.id, p.reason),
    onSuccess: () => after(tt.rejected),
    onError: (err: unknown) => toast.error(apiMessage(err, tt.rejectFailed)),
  });
  const release = useMutation({
    mutationFn: (id: string) => adminService.releaseKYC(id),
    onSuccess: () => after(tt.released, false),
    onError: () => toast.error(tt.releaseFailed),
  });
  const reset = useMutation({
    mutationFn: (id: string) => adminService.resetUserKYC(id),
    onSuccess: () => after(tt.reset),
    onError: () => toast.error(tt.resetFailed),
  });

  /** Props for <KycReviewModal>; `fromList` is the customer row the caller already has. */
  const modalProps = (fromList: unknown): KycReviewModalProps => ({
    selectedUserId: userId,
    detailData: detailQuery.data?.data || detailQuery.data || {},
    selectedUserFromList: fromList,
    isLoading: detailQuery.isLoading,
    onClose: () => setUserId(null),
    onApprove: (id) => approve.mutate(id),
    onReject: (p) => reject.mutate(p),
    onReleaseManualLock: (id) => release.mutate(id),
    onResetUserKyc: (id) => reset.mutate(id),
    isApprovePending: approve.isPending,
    isRejectPending: reject.isPending,
  });

  return { userId, open: setUserId, close: () => setUserId(null), modalProps };
}
