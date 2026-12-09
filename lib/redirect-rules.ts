export interface Redirect { id?: string; from: string; to: string; permanent: boolean; createdAt?: number; auto?: boolean }

/** Site-relative source path, normalised. Returns null if it may not be redirected. */
export function normalizeFrom(input: string): string | null {
  let p = String(input || '').trim();
  p = p.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0];
  if (!p.startsWith('/')) p = '/' + p;
  p = p.replace(/\/{2,}/g, '/').replace(/(.)\/+$/, '$1');
  if (p === '/' || p.length > 300 || /[\s\\<>"]/.test(p) || /^\/(admin|api|preview|_next)(\/|$)/i.test(p)) return null;
  return p;
}
/** Destination: a path on this site or an absolute http(s) address. */
export function normalizeTo(input: string): string | null {
  const t = String(input || '').trim();
  if (!t || t.length > 600 || /[\s\\<>"]/.test(t)) return null;
  if (/^https?:\/\/[^/]+/i.test(t)) return t;
  if (t.startsWith('/') && !t.startsWith('//')) return t;
  return null;
}
/** Follows existing rules to make sure adding from → to cannot loop. */
export function makesLoop(rules: Redirect[], from: string, to: string) {
  const map = new Map(rules.map((r) => [r.from, r.to]));
  map.set(from, to);
  const seen = new Set<string>([from]);
  let cur: string | undefined = to;
  while (cur) {
    if (seen.has(cur)) return true;
    seen.add(cur);
    cur = map.get(cur);
  }
  return false;
}
