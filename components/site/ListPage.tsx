import { loadSettings, getShellData } from '@/lib/data/public';
import type { PostMeta } from '@/lib/types';
import { ListFrame } from './SiteShell';
import { Pagination, PostList } from './PostList';

interface Props { posts: PostMeta[]; page: number; base?: string; title?: string; intro?: string; hero?: boolean }
export async function ListPage({ posts, page, base = '', title, intro, hero }: Props) {
  const s = await loadSettings(), d = await getShellData(s);
  const per = Math.max(1, s.reading.postsPerPage), pages = Math.max(1, Math.ceil(posts.length / per));
  const slice = posts.slice((page - 1) * per, page * per);
  return (
    <ListFrame s={s} d={d}>
      {hero ? <header className="home-hero"><h1>{s.general.title}</h1><p>{s.general.tagline}</p></header> : title ? <header className="list-head"><h1>{title}</h1>{intro ? <p>{intro}</p> : null}</header> : null}
      <PostList posts={slice} layout={s.theme.layout.homeLayout} showExcerpt={s.reading.showExcerpts} cardStyle={s.theme.layout.cardStyle} lang={s.general.language} />
      <Pagination page={page} pages={pages} base={base} lang={s.general.language} />
    </ListFrame>
  );
}
