import { adminDb } from '@/lib/firebase/admin';
import { fail, requireRole } from '@/lib/firebase/server-auth';

export const dynamic = 'force-dynamic';
const dayAgo = (n: number) => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
const addUp = (into: Record<string, number>, from?: Record<string, number>) => { for (const [k, v] of Object.entries(from || {})) into[k] = (into[k] || 0) + v; };
const top = (m: Record<string, number>) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10);

export async function GET(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const db = adminDb(), own = me.role === 'author';
    const asked = Number(new URL(req.url).searchParams.get('days'));
    const range = [7, 30, 90].includes(asked) ? asked : 30;
    const since = dayAgo(range - 1);
    let q: any = db.collection('posts').where('status', '==', 'published');
    if (own) q = q.where('authorId', '==', me.uid);
    const [posts, stats, daily] = await Promise.all([
      q.select('title', 'slug', 'type', 'publishedAt').get(),
      db.collection('stats').get(),
      db.collection('statsDaily').where('day', '>=', dayAgo(2 * range - 1)).get(), // this period and the one before
    ]);
    const all = new Map<string, any>(stats.docs.map((d) => [d.id, d.data()]));
    const mine = new Set<string>(posts.docs.map((d: any) => d.id));

    const series = new Map<string, number>(Array.from({ length: range }, (_, i) => [dayAgo(range - 1 - i), 0]));
    const totals = { views: 0, reads: 0, likes: 0 }, recent: Record<string, number> = {}, sources: Record<string, number> = {}, devices: Record<string, number> = {};
    let previousViews = 0;
    for (const doc of daily.docs) {
      const d = doc.data() as any, current = d.day >= since;
      // Authors see only their own articles; editors and administrators see the whole site.
      const rows = Object.entries<any>(d.byPost || {}).filter(([id]) => !own || mine.has(id));
      const sum = (f: string) => (own ? rows.reduce((n, [, v]) => n + (v[f] || 0), 0) : d[f] || 0);
      if (!current) { previousViews += sum('views'); continue; }
      series.set(d.day, sum('views'));
      totals.views += sum('views'); totals.reads += sum('reads'); totals.likes += sum('likes');
      for (const [id, v] of rows) recent[id] = (recent[id] || 0) + (v.views || 0);
      if (!own) { addUp(sources, d.sources); addUp(devices, d.devices); }
    }

    const rows = posts.docs.map((d: any) => {
      const p = d.data(), s = all.get(d.id) || {};
      return { id: d.id, title: p.title, slug: p.slug, type: p.type, publishedAt: p.publishedAt, recent: recent[d.id] || 0, views: s.views || 0, reads: s.reads || 0, likes: s.likes || 0 };
    }).sort((a: any, b: any) => b.recent - a.recent || b.views - a.views);

    const count = async (status: string) => (await db.collection('comments').where('status', '==', status).count().get()).data().count;
    const comments = own ? null : { approved: await count('approved'), pending: await count('pending') };
    let subscribers: { total: number; recent: number } | null = null;
    if (me.role === 'admin') {
      const subs = await db.collection('subscribers').where('status', '==', 'confirmed').select('createdAt').get();
      const from = Date.parse(since);
      subscribers = { total: subs.docs.length, recent: subs.docs.filter((d) => d.data().createdAt >= from).length };
    }
    return Response.json({
      range, totals, previousViews, comments, subscribers, posts: rows,
      days: Array.from(series, ([day, views]) => ({ day, views })),
      sources: top(sources), devices: top(devices),
    });
  } catch (e) { return fail(e); }
}
