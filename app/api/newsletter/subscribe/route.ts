import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail } from '@/lib/firebase/server-auth';
import { clientIp, rateLimit, readJson, sha, validEmail } from '@/lib/server/http';
import { mailConfigured, sendMail } from '@/lib/server/mail';
import { confirmMail, newToken, subscriberId } from '@/lib/server/newsletter';
import { mergeSettings } from '@/lib/data/settings';

export const dynamic = 'force-dynamic';

/** Double opt-in. The response is identical for new, pending and existing addresses, so it leaks nothing. */
export async function POST(req: Request) {
  try {
    const b = await readJson(req, 2000);
    const email = String(b.email || '').trim().toLowerCase();
    if (!validEmail(email)) throw new HttpError(400, 'Please enter a valid email address.');
    if (b.website_url) return Response.json({ ok: true }); // honeypot
    await rateLimit('subscribe', sha('ip|' + clientIp(req)), 5, 3600);
    const s = mergeSettings((await adminDb().doc('settings/site').get()).data());
    if (!s.newsletter.enabled || !mailConfigured()) throw new HttpError(503, 'The newsletter is not open yet.');

    const id = subscriberId(email), ref = adminDb().collection('subscribers').doc(id);
    const cur = (await ref.get()).data(), now = Date.now();
    if (cur?.status === 'confirmed') return Response.json({ ok: true });
    if (cur?.lastSentAt && now - cur.lastSentAt < 600_000) return Response.json({ ok: true }); // no mail-bombing
    await rateLimit('subscribe-all', 'site', 200, 3600);
    const token = cur?.token || newToken();
    await ref.set({ email, token, status: 'pending', createdAt: cur?.createdAt || now, lastSentAt: now });
    await sendMail(confirmMail(email, s.general.title, id, token));
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
