import { adminDb } from '@/lib/firebase/admin';
import { Actor, HttpError, fail, requireRole } from '@/lib/firebase/server-auth';
import { avatarSeed, readJson, validId } from '@/lib/server/http';
import type { Comment } from '@/lib/types';

export const dynamic = 'force-dynamic';
const STATUSES = ['pending', 'approved', 'spam'];
const col = () => adminDb().collection('comments');

/** Authors moderate comments on their own articles; editors and administrators moderate everything. */
async function ownPostIds(me: Actor): Promise<Set<string> | null> {
  if (me.role !== 'author') return null;
  const snap = await adminDb().collection('posts').where('authorId', '==', me.uid).select('title').get();
  return new Set(snap.docs.map((d) => d.id));
}
async function loadAllowed(me: Actor, id: unknown) {
  if (!validId(id)) throw new HttpError(400, 'Unknown comment.');
  const snap = await col().doc(id).get();
  if (!snap.exists) throw new HttpError(404, 'Comment not found.');
  const c = { ...(snap.data() as Comment), id };
  const own = await ownPostIds(me);
  if (own && !own.has(c.postId)) throw new HttpError(403, 'You can only moderate comments on your own articles.');
  return c;
}

export async function GET(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const q = new URL(req.url).searchParams.get('status') || 'pending';
    const status = STATUSES.includes(q) ? q : 'pending';
    const own = await ownPostIds(me);
    const snap = await col().where('status', '==', status).orderBy('createdAt', 'desc').limit(own ? 1000 : 300).get();
    const comments = snap.docs.map((d) => ({ ...(d.data() as Comment), id: d.id, ipHash: undefined })).filter((c) => !own || own.has(c.postId)).slice(0, 300);
    const counts: Record<string, number> = {};
    if (!own) for (const s of STATUSES) counts[s] = (await col().where('status', '==', s).count().get()).data().count;
    else counts[status] = comments.length;
    return Response.json({ comments, counts });
  } catch (e) { return fail(e); }
}

export async function PATCH(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const b = await readJson(req);
    if (!STATUSES.includes(b.status)) throw new HttpError(400, 'Unknown status.');
    const c = await loadAllowed(me, b.id);
    await col().doc(c.id).update({ status: b.status });
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}

/** Staff reply, published immediately with an "Author" badge. */
export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const b = await readJson(req);
    const body = String(b.body || '').trim().slice(0, 3000);
    if (!body) throw new HttpError(400, 'Write a reply first.');
    const parent = await loadAllowed(me, b.parentId);
    const profile = (await adminDb().collection('users').doc(me.uid).get()).data();
    if (parent.status !== 'approved') await col().doc(parent.id).update({ status: 'approved' });
    await col().doc().set({
      postId: parent.postId, postSlug: parent.postSlug, postTitle: parent.postTitle, parentId: parent.parentId || parent.id,
      name: profile?.displayName || me.name || 'The author', email: me.email || '', body, status: 'approved', createdAt: Date.now(), isStaff: true, avatar: avatarSeed(me.email || me.uid),
    });
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}

/** Deleting a comment also removes the replies under it. */
export async function DELETE(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const c = await loadAllowed(me, (await readJson(req)).id);
    const replies = await col().where('parentId', '==', c.id).limit(400).get();
    const batch = adminDb().batch();
    replies.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(col().doc(c.id));
    await batch.commit();
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
