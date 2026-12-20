/** A record as the admin API returns it (snake_case, sometimes camelCase). */
export type ApiRecord = Record<string, unknown>;

/** First non-empty value among `keys`, as a string. */
export function field(o: ApiRecord | null | undefined, ...keys: string[]): string {
  for (const k of keys) {
    const v = o?.[k];
    if (v !== undefined && v !== null && v !== '') return String(v);
  }
  return '';
}

export interface TreasuryGap {
  wallet: number;
  ledger: number;
  difference: number;
}

export type QueueKind = 'withdrawal' | 'deposit' | 'kyc' | 'treasury';
export type QueuePriority = 'late' | 'urgent' | 'normal';

export interface QueueItem {
  /** Unique across kinds, e.g. "deposit:<id>". */
  key: string;
  kind: QueueKind;
  id: string;
  priority: QueuePriority;
  /** Minutes since the item was created, or null when the API gives no date. */
  waitMinutes: number | null;
  createdAt: string | null;
  amount: number | null;
  currency: string | null;
  customerName: string;
  customerSub: string;
  subtitle: string;
  /** Lower-cased text the search box matches against. */
  searchText: string;
  raw: ApiRecord;
  treasury?: TreasuryGap;
}

/**
 * Target handling times for MoMo items, in minutes. Past `urgent` an item is
 * flagged urgent; past `late` it counts as overdue.
 */
export const MOMO_SLA = { urgent: 30, late: 120 };

const PRIORITY_RANK: Record<QueuePriority, number> = { late: 0, urgent: 1, normal: 2 };

export function unwrapList(data: unknown): ApiRecord[] {
  const inner = (data as ApiRecord | null)?.data ?? data;
  if (Array.isArray(inner)) return inner as ApiRecord[];
  const nested = (inner as ApiRecord | null)?.items;
  return Array.isArray(nested) ? (nested as ApiRecord[]) : [];
}

function minutesSince(iso: string | null | undefined, now: number): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((now - t) / 60000));
}

function momoPriority(wait: number | null): QueuePriority {
  if (wait === null) return 'normal';
  if (wait >= MOMO_SLA.late) return 'late';
  if (wait >= MOMO_SLA.urgent) return 'urgent';
  return 'normal';
}

const shortId = (id: string | undefined | null) => (id ? id.slice(0, 8) : '—');

interface Labels {
  customerId: (id: string) => string;
  ref: (r: string) => string;
  system: string;
  nombaRecon: string;
  kycManual: string;
}

export function buildQueue(
  sources: { deposits: ApiRecord[]; withdrawals: ApiRecord[]; kyc: ApiRecord[]; recon: ApiRecord | null },
  labels: Labels,
  now = Date.now(),
): QueueItem[] {
  const items: QueueItem[] = [];

  for (const d of sources.deposits) {
    const status = field(d, 'status');
    const id = field(d, 'id');
    if (!id || (status && status !== 'pending')) continue;
    const createdAt = field(d, 'created_at', 'createdAt') || null;
    const wait = minutesSince(createdAt, now);
    const userId = field(d, 'user_id', 'userId');
    const phone = field(d, 'sender_phone', 'senderPhone');
    const name = field(d, 'sender_name', 'senderName');
    const reference = field(d, 'reference');
    const provider = field(d, 'provider');
    items.push({
      key: `deposit:${id}`,
      kind: 'deposit',
      id,
      priority: momoPriority(wait),
      waitMinutes: wait,
      createdAt,
      amount: Number(d.amount) || 0,
      currency: field(d, 'currency') || 'XOF',
      customerName: name || labels.customerId(shortId(userId)),
      customerSub: reference ? labels.ref(reference) : phone,
      subtitle: [provider, phone].filter(Boolean).join(' · '),
      searchText: [id, userId, phone, name, reference, provider].join(' ').toLowerCase(),
      raw: d,
    });
  }

  for (const w of sources.withdrawals) {
    const status = field(w, 'status');
    const id = field(w, 'id');
    if (!id || (status && status !== 'pending')) continue;
    const createdAt = field(w, 'created_at', 'createdAt') || null;
    const wait = minutesSince(createdAt, now);
    const userId = field(w, 'user_id', 'userId');
    const phone = field(w, 'recipient_phone', 'recipientPhone');
    const name = field(w, 'recipient_name', 'recipientName');
    const provider = field(w, 'provider');
    const currency = field(w, 'currency') || 'XOF';
    items.push({
      key: `withdrawal:${id}`,
      kind: 'withdrawal',
      id,
      priority: momoPriority(wait),
      waitMinutes: wait,
      createdAt,
      amount: Number(w.amount) || 0,
      currency,
      customerName: name || labels.customerId(shortId(userId)),
      customerSub: phone,
      subtitle: [provider, currency].filter(Boolean).join(' · '),
      searchText: [id, userId, phone, name, provider].join(' ').toLowerCase(),
      raw: w,
    });
  }

  for (const k of sources.kyc) {
    const id = field(k, 'id', 'user_id', 'userId');
    if (!id) continue;
    const first = field(k, 'first_name', 'firstName');
    const last = field(k, 'last_name', 'lastName');
    const company = field(k, 'company_name', 'companyName');
    const phone = field(k, 'phone_number', 'phoneNumber', 'phone');
    const email = field(k, 'email');
    const name = `${first} ${last}`.trim() || company || shortId(id);
    items.push({
      key: `kyc:${id}`,
      kind: 'kyc',
      id,
      priority: 'normal',
      waitMinutes: null,
      createdAt: null,
      amount: null,
      currency: null,
      customerName: name,
      customerSub: phone || email,
      subtitle: labels.kycManual,
      searchText: [id, name, company, phone, email].join(' ').toLowerCase(),
      raw: k,
    });
  }

  const r = sources.recon;
  if (r) {
    // The axios layer camelCases responses; accept the raw snake_case names too.
    const wallet = Number(field(r, 'nombaWalletBalance', 'nomba_wallet_balance') || 0);
    const ledger = Number(field(r, 'ledgerTotalNgn', 'ledger_total_ngn') || 0);
    const diff = Number(r.difference ?? wallet - ledger);
    if (Number.isFinite(diff) && Math.abs(diff) >= 0.01) {
      items.push({
        key: 'treasury:nomba',
        kind: 'treasury',
        id: 'nomba',
        priority: 'late',
        waitMinutes: null,
        createdAt: null,
        amount: diff,
        currency: field(r, 'currency') || 'NGN',
        customerName: labels.system,
        customerSub: labels.nombaRecon,
        subtitle: labels.nombaRecon,
        searchText: 'nomba treasury trésorerie',
        raw: r,
        treasury: { wallet, ledger, difference: diff },
      });
    }
  }

  return items.sort((a, b) => {
    const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (p !== 0) return p;
    // Longest wait first; items without a date go after dated ones.
    return (b.waitMinutes ?? -1) - (a.waitMinutes ?? -1);
  });
}

export function formatWait(minutes: number | null, dayUnit = 'j'): string {
  if (minutes === null) return '—';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  if (h < 48) return `${h} h ${String(minutes % 60).padStart(2, '0')}`;
  return `${Math.floor(h / 24)} ${dayUnit}`;
}
