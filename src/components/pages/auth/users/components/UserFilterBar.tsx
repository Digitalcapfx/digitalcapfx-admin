'use client';

import React from 'react';
import { Input } from '@/components/ui/Input';
import { Search } from 'lucide-react';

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
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end text-left font-sans">
      <div className="md:col-span-2">
        <Input 
          label="Search User Directory" 
          placeholder="Enter name, email, or phone number..." 
          value={userSearch}
          onChange={(e) => onSearchChange(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      <div className="space-y-1.5 text-left">
        <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">KYC Status</label>
        <select
          value={userKycFilter}
          onChange={(e) => onKycFilterChange(e.target.value)}
          className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans"
        >
          <option value="">All Verification States</option>
          <option value="pending">Pending</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="processing">Processing</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="space-y-1.5 text-left">
        <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Account Status</label>
        <select
          value={userActiveFilter}
          onChange={(e) => onActiveFilterChange(e.target.value)}
          className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer font-sans"
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Disabled Only</option>
        </select>
      </div>
    </div>
  );
}
