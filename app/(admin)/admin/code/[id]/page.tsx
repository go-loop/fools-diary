'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ArrowLeft, Monitor, Play, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import type { CodeScope, CodeType, Post, Term } from '@/lib/types';
import { api, fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { cn, debounce } from '@/lib/utils';
import { CodeEditor } from '@/components/admin/CodeEditor';
import { Spinner, Tabs, useDialogs } from '@/components/admin/ui';

const LOCS: Record<CodeType, [string, string][]> = { css: [['head', 'Stylesheet in <head>']], js: [['footer', 'End of <body> (recommended)'], ['head', '<head> (runs before the page)']], html: [['head', '<head> (meta, link, script, style tags)'], ['body-start', 'Start of <body>'], ['footer', 'End of <body>'], ['inline', 'Only where a “Trusted snippet” block places it']] };
const CSS_VARS = ['--fd-bg', '--fd-surface', '--fd-text', '--fd-muted', '--fd-primary', '--fd-primary-text', '--fd-accent', '--fd-border', '--fd-link', '--fd-code', '--fd-mark', '--fd-font-body', '--fd-font-heading', '--fd-font-mono', '--fd-fs', '--fd-lh', '--fd-w-content', '--fd-w-wide', '--fd-w-page', '--fd-radius', '--fd-space', '--fd-math-scale'];
export default function CodeEditorPage() {
  const { id } = useParams<{ id: string }>(), isNew = id.startsWith('new-'), { toast, ask, confirm } = useDialogs();
  const [docId, setDocId] = useState(isNew ? '' : id), [entry, setEntry] = useState<any>(null), [ready, setReady] = useState(isNew), [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false);
  const [name, setName] = useState('Untitled'), [type, setType] = useState<CodeType>(isNew ? (id.slice(4) as CodeType) : 'css'), [code, setCode] = useState('');
  const [meta, setMeta] = useState<{ location: string; scope: CodeScope; priority: number }>({ location: isNew && id === 'new-html' ? 'footer' : 'footer', scope: { kind: 'global', value: '' }, priority: 10 });
  const [path, setPath] = useState('/'), [dev, setDev] = useState('desktop'), [side, setSide] = useState('preview'), [logs, setLogs] = useState<string[]>([]);
  const frame = useRef<HTMLIFrameElement>(null), first = useRef(true);
  const posts = useQuery<Post>(() => query(collection(fbDb(), 'posts'), orderBy('updatedAt', 'desc'), limit(60)), []), cats = useQuery<Term>(() => collection(fbDb(), 'categories'), []), tags = useQuery<Term>(() => collection(fbDb(), 'tags'), []);
  const versions = useQuery<any>(() => (docId ? query(collection(fbDb(), 'customCode', docId, 'versions'), orderBy('version', 'desc'), limit(30)) : null), [docId]);
  useEffect(() => {
    if (isNew) return;
    return onSnapshot(doc(fbDb(), 'customCode', id), (s) => {
      if (!s.exists()) { setReady(true); return; }
      const d: any = { id: s.id, ...s.data() }; setEntry(d);
      if (first.current) { first.current = false; setName(d.name); setType(d.type); setCode(d.draft ?? d.content ?? ''); setMeta(d.draftMeta ?? { location: d.location, scope: d.scope, priority: d.priority }); setReady(true); }
    }, () => setReady(true));
  }, [id]); // eslint-disable-line
  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setDirty(true); };
  const url = `${path}${path.includes('?') ? '&' : '?'}nocustom=${docId || 'preview'}`;
  const inject = (run = false) => {
    const d = frame.current?.contentDocument; if (!d) return;
    d.querySelectorAll('[data-fd-preview]').forEach((n) => n.remove());
    if (type === 'css') { const s = d.createElement('style'); s.setAttribute('data-fd-preview', ''); s.textContent = code; d.head.appendChild(s); }
    else if (type === 'html') { const w = d.createElement('div'); w.setAttribute('data-fd-preview', ''); w.style.display = 'contents'; w.innerHTML = code; (meta.location === 'head' ? d.head : d.body).appendChild(w); }
    else if (run) { const s = d.createElement('script'); s.setAttribute('data-fd-preview', ''); s.textContent = `try{\n${code}\n}catch(e){console.error(e);parent.postMessage({fdLog:String(e&&e.stack||e)},'*')}`; d.body.appendChild(s); }
  };
  const live = useMemo(() => debounce((run: boolean) => inject(run), 250), [type, code, meta.location]); // eslint-disable-line
  useEffect(() => { if (ready && type !== 'js') live(false); }, [code, ready, type, meta.location]); // eslint-disable-line
  useEffect(() => { const m = (e: MessageEvent) => e.data?.fdLog && setLogs((l) => [...l.slice(-30), e.data.fdLog]); addEventListener('message', m); return () => removeEventListener('message', m); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveDraft().catch(() => {}); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const onLoad = () => {
    const w = frame.current?.contentWindow; setLogs([]);
    try { w?.addEventListener('error', (e: any) => setLogs((l) => [...l.slice(-30), `${e.message} (line ${e.lineno})`])); w?.addEventListener('unhandledrejection', (e: any) => setLogs((l) => [...l.slice(-30), 'Unhandled promise rejection: ' + (e.reason?.message || e.reason)])); } catch (e) { /* cross-origin */ }
    inject(false);
  };
  async function saveDraft() {
    const r = await api('/api/code', { action: 'save', id: docId || undefined, name, type, meta, draft: code });
    if (!docId) { setDocId(r.id); window.history.replaceState(null, '', `/admin/code/${r.id}`); }
    setDirty(false); return r.id as string;
  }
  const act = async (fn: () => Promise<any>, ok: string) => { setBusy(true); try { await fn(); toast(ok); } catch (e: any) { toast(e.message, 'err'); } setBusy(false); };
  const publish = async () => {
    const note = await ask({ title: 'Publish this version', label: 'What changed? (optional, shown in history)', ok: 'Publish' }); if (note === null) return;
    act(async () => { const i = await saveDraft(); await api('/api/code', { action: 'publish', id: i, note }); if (!entry?.version) await api('/api/code', { action: 'toggle', id: i, enabled: true }); }, 'Published. Visitors see it within about a minute.');
  };
  const scopeVal = (() => { const k = meta.scope.kind; const opts = k === 'post' ? (posts.data || []).map((p) => [p.id, `${p.title || 'Untitled'} (${p.type})`]) : k === 'category' ? (cats.data || []).map((c) => [c.slug, c.name]) : k === 'tag' ? (tags.data || []).map((t) => [t.slug, t.name]) : null; return opts; })();
  if (!ready) return <div className="a-center"><Spinner /></div>;
  if (!isNew && !entry && !docId) return <div className="a-center"><p>Entry not found.</p></div>;
  const w = { mobile: 390, tablet: 820, desktop: 0 }[dev] as number, lang = type === 'js' ? 'js' : type === 'css' ? 'css' : 'html';
  const options = [['/', 'Home page'], ['/archive', 'Archive'], ...(posts.data || []).filter((p) => p.status === 'published').map((p) => [p.type === 'page' ? `/${p.slug}` : `/posts/${p.slug}`, p.title || p.slug])];
  return (
    <div className="a-code-page">
      <header className="a-editbar"><Link href="/admin/code" className="a-icon" aria-label="Back"><ArrowLeft size={18} /></Link>
        <input className="a-titleinput" value={name} onChange={(e) => set(setName)(e.target.value)} aria-label="Name" /><span className={cn('a-chip', type)}>{type.toUpperCase()}</span>
        <span className="a-savemsg">{dirty ? 'Unsaved changes' : entry?.draft != null ? 'Draft saved, not published' : entry?.version ? `Live: v${entry.version}` : ''}</span><span className="spacer" />
        {entry?.version ? <label className="a-switch" title="Enable or disable on the live site"><input type="checkbox" checked={!!entry.enabled} aria-label="Enabled" onChange={(e) => act(() => api('/api/code', { action: 'toggle', id: docId, enabled: e.target.checked }), e.target.checked ? 'Enabled' : 'Disabled')} /><span /></label> : null}
        <button className="a-btn" disabled={busy || !dirty} onClick={() => act(saveDraft, 'Draft saved')}>Save draft</button>
        {entry?.draft != null ? <button className="a-btn" disabled={busy} onClick={async () => { if (await confirm({ title: 'Discard the draft?', body: 'The editor reverts to the published version.', ok: 'Discard' })) act(async () => { await api('/api/code', { action: 'discard', id: docId }); setCode(entry.content); setMeta({ location: entry.location, scope: entry.scope, priority: entry.priority }); setDirty(false); }, 'Draft discarded'); }}>Discard draft</button> : null}
        <button className="a-btn primary" disabled={busy} onClick={publish}>Publish</button></header>
      <div className="a-code-body">
        <section className="a-code-left">
          <div className="a-code-meta">
            <label className="a-field"><span>Applies to</span><select value={meta.scope.kind} onChange={(e) => set(setMeta)({ ...meta, scope: { kind: e.target.value as any, value: '' } })}>{[['global', 'Whole site'], ['posts', 'All posts'], ['pages', 'All pages'], ['post', 'One article or page'], ['category', 'A category (list and its posts)'], ['tag', 'A tag'], ['path', 'URL path']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            {['post', 'category', 'tag'].includes(meta.scope.kind) ? <label className="a-field"><span>Which</span><select value={meta.scope.value || ''} onChange={(e) => set(setMeta)({ ...meta, scope: { ...meta.scope, value: e.target.value } })}><option value="">Choose…</option>{(scopeVal || []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label> : null}
            {meta.scope.kind === 'path' ? <label className="a-field"><span>Path</span><input value={meta.scope.value || ''} placeholder="/about or /posts/*" onChange={(e) => set(setMeta)({ ...meta, scope: { ...meta.scope, value: e.target.value } })} /></label> : null}
            <label className="a-field"><span>Position</span><select value={LOCS[type].some(([k]) => k === meta.location) ? meta.location : LOCS[type][0][0]} onChange={(e) => set(setMeta)({ ...meta, location: e.target.value })}>{LOCS[type].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="a-field"><span>Order</span><input type="number" value={meta.priority} onChange={(e) => set(setMeta)({ ...meta, priority: parseInt(e.target.value || '0', 10) })} /></label>
          </div>
          <CodeEditor key={type} value={code} onChange={set(setCode)} language={lang as any} height="calc(100vh - 290px)" minHeight={300} cssVars={CSS_VARS} placeholder={type === 'css' ? '/* Theme variables such as var(--fd-primary) autocomplete */' : type === 'js' ? "FoolsDiary.onPage(function (path) {\n  // runs on first load and after each in-site navigation\n});" : '<meta name="theme-color" content="#0f1917">'} />
          <p className="a-help">{type === 'js' ? 'Errors are underlined as you type. Never put secrets here: it is delivered to every visitor.' : type === 'css' ? 'Targets: .prose, .thm, .proof, .math-block, .post-title, .site-header … and every --fd-* variable.' : 'Scripts inside HTML run on the live site only; use the JavaScript type for tested behaviour.'}</p>
        </section>
        <section className="a-code-right">
          <Tabs value={side} onChange={setSide} tabs={[['preview', 'Live preview'], ['history', `History${versions.data?.length ? ` (${versions.data.length})` : ''}`]]} />
          {side === 'preview' ? <>
            <div className="a-custom-bar"><select value={path} onChange={(e) => setPath(e.target.value)} aria-label="Preview page">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <div className="a-seg">{[['mobile', Smartphone], ['tablet', Tablet], ['desktop', Monitor]].map(([k, I]: any) => <button key={k} className={cn(dev === k && 'on')} aria-label={k} onClick={() => setDev(k)}><I size={15} /></button>)}</div>
              {type === 'js' ? <button className="a-btn sm" onClick={() => { frame.current?.contentWindow?.location.reload(); setTimeout(() => inject(true), 900); }}><Play size={13} /> Run in preview</button> : <button className="a-btn sm" onClick={() => frame.current?.contentWindow?.location.reload()}><RotateCcw size={13} /> Reload</button>}</div>
            <div className="a-frame-wrap"><iframe ref={frame} key={url} src={url} title="Live preview of the site with your draft applied" onLoad={onLoad} style={{ width: w || '100%' }} /></div>
            {logs.length ? <div className="a-console" role="log"><div><strong>Console</strong><button className="a-link" onClick={() => setLogs([])}>clear</button></div>{logs.map((l, i) => <pre key={i}>{l}</pre>)}</div> : null}
            <p className="a-help pad">The preview applies your unsaved draft on top of the real page, with this entry’s published version switched off. Other custom code stays active.</p></> : (
            <ul className="a-history pad">{(versions.data || []).map((v) => (
              <li key={v.id}><div><strong>v{v.version}{v.version === entry?.version ? ' · live' : ''}</strong><span>{v.note || 'No note'} · {new Date(v.at).toLocaleString()}</span></div>
                <span className="a-row"><button className="a-btn sm" onClick={() => { setCode(v.content); if (v.meta) setMeta(v.meta); setDirty(true); toast('Loaded into the editor'); }}>Load</button>
                  {v.version !== entry?.version ? <button className="a-btn sm danger" disabled={busy} onClick={async () => { if (await confirm({ title: `Roll back to v${v.version}?`, body: 'This publishes that version immediately as a new version.', ok: 'Roll back', danger: true })) act(async () => { await api('/api/code', { action: 'rollback', id: docId, versionId: v.id }); setCode(v.content); setDirty(false); }, 'Rolled back and published'); }}>Roll back</button> : null}</span></li>))}
              {!versions.data?.length ? <li className="a-help">Every publish is stored here, so you can return to any earlier version.</li> : null}</ul>)}
        </section>
      </div>
    </div>
  );
}
