'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/firebase/client';
import { Field, SchemaForm } from '@/components/admin/SchemaForm';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';

const FIELDS: Field[] = [
  { t: 'text', k: 'displayName', label: 'Name shown to readers' }, { t: 'text', k: 'slug', label: 'Your page address', help: 'yoursite.com/author/…' },
  { t: 'textarea', k: 'bio', label: 'Short biography', rows: 4 }, { t: 'image', k: 'avatar', label: 'Photo' }, { t: 'url', k: 'website', label: 'Website or social link' },
];
export default function ProfilePage() {
  const { toast } = useDialogs(), [d, setD] = useState<any>(null), [busy, setBusy] = useState(false);
  useEffect(() => { api('/api/profile', undefined, 'GET').then((r) => setD(r.profile)).catch((e) => toast(e.message, 'err')); }, [toast]);
  if (!d) return <div className="a-center"><Spinner /></div>;
  const save = async () => { setBusy(true); try { const r = await api('/api/profile', d); setD({ ...d, slug: r.slug }); toast('Profile saved'); } catch (e: any) { toast(e.message, 'err'); } setBusy(false); };
  return (
    <div className="a-page narrow"><PageHead title="Your profile" sub="Appears under your articles and on your author page."><button className="a-btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></PageHead>
      <section className="a-card"><SchemaForm fields={FIELDS} value={d} onChange={setD} /></section></div>
  );
}
