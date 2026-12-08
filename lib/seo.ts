import type { Metadata } from 'next';
import type { Post, PostMeta, Seo, SiteSettings } from './types';
import { isoDate, siteUrl } from './utils';

export const titleOf = (s: SiteSettings, t?: string) => (t ? s.seo.titleTemplate.replace('%title%', t).replace('%site%', s.general.title) : s.general.title);
interface Opts { title?: string; description?: string; path: string; image?: string; type?: 'website' | 'article'; seo?: Seo; published?: number | null; modified?: number; authors?: string[]; tags?: string[]; noindex?: boolean; languages?: Record<string, string> }
export function buildMetadata(s: SiteSettings, o: Opts): Metadata {
  const title = o.seo?.title || o.title, description = o.seo?.description || o.description || s.seo.description;
  const url = o.seo?.canonical || siteUrl() + o.path, image = o.seo?.ogImage || o.image || s.seo.ogImage;
  const noindex = o.noindex || o.seo?.noindex || s.seo.noindexSite;
  return {
    title: { absolute: titleOf(s, title) }, description, keywords: o.seo?.keywords || undefined,
    alternates: { canonical: url, languages: o.languages, types: { 'application/rss+xml': siteUrl() + '/feed.xml' } },
    robots: { index: !noindex, follow: !(o.seo?.nofollow || noindex) },
    openGraph: { type: o.type || 'website', title: title || s.general.title, description, url, siteName: s.general.title, locale: s.general.language, images: image ? [{ url: image }] : undefined,
      ...(o.type === 'article' ? { publishedTime: isoDate(o.published), modifiedTime: isoDate(o.modified), authors: o.authors, tags: o.tags } : {}) },
    twitter: { card: image ? 'summary_large_image' : 'summary', title: title || s.general.title, description, creator: s.seo.twitter || undefined, images: image ? [image] : undefined },
    verification: { google: s.seo.googleVerification || undefined, other: s.seo.bingVerification ? { 'msvalidate.01': s.seo.bingVerification } : undefined },
    icons: s.general.faviconUrl ? { icon: s.general.faviconUrl } : undefined,
  };
}
export function jsonLd(s: SiteSettings, p: Post | PostMeta, path: string, catNames: string[] = []) {
  const url = siteUrl() + path;
  const graph: any[] = [{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: s.general.title, item: siteUrl() }, { '@type': 'ListItem', position: 2, name: p.title, item: url }] }];
  graph.push(p.type === 'page'
    ? { '@type': 'WebPage', name: p.title, url, description: p.seo?.description || p.excerpt }
    : { '@type': 'BlogPosting', headline: p.title, url, mainEntityOfPage: url, description: p.seo?.description || p.excerpt, datePublished: isoDate(p.publishedAt), dateModified: isoDate(p.updatedAt),
        author: { '@type': 'Person', name: p.authorName || s.general.title }, publisher: { '@type': 'Organization', name: s.general.title, logo: s.general.logoUrl || undefined },
        image: p.seo?.ogImage || p.featured?.url || s.seo.ogImage || undefined, keywords: [...(p.tagSlugs || []), ...catNames].join(', ') || undefined, inLanguage: p.lang || s.general.language, wordCount: p.wordCount, articleSection: catNames[0] });
  return { '@context': 'https://schema.org', '@graph': graph };
}
export const jsonLdScript = (o: any) => JSON.stringify(o).replace(/</g, '\\u003c');
