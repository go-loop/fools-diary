import { Dict } from '../types';

export type BlockCategory = 'text' | 'math' | 'media' | 'layout' | 'advanced';
export interface PartialBlock { type: string; attrs?: Dict; children?: PartialBlock[] }
export interface BlockDef {
  type: string; title: string; category: BlockCategory; icon: string; keywords: string; container?: boolean; adminOnly?: boolean;
  defaults: () => { attrs: Dict; children?: PartialBlock[] };
}
const P = (html = ''): PartialBlock => ({ type: 'paragraph', attrs: { html } });

export const BLOCKS: BlockDef[] = [
  { type: 'paragraph', title: 'Paragraph', category: 'text', icon: 'Pilcrow', keywords: 'text p body', defaults: () => ({ attrs: { html: '' } }) },
  { type: 'heading', title: 'Heading', category: 'text', icon: 'Heading', keywords: 'h2 h3 title section', defaults: () => ({ attrs: { html: '', level: 2 } }) },
  { type: 'list', title: 'List', category: 'text', icon: 'List', keywords: 'bullet numbered ordered unordered enumerate itemize', defaults: () => ({ attrs: { ordered: false, items: [''] } }) },
  { type: 'quote', title: 'Quote', category: 'text', icon: 'Quote', keywords: 'blockquote citation epigraph', defaults: () => ({ attrs: { html: '', cite: '' } }) },
  { type: 'code', title: 'Code', category: 'text', icon: 'Code', keywords: 'source listing python lean haskell', defaults: () => ({ attrs: { code: '', language: 'plaintext', caption: '', lineNumbers: false } }) },
  { type: 'table', title: 'Table', category: 'text', icon: 'Table', keywords: 'grid rows columns data', defaults: () => ({ attrs: { rows: [['', '', ''], ['', '', ''], ['', '', '']], header: true, caption: '', numbered: false, label: '' } }) },
  { type: 'math', title: 'Equation', category: 'math', icon: 'Sigma', keywords: 'latex display math align gather equation formula katex', defaults: () => ({ attrs: { latex: 'e^{i\\pi} + 1 = 0', mode: 'display', numbered: false } }) },
  { type: 'theorem', title: 'Theorem / Lemma / Definition', category: 'math', icon: 'Award', keywords: 'lemma proposition corollary definition remark example claim', container: true, defaults: () => ({ attrs: { kind: 'theorem', title: '', label: '', numbered: true }, children: [P()] }) },
  { type: 'proof', title: 'Proof', category: 'math', icon: 'CheckSquare', keywords: 'qed demonstration', container: true, defaults: () => ({ attrs: { title: 'Proof', label: '' }, children: [P()] }) },
  { type: 'diagram', title: 'Diagram', category: 'math', icon: 'Network', keywords: 'commutative cd arrows category svg figure', defaults: () => ({ attrs: { kind: 'cd', source: 'A @>f>> B \\\\\n@VgVV @VVhV \\\\\nC @>>k> D', caption: '', numbered: true, label: '' } }) },
  { type: 'bibliography', title: 'References', category: 'math', icon: 'BookOpen', keywords: 'bibliography citations cite bibtex', defaults: () => ({ attrs: { title: 'References', entries: [{ key: 'ref1', html: 'Author, <em>Title</em>, Journal, Year.' }] } }) },
  { type: 'image', title: 'Image', category: 'media', icon: 'Image', keywords: 'picture photo figure upload media', defaults: () => ({ attrs: { url: '', alt: '', caption: '', size: 'content', numbered: false, label: '' } }) },
  { type: 'embed', title: 'Embed', category: 'media', icon: 'Play', keywords: 'youtube vimeo desmos geogebra iframe video', defaults: () => ({ attrs: { url: '', title: '', ratio: '16/9' } }) },
  { type: 'columns', title: 'Columns', category: 'layout', icon: 'Columns', keywords: 'grid side by side', container: true, defaults: () => ({ attrs: { gap: 24 }, children: [{ type: 'column', children: [P()] }, { type: 'column', children: [P()] }] }) },
  { type: 'group', title: 'Group', category: 'layout', icon: 'Square', keywords: 'container section wrapper box', container: true, defaults: () => ({ attrs: { tag: 'div' }, children: [P()] }) },
  { type: 'callout', title: 'Callout', category: 'layout', icon: 'Info', keywords: 'note warning aside tip box abstract', container: true, defaults: () => ({ attrs: { tone: 'info', title: '' }, children: [P()] }) },
  { type: 'details', title: 'Collapsible', category: 'layout', icon: 'ChevronsUpDown', keywords: 'details summary spoiler accordion hide proof', container: true, defaults: () => ({ attrs: { summary: 'Click to expand', open: false }, children: [P()] }) },
  { type: 'separator', title: 'Separator', category: 'layout', icon: 'Minus', keywords: 'divider rule hr spacer', defaults: () => ({ attrs: { style: 'line' } }) },
  { type: 'toc', title: 'Table of contents', category: 'layout', icon: 'ListTree', keywords: 'contents outline navigation', defaults: () => ({ attrs: { title: 'Contents', depth: 3 } }) },
  { type: 'html', title: 'Custom HTML (sandboxed)', category: 'advanced', icon: 'FileCode', keywords: 'iframe script widget interactive', defaults: () => ({ attrs: { html: '<p>Hello from a sandboxed frame</p>', height: 240 } }) },
  { type: 'snippet', title: 'Trusted HTML snippet', category: 'advanced', icon: 'Puzzle', keywords: 'inject admin code', adminOnly: true, defaults: () => ({ attrs: { ref: '' } }) },
];
const extra: BlockDef[] = [];
/** Extension point: register additional block types (pair with registerBlockEdit / registerBlockRender). */
export const registerBlock = (d: BlockDef) => { extra.push(d); };
export const allBlocks = () => [...BLOCKS, ...extra];
export const getDef = (type: string) => allBlocks().find((b) => b.type === type);
export const CATEGORY_LABELS: Record<BlockCategory, string> = { text: 'Text', math: 'Mathematics', media: 'Media', layout: 'Layout', advanced: 'Advanced' };

export interface Pattern { id: string; title: string; description: string; blocks: PartialBlock[] }
export const PATTERNS: Pattern[] = [
  { id: 'thm-proof', title: 'Theorem with proof', description: 'A numbered theorem followed by its proof.', blocks: [{ type: 'theorem', attrs: { kind: 'theorem', title: '', label: '', numbered: true }, children: [P('Let $x \\in \\mathbb{R}$. Then …')] }, { type: 'proof', attrs: { title: 'Proof' }, children: [P('…')] }] },
  { id: 'def-example', title: 'Definition and example', description: 'A definition with a worked example.', blocks: [{ type: 'theorem', attrs: { kind: 'definition', title: '', label: '', numbered: true }, children: [P('A set $G$ is called … if …')] }, { type: 'theorem', attrs: { kind: 'example', title: '', label: '', numbered: true }, children: [P('…')] }] },
  { id: 'abstract', title: 'Abstract', description: 'A highlighted abstract box.', blocks: [{ type: 'callout', attrs: { tone: 'info', title: 'Abstract' }, children: [P('In this note we show …')] }] },
  { id: 'derivation', title: 'Aligned derivation', description: 'A multi-line numbered derivation.', blocks: [{ type: 'math', attrs: { mode: 'align', numbered: true, latex: '(a+b)^2 &= a^2 + 2ab + b^2 \\label{eq:binomial} \\\\\n&\\ge 4ab' } }] },
  { id: 'proof-details', title: 'Collapsible proof', description: 'A proof the reader can expand.', blocks: [{ type: 'details', attrs: { summary: 'Proof', open: false }, children: [P('…')] }] },
];
