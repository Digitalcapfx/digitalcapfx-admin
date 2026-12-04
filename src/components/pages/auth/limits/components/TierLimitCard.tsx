'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { NumberInput } from '@/components/ui/NumberInput';
import { ConfirmModal } from '@/components/shared/ConfirmModal';
import { formatCurrencyByLocale, formatValueByLocale, cn } from '@/lib/utils';
import { useT } from '@/i18n/I18nProvider';

interface TierLimitCardProps {
  limitDetails: any;
  onSaveLimits: (payload: { tier: string; limits: any }) => void;
  isSaving: boolean;
}

export function TierLimitCard({
  limitDetails,
  onSaveLimits,
  isSaving
}: TierLimitCardProps) {
  const t = useT();
  const l = t.limits;
  const tier = limitDetails.tier || 'tier';
  const isBiz = String(tier).toLowerCase() === 'business';

  const rawDailyWithdrawal = limitDetails.daily_withdrawal_usd !== undefined ? limitDetails.daily_withdrawal_usd : limitDetails.dailyWithdrawalUsd || 0;
  const rawPerTx = limitDetails.per_transaction_usd !== undefined ? limitDetails.per_transaction_usd : limitDetails.perTransactionUsd || 0;
  const rawMonthlyVol = limitDetails.monthly_volume_usd !== undefined ? limitDetails.monthly_volume_usd : limitDetails.monthlyVolumeUsd || 0;
  const rawMaxHold = limitDetails.max_holding_balance_usd !== undefined ? limitDetails.max_holding_balance_usd : limitDetails.maxHoldingBalanceUsd || 0;
  const rawDailyCount = limitDetails.daily_transaction_count !== undefined ? limitDetails.daily_transaction_count : limitDetails.dailyTransactionCount || 0;

  const [isEditing, setIsEditing] = useState(false);
  const [dailyWithdrawal, setDailyWithdrawal] = useState('');
  const [perTx, setPerTx] = useState('');
  const [monthlyVol, setMonthlyVol] = useState('');
  const [maxHold, setMaxHold] = useState('');
  const [dailyCount, setDailyCount] = useState('');

  const [isConfirmingSave, setIsConfirmingSave] = useState(false);

  const handleStartEdit = () => {
    setDailyWithdrawal(String(rawDailyWithdrawal));
    setPerTx(String(rawPerTx));
    setMonthlyVol(String(rawMonthlyVol));
    setMaxHold(String(rawMaxHold));
    setDailyCount(String(rawDailyCount));
    setIsEditing(true);
  };

  const handleExecuteSave = () => {
    onSaveLimits({
      tier,
      limits: {
        dailyWithdrawalUsd: Number(dailyWithdrawal),
        perTransactionUsd: Number(perTx),
        monthlyVolumeUsd: Number(monthlyVol),
        maxHoldingBalanceUsd: Number(maxHold),
        dailyTransactionCount: Number(dailyCount)
      }
    });
    setIsConfirmingSave(false);
    setIsEditing(false);
  };

  return (
    <div className="bg-[#0C1224] border border-white/5 rounded-3xl p-6 shadow-xl space-y-4 text-left font-sans flex flex-col justify-between">
      <div className="space-y-4">
        {/* Tier Card Header */}
        <div className="flex justify-between items-center border-b border-white/5 pb-3">
          <div className="flex items-center space-x-2">
            <h4 className="font-satoshi font-extrabold text-base text-white capitalize">{l.tierName(tier)}</h4>
            <span className={cn(
              "text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border font-mono tracking-wider",
              isBiz ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-primary-500/10 border-primary-500/20 text-primary-400"
            )}>
              {isBiz ? l.business : l.individual}
            </span>
          </div>

          {!isEditing && (
            <button 
              onClick={handleStartEdit}
              className="text-xs font-bold text-primary-400 hover:text-primary-300 hover:underline cursor-pointer"
            >
              {l.edit}
            </button>
          )}
        </div>

        {/* Content Form / View */}
        {isEditing ? (
          <div className="space-y-4">
            <NumberInput 
              label={l.dailyWithdrawalInput} 
              value={dailyWithdrawal}
              onChange={(val) => setDailyWithdrawal(val)}
            />
            <NumberInput 
              label={l.perTxInput} 
              value={perTx}
              onChange={(val) => setPerTx(val)}
            />
            <NumberInput 
              label={l.monthlyInput} 
              value={monthlyVol}
              onChange={(val) => setMonthlyVol(val)}
            />
            <NumberInput 
              label={l.maxBalanceInput} 
              value={maxHold}
              onChange={(val) => setMaxHold(val)}
            />
            <NumberInput 
              label={l.dailyCountInput} 
              value={dailyCount}
              onChange={(val) => setDailyCount(val)}
            />

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-white/5">
              <Button 
                size="small" 
                variant="ghost" 
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
              >
                {t.common.cancel}
              </Button>
              <Button 
                size="small" 
                onClick={() => setIsConfirmingSave(true)}
                isLoading={isSaving}
              >
                {l.save}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs divide-y divide-white/[0.03]">
            <div className="flex justify-between items-center py-2">
              <span className="text-slate-400">{l.dailyWithdrawal}</span>
              <span className="font-mono font-bold text-white">
                {formatCurrencyByLocale(rawDailyWithdrawal, 'USD')}
              </span>
            </div>

            <div className="flex justify-between items-center py-2">
              <span className="text-slate-400">{l.perTx}</span>
              <span className="font-mono font-bold text-white">
                {formatCurrencyByLocale(rawPerTx, 'USD')}
              </span>
            </div>

            <div className="flex justify-between items-center py-2">
              <span className="text-slate-400">{l.monthly}</span>
              <span className="font-mono font-bold text-white">
                {formatCurrencyByLocale(rawMonthlyVol, 'USD')}
              </span>
            </div>

            <div className="flex justify-between items-center py-2">
              <span className="text-slate-400">{l.maxBalance}</span>
              <span className="font-mono font-bold text-white">
                {formatCurrencyByLocale(rawMaxHold, 'USD')}
              </span>
            </div>

            <div className="flex justify-between items-center py-2">
              <span className="text-slate-400">{l.dailyCount}</span>
              <span className="font-mono font-bold text-white">
                {formatValueByLocale(rawDailyCount)} {l.perDay}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Save Confirmation Modal */}
      {isConfirmingSave && (
        <ConfirmModal
          open={isConfirmingSave}
          onClose={() => setIsConfirmingSave(false)}
          onConfirm={handleExecuteSave}
          title={l.confirmTitle(tier.toUpperCase())}
          description={l.confirmDesc(tier)}
          variant="warning"
          confirmText={l.confirm}
          isLoading={isSaving}
        />
      )}
    </div>
  );
}
