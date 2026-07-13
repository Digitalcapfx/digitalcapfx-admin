'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService, WithdrawalRatePayload } from '@/services/admin.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { PlusCircle, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function RatesTab() {
  const queryClient = useQueryClient();

  // Rate config form states
  const [sourceCurrency, setSourceCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('XAF');
  const [rateValue, setRateValue] = useState('');
  const [feePercentValue, setFeePercentValue] = useState('');
  const [flatFeeValue, setFlatFeeValue] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Queries
  const ratesQuery = useQuery({
    queryKey: ['adminWithdrawalRates'],
    queryFn: () => adminService.getWithdrawalRates(),
  });

  // Mutations
  const setRateMutation = useMutation({
    mutationFn: (payload: WithdrawalRatePayload) => adminService.setWithdrawalRate(payload),
    onSuccess: () => {
      toast.success('FX withdrawal rate pair updated successfully!');
      setRateValue('');
      setFeePercentValue('');
      setFlatFeeValue('');
      setIsCreating(false);
      queryClient.invalidateQueries({ queryKey: ['adminWithdrawalRates'] });
    },
    onError: () => toast.error('Failed to set FX rate configuration.')
  });

  const handleRateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rateValue || !sourceCurrency || !targetCurrency) {
      toast.error('Source/Target currencies and conversion rate are required.');
      return;
    }

    setRateMutation.mutate({
      sourceCurrency,
      targetCurrency,
      rate: Number(rateValue),
      feePercent: feePercentValue ? Number(feePercentValue) : 0,
      flatFee: flatFeeValue ? Number(flatFeeValue) : 0,
    });
  };

  const currentRates = ratesQuery.data?.success && Array.isArray(ratesQuery.data.data) ? ratesQuery.data.data : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div>
          <h3 className="font-bold text-base text-white">Fiat Withdrawal FX Rates</h3>
          <p className="text-xs text-slate-400">Configure exchange rate values and transaction fee caps for withdrawals</p>
        </div>

        <Button 
          size="small" 
          leftIcon={<PlusCircle className="h-4 w-4" />}
          onClick={() => setIsCreating(true)}
        >
          Configure FX Pair
        </Button>
      </div>

      {/* FX Rates Creator Form */}
      {isCreating && (
        <div className="bg-[#0C1224] border border-[#131B30] rounded-3xl p-6 shadow-2xl space-y-4 text-left">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider">Configure FX Rate Pair</h4>
            <button 
              onClick={() => setIsCreating(false)} 
              className="text-xs text-slate-500 hover:text-white"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleRateSubmit} className="space-y-4">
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
                onClick={() => setIsCreating(false)}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                size="small"
                isLoading={setRateMutation.isPending}
              >
                Set FX Rate
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* FX Rates Datatable */}
      <div className="bg-[#0C1224] border border-white/5 rounded-3xl overflow-hidden shadow-xl">
        {ratesQuery.isLoading ? (
          <div className="py-24 text-center text-slate-550 animate-pulse text-xs">Loading FX rates config ledger...</div>
        ) : currentRates.length === 0 ? (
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
                {currentRates.map((fx: any, idx: number) => (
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
  );
}
