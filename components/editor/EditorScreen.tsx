'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, deleteDoc, doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, Eye, PanelRight, Smartphone, Monitor, Tablet } from 'lucide-react';
import type { Block, Post, ReusableBlock, Term } from '@/lib/types';
import { blankPost, derive, saveAutosaveRevision, savePost, uniqueSlug } from '@/lib/admin/posts';
import { useHistory, useQuery } from '@/lib/admin/hooks';
import { fbDb, revalidate } from '@/lib/firebase/client';
import { themeToCss } from '@/lib/theme';
import { fontsHref } from '@/lib/fonts';
import { cn, debounce } from '@/lib/utils';
import { useAuth } from '../admin/AuthProvider';
import { useSite } from '../admin/SiteProvider';
import { Spinner, Tabs, useDialogs } from '../admin/ui';
import { Canvas, EditorProvider, InspectorPanel, OutlinePanel } from './BlockEditor';
import { DesignPanel, HistoryPanel, MathPanel, PostPanel, SeoPanel } from './PostPanels';

export function EditorScreen({ id, type }: { id: string; type: 'post' | 'page' }) {
  const { user, role } = useAuth(), { settings } = useSite(), { toast, confirm } = useDialogs();
  const [post, setPost] = useState<Post | null>(null), [err, setErr] = useState(''), [dirty, setDirty] = useState(false), [msg, setMsg] = useState('');
  const [tab, setTab] = useState('post'), [side, setSide] = useState(true), [mode, setMode] = useState<'edit' | 'preview'>('edit'), [device, setDevice] = useState('desktop'), [recover, setRecover] = useState<any>(null), [busy, setBusy] = useState(false);
  const h = useHistory<Block[]>([]);
  const cats = useQuery<Term>(() => collection(fbDb(), 'categories'), []), tags = useQuery<Term>(() => collection(fbDb(), 'tags'), []);
  const rb = useQuery<ReusableBlock>(() => collection(fbDb(), 'reusableBlocks'), []);
  const reusable = useMemo(() => Object.fromEntries((rb.data || []).map((r) => [r.id, r])), [rb.data]);
  const ver = useRef(0), latest = useRef<{ post: Post | null; blocks: Block[] }>({ post: null, blocks: [] }), saving = useRef(false), saveRef = useRef<(() => void) | null>(null), slugTouched = useRef(false), chan = useRef<BroadcastChannel | null>(null);
  latest.current = { post, blocks: h.value };

  useEffect(() => {
    if (!user) return; let alive = true;
    (async () => {
      if (id === 'new') { const p = blankPost(type, user, settings.writing.defaultTemplate); setPost(p); h.reset(p.blocks); return; }
      const s = await getDoc(doc(fbDb(), 'posts', id)); if (!alive) return;
      if (!s.exists()) { setErr('This item does not exist or was deleted.'); return; }
      const p = { id: s.id, ...s.data() } as Post; slugTouched.current = !!p.slug; setPost(p); h.reset(p.blocks || []);
      const a = await getDoc(doc(fbDb(), 'posts', id, 'revisions', 'autosave')).catch(() => null);
      if (a?.exists() && a.data().savedAt > (p.updatedAt || 0)) setRecover(a.data());
    })().catch((e) => setErr(e.code === 'permission-denied' ? 'You do not have permission to open this item.' : e.message));
    return () => { alive = false; };
  }, [user?.uid, id]); // eslint-disable-line
  const touch = () => { ver.current++; setDirty(true); setMsg('Unsaved changes'); };
  const upd = (p: Partial<Post>) => { setPost((prev) => (prev ? { ...prev, ...p } : prev)); touch(); };
  const setBlocks = useCallback((fn: any, key?: string) => { h.set(fn, key); ver.current++; setDirty(true); setMsg('Unsaved changes'); }, [h.set]); // eslint-disable-line

  /** Writes the working copy. kind=null → autosave semantics (no revision); published posts autosave to a side revision. */
  const persist = async (over: Partial<Post>, kind: 'manual' | 'publish' | null) => {
    const cur = latest.current.post!; let p: Post = { ...cur, ...over, blocks: latest.current.blocks };
    if (!p.title.trim() && kind) p.title = 'Untitled';
    if (p.title || p.slug) p = { ...p, slug: await uniqueSlug(p.slug || p.title, p.type, p.id) };
    p = derive(p, cats.data || [], tags.data || []);
    const live = p.status === 'published' || p.status === 'scheduled';
    if (kind === null && live) { await saveAutosaveRevision(p, user!.uid); return { saved: p, side: true }; }
    return { saved: await savePost(p, user!.uid, kind), side: false };
  };
  const afterSave = (saved: Post, prev: Post | null) => {
    if (id === 'new' && typeof window !== 'undefined') window.history.replaceState(null, '', `/admin/${saved.type === 'page' ? 'pages' : 'posts'}/${saved.id}`);
    if (saved.status === 'published' || prev?.status === 'published') revalidate(['posts', 'terms', `post:${saved.slug}`, ...(prev?.slug && prev.slug !== saved.slug ? [`post:${prev.slug}`] : [])], ['/', saved.type === 'page' ? `/${saved.slug}` : `/posts/${saved.slug}`]);
  };
  const run = async (over: Partial<Post>, kind: 'manual' | 'publish', okMsg: string) => {
    if (busy || !post) return; setBusy(true); const v = ver.current;
    try { const { saved } = await persist(over, kind); afterSave(saved, post); setPost(saved); if (ver.current === v) { setDirty(false); setMsg(`Saved ${new Date().toLocaleTimeString()}`); } toast(okMsg); }
    catch (e: any) { toast(e.code === 'permission-denied' ? 'Permission denied. Your role cannot save this item.' : e.message, 'err'); setMsg('Save failed'); }
    setBusy(false);
  };
  // autosave
  useEffect(() => {
    if (!dirty || !post) return;
    const t = setInterval(async () => {
      if (saving.current || busy || !latest.current.post) return; saving.current = true; const v = ver.current; setMsg('Saving…');
      try { const { saved, side: sideOnly } = await persist({}, null); if (!sideOnly) { setPost((p) => (p ? { ...p, slug: saved.slug, updatedAt: saved.updatedAt, excerpt: saved.excerpt } : p)); if (id === 'new') afterSave(saved, null); } if (ver.current === v) setDirty(false); setMsg(`${sideOnly ? 'Draft changes stored' : 'Autosaved'} ${new Date().toLocaleTimeString()}`); }
      catch (e: any) { setMsg('Autosave failed: ' + (e.message || '')); }
      saving.current = false;
    }, Math.max(3, settings.writing.autosaveSeconds || 8) * 1000);
    return () => clearInterval(t);
  }, [dirty, !!post, busy, settings.writing.autosaveSeconds]); // eslint-disable-line
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveRef.current?.(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  useEffect(() => { const b = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; addEventListener('beforeunload', b); return () => removeEventListener('beforeunload', b); }, [dirty]);
  // live preview sync
  useEffect(() => { chan.current = new BroadcastChannel('fd-preview'); return () => chan.current?.close(); }, []);
  const send = useMemo(() => debounce((p: any) => chan.current?.postMessage({ type: 'post', post: p }), 250), []);
  useEffect(() => { if (post) send({ ...post, blocks: h.value }); }, [post, h.value]); // eslint-disable-line

  if (err) return <div className="a-center"><div className="a-card narrow"><h1>Cannot open</h1><p>{err}</p><Link className="a-btn" href={type === 'page' ? '/admin/pages' : '/admin/posts'}>Back</Link></div></div>;
  if (!post || !user) return <div className="a-center"><Spinner /></div>;
  const now = Date.now(), canPublish = true, future = !!post.publishAt && post.publishAt > now;
  const primary = post.status === 'published' ? 'Update' : post.status === 'scheduled' ? 'Update schedule' : future ? 'Schedule' : 'Publish';
  const save = () => run({}, 'manual', post.status === 'published' ? 'Updated' : 'Draft saved');
  saveRef.current = save;
  const publish = () => {
    if (!post.title.trim()) return toast('Add a title first.', 'err');
    if (post.status === 'published') return run({}, 'publish', 'Updated');
    if (future) return run({ status: 'scheduled', publishedAt: post.publishAt }, 'publish', 'Scheduled');
    return run({ status: 'published', publishAt: null, publishedAt: post.publishedAt || now }, 'publish', 'Published');
  };
  const trash = async () => { if (await confirm({ title: 'Move to trash?', body: 'It disappears from the site immediately. You can restore it from the Trash tab.', danger: true, ok: 'Move to trash' })) run({ status: 'trash' }, 'manual', 'Moved to trash'); };
  const restore = (r: any) => { h.reset(r.blocks || []); upd({ title: r.title, excerpt: r.excerpt, ...(r.meta || {}) } as any); toast('Restored into the editor. Save to keep it.'); };
  const fonts = fontsHref([settings.theme.fonts.body, settings.theme.fonts.heading, settings.theme.fonts.mono]);
  const w = settings.writing;
  return (
    <div className={cn('a-editor', !side && 'no-side')}>
      <EditorProvider blocks={h.value} setBlocks={setBlocks} undo={h.undo} redo={h.redo} canUndo={h.canUndo} canRedo={h.canRedo} settings={settings} macros={post.mathMacros || ''} design={post.design} reusable={reusable}>
        <header className="a-editbar">
          <Link href={type === 'page' ? '/admin/pages' : '/admin/posts'} className="a-icon" aria-label="Back to list"><ArrowLeft size={18} /></Link>
          <span className={cn('a-status', post.status)}>{post.status}</span>
          <span className="a-savemsg" role="status" aria-live="polite">{msg}</span>
          <span className="spacer" />
          <div className="a-seg" role="group" aria-label="View">{[['edit', 'Edit'], ['preview', 'Preview']].map(([k, l]) => <button key={k} aria-pressed={mode === k} className={cn(mode === k && 'on')} onClick={() => setMode(k as any)}>{l}</button>)}</div>
          {mode === 'preview' ? <div className="a-seg" role="group" aria-label="Device">{[['mobile', Smartphone], ['tablet', Tablet], ['desktop', Monitor]].map(([k, I]: any) => <button key={k} aria-label={k} aria-pressed={device === k} className={cn(device === k && 'on')} onClick={() => setDevice(k)}><I size={15} /></button>)}</div> : null}
          <button className="a-icon" onClick={() => window.open(`/preview?post=${post.id}`, 'fd-preview')} aria-label="Open preview in a new tab" title="Open preview in a new tab"><Eye size={18} /></button>
          {post.status === 'trash' ? <button className="a-btn" disabled={busy} onClick={() => run({ status: 'draft' }, 'manual', 'Restored as draft')}>Restore</button> : <>
            <button className="a-btn" disabled={busy} onClick={save}>{post.status === 'published' ? 'Save changes' : 'Save draft'}</button>
            {post.status === 'published' || post.status === 'scheduled' ? <button className="a-btn" disabled={busy} onClick={() => run({ status: 'draft', publishAt: null }, 'manual', 'Unpublished')}>Unpublish</button> : null}
            <button className="a-btn primary" disabled={busy || !canPublish} onClick={publish}>{busy ? 'Working…' : primary}</button></>}
          <button className="a-icon" onClick={() => setSide(!side)} aria-label="Toggle settings sidebar" aria-pressed={side}><PanelRight size={18} /></button>
        </header>
        {recover ? <div className="a-banner">Unsaved changes from {new Date(recover.savedAt).toLocaleString()} were found. <button className="a-link" onClick={() => { restore(recover); setRecover(null); }}>Restore them</button> <button className="a-link" onClick={() => { setRecover(null); deleteDoc(doc(fbDb(), 'posts', post.id, 'revisions', 'autosave')).catch(() => {}); }}>Discard</button></div> : null}
        <div className="a-editbody">
          <div className="a-editmain">
            {mode === 'preview' ? <div className={cn('a-device', device)}><iframe title="Live preview" src={`/preview?post=${post.id}&embed=1`} /></div> : (
              <div className={cn('be-scope', w.matchTheme && 'themed', `font-${w.editorFont}`)} style={{ ['--be-width' as any]: `${w.editorWidth}px` }}>
                {w.matchTheme ? <><style>{themeToCss(settings.theme, '.be-scope.themed .fd-canvas')}</style>{fonts ? <link rel="stylesheet" href={fonts} /> : null}</> : null}
                {w.editorCss ? <style>{w.editorCss}</style> : null}
                <Canvas title={<textarea className="be-title" rows={1} value={post.title} placeholder={type === 'page' ? 'Page title' : 'Title'} aria-label="Title" spellCheck={w.spellcheck}
                  onChange={(e) => { const t = e.target.value.replace(/\n/g, ' '); upd({ title: t, ...(!slugTouched.current && post.status === 'draft' ? { slug: t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) } : {}) }); }} onInput={(e) => { const t = e.currentTarget; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }} />} />
              </div>)}
          </div>
          {side ? (
            <aside className="a-editside" aria-label="Settings">
              <Tabs value={tab} onChange={setTab} tabs={[['post', 'Post'], ['block', 'Block'], ['outline', 'Outline'], ['seo', 'SEO'], ['design', 'Design'], ['math', 'Math'], ['history', 'History']]} />
              <div className="a-editside-body">
                {tab === 'post' ? <PostPanel post={post} upd={(p) => { if ('slug' in p) slugTouched.current = true; upd(p); }} cats={cats.data || []} tags={tags.data || []} onSlug={async () => { slugTouched.current = true; upd({ slug: await uniqueSlug(post.title, post.type, post.id) }); }} /> : null}
                {tab === 'block' ? <InspectorPanel /> : null}{tab === 'outline' ? <OutlinePanel /> : null}
                {tab === 'seo' ? <SeoPanel post={post} upd={upd} blocks={h.value} /> : null}{tab === 'design' ? <DesignPanel post={post} upd={upd} /> : null}
                {tab === 'math' ? <MathPanel post={post} upd={upd} /> : null}
                {tab === 'history' ? <HistoryPanel postId={id === 'new' && !dirty ? '' : post.id} onRestore={restore} /> : null}
                {role === 'admin' && tab === 'post' && post.id ? <div className="pad"><Link className="a-link" href="/admin/code">Add custom CSS/JS for this {type}</Link><br />{post.status !== 'trash' ? <button className="a-link danger" onClick={trash}>Move to trash</button> : null}</div> : null}
              </div>
            </aside>) : null}
        </div>
      </EditorProvider>
    </div>
  );
}
