'use client';

import React from 'react';
import { 
  Users, 
  CheckCircle, 
  AlertCircle, 
  UserCheck, 
  XCircle, 
  TrendingUp, 
  DollarSign, 
  UserPlus, 
  UsersRound,
  ShieldAlert,
  ShieldCheck,
  UserX,
  LucideIcon
} from 'lucide-react';
import { cn, formatCurrencyByLocale } from '@/lib/utils';

interface MetricItem {
  title: string;
  value: string;
  icon: LucideIcon;
  color: string;
  badgeColor: string;
  iconColor: string;
  urgent?: boolean;
}

interface OverviewMetricsProps {
  stats: Record<string, any>;
}

export function OverviewMetrics({ stats }: OverviewMetricsProps) {
  const pendingKycCount = stats.pendingKyc ?? stats.pending_kyc ?? 0;
  const activeUsers = stats.activeUsers ?? stats.active_users ?? 0;
  const approvedKyc = stats.approvedKyc ?? stats.approved_kyc ?? 0;
  const totalUsers = stats.totalUsers ?? stats.total_users ?? 0;
  const disabledUsers = stats.disabledUsers ?? stats.disabled_users ?? 0;
  const rejectedKyc = stats.rejectedKyc ?? stats.rejected_kyc ?? 0;
  const activeStaff = stats.activeStaff ?? stats.active_staff ?? 0;
  const totalStaff = stats.totalStaff ?? stats.total_staff ?? 0;
  const txCount30d = stats.txCount30d ?? stats.tx_count_30d ?? 0;
  const txVolume30d = stats.txVolume30d ?? stats.tx_volume_30d ?? 0;
  const newUsers7d = stats.newUsers7d ?? stats.new_users_7d ?? 0;
  const newUsers30d = stats.newUsers30d ?? stats.new_users_30d ?? 0;

  const statCards: MetricItem[] = [
    {
      title: 'Pending KYC Reviews',
      value: Number(pendingKycCount).toLocaleString(),
      icon: AlertCircle,
      color: 'text-amber-400',
      badgeColor: pendingKycCount > 0 ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 animate-pulse' : 'bg-slate-500/10 border-slate-500/20 text-slate-400',
      iconColor: 'text-amber-500/10',
      urgent: pendingKycCount > 0,
    },
    {
      title: 'Active User Accounts',
      value: Number(activeUsers).toLocaleString(),
      icon: CheckCircle,
      color: 'text-emerald-400',
      badgeColor: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      iconColor: 'text-emerald-500/10',
    },
    {
      title: 'Approved KYC Files',
      value: Number(approvedKyc).toLocaleString(),
      icon: ShieldCheck,
      color: 'text-emerald-400',
      badgeColor: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      iconColor: 'text-emerald-500/10',
    },
    {
      title: 'Total Platform Users',
      value: Number(totalUsers).toLocaleString(),
      icon: Users,
      color: 'text-white',
      badgeColor: 'bg-primary-500/10 border-primary-500/20 text-primary-400',
      iconColor: 'text-primary-500/10',
    },
    {
      title: 'New Users (7d)',
      value: Number(newUsers7d).toLocaleString(),
      icon: UserPlus,
      color: 'text-blue-400',
      badgeColor: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
      iconColor: 'text-blue-500/10',
    },
    {
      title: 'New Users (30d)',
      value: Number(newUsers30d).toLocaleString(),
      icon: UserPlus,
      color: 'text-indigo-400',
      badgeColor: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
      iconColor: 'text-indigo-500/10',
    },
    {
      title: 'Tx Count (30d)',
      value: Number(txCount30d).toLocaleString(),
      icon: TrendingUp,
      color: 'text-purple-400',
      badgeColor: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
      iconColor: 'text-purple-500/10',
    },
    {
      title: 'Tx Volume (30d)',
      value: formatCurrencyByLocale(txVolume30d, 'USD'),
      icon: DollarSign,
      color: 'text-purple-300',
      badgeColor: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
      iconColor: 'text-purple-500/10',
    },
    {
      title: 'Active Staff Nodes',
      value: Number(activeStaff).toLocaleString(),
      icon: UserCheck,
      color: 'text-cyan-400',
      badgeColor: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
      iconColor: 'text-cyan-500/10',
    },
    {
      title: 'Total Staff Accounts',
      value: Number(totalStaff).toLocaleString(),
      icon: UsersRound,
      color: 'text-cyan-300',
      badgeColor: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400',
      iconColor: 'text-cyan-500/10',
    },
    {
      title: 'Disabled Accounts',
      value: Number(disabledUsers).toLocaleString(),
      icon: UserX,
      color: 'text-slate-400',
      badgeColor: disabledUsers > 0 ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-slate-500/10 border-slate-500/20 text-slate-400',
      iconColor: 'text-slate-500/10',
    },
    {
      title: 'Rejected KYC Files',
      value: Number(rejectedKyc).toLocaleString(),
      icon: ShieldAlert,
      color: 'text-rose-400',
      badgeColor: rejectedKyc > 0 ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-slate-500/10 border-slate-500/20 text-slate-400',
      iconColor: 'text-rose-500/10',
    },
  ];

  return (
    <div className="flex flex-wrap gap-4 font-sans">
      {statCards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={cn(
              "flex-1 min-w-[210px] bg-[#0C1224] border rounded-3xl p-5 shadow-xl relative overflow-hidden transition duration-200 group text-left",
              card.urgent ? "border-amber-500/40 bg-amber-500/[0.03]" : "border-white/5 hover:border-white/10"
            )}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                {card.title}
              </span>
              <span className={cn("text-[9px] font-extrabold px-2 py-0.5 rounded-full border font-mono tracking-wider", card.badgeColor)}>
                {card.urgent ? 'PENDING' : 'LIVE'}
              </span>
            </div>

            <div className="flex items-baseline space-x-2">
              <span className={cn("text-2xl font-black font-satoshi", card.color)}>
                {card.value}
              </span>
            </div>

            <Icon className={cn("absolute right-4 bottom-4 h-10 w-10 pointer-events-none transition-transform group-hover:scale-110", card.iconColor)} />
          </div>
        );
      })}
    </div>
  );
}
