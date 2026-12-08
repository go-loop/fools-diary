import { FieldPath } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail, requireRole } from '@/lib/firebase/server-auth';
import { readJson, validEmail, validId } from '@/lib/server/http';
import { MailError, mailConfigured, mailProvider, sendMail } from '@/lib/server/mail';
import { Issue, issueMail, newToken } from '@/lib/server/newsletter';
import { mergeSettings } from '@/lib/data/settings';
import { siteUrl } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const BATCH = 20;
const subs = () => adminDb().collection('subscribers');
const campaigns = () => adminDb().collection('campaigns');
const settings = async () => mergeSettings((await adminDb().doc('settings/site').get()).data());
const countOf = async (status: string) => (await subs().where('status', '==', status).count().get()).data().count;

export async function GET(req: Request) {
  try {
    await requireRole(req, ['admin']);
    const [list, camps, confirmed, pending] = await Promise.all([
      subs().orderBy('createdAt', 'desc').limit(2000).get(),
      campaigns().orderBy('createdAt', 'desc').limit(30).get(),
      countOf('confirmed'), countOf('pending'),
    ]);
    return Response.json({
      configured: mailConfigured(), provider: mailProvider(), from: process.env.EMAIL_FROM || '',
      counts: { confirmed, pending },
      subscribers: list.docs.map((d) => ({ id: d.id, email: d.data().email, status: d.data().status, createdAt: d.data().createdAt })),
      campaigns: camps.docs.map((d) => ({ id: d.id, ...d.data(), cursor: undefined })),
    });
  } catch (e) { return fail(e); }
}

async function buildIssue(b: any): Promise<Issue & { postId: string | null }> {
  const subject = String(b.subject || '').trim().slice(0, 150);
  const intro = String(b.intro || '').trim().slice(0, 5000);
  if (b.postId) {
    if (!validId(b.postId)) throw new HttpError(400, 'Unknown article.');
    const p = (await adminDb().collection('posts').doc(b.postId).get()).data();
    if (!p || p.status !== 'published') throw new HttpError(400, 'Publish the article before emailing it.');
    return { postId: b.postId, subject: subject || p.title, intro, title: p.title, excerpt: p.excerpt || '', url: `${siteUrl()}/${p.type === 'page' ? '' : 'posts/'}${p.slug}`, image: p.featured?.url || '' };
  }
  if (!subject || !intro) throw new HttpError(400, 'Add a subject and a message.');
  return { postId: null, subject, intro, title: subject, excerpt: '', url: '', image: '' };
}

/** Sends the next batch. The browser calls this repeatedly, so long lists never hit a server timeout. */
async function sendBatch(id: string) {
  const ref = campaigns().doc(id);
  const camp = await adminDb().runTransaction(async (tx) => {
    const c = (await tx.get(ref)).data();
    if (!c) throw new HttpError(404, 'Issue not found.');
    if (c.status === 'sent') return null;
    if ((c.lockedUntil || 0) > Date.now()) throw new HttpError(409, 'This issue is already being sent in another window.');
    tx.update(ref, { lockedUntil: Date.now() + 90_000 });
    return c;
  });
  if (!camp) return { done: true };

  let { cursor = '', sent = 0, failed = 0 } = camp as any;
  let blocked = '';
  const s = await settings();
  let q = subs().where('status', '==', 'confirmed').orderBy(FieldPath.documentId());
  if (cursor) q = q.startAfter(cursor);
  const page = await q.limit(BATCH).get();
  const started = Date.now();
  let processed = 0, streak = 0;
  let good = { cursor, failed }; // where to resume if rejections turn out to be our fault
  for (const d of page.docs) {
    if (Date.now() - started > 40_000) break;
    const x = d.data();
    try { await sendMail(issueMail(x.email, s.general.title, s.newsletter.footerNote, camp as any, d.id, x.token)); sent++; streak = 0; }
    catch (e: any) {
      // Quota, key or rate problems affect everyone: stop here and resume from the same address later.
      if (!(e instanceof MailError) || [401, 402, 403, 429, 503].includes(e.status) || e.status >= 500) { blocked = e.message; break; }
      failed++; // this one address was rejected
      if (++streak >= 5) { blocked = e.message; ({ cursor, failed } = good); break; }
    }
    cursor = d.id; processed++;
    if (!streak) good = { cursor, failed };
    await ref.update({ cursor, sent, failed });
  }
  const done = !blocked && processed === page.docs.length && page.docs.length < BATCH;
  await ref.update({ cursor, sent, failed, lockedUntil: 0, status: done ? 'sent' : blocked ? 'paused' : 'sending', error: blocked, ...(done ? { finishedAt: Date.now() } : {}) });
  return { done, sent, failed, total: camp.total, error: blocked || undefined };
}

export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ['admin']);
    const b = await readJson(req);
    if (!mailConfigured()) throw new HttpError(503, 'Email is not configured. Follow the newsletter step in the setup guide.');
    if (b.action === 'test') {
      const to = String(b.to || me.email || '').trim();
      if (!validEmail(to)) throw new HttpError(400, 'Enter an address for the test.');
      const s = await settings(), issue = await buildIssue(b);
      await sendMail(issueMail(to, s.general.title, s.newsletter.footerNote, { ...issue, subject: `[Test] ${issue.subject}` }, 'test', newToken()))
        .catch((e) => { throw new HttpError(502, e.message); });
      return Response.json({ ok: true });
    }
    if (b.action === 'create') {
      const issue = await buildIssue(b), total = await countOf('confirmed');
      if (!total) throw new HttpError(400, 'There are no confirmed subscribers yet.');
      const ref = campaigns().doc();
      await ref.set({ ...issue, status: 'sending', sent: 0, failed: 0, total, cursor: '', createdAt: Date.now(), lockedUntil: 0 });
      return Response.json({ id: ref.id, total });
    }
    if (b.action === 'send') {
      if (!validId(b.campaignId)) throw new HttpError(400, 'Unknown issue.');
      return Response.json(await sendBatch(b.campaignId));
    }
    throw new HttpError(400, 'Unknown action.');
  } catch (e) { return fail(e); }
}

export async function DELETE(req: Request) {
  try {
    await requireRole(req, ['admin']);
    const { id } = await readJson(req);
    if (!validId(id)) throw new HttpError(400, 'Unknown subscriber.');
    await subs().doc(id).delete();
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
