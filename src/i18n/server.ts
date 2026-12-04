import { cookies } from 'next/headers';
import { dictionaries } from './index';
import { LOCALE_COOKIE, resolveLocale, type Locale } from './config';

export async function getServerLocale(): Promise<Locale> {
  const store = await cookies();
  return resolveLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function getServerMessages() {
  return dictionaries[await getServerLocale()];
}
