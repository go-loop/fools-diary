import katex from 'katex';
import { PACKAGES } from './packages';
import type { MathSettings } from '../types';

// Optional chemistry support (\ce, \pu). Harmless if the contrib path differs in your KaTeX version.
try { require('katex/contrib/mhchem'); } catch (e) { /* optional */ }

export interface PreambleIssue { line: number; message: string }
export interface Compiled { macros: Record<string, string>; key: string; issues: PreambleIssue[] }
export interface MathCtx { macros: Record<string, string>; key: string; settings: Pick<MathSettings, 'output' | 'leqno' | 'fleqn' | 'maxExpand'> }
export interface MathError { message: string; hint?: string; position?: number; length?: number }
export interface MathResult { html: string; error?: MathError }

function matchBrace(s: string, i: number) {
  let d = 0;
  for (let k = i; k < s.length; k++) {
    const c = s[k];
    if (c === '\\') { k++; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return k;
  }
  return -1;
}

/** Parses LaTeX preamble definitions into a KaTeX macro table, reporting problems by line. */
export function parsePreamble(src: string) {
  const macros: Record<string, string> = {}, issues: PreambleIssue[] = [];
  const text = (src || '').replace(/(^|[^\\])%.*$/gm, '$1');
  const lineOf = (k: number) => text.slice(0, k).split('\n').length;
  let i = 0;
  const skipLine = (j: number, msg: string) => { const e = text.indexOf('\n', j); issues.push({ line: lineOf(j), message: msg }); i = e < 0 ? text.length : e + 1; };
  while (i < text.length) {
    const rest = text.slice(i);
    const ns = /\S/.exec(rest); if (!ns) break;
    const j = i + ns.index;
    const m = /^\\(newcommand|renewcommand|providecommand|DeclareMathOperator|def|gdef)(\*?)/.exec(text.slice(j));
    if (!m) { skipLine(j, 'Unsupported line: ' + text.slice(j, j + 50).split('\n')[0].trim()); continue; }
    i = j + m[0].length;
    const cmd = m[1], star = m[2];
    let r = text.slice(i), nm: RegExpExecArray | null;
    if (cmd === 'def' || cmd === 'gdef') nm = /^\s*(\\[a-zA-Z@]+|\\.)/.exec(r);
    else nm = /^\s*(?:\{\s*(\\[a-zA-Z@]+|\\.)\s*\}|(\\[a-zA-Z@]+))/.exec(r);
    if (!nm) { skipLine(j, `\\${cmd}: expected a macro name`); continue; }
    const name = nm[1] || nm[2]; i += nm[0].length; r = text.slice(i);
    if (cmd === 'DeclareMathOperator') {
      const b = /^\s*\{/.exec(r); if (!b) { skipLine(j, 'Expected {text}'); continue; }
      const open = i + b[0].length - 1, close = matchBrace(text, open);
      if (close < 0) { skipLine(j, 'Unbalanced braces'); continue; }
      macros[name] = `\\operatorname${star}{${text.slice(open + 1, close)}}`; i = close + 1; continue;
    }
    if (cmd === 'def' || cmd === 'gdef') {
      const p = /^[^{]*/.exec(r)![0]; i += p.length;
      if (p.replace(/#\d/g, '').trim()) issues.push({ line: lineOf(j), message: `${name}: delimited parameters are not supported` });
    } else {
      const ar = /^\s*\[(\d)\]/.exec(r); if (ar) { i += ar[0].length; r = text.slice(i); }
      const df = /^\s*\[([^\]]*)\]/.exec(r); if (df) { i += df[0].length; issues.push({ line: lineOf(j), message: `${name}: optional-argument defaults are not supported by KaTeX; treated as required` }); }
    }
    const b = /^\s*\{/.exec(text.slice(i)); if (!b) { skipLine(j, `${name}: expected {definition}`); continue; }
    const open = i + b[0].length - 1, close = matchBrace(text, open);
    if (close < 0) { skipLine(j, `${name}: unbalanced braces`); continue; }
    macros[name] = text.slice(open + 1, close).trim(); i = close + 1;
  }
  return { macros, issues };
}

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const compiled = new Map<string, Compiled>();
export function buildMacros(ms: Pick<MathSettings, 'macros' | 'packages' | 'customPackages'>, post = ''): Compiled {
  const parts: [string, string][] = [];
  for (const id of ms.packages || []) {
    const p = PACKAGES.find((x) => x.id === id) || (ms.customPackages || []).find((x) => x.id === id);
    if (p) parts.push([p.name, p.macros]);
  }
  parts.push(['Site macros', ms.macros || '']);
  if (post) parts.push(['This post', post]);
  const raw = parts.map((p) => p[1]).join('\u0001');
  const hit = compiled.get(raw); if (hit) return hit;
  const macros: Record<string, string> = {}, issues: PreambleIssue[] = [];
  for (const [n, src] of parts) { const r = parsePreamble(src); Object.assign(macros, r.macros); r.issues.forEach((x) => issues.push({ line: x.line, message: `${n}: ${x.message}` })); }
  const out = { macros, issues, key: hash(raw) };
  if (compiled.size > 100) compiled.clear();
  compiled.set(raw, out);
  return out;
}
export function makeMathCtx(ms: MathSettings, postMacros = ''): MathCtx {
  const c = buildMacros(ms, postMacros);
  return { macros: c.macros, key: c.key, settings: { output: ms.output, leqno: ms.leqno, fleqn: ms.fleqn, maxExpand: ms.maxExpand } };
}

const HINTS: [RegExp, string][] = [
  [/tikz|pgf|xymatrix|xy-pic/i, 'TikZ and xy-pic are not supported. Use a Diagram block (commutative diagrams via \\begin{CD}) or an SVG diagram.'],
  [/subequations|\\begin\{figure|\\begin\{table/i, 'Floating and document-level environments belong in blocks (Image, Table), not inside math.'],
  [/Undefined control sequence: \\(mathbbm|mathds)/, 'Use \\mathbb{…} instead; KaTeX has no bbm/dsfont fonts.'],
  [/Undefined control sequence: \\(newtheorem|usepackage|documentclass)/, 'Preamble commands are not valid inside an expression. Use Settings → Math for macros, and Theorem blocks for theorem environments.'],
  [/can be used only in display mode/i, 'This environment needs display mode: put it in a Math block rather than inline $…$.'],
  [/Undefined control sequence/, 'Check the spelling, or define it as a macro in Settings → Math (or enable a macro package).'],
  [/Expected 'EOF'|Unexpected end of input|Expected '\}'/, 'Look for an unbalanced { } or a missing \\end{…}.'],
];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const trust = (c: any) =>
  c.command === '\\htmlId' ? /^[A-Za-z][\w:.-]*$/.test(c.id)
  : c.command === '\\htmlClass' ? /^[\w -]+$/.test(c.class)
  : c.command === '\\href' ? /^(https?:\/\/|mailto:|#)/i.test(c.url)
  : c.command === '\\url' ? /^https?:\/\//i.test(c.url) : false;

const cache = new Map<string, MathResult>();
export function renderMath(latex: string, display: boolean, ctx: MathCtx): MathResult {
  const k = `${ctx.key}|${display ? 'D' : 'I'}|${ctx.settings.output}|${+ctx.settings.leqno}${+ctx.settings.fleqn}|${latex}`;
  const hit = cache.get(k); if (hit) return hit;
  let res: MathResult;
  try {
    res = { html: katex.renderToString(latex, { displayMode: display, throwOnError: true, output: ctx.settings.output, leqno: ctx.settings.leqno, fleqn: ctx.settings.fleqn, maxExpand: ctx.settings.maxExpand || 1000, macros: { ...ctx.macros }, trust, strict: 'ignore', errorColor: '#cc0000' } as any) };
  } catch (e: any) {
    const message = String(e?.rawMessage || e?.message || e).replace(/^KaTeX parse error: /, '');
    const hint = HINTS.find(([re]) => re.test(message) || re.test(latex))?.[1];
    res = { html: `<span class="math-error" role="alert" title="${esc(message)}"><code>${esc(latex)}</code></span>`, error: { message, hint, position: typeof e?.position === 'number' ? e.position : undefined, length: e?.length } };
  }
  if (cache.size > 3000) cache.clear();
  cache.set(k, res);
  return res;
}
export const katexVersion = (katex as any).version as string;
