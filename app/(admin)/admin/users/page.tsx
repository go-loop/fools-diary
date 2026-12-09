'use client';
import { useState } from 'react';
import { collection } from 'firebase/firestore';
import { api, fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { fmtDate } from '@/lib/utils';
import { useAuth } from '@/components/admin/AuthProvider';
import { Modal, PageHead, Spinner, useDialogs } from '@/components/admin/ui';

export default function Users() {
  const { user } = useAuth(), { toast, confirm } = useDialogs(), { data, loading } = useQuery<any>(() => collection(fbDb(), 'users'), []);
  const [f, setF] = useState({ email: '', displayName: '', role: 'author' }), [link, setLink] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<any>, ok: string) => { try { await fn(); toast(ok); } catch (e: any) { toast(e.message, 'err'); } };
  return (
    <div className="a-page"><PageHead title="Users" sub="Admins manage everything. Editors manage all content. Authors manage their own posts." />
      <section className="a-card"><h2>Invite a user</h2>
        <form className="a-row wrap" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await run(async () => { const r = await api('/api/users', f); setLink(r.resetLink); setF({ email: '', displayName: '', role: 'author' }); }, 'Account created'); setBusy(false); }}>
          <input type="email" required placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-label="Email" /><input placeholder="Name" value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} aria-label="Name" />
          <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} aria-label="Role"><option value="author">Author</option><option value="editor">Editor</option><option value="admin">Administrator</option></select><button className="a-btn primary" disabled={busy}>Create account</button></form></section>
      {loading ? <Spinner /> : null}
      <div className="table-wrap"><table className="a-table"><thead><tr><th>User</th><th>Role</th><th>Since</th><th /></tr></thead><tbody>
        {(data || []).map((u) => (
          <tr key={u.id}><td><strong>{u.displayName || u.email}</strong><small>{u.email}{u.disabled ? ' · disabled' : ''}</small></td>
            <td><select value={u.role} disabled={u.id === user?.uid} aria-label={`Role for ${u.email}`} onChange={(e) => run(() => api('/api/users', { uid: u.id, role: e.target.value }, 'PATCH'), 'Role updated')}><option value="author">Author</option><option value="editor">Editor</option><option value="admin">Administrator</option></select></td>
            <td>{fmtDate(u.createdAt)}</td>
            <td className="a-rowact">{u.id !== user?.uid ? <><button className="a-btn sm" onClick={() => run(() => api('/api/users', { uid: u.id, disabled: !u.disabled }, 'PATCH'), u.disabled ? 'Enabled' : 'Disabled')}>{u.disabled ? 'Enable' : 'Disable'}</button>
              <button className="a-btn sm danger" onClick={async () => { if (await confirm({ title: `Delete ${u.email}?`, body: 'Their posts stay, but they can no longer sign in.', danger: true, ok: 'Delete' })) run(() => api('/api/users', { uid: u.id }, 'DELETE'), 'Deleted'); }}>Delete</button></> : <small>you</small>}</td></tr>))}
      </tbody></table></div>
      {link ? <Modal title="Account created" onClose={() => setLink(null)}><p>Send this one-time link so the new user can choose a password:</p><input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Password setup link" /><p className="a-help">Anyone with this link can set the password, so share it privately.</p></Modal> : null}
    </div>
  );
}
