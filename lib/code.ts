import { CodeEntry } from './types';
import { parseAttrs } from './richtext';

export interface PageCtx { kind: 'home' | 'post' | 'page' | 'category' | 'tag' | 'other'; id?: string; slug?: string; categorySlugs?: string[]; tagSlugs?: string[]; path?: string }
export function codeApplies(e: CodeEntry, c: PageCtx): boolean {
  const { kind, value } = e.scope;
  switch (kind) {
    case 'global': return true;
    case 'posts': return c.kind === 'post';
    case 'pages': return c.kind === 'page';
    case 'post': return (c.kind === 'post' || c.kind === 'page') && c.id === value;
    case 'category': return !!value && (c.kind === 'category' ? c.slug === value : !!c.categorySlugs?.includes(value));
    case 'tag': return !!value && (c.kind === 'tag' ? c.slug === value : !!c.tagSlugs?.includes(value));
    case 'path': return !!value && !!c.path && (value.endsWith('*') ? c.path.startsWith(value.slice(0, -1)) : c.path === value);
  }
  return false;
}
/** Everything injected is tagged so the live preview and ?nocustom=<id|1> safe mode can disable it. */
export const guardJs = (js: string, id: string) =>
  `(function(){var q=location.search.match(/[?&]nocustom=([^&]*)/);if(q&&(q[1]==='1'||q[1].split(',').indexOf(${JSON.stringify(id)})>-1))return;try{\n${js.replace(/<\/(script)/gi, '<\\/$1')}\n}catch(e){console.error('[Fools Diary custom JS: '+${JSON.stringify(id)}+']',e)}})();`;
export const guardCss = (css: string) => css.replace(/<\/(style)/gi, '<\\/$1');
export const SAFE_MODE_JS = `(function(){var q=location.search.match(/[?&]nocustom=([^&]*)/);if(!q)return;var ids=q[1].split(',');document.querySelectorAll('[data-fd-code]').forEach(function(n){if(n.tagName!=='SCRIPT'&&(q[1]==='1'||ids.indexOf(n.getAttribute('data-fd-code'))>-1))n.remove()})})();`;

export interface HeadNode { tag: 'meta' | 'link' | 'script' | 'style'; attrs: Record<string, string>; inner?: string }
/** Parses a head snippet into React-friendly nodes (only meta/link/script/style are allowed in the head). */
export function parseHeadHtml(html: string): HeadNode[] {
  const out: HeadNode[] = [], re = /<(meta|link)\b([^>]*?)\/?>|<(script|style)\b([^>]*)>([\s\S]*?)<\/\3\s*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html || ''))) out.push(m[1] ? { tag: m[1].toLowerCase() as any, attrs: parseAttrs(m[2]) } : { tag: m[3].toLowerCase() as any, attrs: parseAttrs(m[4]), inner: m[5] });
  return out;
}
export const SECRETS: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'], [/"private_key"\s*:/, 'a service-account JSON'], [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS access key'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'an API secret key (sk-…)'], [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'a GitHub token'], [/\bxox[baprs]-[A-Za-z0-9-]{10,}/, 'a Slack token'],
  [/\b(SETUP_KEY|CRON_SECRET|FIREBASE_SERVICE_ACCOUNT)\b/, 'a server-only environment variable name'], [/client_secret/i, 'an OAuth client secret'],
];
/** Best-effort guard: custom code is public, so it must never contain credentials. Blocks publishing when matched. */
export const scanSecrets = (code: string) => SECRETS.filter(([re]) => re.test(code)).map(([, l]) => l);
export const MAX_CODE_BYTES = 200 * 1024;
