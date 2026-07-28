'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { UserPlus, ShieldCheck } from 'lucide-react';

interface StaffHeaderProps {
  onOpenInvite: () => void;
}

export function StaffHeader({ onOpenInvite }: StaffHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/5 pb-4 text-left font-sans">
      <div>
        <h3 className="font-satoshi font-black text-lg text-white flex items-center space-x-2">
          <ShieldCheck className="h-5 w-5 text-primary-400" />
          <span>Staff Management & Role-Based Access</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Configure internal team accounts, departments, granular permission matrices, and access privileges.
        </p>
      </div>

      <Button 
        size="small" 
        leftIcon={<UserPlus className="h-4 w-4" />}
        onClick={onOpenInvite}
        className="shrink-0"
      >
        Invite Staff Member
      </Button>
    </div>
  );
}
