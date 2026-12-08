import type { Metadata } from 'next';
import Link from 'next/link';
import { getShellData, loadSettings, searchPosts } from '@/lib/data/public';
import { ListFrame } from '@/components/site/SiteShell';
import { fmtDate } from '@/lib/utils';
import { dateLocale, fill, strings } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Search', robots: { index: false, follow: true } };
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = String((Array.isArray(raw) ? raw[0] : raw) || '').trim().slice(0, 100);
  const s = await loadSettings(), d = await getShellData(s), t = strings(s.general.language);
  const rows = q ? await searchPosts(q) : [];
  return (
    <ListFrame s={s} d={d}>
      <header className="list-head"><h1>{t.search}</h1>
        <form role="search" action="/search" className="big-search"><label className="sr-only" htmlFor="sq">{t.searchSite}</label><input id="sq" name="q" type="search" defaultValue={q} placeholder={t.searchHint} autoFocus /><button className="btn btn-primary" type="submit">{t.search}</button></form>
      </header>
      {q ? <p className="muted" role="status">{fill(rows.length ? t.results : t.noResults, { q, n: rows.length })}</p> : null}
      <ol className="results">{rows.map((r) => <li key={r.id}><Link href={r.type === 'page' ? `/${r.slug}` : `/posts/${r.slug}`}>{r.title}</Link>{r.type === 'page' ? null : <small>{fmtDate(r.publishedAt, undefined, dateLocale(s.general.language))}</small>}{r.excerpt ? <p>{r.excerpt}</p> : null}</li>)}</ol>
    </ListFrame>
  );
}
