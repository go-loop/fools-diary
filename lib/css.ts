import type { CSSProperties } from 'react';
import { BlockStyle } from './types';

const OK = /^(color|background(-color|-image|-size|-position|-repeat)?|margin(-top|-right|-bottom|-left)?|padding(-top|-right|-bottom|-left)?|border(-top|-right|-bottom|-left)?(-width|-style|-color|-radius)?|border-radius|font(-family|-size|-weight|-style|-variant|-variant-numeric|-feature-settings)?|line-height|letter-spacing|word-spacing|text-(align|indent|transform|decoration|shadow|wrap)|white-space|width|min-width|max-width|height|min-height|max-height|display|flex|flex-(direction|wrap|grow|shrink|basis)|align-(items|self|content)|justify-(content|items|self)|gap|row-gap|column-gap|grid-template-columns|grid-template-rows|opacity|box-shadow|transform|transform-origin|overflow|overflow-x|overflow-y|columns|column-count|column-gap|float|clear|outline|outline-offset|vertical-align|position|top|right|bottom|left|z-index|filter|backdrop-filter|mix-blend-mode|aspect-ratio|object-fit|cursor|list-style|list-style-type|--[\w-]+)$/i;
const BAD = /(url\s*\(|expression\s*\(|javascript:|@import|behavior|binding|\\|<|>|;\s*$)/i;

/** Parses a block of CSS declarations into a React style object, dropping anything not on the allowlist (no url(), no @rules). */
export function declarationsToStyle(css?: string): CSSProperties {
  const out: any = {};
  if (!css) return out;
  for (const part of css.slice(0, 4000).split(';')) {
    const i = part.indexOf(':');
    if (i < 1) continue;
    const prop = part.slice(0, i).trim().toLowerCase();
    const val = part.slice(i + 1).trim();
    if (!OK.test(prop) || !val || BAD.test(val)) continue;
    out[prop.startsWith('--') ? prop : prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = val;
  }
  return out;
}
const safeColor = (c?: string) => (c && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|hsla?\([\d\s.,%/deg]+\)|var\(--[\w-]+\)|[a-z]+)$/i.test(c.trim()) ? c.trim() : undefined);

export function blockStyle(s?: BlockStyle): CSSProperties {
  if (!s) return {};
  const o: any = {};
  if (s.mt != null) o.marginTop = s.mt; if (s.mb != null) o.marginBottom = s.mb;
  if (s.pt != null) o.paddingTop = s.pt; if (s.pb != null) o.paddingBottom = s.pb;
  if (s.bg) o.background = safeColor(s.bg); if (s.color) o.color = safeColor(s.color);
  if (s.border) o.border = `1px solid ${safeColor(s.border) || 'currentColor'}`;
  if (s.radius != null) o.borderRadius = s.radius; if (s.fontSize) o.fontSize = `${s.fontSize}em`;
  if (s.fontFamily && !/[;{}<>]/.test(s.fontFamily)) o.fontFamily = s.fontFamily;
  if (s.maxWidth) { o.maxWidth = s.maxWidth; o.marginLeft = s.align === 'right' ? 'auto' : s.align === 'center' || !s.align ? 'auto' : undefined; o.marginRight = s.align === 'left' ? 'auto' : s.align === 'center' || !s.align ? 'auto' : undefined; }
  if ((s.pt || s.pb || s.bg || s.border) && o.paddingLeft == null) { o.paddingLeft = o.paddingRight = s.bg || s.border ? '1.1rem' : undefined; }
  return Object.assign(o, declarationsToStyle(s.css));
}
