'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/store/useAdminStore';
import LoginPage from '@/components/pages/auth/login/LoginPage';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { Loader2 } from 'lucide-react';
import { useT } from '@/i18n/I18nProvider';

function isTotpRequired(e: any): boolean {
  return e?.response?.status === 403 && e?.response?.data?.error?.code === 'TOTP_REQUIRED';
}

export default function LoginPageContainer() {
  const router = useRouter();
  const { isLoggedIn, setIsLoggedIn, logout } = useAdminStore();
  const t = useT();

  const authCheckQuery = useQuery({
    queryKey: ['authCheck'],
    queryFn: async () => {
      try {
        const data = await adminService.getStats();
        if (data?.success) {
          setIsLoggedIn(true);
          return true;
        }
      } catch (e) {
        // Signed in but TOTP not enabled yet: go to enrolment, keep the session.
        if (isTotpRequired(e)) {
          router.replace('/setup-2fa');
          return 'totp';
        }
        // Signed in, but this role may not view the dashboard (e.g. compliance,
        // support): a permission refusal still proves the session is valid.
        if ((e as any)?.response?.status === 403) {
          setIsLoggedIn(true);
          return true;
        }
        logout();
      }
      return false;
    },
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (isLoggedIn && !authCheckQuery.isLoading) {
      router.replace('/');
    }
  }, [isLoggedIn, authCheckQuery.isLoading, router]);

  if (authCheckQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
        <p className="text-slate-400 text-xs font-mono">{t.shell.login.verifying}</p>
      </div>
    );
  }

  return <LoginPage />;
}
