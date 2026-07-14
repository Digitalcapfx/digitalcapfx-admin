'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, LimitsPayload } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { toast } from 'sonner';

export default function LimitsTab() {
  const queryClient = useQueryClient();

  // Limits form states
  const [editingTier, setEditingTier] = useState<string | null>(null);
  const [limitDailyWithdrawal, setLimitDailyWithdrawal] = useState('');
  const [limitMaxTx, setLimitMaxTx] = useState('');
  const [limitMaxBalance, setLimitMaxBalance] = useState('');

  // Queries
  const limitsQuery = useQuery({
    queryKey: ['adminLimits'],
    queryFn: () => adminService.getLimits(),
  });

  // Mutations
  const updateLimitsMutation = useMutation({
    mutationFn: (payload: { tier: string; limits: LimitsPayload }) => adminService.updateLimits(payload.tier, payload.limits),
    onSuccess: () => {
      toast.success('Limits updated successfully.');
      setEditingTier(null);
      queryClient.invalidateQueries({ queryKey: ['adminLimits'] });
    },
    onError: () => toast.error('Failed to update tier limits.')
  });

  if (limitsQuery.isLoading) {
    return (
      <div className="py-24 text-center text-slate-500 animate-pulse text-xs">
        Loading platform constraints limits...
      </div>
    );
  }

  const limitsResponse = limitsQuery.data?.data || {};
  const tiersList = limitsResponse.tiers || [];

  return (
    <div className="space-y-6">
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-bold text-base text-white">Tier Limitations thresholds Configuration</h3>
        <p className="text-xs text-slate-400">Configure daily limits, maximum balance caps, and single transaction constraints for accounts tiers</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tiersList.map((limitDetails: any) => {
          const tier = limitDetails.tier;
          const isEditing = editingTier === tier;
          return (
            <div key={tier} className="bg-[#0C1224] border border-white/5 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <h4 className="font-bold text-sm text-white capitalize">{tier} Tier</h4>
                {!isEditing && (
                  <button 
                    onClick={() => {
                      setEditingTier(tier);
                      setLimitDailyWithdrawal(String(limitDetails.dailyWithdrawalUsd || 0));
                      setLimitMaxTx(String(limitDetails.perTransactionUsd || 0));
                      setLimitMaxBalance(String(limitDetails.maxHoldingBalanceUsd || 0));
                    }}
                    className="text-[10px] font-bold text-primary-400 hover:text-primary-350 hover:underline cursor-pointer"
                  >
                    Edit Limits
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-4">
                  <Input 
                    label="Daily Withdrawal Limit" 
                    type="number" 
                    value={limitDailyWithdrawal}
                    onChange={(e) => setLimitDailyWithdrawal(e.target.value)}
                  />
                  <Input 
                    label="Maximum Single Tx Size" 
                    type="number" 
                    value={limitMaxTx}
                    onChange={(e) => setLimitMaxTx(e.target.value)}
                  />
                  <Input 
                    label="Maximum Account Balance" 
                    type="number" 
                    value={limitMaxBalance}
                    onChange={(e) => setLimitMaxBalance(e.target.value)}
                  />

                  <div className="flex items-center justify-end space-x-2 pt-2">
                    <Button 
                      size="small" 
                      variant="ghost" 
                      onClick={() => setEditingTier(null)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      size="small" 
                      isLoading={updateLimitsMutation.isPending}
                      onClick={() => updateLimitsMutation.mutate({
                        tier,
                        limits: {
                          dailyWithdrawalUsd: Number(limitDailyWithdrawal),
                          perTransactionUsd: Number(limitMaxTx),
                          maxHoldingBalanceUsd: Number(limitMaxBalance),
                        }
                      })}
                    >
                      Save Limits
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5 text-xs">
                  <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                    <span className="text-slate-450">Daily Withdrawal Cap</span>
                    <span className="font-mono font-bold text-white">${Number(limitDetails.dailyWithdrawalUsd || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-white/[0.02]">
                    <span className="text-slate-450">Single Transaction size Max</span>
                    <span className="font-mono font-bold text-white">${Number(limitDetails.perTransactionUsd || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-slate-450">Account Balance Cap</span>
                    <span className="font-mono font-bold text-white">${Number(limitDetails.maxHoldingBalanceUsd || 0).toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
