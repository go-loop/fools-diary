import { randomBytes } from 'node:crypto';
import { sha } from './http';
import { emailLayout } from './mail';
import { escapeHtml, siteUrl } from '../utils';

export const subscriberId = (email: string) => sha('sub|' + email).slice(0, 40);
export const newToken = () => randomBytes(24).toString('base64url');
export const confirmUrl = (id: string, t: string) => `${siteUrl()}/newsletter/confirm?id=${id}&t=${t}`;
export const unsubscribeUrl = (id: string, t: string) => `${siteUrl()}/newsletter/unsubscribe?id=${id}&t=${t}`;
const oneClickUrl = (id: string, t: string) => `${siteUrl()}/api/newsletter/manage?action=unsubscribe&id=${id}&t=${t}`;

export function confirmMail(to: string, siteName: string, id: string, token: string) {
  const url = confirmUrl(id, token);
  return {
    to, subject: `Confirm your subscription to ${siteName}`,
    text: `Confirm your subscription to ${siteName}:\n${url}\n\nIf you did not ask for this, ignore this email and nothing else will be sent.`,
    html: emailLayout({ title: 'One more step', bodyHtml: `<p>Please confirm that you want new entries from <strong>${escapeHtml(siteName)}</strong> by email.</p><p>If you did not ask for this, ignore this message and nothing else will be sent.</p>`, button: { label: 'Confirm subscription', url } }),
  };
}

export interface Issue { subject: string; intro: string; title: string; excerpt: string; url: string; image?: string }
/** One newsletter issue for one subscriber, with working unsubscribe link and one-click headers. */
export function issueMail(to: string, siteName: string, footerNote: string, i: Issue, id: string, token: string) {
  const unsub = unsubscribeUrl(id, token);
  const link = i.url ? `${i.url}?utm_source=newsletter` : ''; // counted as "Newsletter" in Insights
  const para = (s: string) => s.split(/\n{2,}/).filter(Boolean).map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('');
  const body = `${para(i.intro)}${i.image ? `<p><img src="${escapeHtml(i.image)}" alt="" style="max-width:100%;border-radius:6px"></p>` : ''}${para(i.excerpt)}`;
  return {
    to, subject: i.subject,
    text: [i.title, i.intro, i.excerpt, link && `Read: ${link}`, footerNote, `Unsubscribe: ${unsub}`].filter(Boolean).join('\n\n'),
    html: emailLayout({
      title: i.title, bodyHtml: body, button: link ? { label: 'Read on the site', url: link } : undefined,
      footerHtml: `${footerNote ? escapeHtml(footerNote) + '<br>' : ''}You receive this because you subscribed to ${escapeHtml(siteName)}. <a href="${escapeHtml(unsub)}">Unsubscribe</a>`,
    }),
    headers: { 'List-Unsubscribe': `<${oneClickUrl(id, token)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}
