export interface FontOption { name: string; stack: string; spec?: string; kind: 'serif' | 'sans' | 'mono' | 'display' }
const S = 'ital,wght@0,400;0,600;0,700;1,400;1,600;1,700';
export const FONT_OPTIONS: FontOption[] = [
  { name: 'Newsreader', stack: "'Newsreader', Georgia, serif", spec: `Newsreader:${S}`, kind: 'serif' },
  { name: 'Source Serif 4', stack: "'Source Serif 4', Georgia, serif", spec: `Source+Serif+4:${S}`, kind: 'serif' },
  { name: 'Lora', stack: "'Lora', Georgia, serif", spec: `Lora:${S}`, kind: 'serif' },
  { name: 'EB Garamond', stack: "'EB Garamond', Garamond, Georgia, serif", spec: `EB+Garamond:${S}`, kind: 'serif' },
  { name: 'Crimson Pro', stack: "'Crimson Pro', Georgia, serif", spec: `Crimson+Pro:${S}`, kind: 'serif' },
  { name: 'Literata', stack: "'Literata', Georgia, serif", spec: `Literata:${S}`, kind: 'serif' },
  { name: 'Libre Baskerville', stack: "'Libre Baskerville', Baskerville, Georgia, serif", spec: 'Libre+Baskerville:ital,wght@0,400;0,700;1,400', kind: 'serif' },
  { name: 'IBM Plex Serif', stack: "'IBM Plex Serif', Georgia, serif", spec: `IBM+Plex+Serif:${S}`, kind: 'serif' },
  { name: 'Spectral', stack: "'Spectral', Georgia, serif", spec: 'Spectral:ital,wght@0,400;0,600;0,700;1,400;1,600', kind: 'serif' },
  { name: 'Fraunces', stack: "'Fraunces', Georgia, serif", spec: 'Fraunces:ital,wght@0,400;0,600;0,700;1,400', kind: 'display' },
  { name: 'Playfair Display', stack: "'Playfair Display', Georgia, serif", spec: 'Playfair+Display:ital,wght@0,400;0,700;1,400', kind: 'display' },
  { name: 'Inter', stack: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif", spec: 'Inter:wght@400;500;600;700', kind: 'sans' },
  { name: 'IBM Plex Sans', stack: "'IBM Plex Sans', system-ui, sans-serif", spec: 'IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400', kind: 'sans' },
  { name: 'DM Sans', stack: "'DM Sans', system-ui, sans-serif", spec: 'DM+Sans:ital,wght@0,400;0,500;0,700;1,400', kind: 'sans' },
  { name: 'Work Sans', stack: "'Work Sans', system-ui, sans-serif", spec: 'Work+Sans:wght@400;500;600;700', kind: 'sans' },
  { name: 'Space Grotesk', stack: "'Space Grotesk', system-ui, sans-serif", spec: 'Space+Grotesk:wght@400;500;700', kind: 'sans' },
  { name: 'JetBrains Mono', stack: "'JetBrains Mono', ui-monospace, Menlo, monospace", spec: 'JetBrains+Mono:ital,wght@0,400;0,700;1,400', kind: 'mono' },
  { name: 'IBM Plex Mono', stack: "'IBM Plex Mono', ui-monospace, Menlo, monospace", spec: 'IBM+Plex+Mono:ital,wght@0,400;0,600;1,400', kind: 'mono' },
  { name: 'Fira Code', stack: "'Fira Code', ui-monospace, Menlo, monospace", spec: 'Fira+Code:wght@400;600', kind: 'mono' },
  { name: 'System serif', stack: "Georgia, 'Times New Roman', serif", kind: 'serif' },
  { name: 'System sans', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", kind: 'sans' },
  { name: 'System mono', stack: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", kind: 'mono' },
];
export const fontByStack = (stack: string) => FONT_OPTIONS.find((f) => f.stack === stack);
/** Builds the Google Fonts CSS2 URL for the families used by a theme (+ optional per-post overrides). */
export function fontsHref(stacks: (string | undefined)[]) {
  const specs = new Set<string>();
  for (const s of stacks) {
    if (!s) continue;
    const f = fontByStack(s);
    if (f?.spec) specs.add(f.spec);
    else if (!f) {
      const m = /^'?"?([A-Za-z0-9 ]+)'?"?\s*,/.exec(s);
      if (m && !/^(system-ui|Georgia|Times|ui-monospace|Menlo|serif|sans-serif|monospace)/i.test(m[1])) specs.add(`${m[1].trim().replace(/ /g, '+')}:wght@400;600;700`);
    }
  }
  return specs.size ? `https://fonts.googleapis.com/css2?${[...specs].map((s) => 'family=' + s).join('&')}&display=swap` : '';
}
