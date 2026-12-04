'use client';

import React from 'react';
import { Input } from '@/components/ui/Input';
import { Search } from 'lucide-react';
import { useT } from '@/i18n/I18nProvider';

interface UserFilterBarProps {
  userSearch: string;
  onSearchChange: (search: string) => void;
  userKycFilter: string;
  onKycFilterChange: (status: string) => void;
  userActiveFilter: string;
  onActiveFilterChange: (active: string) => void;
}

export function UserFilterBar({
  userSearch,
  onSearchChange,
  userKycFilter,
  onKycFilterChange,
  userActiveFilter,
  onActiveFilterChange
}: UserFilterBarProps) {
  const f = useT().users.filters;
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end text-left font-sans">
      <div className="md:col-span-2">
        <Input 
          label={f.search} 
          placeholder={f.searchPlaceholder} 
          value={userSearch}
          onChange={(e) => onSearchChange(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      <div className="space-y-1.5 text-left">
        <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">{f.kycStatus}</label>
        <select
          value={userKycFilter}
          onChange={(e) => onKycFilterChange(e.target.value)}
          className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans"
        >
          <option value="">{f.allKyc}</option>
          <option value="pending">{f.pending}</option>
          <option value="submitted">{f.submitted}</option>
          <option value="under_review">{f.underReview}</option>
          <option value="processing">{f.processing}</option>
          <option value="approved">{f.approved}</option>
          <option value="rejected">{f.rejected}</option>
        </select>
      </div>

      <div className="space-y-1.5 text-left">
        <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">{f.accountStatus}</label>
        <select
          value={userActiveFilter}
          onChange={(e) => onActiveFilterChange(e.target.value)}
          className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans"
        >
          <option value="">{f.allStatuses}</option>
          <option value="true">{f.activeOnly}</option>
          <option value="false">{f.disabledOnly}</option>
        </select>
      </div>
    </div>
  );
}
