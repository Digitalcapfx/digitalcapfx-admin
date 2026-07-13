'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ChevronUp, ChevronDown, CheckCircle, AlertCircle, ExternalLink, ShieldAlert, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function KYCTab() {
  const queryClient = useQueryClient();

  // Rejection modal state
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Queries
  const pendingKycQuery = useQuery({
    queryKey: ['adminPendingKYC'],
    queryFn: () => adminService.getPendingKYC(),
  });

  // Mutations
  const approveKycMutation = useMutation({
    mutationFn: (id: string) => adminService.approveKYC(id),
    onSuccess: () => {
      toast.success('KYC manual verification approved!');
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
    onError: () => toast.error('Failed to approve KYC.')
  });

  const rejectKycMutation = useMutation({
    mutationFn: (payload: { id: string; reason: string }) => adminService.rejectKYC(payload.id, payload.reason),
    onSuccess: () => {
      toast.success('KYC verification rejected.');
      setRejectingId(null);
      setRejectionReason('');
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
    onError: () => toast.error('Failed to reject KYC.')
  });

  const releaseKycMutation = useMutation({
    mutationFn: (id: string) => adminService.releaseKYC(id),
    onSuccess: () => {
      toast.success('KYC manual lock released. Returning to automated provider mode.');
      queryClient.invalidateQueries({ queryKey: ['adminPendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
    onError: () => toast.error('Failed to release manual override lock.')
  });

  if (pendingKycQuery.isLoading) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-500 space-y-2 animate-pulse">
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin mx-auto" />
        <span>Loading pending verification pipelines...</span>
      </div>
    );
  }

  const kycList = pendingKycQuery.data?.success && Array.isArray(pendingKycQuery.data.data) ? pendingKycQuery.data.data : [];

  return (
    <div className="space-y-6">
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-bold text-base text-white">Pending Identity Verification Pipeline</h3>
        <p className="text-xs text-slate-400">Review users kyc requests and execute decisions</p>
      </div>

      {kycList.length === 0 ? (
        <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-500">
          <CheckCircle className="h-8 w-8 text-emerald-500/40 mx-auto mb-2" />
          <span>Identity verification queue cleared! No pending KYC requests.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {kycList.map((kyc: any) => (
            <div key={kyc.id} className="bg-[#0C1224] border border-white/5 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-sm text-white">{kyc.firstName} {kyc.lastName}</h4>
                  <span className="text-[10px] text-slate-550 font-mono block mt-0.5">{kyc.email} • {kyc.phone}</span>
                </div>
                <Badge variant="processing">{kyc.kycStatus?.toUpperCase()}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-white/[0.02] border border-white/5 p-3.5 rounded-xl">
                <div>
                  <span className="text-[9px] text-slate-550 block font-bold uppercase">Account Type</span>
                  <span className="font-semibold text-slate-300 capitalize">{kyc.accountType}</span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-550 block font-bold uppercase">Country</span>
                  <span className="font-semibold text-slate-300">{kyc.country}</span>
                </div>
              </div>

              {/* Submitted documents links */}
              {kyc.idDocumentUrl && (
                <div className="space-y-1.5 text-xs text-left">
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Verification Files</span>
                  <div className="flex flex-wrap gap-2">
                    <a 
                      href={kyc.idDocumentUrl} 
                      target="_blank" 
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-[10px] font-bold text-slate-300 hover:text-white transition"
                    >
                      <span>Identity Document</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex items-center justify-between border-t border-white/5 pt-4">
                <button 
                  onClick={() => releaseKycMutation.mutate(kyc.id)}
                  className="text-[10px] font-bold text-slate-400 hover:text-white hover:underline transition select-none cursor-pointer"
                >
                  Release manual lock
                </button>

                <div className="flex space-x-2">
                  <Button 
                    size="small" 
                    variant="destructive" 
                    onClick={() => setRejectingId(kyc.id)}
                  >
                    Reject
                  </Button>
                  <Button 
                    size="small" 
                    onClick={() => approveKycMutation.mutate(kyc.id)}
                  >
                    Approve
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REJECTION REASON MODAL */}
      {rejectingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#0C1224] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 text-left select-none">
            <div className="flex items-center space-x-2 text-red-400">
              <ShieldAlert className="h-5 w-5" />
              <h4 className="font-bold text-sm uppercase tracking-wider">Specify KYC Rejection Reason</h4>
            </div>

            <textarea 
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Identity passport document scan is blurry or expired..."
              rows={4}
              className="w-full bg-black/30 border border-white/10 rounded-[12px] px-4 py-3 text-xs text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 placeholder-slate-650"
            />

            <div className="flex justify-end space-x-2 pt-2">
              <Button 
                size="small" 
                variant="ghost" 
                onClick={() => { setRejectingId(null); setRejectionReason(''); }}
              >
                Cancel
              </Button>
              <Button 
                size="small" 
                variant="destructive"
                disabled={!rejectionReason.trim()}
                isLoading={rejectKycMutation.isPending}
                onClick={() => rejectKycMutation.mutate({
                  id: rejectingId,
                  reason: rejectionReason
                })}
              >
                Reject KYC File
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
