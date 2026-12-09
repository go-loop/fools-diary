import { getAllMeta, getProfiles, loadSettings } from '@/lib/data/public';
import { redirectOr404 } from '@/lib/data/redirect-or-404';
import { buildMetadata } from '@/lib/seo';
import { PostList } from '@/components/site/PostList';
import { strings } from '@/lib/i18n';

export const revalidate = 300;
export async function generateStaticParams() { return []; }
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const [s, all] = await Promise.all([loadSettings(), getProfiles()]);
  const a = all.find((x) => x.slug === slug);
  return a ? buildMetadata(s, { title: a.displayName, description: a.bio, path: `/author/${a.slug}`, image: a.avatar }) : {};
}
export default async function Author({ params }: P) {
  const { slug } = await params;
  const [s, profiles, posts] = await Promise.all([loadSettings(), getProfiles(), getAllMeta('post')]);
  const a = profiles.find((x) => x.slug === slug);
  if (!a) return redirectOr404(`/author/${slug}`);
  const L = s.theme.layout;
  return (
    <div className="wrap list-frame">
      <header className="list-head author-head">
        {a.avatar ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.avatar} alt="" width={96} height={96} /> : null}
        <h1>{a.displayName}</h1>
        {a.bio ? <p>{a.bio}</p> : null}
        {a.website ? <p><a href={a.website} rel="me noopener noreferrer" target="_blank">{strings(s.general.language).website}</a></p> : null}
      </header>
      <PostList posts={posts.filter((p) => p.authorId === a.uid)} layout={L.homeLayout} showExcerpt={s.reading.showExcerpts} cardStyle={L.cardStyle} lang={s.general.language} />
    </div>
  );
}
