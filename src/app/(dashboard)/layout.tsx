'use client';

import React, { useEffect } from 'react';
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
  Menu
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { isLoggedIn, setIsLoggedIn, logout } = useAdminStore();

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
        logout();
      }
      return false;
    },
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Guard routing check
  useEffect(() => {
    if (!authCheckQuery.isLoading && !isLoggedIn) {
      router.replace('/login');
    }
  }, [isLoggedIn, authCheckQuery.isLoading, router]);

  const handleLogout = () => {
    adminService.logout().finally(() => {
      logout();
      setIsLoggedIn(false);
      queryClient.clear();
      router.replace('/login');
    });
  };

  const navItems = [
    { href: '/', label: 'Overview', icon: LayoutDashboard },
    { href: '/kyc', label: 'KYC Hub', icon: ShieldCheck },
    { href: '/users', label: 'Users Directory', icon: Users },
    { href: '/limits', label: 'Limits Config', icon: Sliders },
    { href: '/staff', label: 'Staff Controls', icon: UsersRound },
    { href: '/rates', label: 'Withdrawal Rates', icon: Percent },
    { href: '/audit', label: 'Compliance Audit', icon: History },
  ];

  if (authCheckQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        <p className="text-slate-400 text-xs font-mono">Authenticating secure console session...</p>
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
      <aside className="w-[260px] h-screen bg-[#0C1224] border-r border-white/5 flex flex-col shrink-0 relative z-30">
        {/* Branding header */}
        <div className="p-6 border-b border-white/5 flex items-center space-x-3">
          <div className="bg-primary-500/20 p-2.5 rounded-xl border border-primary-500/30">
            <Database className="h-5.5 w-5.5 text-primary-400" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-white leading-tight">NOE<span className="text-primary-500">-ADMIN</span></h1>
            <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-bold mt-0.5">Console Node</span>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto scrollbar-thin">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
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
            <span>Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* CONTENT PANEL */}
      <div className="flex-grow h-screen flex flex-col min-w-0 relative z-20">
        {/* Top Control Bar Header */}
        <header className="h-[76px] border-b border-white/5 bg-[#0C1224]/85 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 font-mono block">Node: Central-WAEMU</span>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-3.5 py-1.5 text-[10px] text-slate-400 font-mono select-none">
              <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></div>
              <span>Platform Ledger: Audited</span>
            </div>

            <button 
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition duration-200"
              aria-label="Mode Settings"
            >
              <Sun className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        {/* Page Inner Container */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

function LoaderSpinner() {
  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      <p className="text-slate-400 text-xs font-mono">Loading operations workspace...</p>
    </div>
  );
}
