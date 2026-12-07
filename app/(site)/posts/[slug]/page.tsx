import { notFound } from 'next/navigation';
import { getPostBySlug, loadSettings } from '@/lib/data/public';
import { StaticPage } from '@/components/site/StaticPage';
import { buildMetadata } from '@/lib/seo';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: { slug: string } }) {
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(params.slug)]);
  if (!p) return {};
  return buildMetadata(s, { title: p.title, description: p.excerpt, path: `/posts/${p.slug}`, image: p.featured?.url, type: 'article', seo: p.seo, published: p.publishedAt, modified: p.updatedAt, authors: p.authorName ? [p.authorName] : undefined, tags: p.tagSlugs });
}
export default async function PostPage({ params }: { params: { slug: string } }) {
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(params.slug)]);
  if (!p) notFound();
  return <StaticPage post={p} s={s} path={`/posts/${p.slug}`} />;
}
