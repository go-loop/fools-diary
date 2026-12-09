'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, limit, orderBy, query, where } from 'firebase/firestore';
import type { Post } from '@/lib/types';
import { api, fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { fmtDate } from '@/lib/utils';
import { can, useAuth } from '@/components/admin/AuthProvider';
import { PageHead, Spinner } from '@/components/admin/ui';

export default function Dashboard() {
  const { user, role } = useAuth(), router = useRouter(), [t, setT] = useState('');
  const { data, loading } = useQuery<Post>(() => { if (!user) return null; const c = collection(fbDb(), 'posts'); return can(role, 'admin', 'editor') ? query(c, orderBy('updatedAt', 'desc'), limit(300)) : query(c, where('authorId', '==', user.uid), orderBy('updatedAt', 'desc'), limit(300)); }, [user?.uid, role]);
  const [stats, setStats] = useState<any>(null);
  useEffect(() => { if (user && role) api('/api/admin/stats', undefined, 'GET').then(setStats).catch(() => {}); }, [user?.uid, role]); // eslint-disable-line
  const posts = (data || []).filter((p) => (p.type || 'post') === 'post'), n = (s: string) => posts.filter((p) => p.status === s).length;
  const upcoming = posts.filter((p) => p.status === 'scheduled').sort((a, b) => (a.publishAt || 0) - (b.publishAt || 0)).slice(0, 5);
  return (
    <div className="a-page">
      <PageHead title={`Welcome${user?.displayName ? ', ' + user.displayName.split(' ')[0] : ''}`} sub="Your publication at a glance." />
      {loading ? <Spinner /> : <div className="a-stats">{[['Published', 'published'], ['Drafts', 'draft'], ['Scheduled', 'scheduled'], ['Awaiting review', 'pending']].map(([l, s]) => <Link key={s} href="/admin/posts" className="a-stat"><strong>{n(s)}</strong><span>{l}</span></Link>)}</div>}
      {stats ? <div className="a-stats"><Link href="/admin/insights" className="a-stat"><strong>{stats.totals.views}</strong><span>Views</span></Link><Link href="/admin/insights" className="a-stat"><strong>{stats.totals.likes}</strong><span>Applause</span></Link>{stats.pendingComments !== null ? <Link href="/admin/comments" className="a-stat"><strong>{stats.pendingComments}</strong><span>Comments waiting</span></Link> : null}</div> : null}
      <div className="a-cols">
        <section className="a-card"><h2>Quick draft</h2><form onSubmit={(e) => { e.preventDefault(); router.push(t.trim() ? `/admin/posts/new?title=${encodeURIComponent(t.trim())}` : '/admin/posts/new'); }}><label className="a-field"><span>Title</span><input value={t} onChange={(e) => setT(e.target.value)} placeholder="A lemma I cannot stop thinking about" /></label><button className="a-btn primary">Start writing</button></form></section>
        <section className="a-card"><h2>Recently edited</h2><ul className="a-list">{posts.slice(0, 6).map((p) => <li key={p.id}><Link href={`/admin/posts/${p.id}`}>{p.title || 'Untitled'}</Link><small>{p.status} · {fmtDate(p.updatedAt)}</small></li>)}{!posts.length && !loading ? <li className="a-help">No posts yet.</li> : null}</ul></section>
        <section className="a-card"><h2>Coming up</h2><ul className="a-list">{upcoming.map((p) => <li key={p.id}><Link href={`/admin/posts/${p.id}`}>{p.title}</Link><small>{new Date(p.publishAt || 0).toLocaleString()}</small></li>)}{!upcoming.length ? <li className="a-help">Nothing scheduled. Pick a future date in a post’s settings and press Schedule.</li> : null}</ul></section>
        {role === 'admin' ? <section className="a-card"><h2>Shortcuts</h2><ul className="a-list"><li><Link href="/admin/appearance">Customise the design</Link></li><li><Link href="/admin/math">Mathematics: macros and packages</Link></li><li><Link href="/admin/code">Custom CSS, JavaScript and HTML</Link></li><li><Link href="/admin/settings">SEO and site settings</Link></li></ul></section> : null}
      </div>
    </div>
  );
}
