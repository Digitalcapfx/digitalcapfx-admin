'use client';

import React from 'react';
import { Sliders } from 'lucide-react';

export function LimitsHeader() {
  return (
    <div className="border-b border-white/5 pb-3 text-left font-sans">
      <h3 className="font-satoshi font-black text-lg text-white flex items-center space-x-2">
        <Sliders className="h-5 w-5 text-primary-400" />
        <span>Tier Limitations & Constraint Thresholds</span>
      </h3>
      <p className="text-xs text-slate-400 mt-1">
        Configure default daily transaction limits, max balance caps, and volume constraints per account tier.
      </p>
    </div>
  );
}
