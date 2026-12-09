import { createHash, timingSafeEqual } from 'node:crypto';
import { adminDb } from '../firebase/admin';
import { HttpError } from '../firebase/server-auth';

export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const safeEqual = (a = '', b = '') => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
/** Avatar seed for a commenter: a salted hash of their email, so the same person always gets the same icon but the address stays private. */
export const avatarSeed = (email: string) => sha(`avatar|${process.env.AVATAR_SALT || process.env.SETUP_KEY || 'fools-diary'}|${email.trim().toLowerCase()}`).slice(0, 24);
export const validEmail = (e: string) => e.length <= 254 && /^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;]{2,}$/.test(e);
export const validId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id);

/**
 * Vercel sets x-real-ip itself. X-Forwarded-For can be prefixed by the caller, so otherwise we take the LAST entry.
 */
export function clientIp(req: Request) {
  const h = req.headers;
  return h.get('x-real-ip') || (h.get('x-forwarded-for') || '').split(',').pop()!.trim() || 'unknown';
}

/** Reads a small JSON object body; rejects oversized or malformed input. */
export async function readJson(req: Request, max = 20_000): Promise<Record<string, any>> {
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, 'That is too long.');
  try {
    const j = JSON.parse(text || '{}');
    if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('not an object');
    return j;
  } catch (e) { throw new HttpError(400, 'Malformed request.'); }
}

/** Fixed-window limiter stored in Firestore (works across server instances). IPs are only stored hashed. */
export async function rateLimit(scope: string, who: string, max: number, windowSeconds: number) {
  const now = Date.now(), win = Math.floor(now / (windowSeconds * 1000));
  const ref = adminDb().collection('rateLimits').doc(sha(`${scope}|${who}|${win}`).slice(0, 40));
  await adminDb().runTransaction(async (tx) => {
    const n = ((await tx.get(ref)).data()?.n as number) || 0;
    if (n >= max) throw new HttpError(429, 'Too many requests. Please wait a while and try again.');
    // `expireAt` lets an optional Firestore TTL policy clean these documents up (not needed on the free plan: they are tiny).
    tx.set(ref, { n: n + 1, expireAt: new Date(now + windowSeconds * 2000) });
  });
}
