'use client';
import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, placeholder as placeholderExt } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { css, cssLanguage } from '@codemirror/lang-css';
import { javascript, javascriptLanguage, scopeCompletionSource } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { LanguageSupport, StreamLanguage, syntaxTree } from '@codemirror/language';
import { stex } from '@codemirror/legacy-modes/mode/stex';
import { CompletionContext, snippet } from '@codemirror/autocomplete';
import { Diagnostic, linter, lintGutter } from '@codemirror/lint';
import { oneDark } from '@codemirror/theme-one-dark';
import { parse as acorn } from 'acorn';
import { COMMAND_NAMES, ENVIRONMENTS } from '@/lib/math/symbols';
import { MathCtx, renderMath } from '@/lib/math/katex';
import { SECRETS } from '@/lib/code';

export type Lang = 'css' | 'js' | 'html' | 'latex';
export interface EditorApi { insertSnippet: (tpl: string) => void; insertText: (t: string) => void; focus: () => void }
interface Props { value: string; onChange: (v: string) => void; language: Lang; height?: number | string; minHeight?: number; placeholder?: string; mathCtx?: MathCtx; userMacros?: string[]; cssVars?: string[]; apiRef?: React.MutableRefObject<EditorApi | null>; readOnly?: boolean; autoFocus?: boolean }

let macroNames: string[] = [], cssVarNames: string[] = [];
const BASE = [...COMMAND_NAMES].map((n) => ({ label: '\\' + n, type: 'function' }));
function latexComplete(c: CompletionContext) {
  const env = c.matchBefore(/\\begin\{[A-Za-z*]*$/);
  if (env) return { from: env.from + 7, options: ENVIRONMENTS.map((e) => ({ label: e, type: 'keyword', apply: e + '}' })) };
  const w = c.matchBefore(/\\[A-Za-z]*$/);
  if (!w || (w.from === w.to && !c.explicit)) return null;
  return { from: w.from, options: [...BASE, ...macroNames.map((n) => ({ label: n.startsWith('\\') ? n : '\\' + n, type: 'variable', detail: 'macro' }))], validFor: /^\\[A-Za-z]*$/ };
}
function cssVarComplete(c: CompletionContext) {
  const w = c.matchBefore(/var\(--[\w-]*$/) || c.matchBefore(/--[\w-]*$/);
  return w ? { from: w.text.startsWith('var(') ? w.from + 4 : w.from, options: cssVarNames.map((n) => ({ label: n, type: 'variable' })) } : null;
}
const latexLang = () => { const l = StreamLanguage.define(stex); return new LanguageSupport(l, [l.data.of({ autocomplete: latexComplete })]); };

const WARN: [RegExp, string, 'warning' | 'error'][] = [
  [/\beval\s*\(/g, 'eval() is slow and unsafe.', 'warning'], [/document\.write\s*\(/g, 'document.write blocks rendering; build DOM nodes instead.', 'warning'],
  [/\.innerHTML\s*=/g, 'Assigning innerHTML can introduce XSS; prefer textContent or DOM APIs.', 'warning'],
];
const secretLint = (src: string): Diagnostic[] => SECRETS.flatMap(([re, label]) => { const m = re.exec(src); return m ? [{ from: m.index, to: m.index + m[0].length, severity: 'error' as const, message: `Looks like ${label}. Custom code is public — never include credentials.` }] : []; });
function lintFor(lang: Lang, mathCtx?: MathCtx) {
  return (view: EditorView): Diagnostic[] => {
    const src = view.state.doc.toString(), out: Diagnostic[] = [];
    if (lang === 'js') {
      try { acorn(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }); }
      catch (e: any) { const p = Math.min(src.length, typeof e.pos === 'number' ? e.pos : 0); out.push({ from: p, to: Math.min(src.length, p + 1), severity: 'error', message: String(e.message).replace(/\s*\(\d+:\d+\)$/, '') }); }
      for (const [re, message, severity] of WARN) { re.lastIndex = 0; let m; while ((m = re.exec(src))) out.push({ from: m.index, to: m.index + m[0].length, severity, message }); }
    } else if (lang === 'css') {
      syntaxTree(view.state).iterate({ enter: (n) => { if (n.type.isError) out.push({ from: n.from, to: Math.max(n.to, n.from + 1), severity: 'error', message: 'CSS syntax error' }); } });
      const o = (src.match(/\{/g) || []).length, c = (src.match(/\}/g) || []).length;
      if (o !== c) out.push({ from: src.length, to: src.length, severity: 'error', message: `Unbalanced braces: ${o} “{” vs ${c} “}”` });
    } else if (lang === 'latex' && mathCtx && src.trim()) {
      const blank = src.replace(/\\(label|ref|eqref|autoref|cref|cite)\{[^}]*\}|\\(nonumber|notag)(?![a-zA-Z])/g, (m) => ' '.repeat(m.length));
      const r = renderMath(blank, true, mathCtx);
      if (r.error) { const p = Math.min(src.length, r.error.position ?? 0); out.push({ from: p, to: Math.min(src.length, p + Math.max(1, r.error.length || 1)), severity: 'error', message: r.error.message + (r.error.hint ? '\n' + r.error.hint : '') }); }
    }
    return [...out, ...secretLint(src)];
  };
}
export function CodeEditor({ value, onChange, language, height, minHeight = 120, placeholder, mathCtx, userMacros, cssVars, apiRef, readOnly, autoFocus }: Props) {
  const host = useRef<HTMLDivElement>(null), view = useRef<EditorView | null>(null), cb = useRef(onChange);
  cb.current = onChange; macroNames = userMacros || macroNames; cssVarNames = cssVars || cssVarNames;
  useEffect(() => {
    const dark = typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;
    const lang = language === 'css' ? [css(), cssLanguage.data.of({ autocomplete: cssVarComplete })]
      : language === 'js' ? [javascript(), javascriptLanguage.data.of({ autocomplete: scopeCompletionSource(globalThis) })]
      : language === 'html' ? [html()] : [latexLang()];
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup, keymap.of([indentWithTab]), lang, lintGutter(), linter(lintFor(language, mathCtx), { delay: 350 }), EditorView.lineWrapping,
          EditorState.readOnly.of(!!readOnly), placeholder ? placeholderExt(placeholder) : [], dark ? oneDark : [],
          EditorView.theme({ '&': { fontSize: '13.5px', maxHeight: typeof height === 'number' ? height + 'px' : height || '60vh', minHeight: minHeight + 'px', background: 'var(--a-input)', border: '1px solid var(--a-border)', borderRadius: '8px' }, '&.cm-focused': { outline: '2px solid var(--a-accent)' }, '.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', lineHeight: '1.55', overflow: 'auto' }, '.cm-gutters': { background: 'transparent', border: 'none' } }),
          EditorView.updateListener.of((u) => { if (u.docChanged) cb.current(u.state.doc.toString()); }),
        ],
      }),
    });
    view.current = v;
    if (autoFocus) v.focus();
    if (apiRef) apiRef.current = {
      focus: () => v.focus(),
      insertText: (t) => { const s = v.state.selection.main; v.dispatch({ changes: { from: s.from, to: s.to, insert: t }, selection: { anchor: s.from + t.length } }); v.focus(); },
      insertSnippet: (tpl) => { const s = v.state.selection.main; snippet(tpl)({ state: v.state, dispatch: v.dispatch }, null, s.from, s.to); v.focus(); },
    };
    return () => { v.destroy(); view.current = null; };
  }, [language, readOnly, !!mathCtx]); // eslint-disable-line
  useEffect(() => { const v = view.current; if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } }); }, [value]);
  return <div ref={host} className="a-code" />;
}
