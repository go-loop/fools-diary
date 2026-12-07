'use client';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { FONT_OPTIONS } from '@/lib/fonts';
import { contrast } from '@/lib/theme';
import { cn, getPath, setPath } from '@/lib/utils';
import { CodeEditor, Lang } from './CodeEditor';
import { useMediaPicker } from './MediaHost';

type Base = { show?: (root: any) => boolean };
export type Field = Base & (
  | { t: 'text' | 'textarea' | 'url'; k: string; label: string; help?: string; placeholder?: string; rows?: number }
  | { t: 'number'; k: string; label: string; min?: number; max?: number; step?: number; unit?: string; help?: string }
  | { t: 'select'; k: string; label: string; options: (string | [string, string])[]; help?: string; cast?: 'number' }
  | { t: 'toggle'; k: string; label: string; help?: string }
  | { t: 'color'; k: string; label: string; against?: string }
  | { t: 'font'; k: string; label: string; optional?: boolean }
  | { t: 'image'; k: string; label: string }
  | { t: 'code'; k: string; label: string; lang: Lang; height?: number; help?: string }
  | { t: 'checks'; k: string; label: string; options: [string, string][] }
  | { t: 'repeat'; k: string; label: string; fields: Field[]; item: () => any; titleKey?: string; max?: number }
  | { t: 'group'; label: string; fields: Field[]; open?: boolean }
  | { t: 'info'; text: string }
  | { t: 'custom'; render: (p: { root: any; set: (k: string, v: any) => void; onChange: (v: any) => void }) => React.ReactNode }
);
const hex6 = (v: string) => (/^#[0-9a-f]{6}/i.test(v || '') ? v.slice(0, 7) : /^#[0-9a-f]{3}$/i.test(v || '') ? '#' + v.slice(1).split('').map((c) => c + c).join('') : '#000000');

export function SchemaForm({ fields, value, onChange }: { fields: Field[]; value: any; onChange: (v: any) => void }) {
  const set = (k: string, v: any) => onChange(setPath(value, k, v));
  return <div className="a-form">{fields.map((f, i) => (f.show && !f.show(value) ? null : <FieldView key={i} f={f} v={value} set={set} onChange={onChange} />))}</div>;
}
function FieldView({ f, v, set, onChange }: { f: Field; v: any; set: (k: string, x: any) => void; onChange: (v: any) => void }) {
  const pick = useMediaPicker();
  switch (f.t) {
    case 'info': return <p className="a-help">{f.text}</p>;
    case 'custom': return <>{f.render({ root: v, set, onChange })}</>;
    case 'group': return <details className="a-group" open={f.open}><summary>{f.label}</summary><SchemaForm fields={f.fields} value={v} onChange={onChange} /></details>;
    case 'toggle': return <label className="a-toggle"><input type="checkbox" checked={!!getPath(v, f.k)} onChange={(e) => set(f.k, e.target.checked)} /><span>{f.label}{f.help ? <small>{f.help}</small> : null}</span></label>;
    case 'text': case 'url': case 'textarea': {
      const val = getPath(v, f.k) ?? '';
      return <label className="a-field"><span>{f.label}</span>{f.t === 'textarea' ? <textarea rows={f.rows || 3} value={val} placeholder={f.placeholder} onChange={(e) => set(f.k, e.target.value)} /> : <input type={f.t === 'url' ? 'url' : 'text'} value={val} placeholder={f.placeholder} onChange={(e) => set(f.k, e.target.value)} />}{f.help ? <small>{f.help}</small> : null}</label>;
    }
    case 'number': {
      const val = getPath(v, f.k);
      return <label className="a-field"><span>{f.label}{f.unit ? <em> ({f.unit})</em> : null}</span><input type="number" value={val ?? ''} min={f.min} max={f.max} step={f.step || 1} onChange={(e) => set(f.k, e.target.value === '' ? undefined : parseFloat(e.target.value))} />{f.help ? <small>{f.help}</small> : null}</label>;
    }
    case 'select': return <label className="a-field"><span>{f.label}</span><select value={getPath(v, f.k) ?? ''} onChange={(e) => set(f.k, f.cast === 'number' ? Number(e.target.value) : e.target.value)}>{f.options.map((o) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return <option key={val} value={val}>{lab}</option>; })}</select>{f.help ? <small>{f.help}</small> : null}</label>;
    case 'color': {
      const val = getPath(v, f.k) || '', bg = f.against ? getPath(v, f.against) : null, ratio = bg ? contrast(val, bg) : 0;
      return (
        <div className="a-field"><span>{f.label}</span>
          <div className="a-color"><input type="color" aria-label={`${f.label} picker`} value={hex6(val)} onChange={(e) => set(f.k, e.target.value)} /><input value={val} onChange={(e) => set(f.k, e.target.value)} aria-label={`${f.label} value`} />
            {bg ? <small className={cn('a-ratio', ratio >= 4.5 ? 'ok' : 'bad')} title="WCAG contrast against its background">{ratio.toFixed(1)}:1 {ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'low'}</small> : null}</div>
        </div>
      );
    }
    case 'font': {
      const val = getPath(v, f.k) || '', known = (!val && !!f.optional) || FONT_OPTIONS.some((o) => o.stack === val);
      return (
        <div className="a-field"><span>{f.label}</span>
          <select value={known ? val : '__custom'} onChange={(e) => set(f.k, e.target.value === '__custom' ? "'Your Font', serif" : e.target.value)}>
            {f.optional ? <option value="">Theme default</option> : null}
            {(['serif', 'display', 'sans', 'mono'] as const).map((k) => <optgroup key={k} label={k}>{FONT_OPTIONS.filter((o) => o.kind === k).map((o) => <option key={o.name} value={o.stack}>{o.name}</option>)}</optgroup>)}
            <option value="__custom">Custom CSS font stack…</option>
          </select>
          {!known ? <input value={val} onChange={(e) => set(f.k, e.target.value)} placeholder="'Font Name', serif" aria-label="Custom font stack" /> : null}
        </div>
      );
    }
    case 'image': {
      const val = getPath(v, f.k) || '';
      return <div className="a-field"><span>{f.label}</span><div className="a-row"><input value={val} placeholder="https://…" onChange={(e) => set(f.k, e.target.value)} /><button type="button" className="a-btn" onClick={async () => { const m = await pick(); if (m) set(f.k, m.url); }}><ImageIcon size={15} /> Choose</button></div>{val ? /* eslint-disable-next-line @next/next/no-img-element */ <img className="a-thumb" src={val} alt="" /> : null}</div>;
    }
    case 'code': return <div className="a-field"><span>{f.label}</span><CodeEditor value={getPath(v, f.k) || ''} onChange={(x) => set(f.k, x)} language={f.lang} height={f.height || 260} minHeight={100} />{f.help ? <small>{f.help}</small> : null}</div>;
    case 'checks': {
      const cur: string[] = getPath(v, f.k) || [];
      return <fieldset className="a-checks"><legend>{f.label}</legend>{f.options.map(([k, l]) => <label key={k} className="a-toggle"><input type="checkbox" checked={cur.includes(k)} onChange={(e) => set(f.k, e.target.checked ? [...cur, k] : cur.filter((x) => x !== k))} /><span>{l}</span></label>)}</fieldset>;
    }
    case 'repeat': return <Repeat f={f} v={v} set={set} />;
  }
  return null;
}
function Repeat({ f, v, set }: { f: Extract<Field, { t: 'repeat' }>; v: any; set: (k: string, x: any) => void }) {
  const items: any[] = getPath(v, f.k) || [], [open, setOpen] = useState<number | null>(null);
  const upd = (n: any[]) => set(f.k, n), mv = (i: number, d: number) => { const n = [...items]; [n[i], n[i + d]] = [n[i + d], n[i]]; upd(n); setOpen(i + d); };
  return (
    <div className="a-repeat">
      <div className="a-repeat-head"><span>{f.label}</span>{!f.max || items.length < f.max ? <button type="button" className="a-btn sm" onClick={() => { upd([...items, f.item()]); setOpen(items.length); }}><Plus size={14} /> Add</button> : null}</div>
      {items.map((it, i) => (
        <div key={it.id || i} className="a-repeat-item">
          <div className="a-repeat-bar">
            <button type="button" className="a-link" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{it[f.titleKey || 'name'] || it.label || it.title || `Item ${i + 1}`}</button>
            <span><button type="button" className="a-icon" disabled={i === 0} onClick={() => mv(i, -1)} aria-label="Move up"><ArrowUp size={14} /></button><button type="button" className="a-icon" disabled={i === items.length - 1} onClick={() => mv(i, 1)} aria-label="Move down"><ArrowDown size={14} /></button><button type="button" className="a-icon" onClick={() => upd(items.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={14} /></button></span>
          </div>
          {open === i ? <SchemaForm fields={f.fields} value={it} onChange={(n) => upd(items.map((x, j) => (j === i ? n : x)))} /> : null}
        </div>
      ))}
      {!items.length ? <p className="a-help">None yet.</p> : null}
    </div>
  );
}
