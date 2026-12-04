'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { useT } from '@/i18n/I18nProvider';

interface KycFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function KycFilterBar({
  searchQuery,
  onSearchChange
}: KycFilterBarProps) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-3 bg-[#0C1224] border border-white/5 p-3 rounded-2xl text-left font-sans">
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t.kyc.searchPlaceholder}
          className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-primary-500/60 font-sans"
        />
      </div>
    </div>
  );
}
