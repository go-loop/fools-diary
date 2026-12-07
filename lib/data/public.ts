import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { adminDb } from '../firebase/admin';
import { DEFAULT_SETTINGS } from '../defaults';
import { deepMerge } from '../utils';
import type { CodeEntry, Post, PostMeta, ReusableBlock, SiteSettings, Term } from '../types';

export const mergeSettings = (stored: any): SiteSettings => deepMerge(DEFAULT_SETTINGS, stored || {});
const META = ['type', 'title', 'slug', 'status', 'excerpt', 'authorId', 'authorName', 'categoryIds', 'categorySlugs', 'tagIds', 'tagSlugs', 'featured', 'publishAt', 'publishedAt', 'createdAt', 'updatedAt', 'seo', 'design', 'wordCount', 'readingTime'];

const cachedSettings = unstable_cache(async () => mergeSettings((await adminDb().doc('settings/site').get()).data()), ['settings'], { tags: ['settings'], revalidate: 300 });
/** Never throws: falls back to defaults so the site renders even before Firebase is configured. */
export async function loadSettings(): Promise<SiteSettings> {
  try { return await cachedSettings(); } catch (e) { console.warn('[settings] using defaults:', (e as Error).message); return DEFAULT_SETTINGS; }
}

/** Scheduled posts go live lazily: whenever the cached listing refreshes (≤ 60 s), or via /api/cron/publish. */
export async function promoteDue() {
  const now = Date.now();
  const snap = await adminDb().collection('posts').where('status', '==', 'scheduled').get();
  const due = snap.docs.filter((d) => (d.data().publishAt || 0) <= now);
  if (!due.length) return 0;
  const batch = adminDb().batch();
  due.forEach((d) => batch.update(d.ref, { status: 'published', publishedAt: d.data().publishAt || now, updatedAt: now }));
  await batch.commit();
  return due.length;
}
const cachedMeta = unstable_cache(async (): Promise<PostMeta[]> => {
  await promoteDue().catch(() => 0);
  const snap = await adminDb().collection('posts').where('status', '==', 'published').select(...META).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PostMeta).sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
}, ['posts-meta'], { tags: ['posts'], revalidate: 60 });
export async function getAllMeta(type: 'post' | 'page' | 'any' = 'post'): Promise<PostMeta[]> {
  try { const all = await cachedMeta(); return type === 'any' ? all : all.filter((p) => (p.type || 'post') === type); } catch (e) { console.warn('[posts] unavailable:', (e as Error).message); return []; }
}
const cachedSearch = unstable_cache(async () => {
  const snap = await adminDb().collection('posts').where('status', '==', 'published').select('title', 'slug', 'excerpt', 'searchText', 'type', 'publishedAt', 'featured', 'tagSlugs', 'categorySlugs', 'readingTime', 'authorName').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}, ['posts-search'], { tags: ['posts'], revalidate: 300 });
export async function searchPosts(q: string) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  let rows: any[] = [];
  try { rows = await cachedSearch(); } catch (e) { return []; }
  return rows.map((r) => {
    const t = (r.title || '').toLowerCase(), body = ((r.excerpt || '') + ' ' + (r.searchText || '')).toLowerCase();
    let score = 0;
    for (const w of terms) { if (t.includes(w)) score += 5; if (body.includes(w)) score += 1; else if (!t.includes(w)) return null; }
    return { ...r, score };
  }).filter(Boolean).sort((a: any, b: any) => b.score - a.score || (b.publishedAt || 0) - (a.publishedAt || 0)).slice(0, 40) as any[];
}
export const getPostBySlug = cache(async (slug: string, type: 'post' | 'page' = 'post'): Promise<Post | null> => {
  try {
    const snap = await adminDb().collection('posts').where('slug', '==', slug).where('status', '==', 'published').limit(5).get();
    const d = snap.docs.find((x) => (x.data().type || 'post') === type);
    return d ? ({ id: d.id, ...d.data() } as Post) : null;
  } catch (e) { console.warn('[post] unavailable:', (e as Error).message); return null; }
});
const cachedTerms = (col: 'categories' | 'tags') => unstable_cache(async (): Promise<Term[]> => {
  const snap = await adminDb().collection(col).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Term).sort((a, b) => a.name.localeCompare(b.name));
}, ['terms-' + col], { tags: ['terms'], revalidate: 300 });
export async function getTerms(col: 'categories' | 'tags'): Promise<Term[]> { try { return await cachedTerms(col)(); } catch (e) { return []; } }
export async function getReusable(ids: string[]): Promise<Record<string, ReusableBlock>> {
  if (!ids.length) return {};
  try {
    const refs = ids.slice(0, 30).map((i) => adminDb().collection('reusableBlocks').doc(i));
    const docs = await adminDb().getAll(...refs);
    return Object.fromEntries(docs.filter((d) => d.exists).map((d) => [d.id, { id: d.id, ...d.data() } as ReusableBlock]));
  } catch (e) { return {}; }
}
const cachedCode = unstable_cache(async (): Promise<CodeEntry[]> => {
  const snap = await adminDb().collection('customCode').where('enabled', '==', true).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as CodeEntry).filter((e) => !!e.content).sort((a, b) => (a.priority || 0) - (b.priority || 0));
}, ['custom-code'], { tags: ['code'], revalidate: 300 });
export async function loadCode(): Promise<CodeEntry[]> { try { return await cachedCode(); } catch (e) { return []; } }

export function relatedPosts(all: PostMeta[], p: { id: string; tagSlugs: string[]; categorySlugs: string[] }, n = 3) {
  return all.filter((x) => x.id !== p.id).map((x) => ({ x, s: x.tagSlugs?.filter((t) => p.tagSlugs?.includes(t)).length * 2 + x.categorySlugs?.filter((c) => p.categorySlugs?.includes(c)).length }))
    .filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map((r) => r.x);
}

import type { Widget } from '../types';
export interface ShellData { categories: Term[]; tags: Term[]; recent: PostMeta[]; reusable: Record<string, ReusableBlock> }
/** Data the header/footer/sidebar widgets need. Cached pieces only, so it is cheap on every page. */
export async function getShellData(s: SiteSettings): Promise<ShellData> {
  const ws: Widget[] = [...s.footer.columns.flatMap((c) => c.widgets), ...s.sidebar.widgets];
  const need = (t: Widget['type']) => ws.some((w) => w.type === t);
  const [categories, tags, all, reusable] = await Promise.all([
    need('categories') ? getTerms('categories') : [], need('tags') ? getTerms('tags') : [],
    need('recent') ? getAllMeta('post') : [], getReusable(ws.filter((w) => w.type === 'reusable' && w.ref).map((w) => w.ref!)),
  ]);
  return { categories, tags, recent: all.slice(0, 10), reusable };
}
