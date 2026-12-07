import { notFound } from 'next/navigation';
import { getAllMeta, loadSettings } from '@/lib/data/public';
import { ListPage } from '@/components/site/ListPage';
import { buildMetadata } from '@/lib/seo';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: { n: string } }) {
  const s = await loadSettings();
  return buildMetadata(s, { title: `Page ${params.n}`, path: `/page/${params.n}` });
}
export default async function Paged({ params }: { params: { n: string } }) {
  const n = parseInt(params.n, 10);
  if (!(n > 1)) notFound();
  const posts = await getAllMeta('post');
  return <ListPage posts={posts} page={n} title={`Page ${n}`} />;
}
