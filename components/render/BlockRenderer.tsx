import React from 'react';
import type { Block } from '@/lib/types';
import type { RenderCtx } from '@/lib/render-ctx';
import { renderInline, mathRefs, isEmptyHtml } from '@/lib/richtext';
import { renderMath, MathError } from '@/lib/math/katex';
import { blockStyle } from '@/lib/css';
import { highlight } from '@/lib/highlight';
import { cn } from '@/lib/utils';
import { SmartImage } from './SmartImage';

type Renderer = (b: Block, ctx: RenderCtx) => React.ReactNode;
const custom: Record<string, Renderer> = {};
/** Extension point: render a custom block type on the public site (and in previews). */
export const registerBlockRender = (type: string, fn: Renderer) => { custom[type] = fn; };

const html = (h: string) => ({ __html: h });
const safeClass = (s: string) => s.replace(/[^\w\s-]/g, '').slice(0, 120);
const safeId = (s: string) => (/^[A-Za-z][\w:.-]*$/.test(s) ? s : undefined);

export function Blocks({ blocks, ctx }: { blocks: Block[]; ctx: RenderCtx }) {
  return <>{(blocks || []).map((b) => <BlockView key={b.id} block={b} ctx={ctx} />)}</>;
}
function BlockView({ block: b, ctx }: { block: Block; ctx: RenderCtx }) {
  const inner = (custom[b.type] || renderBlock)(b, ctx);
  if (inner == null) return null;
  const s = b.style || {};
  return (
    <div id={b.type !== 'heading' && s.anchor ? safeId(s.anchor) : undefined} data-block={b.id} style={blockStyle(s)}
      className={cn('blk', `blk-${b.type}`, s.className && safeClass(s.className), s.hide && s.hide !== 'none' && `hide-${s.hide}`, s.align && `al-${s.align}`)}>
      {inner}
    </div>
  );
}
function MathBox({ error, latex, ctx }: { error: MathError; latex: string; ctx: RenderCtx }) {
  return (
    <div className="math-error-block" role="alert">
      {ctx.preview ? <p><strong>Math error:</strong> {error.message}{error.hint ? <><br /><em>{error.hint}</em></> : null}</p> : <p className="math-error-note">This formula could not be displayed. Its source is shown instead.</p>}
      <pre>{latex}</pre>
    </div>
  );
}
export function embedSrc(raw: string): string | null {
  try {
    const u = new URL(raw), h = u.hostname.replace(/^www\./, '');
    if (h === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (h === 'youtube.com' || h === 'youtube-nocookie.com') { const id = u.searchParams.get('v') || (u.pathname.startsWith('/embed/') ? u.pathname.slice(7) : ''); return id ? `https://www.youtube-nocookie.com/embed/${id}` : null; }
    if (h === 'vimeo.com' && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname}`;
    if (h === 'desmos.com' && u.pathname.startsWith('/calculator/')) return `https://www.desmos.com/calculator/${u.pathname.split('/')[2]}?embed`;
    if (h === 'geogebra.org' && u.pathname.startsWith('/m/')) return `https://www.geogebra.org/material/iframe/id/${u.pathname.split('/')[2]}`;
  } catch (e) { /* invalid */ }
  return null;
}
const Caption = ({ nb, html: h, ctx }: { nb?: { text?: string }; html?: string; ctx: RenderCtx }) =>
  nb?.text || !isEmptyHtml(h) ? <figcaption>{nb?.text ? <strong>{nb.text}. </strong> : null}<span dangerouslySetInnerHTML={html(renderInline(h || '', ctx))} /></figcaption> : null;

function renderBlock(b: Block, ctx: RenderCtx): React.ReactNode {
  const a = b.attrs || {}, nb = ctx.numbering.byBlock[b.id];
  switch (b.type) {
    case 'paragraph':
      if (isEmptyHtml(a.html) && !ctx.preview) return null;
      return <p className={cn(a.dropCap && 'dropcap')} style={{ textAlign: a.align }} dangerouslySetInnerHTML={html(renderInline(a.html || '', ctx))} />;
    case 'heading': {
      const T = `h${Math.min(6, Math.max(1, a.level || 2))}` as any;
      return <T id={nb?.id} style={{ textAlign: a.align }}>{nb?.number ? <span className="sec-num">{nb.number}</span> : null}<span dangerouslySetInnerHTML={html(renderInline(a.html || '', ctx))} /></T>;
    }
    case 'list': {
      const L = (a.ordered ? 'ol' : 'ul') as any;
      return <L>{(a.items || []).map((it: string, i: number) => <li key={i} dangerouslySetInnerHTML={html(renderInline(it, ctx))} />)}</L>;
    }
    case 'quote':
      return <blockquote><p dangerouslySetInnerHTML={html(renderInline(a.html || '', ctx))} />{a.cite ? <footer>{a.cite}</footer> : null}</blockquote>;
    case 'code':
      return <figure className="code-fig"><div className="code-wrap"><pre><code className={`hljs language-${safeClass(a.language || 'plaintext')}`} dangerouslySetInnerHTML={html(highlight(a.code || '', a.language))} /></pre></div>{a.caption ? <figcaption>{a.caption}</figcaption> : null}</figure>;
    case 'image':
      if (!a.url) return ctx.preview ? <div className="placeholder">Choose an image</div> : null;
      return (
        <figure className={cn('fig', `size-${a.size || 'content'}`)} id={nb?.id}>
          {a.link ? <a href={a.link}><SmartImage src={a.url} alt={a.alt} width={a.width} height={a.height} /></a> : <SmartImage src={a.url} alt={a.alt} width={a.width} height={a.height} />}
          <Caption nb={nb} html={a.caption} ctx={ctx} />
        </figure>
      );
    case 'math': {
      if (ctx.rawMath) return (a.latex || '').trim() ? <div className="math-block math-raw"><pre>{a.latex}</pre></div> : <div className="placeholder">Empty equation</div>;
      const src = ctx.numbering.math[b.id]?.latex ?? a.latex ?? '';
      let r = renderMath(mathRefs(src, ctx.numbering), true, ctx.math), fallbackId: string | undefined;
      if (r.error && /htmlId/.test(src)) { // older KaTeX builds: retry without anchors, anchor the wrapper instead
        r = renderMath(mathRefs(src.replace(/\\htmlId\{[^}]*\}\{([^}]*)\}/g, '$1'), ctx.numbering), true, ctx.math);
        const l = ctx.numbering.math[b.id]?.labels[0]; fallbackId = l ? ctx.numbering.labels[l]?.id : undefined;
      }
      if (!src.trim()) return ctx.preview ? <div className="placeholder">Empty equation</div> : null;
      return <div className="math-block" id={fallbackId}>{r.error ? <MathBox error={r.error} latex={a.latex} ctx={ctx} /> : <div dangerouslySetInnerHTML={html(r.html)} />}</div>;
    }
    case 'theorem': {
      const kind = ctx.kinds.find((k) => k.id === a.kind);
      return (
        <section className={cn('thm', `thm-${kind?.style || 'plain'}`, `thm-k-${safeClass(a.kind || '')}`)} id={nb?.id}>
          <header className="thm-head"><span className="thm-name">{nb?.text}</span>{a.title ? <span className="thm-title"> (<span dangerouslySetInnerHTML={html(renderInline(a.title, ctx))} />)</span> : null}<span className="thm-dot">.</span></header>
          <div className="thm-body"><Blocks blocks={b.children || []} ctx={ctx} /></div>
        </section>
      );
    }
    case 'proof':
      return (
        <section className="proof" id={a.label ? nb?.id : undefined}>
          <header className="proof-head"><em dangerouslySetInnerHTML={html(renderInline(a.title || 'Proof', ctx))} />.</header>
          <div className="proof-body"><Blocks blocks={b.children || []} ctx={ctx} /></div>
          <span className="qed" aria-hidden="true">{ctx.qed}</span>
        </section>
      );
    case 'diagram': {
      let c: React.ReactNode;
      if (a.kind === 'svg') c = <img className="diagram-svg" alt={a.caption ? 'Diagram' : 'Diagram'} loading="lazy" src={`data:image/svg+xml;utf8,${encodeURIComponent(a.source || '')}`} />;
      else if (ctx.rawMath) c = <div className="cd math-raw"><pre>{a.source || ''}</pre></div>;
      else { const r = renderMath(`\\begin{CD}${a.source || ''}\\end{CD}`, true, ctx.math); c = r.error ? <MathBox error={r.error} latex={a.source} ctx={ctx} /> : <div className="cd" dangerouslySetInnerHTML={html(r.html)} />; }
      return <figure className="fig diagram" id={nb?.id}>{c}<Caption nb={nb} html={a.caption} ctx={ctx} /></figure>;
    }
    case 'table':
      return (
        <figure className="fig table-fig" id={nb?.id}>
          {nb || a.caption ? <figcaption className="cap-top">{nb ? <strong>{nb.text}. </strong> : null}<span dangerouslySetInnerHTML={html(renderInline(a.caption || '', ctx))} /></figcaption> : null}
          <div className="table-wrap"><table><tbody>{(a.rows || []).map((r: string[], i: number) => <tr key={i}>{r.map((c, j) => React.createElement(a.header && i === 0 ? 'th' : 'td', { key: j, dangerouslySetInnerHTML: html(renderInline(c, ctx)) }))}</tr>)}</tbody></table></div>
        </figure>
      );
    case 'separator': return a.style === 'space' ? <div className="spacer" aria-hidden="true" /> : <hr className={`sep sep-${a.style || 'line'}`} />;
    case 'columns': {
      const cols = b.children || [];
      return <div className="cols" style={{ gridTemplateColumns: `repeat(${cols.length || 1}, minmax(0, 1fr))`, gap: a.gap ?? 24 }}>{cols.map((c) => <div className="col" key={c.id}><Blocks blocks={c.children || []} ctx={ctx} /></div>)}</div>;
    }
    case 'column': return <Blocks blocks={b.children || []} ctx={ctx} />;
    case 'group': {
      if (a.missing) return ctx.preview ? <div className="placeholder">Missing reusable block</div> : null;
      const T = (['div', 'section', 'aside', 'article'].includes(a.tag) ? a.tag : 'div') as any;
      return <T className={cn('group', a.reusable && 'is-reusable')}><Blocks blocks={b.children || []} ctx={ctx} /></T>;
    }
    case 'callout':
      return <aside className={cn('callout', `callout-${safeClass(a.tone || 'info')}`)} role="note">{a.title ? <strong className="callout-title">{a.title}</strong> : null}<Blocks blocks={b.children || []} ctx={ctx} /></aside>;
    case 'details':
      return <details open={!!a.open}><summary dangerouslySetInnerHTML={html(renderInline(a.summary || 'Details', ctx))} /><div className="details-body"><Blocks blocks={b.children || []} ctx={ctx} /></div></details>;
    case 'toc': {
      const hs = ctx.numbering.headings.filter((h) => h.level <= (a.depth || 3));
      if (!hs.length) return ctx.preview ? <div className="placeholder">Table of contents (add headings)</div> : null;
      return <nav className="toc" aria-label={a.title || 'Contents'}>{a.title ? <p className="toc-title">{a.title}</p> : null}<ol>{hs.map((h) => <li key={h.id} className={`lvl-${h.level}`}><a href={`#${h.id}`}>{h.number ? <span className="sec-num">{h.number}</span> : null}{h.text}</a></li>)}</ol></nav>;
    }
    case 'bibliography':
      return <section className="bib"><h2>{a.title || 'References'}</h2><ol>{(a.entries || []).map((e: any, i: number) => <li key={i} id={`ref-${String(e.key || i).replace(/[^\w-]+/g, '-')}`} dangerouslySetInnerHTML={html(renderInline(e.html || '', ctx))} />)}</ol></section>;
    case 'embed': {
      const src = embedSrc(a.url || '');
      if (!src) return ctx.preview ? <div className="placeholder">Paste a YouTube, Vimeo, Desmos or GeoGebra link</div> : null;
      return <div className="embed" style={{ aspectRatio: a.ratio || '16/9' }}><iframe src={src} title={a.title || 'Embedded content'} loading="lazy" allowFullScreen referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" /></div>;
    }
    case 'html':
      return <iframe className="html-frame" title="Interactive content" loading="lazy" sandbox="allow-scripts allow-popups allow-forms" style={{ height: a.height || 240 }} srcDoc={`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font:16px system-ui,sans-serif}</style>${a.html || ''}`} />;
    case 'snippet': {
      const h = ctx.snippets[a.ref];
      if (ctx.preview) return <div className="placeholder">Trusted snippet: {a.ref || 'not selected'} (runs on the live site)</div>;
      return h ? <div className="snippet" dangerouslySetInnerHTML={html(h)} /> : null;
    }
    case 'reusable': return ctx.preview ? <div className="placeholder">Reusable block</div> : null;
    default: return ctx.preview ? <div className="placeholder">Unknown block “{b.type}”</div> : null;
  }
}
export function PostBody({ blocks, ctx }: { blocks: Block[]; ctx: RenderCtx }) {
  return <div className="prose post-body"><Blocks blocks={blocks} ctx={ctx} /></div>;
}
