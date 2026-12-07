'use client';
import Link from 'next/link';
import { collection, deleteDoc, doc, orderBy, query } from 'firebase/firestore';
import { Plus, Trash2 } from 'lucide-react';
import type { ReusableBlock } from '@/lib/types';
import { fbDb, revalidate } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { fmtDate } from '@/lib/utils';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';

export default function Reusable() {
  const { data, loading } = useQuery<ReusableBlock>(() => query(collection(fbDb(), 'reusableBlocks'), orderBy('updatedAt', 'desc')), []), { confirm } = useDialogs();
  return (
    <div className="a-page"><PageHead title="Reusable blocks" sub="Write once, use everywhere: posts, pages, the footer and the sidebar. Edits update every place at once."><Link className="a-btn primary" href="/admin/reusable/new"><Plus size={16} /> New reusable block</Link></PageHead>
      {loading ? <Spinner /> : null}
      <ul className="a-list big">{(data || []).map((r) => <li key={r.id}><Link href={`/admin/reusable/${r.id}`}>{r.title}</Link><small>{r.blocks.length} block(s) · {fmtDate(r.updatedAt)}</small>
        <button className="a-icon" aria-label={`Delete ${r.title}`} onClick={async () => { if (await confirm({ title: `Delete “${r.title}”?`, body: 'Places that use it will show nothing.', danger: true, ok: 'Delete' })) { await deleteDoc(doc(fbDb(), 'reusableBlocks', r.id)); revalidate(['settings', 'posts']); } }}><Trash2 size={15} /></button></li>)}</ul>
      {!loading && !data?.length ? <div className="a-empty"><h3>No reusable blocks yet</h3><p>In the editor, select a block and choose “Save as reusable block”, or create one here.</p></div> : null}
    </div>
  );
}
