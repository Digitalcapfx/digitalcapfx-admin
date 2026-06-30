'use client';

import React, { useState, useEffect } from 'react';
import { useAdminStore } from '@/store/useAdminStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { Switch } from '@/components/ui/Switch';
import { Checkbox } from '@/components/ui/Checkbox';
import { 
  FileDown, 
  TrendingUp, 
  Activity, 
  PlusCircle,
  Database,
  Sun,
  Moon,
  Search
} from 'lucide-react';

export default function AdminDashboard() {
  const { liquidity, ledgerHealthy, auditLogs, filterCurrency, setLedgerHealthy, addAuditLog, setFilterCurrency } = useAdminStore();
  const [exporting, setExporting] = useState<string | null>(null);
  const [actorName, setActorName] = useState('admin_macbook');
  const [customAction, setCustomAction] = useState('Ledger Check Manual');
  const [customDetails, setCustomDetails] = useState('Triggered manual sanity validation on double-entry balances.');

  // Theme Toggle Logic
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Sandbox states
  const [sandboxTab, setSandboxTab] = useState('Overview');
  const [sandboxActiveChip, setSandboxActiveChip] = useState('USD');
  const [sandbox2FA, setSandbox2FA] = useState(true);
  const [sandboxEmailNotif, setSandboxEmailNotif] = useState(false);
  const [sandboxAutoConvert, setSandboxAutoConvert] = useState(true);
  const [sandboxTerms, setSandboxTerms] = useState(true);
  const [sandboxKYB, setSandboxKYB] = useState(false);
  const [sandboxRecurring, setSandboxRecurring] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light' | null;
    const initialTheme = savedTheme || 'dark';
    setTheme(initialTheme);
    if (initialTheme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    if (nextTheme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  };

  const handleExport = (reportType: 'BCEAO' | 'COBAC') => {
    setExporting(reportType);
    setTimeout(() => {
      setExporting(null);
      
      // Log audit
      addAuditLog({
        id: `aud_${Math.floor(1000 + Math.random() * 9000)}`,
        timestamp: new Date().toISOString(),
        actor: 'admin_session',
        action: `${reportType} Report Export`,
        details: `Successfully generated and downloaded encrypted XML compliance spreadsheet for ${reportType === 'BCEAO' ? 'West' : 'Central'} African regulators.`,
        status: 'SUCCESS',
      });
      alert(`${reportType} regulatory ledger audit spreadsheet generated and downloaded successfully.`);
    }, 2000);
  };

  const handleAddManualAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAction || !customDetails) return;

    addAuditLog({
      id: `man_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      actor: actorName,
      action: customAction,
      details: customDetails,
      status: 'SUCCESS',
    });

    setCustomAction('');
    setCustomDetails('');
  };

  const toggleLedgerHealth = () => {
    const nextState = !ledgerHealthy;
    setLedgerHealthy(nextState);

    addAuditLog({
      id: `sys_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      actor: 'system_ledger',
      action: 'Double-Entry Integrity Toggle',
      details: nextState 
        ? 'Ledger checked and verified. Debits matches credits.' 
        : 'CRITICAL: Debits and Credits mismatch simulated by administrator override!',
      status: nextState ? 'SUCCESS' : 'CRITICAL',
    });
  };

  const filteredLogs = filterCurrency === 'ALL' 
    ? auditLogs 
    : auditLogs.filter(log => log.details.toLowerCase().includes(filterCurrency.toLowerCase()) || log.action.toLowerCase().includes(filterCurrency.toLowerCase()));

  return (
    <div className="min-h-screen pb-16 relative">
      {/* Top Navigation */}
      <header className="border-b border-border/80 glass-panel sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-violet-500/20 p-2 rounded-lg border border-violet-500/30">
            <Database className="h-6 w-6 text-violet-400" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight text-white">NOE<span className="text-violet-400">-ADMIN</span></h1>
            <span className="text-xs text-slate-400">Back-Office Operations v3.3</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-3">
            <span className="text-xs text-slate-400 font-medium">Double-Entry Status:</span>
            <button 
              onClick={toggleLedgerHealth}
              className={`flex items-center space-x-1.5 px-3 py-1 rounded-full border text-xs font-semibold transition ${
                ledgerHealthy 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                  : 'bg-red-500/10 border-red-500/30 text-red-400'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${ledgerHealthy ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
              <span>{ledgerHealthy ? 'INVARIANCE OK' : 'BALANCE MISMATCH'}</span>
            </button>
          </div>
          
          <button 
            onClick={toggleTheme}
            className="p-2 rounded-lg glass-button flex items-center justify-center text-slate-300 hover:text-white transition duration-200"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column - Liquidity & Exporters (lg:col-span-4) */}
        <section className="lg:col-span-4 space-y-6">
          
          {/* Liquidity Overview */}
          <div className="glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="font-semibold text-lg text-slate-200">System Liquidity Pools</h3>
                <p className="text-xs text-slate-400">Current hot wallets and ledger reserves</p>
              </div>
              <TrendingUp className="h-5 w-5 text-violet-400" />
            </div>

            <div className="space-y-3">
              {liquidity.map((pool) => (
                <div key={pool.currency} className="p-3 bg-white/5 rounded-lg border border-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-slate-200">{pool.currency}</span>
                    <div className="text-[10px] text-slate-400">
                      Reserve Lock: {pool.reserved.toLocaleString()} {pool.currency}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-mono font-bold text-violet-400">
                      {pool.amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Compliance Exporter Panel */}
          <div className="glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="font-semibold text-lg text-slate-200">Regulatory Exporters</h3>
                <p className="text-xs text-slate-400">One-click compliance reporting pipelines</p>
              </div>
              <FileDown className="h-5 w-5 text-violet-400" />
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleExport('BCEAO')}
                disabled={!!exporting}
                className="w-full p-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-left transition flex items-center justify-between group"
              >
                <div>
                  <span className="text-sm font-bold text-white block">BCEAO Auditing Report</span>
                  <span className="text-xs text-slate-400">Generates WAEMU regional compliance reports.</span>
                </div>
                <div className="bg-violet-500/20 p-2 rounded group-hover:bg-violet-500/45 transition">
                  <FileDown className="h-4 w-4 text-violet-400" />
                </div>
              </button>

              <button
                onClick={() => handleExport('COBAC')}
                disabled={!!exporting}
                className="w-full p-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-left transition flex items-center justify-between group"
              >
                <div>
                  <span className="text-sm font-bold text-white block">COBAC Auditing Report</span>
                  <span className="text-xs text-slate-400">Generates CEMAC zone compliance sheets.</span>
                </div>
                <div className="bg-violet-500/20 p-2 rounded group-hover:bg-violet-500/45 transition">
                  <FileDown className="h-4 w-4 text-violet-400" />
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Right Column - Audit Trails (lg:col-span-8) */}
        <section className="lg:col-span-8 space-y-6">
          
          {/* Audit log filters */}
          <div className="glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="font-semibold text-lg text-slate-200">Ledger Audit Trails</h3>
                <p className="text-xs text-slate-400">Immutable ledger transaction log monitor</p>
              </div>
              <Activity className="h-5 w-5 text-violet-400" />
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-400 font-semibold">Filter:</span>
              {['ALL', 'USDT', 'XOF', 'Report', 'Invariance'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setFilterCurrency(filter)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition ${
                    filterCurrency === filter 
                      ? 'bg-violet-500/20 border-violet-500/30 text-violet-400' 
                      : 'bg-white/5 border-transparent text-slate-400 hover:bg-white/10'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {/* Audit log table/list */}
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
              {filteredLogs.map((log) => (
                <div key={log.id} className="p-3 bg-white/5 rounded border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-300 font-mono">[{log.id}]</span>
                      <span className="font-semibold text-slate-200">{log.action}</span>
                    </div>
                    <p className="text-slate-400">{log.details}</p>
                    <span className="text-[10px] text-slate-500 font-mono block">
                      {new Date(log.timestamp).toLocaleString()} • Actor: <code className="text-violet-400">{log.actor}</code>
                    </span>
                  </div>
                  
                  <span className={`px-2 py-0.5 rounded font-bold text-[10px] self-start md:self-center ${
                    log.status === 'SUCCESS' 
                      ? 'bg-emerald-500/20 text-emerald-400' 
                      : log.status === 'WARNING' 
                      ? 'bg-amber-500/20 text-amber-400' 
                      : 'bg-red-500/20 text-red-400'
                  }`}>
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Form to append manual audit entries */}
          <div className="glass-panel p-6 space-y-4">
            <div className="border-b border-border pb-4">
              <h3 className="font-semibold text-lg text-slate-200">Inject Audit Log Entry</h3>
              <p className="text-xs text-slate-400">Trigger manual system action recording</p>
            </div>

            <form onSubmit={handleAddManualAudit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Actor Node ID"
                  type="text"
                  value={actorName}
                  onChange={(e) => setActorName(e.target.value)}
                  className="font-mono"
                />
                <Input
                  label="Action Title"
                  type="text"
                  value={customAction}
                  onChange={(e) => setCustomAction(e.target.value)}
                  placeholder="e.g. Liquidity Rebalancing"
                />
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-xs text-slate-400 block font-semibold">Activity Details / Parameter Specifications</label>
                <textarea
                  value={customDetails}
                  onChange={(e) => setCustomDetails(e.target.value)}
                  placeholder="Describe action parameters..."
                  rows={2}
                  className="w-full bg-black/30 border border-white/10 rounded-[12px] px-4 py-3 text-sm text-white focus:outline-none focus:border-primary-500/80 focus:ring-2 focus:ring-primary-500/20 placeholder-slate-500"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full text-xs font-bold"
                leftIcon={<PlusCircle className="h-4 w-4" />}
              >
                Inject Action Log
              </Button>
            </form>
          </div>

        </section>

        {/* Component Sandbox Showcase */}
        <section className="col-span-full border-t border-white/10 pt-10 mt-10 space-y-8">
          <div className="border-b border-white/5 pb-4">
            <h2 className="text-2xl font-bold text-white tracking-tight">Design System Showcase</h2>
            <p className="text-xs text-slate-400">Interactive preview of reusable UI components in both Dark and Light mode contexts</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Inputs Panel */}
            <div className="glass-panel p-6 space-y-6">
              <h3 className="font-semibold text-base text-slate-200 border-b border-white/5 pb-2 font-satoshi">Inputs</h3>
              <div className="space-y-4">
                <Input label="Email address" placeholder="Enter your email" />
                <Input label="Email address" defaultValue="hello@digitalcapfx.com" success />
                <Input label="Amount" placeholder="0.00" leftIcon={<span className="text-xs font-bold text-slate-500 font-mono">USD</span>} error="This field is required" />
                <Input label="Password" type="password" placeholder="Enter password" />
                <Input label="Search Input" placeholder="Search transactions, accounts..." leftIcon={<Search className="h-4 w-4" />} />
              </div>
            </div>

            {/* Badges, Tabs, Switches, Checkboxes Panel */}
            <div className="space-y-6">
              {/* Badges & Chips */}
              <div className="glass-panel p-6 space-y-4">
                <h3 className="font-semibold text-base text-slate-200 border-b border-white/5 pb-2 font-satoshi">Badges & Chips</h3>
                <div className="space-y-4">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block mb-2">Status Badges</span>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="verified">Verified</Badge>
                      <Badge variant="active">Active</Badge>
                      <Badge variant="processing">Processing</Badge>
                      <Badge variant="pending">Pending</Badge>
                      <Badge variant="rejected">Rejected</Badge>
                      <Badge variant="inactive">Inactive</Badge>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block mb-2">Selectable Chips</span>
                    <div className="flex flex-wrap gap-2">
                      {['USD', 'EUR', 'GBP', 'USDT', 'BTC', 'ETH'].map((c) => (
                        <Badge
                          key={c}
                          variant="chip"
                          active={sandboxActiveChip === c}
                          onClick={() => setSandboxActiveChip(c)}
                        >
                          {c}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="glass-panel p-6 space-y-4">
                <h3 className="font-semibold text-base text-slate-200 border-b border-white/5 pb-2 font-satoshi">Tabs</h3>
                <div className="space-y-6">
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block mb-2">Pill Tabs (Section switcher)</span>
                    <Tabs
                      variant="pill"
                      activeTab={sandboxTab}
                      onChange={setSandboxTab}
                      tabs={[
                        { id: 'Overview', label: 'Overview' },
                        { id: 'Transactions', label: 'Transactions' },
                        { id: 'Analytics', label: 'Analytics' },
                        { id: 'Settings', label: 'Settings' }
                      ]}
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 font-semibold block mb-2">Underline Tabs (Top navigation)</span>
                    <Tabs
                      variant="underline"
                      activeTab={sandboxTab}
                      onChange={setSandboxTab}
                      tabs={[
                        { id: 'Overview', label: 'Overview' },
                        { id: 'Transactions', label: 'Transactions' },
                        { id: 'Analytics', label: 'Analytics' },
                        { id: 'Settings', label: 'Settings' }
                      ]}
                    />
                  </div>
                  <div className="bg-white/5 rounded-lg p-3 text-xs border border-white/5">
                    Active Sandbox Tab: <span className="font-bold text-primary-400">{sandboxTab}</span>
                  </div>
                </div>
              </div>

              {/* Switches & Checkboxes */}
              <div className="glass-panel p-6 space-y-6">
                <h3 className="font-semibold text-base text-slate-200 border-b border-white/5 pb-2 font-satoshi">Switches & Checkboxes</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <span className="text-xs text-slate-400 font-semibold block">Toggle Switches</span>
                    <div className="flex flex-col space-y-3">
                      <Switch checked={sandbox2FA} onChange={setSandbox2FA} label="Enable 2FA authentication" />
                      <Switch checked={sandboxEmailNotif} onChange={setSandboxEmailNotif} label="Email notifications" />
                      <Switch checked={sandboxAutoConvert} onChange={setSandboxAutoConvert} label="Auto-convert FX on receipt" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <span className="text-xs text-slate-400 font-semibold block">Checkboxes</span>
                    <div className="flex flex-col space-y-3">
                      <Checkbox checked={sandboxTerms} onChange={setSandboxTerms} label="Accept terms of service" />
                      <Checkbox checked={sandboxKYB} onChange={setSandboxKYB} label="KYB documentation complete" />
                      <Checkbox checked={sandboxRecurring} onChange={setSandboxRecurring} label="Recurring FX enabled" />
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
