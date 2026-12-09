import { getPostBySlug, loadSettings } from '@/lib/data/public';
import { redirectOr404 } from '@/lib/data/redirect-or-404';
import { StaticPage } from '@/components/site/StaticPage';
import { buildMetadata } from '@/lib/seo';

export const revalidate = 300;
export async function generateStaticParams() { return []; }
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(slug, 'page')]);
  if (!p) return {};
  return buildMetadata(s, { title: p.title, description: p.excerpt, path: `/${p.slug}`, image: p.featured?.url, seo: p.seo });
}
export default async function Page({ params }: P) {
  const { slug } = await params;
  const [s, p] = await Promise.all([loadSettings(), getPostBySlug(slug, 'page')]);
  if (!p) return redirectOr404(`/${slug}`);
  return <StaticPage post={p} s={s} path={`/${p.slug}`} />;
}
