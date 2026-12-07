'use client';
import { useRef, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, limit, orderBy, query, updateDoc } from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { Copy, Search, Trash2, Upload } from 'lucide-react';
import { fbDb, fbStorage } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { bytes, cn, slugify } from '@/lib/utils';
import type { Media } from '@/lib/types';
import { can, useAuth } from './AuthProvider';
import { Spinner, useDialogs } from './ui';

async function prepare(file: File): Promise<{ blob: Blob; w?: number; h?: number }> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return { blob: file };
  try {
    const bmp = await createImageBitmap(file), max = 2400, s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (s === 1) return { blob: file, w: bmp.width, h: bmp.height };
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88));
    return { blob: blob || file, w: c.width, h: c.height };
  } catch (e) { return { blob: file }; }
}
async function dims(file: File) { try { const b = await createImageBitmap(file); return { w: b.width, h: b.height }; } catch (e) { return {}; } }

export function MediaLibrary({ mode, onPick }: { mode: 'page' | 'picker'; onPick?: (m: Media) => void }) {
  const { user, role } = useAuth(), { toast, confirm } = useDialogs(), input = useRef<HTMLInputElement>(null);
  const { data, loading, error } = useQuery<Media>(() => query(collection(fbDb(), 'media'), orderBy('createdAt', 'desc'), limit(400)), []);
  const [q, setQ] = useState(''), [sel, setSel] = useState<Media | null>(null), [busy, setBusy] = useState<Record<string, number>>({}), [over, setOver] = useState(false);
  const shown = (data || []).filter((m) => !q || (m.name + ' ' + (m.alt || '') + ' ' + (m.title || '')).toLowerCase().includes(q.toLowerCase()));

  const upload = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      if (!/^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type) && !(role === 'admin' && /^(image\/svg\+xml|application\/pdf)$/.test(file.type))) { toast(`${file.name}: unsupported type`, 'err'); continue; }
      if (file.size > 15 * 1024 * 1024) { toast(`${file.name}: larger than 15 MB`, 'err'); continue; }
      const key = file.name + Date.now();
      try {
        const { blob, w, h } = await prepare(file); const d = w ? { w, h } : await dims(file);
        const now = new Date(), path = `media/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, '')) || 'file'}.${(file.name.split('.').pop() || 'bin').toLowerCase()}`;
        const task = uploadBytesResumable(ref(fbStorage(), path), blob, { contentType: file.type });
        setBusy((b) => ({ ...b, [key]: 0 }));
        await new Promise<void>((res, rej) => task.on('state_changed', (s) => setBusy((b) => ({ ...b, [key]: s.bytesTransferred / s.totalBytes })), rej, () => res()));
        const url = await getDownloadURL(task.snapshot.ref);
        await addDoc(collection(fbDb(), 'media'), { name: file.name, url, path, contentType: file.type, size: blob.size, width: (d as any).w || null, height: (d as any).h || null, alt: '', title: '', caption: '', uploadedBy: user!.uid, createdAt: Date.now() });
        toast(`Uploaded ${file.name}`);
      } catch (e: any) { toast(`${file.name}: ${e.message}`, 'err'); }
      setBusy((b) => { const n = { ...b }; delete n[key]; return n; });
    }
  };
  const patch = (m: Media, p: Partial<Media>) => { setSel({ ...m, ...p }); return updateDoc(doc(fbDb(), 'media', m.id), p as any); };
  const del = async (m: Media) => {
    if (!(await confirm({ title: 'Delete this file?', body: 'Pages that still use it will show a broken image.', danger: true, ok: 'Delete' }))) return;
    try { await deleteObject(ref(fbStorage(), m.path)).catch(() => {}); await deleteDoc(doc(fbDb(), 'media', m.id)); setSel(null); toast('Deleted'); } catch (e: any) { toast(e.message, 'err'); }
  };
  const canDelete = (m: Media) => can(role, 'admin', 'editor') || m.uploadedBy === user?.uid;
  return (
    <div className={cn('a-media', mode)} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}>
      <div className="a-media-bar">
        <label className="a-search"><Search size={15} /><input placeholder="Search files" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search media" /></label>
        <button className="a-btn primary" onClick={() => input.current?.click()}><Upload size={15} /> Upload</button>
        <input ref={input} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>
      {Object.keys(busy).length ? <div className="a-progress">{Object.entries(busy).map(([k, p]) => <div key={k}><span>{k.replace(/\d+$/, '')}</span><progress value={p} max={1} /></div>)}</div> : null}
      <div className="a-media-body">
        <div className={cn('a-grid', over && 'drop')}>
          {loading ? <Spinner /> : error ? <p className="a-err">{error}</p> : null}
          {shown.map((m) => (
            <button key={m.id} className={cn('a-tile', sel?.id === m.id && 'on')} onClick={() => setSel(m)} onDoubleClick={() => onPick?.(m)} aria-label={m.name}>
              {m.contentType.startsWith('image/') ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={m.url} alt={m.alt || ''} loading="lazy" /> : <span className="a-file">{m.contentType.split('/')[1]}</span>}
              <small>{m.name}</small>
            </button>
          ))}
          {!loading && !shown.length ? <div className="a-empty"><h3>No files yet</h3><p>Drag images here or press Upload. Large images are resized before upload.</p></div> : null}
        </div>
        {sel ? (
          <aside className="a-media-side" aria-label="File details">
            {sel.contentType.startsWith('image/') ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={sel.url} alt="" /> : null}
            <p className="a-help">{sel.name}<br />{bytes(sel.size)}{sel.width ? ` · ${sel.width}×${sel.height}` : ''}</p>
            <label className="a-field"><span>Alt text</span><input value={sel.alt || ''} onChange={(e) => setSel({ ...sel, alt: e.target.value })} onBlur={(e) => patch(sel, { alt: e.target.value })} /><small>Describe the image for screen readers. Leave empty if purely decorative.</small></label>
            <label className="a-field"><span>Title</span><input value={sel.title || ''} onChange={(e) => setSel({ ...sel, title: e.target.value })} onBlur={(e) => patch(sel, { title: e.target.value })} /></label>
            <label className="a-field"><span>Caption</span><textarea rows={2} value={sel.caption || ''} onChange={(e) => setSel({ ...sel, caption: e.target.value })} onBlur={(e) => patch(sel, { caption: e.target.value })} /></label>
            <div className="a-actions">
              {mode === 'picker' ? <button className="a-btn primary" onClick={() => onPick?.(sel)}>Use this file</button> : null}
              <button className="a-btn" onClick={() => { navigator.clipboard?.writeText(sel.url); toast('URL copied'); }}><Copy size={14} /> Copy URL</button>
              {canDelete(sel) ? <button className="a-btn danger" onClick={() => del(sel)}><Trash2 size={14} /> Delete</button> : null}
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
