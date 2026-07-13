import { create } from 'zustand';

export interface LiquidityPool {
  currency: string;
  amount: number;
  reserved: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  status: 'SUCCESS' | 'WARNING' | 'CRITICAL';
}

interface AdminStore {
  liquidity: LiquidityPool[];
  ledgerHealthy: boolean;
  auditLogs: AuditLog[];
  filterCurrency: string;
  isLoggedIn: boolean;
  staffProfile: { email?: string; phone?: string; role?: string } | null;
  
  // Actions
  setLiquidity: (pools: LiquidityPool[]) => void;
  setLedgerHealthy: (healthy: boolean) => void;
  addAuditLog: (log: AuditLog) => void;
  setFilterCurrency: (currency: string) => void;
  setIsLoggedIn: (loggedIn: boolean) => void;
  setStaffProfile: (profile: any) => void;
  logout: () => void;
}

export const useAdminStore = create<AdminStore>((set) => ({
  liquidity: [
    { currency: 'XOF', amount: 45000000, reserved: 12000000 },
    { currency: 'XAF', amount: 28000000, reserved: 5000000 },
    { currency: 'EUR', amount: 75000, reserved: 15000 },
    { currency: 'USD', amount: 82000, reserved: 20000 },
    { currency: 'USDT', amount: 150000, reserved: 30000 },
    { currency: 'USDC', amount: 95000, reserved: 10000 },
  ],
  ledgerHealthy: true,
  auditLogs: [
    {
      id: 'tx_98124',
      timestamp: '2026-06-30T13:30:00Z',
      actor: 'system_webhook',
      action: 'Rach Finance Webhook Ingestion',
      details: 'Credited 1,500 USDT (converted to 975,000 XOF)',
      status: 'SUCCESS',
    },
    {
      id: 'aud_4819',
      timestamp: '2026-06-30T12:15:20Z',
      actor: 'admin_sophie',
      action: 'BCEAO Report Generation',
      details: 'Exported WAEMU transaction history (Q2 2026)',
      status: 'SUCCESS',
    },
    {
      id: 'tx_98110',
      timestamp: '2026-06-30T10:45:12Z',
      actor: 'system_ledger',
      action: 'Double-entry Invariance Check',
      details: 'Verified ledger balance: Debits match Credits exactly (145.2M XOF)',
      status: 'SUCCESS',
    },
  ],
  filterCurrency: 'ALL',
  isLoggedIn: false,
  staffProfile: null,

  setLiquidity: (pools) => set({ liquidity: pools }),
  setLedgerHealthy: (healthy) => set({ ledgerHealthy: healthy }),
  addAuditLog: (log) => set((state) => ({ auditLogs: [log, ...state.auditLogs] })),
  setFilterCurrency: (currency) => set({ filterCurrency: currency }),
  setIsLoggedIn: (loggedIn) => set({ isLoggedIn: loggedIn }),
  setStaffProfile: (profile) => set({ staffProfile: profile }),
  logout: () => set({ isLoggedIn: false, staffProfile: null }),
}));
