import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, setDoc } from 'firebase/firestore';
import { api, fbDb } from '../firebase/client';
import type { Post, Term } from '../types';
import { blocksToText, countWords, makeBlock } from '../blocks/utils';
import { readingMinutes, seriesSlugOf, slugify, uid } from '../utils';

export function blankPost(type: 'post' | 'page', user: { uid: string; displayName?: string | null; email?: string | null }, template = 'standard'): Post {
  const now = Date.now();
  return { id: uid(16), type, title: '', slug: '', status: 'draft', excerpt: '', blocks: [makeBlock('paragraph')], authorId: user.uid, authorName: user.displayName || user.email || '', categoryIds: [], categorySlugs: [], tagIds: [], tagSlugs: [], featured: null, publishAt: null, publishedAt: null, createdAt: now, updatedAt: now, seo: {}, design: type === 'page' ? { template: 'minimal' } : { template }, mathMacros: '', wordCount: 0, readingTime: 1, searchText: '' };
}
export const uniqueSlug = (slug: string, type: string, id: string) => api<{ slug: string }>('/api/slug', { slug, type, id }).then((r) => r.slug).catch(() => slugify(slug) || 'untitled');

/** Recomputes the denormalised fields the public site queries on (taxonomy slugs, word count, search text). */
export function derive(p: Post, cats: Term[], tags: Term[]): Post {
  const text = blocksToText(p.blocks), words = countWords(text);
  return {
    ...p, categorySlugs: cats.filter((c) => p.categoryIds.includes(c.id)).map((c) => c.slug), tagSlugs: tags.filter((t) => p.tagIds.includes(t.id)).map((t) => t.slug),
    seriesSlug: seriesSlugOf(p.seriesName), wordCount: words, readingTime: readingMinutes(words), searchText: (p.title + ' ' + text).slice(0, 20000),
    excerpt: p.excerpt || (text.length > 40 ? text.slice(0, 200).replace(/\s+\S*$/, '') + '…' : ''),
  };
}
const clean = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
export async function savePost(p: Post, by: string, kind: 'manual' | 'publish' | null = 'manual'): Promise<Post> {
  const out = { ...p, updatedAt: Date.now(), updatedBy: by }, data = clean(out);
  if (JSON.stringify(data).length > 950_000) throw new Error('This article is close to Firestore’s 1 MB document limit. Split it into several parts or move images to the media library.');
  await setDoc(doc(fbDb(), 'posts', p.id), data);
  if (kind) {
    const revs = collection(fbDb(), 'posts', p.id, 'revisions');
    await addDoc(revs, clean({ title: p.title, excerpt: p.excerpt, blocks: p.blocks, savedAt: out.updatedAt, by, kind }));
    const all = await getDocs(query(revs, orderBy('savedAt', 'desc')));
    await Promise.all(all.docs.filter((d) => d.id !== 'autosave').slice(40).map((d) => deleteDoc(d.ref)));
  }
  return out;
}
/** Published/scheduled posts never autosave onto the live document: the working copy goes to a side revision. */
export const saveAutosaveRevision = (p: Post, by: string) =>
  setDoc(doc(fbDb(), 'posts', p.id, 'revisions', 'autosave'), clean({ title: p.title, excerpt: p.excerpt, blocks: p.blocks, savedAt: Date.now(), by, kind: 'autosave', meta: { seo: p.seo, design: p.design, mathMacros: p.mathMacros, featured: p.featured } }));
