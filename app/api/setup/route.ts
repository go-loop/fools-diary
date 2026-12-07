import { createHash, timingSafeEqual } from 'node:crypto';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { HttpError, fail } from '@/lib/firebase/server-auth';

export const dynamic = 'force-dynamic';
const same = (a = '', b = '') => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function GET() {
  try {
    const snap = await adminDb().doc('system/setup').get();
    return Response.json({ needsSetup: !snap.exists, keyConfigured: !!process.env.SETUP_KEY });
  } catch (e) { return Response.json({ needsSetup: false, error: 'Firebase Admin is not configured on the server.' }); }
}
/** One-time claim of the first administrator. Requires SETUP_KEY (a server secret) and, optionally, INITIAL_ADMIN_EMAIL. */
export async function POST(req: Request) {
  try {
    const { setupKey } = await req.json().catch(() => ({}));
    const key = process.env.SETUP_KEY;
    if (!key) throw new HttpError(503, 'Setup is disabled. Set the SETUP_KEY secret on the server first.');
    if (!same(String(setupKey || ''), key)) throw new HttpError(403, 'That setup key is not correct.');
    const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
    const u = await adminAuth().verifyIdToken(token).catch(() => { throw new HttpError(401, 'Sign in first.'); });
    const only = process.env.INITIAL_ADMIN_EMAIL;
    if (only && (u.email?.toLowerCase() !== only.toLowerCase() || !u.email_verified)) throw new HttpError(403, 'This account may not claim the administrator role.');
    const db = adminDb(), ref = db.doc('system/setup');
    await db.runTransaction(async (tx) => {
      if ((await tx.get(ref)).exists) throw new HttpError(409, 'An administrator already exists. Sign in instead.');
      tx.set(ref, { by: u.uid, at: Date.now() });
      tx.set(db.doc(`users/${u.uid}`), { email: u.email || '', displayName: u.name || '', role: 'admin', createdAt: Date.now() });
    });
    await adminAuth().setCustomUserClaims(u.uid, { role: 'admin' });
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
