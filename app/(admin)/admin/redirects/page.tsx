'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/firebase/client';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';

export default function Redirects() {
  const { toast, confirm } = useDialogs();
  const [list, setList] = useState<any[] | null>(null), [f, setF] = useState({ from: '', to: '', permanent: true });
  const load = useCallback(async () => { try { setList((await api('/api/admin/redirects', undefined, 'GET')).redirects); } catch (e: any) { toast(e.message, 'err'); setList([]); } }, [toast]);
  useEffect(() => { load(); }, [load]);
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); load(); return true; } catch (e: any) { toast(e.message, 'err'); return false; } };
  return (
    <div className="a-page">
      <PageHead title="Redirects" sub="Send visitors from an old address to a new one. Changing a published article’s address adds one automatically." />
      <section className="a-card"><h2>Add a redirect</h2>
        <form className="a-row wrap" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api('/api/admin/redirects', f), 'Redirect saved')) setF({ from: '', to: '', permanent: true }); }}>
          <input required placeholder="Old address, e.g. /posts/old-title" aria-label="Old address" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
          <input required placeholder="New address or https://…" aria-label="New address" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
          <label className="a-toggle inline"><input type="checkbox" checked={f.permanent} onChange={(e) => setF({ ...f, permanent: e.target.checked })} /><span>Permanent</span></label>
          <button className="a-btn primary">Save</button>
        </form>
        <p className="a-help">A redirect only applies when no published page exists at the old address.</p>
      </section>
      {!list ? <Spinner /> : !list.length ? <div className="a-empty"><h3>No redirects</h3></div> : (
        <div className="table-wrap"><table className="a-table"><thead><tr><th>From</th><th>To</th><th>Type</th><th /></tr></thead><tbody>
          {list.map((r) => <tr key={r.id}><td><code>{r.from}</code></td><td><code>{r.to}</code></td><td>{r.permanent ? 'Permanent' : 'Temporary'}{r.auto ? ' · automatic' : ''}</td><td className="a-rowact"><button className="a-btn sm danger" onClick={async () => { if (await confirm({ title: `Delete the redirect from ${r.from}?`, danger: true, ok: 'Delete' })) run(() => api('/api/admin/redirects', { id: r.id }, 'DELETE'), 'Deleted'); }}>Delete</button></td></tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
