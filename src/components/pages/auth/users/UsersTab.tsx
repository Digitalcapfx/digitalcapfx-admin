'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { useT } from '@/i18n/I18nProvider';

// Modular Components
import { UserFilterBar } from './components/UserFilterBar';
import { UserTable } from './components/UserTable';

export default function UsersTab() {
  const t = useT();
  const router = useRouter();

  // Search & filter states
  const [userSearch, setUserSearch] = useState('');
  const [userKycFilter, setUserKycFilter] = useState('');
  const [userActiveFilter, setUserActiveFilter] = useState('');
  const [userPage, setUserPage] = useState(1);

  const usersQuery = useQuery({
    queryKey: ['adminUsers', userSearch, userKycFilter, userActiveFilter, userPage],
    queryFn: () => adminService.getUsers({
      search: userSearch,
      kycStatus: userKycFilter || undefined,
      active: userActiveFilter || undefined,
      page: userPage,
      limit: 10
    }),
  });

  const usersResponse = usersQuery.data?.data || usersQuery.data || {};
  const usersList = usersResponse.users || (Array.isArray(usersResponse) ? usersResponse : []);
  const totalUsers = usersResponse.total !== undefined ? usersResponse.total : usersList.length;

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Header Bar */}
      <div className="border-b border-white/5 pb-3">
        <h3 className="font-satoshi font-black text-lg text-white">{t.users.title}</h3>
        <p className="text-xs text-slate-400 mt-1">{t.users.subtitle}</p>
      </div>

      {/* 1. Filters Row */}
      <UserFilterBar
        userSearch={userSearch}
        onSearchChange={(s) => { setUserSearch(s); setUserPage(1); }}
        userKycFilter={userKycFilter}
        onKycFilterChange={(k) => { setUserKycFilter(k); setUserPage(1); }}
        userActiveFilter={userActiveFilter}
        onActiveFilterChange={(a) => { setUserActiveFilter(a); setUserPage(1); }}
      />

      {/* 2. Users Directory Table: a row opens the full customer profile */}
      <UserTable
        usersList={usersList}
        total={totalUsers}
        page={userPage}
        isLoading={usersQuery.isLoading}
        onPageChange={(p) => setUserPage(p)}
        onSelectUser={(id) => router.push(`/users/${id}`)}
      />
    </div>
  );
}
