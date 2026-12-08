import { adminDb } from '@/lib/firebase/admin';
import { fail, requireRole } from '@/lib/firebase/server-auth';
import { slugify, uid } from '@/lib/utils';

export const dynamic = 'force-dynamic';
const RESERVED = ['admin', 'api', 'preview', 'posts', 'category', 'tag', 'search', 'archive', 'page', 'author', 'series', 'subscribe', 'newsletter', 'feed.xml', 'sitemap.xml', 'robots.txt', '_next'];
/** Returns a slug that is unique among posts/pages of the same type (checked with the Admin SDK, so authors can use it too). */
export async function POST(req: Request) {
  try {
    await requireRole(req, ['admin', 'editor', 'author']);
    const { slug, type = 'post', id } = await req.json();
    let base = slugify(slug || '') || 'untitled';
    if (type === 'page' && RESERVED.includes(base)) base += '-page';
    for (let i = 1; i < 60; i++) {
      const cand = i === 1 ? base : `${base}-${i}`;
      const snap = await adminDb().collection('posts').where('slug', '==', cand).where('type', '==', type).limit(3).get();
      if (snap.docs.every((d) => d.id === id)) return Response.json({ slug: cand });
    }
    return Response.json({ slug: `${base}-${uid(4)}` });
  } catch (e) { return fail(e); }
}
