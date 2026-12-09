export const uid = (n = 10) => {
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const r = new Uint8Array(n);
  (globalThis.crypto || ({} as any)).getRandomValues ? globalThis.crypto.getRandomValues(r) : r.forEach((_, i) => (r[i] = Math.random() * 256));
  return Array.from(r, (b) => a[b % 36]).join('');
};
export const cn = (...c: any[]) => c.filter(Boolean).join(' ');
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const slugify = (s: string) =>
  (s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
/** Series names in non-Latin scripts slugify to nothing, so give those a stable hashed address. */
export const seriesSlugOf = (name?: string) => {
  const n = (name || '').trim();
  return n ? slugify(n) || 'series-' + Array.from(n).reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)!) >>> 0, 7).toString(36) : '';
};
export const escapeHtml = (s: string) => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const stripTags = (s: string) => (s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
export const fmtDate = (ms?: number | null, opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }, locale = 'en-GB') =>
  ms ? new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...opts }).format(new Date(ms)) : '';
export const isoDate = (ms?: number | null) => (ms ? new Date(ms).toISOString() : undefined);
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 220));
export const isObj = (v: any) => v && typeof v === 'object' && !Array.isArray(v);
export function deepMerge<T = any>(base: T, over: any): T {
  if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
  const out: any = { ...base };
  for (const k of Object.keys(over)) out[k] = isObj((base as any)[k]) && isObj(over[k]) ? deepMerge((base as any)[k], over[k]) : over[k] === undefined ? (base as any)[k] : over[k];
  return out;
}
export const getPath = (o: any, p: string) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
export function setPath<T = any>(o: T, p: string, v: any): T {
  const [h, ...rest] = p.split('.');
  const copy: any = Array.isArray(o) ? [...(o as any)] : { ...(o as any) };
  copy[h] = rest.length ? setPath(copy[h] ?? {}, rest.join('.'), v) : v;
  return copy;
}
export function debounce<F extends (...a: any[]) => void>(fn: F, ms: number) {
  let t: any;
  const d = ((...a: any[]) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }) as F & { cancel: () => void };
  d.cancel = () => clearTimeout(t);
  return d;
}
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const toLocalInput = (ms?: number | null) => {
  if (!ms) return '';
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
};
export const fromLocalInput = (v: string) => (v ? new Date(v).getTime() : null);
export const bytes = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB');
