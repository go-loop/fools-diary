'use client';
import { useState } from 'react';
import { addDoc, collection, limit, orderBy, query, where } from 'firebase/firestore';
import { LANGUAGES } from '@/lib/i18n';
import { RotateCcw, X } from 'lucide-react';
import type { Block, Post, PostDesign, Term } from '@/lib/types';
import { buildMacros } from '@/lib/math/katex';
import { fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { cn, fmtDate, fromLocalInput, siteUrl, slugify, toLocalInput } from '@/lib/utils';
import { walk } from '@/lib/blocks/utils';
import { can, useAuth } from '../admin/AuthProvider';
import { CodeEditor } from '../admin/CodeEditor';
import { useMediaPicker } from '../admin/MediaHost';
import { Field, SchemaForm } from '../admin/SchemaForm';
import { useDialogs } from '../admin/ui';
import { useSite } from '../admin/SiteProvider';

type Upd = (p: Partial<Post>) => void;
async function ensureTerm(col: 'categories' | 'tags', name: string, existing: Term[]): Promise<Term> {
  const slug = slugify(name), hit = existing.find((t) => t.slug === slug || t.name.toLowerCase() === name.toLowerCase());
  if (hit) return hit;
  const ref = await addDoc(collection(fbDb(), col), { name, slug, description: '', parentId: null });
  return { id: ref.id, name, slug };
}
/** Language, translation link, series and comment switch. */
function PublishingExtras({ post, upd }: { post: Post; upd: Upd }) {
  const { role, user } = useAuth(), { settings } = useSite();
  const { data } = useQuery<Post>(() => {
    if (!user) return null;
    const c = collection(fbDb(), 'posts');
    return can(role, 'admin', 'editor') ? query(c, orderBy('updatedAt', 'desc'), limit(300)) : query(c, where('authorId', '==', user.uid), orderBy('updatedAt', 'desc'), limit(300));
  }, [user?.uid, role]);
  const same = (data || []).filter((p) => (p.type || 'post') === post.type && p.id !== post.id && p.status !== 'trash');
  const series = [...new Set(same.map((p) => p.seriesName).filter(Boolean))] as string[];
  return (
    <>
      <label className="a-field"><span>Language</span><select value={post.lang || ''} onChange={(e) => upd({ lang: e.target.value })}><option value="">Site language ({settings.general.language})</option>{LANGUAGES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
      <label className="a-field"><span>Translation of</span><select value={post.translationOf || ''} onChange={(e) => upd({ translationOf: e.target.value })}><option value="">Not a translation</option>{same.filter((p) => !p.translationOf).map((p) => <option key={p.id} value={p.id}>{p.title || 'Untitled'}</option>)}</select><small>Links the two versions so readers can switch language.</small></label>
      {post.type === 'post' ? <>
        <label className="a-field"><span>Series</span><input list="series-options" value={post.seriesName || ''} maxLength={100} onChange={(e) => upd({ seriesName: e.target.value })} placeholder="e.g. A tour of Galois theory" /><datalist id="series-options">{series.map((s) => <option key={s} value={s} />)}</datalist><small>Use a series to split a long work into parts.</small></label>
        {post.seriesName ? <label className="a-field"><span>Part number</span><input type="number" min={1} value={post.seriesPart ?? ''} onChange={(e) => upd({ seriesPart: e.target.value ? Number(e.target.value) : null })} /></label> : null}
        <label className="a-toggle"><input type="checkbox" checked={post.allowComments !== false} onChange={(e) => upd({ allowComments: e.target.checked })} /><span>Allow comments on this article</span></label>
      </> : null}
    </>
  );
}
export function PostPanel({ post, upd, cats, tags, onSlug }: { post: Post; upd: Upd; cats: Term[]; tags: Term[]; onSlug: () => void }) {
  const { settings } = useSite(), { role } = useAuth(), pick = useMediaPicker(), { toast } = useDialogs(), [tagIn, setTagIn] = useState('');
  const now = Date.now(), when = post.status === 'scheduled' ? post.publishAt : post.publishedAt || post.publishAt;
  const addTag = async (name: string) => {
    name = name.trim().replace(/,$/, ''); if (!name) return;
    try { const t = await ensureTerm('tags', name, tags); if (!post.tagIds.includes(t.id)) upd({ tagIds: [...post.tagIds, t.id] }); setTagIn(''); } catch (e: any) { toast(e.message, 'err'); }
  };
  const tops = cats.filter((c) => !c.parentId), kids = (id: string) => cats.filter((c) => c.parentId === id);
  const Cat = ({ c, d }: { c: Term; d: number }) => <><label className="a-toggle" style={{ marginLeft: d * 16 }}><input type="checkbox" checked={post.categoryIds.includes(c.id)} onChange={(e) => upd({ categoryIds: e.target.checked ? [...post.categoryIds, c.id] : post.categoryIds.filter((x) => x !== c.id) })} /><span>{c.name}</span></label>{kids(c.id).map((k) => <Cat key={k.id} c={k} d={d + 1} />)}</>;
  return (
    <div className="a-form pad">
      <div className="a-field"><span>Status</span><p className={cn('a-status', post.status)}>{post.status}</p></div>
      <label className="a-field"><span>{post.status === 'scheduled' ? 'Publishes at' : 'Publish date'} <em>(your local time)</em></span>
        <input type="datetime-local" value={toLocalInput(when)} onChange={(e) => { const v = fromLocalInput(e.target.value); upd(post.status === 'scheduled' || (v && v > now) ? { publishAt: v } : { publishedAt: v, publishAt: null }); }} />
        <small>{post.status === 'published' ? 'Back-date or leave as is.' : 'Choose a future time, then press Schedule. The site goes live within a minute of that time.'}</small></label>
      <label className="a-field"><span>URL slug</span><div className="a-row"><input value={post.slug} onChange={(e) => upd({ slug: slugify(e.target.value) })} /><button className="a-btn" type="button" onClick={onSlug}>From title</button></div><small>{siteUrl()}{post.type === 'page' ? '/' : '/posts/'}{post.slug || '…'}</small></label>
      <label className="a-field"><span>Template</span><select value={post.design.template || ''} onChange={(e) => upd({ design: { ...post.design, template: e.target.value } })}>{settings.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label className="a-field"><span>Excerpt</span><textarea rows={3} value={post.excerpt} onChange={(e) => upd({ excerpt: e.target.value })} placeholder="Shown in lists, feeds and search results. Leave empty to auto-generate." /><small>{post.excerpt.length} characters</small></label>
      <div className="a-field"><span>Featured image</span>
        {post.featured?.url ? <><img className="a-thumb" src={post.featured.url} alt="" /><label className="a-field"><span>Alt text</span><input value={post.featured.alt || ''} onChange={(e) => upd({ featured: { ...post.featured!, alt: e.target.value } })} /></label></> : null}
        <div className="a-row"><button className="a-btn" type="button" onClick={async () => { const m = await pick(); if (m) upd({ featured: { url: m.url, alt: m.alt || '', width: m.width, height: m.height, mediaId: m.id } }); }}>{post.featured?.url ? 'Replace' : 'Choose image'}</button>{post.featured?.url ? <button className="a-btn" type="button" onClick={() => upd({ featured: null })}>Remove</button> : null}</div></div>
      <fieldset className="a-checks"><legend>Categories</legend>{tops.map((c) => <Cat key={c.id} c={c} d={0} />)}{!cats.length ? <p className="a-help">No categories yet.</p> : null}
        {can(role, 'admin', 'editor') ? <button type="button" className="a-link" onClick={async () => { const n = prompt('New category name'); if (n) { try { const t = await ensureTerm('categories', n, cats); upd({ categoryIds: [...post.categoryIds, t.id] }); } catch (e: any) { toast(e.message, 'err'); } } }}>+ New category</button> : null}</fieldset>
      <div className="a-field"><span>Tags</span>
        <div className="a-chips">{post.tagIds.map((id) => { const t = tags.find((x) => x.id === id); return t ? <span key={id} className="a-chip">{t.name}<button type="button" aria-label={`Remove ${t.name}`} onClick={() => upd({ tagIds: post.tagIds.filter((x) => x !== id) })}><X size={12} /></button></span> : null; })}</div>
        <input list="tag-options" value={tagIn} placeholder="Add a tag and press Enter" onChange={(e) => setTagIn(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagIn); } }} />
        <datalist id="tag-options">{tags.filter((t) => !post.tagIds.includes(t.id)).map((t) => <option key={t.id} value={t.name} />)}</datalist></div>
      <PublishingExtras post={post} upd={upd} />
    </div>
  );
}
export function seoChecks(post: Post, blocks: Block[]) {
  let heads = 0, noAlt = 0, words = 0;
  walk(blocks, (b) => { if (b.type === 'heading') heads++; if (b.type === 'image' && b.attrs.url && !b.attrs.alt) noAlt++; });
  words = post.wordCount;
  const t = (post.seo.title || post.title).length, d = (post.seo.description || post.excerpt).length;
  return [
    { ok: t >= 25 && t <= 60, text: `Title is ${t} characters (best: 25–60).` }, { ok: d >= 70 && d <= 160, text: `Description is ${d} characters (best: 70–160).` },
    { ok: !!(post.featured || post.seo.ogImage), text: 'A social sharing image is set.' }, { ok: heads > 0 || words < 400, text: 'Long articles use headings.' },
    { ok: noAlt === 0, text: noAlt ? `${noAlt} image(s) are missing alt text.` : 'All images have alt text.' }, { ok: !!post.slug && post.slug.length <= 70, text: 'URL slug is short and readable.' },
  ];
}
export function SeoPanel({ post, upd, blocks }: { post: Post; upd: Upd; blocks: Block[] }) {
  const { settings } = useSite(), s = post.seo, set = (p: any) => upd({ seo: { ...s, ...p } }), checks = seoChecks(post, blocks);
  const fields: Field[] = [
    { t: 'text', k: 'title', label: 'SEO title', placeholder: post.title, help: `Shown as: ${settings.seo.titleTemplate.replace('%title%', s.title || post.title || '…').replace('%site%', settings.general.title)}` },
    { t: 'textarea', k: 'description', label: 'Meta description', rows: 3, placeholder: post.excerpt }, { t: 'text', k: 'keywords', label: 'Keywords (comma separated)' },
    { t: 'url', k: 'canonical', label: 'Canonical URL', help: 'Only if this article is a republication of another page.' }, { t: 'image', k: 'ogImage', label: 'Social sharing image' },
    { t: 'toggle', k: 'noindex', label: 'Hide from search engines (noindex)' }, { t: 'toggle', k: 'nofollow', label: 'Do not follow links (nofollow)' },
  ];
  return (
    <div className="pad">
      <div className="serp" aria-label="Search result preview"><cite>{siteUrl()}{post.type === 'page' ? '/' : '/posts/'}{post.slug}</cite><h4>{s.title || post.title || 'Untitled'}</h4><p>{s.description || post.excerpt || 'No description yet.'}</p></div>
      <SchemaForm fields={fields} value={s} onChange={(v) => set(v)} />
      <h4 className="a-sub">Checks</h4><ul className="a-checklist">{checks.map((c, i) => <li key={i} className={c.ok ? 'ok' : 'bad'}>{c.text}</li>)}</ul>
    </div>
  );
}
export function DesignPanel({ post, upd }: { post: Post; upd: Upd }) {
  const { settings } = useSite();
  const fields: Field[] = [
    { t: 'select', k: 'template', label: 'Article template', options: settings.templates.map((t) => [t.id, t.name] as [string, string]) },
    { t: 'select', k: 'header', label: 'Site header', options: [['default', 'Default'], ['transparent', 'Transparent (overlay)'], ['hidden', 'Hidden']] }, { t: 'select', k: 'footer', label: 'Site footer', options: [['default', 'Default'], ['hidden', 'Hidden']] },
    { t: 'number', k: 'width', label: 'Content width', unit: 'px', help: 'Empty = template default' },
    { t: 'select', k: 'showToc', label: 'Table of contents', options: [['default', 'Template default'], ['yes', 'Show'], ['no', 'Hide']] }, { t: 'select', k: 'numberSections', label: 'Number sections (1, 1.1…)', options: [['default', 'Site default'], ['yes', 'Yes'], ['no', 'No']] },
    { t: 'toggle', k: 'hideTitle', label: 'Hide the title' }, { t: 'toggle', k: 'hideMeta', label: 'Hide author/date line' },
    { t: 'group', label: 'Colours and fonts for this article', fields: [{ t: 'color', k: 'bg', label: 'Background' }, { t: 'color', k: 'color', label: 'Text', against: 'bg' }, { t: 'color', k: 'accent', label: 'Accent / links' }, { t: 'font', k: 'fontBody', label: 'Body font', optional: true }, { t: 'font', k: 'fontHeading', label: 'Heading font', optional: true }] },
  ];
  return <div className="pad"><SchemaForm fields={fields} value={post.design as PostDesign} onChange={(d) => upd({ design: d })} /><p className="a-help">Site-wide design lives in Appearance. Custom CSS or JS for this article is available to administrators in Custom code.</p></div>;
}
export function MathPanel({ post, upd }: { post: Post; upd: Upd }) {
  const { settings } = useSite(), c = buildMacros(settings.math, post.mathMacros || '');
  return (
    <div className="pad">
      <p className="a-help">Macros for this article only. They extend the site-wide macros and packages. Supports <code>\newcommand</code>, <code>\renewcommand</code>, <code>\def</code> and <code>\DeclareMathOperator</code>.</p>
      <CodeEditor value={post.mathMacros || ''} onChange={(v) => upd({ mathMacros: v })} language="latex" height={260} minHeight={140} placeholder={'\\newcommand{\\vol}{\\operatorname{vol}}'} />
      {c.issues.length ? <ul className="a-checklist">{c.issues.map((i, k) => <li key={k} className="bad">Line {i.line}: {i.message}</li>)}</ul> : <p className="a-ok">{Object.keys(c.macros).length} macros available.</p>}
    </div>
  );
}
export function HistoryPanel({ postId, onRestore }: { postId: string; onRestore: (r: any) => void }) {
  const { data } = useQuery<any>(() => (postId ? query(collection(fbDb(), 'posts', postId, 'revisions'), orderBy('savedAt', 'desc'), limit(40)) : null), [postId]);
  if (!postId) return <p className="a-help pad">Save the article to start its history.</p>;
  return (
    <div className="pad"><ul className="a-history">{(data || []).map((r) => <li key={r.id}><div><strong>{r.kind}</strong><span>{new Date(r.savedAt).toLocaleString()}</span></div><button className="a-btn sm" onClick={() => onRestore(r)}><RotateCcw size={13} /> Restore</button></li>)}</ul>{data && !data.length ? <p className="a-help">No revisions yet. One is stored each time you press Save, Update or Publish.</p> : null}</div>
  );
}
