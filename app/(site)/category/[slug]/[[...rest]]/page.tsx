import { notFound } from 'next/navigation';
import { getAllMeta, getTerms, loadSettings } from '@/lib/data/public';
import { ListPage } from '@/components/site/ListPage';
import { ScopedCode } from '@/components/site/CustomCode';
import { buildMetadata } from '@/lib/seo';

export const revalidate = 60;
type P = { params: { slug: string; rest?: string[] } };
const pageNo = (rest?: string[]) => (!rest?.length ? 1 : rest.length === 2 && rest[0] === 'page' && parseInt(rest[1], 10) > 1 ? parseInt(rest[1], 10) : 0);
export async function generateMetadata({ params }: P) {
  const [s, terms] = await Promise.all([loadSettings(), getTerms('categories')]);
  const t = terms.find((x) => x.slug === params.slug);
  return t ? buildMetadata(s, { title: t.name, description: t.description, path: '/category/' + t.slug }) : {};
}
export default async function TermPage({ params }: P) {
  const page = pageNo(params.rest);
  const [terms, all] = await Promise.all([getTerms('categories'), getAllMeta('post')]);
  const t = terms.find((x) => x.slug === params.slug);
  if (!t || !page) notFound();
  const posts = all.filter((p) => p.categorySlugs?.includes(t.slug));
  return <><ScopedCode ctx={{ kind: 'category', slug: t.slug, path: '/category/' + t.slug }} /><ListPage posts={posts} page={page} base={'/category/' + t.slug} title={t.name} intro={t.description} /></>;
}
