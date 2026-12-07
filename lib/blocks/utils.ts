import { Block, Dict, ReusableBlock } from '../types';
import { uid } from '../utils';
import { PartialBlock, getDef } from './registry';
import { inlineText } from '../richtext';

export function instantiate(p: PartialBlock): Block {
  const d = getDef(p.type)?.defaults();
  const b: Block = { id: uid(8), type: p.type, attrs: { ...(d?.attrs || {}), ...(p.attrs || {}) } };
  const kids = p.children ?? d?.children;
  if (kids) b.children = kids.map(instantiate);
  return b;
}
export const makeBlock = (type: string, attrs: Dict = {}) => instantiate({ type, attrs });
export function mapTree(blocks: Block[], fn: (b: Block) => Block | Block[] | null): Block[] {
  const out: Block[] = [];
  for (const b of blocks) {
    const nb = b.children ? { ...b, children: mapTree(b.children, fn) } : b;
    const r = fn(nb);
    if (r === null) continue;
    Array.isArray(r) ? out.push(...r) : out.push(r);
  }
  return out;
}
export function walk(blocks: Block[], fn: (b: Block, parent: Block | null) => void, parent: Block | null = null) {
  for (const b of blocks) { fn(b, parent); if (b.children) walk(b.children, fn, b); }
}
export function findBlock(blocks: Block[], id: string): Block | null {
  for (const b of blocks) { if (b.id === id) return b; const r = b.children && findBlock(b.children, id); if (r) return r; }
  return null;
}
export const updateBlock = (blocks: Block[], id: string, fn: (b: Block) => Block) => mapTree(blocks, (b) => (b.id === id ? fn(b) : b));
export const patchBlock = (blocks: Block[], id: string, p: { attrs?: Dict; style?: Dict; children?: Block[] }) =>
  updateBlock(blocks, id, (b) => ({ ...b, ...(p.children ? { children: p.children } : {}), attrs: p.attrs ? { ...b.attrs, ...p.attrs } : b.attrs, style: p.style ? { ...b.style, ...p.style } : b.style }));
export const removeBlock = (blocks: Block[], id: string) => mapTree(blocks, (b) => (b.id === id ? null : b));
export const insertAfter = (blocks: Block[], afterId: string, nb: Block) => mapTree(blocks, (b) => (b.id === afterId ? [b, nb] : b));
export const insertInto = (blocks: Block[], parentId: string, nb: Block) => updateBlock(blocks, parentId, (b) => ({ ...b, children: [...(b.children || []), nb] }));
export function moveBlock(blocks: Block[], id: string, dir: -1 | 1): Block[] {
  const i = blocks.findIndex((b) => b.id === id);
  if (i >= 0) {
    const j = i + dir; if (j < 0 || j >= blocks.length) return blocks;
    const c = [...blocks]; [c[i], c[j]] = [c[j], c[i]]; return c;
  }
  return blocks.map((b) => (b.children ? { ...b, children: moveBlock(b.children, id, dir) } : b));
}
export function reorder(blocks: Block[], fromId: string, toId: string): Block[] {
  const fi = blocks.findIndex((b) => b.id === fromId), ti = blocks.findIndex((b) => b.id === toId);
  if (fi >= 0 && ti >= 0) { const c = [...blocks]; const [it] = c.splice(fi, 1); c.splice(ti, 0, it); return c; }
  if (fi >= 0 || ti >= 0) return blocks;
  return blocks.map((b) => (b.children ? { ...b, children: reorder(b.children, fromId, toId) } : b));
}
export const cloneBlock = (b: Block): Block => ({ ...b, id: uid(8), attrs: JSON.parse(JSON.stringify(b.attrs)), style: b.style && { ...b.style, anchor: undefined }, children: b.children?.map(cloneBlock) });

export function blocksToText(blocks: Block[]): string {
  const parts: string[] = [];
  walk(blocks, (b) => {
    const a = b.attrs || {};
    if (a.html) parts.push(inlineText(a.html));
    if (a.items) parts.push(...a.items.map(inlineText));
    if (a.title && typeof a.title === 'string') parts.push(a.title);
    if (a.caption) parts.push(inlineText(a.caption));
    if (a.cite) parts.push(a.cite);
    if (b.type === 'table') (a.rows || []).forEach((r: string[]) => parts.push(...r.map(inlineText)));
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
export const countWords = (text: string) => (text ? text.split(/\s+/).length : 0);

/** Replaces `reusable` blocks by a group holding the shared blocks (so numbering and rendering treat them uniformly). */
export function expandReusable(blocks: Block[], map: Record<string, ReusableBlock>, depth = 0): Block[] {
  return blocks.map((b) => {
    if (b.type === 'reusable') {
      const r = map[b.attrs?.ref];
      if (!r || depth > 3) return { ...b, type: 'group', attrs: { missing: true }, children: [] };
      return { ...b, type: 'group', attrs: { reusable: r.title, tag: 'div' }, children: expandReusable(r.blocks, map, depth + 1) };
    }
    return b.children ? { ...b, children: expandReusable(b.children, map, depth) } : b;
  });
}
export function collectRefs(blocks: Block[], type: string, attr = 'ref'): string[] {
  const s = new Set<string>();
  walk(blocks, (b) => { if (b.type === type && b.attrs?.[attr]) s.add(b.attrs[attr]); });
  return [...s];
}
