import type { Post, PostMeta, SiteSettings } from '@/lib/types';
import { collectRefs, expandReusable } from '@/lib/blocks/utils';
import { getAllMeta, getProfiles, getReusable, getTerms, relatedPosts, seriesParts, translationsOf } from '@/lib/data/public';
import { buildRenderCtx } from '@/lib/render-ctx';
import { jsonLd, jsonLdScript } from '@/lib/seo';
import { siteUrl } from '@/lib/utils';
import { PostView } from './PostView';
import { ScopedCode, snippetMap } from './CustomCode';
import { AuthorBox, SeriesBox, Translations } from './ArticleExtras';
import { ActionBar, CodeCopy, Comments, ReadingProgress, SubscribeForm, ViewPing } from './Engage';

/** Shared by /posts/[slug], /[slug] and a static homepage. */
export async function StaticPage({ post, s, path }: { post: Post; s: SiteSettings; path: string }) {
  const isPost = post.type !== 'page';
  const [reusable, snippets, cats, tags, every, profiles] = await Promise.all([
    getReusable(collectRefs(post.blocks, 'reusable')), snippetMap(collectRefs(post.blocks, 'snippet')),
    getTerms('categories'), getTerms('tags'), getAllMeta('any'), getProfiles(),
  ]);
  const all = isPost ? every.filter((p) => (p.type || 'post') === 'post') : [];
  const blocks = expandReusable(post.blocks, reusable);
  const ctx = buildRenderCtx(s, blocks, { macros: post.mathMacros, design: post.design, snippets });
  const i = all.findIndex((p) => p.id === post.id);
  const catNames = cats.filter((c) => post.categoryIds?.includes(c.id)).map((c) => c.name);
  const lang = post.lang || s.general.language, e = s.engagement;
  const profile = profiles.find((p) => p.uid === post.authorId);
  const meta = post as unknown as PostMeta;
  const extra = (
    <>
      <div data-read-end style={{ height: 1 }} />
      <Translations others={translationsOf(every, post)} lang={lang} />
      {isPost ? <SeriesBox post={meta} parts={seriesParts(all, post.seriesSlug)} lang={lang} /> : null}
      {isPost ? <ActionBar postId={post.id} title={post.title} url={siteUrl() + path} lang={lang} likes={e.likes} share={e.share} /> : null}
      {isPost && s.newsletter.enabled ? <SubscribeForm lang={lang} heading={s.newsletter.heading} blurb={s.newsletter.blurb} id="sub-article" /> : null}
      {isPost && e.authorBox && profile ? <AuthorBox profile={profile} lang={lang} /> : null}
    </>
  );
  return (
    <>
      {s.seo.jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd(s, post, path, catNames)) }} /> : null}
      <ScopedCode ctx={{ kind: post.type === 'page' ? 'page' : 'post', id: post.id, slug: post.slug, categorySlugs: post.categorySlugs, tagSlugs: post.tagSlugs, path }} />
      {isPost && e.progressBar ? <ReadingProgress /> : null}
      <CodeCopy lang={lang} />
      {e.views ? <ViewPing postId={post.id} /> : null}
      <div className="wrap">
        <PostView post={{ ...post, blocks }} settings={s} ctx={ctx} categories={cats} tags={tags} related={isPost ? relatedPosts(all, post) : []} prev={i > 0 ? all[i - 1] : null} next={i >= 0 && i < all.length - 1 ? all[i + 1] : null}
          authorHref={profile ? `/author/${profile.slug}` : undefined} extra={extra}
          footer={isPost && e.comments && post.allowComments !== false ? <Comments postId={post.id} lang={lang} /> : undefined} />
      </div>
    </>
  );
}
