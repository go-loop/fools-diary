// Pure helpers for the built-in statistics and the optional Google Analytics tag.
const KNOWN: [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$/, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'X (Twitter)'], [/(^|\.)(facebook\.com|fb\.me)$/, 'Facebook'], [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp'], [/(^|\.)(t\.me|telegram\.org)$/, 'Telegram'], [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn'],
  [/(^|\.)reddit\.com$/, 'Reddit'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/^news\.ycombinator\.com$/, 'Hacker News'],
];

/** Where a visit came from. `ref` is the referring origin, or 'internal'; `tag` is the utm_source of the link. */
export function sourceName(ref: unknown, tag: unknown, siteHost: string): string {
  if (tag === 'newsletter') return 'Newsletter';
  if (ref === 'internal') return 'Within this site';
  let host = '';
  try { host = new URL(String(ref)).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return 'Direct or unknown'; }
  if (host === siteHost.toLowerCase().replace(/^www\./, '')) return 'Within this site';
  return KNOWN.find(([r]) => r.test(host))?.[1] || (/^[a-z0-9.-]{3,60}$/.test(host) ? host : 'Other');
}
export const deviceName = (ua: string) => (/ipad|tablet|android(?!.*mobi)/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Phone' : 'Computer');
export const isBot = (ua: string) => /bot\b|bot\/|crawl|spider|slurp|headless|facebookexternalhit|lighthouse/i.test(ua);
export const gaId = (v: unknown) => { const id = String(v || '').trim().toUpperCase(); return /^G-[A-Z0-9]{4,20}$/.test(id) ? id : ''; };
