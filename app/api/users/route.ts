import { randomBytes } from 'node:crypto';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { HttpError, fail, requireRole } from '@/lib/firebase/server-auth';

export const dynamic = 'force-dynamic';
const ROLES = ['admin', 'editor', 'author'];
const check = (r: any) => { if (!ROLES.includes(r)) throw new HttpError(400, 'Role must be admin, editor or author.'); };

export async function POST(req: Request) {
  try {
    await requireRole(req, ['admin']);
    const { email, displayName, role, password } = await req.json();
    check(role);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email || '')) throw new HttpError(400, 'Enter a valid email address.');
    const u = await adminAuth().createUser({ email, displayName: displayName || undefined, password: password && password.length >= 8 ? password : randomBytes(18).toString('base64url') });
    await adminAuth().setCustomUserClaims(u.uid, { role });
    await adminDb().doc(`users/${u.uid}`).set({ email, displayName: displayName || '', role, createdAt: Date.now() });
    const resetLink = await adminAuth().generatePasswordResetLink(email).catch(() => null);
    return Response.json({ uid: u.uid, resetLink });
  } catch (e) { return fail(e); }
}
export async function PATCH(req: Request) {
  try {
    const me = await requireRole(req, ['admin']);
    const { uid, role, disabled, displayName } = await req.json();
    if (uid === me.uid && role && role !== 'admin') throw new HttpError(400, 'You cannot remove your own administrator role.');
    const patch: any = {};
    if (role) { check(role); await adminAuth().setCustomUserClaims(uid, { role }); patch.role = role; }
    if (typeof disabled === 'boolean') { if (uid === me.uid) throw new HttpError(400, 'You cannot disable your own account.'); await adminAuth().updateUser(uid, { disabled }); patch.disabled = disabled; if (disabled) await adminAuth().revokeRefreshTokens(uid); }
    if (typeof displayName === 'string') { await adminAuth().updateUser(uid, { displayName }); patch.displayName = displayName; }
    await adminDb().doc(`users/${uid}`).set(patch, { merge: true });
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
export async function DELETE(req: Request) {
  try {
    const me = await requireRole(req, ['admin']);
    const { uid } = await req.json();
    if (uid === me.uid) throw new HttpError(400, 'You cannot delete your own account.');
    await adminAuth().deleteUser(uid);
    await adminDb().doc(`users/${uid}`).delete();
    await adminDb().doc(`profiles/${uid}`).delete();
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
