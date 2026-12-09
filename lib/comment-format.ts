import katex from 'katex';
import { escapeHtml } from './utils';

export const COMMENT_MAX = 3000;
const MATH_MAX = 40;

/**
 * Turns an UNTRUSTED plain-text comment into safe HTML. Everything is escaped; the only markup produced is
 * paragraphs, line breaks, `code`, and KaTeX for $…$ / $$…$$ with trust disabled and size/expansion limits.
 */
export function renderComment(body: string, macros: Record<string, string> = {}): string {
  let used = 0;
  const tex = (src: string, display: boolean) => {
    if (++used > MATH_MAX || src.length > 600) return escapeHtml(display ? `$$${src}$$` : `$${src}$`);
    try {
      return katex.renderToString(src, { displayMode: display, throwOnError: true, trust: false, strict: 'ignore', maxExpand: 100, maxSize: 8, macros: { ...macros } } as any);
    } catch (e) { return `<code>${escapeHtml(src)}</code>`; }
  };
  const inline = (s: string) => s
    .split(/(`[^`\n]+`|\$\$[\s\S]+?\$\$|(?<![\\$])\$(?!\s)(?:\\.|[^$\\\n])+?(?<!\s)\$(?!\d))/)
    .map((part, i) => {
      if (i % 2 === 0) return escapeHtml(part.replace(/\\\$/g, '$')).replace(/\n/g, '<br>');
      if (part[0] === '`') return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      return part.startsWith('$$') ? tex(part.slice(2, -2), true) : tex(part.slice(1, -1), false);
    }).join('');
  return (body || '').replace(/\r\n?/g, '\n').slice(0, COMMENT_MAX).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${inline(p)}</p>`).join('');
}

export interface SpamInput { name: string; body: string; honeypot?: string; elapsedMs?: number; blockedWords?: string }
/** Cheap heuristics. 'spam' is quarantined, 'hold' always waits for a human, 'ok' follows the site's moderation setting. */
export function spamVerdict(i: SpamInput): 'ok' | 'hold' | 'spam' {
  if (i.honeypot) return 'spam';
  const text = `${i.name}\n${i.body}`.toLowerCase();
  const links = (text.match(/https?:\/\/|www\./g) || []).length;
  if (links > 4) return 'spam';
  const blocked = (i.blockedWords || '').split(/[\n,]/).map((w) => w.trim().toLowerCase()).filter(Boolean);
  if (blocked.some((w) => text.includes(w))) return 'spam';
  if (links > 0 || (i.elapsedMs ?? 0) < 3000 || /(.)\1{20,}/.test(text)) return 'hold';
  return 'ok';
}
export const commentsClosed = (publishedAt: number | null | undefined, closeAfterDays: number, now = Date.now()) =>
  closeAfterDays > 0 && !!publishedAt && now - publishedAt > closeAfterDays * 864e5;
