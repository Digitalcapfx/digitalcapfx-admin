'use client';

import React from 'react';
import Link from 'next/link';
import { TrendingUp, ArrowRight, Loader2, Edit } from 'lucide-react';
import { formatValueByLocale } from '@/lib/utils';
import { useT } from '@/i18n/I18nProvider';

interface CurrencyRatesWidgetProps {
  ratesList: any[];
  isLoading: boolean;
  onEditRate: (rate: any) => void;
}

export function CurrencyRatesWidget({
  ratesList,
  isLoading,
  onEditRate
}: CurrencyRatesWidgetProps) {
  const t = useT();
  const w = t.overview.ratesWidget;
  return (
    <div className="lg:col-span-5 bg-[#0C1224] border border-white/5 rounded-3xl p-6 shadow-2xl space-y-5 text-left font-sans">
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-white">{w.title}</h4>
            <p className="text-xs text-slate-400 mt-0.5">{w.subtitle}</p>
          </div>
        </div>

        <Link
          href="/rates"
          className="text-xs font-bold text-primary-400 hover:text-primary-300 hover:underline flex items-center space-x-1 transition"
        >
          <span>{w.manager}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400 space-y-2 animate-pulse">
          <Loader2 className="h-6 w-6 text-primary-400 animate-spin mx-auto" />
          <span>{w.loading}</span>
        </div>
      ) : ratesList.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500">
          {w.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {ratesList.map((rate: any) => {
            const currency = rate.currency || 'USD';
            const stdRate = rate.standardRate !== undefined ? rate.standardRate : rate.standard_rate;
            const buyRateVal = rate.buyRate !== undefined ? rate.buyRate : rate.buy_rate;
            const sellRateVal = rate.sellRate !== undefined ? rate.sellRate : rate.sell_rate;

            return (
              <div
                key={currency}
                className="p-3.5 bg-black/30 border border-white/5 hover:border-white/10 rounded-2xl flex items-center justify-between gap-3 transition"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-xs font-bold text-primary-400 select-none">
                    {currency}
                  </div>
                  <div>
                    <span className="font-bold text-xs text-white uppercase block">{currency} / USD</span>
                    <span className="text-[10px] text-slate-400 font-mono block">
                      {w.std(stdRate !== undefined ? formatValueByLocale(stdRate, currency) : '0.00')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right text-[10px] font-mono">
                    <div className="text-emerald-400 font-bold">
                      {w.buy(buyRateVal !== undefined ? formatValueByLocale(buyRateVal, currency) : '0.00')}
                    </div>
                    <div className="text-rose-400 font-bold">
                      {w.sell(sellRateVal !== undefined ? formatValueByLocale(sellRateVal, currency) : '0.00')}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditRate(rate)}
                    aria-label={t.rates.base.editLabel(currency)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
