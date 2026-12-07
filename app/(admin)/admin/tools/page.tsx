'use client';
import { useState } from 'react';
import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { fbDb, revalidate } from '@/lib/firebase/client';
import { PageHead, useDialogs } from '@/components/admin/ui';

const COLS = ['posts', 'categories', 'tags', 'reusableBlocks', 'media', 'themes'];
export default function Tools() {
  const { toast, confirm } = useDialogs(), [busy, setBusy] = useState(false), [summary, setSummary] = useState('');
  const exportAll = async () => {
    setBusy(true);
    try {
      const out: any = { app: 'fools-diary', version: 1, exportedAt: new Date().toISOString(), collections: {} };
      for (const c of COLS) out.collections[c] = (await getDocs(collection(fbDb(), c))).docs.map((d) => ({ id: d.id, ...d.data() }));
      out.settings = (await getDoc(doc(fbDb(), 'settings', 'site'))).data() || {};
      const code = await getDocs(collection(fbDb(), 'customCode')).catch(() => null);
      out.customCode = code ? code.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' })); a.download = `fools-diary-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setSummary(`Exported ${COLS.map((c) => `${out.collections[c].length} ${c}`).join(', ')}.`);
    } catch (e: any) { toast(e.message, 'err'); }
    setBusy(false);
  };
  const importAll = async (f: File) => {
    try {
      const j = JSON.parse(await f.text()); if (j.app !== 'fools-diary') throw new Error('This is not a Fools’ Diary export.');
      const n = COLS.reduce((s, c) => s + (j.collections?.[c]?.length || 0), 0);
      if (!(await confirm({ title: `Import ${n} documents?`, body: 'Documents with the same ID are overwritten. Settings are replaced. Custom code is never imported (it can only be published from the Custom code screen).', ok: 'Import' }))) return;
      setBusy(true);
      for (const c of COLS) { const docs: any[] = j.collections?.[c] || []; for (let i = 0; i < docs.length; i += 400) { const b = writeBatch(fbDb()); docs.slice(i, i + 400).forEach(({ id, ...d }) => b.set(doc(fbDb(), c, id), d)); await b.commit(); } }
      if (j.settings && Object.keys(j.settings).length) await setDoc(doc(fbDb(), 'settings', 'site'), j.settings);
      await revalidate(['posts', 'settings', 'terms'], ['/']); setSummary(`Imported ${n} documents.`); toast('Import complete');
    } catch (e: any) { toast(e.message, 'err'); }
    setBusy(false);
  };
  return (
    <div className="a-page narrow"><PageHead title="Tools" />
      <section className="a-card"><h2>Back up and move</h2><p>Export posts, pages, taxonomy, reusable blocks, media records and settings as one JSON file. Media files themselves stay in Firebase Storage.</p>
        <div className="a-row"><button className="a-btn primary" disabled={busy} onClick={exportAll}>Export everything</button><label className="a-btn">Import…<input type="file" hidden accept="application/json" onChange={(e) => e.target.files?.[0] && importAll(e.target.files[0])} /></label></div>{summary ? <p className="a-ok" role="status">{summary}</p> : null}</section>
      <section className="a-card"><h2>Refresh the public site</h2><p>The site caches pages for about a minute. Press this after bulk edits to rebuild everything immediately.</p><button className="a-btn" onClick={async () => { await revalidate(['posts', 'settings', 'terms', 'code'], ['/', '/archive']); toast('Caches cleared'); }}>Clear caches now</button></section>
      <section className="a-card"><h2>Scheduled publishing</h2><p>Scheduled posts go live automatically within about a minute of their time whenever the site is visited. For exact timing, create a Cloud Scheduler job that calls <code>/api/cron/publish</code> every minute with the header <code>Authorization: Bearer &lt;CRON_SECRET&gt;</code>.</p></section>
      <section className="a-card"><h2>Safe mode for custom code</h2><p>If a custom script ever breaks the site, add <code>?nocustom=1</code> to any URL to load it without any custom CSS or JavaScript, then fix or disable the entry in Custom code.</p></section>
    </div>
  );
}
