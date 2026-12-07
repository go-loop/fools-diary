/**
 * Extension point #1 — block definitions and public renderers.
 * Imported by the public site layout AND the dashboard, so a block you register here exists everywhere.
 * (The editing UI for a block is registered separately in extensions/editors.tsx, a client module.)
 *
 * Example: a "Pull quote" block. Uncomment, then add it to the inserter by running the app.
 */
// import React from 'react';
// import { registerBlock } from '@/lib/blocks/registry';
// import { registerBlockRender } from '@/components/render/BlockRenderer';
// import { renderInline } from '@/lib/richtext';
//
// registerBlock({
//   type: 'pullquote', title: 'Pull quote', category: 'text', icon: 'Quote', keywords: 'quote highlight callout',
//   defaults: () => ({ attrs: { html: '' } }),
// });
// registerBlockRender('pullquote', (b, ctx) => (
//   <aside className="pullquote" dangerouslySetInnerHTML={{ __html: renderInline(b.attrs.html || '', ctx) }} />
// ));
export {};
