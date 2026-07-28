'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, WithdrawalRatePayload, CurrencyRatePayload, CurrencyRateResponse } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { PlusCircle, Loader2, ArrowRight, Edit, RefreshCw, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { cn, formatValueByLocale, formatCurrencyByLocale } from '@/lib/utils';
import { NumberInput } from '@/components/ui/NumberInput';

export default function RatesTab() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('base'); // 'base' | 'withdrawal'

  // --- BASE CURRENCY RATES STATE ---
  const [editingCurrency, setEditingCurrency] = useState<string | null>(null);
  const [standardRate, setStandardRate] = useState('');
  const [buyRate, setBuyRate] = useState('');
  const [sellRate, setSellRate] = useState('');

  // --- WITHDRAWAL RATES STATE ---
  const [sourceCurrency, setSourceCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('XAF');
  const [rateValue, setRateValue] = useState('');
  const [feePercentValue, setFeePercentValue] = useState('');
  const [flatFeeValue, setFlatFeeValue] = useState('');
  const [isCreatingWithdrawal, setIsCreatingWithdrawal] = useState(false);

  // --- QUERIES ---
  const currencyRatesQuery = useQuery({
    queryKey: ['adminCurrencyRates'],
    queryFn: () => adminService.getCurrencyRates(),
  });

  const withdrawalRatesQuery = useQuery({
    queryKey: ['adminWithdrawalRates'],
    queryFn: () => adminService.getWithdrawalRates(),
  });

  // --- MUTATIONS ---
  const setCurrencyRateMutation = useMutation({
    mutationFn: (payload: { currency: string; data: CurrencyRatePayload }) =>
      adminService.setCurrencyRate(payload.currency, payload.data),
    onSuccess: () => {
      toast.success('Base currency rates updated successfully!');
      setEditingCurrency(null);
      setStandardRate('');
      setBuyRate('');
      setSellRate('');
      queryClient.invalidateQueries({ queryKey: ['adminCurrencyRates'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to update base currency rates.';
      toast.error(msg);
    }
  });

  const setWithdrawalRateMutation = useMutation({
    mutationFn: (payload: WithdrawalRatePayload) => adminService.setWithdrawalRate(payload),
    onSuccess: () => {
      toast.success('FX withdrawal rate pair updated successfully!');
      setRateValue('');
      setFeePercentValue('');
      setFlatFeeValue('');
      setIsCreatingWithdrawal(false);
      queryClient.invalidateQueries({ queryKey: ['adminWithdrawalRates'] });
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message || 'Failed to set FX withdrawal rate configuration.';
      toast.error(msg);
    }
  });

  // --- SUBMIT HANDLERS ---
  const handleCurrencySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCurrency) return;
    if (!standardRate || !buyRate || !sellRate) {
      toast.error('All rate fields are required.');
      return;
    }

    setCurrencyRateMutation.mutate({
      currency: editingCurrency,
      data: {
        standard_rate: Number(standardRate),
        buy_rate: Number(buyRate),
        sell_rate: Number(sellRate),
      }
    });
  };

  const handleWithdrawalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rateValue || !sourceCurrency || !targetCurrency) {
      toast.error('Source/Target currencies and conversion rate are required.');
      return;
    }

    setWithdrawalRateMutation.mutate({
      sourceCurrency,
      targetCurrency,
      rate: Number(rateValue),
      feePercent: feePercentValue ? Number(feePercentValue) : 0,
      flatFee: flatFeeValue ? Number(flatFeeValue) : 0,
    });
  };

  const startEditingCurrency = (rate: any) => {
    setEditingCurrency(rate.currency);
    const std = rate.standardRate !== undefined ? rate.standardRate : rate.standard_rate;
    const buy = rate.buyRate !== undefined ? rate.buyRate : rate.buy_rate;
    const sell = rate.sellRate !== undefined ? rate.sellRate : rate.sell_rate;
    setStandardRate(String(std ?? ''));
    setBuyRate(String(buy ?? ''));
    setSellRate(String(sell ?? ''));
  };

  const tabsConfig = [
    { id: 'base', label: 'Base Exchange Rates' },
    { id: 'withdrawal', label: 'Withdrawal FX Rates' },
  ];

  const rawRatesData = currencyRatesQuery.data?.data || currencyRatesQuery.data;
  const currentCurrencyRates: any[] = Array.isArray(rawRatesData) ? rawRatesData : [];

  const rawWithdrawalData = withdrawalRatesQuery.data?.data || withdrawalRatesQuery.data;
  const currentWithdrawalRates: any[] = Array.isArray(rawWithdrawalData) ? rawWithdrawalData : [];

  return (
    <div className="space-y-6 text-left">
      {/* Header and Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/5 pb-5 gap-4">
        <div>
          <h3 className="font-satoshi font-black text-lg text-white">Platform Rates Manager</h3>
          <p className="text-xs text-slate-400 mt-1">Manage base currency exchange rates and withdrawal FX markup rules</p>
        </div>

        <Tabs 
          tabs={tabsConfig} 
          activeTab={activeTab} 
          onChange={setActiveTab} 
          variant="pill"
        />
      </div>

      {/* ========================================================================= */}
      {/* BASE CURRENCY EXCHANGE RATES TAB */}
      {/* ========================================================================= */}
      {activeTab === 'base' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-bold text-sm text-white">Global Base Exchange Rates</h4>
              <p className="text-xs text-slate-400 mt-0.5">Values are relative to 1 USD. Buy is client sell; sell is client buy.</p>
            </div>
            <Button
              size="small"
              variant="secondary"
              leftIcon={<RefreshCw className={cn("h-3.5 w-3.5", currencyRatesQuery.isFetching && "animate-spin text-primary-400")} />}
              onClick={() => queryClient.invalidateQueries({ queryKey: ['adminCurrencyRates'] })}
              disabled={currencyRatesQuery.isLoading}
            >
              Refresh Rates
            </Button>
          </div>

          {currencyRatesQuery.isLoading ? (
            <div className="py-24 text-center text-slate-400 animate-pulse text-xs">
              <Loader2 className="h-8 w-8 text-primary-400 animate-spin mx-auto mb-2" />
              Loading global base exchange rates...
            </div>
          ) : currentCurrencyRates.length === 0 ? (
            <div className="py-24 text-center text-slate-500 text-xs">
              No base currency rates returned by the server.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentCurrencyRates.map((rate: any) => {
                const stdRate = rate.standardRate !== undefined ? rate.standardRate : rate.standard_rate;
                const buyRateVal = rate.buyRate !== undefined ? rate.buyRate : rate.buy_rate;
                const sellRateVal = rate.sellRate !== undefined ? rate.sellRate : rate.sell_rate;
                const updatedAtVal = rate.updatedAt || rate.updated_at;

                return (
                  <div 
                    key={rate.currency} 
                    className="bg-[#0C1224] border border-white/5 hover:border-primary-500/30 rounded-3xl p-6 shadow-xl transition-all duration-300 hover:translate-y-[-2px] relative overflow-hidden group text-left"
                  >
                    {/* Background decoration */}
                    <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/5 rounded-full blur-xl pointer-events-none group-hover:bg-primary-500/10 transition-colors duration-300"></div>

                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center font-bold text-xs text-primary-400 select-none">
                          {rate.currency}
                        </div>
                        <div>
                          <h5 className="font-bold text-sm text-white uppercase">{rate.currency} / USD</h5>
                          <span className="text-[10px] text-slate-500 font-mono block">
                            {updatedAtVal ? `Updated ${new Date(updatedAtVal).toLocaleTimeString()}` : 'No update log'}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => startEditingCurrency(rate)}
                        className="h-8 w-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex justify-between items-center text-xs bg-black/40 border border-white/5 p-2.5 px-3.5 rounded-xl">
                        <span className="text-slate-400 font-semibold">Standard Rate</span>
                        <span className="font-mono font-bold text-white">
                          {stdRate !== undefined ? Number(stdRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '0.00'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="bg-emerald-500/5 border border-emerald-500/10 p-2.5 px-3.5 rounded-xl text-left">
                          <span className="text-[10px] text-emerald-400 font-extrabold block uppercase tracking-wider font-mono">Buy Rate</span>
                          <span className="font-mono font-bold text-emerald-400 text-xs mt-0.5 block">
                            {buyRateVal !== undefined ? Number(buyRateVal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '0.00'}
                          </span>
                        </div>

                        <div className="bg-rose-500/5 border border-rose-500/10 p-2.5 px-3.5 rounded-xl text-left">
                          <span className="text-[10px] text-rose-400 font-extrabold block uppercase tracking-wider font-mono">Sell Rate</span>
                          <span className="font-mono font-bold text-rose-400 text-xs mt-0.5 block">
                            {sellRateVal !== undefined ? Number(sellRateVal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '0.00'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* EDIT BASE CURRENCY RATES MODAL (Portal to document.body for full screen alignment) */}
          {editingCurrency && typeof window !== 'undefined' && createPortal(
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
              <div className="w-full max-w-md bg-[#0C1224] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 text-left select-none">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div className="flex items-center space-x-2 text-primary-400">
                    <TrendingUp className="h-5 w-5" />
                    <h4 className="font-bold text-sm uppercase tracking-wider text-white">Configure {editingCurrency} Rates</h4>
                  </div>
                  <button 
                    onClick={() => setEditingCurrency(null)}
                    className="text-xs text-slate-500 hover:text-white cursor-pointer"
                  >
                    Close ✕
                  </button>
                </div>

                <form onSubmit={handleCurrencySubmit} className="space-y-4 pt-1">
                  <NumberInput 
                    label={`Standard Rate (relative to 1 USD)`} 
                    placeholder="e.g. 609" 
                    value={standardRate}
                    onChange={(val) => setStandardRate(val)}
                    required
                  />

                  <NumberInput 
                    label="Buy Rate (Client Sells to Platform)" 
                    placeholder="e.g. 615" 
                    value={buyRate}
                    onChange={(val) => setBuyRate(val)}
                    required
                  />

                  <NumberInput 
                    label="Sell Rate (Client Buys from Platform)" 
                    placeholder="e.g. 603" 
                    value={sellRate}
                    onChange={(val) => setSellRate(val)}
                    required
                  />

                  <div className="flex justify-end space-x-2 pt-4 border-t border-white/5">
                    <Button 
                      type="button"
                      size="small" 
                      variant="ghost" 
                      onClick={() => { setEditingCurrency(null); }}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit"
                      size="small"
                      isLoading={setCurrencyRateMutation.isPending}
                    >
                      Update Rates
                    </Button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* FIAT WITHDRAWAL FX RATES TAB */}
      {/* ========================================================================= */}
      {activeTab === 'withdrawal' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-sm text-white">Fiat Withdrawal FX Rates</h4>
              <p className="text-xs text-slate-400 mt-0.5">Configure exchange rate values and transaction fee caps for withdrawals</p>
            </div>

            <Button 
              size="small" 
              leftIcon={<PlusCircle className="h-4 w-4" />}
              onClick={() => setIsCreatingWithdrawal(true)}
            >
              Configure FX Pair
            </Button>
          </div>

          {/* FX Rates Creator Form */}
          {isCreatingWithdrawal && (
            <div className="bg-[#0C1224] border border-[#131B30] rounded-3xl p-6 shadow-2xl space-y-4 text-left animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h4 className="font-bold text-xs text-white uppercase tracking-wider">Configure FX Rate Pair</h4>
                <button 
                  onClick={() => setIsCreatingWithdrawal(false)} 
                  className="text-xs text-slate-500 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleWithdrawalSubmit} className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Source Currency</label>
                    <select
                      value={sourceCurrency}
                      onChange={(e) => setSourceCurrency(e.target.value)}
                      className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="USDT">USDT</option>
                      <option value="USDC">USDC</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 text-left">
                    <label className="text-xs font-semibold text-slate-400 block tracking-wide select-none">Target Currency</label>
                    <select
                      value={targetCurrency}
                      onChange={(e) => setTargetCurrency(e.target.value)}
                      className="w-full h-[52px] rounded-[12px] bg-black/30 border border-white/10 px-4 text-xs text-white focus:outline-none focus:border-primary-500/80 cursor-pointer"
                    >
                      <option value="XAF">XAF</option>
                      <option value="XOF">XOF</option>
                      <option value="EUR">EUR</option>
                      <option value="USD">USD</option>
                    </select>
                  </div>

                  <NumberInput 
                    label="Conversion Rate" 
                    placeholder="e.g. 595.2" 
                    value={rateValue}
                    onChange={(val) => setRateValue(val)}
                    required
                  />

                  <NumberInput 
                    label="Fee Percent (e.g. 0.01)" 
                    placeholder="e.g. 0.01 for 1%" 
                    value={feePercentValue}
                    onChange={(val) => setFeePercentValue(val)}
                  />

                  <NumberInput 
                    label="Flat Fee (in Source)" 
                    placeholder="e.g. 0.50" 
                    value={flatFeeValue}
                    onChange={(val) => setFlatFeeValue(val)}
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t border-white/5">
                  <Button 
                    type="button"
                    size="small" 
                    variant="ghost" 
                    onClick={() => setIsCreatingWithdrawal(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    size="small"
                    isLoading={setWithdrawalRateMutation.isPending}
                  >
                    Set FX Rate
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* FX Rates Datatable */}
          <div className="bg-[#0C1224] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
            {withdrawalRatesQuery.isLoading ? (
              <div className="py-24 text-center text-slate-400 animate-pulse text-xs">Loading FX rates config ledger...</div>
            ) : currentWithdrawalRates.length === 0 ? (
              <div className="py-24 text-center text-slate-500 text-xs">No active FX withdrawal rates configured.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/[0.01] text-slate-400 uppercase font-bold text-[9px] tracking-wider select-none font-mono">
                      <th className="px-6 py-4">Source</th>
                      <th className="px-6 py-4"></th>
                      <th className="px-6 py-4">Target</th>
                      <th className="px-6 py-4">Exchange Rate</th>
                      <th className="px-6 py-4">Percent Fee</th>
                      <th className="px-6 py-4">Flat Fee</th>
                      <th className="px-6 py-4">State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {currentWithdrawalRates.map((fx: any, idx: number) => {
                      const src = fx.sourceCurrency || fx.source_currency || 'USD';
                      const tgt = fx.targetCurrency || fx.target_currency || 'XAF';
                      const rateVal = fx.rate !== undefined ? fx.rate : fx.exchange_rate;
                      const feePct = fx.feePercent !== undefined ? fx.feePercent : fx.fee_percent;
                      const flatF = fx.flatFee !== undefined ? fx.flatFee : fx.flat_fee;

                      return (
                        <tr key={idx} className="hover:bg-white/[0.01] transition-colors">
                          <td className="px-6 py-4 font-bold text-white uppercase">{src}</td>
                          <td className="px-6 py-4 text-slate-500"><ArrowRight className="h-3.5 w-3.5" /></td>
                          <td className="px-6 py-4 font-bold text-slate-200 uppercase">{tgt}</td>
                          <td className="px-6 py-4 font-mono font-bold text-primary-400">
                            1 {src} = {Number(rateVal || 0).toLocaleString()} {tgt}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-300">{feePct ? `${feePct * 100}%` : '0%'}</td>
                          <td className="px-6 py-4 font-mono text-slate-300">{flatF ? `${flatF} ${src}` : 'None'}</td>
                          <td className="px-6 py-4">
                            <Badge variant={fx.status === 'inactive' ? 'inactive' : 'active'}>
                              {fx.status || 'active'}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
