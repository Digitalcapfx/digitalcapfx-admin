'use client';

import React from 'react';
import { Languages } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { LOCALES } from '@/i18n/config';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t.common.language}
      className={cn(
        'inline-flex items-center gap-1 bg-white/5 border border-white/10 rounded-full p-1 text-[10px] font-bold select-none',
        className,
      )}
    >
      <Languages className="h-3.5 w-3.5 text-slate-500 ml-1.5 mr-0.5" aria-hidden />
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => code !== locale && setLocale(code)}
          aria-pressed={code === locale}
          className={cn(
            'px-2.5 py-1 rounded-full uppercase tracking-wider transition cursor-pointer',
            code === locale ? 'bg-primary-500 text-white' : 'text-slate-400 hover:text-slate-200',
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
