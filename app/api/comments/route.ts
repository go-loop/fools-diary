import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail } from '@/lib/firebase/server-auth';
import { avatarSeed, clientIp, rateLimit, readJson, sha, validEmail, validId } from '@/lib/server/http';
import { emailLayout, mailConfigured, sendMail } from '@/lib/server/mail';
import { mergeSettings } from '@/lib/data/settings';
import { COMMENT_MAX, commentsClosed, renderComment, spamVerdict } from '@/lib/comment-format';
import { buildMacros } from '@/lib/math/katex';
import { escapeHtml, siteUrl } from '@/lib/utils';
import type { Comment, PublicComment } from '@/lib/types';

export const dynamic = 'force-dynamic';

const settings = async () => mergeSettings((await adminDb().doc('settings/site').get()).data());
async function livePost(postId: unknown) {
  if (!validId(postId)) throw new HttpError(400, 'Unknown article.');
  const d = (await adminDb().collection('posts').doc(postId).get()).data();
  if (!d || d.status !== 'published') throw new HttpError(404, 'Unknown article.');
  return { id: postId, ...d } as any;
}

/** Approved comments only; email addresses and IP hashes never leave the server. */
export async function GET(req: Request) {
  try {
    const post = await livePost(new URL(req.url).searchParams.get('post'));
    const s = await settings();
    if (!s.engagement.comments || post.allowComments === false) return Response.json({ comments: [], open: false });
    const snap = await adminDb().collection('comments').where('postId', '==', post.id).where('status', '==', 'approved').limit(1000).get();
    const macros = buildMacros(s.math).macros;
    const comments: PublicComment[] = snap.docs.map((d) => ({ ...(d.data() as Comment), id: d.id })).sort((a, b) => a.createdAt - b.createdAt)
      .map((c) => ({ id: c.id, parentId: c.parentId || null, name: c.name, avatar: c.avatar || c.name, html: renderComment(c.body, macros), createdAt: c.createdAt, isStaff: !!c.isStaff }));
    return Response.json({ comments, open: !commentsClosed(post.publishedAt, s.engagement.closeAfterDays) });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  try {
    const b = await readJson(req);
    const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const email = String(b.email || '').trim().toLowerCase().slice(0, 254);
    const body = String(b.body || '').trim();
    if (!name) throw new HttpError(400, 'Please add your name.');
    if (!validEmail(email)) throw new HttpError(400, 'Please enter a valid email address.');
    if (body.length < 2) throw new HttpError(400, 'The comment is empty.');
    if (body.length > COMMENT_MAX) throw new HttpError(400, `Comments are limited to ${COMMENT_MAX} characters.`);

    const ip = sha('ip|' + clientIp(req)).slice(0, 24);
    await rateLimit('comment', ip, 5, 600);

    const post = await livePost(b.postId), s = await settings();
    if (!s.engagement.comments || post.allowComments === false || commentsClosed(post.publishedAt, s.engagement.closeAfterDays)) throw new HttpError(403, 'Comments are closed for this article.');
    await rateLimit('comment-post', post.id, 60, 600); // backstop against floods from many addresses

    let parentId: string | null = null;
    if (validId(b.parentId)) {
      const p = (await adminDb().collection('comments').doc(b.parentId).get()).data() as Comment | undefined;
      if (!p || p.postId !== post.id || p.status !== 'approved') throw new HttpError(400, 'The comment you are replying to is no longer there.');
      parentId = p.parentId || b.parentId; // one level of nesting
    }
    const verdict = spamVerdict({ name, body, honeypot: String(b.website_url || ''), elapsedMs: Number(b.elapsedMs) || 0, blockedWords: s.engagement.blockedWords });
    const status = verdict === 'spam' ? 'spam' : verdict === 'ok' && s.engagement.moderation === 'auto' ? 'approved' : 'pending';
    const ref = adminDb().collection('comments').doc();
    const comment: Omit<Comment, 'id'> = { postId: post.id, postSlug: post.slug, postTitle: post.title, parentId, name, email, body, status, createdAt: Date.now(), isStaff: false, ipHash: ip, avatar: avatarSeed(email) };
    await ref.set(comment);

    // Capped, so a flood of comments cannot use up the email quota the newsletter shares.
    const mayNotify = () => rateLimit('comment-notify', 'site', 20, 86400).then(() => true, () => false);
    if (status !== 'spam' && s.engagement.notifyEmail && mailConfigured() && (await mayNotify())) {
      await sendMail({
        to: s.engagement.notifyEmail,
        subject: `New comment on “${post.title}”`,
        text: `${name} wrote:\n\n${body}\n\nModerate: ${siteUrl()}/admin/comments`,
        html: emailLayout({ title: `New comment on “${post.title}”`, bodyHtml: `<p><strong>${escapeHtml(name)}</strong> wrote:</p><blockquote>${escapeHtml(body).replace(/\n/g, '<br>')}</blockquote>`, button: { label: 'Open moderation', url: `${siteUrl()}/admin/comments` } }),
      }).catch((e) => console.warn('[comments] notification failed:', e.message));
    }
    // Spam gets the same answer as a held comment, so bots learn nothing.
    return Response.json({ status: status === 'approved' ? 'approved' : 'pending' });
  } catch (e) { return fail(e); }
}
