import { getAllMeta, loadSettings, seriesParts } from '@/lib/data/public';
import { redirectOr404 } from '@/lib/data/redirect-or-404';
import { buildMetadata } from '@/lib/seo';
import { PostList } from '@/components/site/PostList';
import { fill, strings } from '@/lib/i18n';

export const revalidate = 300;
export async function generateStaticParams() { return []; }
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const [s, posts] = await Promise.all([loadSettings(), getAllMeta('post')]);
  const parts = seriesParts(posts, slug);
  return parts.length ? buildMetadata(s, { title: parts[0].seriesName, path: `/series/${slug}` }) : {};
}
export default async function Series({ params }: P) {
  const { slug } = await params;
  const [s, posts] = await Promise.all([loadSettings(), getAllMeta('post')]);
  const parts = seriesParts(posts, slug);
  if (!parts.length) return redirectOr404(`/series/${slug}`);
  return (
    <div className="wrap list-frame">
      <header className="list-head"><h1>{fill(strings(s.general.language).seriesTitle, { name: parts[0].seriesName || slug })}</h1></header>
      <PostList posts={parts} layout="list" showExcerpt={s.reading.showExcerpts} cardStyle={s.theme.layout.cardStyle} lang={s.general.language} />
    </div>
  );
}
