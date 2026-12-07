import type { Post, SiteSettings } from '@/lib/types';
import { collectRefs, expandReusable } from '@/lib/blocks/utils';
import { getAllMeta, getReusable, getTerms, relatedPosts } from '@/lib/data/public';
import { buildRenderCtx } from '@/lib/render-ctx';
import { jsonLd, jsonLdScript } from '@/lib/seo';
import { PostView } from './PostView';
import { ScopedCode, snippetMap } from './CustomCode';

/** Shared by /posts/[slug], /[slug] and a static homepage. */
export async function StaticPage({ post, s, path }: { post: Post; s: SiteSettings; path: string }) {
  const [reusable, snippets, cats, tags, all] = await Promise.all([
    getReusable(collectRefs(post.blocks, 'reusable')), snippetMap(collectRefs(post.blocks, 'snippet')),
    getTerms('categories'), getTerms('tags'), post.type === 'post' ? getAllMeta('post') : Promise.resolve([]),
  ]);
  const blocks = expandReusable(post.blocks, reusable);
  const ctx = buildRenderCtx(s, blocks, { macros: post.mathMacros, design: post.design, snippets });
  const i = all.findIndex((p) => p.id === post.id);
  const catNames = cats.filter((c) => post.categoryIds?.includes(c.id)).map((c) => c.name);
  return (
    <>
      {s.seo.jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd(s, post, path, catNames)) }} /> : null}
      <ScopedCode ctx={{ kind: post.type === 'page' ? 'page' : 'post', id: post.id, slug: post.slug, categorySlugs: post.categorySlugs, tagSlugs: post.tagSlugs, path }} />
      <div className="wrap">
        <PostView post={{ ...post, blocks }} settings={s} ctx={ctx} categories={cats} tags={tags} related={post.type === 'post' ? relatedPosts(all, post) : []} prev={i > 0 ? all[i - 1] : null} next={i >= 0 && i < all.length - 1 ? all[i + 1] : null} />
      </div>
    </>
  );
}
