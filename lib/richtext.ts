import { stripTags } from './utils';
import { MathCtx, renderMath } from './math/katex';
import { Numbering, resolveRef } from './math/numbering';

const ALLOWED = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'del', 'code', 'sub', 'sup', 'mark', 'a', 'br', 'span', 'kbd', 'small']);
const DROP = new Set(['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'textarea', 'title', 'svg', 'math', 'select', 'head']);
const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i;
export const attrEsc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const attrUnesc = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function parseAttrs(s: string) {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) out[m[1].toLowerCase()] = attrUnesc(m[2] ?? m[3] ?? m[4] ?? '');
  return out;
}

/**
 * Strict allowlist sanitiser for the inline HTML stored in text blocks. Anything unknown is unwrapped, never passed through.
 * Math atoms are kept as empty <span class="imath" data-latex="…"> and expanded at render time.
 */
export function sanitizeInline(html: string): string {
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)|</g;
  const stack: string[] = [];
  let out = '', skip = 0, drop = '', m: RegExpExecArray | null;
  const closeTo = (tag: string) => { const i = stack.lastIndexOf(tag); if (i < 0) return; while (stack.length > i) out += `</${stack.pop()}>`; };
  while ((m = re.exec(html || ''))) {
    if (drop) { if (m[1] && m[2] && m[2].toLowerCase() === drop) drop = ''; continue; } // contents of <script>, <style>… are discarded entirely
    if (m[4] !== undefined) { if (!skip) out += m[4].replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/gi, '&amp;').replace(/>/g, '&gt;'); continue; }
    if (m[2] === undefined) { if (!skip) out += '&lt;'; continue; }
    const closing = !!m[1], tag = m[2].toLowerCase();
    if (skip) { if (tag === 'span') { if (closing) { if (--skip === 0) { stack.pop(); out += '</span>'; } } else skip++; } continue; }
    if (DROP.has(tag) && !closing) { if (!/\/\s*$/.test(m[3] || '')) drop = tag; continue; }
    if (!ALLOWED.has(tag)) continue;
    if (closing) { closeTo(tag); continue; }
    const at = parseAttrs(m[3] || '');
    if (tag === 'br') { out += '<br>'; continue; }
    if (tag === 'span') {
      if (at.class === 'imath') { out += `<span class="imath" data-latex="${attrEsc((at['data-latex'] || '').slice(0, 2000))}">`; stack.push('span'); skip = 1; }
      continue;
    }
    if (tag === 'a') {
      const href = (at.href || '').trim();
      out += SAFE_HREF.test(href) ? `<a href="${attrEsc(href)}"${at.target === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : ''}>` : '<a>';
    } else out += `<${tag}>`;
    stack.push(tag);
  }
  while (stack.length) out += `</${stack.pop()}>`;
  return out;
}

export const REF_RE = /\\(ref|eqref|autoref|cref|Cref|cite)\{([^{}]+)\}/g;
export interface InlineCtx { math: MathCtx; numbering: Numbering; /** Admin editor only (see RenderCtx.rawMath). */ rawMath?: boolean }

/** \eqref{…}/\ref{…} inside math become clickable \href links to the numbered target. */
export function mathRefs(latex: string, n: Numbering) {
  return latex.replace(REF_RE, (_, cmd, label) => {
    const r = resolveRef(n, cmd, label.trim());
    return r.ok ? `\\href{${r.href}}{\\text{${r.text}}}` : '\\text{??}';
  });
}
const link = (cmd: string, label: string, n: Numbering) => {
  const r = resolveRef(n, cmd, label.trim());
  return r.ok ? `<a class="xref" href="${attrEsc(r.href)}">${r.text}</a>` : `<span class="xref-missing" title="Unknown label “${attrEsc(label)}”">${r.text}</span>`;
};
/** Sanitises, expands inline math atoms with KaTeX, and resolves \ref / \eqref / \cite in the text. */
export function renderInline(html: string, ctx: InlineCtx): string {
  return sanitizeInline(html)
    .split(/(<span class="imath"[^>]*><\/span>|<[^>]+>)/)
    .map((tok, i) => {
      if (i % 2 === 0) return tok.replace(REF_RE, (_, cmd, label) => cmd === 'cite' ? '[' + label.split(',').map((l: string) => link('cite', l, ctx.numbering).replace(/^(<a[^>]*>)\[(\d+)\](<\/a>)$/, '$1$2$3')).join(', ') + ']' : link(cmd, label, ctx.numbering));
      const mm = /^<span class="imath" data-latex="([^"]*)"><\/span>$/.exec(tok);
      if (mm && ctx.rawMath) return `<span class="imath"><span class="imath-src">$${attrEsc(attrUnesc(mm[1]))}$</span></span>`;
      return mm ? `<span class="imath">${renderMath(mathRefs(attrUnesc(mm[1]), ctx.numbering), false, ctx.math).html}</span>` : tok;
    })
    .join('');
}
export const inlineText = (html: string) => stripTags(sanitizeInline(html || '').replace(/<span class="imath"[^>]*><\/span>/g, ' '));
export const isEmptyHtml = (html?: string) => !stripTags(html || '') && !/imath/.test(html || '');
