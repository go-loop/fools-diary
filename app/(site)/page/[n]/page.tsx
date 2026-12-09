import { notFound } from 'next/navigation';
import { getAllMeta, loadSettings } from '@/lib/data/public';
import { ListPage } from '@/components/site/ListPage';
import { buildMetadata } from '@/lib/seo';
import { fill, strings } from '@/lib/i18n';

export const revalidate = 300;
export async function generateStaticParams() { return []; }
type P = { params: Promise<{ n: string }> };
export async function generateMetadata({ params }: P) {
  const { n } = await params, s = await loadSettings();
  return buildMetadata(s, { title: fill(strings(s.general.language).page, { n }), path: `/page/${n}` });
}
export default async function Paged({ params }: P) {
  const n = parseInt((await params).n, 10);
  if (!(n > 1)) notFound();
  const [s, posts] = await Promise.all([loadSettings(), getAllMeta('post')]);
  return <ListPage posts={posts} page={n} title={fill(strings(s.general.language).page, { n })} />;
}
