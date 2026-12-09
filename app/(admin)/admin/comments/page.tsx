'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/firebase/client';
import type { Comment, CommentStatus } from '@/lib/types';
import { cn, fmtDate } from '@/lib/utils';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';
import { Avatar } from '@/components/site/Avatar';

const TABS: [CommentStatus, string][] = [['pending', 'Waiting'], ['approved', 'Published'], ['spam', 'Spam']];

export default function Comments() {
  const { toast, confirm, ask } = useDialogs();
  const [tab, setTab] = useState<CommentStatus>('pending'), [list, setList] = useState<Comment[] | null>(null), [counts, setCounts] = useState<Record<string, number>>({}), [err, setErr] = useState('');
  const load = useCallback(async () => {
    setErr('');
    try { const r = await api(`/api/admin/comments?status=${tab}`, undefined, 'GET'); setList(r.comments); setCounts(r.counts); }
    catch (e: any) { setErr(e.message); setList([]); }
  }, [tab]);
  useEffect(() => { setList(null); load(); }, [load]);
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); await load(); } catch (e: any) { toast(e.message, 'err'); } };
  const reply = async (c: Comment) => {
    const body = await ask({ title: `Reply to ${c.name}`, label: 'Your reply (maths with $…$ works)', multiline: true, ok: 'Publish reply' });
    if (body?.trim()) run(() => api('/api/admin/comments', { parentId: c.id, body }), 'Reply published');
  };
  return (
    <div className="a-page">
      <PageHead title="Comments" sub="Nothing waiting here is visible to readers until you approve it." />
      <div className="a-toolbar"><div className="a-tabs sm">{TABS.map(([k, l]) => <button key={k} className={cn(tab === k && 'on')} onClick={() => setTab(k)}>{l} {counts[k] !== undefined ? <small>{counts[k]}</small> : null}</button>)}</div></div>
      {err ? <p className="a-err">{err}</p> : null}
      {!list ? <Spinner /> : !list.length ? <div className="a-empty"><h3>Nothing here</h3><p>{tab === 'pending' ? 'You are all caught up.' : 'No comments in this list.'}</p></div> : (
        <ul className="a-comments">{list.map((c) => (
          <li key={c.id} className="a-card">
            <p className="a-comment-head"><Avatar seed={c.avatar || c.email || c.name} size={26} /><strong>{c.name}</strong>{c.isStaff ? <span className="a-status published">author</span> : null}<span>{c.email}</span><span>{fmtDate(c.createdAt)}</span></p>
            <p className="a-help">On <a href={`/posts/${c.postSlug}#comments`} target="_blank" rel="noopener">{c.postTitle}</a>{c.parentId ? ' · reply' : ''}</p>
            <p className="a-comment-body">{c.body}</p>
            <div className="a-row wrap">
              {c.status !== 'approved' ? <button className="a-btn sm primary" onClick={() => run(() => api('/api/admin/comments', { id: c.id, status: 'approved' }, 'PATCH'), 'Approved')}>Approve</button> : <button className="a-btn sm" onClick={() => run(() => api('/api/admin/comments', { id: c.id, status: 'pending' }, 'PATCH'), 'Hidden')}>Hide</button>}
              {c.status !== 'spam' ? <button className="a-btn sm" onClick={() => run(() => api('/api/admin/comments', { id: c.id, status: 'spam' }, 'PATCH'), 'Marked as spam')}>Spam</button> : null}
              <button className="a-btn sm" onClick={() => reply(c)}>Reply</button>
              <button className="a-btn sm danger" onClick={async () => { if (await confirm({ title: 'Delete this comment?', body: 'Replies under it are deleted too. This cannot be undone.', danger: true, ok: 'Delete' })) run(() => api('/api/admin/comments', { id: c.id }, 'DELETE'), 'Deleted'); }}>Delete</button>
            </div>
          </li>))}
        </ul>
      )}
    </div>
  );
}
