export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'fr';
export const LOCALE_COOKIE = 'admin_locale';

/** BCP 47 tags passed to Intl / toLocale*String. */
export const INTL_LOCALE: Record<Locale, string> = {
  fr: 'fr-FR',
  en: 'en-US',
};

export function resolveLocale(value?: string | null): Locale {
  return (LOCALES as readonly string[]).includes(value ?? '') ? (value as Locale) : DEFAULT_LOCALE;
}

// Active locale for code outside React (formatting helpers). Kept in sync by I18nProvider.
let activeLocale: Locale = DEFAULT_LOCALE;
export const getActiveLocale = (): Locale => activeLocale;
export const setActiveLocale = (locale: Locale) => {
  activeLocale = locale;
};
export const getActiveIntlLocale = (): string => INTL_LOCALE[activeLocale];
