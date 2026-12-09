import { Block, MathSettings } from '../types';
import { slugify, stripTags } from '../utils';

export const NUMBERED_ENVS = new Set(['equation', 'align', 'alignat', 'gather', 'flalign', 'multline']);
export const anchorFor = (prefix: string, label: string) => `${prefix}-${label.replace(new RegExp(`^${prefix}[:_-]`), '').replace(/[^A-Za-z0-9_-]+/g, '-')}`;

export interface RefInfo { kind: string; number: string; id: string; text: string }
export interface Numbering {
  labels: Record<string, RefInfo>;
  byBlock: Record<string, { id: string; number?: string; text?: string }>;
  math: Record<string, { latex: string; labels: string[]; warnings: string[] }>;
  headings: { id: string; level: number; text: string; number?: string }[];
  cites: Record<string, number>;
  warnings: { blockId?: string; message: string }[];
}
export interface NumberingOpts { ms: Pick<MathSettings, 'numberWithin' | 'sharedCounter' | 'theoremKinds'>; numberSections: boolean }

/** Splits an environment body on top-level `\\` (ignores nested braces and nested environments). */
export function splitRows(body: string) {
  const rows: string[] = [], seps: string[] = [];
  let depth = 0, env = 0, cur = '', i = 0;
  while (i < body.length) {
    const c = body[i];
    if (c === '\\') {
      if (body[i + 1] === '\\') {
        if (depth === 0 && env === 0) {
          let sep = '\\\\', j = i + 2;
          const m = /^\*?\s*\[[^\]]*\]/.exec(body.slice(j));
          if (m) { sep += m[0]; j += m[0].length; }
          rows.push(cur); seps.push(sep); cur = ''; i = j; continue;
        }
        cur += '\\\\'; i += 2; continue;
      }
      const m = /^\\(begin|end)\s*\{[^}]*\}/.exec(body.slice(i));
      if (m) { env += m[1] === 'begin' ? 1 : -1; cur += m[0]; i += m[0].length; continue; }
      cur += body.slice(i, i + 2); i += 2; continue;
    }
    if (c === '{') depth++; else if (c === '}') depth--;
    cur += c; i++;
  }
  rows.push(cur);
  return { rows, seps };
}

/**
 * Prepares a Math block for KaTeX: strips \label, applies automatic equation numbers (as explicit \tag, so numbers are
 * global across the whole article instead of restarting per expression) and records the labels for cross-references.
 */
export function processMath(src: string, mode: string, numbered: boolean, next: () => string) {
  const labels: { label: string; number: string; id: string }[] = [], warnings: string[] = [];
  const s = (src || '').trim();
  let env: string | null = null, body = s, prefix = '';
  const m = /^\\begin\{([A-Za-z]+\*?)\}([\s\S]*)\\end\{\1\}$/.exec(s);
  if (m) { env = m[1]; body = m[2]; }
  else if (['equation', 'align', 'gather', 'multline'].includes(mode)) env = mode;
  else if (numbered || /\\label\{/.test(s)) env = 'equation';
  if (!env) return { latex: s, labels, warnings };
  const star = env.endsWith('*'), base = env.replace('*', '');
  if (base === 'alignat') { const am = /^\s*\{\d+\}/.exec(body); if (am) { prefix = am[0]; body = body.slice(am[0].length); } }
  if (!NUMBERED_ENVS.has(base) || star) {
    if (/\\label\{/.test(body)) warnings.push('\\label is only meaningful inside numbered environments (equation, align, gather…).');
    const stripped = body.replace(/\\label\{[^}]*\}/g, '');
    return { latex: m ? `\\begin{${env}}${prefix}${stripped}\\end{${env}}` : stripped, labels, warnings };
  }
  const { rows, seps } = splitRows(body);
  const out: string[] = [];
  rows.forEach((row, i) => {
    let r = row;
    const lm = /\\label\{([^}]*)\}/.exec(r), label = lm ? lm[1].trim() : '';
    r = r.replace(/\\label\{[^}]*\}/g, '');
    const nonum = /\\(nonumber|notag)(?![a-zA-Z])/.test(r);
    r = r.replace(/\\(nonumber|notag)(?![a-zA-Z])/g, '');
    const tm = /\\tag\*?\{([^}]*)\}/.exec(r);
    const isLast = i === rows.length - 1;
    const empty = !r.replace(/\\tag\*?\{[^}]*\}/g, '').trim();
    if (empty && isLast && rows.length > 1) { out.push(r); return; }
    if (tm) { if (label) labels.push({ label, number: tm[1], id: anchorFor('eq', label) }); }
    else if (!nonum && (base !== 'multline' || isLast)) {
      const n = next(), id = label ? anchorFor('eq', label) : '';
      r = r.trimEnd() + `\\tag{${id ? `\\htmlId{${id}}{${n}}` : n}}`;
      if (label) labels.push({ label, number: n, id });
    } else if (label) warnings.push(`Label “${label}” is on an unnumbered line, so it cannot be referenced.`);
    out.push(r);
  });
  const target = base === 'multline' ? 'gather*' : base === 'flalign' ? 'align*' : base + '*';
  return { latex: `\\begin{${target}}${prefix}${out.map((r, i) => r + (seps[i] ?? '')).join('')}\\end{${target}}`, labels, warnings };
}

export function buildNumbering(blocks: Block[], o: NumberingOpts): Numbering {
  const N: Numbering = { labels: {}, byBlock: {}, math: {}, headings: [], cites: {}, warnings: [] };
  const sec = [0, 0, 0], thm: Record<string, number> = {}, fig: Record<string, number> = {};
  let eq = 0;
  const within = (n: number) => (o.ms.numberWithin === 'section' && sec[0] ? `${sec[0]}.${n}` : String(n));
  const add = (label: string, info: RefInfo, blockId: string) => {
    if (!label) return;
    if (N.labels[label]) N.warnings.push({ blockId, message: `Duplicate label “${label}”.` });
    else N.labels[label] = info;
  };
  const visit = (b: Block) => {
    const a = b.attrs || {};
    switch (b.type) {
      case 'heading': {
        const level = a.level || 2, text = stripTags(a.html || '');
        let number: string | undefined;
        if (level >= 2 && level <= 4) {
          sec[level - 2]++; for (let k = level - 1; k < 3; k++) sec[k] = 0;
          number = sec.slice(0, level - 1).join('.');
          if (level === 2 && o.ms.numberWithin === 'section') { eq = 0; for (const k in thm) delete thm[k]; }
        }
        const id = a.anchor || b.style?.anchor || (a.label ? anchorFor('sec', a.label) : `sec-${slugify(text) || b.id}`);
        N.byBlock[b.id] = { id, number: o.numberSections ? number : undefined };
        N.headings.push({ id, level, text, number: o.numberSections ? number : undefined });
        if (a.label && number) add(a.label, { kind: 'section', number, id, text: `Section ${number}` }, b.id);
        break;
      }
      case 'theorem': {
        const k = o.ms.theoremKinds.find((x) => x.id === a.kind), label = k?.label || (a.kind ? a.kind[0].toUpperCase() + a.kind.slice(1) : 'Theorem');
        let number = '';
        if (a.numbered !== false) { const key = o.ms.sharedCounter ? 'thm' : a.kind; thm[key] = (thm[key] || 0) + 1; number = within(thm[key]); }
        const id = a.label ? anchorFor('thm', a.label) : `thm-${b.id}`, text = number ? `${label} ${number}` : label;
        N.byBlock[b.id] = { id, number, text };
        if (a.label) add(a.label, { kind: 'theorem', number, id, text }, b.id);
        break;
      }
      case 'image': case 'diagram': case 'table': {
        if (!a.numbered) break;
        const name = b.type === 'table' ? 'Table' : 'Figure';
        fig[name] = (fig[name] || 0) + 1;
        const number = String(fig[name]), id = a.label ? anchorFor('fig', a.label) : `fig-${b.id}`, text = `${name} ${number}`;
        N.byBlock[b.id] = { id, number, text };
        if (a.label) add(a.label, { kind: name.toLowerCase(), number, id, text }, b.id);
        break;
      }
      case 'math': {
        const r = processMath(a.latex || '', a.mode || 'auto', !!a.numbered, () => within(++eq));
        N.math[b.id] = { latex: r.latex, labels: r.labels.map((l) => l.label), warnings: r.warnings };
        r.labels.forEach((l) => add(l.label, { kind: 'equation', number: l.number, id: l.id, text: `Equation (${l.number})` }, b.id));
        r.warnings.forEach((w) => N.warnings.push({ blockId: b.id, message: w }));
        break;
      }
      case 'bibliography': (a.entries || []).forEach((e: any, i: number) => { if (e.key) N.cites[e.key] = i + 1; }); break;
    }
    b.children?.forEach(visit);
  };
  blocks.forEach(visit);
  return N;
}

export type RefCmd = 'ref' | 'eqref' | 'autoref' | 'cref' | 'Cref' | 'cite';
export function resolveRef(n: Numbering, cmd: string, label: string) {
  if (cmd === 'cite') { const num = n.cites[label]; return num ? { ok: true, href: `#ref-${label.replace(/[^\w-]+/g, '-')}`, text: `[${num}]` } : { ok: false, href: '', text: '[?]' }; }
  const info = n.labels[label];
  if (!info) return { ok: false, href: '', text: '??' };
  const text = cmd === 'eqref' ? `(${info.number})` : cmd === 'ref' ? info.number : info.text;
  return { ok: true, href: '#' + info.id, text };
}
