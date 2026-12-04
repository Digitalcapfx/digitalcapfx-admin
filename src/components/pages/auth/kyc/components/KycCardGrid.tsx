'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { Loader2, CheckCircle, Eye, SearchX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/I18nProvider';

interface KycCardGridProps {
  kycList: any[];
  isLoading: boolean;
  onReview: (userId: string) => void;
  onApprove: (userId: string) => void;
  isApprovePending: boolean;
  selectedUserId: string | null;
  searchQuery?: string;
}

export function KycCardGrid({
  kycList,
  isLoading,
  onReview,
  onApprove,
  isApprovePending,
  selectedUserId,
  searchQuery = ''
}: KycCardGridProps) {
  const t = useT();
  const g = t.kyc.grid;
  const [approvingItem, setApprovingItem] = useState<{ id: string; name: string } | null>(null);

  if (isLoading) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-400 space-y-3 animate-pulse font-sans">
        <Loader2 className="h-8 w-8 text-primary-400 animate-spin mx-auto" />
        <span>{g.loading}</span>
      </div>
    );
  }

  if (kycList.length === 0) {
    const isSearching = Boolean(searchQuery && searchQuery.trim());

    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs space-y-2.5 font-sans">
        {isSearching ? (
          <>
            <SearchX className="h-8 w-8 text-slate-500 mx-auto" />
            <span className="block font-semibold text-slate-300 text-sm">
              {g.noMatch(searchQuery)}
            </span>
            <span className="block text-[11px] text-slate-500 font-mono">
              {g.noMatchHint}
            </span>
          </>
        ) : (
          <>
            <CheckCircle className="h-8 w-8 text-emerald-500/40 mx-auto" />
            <span className="block font-semibold text-slate-400">
              {g.allDone}
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-left font-sans">
        {kycList.map((kyc: any) => {
          const userIdVal = kyc.id || kyc.userId || kyc.user_id;

          const kycStatus = t.common.status(kyc.kycStatus || kyc.kyc_status || 'submitted').toUpperCase();
          
          const firstName = kyc.firstName || kyc.first_name || '';
          const lastName = kyc.lastName || kyc.last_name || '';
          const companyName = kyc.companyName || kyc.company_name || '';
          const nameStr = [firstName, lastName].filter(Boolean).join(' ') || companyName || g.fallbackName;

          // Filter out empty or N/A values so ONLY available information is displayed
          const availableDetails = [
            kyc.email,
            kyc.phone_number || kyc.phoneNumber || kyc.phone,
            kyc.country || kyc.nationality
          ].filter((val): val is string => Boolean(val && typeof val === 'string' && val.trim() && val.toUpperCase() !== 'N/A'));

          return (
            <div key={userIdVal} className="bg-[#0C1224] border border-white/5 rounded-3xl p-5 shadow-xl space-y-4 flex flex-col justify-between hover:border-white/10 transition">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-bold text-sm text-white">{nameStr}</h4>
                  <span className="text-[9px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono uppercase tracking-wider shrink-0">
                    {kycStatus}
                  </span>
                </div>

                {availableDetails.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                    {availableDetails.map((info, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && <span className="text-slate-600">•</span>}
                        <span>{info}</span>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() => onReview(userIdVal)}
                  className="w-full text-xs font-bold rounded-xl h-9"
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                >
                  {g.review}
                </Button>

                <Button
                  size="small"
                  onClick={() => setApprovingItem({ id: userIdVal, name: nameStr })}
                  isLoading={isApprovePending && selectedUserId === userIdVal}
                  className="text-xs font-bold rounded-xl h-9 px-4 shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  {g.approve}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {approvingItem && (
        <ConfirmModal
          open={Boolean(approvingItem)}
          onClose={() => setApprovingItem(null)}
          onConfirm={() => {
            onApprove(approvingItem.id);
            setApprovingItem(null);
          }}
          title={g.approveTitle}
          description={g.approveDesc(approvingItem.name)}
          variant="success"
          confirmText={g.approveConfirm}
          isLoading={isApprovePending && selectedUserId === approvingItem.id}
        />
      )}
    </>
  );
}
