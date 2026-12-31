'use client';

import React, { useEffect } from 'react';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { useAdminStore } from '@/store/useAdminStore';
import Link from 'next/link';
import {
  Database,
  Sun,
  Moon,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Sliders,
  UsersRound,
  Percent,
  History,
  Menu,
  Smartphone,
  ListChecks
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/I18nProvider';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';

function isTotpRequired(e: any): boolean {
  return e?.response?.status === 403 && e?.response?.data?.error?.code === 'TOTP_REQUIRED';
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { isLoggedIn, setIsLoggedIn, logout } = useAdminStore();
  const t = useT();

  // Validate session on browser reload / initial load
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

  // Guard routing check
  useEffect(() => {
    if (!authCheckQuery.isLoading && !isLoggedIn && authCheckQuery.data !== 'totp') {
      router.replace('/login');
    }
  }, [isLoggedIn, authCheckQuery.isLoading, authCheckQuery.data, router]);

  const handleLogout = () => {
    adminService.logout().finally(() => {
      logout();
      setIsLoggedIn(false);
      queryClient.clear();
      router.replace('/login');
    });
  };

  const navItems = [
    { href: '/queue', label: t.shell.nav.queue, icon: ListChecks },
    { href: '/', label: t.shell.nav.overview, icon: LayoutDashboard },
    { href: '/kyc', label: t.shell.nav.kyc, icon: ShieldCheck },
    { href: '/users', label: t.shell.nav.users, icon: Users },
    { href: '/momo', label: t.shell.nav.momo, icon: Smartphone },
    { href: '/limits', label: t.shell.nav.limits, icon: Sliders },
    { href: '/staff', label: t.shell.nav.staff, icon: UsersRound },
    { href: '/rates', label: t.shell.nav.rates, icon: Percent },
    { href: '/audit', label: t.shell.nav.audit, icon: History },
  ];

  if (authCheckQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        <p className="text-slate-400 text-xs font-mono">{t.shell.layout.authenticating}</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#050816] flex items-center justify-center">
        <LoaderSpinner />
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#050816] text-white font-sans flex relative overflow-hidden select-none">
      {/* Background Glow effects */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-primary-500/5 rounded-full blur-[140px] pointer-events-none z-0"></div>
      <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none z-0"></div>

      {/* SIDEBAR PANEL */}
      <aside className="w-[260px] h-screen bg-[#0C1224] border-r border-white/5 flex flex-col shrink-0 relative z-10">
        {/* Branding header */}
        <div className="p-6 border-b border-white/5 flex flex-col items-start space-y-1.5">
          <Image
            src="/DFXLogo.svg"
            alt={t.shell.layout.logoAlt}
            width={125}
            height={28}
            className="h-6 w-auto object-contain"
          />
          <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-bold">{t.shell.layout.consoleNode}</span>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto scrollbar-thin">
          {navItems.map((item) => {
            // Sub-pages (e.g. /users/<id>) keep their section highlighted.
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center space-x-3 px-4 py-3 text-xs font-bold rounded-xl transition duration-250 select-none group",
                  isActive
                    ? "bg-primary-500 text-white shadow-lg shadow-primary-500/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                )}
              >
                <Icon className={cn("h-4.5 w-4.5 transition-transform group-hover:scale-105", isActive ? "text-white" : "text-slate-400 group-hover:text-slate-200")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer controls inside sidebar */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 px-4 py-3.5 text-xs font-bold bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 rounded-xl text-red-400 hover:text-red-300 w-full transition cursor-pointer select-none"
          >
            <LogOut className="h-4.5 w-4.5" />
            <span>{t.shell.layout.logout}</span>
          </button>
        </div>
      </aside>

      {/* CONTENT PANEL */}
      <div className="flex-grow h-screen flex flex-col min-w-0 relative">
        {/* Top Control Bar Header */}
        <header className="h-[76px] border-b border-white/5 bg-[#0C1224]/85 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-mono block">{t.shell.layout.node}</span>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-3.5 py-1.5 text-[10px] text-slate-400 font-mono select-none">
              <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></div>
              <span>{t.shell.layout.ledgerAudited}</span>
            </div>
            <LanguageSwitcher />
          </div>
        </header>

        {/* Page Inner Container */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

function LoaderSpinner() {
  const t = useT();
  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      <p className="text-slate-400 text-xs font-mono">{t.shell.layout.loadingWorkspace}</p>
    </div>
  );
}
