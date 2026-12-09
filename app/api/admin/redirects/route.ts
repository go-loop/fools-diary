import { revalidatePath, revalidateTag } from 'next/cache';
import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail, requireRole } from '@/lib/firebase/server-auth';
import { readJson, sha, validId } from '@/lib/server/http';
import { Redirect, makesLoop, normalizeFrom, normalizeTo } from '@/lib/redirect-rules';

export const dynamic = 'force-dynamic';
const col = () => adminDb().collection('redirects');
const idOf = (from: string) => sha(from).slice(0, 40);
const all = async () => (await col().limit(2000).get()).docs.map((d) => ({ id: d.id, ...d.data() }) as Redirect);
const bust = (paths: string[]) => { revalidateTag('redirects', { expire: 0 }); paths.forEach((p) => p.startsWith('/') && revalidatePath(p)); };

export async function GET(req: Request) {
  try {
    await requireRole(req, ['admin', 'editor']);
    return Response.json({ redirects: (await all()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)) });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const b = await readJson(req);

    if (b.auto) { // a published article changed its address
      if (!validId(b.postId)) throw new HttpError(400, 'Unknown article.');
      const p = (await adminDb().collection('posts').doc(b.postId).get()).data();
      if (!p || (me.role === 'author' && p.authorId !== me.uid)) throw new HttpError(403, 'You do not have permission to do that.');
      // Slugs are written by the browser: accept plain ones only, so `to` can never become "//other-site".
      const plain = (x: unknown): x is string => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,120}$/.test(x);
      if (p.status !== 'published' || !plain(p.slug) || !plain(b.fromSlug)) throw new HttpError(400, 'That address cannot be redirected automatically.');
      const base = p.type === 'page' ? '/' : '/posts/';
      const from = normalizeFrom(base + b.fromSlug), to = base + p.slug;
      if (!from || from === to) return Response.json({ ok: true });
      const taken = await adminDb().collection('posts').where('slug', '==', b.fromSlug).where('status', '==', 'published').limit(5).get();
      if (taken.docs.some((d) => (d.data().type || 'post') === (p.type || 'post'))) return Response.json({ ok: true });
      const rules = await all(), batch = adminDb().batch();
      rules.filter((r) => r.from === to).forEach((r) => batch.delete(col().doc(r.id!))); // the new address is live again
      rules.filter((r) => r.to === from && r.from !== to).forEach((r) => batch.update(col().doc(r.id!), { to })); // no chains
      batch.set(col().doc(idOf(from)), { from, to, permanent: true, auto: true, createdAt: Date.now() });
      await batch.commit();
      bust([from, to]);
      return Response.json({ ok: true });
    }

    if (me.role === 'author') throw new HttpError(403, 'Only editors and administrators manage redirects.');
    const from = normalizeFrom(b.from), to = normalizeTo(b.to);
    if (!from) throw new HttpError(400, 'The old address must be a path on this site, e.g. /posts/old-title.');
    if (!to) throw new HttpError(400, 'The new address must start with / or https://.');
    if (makesLoop((await all()).filter((r) => r.from !== from), from, to)) throw new HttpError(400, 'That would create a redirect loop.');
    await col().doc(idOf(from)).set({ from, to, permanent: b.permanent !== false, auto: false, createdAt: Date.now() });
    bust([from]);
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}

export async function DELETE(req: Request) {
  try {
    await requireRole(req, ['admin', 'editor']);
    const { id } = await readJson(req);
    if (!validId(id)) throw new HttpError(400, 'Unknown redirect.');
    const from = (await col().doc(id).get()).data()?.from;
    await col().doc(id).delete();
    bust(from ? [from] : []);
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
