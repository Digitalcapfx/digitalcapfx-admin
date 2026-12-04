'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { NumberInput } from '@/components/ui/NumberInput';
import { TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { useT } from '@/i18n/I18nProvider';

interface CurrencyRateEditModalProps {
  currency: string | null;
  initialRate: any;
  onClose: () => void;
  onSubmit: (payload: { currency: string; data: { standard_rate: number; buy_rate: number; sell_rate: number } }) => void;
  isPending: boolean;
}

export function CurrencyRateEditModal({
  currency,
  initialRate,
  onClose,
  onSubmit,
  isPending
}: CurrencyRateEditModalProps) {
  const t = useT();
  const r = t.rates;
  const [standardRate, setStandardRate] = useState('');
  const [buyRate, setBuyRate] = useState('');
  const [sellRate, setSellRate] = useState('');

  useEffect(() => {
    if (initialRate) {
      const std = initialRate.standardRate !== undefined ? initialRate.standardRate : initialRate.standard_rate;
      const buy = initialRate.buyRate !== undefined ? initialRate.buyRate : initialRate.buy_rate;
      const sell = initialRate.sellRate !== undefined ? initialRate.sellRate : initialRate.sell_rate;
      setStandardRate(String(std ?? ''));
      setBuyRate(String(buy ?? ''));
      setSellRate(String(sell ?? ''));
    }
  }, [initialRate]);

  if (!currency || typeof window === 'undefined') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!standardRate || !buyRate || !sellRate) {
      toast.error(r.toast.allRequired);
      return;
    }

    onSubmit({
      currency,
      data: {
        standard_rate: Number(standardRate),
        buy_rate: Number(buyRate),
        sell_rate: Number(sellRate),
      }
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#0C1224] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 text-left select-none">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center space-x-2 text-primary-400">
            <TrendingUp className="h-5 w-5" />
            <h4 className="font-bold text-sm uppercase tracking-wider text-white">{r.base.configure(currency)}</h4>
          </div>
          <button 
            onClick={onClose}
            className="text-xs text-slate-500 hover:text-white cursor-pointer"
          >
            {r.base.closeX}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <NumberInput 
            label={r.base.standardInput} 
            placeholder={r.base.example('609')} 
            value={standardRate}
            onChange={(val) => setStandardRate(val)}
            required
          />

          <NumberInput 
            label={r.base.buyInput} 
            placeholder={r.base.example('615')} 
            value={buyRate}
            onChange={(val) => setBuyRate(val)}
            required
          />

          <NumberInput 
            label={r.base.sellInput} 
            placeholder={r.base.example('603')} 
            value={sellRate}
            onChange={(val) => setSellRate(val)}
            required
          />

          <div className="flex justify-end space-x-2 pt-4 border-t border-white/5">
            <Button 
              type="button"
              size="small" 
              variant="ghost" 
              onClick={onClose}
            >
              {t.common.cancel}
            </Button>
            <Button 
              type="submit"
              size="small"
              isLoading={isPending}
            >
              {r.base.submit}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
