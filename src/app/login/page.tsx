'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/store/useAdminStore';
import LoginPage from '@/components/pages/auth/login/LoginPage';

export default function LoginPageContainer() {
  const router = useRouter();
  const { isLoggedIn } = useAdminStore();

  useEffect(() => {
    if (isLoggedIn) {
      router.replace('/');
    }
  }, [isLoggedIn, router]);

  return <LoginPage />;
}
