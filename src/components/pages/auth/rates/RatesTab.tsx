'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, WithdrawalRatePayload, CurrencyRatePayload, CurrencyRateResponse } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { PlusCircle, Loader2, ArrowRight, Edit, RefreshCw, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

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
    onError: () => toast.error('Failed to update base currency rates.')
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
    onError: () => toast.error('Failed to set FX withdrawal rate configuration.')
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

  const startEditingCurrency = (rate: CurrencyRateResponse) => {
    setEditingCurrency(rate.currency);
    setStandardRate(String(rate.standard_rate || ''));
    setBuyRate(String(rate.buy_rate || ''));
    setSellRate(String(rate.sell_rate || ''));
  };

  const tabsConfig = [
    { id: 'base', label: 'Base Exchange Rates' },
    { id: 'withdrawal', label: 'Withdrawal FX Rates' },
  ];

  const currentCurrencyRates: CurrencyRateResponse[] =
    currencyRatesQuery.data?.success && Array.isArray(currencyRatesQuery.data.data)
      ? currencyRatesQuery.data.data
      : [];

  const currentWithdrawalRates =
    withdrawalRatesQuery.data?.success && Array.isArray(withdrawalRatesQuery.data.data)
      ? withdrawalRatesQuery.data.data
      : [];

  return (
    <div className="space-y-6">
      {/* Header and Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/5 pb-5 gap-4">
        <div>
          <h3 className="font-bold text-base text-white">Platform Rates Manager</h3>
          <p className="text-xs text-slate-400">Manage base currency exchange rates and withdrawal FX markup rules</p>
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
              <p className="text-xs text-slate-400">Values are relative to 1 USD. Buy is client sell; sell is client buy.</p>
            </div>
            <Button
              size="small"
              variant="secondary"
              leftIcon={<RefreshCw className={currencyRatesQuery.isFetching ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />}
              onClick={() => queryClient.invalidateQueries({ queryKey: ['adminCurrencyRates'] })}
              disabled={currencyRatesQuery.isLoading}
            >
              Refresh
            </Button>
          </div>

          {currencyRatesQuery.isLoading ? (
            <div className="py-24 text-center text-slate-550 animate-pulse text-xs">
              <Loader2 className="h-8 w-8 text-primary-500 animate-spin mx-auto mb-2" />
              Loading global base exchange rates...
            </div>
          ) : currentCurrencyRates.length === 0 ? (
            <div className="py-24 text-center text-slate-550 text-xs">
              No base currency rates returned by the server.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentCurrencyRates.map((rate) => (
                <div 
                  key={rate.currency} 
                  className="bg-[#0C1224] border border-white/5 hover:border-primary-500/30 rounded-3xl p-6 shadow-xl transition-all duration-300 hover:translate-y-[-2px] relative overflow-hidden group text-left"
                >
                  {/* Glass background decoration */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/5 rounded-full blur-xl pointer-events-none group-hover:bg-primary-500/10 transition-colors duration-300"></div>

                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center space-x-2.5">
                      <div className="h-9 w-9 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center font-bold text-xs text-primary-400 select-none">
                        {rate.currency}
                      </div>
                      <div>
                        <h5 className="font-bold text-sm text-white uppercase">{rate.currency} / USD</h5>
                        <span className="text-[10px] text-slate-550">
                          {rate.updated_at ? `Updated ${new Date(rate.updated_at).toLocaleTimeString()}` : 'No update log'}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => startEditingCurrency(rate)}
                      className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 flex items-center justify-center text-slate-400 hover:text-white transition cursor-pointer"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center text-xs bg-white/[0.01] border border-white/5 p-2 px-3 rounded-xl">
                      <span className="text-slate-400">Standard Rate</span>
                      <span className="font-mono font-bold text-white">
                        {rate.standard_rate ? Number(rate.standard_rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '0.00'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="bg-emerald-500/5 border border-emerald-500/10 p-2 px-3 rounded-xl text-left">
                        <span className="text-[10px] text-emerald-400/70 font-semibold block uppercase tracking-wide">Buy Rate</span>
                        <span className="font-mono font-bold text-emerald-400 text-xs mt-0.5 block">
                          {rate.buy_rate ? Number(rate.buy_rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '0.00'}
                        </span>
                      </div>

                      <div className="bg-red-500/5 border border-red-500/10 p-2 px-3 rounded-xl text-left">
                        <span className="text-[10px] text-red-400/70 font-semibold block uppercase tracking-wide">Sell Rate</span>
                        <span className="font-mono font-bold text-red-400 text-xs mt-0.5 block">
                          {rate.sell_rate ? Number(rate.sell_rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '0.00'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* EDIT BASE CURRENCY RATES MODAL */}
          {editingCurrency && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
              <div className="w-full max-w-md bg-[#0C1224] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 text-left select-none">
                <div className="flex items-center space-x-2 text-primary-400 border-b border-white/5 pb-3">
                  <TrendingUp className="h-5 w-5" />
                  <h4 className="font-bold text-sm uppercase tracking-wider">Configure {editingCurrency} Rates</h4>
                </div>

                <form onSubmit={handleCurrencySubmit} className="space-y-4">
                  <Input 
                    label={`Standard Rate (relative to 1 USD)`} 
                    type="number"
                    step="any"
                    placeholder="e.g. 609" 
                    value={standardRate}
                    onChange={(e) => setStandardRate(e.target.value)}
                    required
                  />

                  <Input 
                    label="Buy Rate (Client Sells to Platform)" 
                    type="number" 
                    step="any"
                    placeholder="e.g. 615" 
                    value={buyRate}
                    onChange={(e) => setBuyRate(e.target.value)}
                    required
                  />

                  <Input 
                    label="Sell Rate (Client Buys from Platform)" 
                    type="number" 
                    step="any"
                    placeholder="e.g. 603" 
                    value={sellRate}
                    onChange={(e) => setSellRate(e.target.value)}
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
            </div>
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
              <p className="text-xs text-slate-400">Configure exchange rate values and transaction fee caps for withdrawals</p>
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
            <div className="bg-[#0C1224] border border-[#131B30] rounded-3xl p-6 shadow-2xl space-y-4 text-left">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <h4 className="font-bold text-xs text-white uppercase tracking-wider">Configure FX Rate Pair</h4>
                <button 
                  onClick={() => setIsCreatingWithdrawal(false)} 
                  className="text-xs text-slate-500 hover:text-white"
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

                  <Input 
                    label="Conversion Rate" 
                    type="number"
                    step="any"
                    placeholder="e.g. 595.2" 
                    value={rateValue}
                    onChange={(e) => setRateValue(e.target.value)}
                    required
                  />

                  <Input 
                    label="Fee Percent (e.g. 0.01)" 
                    type="number" 
                    step="any"
                    placeholder="e.g. 0.01 for 1%" 
                    value={feePercentValue}
                    onChange={(e) => setFeePercentValue(e.target.value)}
                  />

                  <Input 
                    label="Flat Fee (in Source)" 
                    type="number" 
                    step="any"
                    placeholder="e.g. 0.50" 
                    value={flatFeeValue}
                    onChange={(e) => setFlatFeeValue(e.target.value)}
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
              <div className="py-24 text-center text-slate-550 animate-pulse text-xs">Loading FX rates config ledger...</div>
            ) : currentWithdrawalRates.length === 0 ? (
              <div className="py-24 text-center text-slate-550 text-xs">No active FX withdrawal rates configured.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/[0.01] text-slate-450 uppercase font-bold text-[9px] tracking-wider select-none">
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
                    {currentWithdrawalRates.map((fx: any, idx: number) => (
                      <tr key={idx} className="hover:bg-white/[0.01] transition-colors">
                        <td className="px-6 py-4 font-bold text-white uppercase">{fx.sourceCurrency}</td>
                        <td className="px-6 py-4 text-slate-550"><ArrowRight className="h-3.5 w-3.5" /></td>
                        <td className="px-6 py-4 font-bold text-slate-200 uppercase">{fx.targetCurrency}</td>
                        <td className="px-6 py-4 font-mono font-bold text-primary-400">
                          1 {fx.sourceCurrency} = {Number(fx.rate).toLocaleString()} {fx.targetCurrency}
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-350">{fx.feePercent ? `${fx.feePercent * 100}%` : '0%'}</td>
                        <td className="px-6 py-4 font-mono text-slate-350">{fx.flatFee ? `${fx.flatFee} ${fx.sourceCurrency}` : 'None'}</td>
                        <td className="px-6 py-4">
                          <Badge variant={fx.status === 'inactive' ? 'inactive' : 'active'}>
                            {fx.status || 'active'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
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
