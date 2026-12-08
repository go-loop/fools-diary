import Link from 'next/link';
import React from 'react';
import type { Post, PostMeta, SiteSettings, Term } from '@/lib/types';
import type { RenderCtx } from '@/lib/render-ctx';
import { cn, fmtDate, isoDate } from '@/lib/utils';
import { fontsHref } from '@/lib/fonts';
import { PostBody } from '../render/BlockRenderer';
import { SmartImage } from '../render/SmartImage';
import { PostCard } from './PostList';
import { dateLocale, fill, strings, textDir } from '@/lib/i18n';

interface Props { post: Post; settings: SiteSettings; ctx: RenderCtx; categories: Term[]; tags: Term[]; related?: PostMeta[]; prev?: PostMeta | null; next?: PostMeta | null; authorHref?: string; extra?: React.ReactNode; footer?: React.ReactNode }
const Toc = ({ ctx, side, label }: { ctx: RenderCtx; side?: boolean; label: string }) => {
  const hs = ctx.numbering.headings.filter((h) => h.level <= 3);
  if (!hs.length) return null;
  return <nav className={cn('toc', side && 'toc-side')} aria-label={label}><p className="toc-title">{label}</p><ol>{hs.map((h) => <li key={h.id} className={`lvl-${h.level}`}><a href={`#${h.id}`}>{h.number ? <span className="sec-num">{h.number}</span> : null}{h.text}</a></li>)}</ol></nav>;
};

export function PostView({ post, settings: s, ctx, categories, tags, related = [], prev, next, authorHref, extra, footer }: Props) {
  const d = post.design || {}, isPage = post.type === 'page';
  const lang = post.lang || s.general.language, t = strings(lang), loc = dateLocale(lang);
  const tpl = s.templates.find((t) => t.id === (d.template || (isPage ? 'minimal' : s.writing.defaultTemplate))) || s.templates[0];
  let toc = tpl.toc; if (d.showToc === 'yes' && toc === 'none') toc = 'top'; if (d.showToc === 'no') toc = 'none';
  const L = s.theme.layout, width = d.width || (tpl.width === 'wide' ? L.wideWidth : tpl.width === 'page' ? L.pageWidth : L.contentWidth);
  const vars: any = {};
  if (d.bg) vars['--fd-bg'] = d.bg; if (d.color) vars['--fd-text'] = d.color;
  if (d.accent) { vars['--fd-link'] = d.accent; vars['--fd-primary'] = d.accent; }
  if (d.fontBody) vars['--fd-font-body'] = d.fontBody; if (d.fontHeading) vars['--fd-font-heading'] = d.fontHeading;
  vars['--fd-w-content'] = `${width}px`;
  const cats = categories.filter((c) => post.categoryIds?.includes(c.id)), tg = tags.filter((t) => post.tagIds?.includes(t.id));
  const fonts = fontsHref([d.fontBody, d.fontHeading]);
  const css = [d.header === 'hidden' && '.site-header{display:none!important}', d.header === 'transparent' && '.site-header{background:transparent!important;border-color:transparent!important;backdrop-filter:none!important;position:absolute!important;left:0;right:0}', d.footer === 'hidden' && '.site-footer{display:none!important}'].filter(Boolean).join('');
  const sections = tpl.sections.filter((x) => !(isPage && ['meta', 'tags', 'related', 'nav', 'breadcrumbs'].includes(x)) && !(x === 'title' && d.hideTitle) && !(x === 'meta' && d.hideMeta));
  const sec = (id: string) => {
    switch (id) {
      case 'breadcrumbs': return <nav key={id} className="crumbs" aria-label="Breadcrumb"><ol><li><Link href="/">{t.home}</Link></li>{cats[0] ? <li><Link href={`/category/${cats[0].slug}`}>{cats[0].name}</Link></li> : null}</ol></nav>;
      case 'title': return <h1 key={id} className="post-title" style={{ fontSize: `${tpl.titleSize}rem`, textAlign: tpl.titleAlign }}>{post.title}</h1>;
      case 'meta': return (
        <p key={id} className="post-meta" style={{ justifyContent: tpl.titleAlign === 'center' ? 'center' : undefined }}>
          {post.authorName ? <span>{authorHref ? <Link href={authorHref} rel="author">{post.authorName}</Link> : post.authorName}</span> : null}
          <time dateTime={isoDate(post.publishedAt)}>{fmtDate(post.publishedAt, undefined, loc)}</time>
          <span>{fill(t.minRead, { n: post.readingTime })}</span>
          {post.updatedAt && post.publishedAt && post.updatedAt - post.publishedAt > 864e5 ? <span>{fill(t.updated, { date: fmtDate(post.updatedAt, undefined, loc) })}</span> : null}
          {cats.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className="chip">{c.name}</Link>)}
        </p>);
      case 'featured': return post.featured?.url ? <figure key={id} className="post-hero"><SmartImage src={post.featured.url} alt={post.featured.alt} width={post.featured.width} height={post.featured.height} priority sizes="(max-width: 1100px) 100vw, 1040px" /></figure> : null;
      case 'excerpt': return post.excerpt ? <p key={id} className="lede" style={{ textAlign: tpl.titleAlign }}>{post.excerpt}</p> : null;
      case 'toc': return toc === 'top' ? <Toc key={id} ctx={ctx} label={t.contents} /> : null;
      case 'content': return toc === 'sidebar' && ctx.numbering.headings.length ? <div key={id} className="post-grid"><aside><Toc ctx={ctx} side label={t.contents} /></aside><PostBody blocks={post.blocks} ctx={ctx} /></div> : <PostBody key={id} blocks={post.blocks} ctx={ctx} />;
      case 'tags': return tg.length ? <ul key={id} className="tag-list" aria-label="Tags">{tg.map((t) => <li key={t.id}><Link href={`/tag/${t.slug}`}>{t.name}</Link></li>)}</ul> : null;
      case 'related': return related.length ? <section key={id} className="related"><h2>{t.keepReading}</h2><div className="post-list pl-grid card-plain">{related.map((r) => <PostCard key={r.id} p={r} showExcerpt={false} lang={lang} />)}</div></section> : null;
      case 'nav': return prev || next ? <nav key={id} className="post-nav" aria-label="Adjacent posts">{prev ? <Link href={`/posts/${prev.slug}`} rel="prev"><small>{t.newer}</small>{prev.title}</Link> : <span />}{next ? <Link href={`/posts/${next.slug}`} rel="next"><small>{t.older}</small>{next.title}</Link> : <span />}</nav> : null;
    }
    return null;
  };
  // Series box, sharing, author box: right after the article text, before related posts.
  const rendered = sections.map(sec);
  if (extra) {
    const at = Math.max(sections.lastIndexOf('tags'), sections.lastIndexOf('content'));
    rendered.splice(at < 0 ? rendered.length : at + 1, 0, <React.Fragment key="extra">{extra}</React.Fragment>);
  }
  return (
    <div className="post-wrap" style={vars}>
      {css ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null}
      {fonts ? <link rel="stylesheet" href={fonts} /> : null}
      <article className={cn('post', `tpl-${tpl.id}`, `type-${post.type}`)} style={{ maxWidth: width, marginInline: 'auto' }} lang={lang} dir={textDir(lang)}>{rendered}</article>
      {footer ? <div style={{ maxWidth: width, marginInline: 'auto' }}>{footer}</div> : null}
    </div>
  );
}
