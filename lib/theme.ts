import { Palette, Theme } from './types';

const pal = (p: Palette) =>
  `--fd-bg:${p.bg};--fd-surface:${p.surface};--fd-text:${p.text};--fd-muted:${p.muted};--fd-primary:${p.primary};--fd-primary-text:${p.primaryText};--fd-accent:${p.accent};--fd-border:${p.border};--fd-link:${p.link};--fd-code:${p.code};--fd-mark:${p.mark};color-scheme:${lum(p.bg) < 0.4 ? 'dark' : 'light'};`;

export function lum(hex: string) {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec((hex || '').trim());
  if (!m) return 1;
  let h = m[1]; if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast ratio between two hex colours. */
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const safeVal = (v: string) => String(v ?? '').replace(/[;{}<>]/g, '').slice(0, 200);

/** Turns a Theme into CSS custom properties (consumed by styles/site.css). `scope` lets the editor canvas reuse it. */
export function themeToCss(t: Theme, scope = ':root'): string {
  const f = t.fonts, l = t.layout, m = t.math;
  const dens = { compact: 0.8, comfortable: 1, spacious: 1.3 }[l.density] ?? 1;
  const base = `${scope}{${pal(t.mode === 'dark' ? t.dark : t.light)}` +
    `--fd-font-body:${f.body};--fd-font-heading:${f.heading};--fd-font-mono:${f.mono};--fd-fs:${f.baseSize}px;--fd-lh:${f.lineHeight};--fd-hlh:${f.headingLineHeight};--fd-hw:${f.headingWeight};--fd-scale:${f.scale};--fd-ls:${f.letterSpacing}em;--fd-ps:${f.paragraphSpacing}em;` +
    `--fd-w-content:${l.contentWidth}px;--fd-w-wide:${l.wideWidth}px;--fd-w-page:${l.pageWidth}px;--fd-radius:${l.radius}px;--fd-space:${dens};` +
    `--fd-math-scale:${m.fontScale}em;--fd-math-margin:${m.displayMargin}em;` +
    t.vars.filter((v) => /^--[\w-]+$/.test(v.name)).map((v) => `${v.name}:${safeVal(v.value)};`).join('') + '}';
  const th = m.theoremStyle === 'boxed' ? '.thm{border:1px solid var(--fd-border);border-radius:var(--fd-radius);background:var(--fd-surface)}' : m.theoremStyle === 'plain' ? '.thm{border:0;background:none;padding-inline:0;border-radius:0}' : '';
  const lightP = `${scope}[data-theme=light]{${pal(t.light)}}`;
  const darkP = `${scope}[data-theme=dark]{${pal(t.dark)}}`;
  const auto = t.mode === 'auto' ? `@media (prefers-color-scheme:dark){${scope}:not([data-theme=light]){${pal(t.dark)}}}` : '';
  const darkDefault = t.mode === 'dark' ? `${scope}:not([data-theme=light]){${pal(t.dark)}}` : '';
  return [base, auto, darkDefault, lightP, darkP, th].join('\n');
}
export const themeFontStacks = (t: Theme) => [t.fonts.body, t.fonts.heading, t.fonts.mono];
