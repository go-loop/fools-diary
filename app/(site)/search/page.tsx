import type { Metadata } from 'next';
import Link from 'next/link';
import { getShellData, loadSettings, searchPosts } from '@/lib/data/public';
import { ListFrame } from '@/components/site/SiteShell';
import { fmtDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Search', robots: { index: false, follow: true } };
export default async function Search({ searchParams }: { searchParams: { q?: string } }) {
  const q = (searchParams.q || '').trim().slice(0, 100);
  const s = await loadSettings(), d = await getShellData(s);
  const rows = q ? await searchPosts(q) : [];
  return (
    <ListFrame s={s} d={d}>
      <header className="list-head"><h1>Search</h1>
        <form role="search" action="/search" className="big-search"><label className="sr-only" htmlFor="sq">Search the diary</label><input id="sq" name="q" type="search" defaultValue={q} placeholder="Search titles and text" autoFocus /><button className="btn btn-primary" type="submit">Search</button></form>
      </header>
      {q ? <p className="muted" role="status">{rows.length ? `${rows.length} result${rows.length > 1 ? 's' : ''} for “${q}”` : `No results for “${q}”. Try fewer or different words.`}</p> : null}
      <ol className="results">{rows.map((r) => <li key={r.id}><Link href={r.type === 'page' ? `/${r.slug}` : `/posts/${r.slug}`}>{r.title}</Link><small>{r.type === 'page' ? 'Page' : fmtDate(r.publishedAt)}</small>{r.excerpt ? <p>{r.excerpt}</p> : null}</li>)}</ol>
    </ListFrame>
  );
}
