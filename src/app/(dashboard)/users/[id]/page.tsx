'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import ClientProfile from '@/components/pages/auth/users/profile/ClientProfile';

export default function ClientProfilePage() {
  const { id } = useParams<{ id: string }>();
  // Remount on navigation between customers so tab and modal state reset.
  return <ClientProfile key={id} userId={id} />;
}
