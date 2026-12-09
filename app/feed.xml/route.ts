import { getAllMeta, loadSettings } from '@/lib/data/public';
import { siteUrl } from '@/lib/utils';

export const revalidate = 300;
const x = (s: string) => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export async function GET() {
  const [s, posts] = await Promise.all([loadSettings(), getAllMeta('post')]);
  const b = siteUrl();
  const items = posts.slice(0, s.reading.feedItems || 20).map((p) => `<item><title>${x(p.title)}</title><link>${b}/posts/${p.slug}</link><guid isPermaLink="true">${b}/posts/${p.slug}</guid><pubDate>${new Date(p.publishedAt || 0).toUTCString()}</pubDate><description>${x(p.excerpt || '')}</description>${p.authorName ? `<dc:creator>${x(p.authorName)}</dc:creator>` : ''}</item>`).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>${x(s.general.title)}</title><link>${b}</link><description>${x(s.general.tagline)}</description><language>${x(s.general.language)}</language><atom:link href="${b}/feed.xml" rel="self" type="application/rss+xml"/>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
