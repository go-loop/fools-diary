'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { Award, BookOpen, Bold, CheckSquare, ChevronsUpDown, Code, Columns, FileCode, Heading, Image as ImageIcon, Info, Italic, Link as LinkIcon, List, ListTree, Minus, Network, Pilcrow, Play, Puzzle, Quote, Redo2, Search, Sigma, Square, Strikethrough, Subscript, Superscript, Table, Underline, Undo2, RemoveFormatting, Braces } from 'lucide-react';
import type { Block, PostDesign, ReusableBlock, SiteSettings } from '@/lib/types';
import { CATEGORY_LABELS, PATTERNS, allBlocks, getDef } from '@/lib/blocks/registry';
import { cloneBlock, expandReusable, findBlock, insertAfter, insertInto, instantiate, makeBlock, mapTree, moveBlock, patchBlock, removeBlock, reorder, walk } from '@/lib/blocks/utils';
import { buildRenderCtx } from '@/lib/render-ctx';
import { buildMacros } from '@/lib/math/katex';
import { fbDb } from '@/lib/firebase/client';
import { cn, stripTags } from '@/lib/utils';
import { useAuth } from '../admin/AuthProvider';
import { useMediaPicker } from '../admin/MediaHost';
import { SchemaForm } from '../admin/SchemaForm';
import { Modal, useDialogs } from '../admin/ui';
import { BlockList } from './blocks';
import { BLOCK_FIELDS, STYLE_FIELDS } from './fields';
import { MathField } from './MathTools';
import { caretToEnd, fmt, fmtCode, fmtLink, fmtMath, insertText } from './RichText';
import { EdCtx, EditorApi, InsertTarget, useEd } from './ctx';

const ICONS: Record<string, any> = { Pilcrow, Heading, List, Quote, Code, Table, Sigma, Award, CheckSquare, Network, BookOpen, Image: ImageIcon, Play, Columns, Square, Info, ChevronsUpDown, Minus, ListTree, FileCode, Puzzle };
const Ico = ({ name, size = 18 }: { name: string; size?: number }) => { const C = ICONS[name] || Square; return <C size={size} />; };
const caretStart = (el: HTMLElement) => { el.focus(); const r = document.createRange(); r.setStart(el, 0); r.collapse(true); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r); };

export interface ProviderProps {
  blocks: Block[]; setBlocks: (fn: Block[] | ((b: Block[]) => Block[]), key?: string) => void; undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean;
  settings: SiteSettings; macros: string; design: PostDesign; reusable: Record<string, ReusableBlock>; children: React.ReactNode;
  /** Admin-only raw-LaTeX view. Omit both to leave the editor exactly as it was. */
  rawMath?: boolean; onToggleRawMath?: () => void;
}
export function EditorProvider(p: ProviderProps) {
  const { role } = useAuth(), pickMedia = useMediaPicker(), { ask, toast } = useDialogs();
  const [selectedId, select] = useState<string | null>(null), [dragId, setDragId] = useState<string | null>(null);
  const [ins, setIns] = useState<InsertTarget | null>(null), [mathDlg, setMathDlg] = useState<{ latex: string; res: (v: string | null) => void } | null>(null);
  const expanded = useMemo(() => expandReusable(p.blocks, p.reusable), [p.blocks, p.reusable]);
  const baseCtx = useMemo(() => buildRenderCtx(p.settings, expanded, { macros: p.macros, design: p.design, preview: true }), [expanded, p.settings, p.macros, p.design]);
  const rawMath = !!p.rawMath && role === 'admin', renderCtx = useMemo(() => (rawMath ? { ...baseCtx, rawMath: true } : baseCtx), [baseCtx, rawMath]);
  const macroNames = useMemo(() => Object.keys(buildMacros(p.settings.math, p.macros).macros), [p.settings.math, p.macros]);
  const set = p.setBlocks;
  // containers (theorem, proof, callout…) put the caret in their first child so you can start typing the body at once
  const focusId = (id: string, start = false) => setTimeout(() => { const q = (sel: string) => document.querySelector<HTMLElement>(`[data-block-id="${id}"] ${sel}`); const el = q('.be-list [data-rt]') || q('[data-rt]'); if (el) (start ? caretStart : caretToEnd)(el); }, 40);
  const api: EditorApi = {
    blocks: p.blocks, selectedId, select, rawMath, toggleRawMath: role === 'admin' ? p.onToggleRawMath : undefined, settings: p.settings, role: role || '', reusable: p.reusable, renderCtx, macroNames, dragId, setDragId, undo: p.undo, redo: p.redo, canUndo: p.canUndo, canRedo: p.canRedo,
    patch: (id, patch, key) => set((bs) => patchBlock(bs, id, patch), key || `p:${id}`),
    remove: (id) => { set((bs) => { const n = removeBlock(bs, id); return n.length ? n : [makeBlock('paragraph')]; }); if (selectedId === id) select(null); },
    move: (id, d) => set((bs) => moveBlock(bs, id, d)),
    duplicate: (id) => set((bs) => { const b = findBlock(bs, id); return b ? insertAfter(bs, id, cloneBlock(b)) : bs; }),
    reorder: (from, to) => set((bs) => reorder(bs, from, to)),
    insert: (nb, t) => {
      set((bs) => t.replaceId ? mapTree(bs, (b) => (b.id === t.replaceId ? nb : b)) : t.afterId ? insertAfter(bs, t.afterId, nb) : t.parentId ? insertInto(bs, t.parentId, nb) : [...bs, nb]);
      select(nb.id); focusId(nb.id);
    },
    splitBlock: (id, before, after) => { const nb = makeBlock('paragraph', { html: after }); set((bs) => insertAfter(patchBlock(bs, id, { attrs: { html: before } }), id, nb)); select(nb.id); focusId(nb.id, true); },
    removeAndFocusPrev: (id) => {
      if (p.blocks.length === 1 && p.blocks[0].id === id) return;
      const prev = document.querySelector(`[data-block-id="${id}"]`)?.previousElementSibling?.querySelectorAll<HTMLElement>('[data-rt]'), tgt = prev?.[prev.length - 1];
      api.remove(id); if (tgt) setTimeout(() => caretToEnd(tgt), 40);
    },
    openInserter: (t) => setIns(t), pickMedia,
    askText: (title, initial, label) => ask({ title, initial, label }),
    editMath: (latex) => new Promise((res) => setMathDlg({ latex, res })),
    toReusable: async (id) => {
      const b = findBlock(p.blocks, id); if (!b) return;
      const title = await ask({ title: 'Save as reusable block', label: 'Name', initial: getDef(b.type)?.title || 'Block' });
      if (!title) return;
      try { const ref = await addDoc(collection(fbDb(), 'reusableBlocks'), { title, blocks: JSON.parse(JSON.stringify([b])), updatedAt: Date.now() }); set((bs) => mapTree(bs, (x) => (x.id === id ? { ...makeBlock('reusable', { ref: ref.id }), id } : x))); toast('Saved. Edits to the original now update every page that uses it.'); }
      catch (e: any) { toast(e.message, 'err'); }
    },
  };
  return (
    <EdCtx.Provider value={api}>
      {p.children}
      {ins ? <Inserter target={ins} onClose={() => setIns(null)} /> : null}
      {mathDlg ? <MathDialog initial={mathDlg.latex} onDone={(v) => { mathDlg.res(v); setMathDlg(null); }} /> : null}
    </EdCtx.Provider>
  );
}

function MathDialog({ initial, onDone }: { initial: string; onDone: (v: string | null) => void }) {
  const ed = useEd(), [v, setV] = useState(initial);
  return <Modal title="Inline mathematics" wide onClose={() => onDone(null)} footer={<>{initial ? <button className="a-btn danger" onClick={() => onDone('')}>Remove</button> : null}<button className="a-btn" onClick={() => onDone(null)}>Cancel</button><button className="a-btn primary" onClick={() => onDone(v)}>{initial ? 'Update' : 'Insert'}</button></>}><MathField value={v} onChange={setV} ctx={ed.renderCtx.math} macroNames={ed.macroNames} /></Modal>;
}
function Inserter({ target, onClose }: { target: InsertTarget; onClose: () => void }) {
  const ed = useEd(), [q, setQ] = useState(''), [tab, setTab] = useState('blocks');
  const hidden = ed.settings.writing.hiddenBlocks, ql = q.toLowerCase();
  const defs = allBlocks().filter((d) => !hidden.includes(d.type) && (!d.adminOnly || ed.role === 'admin') && (!ql || (d.title + ' ' + d.keywords).toLowerCase().includes(ql)));
  const add = (nb: Block) => { ed.insert(nb, target); onClose(); };
  const addMany = (bs: Block[]) => { ed.insert(bs[0], target); bs.slice(1).reduce((prev, b) => { setTimeout(() => ed.insert(b, { afterId: prev.id }), 0); return b; }, bs[0]); onClose(); };
  const cats = Object.keys(CATEGORY_LABELS) as (keyof typeof CATEGORY_LABELS)[];
  return (
    <Modal title="Add a block" wide onClose={onClose}>
      <div className="be-ins-top"><label className="a-search"><Search size={15} /><input autoFocus placeholder="Search blocks: theorem, matrix, diagram…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search blocks" onKeyDown={(e) => { if (e.key === 'Enter' && defs[0] && tab === 'blocks') add(instantiate({ type: defs[0].type })); }} /></label>
        <div className="a-tabs sm">{[['blocks', 'Blocks'], ['patterns', 'Patterns'], ['reusable', 'Reusable']].map(([k, l]) => <button key={k} className={cn(tab === k && 'on')} onClick={() => setTab(k)}>{l}</button>)}</div></div>
      {tab === 'blocks' ? cats.map((c) => { const list = defs.filter((d) => d.category === c); return list.length ? <section key={c}><h3 className="be-ins-h">{CATEGORY_LABELS[c]}</h3><div className="be-ins-grid">{list.map((d) => <button key={d.type} type="button" onClick={() => add(instantiate({ type: d.type }))}><Ico name={d.icon} /><span>{d.title}</span></button>)}</div></section> : null; }) : null}
      {tab === 'patterns' ? <div className="be-ins-list">{PATTERNS.filter((x) => !ql || (x.title + x.description).toLowerCase().includes(ql)).map((x) => <button key={x.id} type="button" onClick={() => addMany(x.blocks.map(instantiate))}><strong>{x.title}</strong><span>{x.description}</span></button>)}</div> : null}
      {tab === 'reusable' ? <div className="be-ins-list">{Object.values(ed.reusable).filter((r) => !ql || r.title.toLowerCase().includes(ql)).map((r) => <button key={r.id} type="button" onClick={() => add(makeBlock('reusable', { ref: r.id }))}><strong>{r.title}</strong><span>{r.blocks.length} block(s) — synced everywhere it is used</span></button>)}{!Object.keys(ed.reusable).length ? <p className="a-help">No reusable blocks yet. Select any block and use “Save as reusable block”.</p> : null}</div> : null}
    </Modal>
  );
}
export function FormatBar() {
  const ed = useEd(), B = (props: { onClick: () => void; label: string; children: React.ReactNode; disabled?: boolean; pressed?: boolean }) => <button type="button" className={cn('a-icon', props.pressed && 'on')} aria-label={props.label} title={props.label} disabled={props.disabled} aria-pressed={props.pressed} onMouseDown={(e) => e.preventDefault()} onClick={props.onClick}>{props.children}</button>;
  const refs = Object.entries(ed.renderCtx.numbering.labels);
  return (
    <div className="be-format" role="toolbar" aria-label="Text formatting">
      <B label="Undo (Ctrl+Z)" onClick={ed.undo} disabled={!ed.canUndo}><Undo2 size={16} /></B><B label="Redo (Ctrl+Shift+Z)" onClick={ed.redo} disabled={!ed.canRedo}><Redo2 size={16} /></B><i />
      <B label="Bold (Ctrl+B)" onClick={() => fmt('bold')}><Bold size={16} /></B><B label="Italic (Ctrl+I)" onClick={() => fmt('italic')}><Italic size={16} /></B><B label="Underline (Ctrl+U)" onClick={() => fmt('underline')}><Underline size={16} /></B>
      <B label="Strikethrough" onClick={() => fmt('strikeThrough')}><Strikethrough size={16} /></B><B label="Inline code" onClick={fmtCode}><Code size={16} /></B><B label="Subscript" onClick={() => fmt('subscript')}><Subscript size={16} /></B><B label="Superscript" onClick={() => fmt('superscript')}><Superscript size={16} /></B><i />
      <B label="Link (Ctrl+K)" onClick={() => fmtLink(ed)}><LinkIcon size={16} /></B><B label="Inline mathematics (Alt+M, or type $…$)" onClick={() => fmtMath(ed)}><Sigma size={16} /></B><B label="Clear formatting" onClick={() => fmt('removeFormat')}><RemoveFormatting size={16} /></B>
      {ed.toggleRawMath ? <><i /><B label={ed.rawMath ? 'Show rendered mathematics (Ctrl+Shift+L)' : 'Show LaTeX source (Ctrl+Shift+L)'} pressed={ed.rawMath} onClick={ed.toggleRawMath}><Braces size={16} /></B></> : null}
      <select aria-label="Insert cross-reference" value="" onMouseDown={(e) => e.stopPropagation()} onChange={(e) => { const [cmd, label] = e.target.value.split('|'); if (label) insertText(`\\${cmd}{${label}}`); }}>
        <option value="">Insert reference…</option>
        {refs.map(([l, i]) => <option key={l} value={`${i.kind === 'equation' ? 'eqref' : 'autoref'}|${l}`}>{i.text} — {l}</option>)}
        {Object.keys(ed.renderCtx.numbering.cites).map((k) => <option key={k} value={`cite|${k}`}>Citation [{ed.renderCtx.numbering.cites[k]}] — {k}</option>)}
      </select>
    </div>
  );
}
export function Canvas({ title }: { title?: React.ReactNode }) {
  const ed = useEd();
  return (
    <div className="be-canvas-wrap" onClick={() => ed.select(null)}
      onKeyDown={(e) => {
        const t = e.target as HTMLElement, mod = e.ctrlKey || e.metaKey;
        if (t.closest('.cm-editor, textarea, input, select')) return;
        if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? ed.redo() : ed.undo(); }
        else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); ed.redo(); }
        else if (e.altKey && e.code === 'KeyM') { e.preventDefault(); fmtMath(ed); }
        else if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); fmtLink(ed); }
      }}>
      <FormatBar />
      <div className="be-canvas fd-canvas" onClick={(e) => e.stopPropagation()}>{title}<BlockList blocks={ed.blocks} parentId={null} /></div>
    </div>
  );
}
export function InspectorPanel() {
  const ed = useEd(), b = ed.selectedId ? findBlock(ed.blocks, ed.selectedId) : null;
  if (!b) return <p className="a-help pad">Select a block to change its settings, spacing, colours and visibility.</p>;
  const fields = BLOCK_FIELDS[b.type] || [];
  return (
    <div className="be-inspector">
      <h3>{getDef(b.type)?.title || b.type}</h3>
      {fields.length ? <SchemaForm fields={fields} value={b.attrs} onChange={(attrs) => ed.patch(b.id, { attrs }, 'attrs:' + b.id)} /> : null}
      <h4>Appearance</h4>
      <SchemaForm fields={STYLE_FIELDS} value={b.style || {}} onChange={(style) => ed.patch(b.id, { style }, 'style:' + b.id)} />
    </div>
  );
}
export function OutlinePanel() {
  const ed = useEd(), heads: Block[] = [];
  walk(ed.blocks, (b) => { if (b.type === 'heading') heads.push(b); });
  const n = ed.renderCtx.numbering;
  const go = (id: string) => { ed.select(id); document.querySelector(`[data-block-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  return (
    <div className="be-outline">
      <h3>Outline</h3>
      {heads.length ? <ol>{heads.map((h) => <li key={h.id} className={`lvl-${h.attrs.level || 2}`}><button type="button" className="a-link" onClick={() => go(h.id)}>{n.byBlock[h.id]?.number ? `${n.byBlock[h.id].number} ` : ''}{stripTags(h.attrs.html) || 'Untitled heading'}</button></li>)}</ol> : <p className="a-help">Add headings to build an outline and a table of contents.</p>}
      <h3>Labels</h3>
      {Object.keys(n.labels).length ? <ul className="be-labels">{Object.entries(n.labels).map(([l, i]) => <li key={l}><code>{l}</code> <span>{i.text}</span></li>)}</ul> : <p className="a-help">Labelled equations, theorems and figures appear here.</p>}
      {n.warnings.length ? <><h3>Checks</h3><ul className="be-warns">{n.warnings.map((w, i) => <li key={i}><button type="button" className="a-link" onClick={() => w.blockId && go(w.blockId)}>{w.message}</button></li>)}</ul></> : null}
    </div>
  );
}
