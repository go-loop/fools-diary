import { ArticleTemplate, Palette, SiteSettings, Theme, TheoremKind } from './types';
import { FONT_OPTIONS } from './fonts';

const st = (n: string) => FONT_OPTIONS.find((f) => f.name === n)!.stack;
const P = (o: Partial<Palette> & Pick<Palette, 'bg' | 'text' | 'primary'>): Palette => ({
  surface: o.bg, muted: o.text + 'aa', primaryText: '#ffffff', accent: o.primary, border: o.text + '26', link: o.primary, code: o.text + '12', mark: '#f7e08a66', ...o,
} as Palette);
const base = (name: string, mode: Theme['mode'], light: Palette, dark: Palette, over: Partial<Theme> = {}): Theme => ({
  name, mode, light, dark,
  fonts: { body: st('Newsreader'), heading: st('Fraunces'), mono: st('JetBrains Mono'), baseSize: 19, lineHeight: 1.7, headingLineHeight: 1.15, headingWeight: 600, scale: 1.25, letterSpacing: 0, paragraphSpacing: 1.05 },
  layout: { contentWidth: 700, wideWidth: 1040, pageWidth: 1180, radius: 6, density: 'comfortable', homeLayout: 'list', cardStyle: 'plain', sidebar: 'none' },
  math: { fontScale: 1.08, displayMargin: 1.1, theoremStyle: 'rule', qed: '∎' },
  vars: [], ...over,
});

export const THEME_PRESETS: Theme[] = [
  base('Fool’s Almanac', 'auto',
    P({ bg: '#eef2ee', surface: '#e3eae4', text: '#1b2824', muted: '#52645d', primary: '#1d5c52', accent: '#a4452c', border: '#c3cfc7', link: '#1d5c52', code: '#dbe4dd' }),
    P({ bg: '#0f1917', surface: '#16241f', text: '#dde7e1', muted: '#92a69d', primary: '#6fcfb9', primaryText: '#08130f', accent: '#e29a6b', border: '#283a34', link: '#7fd9c4', code: '#1b2c27', mark: '#e29a6b44' })),
  base('Graph Paper', 'light',
    P({ bg: '#fbfcfe', surface: '#f0f3f9', text: '#14213d', muted: '#5a6682', primary: '#2f4ba6', accent: '#c2410c', border: '#d6dcea', link: '#2f4ba6', code: '#edf0f8' }),
    P({ bg: '#0e1424', surface: '#151d33', text: '#e4e9f6', muted: '#98a3c0', primary: '#8ea6ff', primaryText: '#0b1020', accent: '#fb923c', border: '#27314e', link: '#9db2ff', code: '#18213a' }),
    { fonts: { body: st('Source Serif 4'), heading: st('Inter'), mono: st('IBM Plex Mono'), baseSize: 18, lineHeight: 1.7, headingLineHeight: 1.2, headingWeight: 700, scale: 1.22, letterSpacing: 0, paragraphSpacing: 1 } } as any),
  base('Slate & Chalk', 'dark',
    P({ bg: '#f4f3ee', surface: '#eae8e0', text: '#20232a', muted: '#5d6068', primary: '#7a5b00', accent: '#2d6a4f', border: '#d2cfc3', link: '#7a5b00', code: '#e6e3d9' }),
    P({ bg: '#12161c', surface: '#1a2028', text: '#e9e7df', muted: '#9aa0a8', primary: '#f2c14e', primaryText: '#17130a', accent: '#8fd3b0', border: '#2a323d', link: '#f2c14e', code: '#1e252e', mark: '#f2c14e33' }),
    { fonts: { body: st('IBM Plex Serif'), heading: st('IBM Plex Serif'), mono: st('IBM Plex Mono'), baseSize: 18, lineHeight: 1.72, headingLineHeight: 1.2, headingWeight: 600, scale: 1.25, letterSpacing: 0, paragraphSpacing: 1.05 } } as any),
  base('High Contrast', 'light',
    P({ bg: '#ffffff', surface: '#f2f2f2', text: '#000000', muted: '#333333', primary: '#0033a0', accent: '#8a0000', border: '#000000', link: '#0033a0', code: '#eeeeee', mark: '#ffff00' }),
    P({ bg: '#000000', surface: '#111111', text: '#ffffff', muted: '#dddddd', primary: '#8cb4ff', primaryText: '#000000', accent: '#ffb3b3', border: '#ffffff', link: '#8cb4ff', code: '#1a1a1a', mark: '#ffff0066' }),
    { fonts: { body: st('System sans'), heading: st('System sans'), mono: st('System mono'), baseSize: 20, lineHeight: 1.75, headingLineHeight: 1.25, headingWeight: 700, scale: 1.2, letterSpacing: 0.005, paragraphSpacing: 1.1 } } as any),
  base('Monochrome Press', 'auto',
    P({ bg: '#fafafa', surface: '#f0f0f0', text: '#111111', muted: '#555555', primary: '#111111', accent: '#b00020', border: '#dcdcdc', link: '#111111', code: '#eeeeee' }),
    P({ bg: '#0c0c0c', surface: '#161616', text: '#ededed', muted: '#9a9a9a', primary: '#ffffff', primaryText: '#000000', accent: '#ff6b81', border: '#2b2b2b', link: '#ffffff', code: '#1a1a1a' }),
    { fonts: { body: st('Lora'), heading: st('IBM Plex Mono'), mono: st('IBM Plex Mono'), baseSize: 18, lineHeight: 1.7, headingLineHeight: 1.25, headingWeight: 600, scale: 1.2, letterSpacing: 0, paragraphSpacing: 1 }, layout: { contentWidth: 680, wideWidth: 1000, pageWidth: 1100, radius: 0, density: 'comfortable', homeLayout: 'compact', cardStyle: 'plain', sidebar: 'none' } } as any),
];

export const BUILTIN_THEOREMS: TheoremKind[] = [
  { id: 'theorem', label: 'Theorem', style: 'plain' }, { id: 'lemma', label: 'Lemma', style: 'plain' },
  { id: 'proposition', label: 'Proposition', style: 'plain' }, { id: 'corollary', label: 'Corollary', style: 'plain' },
  { id: 'claim', label: 'Claim', style: 'plain' }, { id: 'conjecture', label: 'Conjecture', style: 'plain' },
  { id: 'definition', label: 'Definition', style: 'definition' }, { id: 'axiom', label: 'Axiom', style: 'definition' },
  { id: 'example', label: 'Example', style: 'definition' }, { id: 'problem', label: 'Problem', style: 'definition' },
  { id: 'remark', label: 'Remark', style: 'remark' }, { id: 'note', label: 'Note', style: 'remark' },
];

const FULL = ['breadcrumbs', 'title', 'meta', 'featured', 'excerpt', 'toc', 'content', 'tags', 'related', 'nav'];
export const DEFAULT_TEMPLATES: ArticleTemplate[] = [
  { id: 'standard', name: 'Standard article', sections: FULL, width: 'content', toc: 'top', titleAlign: 'left', titleSize: 2.4 },
  { id: 'paper', name: 'Paper (abstract + sidebar contents)', sections: ['title', 'meta', 'excerpt', 'featured', 'content', 'tags', 'related', 'nav'], width: 'wide', toc: 'sidebar', titleAlign: 'center', titleSize: 2.6 },
  { id: 'essay', name: 'Essay (no contents)', sections: ['title', 'meta', 'featured', 'content', 'tags', 'nav'], width: 'content', toc: 'none', titleAlign: 'center', titleSize: 2.8 },
  { id: 'minimal', name: 'Minimal / page', sections: ['title', 'content'], width: 'content', toc: 'none', titleAlign: 'left', titleSize: 2.2 },
];

export const STARTER_MACROS = `% Site-wide LaTeX macros. Supported: \\newcommand, \\renewcommand, \\providecommand,
% \\def, \\DeclareMathOperator (and the * form). Example:
\\newcommand{\\eps}{\\varepsilon}
\\DeclareMathOperator{\\Gal}{Gal}
`;

export const DEFAULT_SETTINGS: SiteSettings = {
  general: {
    title: 'The Fools’ Diary near the Apocalypse', tagline: 'Mathematics written in the margins of the end times',
    language: 'en', logoUrl: '', faviconUrl: '', footerText: '© The Fools’ Diary. Mathematics typeset with KaTeX.',
    socials: [],
  },
  reading: { postsPerPage: 10, homepage: 'latest', homepageId: '', showExcerpts: true, feedItems: 20 },
  writing: { requireReview: false, autosaveSeconds: 8, defaultTemplate: 'standard', hiddenBlocks: [], editorFont: 'theme', editorWidth: 760, spellcheck: true, matchTheme: true, editorCss: '' },
  seo: { titleTemplate: '%title% — %site%', description: 'Essays, proofs and notes on mathematics, written near the end of everything.', ogImage: '', twitter: '', robots: 'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /preview/\nDisallow: /api/', noindexSite: false, googleVerification: '', bingVerification: '', jsonLd: true },
  header: { layout: 'classic', sticky: true, style: 'blur', showSearch: true, showThemeToggle: true, showTagline: false, ctaLabel: '', ctaUrl: '' },
  footer: {
    layout: 'columns', showCredit: true,
    columns: [
      { id: 'f1', title: 'About', widgets: [{ id: 'w1', type: 'text', html: 'A diary of proofs, puzzles and small mathematical consolations for uncertain times.' }] },
      { id: 'f2', title: 'Topics', widgets: [{ id: 'w2', type: 'categories', count: 8 }] },
      { id: 'f3', title: 'Elsewhere', widgets: [{ id: 'w3', type: 'menu', menu: 'footer' }] },
    ],
  },
  sidebar: { widgets: [{ id: 's1', type: 'search', title: 'Search' }, { id: 's2', type: 'recent', title: 'Recent', count: 5 }, { id: 's3', type: 'tags', title: 'Tags', count: 20 }] },
  nav: {
    primary: [{ id: 'n1', label: 'Home', href: '/' }, { id: 'n2', label: 'Archive', href: '/archive' }, { id: 'n3', label: 'About', href: '/about' }],
    footer: [{ id: 'm1', label: 'RSS feed', href: '/feed.xml' }, { id: 'm2', label: 'Archive', href: '/archive' }, { id: 'm3', label: 'Subscribe', href: '/subscribe' }],
  },
  theme: THEME_PRESETS[0],
  math: {
    macros: STARTER_MACROS, packages: ['numbersets', 'calculus', 'linalg'], customPackages: [],
    output: 'htmlAndMathml', leqno: false, fleqn: false, maxExpand: 1000, numberWithin: 'none', sharedCounter: true, numberSections: false, theoremKinds: BUILTIN_THEOREMS,
  },
  templates: DEFAULT_TEMPLATES,
  engagement: { comments: true, moderation: 'all', closeAfterDays: 0, blockedWords: '', notifyEmail: '', likes: true, views: true, share: true, progressBar: true, authorBox: true },
  analytics: { gaId: '', askConsent: true },
  newsletter: { enabled: false, heading: 'New entries by email', blurb: 'One message when something new is written. Leave whenever you like.', footerNote: '' },
};
