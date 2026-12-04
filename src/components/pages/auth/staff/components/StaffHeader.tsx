'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { UserPlus, ShieldCheck } from 'lucide-react';
import { useT } from '@/i18n/I18nProvider';

interface StaffHeaderProps {
  onOpenInvite: () => void;
}

export function StaffHeader({ onOpenInvite }: StaffHeaderProps) {
  const { header } = useT().staff;
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/5 pb-4 text-left font-sans">
      <div>
        <h3 className="font-satoshi font-black text-lg text-white flex items-center space-x-2">
          <ShieldCheck className="h-5 w-5 text-primary-400" />
          <span>{header.title}</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {header.subtitle}
        </p>
      </div>

      <Button 
        size="small" 
        leftIcon={<UserPlus className="h-4 w-4" />}
        onClick={onOpenInvite}
        className="shrink-0"
      >
        {header.invite}
      </Button>
    </div>
  );
}
