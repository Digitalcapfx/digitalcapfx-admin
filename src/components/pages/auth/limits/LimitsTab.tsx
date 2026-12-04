'use client';

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, LimitsPayload } from '@/services/admin.service';
import { toast } from 'sonner';
import { useT } from '@/i18n/I18nProvider';

// Modular Components
import { LimitsHeader } from './components/LimitsHeader';
import { TierLimitCard } from './components/TierLimitCard';

export default function LimitsTab() {
  const queryClient = useQueryClient();
  const l = useT().limits;

  // Queries
  const limitsQuery = useQuery({
    queryKey: ['adminLimits'],
    queryFn: () => adminService.getLimits(),
  });

  // Mutations
  const updateLimitsMutation = useMutation({
    mutationFn: (payload: { tier: string; limits: LimitsPayload }) => adminService.updateLimits(payload.tier, payload.limits),
    onSuccess: (_, variables) => {
      toast.success(l.updated(variables.tier.toUpperCase()));
      queryClient.invalidateQueries({ queryKey: ['adminLimits'] });
    },
    onError: () => toast.error(l.updateFailed)
  });

  if (limitsQuery.isLoading) {
    return (
      <div className="py-24 text-center text-slate-400 animate-pulse text-xs font-sans">
        {l.loading}
      </div>
    );
  }

  const limitsResponse = limitsQuery.data?.data || limitsQuery.data || {};
  const tiersList = limitsResponse.tiers || (Array.isArray(limitsResponse) ? limitsResponse : []);

  return (
    <div className="space-y-6 text-left font-sans">
      {/* 1. Page Title Header */}
      <LimitsHeader />

      {/* 2. Tier Limits Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tiersList.map((limitDetails: any) => (
          <TierLimitCard
            key={limitDetails.tier}
            limitDetails={limitDetails}
            onSaveLimits={(payload) => updateLimitsMutation.mutate(payload)}
            isSaving={updateLimitsMutation.isPending}
          />
        ))}
      </div>
    </div>
  );
}
