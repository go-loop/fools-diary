import { escapeHtml } from '../utils';

/** Provider-agnostic email over plain HTTPS (no SDK). Configure EMAIL_PROVIDER, EMAIL_API_KEY and EMAIL_FROM. */
export interface Mail { to: string; subject: string; html: string; text: string; headers?: Record<string, string> }
export class MailError extends Error { constructor(message: string, public status: number) { super(message); } }

export const mailProvider = () => ((process.env.EMAIL_PROVIDER || 'brevo').toLowerCase() === 'resend' ? 'resend' : 'brevo');
export const mailConfigured = () => !!(process.env.EMAIL_API_KEY && process.env.EMAIL_FROM);
export function parseFrom(from: string) {
  const m = /^\s*(.*?)\s*<([^<>]+)>\s*$/.exec(from);
  return m ? { name: m[1].replace(/^"|"$/g, ''), email: m[2].trim() } : { name: '', email: from.trim() };
}

export async function sendMail(m: Mail) {
  if (!mailConfigured()) throw new MailError('Email is not configured on the server.', 503);
  const key = process.env.EMAIL_API_KEY!, from = process.env.EMAIL_FROM!, resend = mailProvider() === 'resend';
  const res = await fetch(resend ? 'https://api.resend.com/emails' : 'https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(resend ? { Authorization: `Bearer ${key}` } : { 'api-key': key }) },
    body: JSON.stringify(resend
      ? { from, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers: m.headers }
      : { sender: { email: parseFrom(from).email, name: parseFrom(from).name || undefined }, to: [{ email: m.to }], subject: m.subject, htmlContent: m.html, textContent: m.text, headers: m.headers }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new MailError(`The email service refused the message (${res.status}). ${body.slice(0, 300)}`, res.status);
  }
}

/** A deliberately plain, client-safe email layout. All arguments except `bodyHtml` are escaped here. */
export function emailLayout(o: { title: string; bodyHtml: string; button?: { label: string; url: string }; footerHtml?: string }) {
  return `<!doctype html><html><body style="margin:0;background:#eef2ee;font-family:Georgia,serif;color:#1b2824">
<div style="max-width:560px;margin:0 auto;padding:24px">
<div style="background:#ffffff;border:1px solid #c3cfc7;border-radius:8px;padding:28px">
<h1 style="font-size:22px;line-height:1.3;margin:0 0 16px">${escapeHtml(o.title)}</h1>
<div style="font-size:16px;line-height:1.6">${o.bodyHtml}</div>
${o.button ? `<p style="margin:24px 0 0"><a href="${escapeHtml(o.button.url)}" style="display:inline-block;background:#1d5c52;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px">${escapeHtml(o.button.label)}</a></p>` : ''}
</div>
<p style="font-size:12px;color:#52645d;line-height:1.5">${o.footerHtml || ''}</p>
</div></body></html>`;
}
