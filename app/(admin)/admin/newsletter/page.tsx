'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, query, where } from 'firebase/firestore';
import { api, fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import type { Post } from '@/lib/types';
import { fmtDate } from '@/lib/utils';
import { useSite } from '@/components/admin/SiteProvider';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';

/** Quotes every cell and defuses spreadsheet formulas. */
const csv = (rows: string[][]) => rows.map((r) => r.map((c) => `"${(/^[=+\-@]/.test(c) ? "'" + c : c).replace(/"/g, '""')}"`).join(',')).join('\n');

export default function Newsletter() {
  const { toast, confirm } = useDialogs(), { settings, ready } = useSite();
  const [data, setData] = useState<any>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [progress, setProgress] = useState('');
  const [f, setF] = useState({ postId: '', subject: '', intro: '' });
  const published = useQuery<Post>(() => query(collection(fbDb(), 'posts'), where('status', '==', 'published')), []);
  const posts = (published.data || []).filter((p) => (p.type || 'post') === 'post').sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
  const load = useCallback(async () => { try { setData(await api('/api/admin/newsletter', undefined, 'GET')); } catch (e: any) { setErr(e.message); } }, []);
  useEffect(() => { load(); const p = new URLSearchParams(location.search).get('post'); if (p) setF((x) => ({ ...x, postId: p })); }, [load]);

  const drive = async (campaignId: string) => {
    for (;;) {
      const r = await api('/api/admin/newsletter', { action: 'send', campaignId });
      if (r.sent !== undefined) setProgress(`Sent ${r.sent} of ${r.total}${r.failed ? `, ${r.failed} rejected` : ''}…`);
      if (r.error) throw new Error(`Paused: ${r.error} Press Resume later to continue from where it stopped.`);
      if (r.done) break;
    }
    setProgress('Finished.');
  };
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } catch (e: any) { toast(e.message, 'err'); } setBusy(false); load(); };
  const sendTest = () => run(async () => { await api('/api/admin/newsletter', { action: 'test', ...f }); toast('Test sent to your own address'); });
  const sendAll = async () => {
    const already = data.campaigns.some((c: any) => c.postId && c.postId === f.postId);
    if (!(await confirm({ title: `Email ${data.counts.confirmed} subscriber(s)?`, body: already ? 'This article has been emailed before. Subscribers will receive it again.' : 'This cannot be recalled once sent. Keep this tab open until it finishes.', ok: 'Send' }))) return;
    run(async () => { const r = await api('/api/admin/newsletter', { action: 'create', ...f }); await drive(r.id); toast('Newsletter sent'); setF({ postId: '', subject: '', intro: '' }); });
  };
  const exportCsv = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv([['email', 'status', 'since'], ...data.subscribers.map((s: any) => [s.email, s.status, new Date(s.createdAt).toISOString()])])], { type: 'text/csv' }));
    a.download = 'subscribers.csv'; a.click();
  };
  if (err) return <div className="a-page"><p className="a-err">{err}</p></div>;
  if (!data) return <div className="a-center"><Spinner /></div>;
  return (
    <div className="a-page">
      <PageHead title="Newsletter" sub={`${data.counts.confirmed} confirmed · ${data.counts.pending} waiting to confirm`} />
      {!data.configured ? <p className="a-banner">Email is not set up on the server yet, so nothing can be sent and the sign-up form will refuse addresses. Follow the newsletter step in the setup guide.</p> : null}
      {ready && !settings.newsletter.enabled ? <p className="a-banner">Sign-up forms are hidden. Turn them on in <Link href="/admin/settings">Settings → Newsletter</Link>.</p> : null}
      <section className="a-card"><h2>Write an issue</h2>
        <label className="a-field"><span>Article to announce</span><select value={f.postId} onChange={(e) => setF({ ...f, postId: e.target.value })}><option value="">None — just a message</option>{posts.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
        <label className="a-field"><span>Subject</span><input value={f.subject} maxLength={150} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder={f.postId ? 'Leave empty to use the article title' : 'Subject'} /></label>
        <label className="a-field"><span>{f.postId ? 'Note above the article (optional)' : 'Message'}</span><textarea rows={6} value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} /><small>Plain text. Formulas do not display in email, so link to the article for the mathematics.</small></label>
        <div className="a-row wrap"><button className="a-btn" disabled={busy || !data.configured} onClick={sendTest}>Send me a test</button><button className="a-btn primary" disabled={busy || !data.configured || !data.counts.confirmed} onClick={sendAll}>{busy ? 'Working…' : 'Send to subscribers'}</button></div>
        {progress ? <p className="a-ok" role="status">{progress}</p> : null}
      </section>
      {data.campaigns.length ? <section className="a-card"><h2>Sent and in progress</h2><ul className="a-list">{data.campaigns.map((c: any) => (
        <li key={c.id}><span>{c.subject}</span><small>{fmtDate(c.createdAt)} · {c.sent}/{c.total} sent{c.failed ? ` · ${c.failed} rejected` : ''} · {c.status}</small>
          {c.status !== 'sent' ? <button className="a-btn sm" disabled={busy} onClick={() => run(() => drive(c.id))}>Resume</button> : null}</li>))}</ul></section> : null}
      <section className="a-card"><h2>Subscribers</h2>
        <div className="a-row"><button className="a-btn sm" onClick={exportCsv} disabled={!data.subscribers.length}>Download CSV</button></div>
        <div className="table-wrap"><table className="a-table"><thead><tr><th>Email</th><th>Status</th><th>Since</th><th /></tr></thead><tbody>
          {data.subscribers.map((s: any) => <tr key={s.id}><td>{s.email}</td><td>{s.status}</td><td>{fmtDate(s.createdAt)}</td><td className="a-rowact"><button className="a-btn sm danger" onClick={async () => { if (await confirm({ title: `Remove ${s.email}?`, danger: true, ok: 'Remove' })) run(() => api('/api/admin/newsletter', { id: s.id }, 'DELETE')); }}>Remove</button></td></tr>)}
        </tbody></table></div>
        {!data.subscribers.length ? <p className="a-help">No one yet.</p> : null}
      </section>
    </div>
  );
}
