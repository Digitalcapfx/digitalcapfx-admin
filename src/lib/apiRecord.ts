/** A record as the admin API returns it (camelCased by the axios layer, sometimes still snake_case). */
export type ApiRecord = Record<string, unknown>;

/** First non-empty value among `keys`, as a string. */
export function field(o: ApiRecord | null | undefined, ...keys: string[]): string {
  for (const k of keys) {
    const v = o?.[k];
    if (v !== undefined && v !== null && v !== '') return String(v);
  }
  return '';
}

/** Unwraps `{ success, data }` envelopes. */
export function unwrapData<T = ApiRecord>(res: unknown): T | null {
  if (!res || typeof res !== 'object') return null;
  const r = res as ApiRecord;
  return ((r.data ?? r) as T) ?? null;
}
