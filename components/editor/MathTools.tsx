'use client';
import { useRef, useState } from 'react';
import { MathCtx, renderMath } from '@/lib/math/katex';
import { PALETTE } from '@/lib/math/symbols';
import { escapeHtml, cn } from '@/lib/utils';
import { CodeEditor, EditorApi as CodeApi } from '../admin/CodeEditor';

const preview = (s: string) => s.replace(/\$\{\d+(?::([^}]*))?\}/g, (_, d) => d || '\\square');
/** Clickable symbol & template palette; templates insert as tab-navigable snippets. */
export function Palette({ api, ctx }: { api: React.MutableRefObject<CodeApi | null>; ctx: MathCtx }) {
  const [g, setG] = useState(0);
  return (
    <div className="be-palette">
      <div className="a-tabs sm" role="tablist">{PALETTE.map((p, i) => <button key={p.name} type="button" role="tab" aria-selected={i === g} className={cn(i === g && 'on')} onClick={() => setG(i)}>{p.name}</button>)}</div>
      <div className="be-palette-grid">
        {PALETTE[g].items.map((it) => {
          const r = renderMath(preview(it.snippet), false, ctx);
          return <button key={it.label} type="button" title={it.label} aria-label={`Insert ${it.label}`} onMouseDown={(e) => e.preventDefault()} onClick={() => api.current?.insertSnippet(it.snippet)} dangerouslySetInnerHTML={{ __html: r.error || it.snippet.length > 40 ? `<span class="lbl">${escapeHtml(it.label)}</span>` : r.html }} />;
        })}
      </div>
    </div>
  );
}
/** LaTeX editor with live preview + palette — used by the inline-math dialog. */
export function MathField({ value, onChange, ctx, macroNames, display }: { value: string; onChange: (v: string) => void; ctx: MathCtx; macroNames: string[]; display?: boolean }) {
  const api = useRef<CodeApi | null>(null), r = renderMath(value, !!display, ctx), [pal, setPal] = useState(false);
  return (
    <div className="be-mathfield">
      <CodeEditor value={value} onChange={onChange} language="latex" mathCtx={ctx} userMacros={macroNames} apiRef={api} minHeight={90} height={220} autoFocus placeholder="x^2 + y^2 = z^2" />
      <div className="be-math-prev" aria-live="polite">{value.trim() ? (r.error ? <p className="a-err">{r.error.message}{r.error.hint ? <><br /><em>{r.error.hint}</em></> : null}</p> : <span dangerouslySetInnerHTML={{ __html: r.html }} />) : <span className="a-help">Preview appears here</span>}</div>
      <button type="button" className="a-link" onClick={() => setPal(!pal)}>{pal ? 'Hide' : 'Show'} symbols</button>
      {pal ? <Palette api={api} ctx={ctx} /> : null}
    </div>
  );
}
