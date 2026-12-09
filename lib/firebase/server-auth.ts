import { adminAuth } from './admin';
import type { Role } from '../types';

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export interface Actor { uid: string; email?: string; role: Role; name?: string }

/** Verifies the Firebase ID token in `Authorization: Bearer …` and checks the role claim. */
export async function requireRole(req: Request, roles: Role[]): Promise<Actor> {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) throw new HttpError(401, 'Sign in required.');
  let d: any;
  try { d = await adminAuth().verifyIdToken(token); } catch (e) { throw new HttpError(401, 'Your session expired. Sign in again.'); }
  if (!d.role || !roles.includes(d.role)) throw new HttpError(403, 'You do not have permission to do that.');
  return { uid: d.uid, email: d.email, role: d.role, name: d.name };
}
export function fail(e: any) {
  const status = e instanceof HttpError ? e.status : 500;
  if (status === 500) console.error(e);
  return Response.json({ error: status === 500 ? 'Unexpected server error.' : e.message }, { status });
}
