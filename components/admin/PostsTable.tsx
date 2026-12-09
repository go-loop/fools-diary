'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, limit, orderBy, query, updateDoc, where } from 'firebase/firestore';
import { Copy, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import type { Post } from '@/lib/types';
import { fbDb, revalidate } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { cn, fmtDate, uid } from '@/lib/utils';
import { can, useAuth } from './AuthProvider';
import { PageHead, Spinner, useDialogs } from './ui';

const STATUSES = ['all', 'published', 'scheduled', 'pending', 'draft', 'trash'];
export function PostsTable({ type }: { type: 'post' | 'page' }) {
  const { user, role } = useAuth(), { confirm, toast } = useDialogs();
  const { data, loading, error } = useQuery<Post>(() => {
    if (!user) return null;
    const c = collection(fbDb(), 'posts');
    return can(role, 'admin', 'editor') ? query(c, orderBy('updatedAt', 'desc'), limit(500)) : query(c, where('authorId', '==', user.uid), orderBy('updatedAt', 'desc'), limit(500));
  }, [user?.uid, role]);
  const [filter, setFilter] = useState('all'), [q, setQ] = useState(''), [sel, setSel] = useState<string[]>([]), [sort, setSort] = useState<'updatedAt' | 'title'>('updatedAt');
  const mine = useMemo(() => (data || []).filter((p) => (p.type || 'post') === type), [data, type]);
  const counts = (s: string) => (s === 'all' ? mine.filter((p) => p.status !== 'trash').length : mine.filter((p) => p.status === s).length);
  const rows = mine.filter((p) => (filter === 'all' ? p.status !== 'trash' : p.status === filter) && (!q || p.title.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (sort === 'title' ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt));
  const base = type === 'page' ? '/admin/pages' : '/admin/posts';
  const bulk = async (action: 'publish' | 'draft' | 'trash' | 'delete') => {
    if (action === 'delete' && !(await confirm({ title: `Delete ${sel.length} item(s) forever?`, body: 'This cannot be undone.', danger: true, ok: 'Delete forever' }))) return;
    try {
      for (const id of sel) {
        if (action === 'delete') await deleteDoc(doc(fbDb(), 'posts', id));
        else await updateDoc(doc(fbDb(), 'posts', id), { status: action === 'publish' ? 'published' : action, updatedAt: Date.now(), ...(action === 'publish' ? { publishedAt: mine.find((p) => p.id === id)?.publishedAt || Date.now(), publishAt: null } : {}) });
      }
      await revalidate(['posts', 'terms'], ['/']); setSel([]); toast('Done');
    } catch (e: any) { toast(e.message, 'err'); }
  };
  const duplicate = async (p: Post) => {
    const id = uid(16), { setDoc } = await import('firebase/firestore');
    await setDoc(doc(fbDb(), 'posts', id), JSON.parse(JSON.stringify({ ...p, id, title: p.title + ' (copy)', slug: p.slug + '-copy-' + uid(3), status: 'draft', publishedAt: null, publishAt: null, createdAt: Date.now(), updatedAt: Date.now(), authorId: user!.uid })));
    toast('Duplicated as a draft');
  };
  return (
    <div className="a-page">
      <PageHead title={type === 'page' ? 'Pages' : 'Posts'} sub={`${counts('all')} ${type}s`}><Link className="a-btn primary" href={`${base}/new`}><Plus size={16} /> New {type}</Link></PageHead>
      <div className="a-toolbar">
        <div className="a-tabs sm">{STATUSES.map((s) => <button key={s} className={cn(filter === s && 'on')} onClick={() => setFilter(s)}>{s[0].toUpperCase() + s.slice(1)} <small>{counts(s)}</small></button>)}</div>
        <label className="a-search"><Search size={15} /><input placeholder="Search titles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /></label>
        <select value={sort} onChange={(e) => setSort(e.target.value as any)} aria-label="Sort"><option value="updatedAt">Recently edited</option><option value="title">Title A–Z</option></select>
      </div>
      {sel.length ? <div className="a-bulk" role="region" aria-label="Bulk actions"><strong>{sel.length} selected</strong>
        {can(role, 'admin', 'editor') ? <><button className="a-btn sm" onClick={() => bulk('publish')}>Publish</button><button className="a-btn sm" onClick={() => bulk('draft')}>Move to draft</button></> : null}
        <button className="a-btn sm" onClick={() => bulk('trash')}>Trash</button>{filter === 'trash' ? <button className="a-btn sm danger" onClick={() => bulk('delete')}>Delete forever</button> : null}</div> : null}
      {loading ? <Spinner /> : error ? <p className="a-err">{error}</p> : null}
      <div className="table-wrap"><table className="a-table">
        <thead><tr><th><input type="checkbox" aria-label="Select all" checked={!!rows.length && sel.length === rows.length} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} /></th><th>Title</th><th>Status</th><th>Author</th><th>Date</th><th /></tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.id}><td><input type="checkbox" aria-label={`Select ${p.title}`} checked={sel.includes(p.id)} onChange={(e) => setSel(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} /></td>
            <td><Link href={`${base}/${p.id}`} className="a-rowtitle">{p.title || 'Untitled'}</Link><small>{p.wordCount} words</small></td>
            <td><span className={cn('a-status', p.status)}>{p.status}</span>{p.status === 'scheduled' ? <small>{new Date(p.publishAt || 0).toLocaleString()}</small> : null}</td>
            <td>{p.authorName}</td><td>{fmtDate(p.status === 'published' ? p.publishedAt : p.updatedAt)}</td>
            <td className="a-rowact">{p.status === 'published' ? <a className="a-icon" href={type === 'page' ? `/${p.slug}` : `/posts/${p.slug}`} target="_blank" rel="noopener" aria-label="View on site"><ExternalLink size={15} /></a> : null}<button className="a-icon" onClick={() => duplicate(p)} aria-label="Duplicate"><Copy size={15} /></button></td></tr>))}
        </tbody></table></div>
      {!loading && !rows.length ? <div className="a-empty"><h3>Nothing here</h3><p>Create your first {type} to get started.</p></div> : null}
    </div>
  );
}
