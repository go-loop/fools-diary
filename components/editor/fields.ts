import type { Field } from '../admin/SchemaForm';

const alignText: Field = { t: 'select', k: 'align', label: 'Text alignment', options: [['', 'Default'], ['left', 'Left'], ['center', 'Centre'], ['right', 'Right'], ['justify', 'Justified']] };
const numLabel: Field[] = [{ t: 'toggle', k: 'numbered', label: 'Number this item (Figure 1, Table 2…)' }, { t: 'text', k: 'label', label: 'Label for cross-references', placeholder: 'fig:sphere', help: 'Refer to it with \\ref{fig:sphere}', show: (a) => !!a.numbered }];
export const BLOCK_FIELDS: Record<string, Field[]> = {
  paragraph: [alignText, { t: 'toggle', k: 'dropCap', label: 'Drop cap' }],
  heading: [{ t: 'select', k: 'level', label: 'Level', cast: 'number', options: [['2', 'Section (H2)'], ['3', 'Subsection (H3)'], ['4', 'Sub-subsection (H4)'], ['5', 'Minor (H5)'], ['1', 'Title (H1)']] }, alignText, { t: 'text', k: 'label', label: 'Label for cross-references', placeholder: 'sec:intro', help: 'Refer to the section number with \\ref{sec:intro}' }, { t: 'text', k: 'anchor', label: 'Anchor ID (URL fragment)', placeholder: 'introduction' }],
  list: [{ t: 'toggle', k: 'ordered', label: 'Numbered list' }],
  code: [{ t: 'select', k: 'language', label: 'Language', options: ['plaintext', 'python', 'javascript', 'typescript', 'bash', 'json', 'latex', 'haskell', 'cpp', 'rust', 'julia', 'ocaml', 'sql', 'yaml', 'xml', 'css', 'markdown'] }],
  image: [{ t: 'text', k: 'alt', label: 'Alt text', help: 'Describe the image for people who cannot see it.' }, { t: 'select', k: 'size', label: 'Width', options: [['content', 'Text width'], ['wide', 'Wide'], ['full', 'Full bleed']] }, { t: 'url', k: 'link', label: 'Link to (optional)' }, ...numLabel],
  math: [{ t: 'select', k: 'mode', label: 'Environment', options: [['display', 'Display (unnumbered)'], ['equation', 'Numbered equation'], ['align', 'Aligned lines'], ['gather', 'Centred lines'], ['multline', 'Long equation']] }, { t: 'toggle', k: 'numbered', label: 'Number this equation' }, { t: 'info', text: 'Put \\label{eq:name} on the line to number and reference it. Use \\nonumber to skip a line.' }],
  theorem: [{ t: 'toggle', k: 'numbered', label: 'Numbered' }, { t: 'text', k: 'label', label: 'Label for cross-references', placeholder: 'thm:main', help: 'Then \\ref{thm:main} gives “2”, \\autoref{thm:main} gives “Theorem 2”.' }],
  proof: [{ t: 'text', k: 'label', label: 'Label (optional)' }],
  diagram: numLabel,
  table: [{ t: 'toggle', k: 'header', label: 'First row is a header' }, ...numLabel],
  columns: [{ t: 'number', k: 'gap', label: 'Gap', unit: 'px' }],
  group: [{ t: 'select', k: 'tag', label: 'HTML element', options: ['div', 'section', 'aside', 'article'] }],
  callout: [{ t: 'select', k: 'tone', label: 'Tone', options: ['info', 'success', 'warning', 'danger'] }],
  details: [{ t: 'toggle', k: 'open', label: 'Open by default' }],
  separator: [{ t: 'select', k: 'style', label: 'Style', options: [['line', 'Line'], ['dots', 'Dots'], ['space', 'Blank space']] }],
  toc: [{ t: 'text', k: 'title', label: 'Title' }, { t: 'select', k: 'depth', label: 'Deepest level', cast: 'number', options: [['2', 'H2'], ['3', 'H3'], ['4', 'H4']] }],
  embed: [{ t: 'text', k: 'title', label: 'Accessible title' }, { t: 'select', k: 'ratio', label: 'Aspect ratio', options: ['16/9', '4/3', '1/1', '21/9'] }],
  html: [{ t: 'number', k: 'height', label: 'Frame height', unit: 'px' }],
};
const px = (k: string, label: string): Field => ({ t: 'number', k, label, unit: 'px' });
export const STYLE_FIELDS: Field[] = [
  { t: 'group', label: 'Spacing', fields: [px('mt', 'Margin above'), px('mb', 'Margin below'), px('pt', 'Padding above'), px('pb', 'Padding below')] },
  { t: 'group', label: 'Colour and border', fields: [{ t: 'color', k: 'color', label: 'Text colour' }, { t: 'color', k: 'bg', label: 'Background', against: 'color' }, { t: 'color', k: 'border', label: 'Border colour' }, px('radius', 'Corner radius')] },
  { t: 'group', label: 'Typography', fields: [{ t: 'number', k: 'fontSize', label: 'Font size', unit: 'em', step: 0.05 }, { t: 'text', k: 'fontFamily', label: 'Font family', placeholder: 'inherit' }] },
  { t: 'group', label: 'Layout and visibility', fields: [{ t: 'select', k: 'align', label: 'Block alignment', options: [['', 'Default'], ['left', 'Left'], ['center', 'Centre'], ['right', 'Right']] }, px('maxWidth', 'Maximum width'), { t: 'select', k: 'hide', label: 'Hide on', options: [['none', 'Nothing'], ['mobile', 'Phones'], ['desktop', 'Larger screens']] }] },
  { t: 'group', label: 'Advanced', fields: [{ t: 'text', k: 'anchor', label: 'HTML anchor' }, { t: 'text', k: 'className', label: 'Extra CSS classes', help: 'Target them from Custom code → CSS.' }, { t: 'textarea', k: 'css', label: 'Inline CSS declarations', rows: 3, placeholder: 'letter-spacing: .04em; opacity: .85', help: 'Declarations only. url(), @rules and scripts are stripped for safety.' }] },
];
