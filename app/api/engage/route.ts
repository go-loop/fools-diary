import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail } from '@/lib/firebase/server-auth';
import { deviceName, isBot, sourceName } from '@/lib/analytics';
import { siteUrl } from '@/lib/utils';
import { clientIp, rateLimit, readJson, sha, validId } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get('post');
    if (!validId(id)) throw new HttpError(400, 'Unknown article.');
    const d = (await adminDb().collection('stats').doc(id).get()).data();
    return Response.json({ likes: d?.likes || 0 });
  } catch (e) { return fail(e); }
}

/** Anonymous, cookie-free counters. IP addresses are hashed and used only to stop repeat counting. */
export async function POST(req: Request) {
  try {
    const b = await readJson(req, 500);
    if (!validId(b.postId) || !['view', 'read', 'like'].includes(b.kind)) throw new HttpError(400, 'Unknown request.');
    const ua = req.headers.get('user-agent') || '';
    if (isBot(ua)) return Response.json({ ok: true, counted: false });
    const who = sha('ip|' + clientIp(req));
    const field = `${b.kind as 'view' | 'read' | 'like'}s`;
    try { await rateLimit(`${b.kind}:${b.postId}`, who, 1, b.kind === 'view' ? 3600 : 86400); await rateLimit('engage', who, 120, 3600); }
    catch (e) { if (e instanceof HttpError && e.status === 429) return Response.json({ ok: true, counted: false }); throw e; }
    const post = (await adminDb().collection('posts').doc(b.postId).get()).data();
    if (!post || post.status !== 'published') throw new HttpError(404, 'Unknown article.');
    const day = new Date().toISOString().slice(0, 10);
    const batch = adminDb().batch();
    batch.set(adminDb().collection('stats').doc(b.postId), { [field]: FieldValue.increment(1) }, { merge: true });
    const daily: Record<string, unknown> = { day, [field]: FieldValue.increment(1), byPost: { [b.postId]: { [field]: FieldValue.increment(1) } } };
    if (b.kind === 'view') {
      // Only the category of device and the referring site are kept, never anything about the person.
      daily.sources = { [sourceName(b.ref, b.tag, new URL(siteUrl()).hostname)]: FieldValue.increment(1) };
      daily.devices = { [deviceName(ua)]: FieldValue.increment(1) };
    }
    batch.set(adminDb().collection('statsDaily').doc(day), daily, { merge: true });
    await batch.commit();
    return Response.json({ ok: true, counted: true });
  } catch (e) { return fail(e); }
}
