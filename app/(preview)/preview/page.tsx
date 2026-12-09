'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { collection, doc, getDoc, limit, orderBy, query } from 'firebase/firestore';
import { fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { collectRefs, expandReusable } from '@/lib/blocks/utils';
import { buildRenderCtx } from '@/lib/render-ctx';
import type { Post, PostMeta, ReusableBlock, SiteSettings, Term } from '@/lib/types';
import { useAuth } from '@/components/admin/AuthProvider';
import { useSite } from '@/components/admin/SiteProvider';
import { ListFrame, SiteShell, ThemeFonts, ThemeStyle } from '@/components/site/SiteShell';
import { PostView } from '@/components/site/PostView';
import { PostList } from '@/components/site/PostList';
import { Spinner } from '@/components/admin/ui';

/** Renders the real public components client-side, fed by the editor/customizer through BroadcastChannel (live, unsaved). */
function Inner() {
  const sp = useSearchParams(), postId = sp.get('post'), view = sp.get('view') || (postId ? 'post' : 'home');
  const { user, role, ready } = useAuth(), site = useSite();
  const [live, setLive] = useState<SiteSettings | null>(null), [saved, setSaved] = useState<Post | null>(null), [livePost, setLivePost] = useState<Post | null>(null);
  const cats = useQuery<Term>(() => (role ? collection(fbDb(), 'categories') : null), [role]), tags = useQuery<Term>(() => (role ? collection(fbDb(), 'tags') : null), [role]);
  const rb = useQuery<ReusableBlock>(() => (role ? collection(fbDb(), 'reusableBlocks') : null), [role]);
  const recent = useQuery<Post>(() => (role === 'admin' || role === 'editor' ? query(collection(fbDb(), 'posts'), orderBy('updatedAt', 'desc'), limit(24)) : null), [role]);
  const settings = live || site.settings;
  useEffect(() => {
    const ch = new BroadcastChannel('fd-preview');
    ch.onmessage = (e) => {
      if (e.data?.type === 'settings') setLive(e.data.settings);
      if (e.data?.type === 'post' && (!postId || e.data.post.id === postId)) setLivePost(e.data.post);
      if (e.data?.type === 'mode') { if (e.data.mode === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', e.data.mode); }
    };
    ch.postMessage({ type: 'hello' });
    return () => ch.close();
  }, [postId]);
  useEffect(() => { if (postId && role) getDoc(doc(fbDb(), 'posts', postId)).then((s) => s.exists() && setSaved({ id: s.id, ...s.data() } as Post)).catch(() => {}); }, [postId, role]);
  const reusable = useMemo(() => Object.fromEntries((rb.data || []).map((r) => [r.id, r])), [rb.data]);
  const published = (recent.data || []).filter((p) => p.status === 'published' && (p.type || 'post') === 'post') as unknown as PostMeta[];
  const post = livePost || saved || (view === 'post' ? (recent.data || []).find((p) => p.status === 'published') || null : null);
  const blocks = useMemo(() => (post ? expandReusable(post.blocks || [], reusable) : []), [post, reusable]);
  const ctx = useMemo(() => post && buildRenderCtx(settings, blocks, { macros: post.mathMacros, design: post.design }), [post, blocks, settings]);
  if (!ready) return <div className="a-center"><Spinner /></div>;
  if (!user || !role) return <p style={{ padding: 40 }}>Sign in to the dashboard to see previews.</p>;
  const shell = { categories: cats.data || [], tags: tags.data || [], recent: published.slice(0, 10), reusable };
  return (
    <>
      <ThemeStyle s={settings} /><ThemeFonts s={settings} />
      <SiteShell s={settings} d={shell}>
        {view === 'post' && post && ctx ? <div className="wrap"><PostView post={{ ...post, blocks, design: post.design || {} }} settings={settings} ctx={ctx} categories={cats.data || []} tags={tags.data || []} related={published.filter((p) => p.id !== post.id).slice(0, 3)} /></div>
          : view === 'home' ? <ListFrame s={settings} d={shell}><header className="home-hero"><h1>{settings.general.title}</h1><p>{settings.general.tagline}</p></header><PostList posts={published.slice(0, settings.reading.postsPerPage)} layout={settings.theme.layout.homeLayout} showExcerpt={settings.reading.showExcerpts} cardStyle={settings.theme.layout.cardStyle} /></ListFrame>
          : <div className="wrap"><p className="empty">Nothing to preview yet. Publish a post first.</p></div>}
      </SiteShell>
    </>
  );
}
export default function PreviewPage() { return <Suspense fallback={null}><Inner /></Suspense>; }
