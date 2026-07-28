'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Shield, ArrowRight, Loader2, CheckCircle, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RecentKycQueueProps {
  kycList: any[];
  totalCount: number;
  isLoading: boolean;
  onReview: (userId: string) => void;
  onApprove: (userId: string) => void;
  isApprovePending: boolean;
  selectedUserId: string | null;
}

export function RecentKycQueue({
  kycList,
  totalCount,
  isLoading,
  onReview,
  onApprove,
  isApprovePending,
  selectedUserId
}: RecentKycQueueProps) {
  const recentList = kycList.slice(0, 10);

  return (
    <div className="lg:col-span-7 bg-[#0C1224] border border-white/5 rounded-3xl p-6 shadow-2xl space-y-5 text-left">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h4 className="font-bold text-sm text-white">Pending KYC Verification Requests</h4>
              <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono">
                Recent 10
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Recent customer submissions awaiting admin verification</p>
          </div>
        </div>

        <Link
          href="/kyc"
          className="text-xs font-bold text-primary-400 hover:text-primary-300 hover:underline flex items-center space-x-1 transition"
        >
          <span>View Hub ({totalCount})</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400 space-y-2 animate-pulse">
          <Loader2 className="h-6 w-6 text-primary-400 animate-spin mx-auto" />
          <span>Fetching pending verification queue...</span>
        </div>
      ) : recentList.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 space-y-2">
          <CheckCircle className="h-8 w-8 text-emerald-500/40 mx-auto" />
          <span className="block font-semibold text-slate-400">All customer KYC applications are fully processed!</span>
        </div>
      ) : (
        <div className="space-y-3">
          {recentList.map((kyc: any) => {
            const userIdVal = kyc.id || kyc.userId || kyc.user_id;
            const rawAccountType = kyc.accountType || kyc.account_type;
            const hasAccountType = Boolean(rawAccountType && String(rawAccountType).trim());
            const isBizAccount = hasAccountType && String(rawAccountType).toLowerCase() === 'business';

            // Resolve name
            const firstName = kyc.firstName || kyc.first_name || '';
            const lastName = kyc.lastName || kyc.last_name || '';
            const companyName = kyc.companyName || kyc.company_name || '';
            const nameStr = [firstName, lastName].filter(Boolean).join(' ') || companyName || 'User Account';

            // Filter out empty or N/A values so ONLY available information is displayed
            const availableDetails = [
              kyc.email,
              kyc.phone_number || kyc.phoneNumber || kyc.phone,
              kyc.country || kyc.nationality
            ].filter((val): val is string => Boolean(val && typeof val === 'string' && val.trim() && val.toUpperCase() !== 'N/A'));

            return (
              <div
                key={userIdVal}
                className="p-4 bg-black/30 border border-white/5 hover:border-white/10 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-xs text-white">{nameStr}</span>
                    {hasAccountType && (
                      <span className={cn(
                        "text-[8px] font-extrabold uppercase px-2 py-0.2 rounded-full border font-mono tracking-wider",
                        isBizAccount ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-primary-500/10 border-primary-500/20 text-primary-400"
                      )}>
                        {isBizAccount ? 'BUSINESS' : 'INDIVIDUAL'}
                      </span>
                    )}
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

                <div className="flex items-center space-x-2 shrink-0">
                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() => onReview(userIdVal)}
                    className="text-xs font-bold rounded-xl h-8 px-3"
                    leftIcon={<Eye className="h-3 w-3" />}
                  >
                    Review
                  </Button>

                  <Button
                    size="small"
                    onClick={() => onApprove(userIdVal)}
                    isLoading={isApprovePending && selectedUserId === userIdVal}
                    className="text-xs font-bold rounded-xl h-8 px-3"
                  >
                    Approve
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
