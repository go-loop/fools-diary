'use client';
import { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Trash2 } from 'lucide-react';
import type { Term } from '@/lib/types';
import { fbDb, revalidate } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { slugify } from '@/lib/utils';
import { can, useAuth } from '@/components/admin/AuthProvider';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';

function Terms({ col, title }: { col: 'categories' | 'tags'; title: string }) {
  const { role } = useAuth(), { confirm, toast } = useDialogs(), { data, loading } = useQuery<Term>(() => collection(fbDb(), col), []), [name, setName] = useState('');
  const ok = col === 'tags' || can(role, 'admin', 'editor'), edit = can(role, 'admin', 'editor');
  const after = () => revalidate(['terms', 'posts'], ['/']);
  const add = async () => { if (!name.trim()) return; try { await addDoc(collection(fbDb(), col), { name: name.trim(), slug: slugify(name), description: '', parentId: null }); setName(''); after(); } catch (e: any) { toast(e.message, 'err'); } };
  const patch = (t: Term, p: Partial<Term>) => updateDoc(doc(fbDb(), col, t.id), p as any).then(after).catch((e) => toast(e.message, 'err'));
  const sorted = [...(data || [])].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className="a-card"><h2>{title}</h2>
      {ok ? <form className="a-row" onSubmit={(e) => { e.preventDefault(); add(); }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={`New ${title.toLowerCase().slice(0, -1)} name`} aria-label="Name" /><button className="a-btn primary">Add</button></form> : null}
      {loading ? <Spinner /> : null}
      <ul className="a-terms">{sorted.map((t) => (
        <li key={t.id}>
          <input defaultValue={t.name} disabled={!edit} aria-label="Name" onBlur={(e) => e.target.value !== t.name && patch(t, { name: e.target.value })} />
          <input defaultValue={t.slug} disabled={!edit} aria-label="Slug" onBlur={(e) => slugify(e.target.value) !== t.slug && patch(t, { slug: slugify(e.target.value) })} />
          {col === 'categories' ? <select defaultValue={t.parentId || ''} disabled={!edit} aria-label="Parent" onChange={(e) => patch(t, { parentId: e.target.value || null })}><option value="">No parent</option>{sorted.filter((p) => p.id !== t.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select> : null}
          <input defaultValue={t.description || ''} disabled={!edit} placeholder="Description (shown on archive page)" aria-label="Description" onBlur={(e) => e.target.value !== (t.description || '') && patch(t, { description: e.target.value })} />
          {edit ? <button className="a-icon" aria-label={`Delete ${t.name}`} onClick={async () => { if (await confirm({ title: `Delete “${t.name}”?`, body: 'Posts keep their content, but lose this label once re-saved.', danger: true, ok: 'Delete' })) { await deleteDoc(doc(fbDb(), col, t.id)); after(); } }}><Trash2 size={15} /></button> : null}
        </li>))}</ul>
      {!loading && !sorted.length ? <p className="a-help">Nothing yet.</p> : null}
    </section>
  );
}
export default function Taxonomy() { return <div className="a-page"><PageHead title="Categories and tags" sub="Categories organise the archive; tags describe individual topics. Both get their own archive pages." /><div className="a-cols two"><Terms col="categories" title="Categories" /><Terms col="tags" title="Tags" /></div></div>; }
