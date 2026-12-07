import { notFound } from 'next/navigation';
import { getPostBySlug, loadSettings } from '@/lib/data/public';
import { StaticPage } from '@/components/site/StaticPage';
import { buildMetadata } from '@/lib/seo';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: { slug: string } }) {
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(params.slug, 'page')]);
  if (!p) return {};
  return buildMetadata(s, { title: p.title, description: p.excerpt, path: `/${p.slug}`, image: p.featured?.url, seo: p.seo });
}
export default async function Page({ params }: { params: { slug: string } }) {
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(params.slug, 'page')]);
  if (!p) notFound();
  return <StaticPage post={p} s={s} path={`/${p.slug}`} />;
}
