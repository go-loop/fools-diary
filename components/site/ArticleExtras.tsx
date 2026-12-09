import Link from 'next/link';
import type { PostMeta, Profile } from '@/lib/types';
import { fill, langName, strings } from '@/lib/i18n';

export function SeriesBox({ post, parts, lang }: { post: PostMeta; parts: PostMeta[]; lang?: string }) {
  const t = strings(lang), i = parts.findIndex((p) => p.id === post.id);
  if (parts.length < 2 || i < 0) return null;
  return (
    <nav className="series-box" aria-label={post.seriesName}>
      <p><Link href={`/series/${post.seriesSlug}`}>{fill(t.series, { n: i + 1, total: parts.length, name: post.seriesName || '' })}</Link></p>
      <ol>{parts.map((p) => <li key={p.id} aria-current={p.id === post.id ? 'page' : undefined}>{p.id === post.id ? p.title : <Link href={`/posts/${p.slug}`}>{p.title}</Link>}</li>)}</ol>
    </nav>
  );
}
export function Translations({ others, lang }: { others: PostMeta[]; lang?: string }) {
  if (!others.length) return null;
  return (
    <p className="translations">{strings(lang).alsoIn}{' '}
      {others.map((p) => <Link key={p.id} href={`/${p.type === 'page' ? '' : 'posts/'}${p.slug}`} hrefLang={p.lang} lang={p.lang}>{langName(p.lang || 'en')}</Link>)}
    </p>
  );
}
export function AuthorBox({ profile, lang }: { profile: Profile; lang?: string }) {
  const t = strings(lang);
  return (
    <aside className="author-box">
      {profile.avatar ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={profile.avatar} alt="" width={64} height={64} loading="lazy" /> : null}
      <div>
        <p className="muted">{t.writtenBy}</p>
        <p className="author-name"><Link href={`/author/${profile.slug}`}>{profile.displayName}</Link></p>
        {profile.bio ? <p>{profile.bio}</p> : null}
        <p className="author-links"><Link href={`/author/${profile.slug}`}>{fill(t.moreBy, { name: profile.displayName })}</Link>{profile.website ? <a href={profile.website} rel="me noopener noreferrer" target="_blank">{t.website}</a> : null}</p>
      </div>
    </aside>
  );
}
