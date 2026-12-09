import type { Metadata } from 'next';
import { getAllMeta, getPostBySlug, loadSettings } from '@/lib/data/public';
import { ListPage } from '@/components/site/ListPage';
import { ScopedCode } from '@/components/site/CustomCode';
import { StaticPage } from '@/components/site/StaticPage';
import { buildMetadata } from '@/lib/seo';

export const revalidate = 300;
export async function generateMetadata(): Promise<Metadata> {
  const s = await loadSettings();
  return buildMetadata(s, { path: '/', description: s.seo.description });
}
export default async function Home() {
  const s = await loadSettings();
  if (s.reading.homepage === 'page' && s.reading.homepageId) {
    const page = await getPostBySlug(s.reading.homepageId, 'page');
    if (page) return <StaticPage post={page} s={s} path="/" />;
  }
  const posts = await getAllMeta('post');
  return <><ScopedCode ctx={{ kind: 'home', path: '/' }} /><ListPage posts={posts} page={1} hero /></>;
}
