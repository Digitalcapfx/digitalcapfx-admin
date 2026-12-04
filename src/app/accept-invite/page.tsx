'use client';

import React, { Suspense } from 'react';
import AcceptStaffInvitePage from '@/components/pages/auth/staff/AcceptStaffInvitePage';
import { Loader2 } from 'lucide-react';
import { useT } from '@/i18n/I18nProvider';

export default function Page() {
  const t = useT();
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center space-y-4">
          <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
          <p className="text-slate-400 text-xs font-mono">{t.staff.invite.accept.loadingPortal}</p>
        </div>
      }
    >
      <AcceptStaffInvitePage />
    </Suspense>
  );
}
