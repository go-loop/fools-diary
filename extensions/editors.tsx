'use client';
/**
 * Extension point #2 — editing UI for custom blocks (client only).
 *
 * import { registerBlockEdit } from '@/components/editor/blocks';
 * import { RichText } from '@/components/editor/RichText';
 *
 * registerBlockEdit('pullquote', ({ b, ed }) => (
 *   <RichText value={b.attrs.html || ''} placeholder="A sentence worth pulling out"
 *     onChange={(h) => ed.patch(b.id, { attrs: { html: h } }, 'h:' + b.id)} />
 * ));
 *
 * Inspector fields for the block come from BLOCK_FIELDS in components/editor/fields.ts
 * (or push your own: BLOCK_FIELDS.pullquote = [{ t: 'toggle', k: 'big', label: 'Large' }]).
 */
export {};
