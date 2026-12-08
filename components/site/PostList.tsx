import Link from 'next/link';
import type { PostMeta } from '@/lib/types';
import { cn, fmtDate, isoDate } from '@/lib/utils';
import { SmartImage } from '../render/SmartImage';
import { dateLocale, fill, strings, textDir } from '@/lib/i18n';

export function PostCard({ p, showExcerpt = true, priority = false, lang }: { p: PostMeta; showExcerpt?: boolean; priority?: boolean; lang?: string }) {
  const href = `/posts/${p.slug}`, t = strings(lang);
  return (
    <article className="card" lang={p.lang || undefined} dir={p.lang ? textDir(p.lang) : undefined}>
      {p.featured?.url ? <Link href={href} className="card-img" tabIndex={-1} aria-hidden="true"><SmartImage src={p.featured.url} alt="" width={p.featured.width} height={p.featured.height} sizes="(max-width: 700px) 100vw, 480px" priority={priority} /></Link> : null}
      <div className="card-body">
        <h2 className="card-title"><Link href={href}>{p.title}</Link></h2>
        <p className="card-meta"><time dateTime={isoDate(p.publishedAt)}>{fmtDate(p.publishedAt, undefined, dateLocale(lang))}</time><span>{fill(t.minRead, { n: p.readingTime })}</span></p>
        {showExcerpt && p.excerpt ? <p className="card-excerpt">{p.excerpt}</p> : null}
      </div>
    </article>
  );
}
export function PostList({ posts, layout, showExcerpt, cardStyle, lang }: { posts: PostMeta[]; layout: string; showExcerpt: boolean; cardStyle: string; lang?: string }) {
  if (!posts.length) return <p className="empty">{strings(lang).empty}</p>;
  return <div className={cn('post-list', `pl-${layout}`, `card-${cardStyle}`)}>{posts.map((p, i) => <PostCard key={p.id} p={p} showExcerpt={showExcerpt && layout !== 'compact'} priority={i < 2} lang={lang} />)}</div>;
}
export function Pagination({ page, pages, base = '', lang }: { page: number; pages: number; base?: string; lang?: string }) {
  if (pages <= 1) return null;
  const t = strings(lang);
  const href = (n: number) => (n === 1 ? base || '/' : `${base}/page/${n}`);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 ? <Link href={href(page - 1)} rel="prev">{t.newer}</Link> : <span aria-hidden="true" />}
      <ol>{nums.map((n, i) => <li key={n}>{i > 0 && n - nums[i - 1] > 1 ? <span className="gap">…</span> : null}<Link href={href(n)} aria-current={n === page ? 'page' : undefined}>{n}</Link></li>)}</ol>
      {page < pages ? <Link href={href(page + 1)} rel="next">{t.older}</Link> : <span aria-hidden="true" />}
    </nav>
  );
}
