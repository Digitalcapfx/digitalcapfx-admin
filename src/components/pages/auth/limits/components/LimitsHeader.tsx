'use client';

import React from 'react';
import { Sliders } from 'lucide-react';
import { useT } from '@/i18n/I18nProvider';

export function LimitsHeader() {
  const l = useT().limits;
  return (
    <div className="border-b border-white/5 pb-3 text-left font-sans">
      <h3 className="font-satoshi font-black text-lg text-white flex items-center space-x-2">
        <Sliders className="h-5 w-5 text-primary-400" />
        <span>{l.title}</span>
      </h3>
      <p className="text-xs text-slate-400 mt-1">
        {l.subtitle}
      </p>
    </div>
  );
}
