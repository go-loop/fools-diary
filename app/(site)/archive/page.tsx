import Link from 'next/link';
import { getAllMeta, getShellData, loadSettings } from '@/lib/data/public';
import { ListFrame } from '@/components/site/SiteShell';
import { buildMetadata } from '@/lib/seo';
import { fmtDate, isoDate } from '@/lib/utils';
import { dateLocale, fill, strings } from '@/lib/i18n';

export const revalidate = 300;
export async function generateMetadata() { const s = await loadSettings(); return buildMetadata(s, { title: strings(s.general.language).archive, path: '/archive' }); }
export default async function Archive() {
  const s = await loadSettings(), d = await getShellData(s), posts = await getAllMeta('post');
  const years = new Map<string, typeof posts>();
  posts.forEach((p) => { const y = String(new Date(p.publishedAt || 0).getUTCFullYear()); years.set(y, [...(years.get(y) || []), p]); });
  return (
    <ListFrame s={s} d={d}>
      <header className="list-head"><h1>{strings(s.general.language).archive}</h1><p>{fill(strings(s.general.language).entries, { n: posts.length })}</p></header>
      {[...years].map(([y, ps]) => <section key={y} className="archive-year"><h2>{y}</h2><ul>{ps.map((p) => <li key={p.id}><time dateTime={isoDate(p.publishedAt)}>{fmtDate(p.publishedAt, { month: 'short', day: 'numeric' }, dateLocale(s.general.language))}</time><Link href={`/posts/${p.slug}`}>{p.title}</Link></li>)}</ul></section>)}
    </ListFrame>
  );
}
