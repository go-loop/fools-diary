import { revalidatePath, revalidateTag } from 'next/cache';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { HttpError, fail, requireRole } from '@/lib/firebase/server-auth';
import { readJson } from '@/lib/server/http';
import { slugify } from '@/lib/utils';

export const dynamic = 'force-dynamic';
const url = (v: unknown) => { const s = String(v || '').trim().slice(0, 600); return /^https?:\/\/\S+$/i.test(s) ? s : ''; };

export async function GET(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const p = (await adminDb().collection('profiles').doc(me.uid).get()).data();
    return Response.json({ profile: p || { displayName: me.name || '', slug: slugify(me.name || ''), bio: '', avatar: '', website: '' } });
  } catch (e) { return fail(e); }
}

/** Each staff member edits their own public author profile. */
export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const b = await readJson(req);
    const displayName = String(b.displayName || '').trim().slice(0, 80);
    if (!displayName) throw new HttpError(400, 'Add the name readers should see.');
    const slug = slugify(String(b.slug || displayName));
    if (!slug) throw new HttpError(400, 'Choose a page address using letters or numbers.');
    const db = adminDb();
    const clash = await db.collection('profiles').where('slug', '==', slug).limit(2).get();
    if (clash.docs.some((d) => d.id !== me.uid)) throw new HttpError(409, 'Another author already uses that address.');
    await db.collection('profiles').doc(me.uid).set({ displayName, slug, bio: String(b.bio || '').trim().slice(0, 600), avatar: url(b.avatar), website: url(b.website) });
    await adminAuth().updateUser(me.uid, { displayName });
    await db.collection('users').doc(me.uid).set({ displayName }, { merge: true });
    // Bylines are stored on each article; keep them in step with the profile.
    const posts = await db.collection('posts').where('authorId', '==', me.uid).select('authorName').get();
    const stale = posts.docs.filter((d) => d.data().authorName !== displayName);
    for (let i = 0; i < stale.length; i += 400) {
      const batch = db.batch();
      stale.slice(i, i + 400).forEach((d) => batch.update(d.ref, { authorName: displayName }));
      await batch.commit();
    }
    revalidateTag('profiles', { expire: 0 }); revalidateTag('posts', { expire: 0 }); revalidatePath('/', 'layout');
    return Response.json({ ok: true, slug });
  } catch (e) { return fail(e); }
}
