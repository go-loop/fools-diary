import { getAllMeta, getPostBySlug, loadSettings, translationsOf } from '@/lib/data/public';
import { redirectOr404 } from '@/lib/data/redirect-or-404';
import { StaticPage } from '@/components/site/StaticPage';
import { buildMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/utils';

export const revalidate = 300;
export async function generateStaticParams() { return []; } // render on first visit, then cache
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(slug)]);
  if (!p) return {};
  const others = translationsOf(await getAllMeta('post'), p);
  const languages = others.length ? Object.fromEntries([p, ...others].map((x) => [x.lang || s.general.language, `${siteUrl()}/posts/${x.slug}`])) : undefined;
  return buildMetadata(s, { title: p.title, description: p.excerpt, path: `/posts/${p.slug}`, image: p.featured?.url, type: 'article', seo: p.seo, published: p.publishedAt, modified: p.updatedAt, authors: p.authorName ? [p.authorName] : undefined, tags: p.tagSlugs, languages });
}
export default async function PostPage({ params }: P) {
  const { slug } = await params;
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(slug)]);
  if (!p) return redirectOr404(`/posts/${slug}`);
  return <StaticPage post={p} s={s} path={`/posts/${p.slug}`} />;
}
