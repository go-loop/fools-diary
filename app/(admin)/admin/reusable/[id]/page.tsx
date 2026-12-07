'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';
import type { Block } from '@/lib/types';
import { fbDb, revalidate } from '@/lib/firebase/client';
import { useHistory, useQuery } from '@/lib/admin/hooks';
import { makeBlock } from '@/lib/blocks/utils';
import { uid } from '@/lib/utils';
import { collection } from 'firebase/firestore';
import { useSite } from '@/components/admin/SiteProvider';
import { Spinner, useDialogs } from '@/components/admin/ui';
import { Canvas, EditorProvider, InspectorPanel } from '@/components/editor/BlockEditor';

export default function ReusableEditor() {
  const { id } = useParams<{ id: string }>(), { settings } = useSite(), { toast } = useDialogs(), h = useHistory<Block[]>([]);
  const [title, setTitle] = useState(''), [ready, setReady] = useState(false), [docId] = useState(id === 'new' ? uid(16) : id), [dirty, setDirty] = useState(false);
  const rb = useQuery<any>(() => collection(fbDb(), 'reusableBlocks'), []);
  useEffect(() => { (async () => { if (id === 'new') { h.reset([makeBlock('paragraph')]); setReady(true); return; } const s = await getDoc(doc(fbDb(), 'reusableBlocks', id)); if (s.exists()) { setTitle(s.data().title); h.reset(s.data().blocks || []); } setReady(true); })(); }, [id]); // eslint-disable-line
  const reusable = Object.fromEntries((rb.data || []).filter((r) => r.id !== docId).map((r: any) => [r.id, r]));
  const save = async () => {
    try { await setDoc(doc(fbDb(), 'reusableBlocks', docId), JSON.parse(JSON.stringify({ title: title || 'Untitled', blocks: h.value, updatedAt: Date.now() }))); await revalidate(['settings', 'posts']); setDirty(false); toast('Saved. Pages update within a minute.'); if (id === 'new') window.history.replaceState(null, '', `/admin/reusable/${docId}`); }
    catch (e: any) { toast(e.message, 'err'); }
  };
  if (!ready) return <div className="a-center"><Spinner /></div>;
  return (
    <div className="a-editor"><EditorProvider blocks={h.value} setBlocks={(f: any, k?: string) => { h.set(f, k); setDirty(true); }} undo={h.undo} redo={h.redo} canUndo={h.canUndo} canRedo={h.canRedo} settings={settings} macros="" design={{}} reusable={reusable}>
      <header className="a-editbar"><Link className="a-icon" href="/admin/reusable" aria-label="Back"><ArrowLeft size={18} /></Link><input className="a-titleinput" value={title} onChange={(e) => { setTitle(e.target.value); setDirty(true); }} placeholder="Name this reusable block" aria-label="Name" /><span className="a-savemsg">{dirty ? 'Unsaved changes' : ''}</span><span className="spacer" /><button className="a-btn primary" onClick={save}>Save</button></header>
      <div className="a-editbody"><div className="a-editmain"><div className="be-scope themed"><Canvas /></div></div><aside className="a-editside"><div className="a-editside-body"><InspectorPanel /></div></aside></div>
    </EditorProvider></div>
  );
}
