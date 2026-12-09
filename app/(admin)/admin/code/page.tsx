'use client';
import Link from 'next/link';
import { collection } from 'firebase/firestore';
import { Braces, FileCode, FileType2, ShieldCheck } from 'lucide-react';
import type { CodeEntry, CodeScope } from '@/lib/types';
import { api, fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { cn, fmtDate } from '@/lib/utils';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';

const scopeLabel = (s: CodeScope) => ({ global: 'Whole site', posts: 'All posts', pages: 'All pages', post: `One article`, category: `Category “${s.value}”`, tag: `Tag “${s.value}”`, path: `Paths ${s.value}` }[s.kind]);
export default function CodeList() {
  const { data, loading, error } = useQuery<CodeEntry & { draft?: string | null }>(() => collection(fbDb(), 'customCode'), []), { toast } = useDialogs();
  const rows = [...(data || [])].sort((a, b) => (a.priority || 0) - (b.priority || 0));
  return (
    <div className="a-page">
      <PageHead title="Custom code" sub="Your own CSS, JavaScript and HTML, injected exactly where you choose. Drafts, live preview, version history and instant rollback.">
        <Link className="a-btn" href="/admin/code/new-css"><Braces size={15} /> New CSS</Link><Link className="a-btn" href="/admin/code/new-js"><FileCode size={15} /> New JavaScript</Link><Link className="a-btn" href="/admin/code/new-html"><FileType2 size={15} /> New HTML</Link></PageHead>
      {loading ? <Spinner /> : error ? <p className="a-err">{error}</p> : null}
      <div className="table-wrap"><table className="a-table"><thead><tr><th>Name</th><th>Type</th><th>Applies to</th><th>Position</th><th>Version</th><th>Live</th></tr></thead><tbody>
        {rows.map((e) => (
          <tr key={e.id}><td><Link href={`/admin/code/${e.id}`} className="a-rowtitle">{e.name}</Link>{e.draft != null ? <small className="a-warnchip">unpublished draft</small> : null}</td><td><span className={cn('a-chip', e.type)}>{e.type.toUpperCase()}</span></td><td>{scopeLabel(e.scope)}</td><td>{e.type === 'css' ? 'Stylesheet' : e.location}</td><td>{e.version ? `v${e.version} · ${fmtDate(e.publishedAt)}` : 'never published'}</td>
            <td><label className="a-switch"><input type="checkbox" checked={!!e.enabled} disabled={!e.version} aria-label={`Enable ${e.name}`} onChange={(ev) => api('/api/code', { action: 'toggle', id: e.id, enabled: ev.target.checked }).then(() => toast(ev.target.checked ? 'Enabled' : 'Disabled')).catch((x) => toast(x.message, 'err'))} /><span /></label></td></tr>))}
      </tbody></table></div>
      {!loading && !rows.length ? <div className="a-empty"><h3>No custom code yet</h3><p>Start with a stylesheet to tweak anything the Appearance settings do not cover.</p></div> : null}
      <section className="a-card"><h2><ShieldCheck size={18} /> How this is kept safe</h2>
        <ul className="a-bullets"><li>Only administrators can read or change custom code. Every write goes through a verified server route; browsers cannot write it directly.</li><li>Publishing is blocked if the code looks like it contains credentials (private keys, API secrets, service-account JSON). Server secrets are never sent to browsers.</li><li>JavaScript is syntax-checked before publishing, and each script runs in its own try/catch so one failure cannot take the page down.</li><li>Safe mode: add <code>?nocustom=1</code> to any URL to load the site without custom code.</li><li>Scripts can use <code>FoolsDiary.onPage(fn)</code> to run on first load and after every in-site navigation.</li></ul></section>
    </div>
  );
}
