'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { dictionaries, type Messages } from './index';
import { INTL_LOCALE, LOCALE_COOKIE, setActiveLocale, type Locale } from './config';

interface I18nContextValue {
  locale: Locale;
  /** BCP 47 tag for Intl / toLocale*String, e.g. 'fr-FR'. */
  intlLocale: string;
  t: Messages;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // Set during render so formatting helpers called by children already see the right locale.
  setActiveLocale(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      setLocaleState(next);
      // Re-render server components (page metadata) in the new language.
      router.refresh();
    },
    [router],
  );

  const value = useMemo(
    () => ({ locale, intlLocale: INTL_LOCALE[locale], t: dictionaries[locale], setLocale }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

/** Shorthand for the current language's messages. */
export function useT(): Messages {
  return useI18n().t;
}
