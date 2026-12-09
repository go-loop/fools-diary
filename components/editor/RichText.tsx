'use client';
import { useLayoutEffect, useRef } from 'react';
import { attrEsc, attrUnesc, sanitizeInline } from '@/lib/richtext';
import { MathCtx, renderMath } from '@/lib/math/katex';
import { cn, escapeHtml } from '@/lib/utils';
import { EditorApi, useEd } from './ctx';

const ATOM = /<span class="imath" data-latex="([^"]*)"><\/span>/g, ZW = '\u200b';
/** What goes inside an inline-math atom: the rendered formula, or (admin raw view) its LaTeX source. Never saved: serialize() empties atoms. */
export const atomInner = (latex: string, m: MathCtx, raw = false) => raw ? `<span class="imath-src">$${escapeHtml(latex)}$</span>` : renderMath(latex, false, m).html;
export const atomHtml = (latex: string, m: MathCtx, raw = false) => `<span class="imath" contenteditable="false" data-latex="${attrEsc(latex)}">${atomInner(latex, m, raw)}</span>${ZW}`;
export const hydrate = (html: string, m: MathCtx, raw = false) => sanitizeInline(html).replace(ATOM, (_, l) => atomHtml(attrUnesc(l), m, raw));
export function serialize(root: HTMLElement) {
  const c = root.cloneNode(true) as HTMLElement;
  c.querySelectorAll('.imath').forEach((n) => { n.innerHTML = ''; n.removeAttribute('contenteditable'); });
  return sanitizeInline(c.innerHTML.replace(/\u200b/g, '')).replace(/(<br>)+$/, '');
}
const isEmpty = (el: HTMLElement) => !(el.textContent || '').replace(/\u200b/g, '') && !el.querySelector('.imath');
export function caretToEnd(el: HTMLElement) { el.focus(); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r); }
function splitAtCaret(el: HTMLElement): [string, string] {
  const s = getSelection(); if (!s?.rangeCount) return [serialize(el), ''];
  const r = s.getRangeAt(0), a = document.createRange(), b = document.createRange();
  a.selectNodeContents(el); a.setEnd(r.startContainer, r.startOffset); b.selectNodeContents(el); b.setStart(r.endContainer, r.endOffset);
  const w = (g: Range) => { const d = document.createElement('div'); d.appendChild(g.cloneContents()); return serialize(d); };
  return [w(a), w(b)];
}
/** Typing $x^2$ turns it into an inline-math atom as soon as the closing $ is typed. */
function autoMath(m: MathCtx, raw: boolean) {
  const s = getSelection(); if (!s?.rangeCount || !s.isCollapsed) return;
  const n = s.anchorNode; if (!n || n.nodeType !== 3) return;
  const text = (n as Text).data.slice(0, s.anchorOffset), mm = /(^|[^\\$])\$([^$\n]{1,300})\$$/.exec(text);
  if (!mm || /^\s|\s$/.test(mm[2])) return;
  const r = document.createRange(); r.setStart(n, text.length - mm[2].length - 2); r.setEnd(n, s.anchorOffset); r.deleteContents();
  const t = document.createElement('div'); t.innerHTML = atomHtml(mm[2], m, raw);
  const frag = document.createDocumentFragment(); let last: Node | null = null; while (t.firstChild) { last = t.firstChild; frag.appendChild(last); }
  r.insertNode(frag);
  if (last && last.nodeType === 3) { const c = document.createRange(); c.setStart(last, 1); c.collapse(true); s.removeAllRanges(); s.addRange(c); }
}
interface Props { value: string; onChange: (html: string) => void; placeholder?: string; className?: string; style?: React.CSSProperties; label?: string; singleLine?: boolean; onSplit?: (before: string, after: string) => void; onEnter?: () => void; onBackspaceEmpty?: () => void; onSlash?: () => void }
export function RichText({ value, onChange, placeholder, className, style, label, singleLine, onSplit, onEnter, onBackspaceEmpty, onSlash }: Props) {
  const ed = useEd(), ref = useRef<HTMLDivElement>(null), last = useRef<string | null>(null), mk = useRef('');
  const math = ed.renderCtx.math, raw = ed.rawMath, rm = useRef(false);
  useLayoutEffect(() => { // controlled from outside only when the value really changed (undo, restore…) or macros changed
    const el = ref.current!;
    if (last.current !== value || mk.current !== math.key) { el.innerHTML = hydrate(value || '', math, raw); last.current = value; mk.current = math.key; rm.current = raw; }
    else if (rm.current !== raw) { // raw/rendered toggle: swap each atom in place so the caret and selection stay where they were
      el.querySelectorAll<HTMLElement>('.imath').forEach((n) => { n.innerHTML = atomInner(n.getAttribute('data-latex') || '', math, raw); });
      rm.current = raw;
    }
  });
  const emit = () => { const h = serialize(ref.current!); last.current = h; onChange(h); };
  return (
    <div ref={ref} className={cn('be-rt', className)} style={style} contentEditable suppressContentEditableWarning role="textbox" aria-multiline={!singleLine} aria-label={label} data-rt="" data-placeholder={placeholder} spellCheck={ed.settings.writing.spellcheck}
      onInput={() => { const el = ref.current!; autoMath(math, raw); if (onSlash && el.textContent === '/') { el.innerHTML = ''; emit(); onSlash(); return; } emit(); }}
      onKeyDown={(e) => {
        const el = ref.current!;
        if (e.key === 'Enter' && !(e.shiftKey && !singleLine)) { e.preventDefault(); if (onSplit) { const [a, b] = splitAtCaret(el); onSplit(a, b); } else onEnter?.(); }
        else if (e.key === 'Backspace' && onBackspaceEmpty && isEmpty(el)) { e.preventDefault(); onBackspaceEmpty(); }
      }}
      onPaste={(e) => {
        e.preventDefault();
        const t = e.clipboardData.getData('text/plain').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        document.execCommand('insertHTML', false, t.replace(/\$([^$\n]{1,300}?)\$/g, (m0, l) => (/^\s|\s$/.test(l) ? m0 : atomHtml(attrUnesc(l), math, raw))).replace(/\r?\n/g, singleLine ? ' ' : '<br>'));
      }}
      onClick={(e) => {
        const a = (e.target as HTMLElement).closest('.imath') as HTMLElement | null;
        if (!a) return;
        ed.editMath(a.getAttribute('data-latex') || '').then((res) => {
          if (res === null) return;
          if (!res.trim()) a.remove(); else { a.setAttribute('data-latex', res); a.innerHTML = atomInner(res, math, raw); }
          emit();
        });
      }} />
  );
}

/* ---- formatting commands used by the toolbar (operate on the focused RichText) ---- */
export const activeRT = () => (document.activeElement as HTMLElement | null)?.closest?.('[data-rt]') as HTMLElement | null;
export const fmt = (cmd: string) => { if (activeRT()) document.execCommand(cmd); };
const fire = (el: HTMLElement) => el.dispatchEvent(new Event('input', { bubbles: true }));
export function fmtCode() {
  const el = activeRT(), s = getSelection(); if (!el || !s?.rangeCount || s.isCollapsed) return;
  const r = s.getRangeAt(0), c = document.createElement('code'); c.appendChild(r.extractContents()); r.insertNode(c); s.removeAllRanges(); fire(el);
}
async function withSelection(fn: (el: HTMLElement, range: Range | null, text: string) => Promise<void>) {
  const el = activeRT(), s = getSelection(); if (!el) return;
  const range = s?.rangeCount ? s.getRangeAt(0).cloneRange() : null;
  await fn(el, range, s?.toString() || '');
  el.focus(); if (range && s) { s.removeAllRanges(); s.addRange(range); }
}
export const fmtLink = (ed: EditorApi) => withSelection(async (el, range) => {
  const url = await ed.askText('Link', 'https://', 'Address (leave empty to remove the link)');
  if (url === null) return; el.focus(); const s = getSelection()!; if (range) { s.removeAllRanges(); s.addRange(range); }
  if (!url.trim()) document.execCommand('unlink'); else document.execCommand('createLink', false, url.trim());
});
export const fmtMath = (ed: EditorApi) => withSelection(async (el, range, text) => {
  const latex = await ed.editMath(text); if (!latex?.trim() || !range) return;
  el.focus(); const s = getSelection()!; s.removeAllRanges(); s.addRange(range); range.deleteContents();
  const t = document.createElement('div'); t.innerHTML = atomHtml(latex, ed.renderCtx.math, ed.rawMath); const f = document.createDocumentFragment(); while (t.firstChild) f.appendChild(t.firstChild);
  range.insertNode(f); range.collapse(false); fire(el);
});
export const insertText = (text: string) => { const el = activeRT(); if (!el) return; document.execCommand('insertText', false, text); };
