import { loadSettings } from '@/lib/data/public';
import { siteUrl } from '@/lib/utils';

export const revalidate = 300;
export async function GET() {
  const s = await loadSettings();
  const body = (s.seo.noindexSite ? 'User-agent: *\nDisallow: /' : s.seo.robots) + `\n\nSitemap: ${siteUrl()}/sitemap.xml\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
