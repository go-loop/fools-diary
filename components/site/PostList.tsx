import Link from 'next/link';
import type { PostMeta } from '@/lib/types';
import { cn, fmtDate, isoDate } from '@/lib/utils';
import { SmartImage } from '../render/SmartImage';

export function PostCard({ p, showExcerpt = true, priority = false }: { p: PostMeta; showExcerpt?: boolean; priority?: boolean }) {
  const href = `/posts/${p.slug}`;
  return (
    <article className="card">
      {p.featured?.url ? <Link href={href} className="card-img" tabIndex={-1} aria-hidden="true"><SmartImage src={p.featured.url} alt="" width={p.featured.width} height={p.featured.height} sizes="(max-width: 700px) 100vw, 480px" priority={priority} /></Link> : null}
      <div className="card-body">
        <h2 className="card-title"><Link href={href}>{p.title}</Link></h2>
        <p className="card-meta"><time dateTime={isoDate(p.publishedAt)}>{fmtDate(p.publishedAt)}</time><span>{p.readingTime} min read</span></p>
        {showExcerpt && p.excerpt ? <p className="card-excerpt">{p.excerpt}</p> : null}
      </div>
    </article>
  );
}
export function PostList({ posts, layout, showExcerpt, cardStyle }: { posts: PostMeta[]; layout: string; showExcerpt: boolean; cardStyle: string }) {
  if (!posts.length) return <p className="empty">Nothing here yet. The apocalypse may be delaying the next entry.</p>;
  return <div className={cn('post-list', `pl-${layout}`, `card-${cardStyle}`)}>{posts.map((p, i) => <PostCard key={p.id} p={p} showExcerpt={showExcerpt && layout !== 'compact'} priority={i < 2} />)}</div>;
}
export function Pagination({ page, pages, base = '' }: { page: number; pages: number; base?: string }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? base || '/' : `${base}/page/${n}`);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 ? <Link href={href(page - 1)} rel="prev">Newer</Link> : <span aria-hidden="true" />}
      <ol>{nums.map((n, i) => <li key={n}>{i > 0 && n - nums[i - 1] > 1 ? <span className="gap">…</span> : null}<Link href={href(n)} aria-current={n === page ? 'page' : undefined}>{n}</Link></li>)}</ol>
      {page < pages ? <Link href={href(page + 1)} rel="next">Older</Link> : <span aria-hidden="true" />}
    </nav>
  );
}
