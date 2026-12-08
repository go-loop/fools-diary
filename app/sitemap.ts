import type { MetadataRoute } from 'next';
import { getAllMeta, getProfiles, getTerms } from '@/lib/data/public';
import { siteUrl } from '@/lib/utils';

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, pages, cats, tags, profiles] = await Promise.all([getAllMeta('post'), getAllMeta('page'), getTerms('categories'), getTerms('tags'), getProfiles()]);
  const series = [...new Set(posts.map((p) => p.seriesSlug).filter(Boolean))];
  const b = siteUrl(), ok = (p: any) => !p.seo?.noindex;
  return [
    { url: b, changeFrequency: 'daily', priority: 1 }, { url: `${b}/archive`, changeFrequency: 'weekly', priority: 0.5 },
    ...posts.filter(ok).map((p) => ({ url: `${b}/posts/${p.slug}`, lastModified: new Date(p.updatedAt || p.publishedAt || 0), changeFrequency: 'monthly' as const, priority: 0.8 })),
    ...pages.filter(ok).map((p) => ({ url: `${b}/${p.slug}`, lastModified: new Date(p.updatedAt || 0), priority: 0.6 })),
    ...series.map((x) => ({ url: `${b}/series/${x}`, priority: 0.5 })), ...profiles.filter((a) => posts.some((p) => p.authorId === a.uid)).map((a) => ({ url: `${b}/author/${a.slug}`, priority: 0.4 })),
    ...cats.map((c) => ({ url: `${b}/category/${c.slug}`, priority: 0.4 })), ...tags.map((t) => ({ url: `${b}/tag/${t.slug}`, priority: 0.3 })),
  ];
}
