'use client';

import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/i18n/I18nProvider';

interface UserTableProps {
  usersList: any[];
  total: number;
  page: number;
  isLoading: boolean;
  onPageChange: (newPage: number) => void;
  onSelectUser: (userId: string) => void;
}

export function UserTable({
  usersList,
  total,
  page,
  isLoading,
  onPageChange,
  onSelectUser,
}: UserTableProps) {
  const { t, intlLocale } = useI18n();
  const tb = t.users.table;
  if (isLoading) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-500 animate-pulse font-sans">
        {tb.loading}
      </div>
    );
  }

  if (usersList.length === 0) {
    return (
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-12 text-center text-xs text-slate-500 font-sans">
        {tb.empty}
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans text-left">
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.01] text-slate-400 uppercase font-bold text-[9px] tracking-wider select-none font-mono">
                <th className="px-6 py-4">{tb.name}</th>
                <th className="px-6 py-4">{tb.contact}</th>
                <th className="px-6 py-4">{tb.role}</th>
                <th className="px-6 py-4">{tb.wallets}</th>
                <th className="px-6 py-4">{tb.kyc}</th>
                <th className="px-6 py-4">{tb.status}</th>
                <th className="px-6 py-4">{tb.joined}</th>
                <th className="px-6 py-4 text-right">{tb.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {usersList.map((user: any) => {
                const firstName = user.firstName || user.first_name || '';
                const lastName = user.lastName || user.last_name || '';
                const fullName = [firstName, lastName].filter(Boolean).join(' ') || tb.fallbackName;

                const email = user.email;
                const phone = user.phoneNumber || user.phone_number || user.phone;

                const role = user.role || 'user';
                const accountCount = user.accountCount !== undefined ? user.accountCount : user.account_count;

                const kycStatus = user.kycStatus || user.kyc_status || 'pending';
                const isActive = user.isActive !== undefined ? user.isActive : user.is_active;

                const createdAt = user.createdAt || user.created_at;

                return (
                  <tr key={user.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="px-6 py-4 font-bold text-white">{fullName}</td>
                    
                    <td className="px-6 py-4 font-mono text-slate-400">
                      {email && <div className="text-white">{email}</div>}
                      {phone && <div className="text-[10px] text-slate-450">{phone}</div>}
                    </td>

                    <td className="px-6 py-4 font-semibold text-slate-400 capitalize">{role}</td>

                    <td className="px-6 py-4 font-mono text-slate-300">
                      {accountCount !== undefined ? tb.walletCount(accountCount) : t.common.notAvailable}
                    </td>

                    <td className="px-6 py-4">
                      <Badge variant={kycStatus === 'approved' ? 'verified' : kycStatus === 'rejected' ? 'rejected' : ['submitted', 'under_review', 'processing'].includes(String(kycStatus).toLowerCase()) ? 'processing' : 'pending'}>
                        {t.common.status(kycStatus)}
                      </Badge>
                    </td>

                    <td className="px-6 py-4">
                      <Badge variant={isActive ? 'active' : 'inactive'}>
                        {isActive ? tb.active : tb.disabled}
                      </Badge>
                    </td>

                    <td className="px-6 py-4 text-slate-400 font-mono text-[11px]">
                      {createdAt ? new Date(createdAt).toLocaleDateString(intlLocale) : t.common.notAvailable}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => onSelectUser(user.id)}
                        className="text-[10px] font-bold text-primary-400 hover:text-primary-300 hover:underline cursor-pointer"
                      >
                        {tb.inspect}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar */}
      <div className="flex items-center justify-between text-xs px-2 select-none">
        <span className="text-slate-500 font-mono">
          {tb.pageTotal(page, total)}
        </span>
        <div className="flex space-x-2">
          <Button 
            size="small" 
            variant="ghost" 
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            {t.common.previous}
          </Button>
          <Button 
            size="small" 
            variant="ghost"
            disabled={page * 10 >= total}
            onClick={() => onPageChange(page + 1)}
          >
            {t.common.next}
          </Button>
        </div>
      </div>
    </div>
  );
}
