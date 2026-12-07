'use client';
import { ArrowDown, ArrowUp, Indent, Outdent, Plus, Trash2 } from 'lucide-react';
import { collection, query, where } from 'firebase/firestore';
import type { MenuItem, Term } from '@/lib/types';
import { fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { uid } from '@/lib/utils';

interface Flat { id: string; label: string; href: string; newTab?: boolean; depth: number }
const flatten = (items: MenuItem[]): Flat[] => items.flatMap((i) => { const { children, ...r } = i; return [{ ...r, depth: 0 }, ...(children || []).map((c) => ({ id: c.id, label: c.label, href: c.href, newTab: c.newTab, depth: 1 }))]; });
const nest = (flat: Flat[]): MenuItem[] => { const out: MenuItem[] = []; for (const { depth, ...it } of flat) { if (depth > 0 && out.length) (out[out.length - 1].children ||= []).push(it); else out.push({ ...it }); } return out; };

export function MenuEditor({ label, items, onChange }: { label: string; items: MenuItem[]; onChange: (v: MenuItem[]) => void }) {
  const pages = useQuery<any>(() => query(collection(fbDb(), 'posts'), where('type', '==', 'page')), []), cats = useQuery<Term>(() => collection(fbDb(), 'categories'), []);
  const flat = flatten(items), set = (f: Flat[]) => onChange(nest(f));
  const upd = (i: number, p: Partial<Flat>) => set(flat.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const mv = (i: number, d: number) => { const f = [...flat]; [f[i], f[i + d]] = [f[i + d], f[i]]; set(f); };
  return (
    <div className="a-menu">
      <div className="a-repeat-head"><strong>{label}</strong><button type="button" className="a-btn sm" onClick={() => set([...flat, { id: uid(6), label: 'New link', href: '/', depth: 0 }])}><Plus size={14} /> Add link</button></div>
      <datalist id="menu-links"><option value="/" /><option value="/archive" /><option value="/search" /><option value="/feed.xml" />{(pages.data || []).map((p) => <option key={p.id} value={`/${p.slug}`}>{p.title}</option>)}{(cats.data || []).map((c) => <option key={c.id} value={`/category/${c.slug}`}>{c.name}</option>)}</datalist>
      {flat.map((f, i) => (
        <div key={f.id} className="a-menu-row" style={{ marginLeft: f.depth * 22 }}>
          <input value={f.label} aria-label="Label" onChange={(e) => upd(i, { label: e.target.value })} /><input list="menu-links" value={f.href} aria-label="Link" onChange={(e) => upd(i, { href: e.target.value })} />
          <label className="a-toggle inline" title="Open in a new tab"><input type="checkbox" checked={!!f.newTab} onChange={(e) => upd(i, { newTab: e.target.checked })} /><span>↗</span></label>
          <button type="button" className="a-icon" disabled={i === 0} onClick={() => mv(i, -1)} aria-label="Move up"><ArrowUp size={14} /></button><button type="button" className="a-icon" disabled={i === flat.length - 1} onClick={() => mv(i, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
          <button type="button" className="a-icon" disabled={f.depth > 0 || i === 0} onClick={() => upd(i, { depth: 1 })} aria-label="Make sub-item"><Indent size={14} /></button><button type="button" className="a-icon" disabled={f.depth === 0} onClick={() => upd(i, { depth: 0 })} aria-label="Make top-level"><Outdent size={14} /></button>
          <button type="button" className="a-icon" onClick={() => set(flat.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={14} /></button>
        </div>))}
    </div>
  );
}
