import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail } from '@/lib/firebase/server-auth';
import { safeEqual, validId } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/**
 * Confirm or unsubscribe. POST only, so that email link scanners (which fetch URLs) cannot act for the reader.
 * Parameters come from the query string, which also serves RFC 8058 one-click unsubscribe.
 */
export async function POST(req: Request) {
  try {
    const q = new URL(req.url).searchParams, id = q.get('id'), token = q.get('t') || '', action = q.get('action');
    if (!validId(id) || !token) throw new HttpError(400, 'This link is not complete.');
    const ref = adminDb().collection('subscribers').doc(id), d = (await ref.get()).data();
    if (!d || !safeEqual(token, d.token)) throw new HttpError(404, 'This link is no longer valid.');
    if (action === 'confirm') {
      if (d.status !== 'confirmed') await ref.update({ status: 'confirmed', confirmedAt: Date.now() });
    } else if (action === 'unsubscribe') await ref.delete(); // we keep nothing about people who leave
    else throw new HttpError(400, 'Unknown action.');
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
