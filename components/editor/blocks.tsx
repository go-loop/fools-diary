'use client';
import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Copy, GripVertical, Layers, Plus, Trash2 } from 'lucide-react';
import type { Block } from '@/lib/types';
import { getDef } from '@/lib/blocks/registry';
import { makeBlock } from '@/lib/blocks/utils';
import { buildRenderCtx } from '@/lib/render-ctx';
import { expandReusable } from '@/lib/blocks/utils';
import { LANGUAGES } from '@/lib/highlight';
import { CD_TEMPLATES } from '@/lib/math/symbols';
import { cn, stripTags } from '@/lib/utils';
import { Blocks, embedSrc } from '../render/BlockRenderer';
import { CodeEditor, EditorApi as CodeApi } from '../admin/CodeEditor';
import { useQuery } from '@/lib/admin/hooks';
import { collection, query, where } from 'firebase/firestore';
import { fbDb } from '@/lib/firebase/client';
import { Palette } from './MathTools';
import { RichText, caretToEnd } from './RichText';
import { EditorApi, useEd } from './ctx';

type P = { b: Block; ed: EditorApi; selected: boolean };
const rtOf = (id: string) => `[data-block-id="${id}"] [data-rt]`;
const focusLater = (sel: string, i = 0) => setTimeout(() => { const els = document.querySelectorAll<HTMLElement>(sel); els[i] && caretToEnd(els[i]); }, 30);

function Para({ b, ed }: P) {
  const a = b.attrs;
  return <RichText value={a.html || ''} onChange={(h) => ed.patch(b.id, { attrs: { html: h } }, 'h:' + b.id)} placeholder="Type / to choose a block, or $x^2$ for inline maths" className="be-p" style={{ textAlign: a.align }} label="Paragraph"
    onSplit={(x, y) => ed.splitBlock(b.id, x, y)} onBackspaceEmpty={() => ed.removeAndFocusPrev(b.id)} onSlash={() => ed.openInserter({ replaceId: b.id })} />;
}
function Heading({ b, ed, selected }: P) {
  const a = b.attrs, nb = ed.renderCtx.numbering.byBlock[b.id], lv = a.level || 2;
  return (
    <div className="be-heading">
      {selected ? <span className="be-levels" role="group" aria-label="Heading level">{[2, 3, 4, 5].map((l) => <button key={l} type="button" className={cn(lv === l && 'on')} onMouseDown={(e) => e.preventDefault()} onClick={() => ed.patch(b.id, { attrs: { level: l } })}>H{l}</button>)}</span> : null}
      <RichText value={a.html || ''} onChange={(h) => ed.patch(b.id, { attrs: { html: h } }, 'h:' + b.id)} placeholder="Heading" className={`be-h be-h${lv}`} style={{ textAlign: a.align }} label={`Heading level ${lv}`} singleLine
        onEnter={() => ed.insert(makeBlock('paragraph'), { afterId: b.id })} onBackspaceEmpty={() => ed.removeAndFocusPrev(b.id)} />
      {nb?.number ? <span className="be-num">§{nb.number}</span> : null}
    </div>
  );
}
function ListBlock({ b, ed }: P) {
  const a = b.attrs, items: string[] = a.items?.length ? a.items : [''], Tag = (a.ordered ? 'ol' : 'ul') as any;
  const set = (n: string[], key?: string) => ed.patch(b.id, { attrs: { items: n } }, key);
  return (
    <Tag className="be-list-ed">{items.map((it, i) => (
      <li key={i} className="be-li"><RichText value={it} singleLine placeholder="List item" label={`Item ${i + 1}`} onChange={(h) => set(items.map((x, j) => (j === i ? h : x)), `li:${b.id}:${i}`)}
        onEnter={() => { if (!stripTags(it) && i === items.length - 1 && items.length > 1) { set(items.slice(0, -1)); ed.insert(makeBlock('paragraph'), { afterId: b.id }); } else { set([...items.slice(0, i + 1), '', ...items.slice(i + 1)]); focusLater(`${rtOf(b.id)}`, i + 1); } }}
        onBackspaceEmpty={() => { if (items.length > 1) { set(items.filter((_, j) => j !== i)); focusLater(rtOf(b.id), Math.max(0, i - 1)); } else ed.removeAndFocusPrev(b.id); }} /></li>
    ))}</Tag>
  );
}
const Quote = ({ b, ed }: P) => (
  <blockquote className="be-quote"><RichText value={b.attrs.html || ''} onChange={(h) => ed.patch(b.id, { attrs: { html: h } }, 'h:' + b.id)} placeholder="Quotation" label="Quotation" />
    <input className="be-cite" value={b.attrs.cite || ''} placeholder="Attribution (optional)" aria-label="Attribution" onChange={(e) => ed.patch(b.id, { attrs: { cite: e.target.value } }, 'c:' + b.id)} /></blockquote>
);
function CodeBlock({ b, ed }: P) {
  return (
    <div className="be-codeblock">
      <select value={b.attrs.language || 'plaintext'} aria-label="Language" onChange={(e) => ed.patch(b.id, { attrs: { language: e.target.value } })}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>
      <textarea spellCheck={false} value={b.attrs.code || ''} rows={Math.max(4, (b.attrs.code || '').split('\n').length)} placeholder="Code" aria-label="Code" onChange={(e) => ed.patch(b.id, { attrs: { code: e.target.value } }, 'code:' + b.id)}
        onKeyDown={(e) => { if (e.key === 'Tab') { e.preventDefault(); const t = e.currentTarget, s = t.selectionStart; ed.patch(b.id, { attrs: { code: t.value.slice(0, s) + '  ' + t.value.slice(t.selectionEnd) } }); setTimeout(() => t.setSelectionRange(s + 2, s + 2)); } }} />
      <input className="be-cite" value={b.attrs.caption || ''} placeholder="Caption (optional)" aria-label="Caption" onChange={(e) => ed.patch(b.id, { attrs: { caption: e.target.value } }, 'cap:' + b.id)} />
    </div>
  );
}
function ImageBlock({ b, ed }: P) {
  const a = b.attrs, nb = ed.renderCtx.numbering.byBlock[b.id];
  const choose = async () => { const m = await ed.pickMedia(); if (m) ed.patch(b.id, { attrs: { url: m.url, alt: m.alt || a.alt || '', width: m.width, height: m.height, mediaId: m.id, caption: a.caption || m.caption || '' } }); };
  return (
    <figure className="be-image">
      {a.url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.url} alt={a.alt || ''} onDoubleClick={choose} /> : <button type="button" className="be-drop" onClick={choose}>Choose or upload an image</button>}
      {a.url && !a.alt ? <p className="a-warn">Add alt text in the block settings for accessibility.</p> : null}
      <figcaption>{nb?.text ? <strong>{nb.text}. </strong> : null}<RichText value={a.caption || ''} onChange={(h) => ed.patch(b.id, { attrs: { caption: h } }, 'cap:' + b.id)} singleLine placeholder="Caption" label="Caption" /></figcaption>
    </figure>
  );
}
const MODES: [string, string][] = [['display', 'Display (unnumbered)'], ['equation', 'Numbered equation'], ['align', 'Aligned lines, numbered'], ['gather', 'Centred lines, numbered'], ['multline', 'Long equation (multline)']];
function MathBlock({ b, ed, selected }: P) {
  const a = b.attrs, api = useRef<CodeApi | null>(null), [pal, setPal] = useState(false), warns = ed.renderCtx.numbering.math[b.id]?.warnings || [];
  const prev = <Blocks blocks={[b]} ctx={ed.renderCtx} />;
  if (!selected) return <div className="be-math-view" aria-label="Equation. Select to edit.">{prev}</div>;
  return (
    <div className="be-math">
      <div className="be-math-tools">
        <select value={a.mode || 'display'} aria-label="Environment" onChange={(e) => ed.patch(b.id, { attrs: { mode: e.target.value } })}>{MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <label className="a-toggle inline"><input type="checkbox" checked={!!a.numbered} onChange={(e) => ed.patch(b.id, { attrs: { numbered: e.target.checked } })} /><span>Number</span></label>
        <button type="button" className="a-link" onClick={() => setPal(!pal)}>{pal ? 'Hide' : 'Symbols & templates'}</button>
      </div>
      <div className={cn('be-math-split', ed.rawMath && 'raw')}>
        <CodeEditor value={a.latex || ''} onChange={(v) => ed.patch(b.id, { attrs: { latex: v } }, 'tex:' + b.id)} language="latex" mathCtx={ed.renderCtx.math} userMacros={ed.macroNames} apiRef={api} minHeight={110} height={340} autoFocus placeholder={'\\int_0^1 x^2\\,dx = \\tfrac13 \\label{eq:int}'} />
        {ed.rawMath ? null : <div className="be-math-prev" aria-live="polite">{prev}</div>}
      </div>
      {pal ? <Palette api={api} ctx={ed.renderCtx.math} /> : null}
      {warns.map((w, i) => <p key={i} className="a-warn">{w}</p>)}
      <p className="a-help">Use <code>\label{'{eq:name}'}</code> on a numbered line, then <code>\eqref{'{eq:name}'}</code> anywhere in the article.</p>
    </div>
  );
}
function Container({ b, ed, head }: { b: Block; ed: EditorApi; head?: React.ReactNode }) {
  return <>{head}<BlockList blocks={b.children || []} parentId={b.id} compact /></>;
}
function Theorem({ b, ed }: P) {
  const a = b.attrs, nb = ed.renderCtx.numbering.byBlock[b.id], kind = ed.settings.math.theoremKinds.find((k) => k.id === a.kind);
  return (
    <div className={cn('be-thm', `thm-${kind?.style || 'plain'}`)}>
      <Container b={b} ed={ed} head={
        <div className="be-thm-head">
          <select value={a.kind} aria-label="Environment type" onChange={(e) => ed.patch(b.id, { attrs: { kind: e.target.value } })}>{ed.settings.math.theoremKinds.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select>
          <strong className="be-num">{nb?.text}</strong>
          <RichText value={a.title || ''} onChange={(h) => ed.patch(b.id, { attrs: { title: h } }, 'ti:' + b.id)} singleLine placeholder="Optional name, e.g. Cauchy–Schwarz" label="Theorem name" className="be-thm-title" />
        </div>} />
    </div>
  );
}
const Proof = ({ b, ed }: P) => <div className="be-proof"><Container b={b} ed={ed} head={<div className="be-thm-head"><RichText value={b.attrs.title || 'Proof'} singleLine onChange={(h) => ed.patch(b.id, { attrs: { title: h } }, 'ti:' + b.id)} label="Proof heading" className="be-thm-title" /></div>} /></div>;
function Diagram({ b, ed, selected }: P) {
  const a = b.attrs, nb = ed.renderCtx.numbering.byBlock[b.id];
  return (
    <div className="be-diagram">
      {ed.rawMath && selected && a.kind !== 'svg' ? null : <div className="be-math-view"><Blocks blocks={[b]} ctx={ed.renderCtx} /></div>}
      {selected ? <>
        <div className="be-math-tools">
          <select value={a.kind} aria-label="Diagram type" onChange={(e) => ed.patch(b.id, { attrs: { kind: e.target.value, source: e.target.value === 'svg' ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><circle cx="50" cy="50" r="30" fill="none" stroke="currentColor"/></svg>' : a.source } })}><option value="cd">Commutative diagram (CD)</option><option value="svg">SVG image</option></select>
          {a.kind !== 'svg' ? <select value="" aria-label="Template" onChange={(e) => e.target.value && ed.patch(b.id, { attrs: { source: CD_TEMPLATES[+e.target.value].source } })}><option value="">Insert template…</option>{CD_TEMPLATES.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}</select> : null}
        </div>
        <CodeEditor value={a.source || ''} onChange={(v) => ed.patch(b.id, { attrs: { source: v } }, 'src:' + b.id)} language={a.kind === 'svg' ? 'html' : 'latex'} minHeight={110} height={260} />
        {a.kind !== 'svg' ? <p className="a-help">Arrows: <code>@&gt;f&gt;&gt;</code> right, <code>@&lt;f&lt;&lt;</code> left, <code>@VfVV</code> down, <code>@AfAA</code> up, <code>@=</code> equals, <code>@.</code> empty. Separate rows with <code>\\</code>.</p> : <p className="a-help">SVG is shown as an image, so scripts in it never run.</p>}
      </> : null}
      <figcaption>{nb?.text ? <strong>{nb.text}. </strong> : null}<RichText value={a.caption || ''} onChange={(h) => ed.patch(b.id, { attrs: { caption: h } }, 'cap:' + b.id)} singleLine placeholder="Caption" label="Caption" /></figcaption>
    </div>
  );
}
function Table({ b, ed, selected }: P) {
  const a = b.attrs, rows: string[][] = a.rows || [['']], set = (r: string[][], k?: string) => ed.patch(b.id, { attrs: { rows: r } }, k);
  return (
    <div className="be-table">
      {selected ? <div className="be-math-tools">
        <button type="button" className="a-btn sm" onClick={() => set([...rows, rows[0].map(() => '')])}>+ Row</button><button type="button" className="a-btn sm" onClick={() => rows.length > 1 && set(rows.slice(0, -1))}>− Row</button>
        <button type="button" className="a-btn sm" onClick={() => set(rows.map((r) => [...r, '']))}>+ Column</button><button type="button" className="a-btn sm" onClick={() => rows[0].length > 1 && set(rows.map((r) => r.slice(0, -1)))}>− Column</button></div> : null}
      <div className="table-wrap"><table><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => React.createElement(a.header && i === 0 ? 'th' : 'td', { key: j }, <RichText value={c} singleLine label={`Row ${i + 1}, column ${j + 1}`} onChange={(h) => set(rows.map((x, ri) => (ri === i ? x.map((y, ci) => (ci === j ? h : y)) : x)), `c:${b.id}:${i}:${j}`)} />))}</tr>)}</tbody></table></div>
      <RichText value={a.caption || ''} onChange={(h) => ed.patch(b.id, { attrs: { caption: h } }, 'cap:' + b.id)} singleLine placeholder="Table caption (optional)" label="Caption" className="be-cap" />
    </div>
  );
}
function Columns({ b, ed, selected }: P) {
  const cols = b.children || [];
  return (
    <div>
      {selected ? <div className="be-math-tools"><button type="button" className="a-btn sm" disabled={cols.length >= 4} onClick={() => ed.patch(b.id, { children: [...cols, makeBlock('column')] })}>+ Column</button><button type="button" className="a-btn sm" disabled={cols.length <= 1} onClick={() => ed.patch(b.id, { children: cols.slice(0, -1) })}>− Column</button></div> : null}
      <div className="be-cols" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))`, gap: b.attrs.gap ?? 24 }}>{cols.map((c) => <div key={c.id} className="be-col"><BlockList blocks={c.children || []} parentId={c.id} compact /></div>)}</div>
    </div>
  );
}
const Group = ({ b, ed }: P) => <div className="be-group"><Container b={b} ed={ed} /></div>;
const Callout = ({ b, ed }: P) => <div className={cn('be-callout', `callout-${b.attrs.tone}`)}><input className="be-cite" value={b.attrs.title || ''} placeholder="Title (optional)" aria-label="Callout title" onChange={(e) => ed.patch(b.id, { attrs: { title: e.target.value } }, 'ti:' + b.id)} /><Container b={b} ed={ed} /></div>;
const Details = ({ b, ed }: P) => <div className="be-details"><Container b={b} ed={ed} head={<RichText value={b.attrs.summary || ''} singleLine onChange={(h) => ed.patch(b.id, { attrs: { summary: h } }, 'su:' + b.id)} placeholder="Summary line" label="Summary" className="be-thm-title" />} /></div>;
const Preview = ({ b, ed }: P) => <div className="be-math-view"><Blocks blocks={[b]} ctx={ed.renderCtx} /></div>;
function Biblio({ b, ed }: P) {
  const es: any[] = b.attrs.entries || [], set = (n: any[], k?: string) => ed.patch(b.id, { attrs: { entries: n } }, k);
  return (
    <div className="be-bib">
      <input className="be-cite" value={b.attrs.title || ''} aria-label="Heading" onChange={(e) => ed.patch(b.id, { attrs: { title: e.target.value } }, 'ti:' + b.id)} />
      {es.map((e, i) => <div key={i} className="be-bib-row"><span className="be-num">[{i + 1}]</span><input aria-label="Citation key" value={e.key} placeholder="key" onChange={(x) => set(es.map((y, j) => (j === i ? { ...y, key: x.target.value.replace(/[^\w:.-]/g, '') } : y)), `k:${b.id}:${i}`)} />
        <RichText value={e.html} singleLine placeholder="Author, Title, Journal, Year" label="Reference" onChange={(h) => set(es.map((y, j) => (j === i ? { ...y, html: h } : y)), `r:${b.id}:${i}`)} /><button type="button" className="a-icon" aria-label="Remove reference" onClick={() => set(es.filter((_, j) => j !== i))}><Trash2 size={14} /></button></div>)}
      <button type="button" className="a-btn sm" onClick={() => set([...es, { key: `ref${es.length + 1}`, html: '' }])}>+ Reference</button>
      <p className="a-help">Cite with <code>\cite{'{key}'}</code> in any paragraph.</p>
    </div>
  );
}
function Embed({ b, ed }: P) {
  const src = embedSrc(b.attrs.url || '');
  return <div className="be-embed"><input className="be-cite" value={b.attrs.url || ''} placeholder="YouTube, Vimeo, Desmos or GeoGebra link" aria-label="Embed URL" onChange={(e) => ed.patch(b.id, { attrs: { url: e.target.value } }, 'u:' + b.id)} />{src ? <div className="embed" style={{ aspectRatio: b.attrs.ratio || '16/9' }}><iframe src={src} title="Preview" sandbox="allow-scripts allow-same-origin" /></div> : b.attrs.url ? <p className="a-warn">Only YouTube, Vimeo, Desmos and GeoGebra links can be embedded.</p> : null}</div>;
}
const HtmlBlock = ({ b, ed, selected }: P) => (
  <div className="be-html"><p className="a-help">Runs inside a sandboxed frame: scripts work, but cannot touch this site, its cookies or your account.</p>
    {selected ? <CodeEditor value={b.attrs.html || ''} onChange={(v) => ed.patch(b.id, { attrs: { html: v } }, 'html:' + b.id)} language="html" minHeight={120} height={300} /> : null}
    <iframe className="html-frame" sandbox="allow-scripts" title="Preview" style={{ height: b.attrs.height || 240 }} srcDoc={b.attrs.html || ''} /></div>
);
function Snippet({ b, ed }: P) {
  const { data } = useQuery<any>(() => (ed.role === 'admin' ? query(collection(fbDb(), 'customCode'), where('location', '==', 'inline')) : null), [ed.role]);
  if (ed.role !== 'admin') return <p className="a-help">Trusted snippets can only be changed by administrators.</p>;
  return <div className="be-html"><label className="a-field"><span>Trusted HTML snippet (Custom code → HTML with location “inline”)</span><select value={b.attrs.ref || ''} onChange={(e) => ed.patch(b.id, { attrs: { ref: e.target.value } })}><option value="">Choose…</option>{(data || []).filter((d) => d.type === 'html').map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label></div>;
}
function Reusable({ b, ed }: P) {
  const r = ed.reusable[b.attrs.ref];
  if (!r) return <p className="a-warn">This reusable block no longer exists.</p>;
  const blocks = expandReusable(r.blocks, ed.reusable);
  return <div className="be-reusable"><p className="a-help"><Layers size={13} /> Reusable block “{r.title}” — <a href={`/admin/reusable/${r.id}`} target="_blank" rel="noopener">edit the original</a></p><Blocks blocks={blocks} ctx={{ ...buildRenderCtx(ed.settings, blocks, { preview: true }), rawMath: ed.rawMath }} /></div>;
}
const Unknown = ({ b }: P) => <p className="a-warn">No editor is registered for “{b.type}”.</p>;

const EDIT: Record<string, React.ComponentType<P>> = { paragraph: Para, heading: Heading, list: ListBlock, quote: Quote, code: CodeBlock, image: ImageBlock, math: MathBlock, theorem: Theorem, proof: Proof, diagram: Diagram, table: Table, columns: Columns, group: Group, callout: Callout, details: Details, separator: Preview, toc: Preview, bibliography: Biblio, embed: Embed, html: HtmlBlock, snippet: Snippet, reusable: Reusable };
/** Extension point: provide the editing UI for a custom block type. */
export const registerBlockEdit = (type: string, c: React.ComponentType<P>) => { EDIT[type] = c; };

export function BlockShell({ b }: { b: Block }) {
  const ed = useEd(), sel = ed.selectedId === b.id, def = getDef(b.type), Edit = EDIT[b.type] || Unknown, [over, setOver] = useState(false);
  return (
    <div className={cn('be-block', `be-${b.type}`, sel && 'is-selected', over && 'drag-over')} data-block-id={b.id} onClick={(e) => { e.stopPropagation(); ed.select(b.id); }} onFocusCapture={() => ed.selectedId !== b.id && ed.select(b.id)}
      onDragOver={(e) => { if (ed.dragId && ed.dragId !== b.id) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (ed.dragId) ed.reorder(ed.dragId, b.id); ed.setDragId(null); }}>
      <button type="button" className="be-handle" draggable aria-label="Drag to reorder" title="Drag to reorder" onDragStart={(e) => { e.dataTransfer.setData('text/plain', b.id); ed.setDragId(b.id); }} onDragEnd={() => ed.setDragId(null)}><GripVertical size={15} /></button>
      {sel ? (
        <div className="be-toolbar" role="toolbar" aria-label={`${def?.title || b.type} block`}>
          <span className="be-type">{def?.title || b.type}</span>
          <button type="button" onClick={() => ed.move(b.id, -1)} aria-label="Move up"><ChevronUp size={15} /></button><button type="button" onClick={() => ed.move(b.id, 1)} aria-label="Move down"><ChevronDown size={15} /></button>
          <button type="button" onClick={() => ed.openInserter({ afterId: b.id })} aria-label="Add block after"><Plus size={15} /></button><button type="button" onClick={() => ed.duplicate(b.id)} aria-label="Duplicate"><Copy size={15} /></button>
          {ed.role !== 'author' && b.type !== 'reusable' ? <button type="button" onClick={() => ed.toReusable(b.id)} aria-label="Save as reusable block"><Layers size={15} /></button> : null}
          <button type="button" onClick={() => ed.remove(b.id)} aria-label="Delete block"><Trash2 size={15} /></button>
        </div>
      ) : null}
      <Edit b={b} ed={ed} selected={sel} />
    </div>
  );
}
export function BlockList({ blocks, parentId = null, compact }: { blocks: Block[]; parentId?: string | null; compact?: boolean }) {
  const ed = useEd();
  return (
    <div className={cn('be-list', compact && 'compact')}>
      {blocks.map((b) => <BlockShell key={b.id} b={b} />)}
      <button type="button" className="be-add" onClick={() => ed.openInserter({ afterId: null, parentId })} aria-label="Add block"><Plus size={16} />{!blocks.length ? <span>Add a block</span> : null}</button>
    </div>
  );
}
