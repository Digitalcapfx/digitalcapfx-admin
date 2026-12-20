import type { Locale } from './config';
import { common } from './messages/common';
import { shell } from './messages/shell';
import { ui } from './messages/ui';
import { staff } from './messages/staff';
import { kyc } from './messages/kyc';
import { users } from './messages/users';
import { limits } from './messages/limits';
import { audit } from './messages/audit';
import { rates } from './messages/rates';
import { overview } from './messages/overview';
import { momo } from './messages/momo';
import { queue } from './messages/queue';

const namespaces = {
  common,
  shell,
  ui,
  staff,
  kyc,
  users,
  limits,
  audit,
  rates,
  overview,
  momo,
  queue,
};

type Namespaces = typeof namespaces;
export type Messages = { [K in keyof Namespaces]: Namespaces[K]['fr'] };

function build(locale: Locale): Messages {
  return Object.fromEntries(
    Object.entries(namespaces).map(([key, ns]) => [key, ns[locale]]),
  ) as Messages;
}

export const dictionaries: Record<Locale, Messages> = {
  fr: build('fr'),
  en: build('en'),
};

export * from './config';
