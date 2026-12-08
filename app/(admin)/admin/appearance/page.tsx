'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, limit, orderBy, query } from 'firebase/firestore';
import { ArrowLeft, Download, History, Monitor, Smartphone, Tablet, Upload } from 'lucide-react';
import type { SiteSettings, Theme } from '@/lib/types';
import { THEME_PRESETS } from '@/lib/defaults';
import { fbDb } from '@/lib/firebase/client';
import { useQuery } from '@/lib/admin/hooks';
import { contrast } from '@/lib/theme';
import { cn, debounce, uid } from '@/lib/utils';
import { Field, SchemaForm } from '@/components/admin/SchemaForm';
import { MenuEditor } from '@/components/admin/MenuEditor';
import { useSite } from '@/components/admin/SiteProvider';
import { Modal, Spinner, Tabs, useDialogs } from '@/components/admin/ui';

const PAL: [string, string][] = [['bg', 'Background'], ['surface', 'Panels and cards'], ['text', 'Text'], ['muted', 'Muted text'], ['primary', 'Primary'], ['primaryText', 'Text on primary'], ['accent', 'Accent'], ['border', 'Borders'], ['link', 'Links'], ['code', 'Code background'], ['mark', 'Highlight']];
const pal = (m: 'light' | 'dark'): Field[] => PAL.map(([k, l]) => ({ t: 'color', k: `theme.${m}.${k}`, label: l, against: ['text', 'muted', 'link', 'primary'].includes(k) ? `theme.${m}.bg` : k === 'primaryText' ? `theme.${m}.primary` : undefined }));
const num = (k: string, label: string, unit?: string, min?: number, max?: number, step?: number): Field => ({ t: 'number', k, label, unit, min, max, step });
const sel = (k: string, label: string, options: any[], cast?: 'number'): Field => ({ t: 'select', k, label, options, cast });
const WIDGET: Field[] = [
  sel('type', 'Type', ['text', 'menu', 'recent', 'categories', 'tags', 'search', 'reusable', 'subscribe']), { t: 'text', k: 'title', label: 'Title' },
  { t: 'textarea', k: 'html', label: 'Text (bold, italic and links allowed)', rows: 3, show: (w) => w.type === 'text' }, { ...sel('menu', 'Menu', ['footer', 'primary']), show: (w: any) => w.type === 'menu' } as Field,
  { t: 'number', k: 'count', label: 'How many', show: (w) => ['recent', 'categories', 'tags'].includes(w.type) },
  { t: 'custom', show: (w) => w.type === 'reusable', render: ({ root, set }) => <ReusablePicker value={root.ref} onChange={(v) => set('ref', v)} /> },
];
function ReusablePicker({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const { data } = useQuery<any>(() => collection(fbDb(), 'reusableBlocks'), []);
  return <label className="a-field"><span>Reusable block</span><select value={value || ''} onChange={(e) => onChange(e.target.value)}><option value="">Choose…</option>{(data || []).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select></label>;
}
const SECTIONS: [string, string][] = [['breadcrumbs', 'Breadcrumbs'], ['title', 'Title'], ['meta', 'Author, date, categories'], ['featured', 'Featured image'], ['excerpt', 'Abstract / excerpt'], ['toc', 'Table of contents (top)'], ['content', 'Article body'], ['tags', 'Tags'], ['related', 'Related posts'], ['nav', 'Previous / next']];
function Sections({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const all = [...value, ...SECTIONS.map((s) => s[0]).filter((s) => !value.includes(s))], on = new Set(value);
  const mv = (i: number, d: number) => { const a = [...all]; [a[i], a[i + d]] = [a[i + d], a[i]]; onChange(a.filter((s) => on.has(s))); };
  return <fieldset className="a-checks"><legend>Sections, in order</legend>{all.map((s, i) => <div key={s} className="a-row"><label className="a-toggle"><input type="checkbox" checked={on.has(s)} onChange={(e) => onChange(e.target.checked ? all.filter((x) => on.has(x) || x === s) : value.filter((x) => x !== s))} /><span>{SECTIONS.find((x) => x[0] === s)?.[1]}</span></label><button type="button" className="a-link" disabled={i === 0} onClick={() => mv(i, -1)}>up</button><button type="button" className="a-link" disabled={i === all.length - 1} onClick={() => mv(i, 1)}>down</button></div>)}</fieldset>;
}
const FIELDS: Record<string, Field[]> = {
  colors: [sel('theme.mode', 'Colour mode', [['auto', 'Follow the visitor’s system'], ['light', 'Always light by default'], ['dark', 'Always dark by default']]), { t: 'group', label: 'Light palette', open: true, fields: pal('light') }, { t: 'group', label: 'Dark palette', fields: pal('dark') }],
  type: [{ t: 'font', k: 'theme.fonts.body', label: 'Body font' }, { t: 'font', k: 'theme.fonts.heading', label: 'Heading font' }, { t: 'font', k: 'theme.fonts.mono', label: 'Code font' }, num('theme.fonts.baseSize', 'Base size', 'px', 14, 26), num('theme.fonts.lineHeight', 'Line height', undefined, 1.2, 2.2, 0.05), num('theme.fonts.headingLineHeight', 'Heading line height', undefined, 1, 1.6, 0.05),
    sel('theme.fonts.headingWeight', 'Heading weight', [['400', 'Regular'], ['500', 'Medium'], ['600', 'Semibold'], ['700', 'Bold'], ['800', 'Extra bold']], 'number'), sel('theme.fonts.scale', 'Heading scale', [['1.125', 'Subtle (1.125)'], ['1.2', 'Gentle (1.2)'], ['1.25', 'Balanced (1.25)'], ['1.333', 'Strong (1.333)'], ['1.5', 'Dramatic (1.5)']], 'number'), num('theme.fonts.letterSpacing', 'Letter spacing', 'em', -0.05, 0.2, 0.005), num('theme.fonts.paragraphSpacing', 'Paragraph spacing', 'em', 0.4, 2.5, 0.05)],
  layout: [num('theme.layout.contentWidth', 'Reading width', 'px', 480, 1000, 10), num('theme.layout.wideWidth', 'Wide width', 'px', 700, 1500, 10), num('theme.layout.pageWidth', 'Site width', 'px', 800, 1800, 10), num('theme.layout.radius', 'Corner radius', 'px', 0, 32), sel('theme.layout.density', 'Spacing density', ['compact', 'comfortable', 'spacious']),
    sel('theme.layout.homeLayout', 'Post list layout', [['list', 'List'], ['grid', 'Grid'], ['magazine', 'Magazine'], ['compact', 'Compact index']]), sel('theme.layout.cardStyle', 'Card style', ['plain', 'bordered', 'elevated']), sel('theme.layout.sidebar', 'Sidebar on list pages', [['none', 'None'], ['right', 'Right'], ['left', 'Left']]),
    num('reading.postsPerPage', 'Posts per page', undefined, 1, 50), { t: 'toggle', k: 'reading.showExcerpts', label: 'Show excerpts in lists' },
    { t: 'group', label: 'Mathematics display', open: true, fields: [num('theme.math.fontScale', 'Maths size', 'em', 0.8, 1.6, 0.01), num('theme.math.displayMargin', 'Space around display equations', 'em', 0, 4, 0.1), sel('theme.math.theoremStyle', 'Theorem style', [['rule', 'Left rule'], ['boxed', 'Boxed'], ['plain', 'Plain']]), sel('theme.math.qed', 'End-of-proof mark', ['∎', '□', '■', '◻', 'Q.E.D.', '⌑'])] }],
  header: [{ t: 'text', k: 'general.title', label: 'Site title' }, { t: 'text', k: 'general.tagline', label: 'Tagline' }, { t: 'image', k: 'general.logoUrl', label: 'Logo (replaces the title text)' }, { t: 'image', k: 'general.faviconUrl', label: 'Favicon' },
    sel('header.layout', 'Header layout', [['classic', 'Classic'], ['centered', 'Centred'], ['split', 'Split'], ['minimal', 'Minimal (menu button)']]), sel('header.style', 'Header style', [['blur', 'Translucent blur'], ['solid', 'Solid'], ['transparent', 'Transparent']]), { t: 'toggle', k: 'header.sticky', label: 'Stick to top while scrolling' },
    { t: 'toggle', k: 'header.showSearch', label: 'Search box' }, { t: 'toggle', k: 'header.showThemeToggle', label: 'Light/dark switch' }, { t: 'toggle', k: 'header.showTagline', label: 'Show tagline next to the title' }, { t: 'text', k: 'header.ctaLabel', label: 'Button label (optional)' }, { t: 'url', k: 'header.ctaUrl', label: 'Button link' }],
  footer: [sel('footer.layout', 'Footer layout', [['columns', 'Columns'], ['centered', 'Centred'], ['minimal', 'Minimal']]), { t: 'textarea', k: 'general.footerText', label: 'Footer text', rows: 2 }, { t: 'toggle', k: 'footer.showCredit', label: 'Show “Made with” credit' },
    { t: 'repeat', k: 'footer.columns', label: 'Footer columns', titleKey: 'title', item: () => ({ id: uid(5), title: 'New column', widgets: [] }), fields: [{ t: 'text', k: 'title', label: 'Heading' }, { t: 'repeat', k: 'widgets', label: 'Widgets', titleKey: 'type', item: () => ({ id: uid(5), type: 'text', html: '' }), fields: WIDGET }] },
    { t: 'repeat', k: 'sidebar.widgets', label: 'Sidebar widgets (list pages)', titleKey: 'type', item: () => ({ id: uid(5), type: 'recent', count: 5 }), fields: WIDGET },
    { t: 'repeat', k: 'general.socials', label: 'Social links', titleKey: 'label', item: () => ({ id: uid(5), label: 'Mastodon', url: 'https://' }), fields: [{ t: 'text', k: 'label', label: 'Name' }, { t: 'url', k: 'url', label: 'URL' }] }],
  menus: [{ t: 'custom', render: ({ root, set }) => <><MenuEditor label="Header menu" items={root.nav.primary} onChange={(v) => set('nav.primary', v)} /><MenuEditor label="Footer menu" items={root.nav.footer} onChange={(v) => set('nav.footer', v)} /></> }],
  templates: [{ t: 'repeat', k: 'templates', label: 'Article templates', titleKey: 'name', item: () => ({ id: 'tpl-' + uid(4), name: 'New template', sections: ['title', 'meta', 'content'], width: 'content', toc: 'none', titleAlign: 'left', titleSize: 2.4 }), fields: [
    { t: 'text', k: 'name', label: 'Name' }, { t: 'text', k: 'id', label: 'ID (used by posts)' }, sel('width', 'Width', [['content', 'Reading width'], ['wide', 'Wide'], ['page', 'Full site width']]), sel('toc', 'Table of contents', [['none', 'None'], ['top', 'Above the text'], ['sidebar', 'Sticky side column']]), sel('titleAlign', 'Title alignment', ['left', 'center']), num('titleSize', 'Title size', 'rem', 1.4, 5, 0.1),
    { t: 'custom', render: ({ root, set }) => <Sections value={root.sections} onChange={(v) => set('sections', v)} /> }] }, { t: 'custom', render: ({ root, set }) => <label className="a-field"><span>Default template for new posts</span><select value={root.writing.defaultTemplate} onChange={(e) => set('writing.defaultTemplate', e.target.value)}>{root.templates.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label> }],
  vars: [{ t: 'info', text: 'Custom properties are added to :root as --name: value. Use them in Custom code → CSS, e.g. color: var(--brand).' }, { t: 'repeat', k: 'theme.vars', label: 'CSS variables', titleKey: 'name', item: () => ({ name: '--brand', value: '#7a1f1f' }), fields: [{ t: 'text', k: 'name', label: 'Name (starts with --)' }, { t: 'text', k: 'value', label: 'Value' }] }],
};
const TABS: [string, string][] = [['themes', 'Themes'], ['colors', 'Colours'], ['type', 'Typography'], ['layout', 'Layout'], ['header', 'Header'], ['footer', 'Footer'], ['menus', 'Menus'], ['templates', 'Templates'], ['vars', 'Variables']];

export default function Appearance() {
  const { settings, ready, save } = useSite(), { toast, ask, confirm } = useDialogs();
  const [draft, setDraft] = useState<SiteSettings | null>(null), [tab, setTab] = useState('themes'), [view, setView] = useState('home'), [dev, setDev] = useState('desktop'), [hist, setHist] = useState(false), [busy, setBusy] = useState(false);
  const latest = useRef<SiteSettings | null>(null), ch = useRef<BroadcastChannel | null>(null);
  latest.current = draft;
  useEffect(() => { if (ready && !draft) setDraft(settings); }, [ready]); // eslint-disable-line
  useEffect(() => { ch.current = new BroadcastChannel('fd-preview'); ch.current.onmessage = (e) => { if (e.data?.type === 'hello' && latest.current) ch.current!.postMessage({ type: 'settings', settings: latest.current }); }; return () => ch.current?.close(); }, []);
  const send = useMemo(() => debounce((s: SiteSettings) => ch.current?.postMessage({ type: 'settings', settings: s }), 100), []);
  useEffect(() => { if (draft) send(draft); }, [draft]); // eslint-disable-line
  const saved = useQuery<any>(() => collection(fbDb(), 'themes'), []);
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(settings);
  if (!draft) return <div className="a-center"><Spinner /></div>;
  const setTheme = (t: Theme) => setDraft({ ...draft, theme: { ...JSON.parse(JSON.stringify(t)), vars: draft.theme.vars } });
  const publish = async () => { setBusy(true); try { await save(draft, 'Design updated'); toast('Published. The site refreshes within a minute.'); } catch (e: any) { toast(e.message, 'err'); } setBusy(false); };
  const bad = (m: 'light' | 'dark') => { const p = draft.theme[m]; return ([['Text on background', p.text, p.bg], ['Links on background', p.link, p.bg], ['Button text on primary', p.primaryText, p.primary]] as [string, string, string][]).filter(([, a, b]) => contrast(a, b) < 4.5).map(([l, a, b]) => `${m}: ${l} ${contrast(a, b).toFixed(1)}:1`); };
  const issues = [...bad('light'), ...bad('dark')];
  const exportTheme = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(draft.theme, null, 2)], { type: 'application/json' })); a.download = `${draft.theme.name.replace(/\W+/g, '-').toLowerCase()}.theme.json`; a.click(); };
  const importTheme = (f: File) => f.text().then((t) => { const j = JSON.parse(t); if (!j.light || !j.fonts) throw new Error('Not a theme file'); setTheme(j); toast('Theme loaded into the preview'); }).catch((e) => toast(e.message, 'err'));
  const w = { mobile: 390, tablet: 820, desktop: 0 }[dev] as number;
  return (
    <div className="a-custom">
      <aside className="a-custom-side">
        <header className="a-editbar"><Link href="/admin" className="a-icon" aria-label="Back"><ArrowLeft size={18} /></Link><strong>Appearance</strong><span className="spacer" /><span className="a-savemsg">{dirty ? 'Unpublished changes' : 'Published'}</span></header>
        <Tabs value={tab} onChange={setTab} tabs={TABS} />
        <div className="a-custom-body">
          {tab === 'themes' ? (
            <div className="pad">
              <h3>Presets</h3><div className="a-presets">{THEME_PRESETS.map((t) => <button key={t.name} type="button" onClick={() => setTheme(t)} className={cn(draft.theme.name === t.name && 'on')}><span style={{ background: `linear-gradient(90deg,${t.light.bg} 0 40%,${t.light.primary} 40% 60%,${t.light.accent} 60% 80%,${t.dark.bg} 80%)` }} />{t.name}</button>)}</div>
              <h3>My themes</h3>
              <ul className="a-list">{(saved.data || []).map((t: any) => <li key={t.id}><button className="a-link" onClick={() => setTheme(t.theme)}>{t.name}</button><button className="a-link danger" onClick={async () => { if (await confirm({ title: `Delete “${t.name}”?`, danger: true, ok: 'Delete' })) deleteDoc(doc(fbDb(), 'themes', t.id)); }}>delete</button></li>)}</ul>
              <div className="a-row"><button className="a-btn" onClick={async () => { const n = await ask({ title: 'Save current look as a theme', label: 'Name', initial: draft.theme.name }); if (n) { await addDoc(collection(fbDb(), 'themes'), JSON.parse(JSON.stringify({ name: n, theme: { ...draft.theme, name: n }, at: Date.now() }))); toast('Saved to My themes'); } }}>Save as theme</button>
                <button className="a-btn" onClick={exportTheme}><Download size={14} /> Export</button><label className="a-btn"><Upload size={14} /> Import<input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importTheme(e.target.files[0])} /></label></div>
              <p className="a-help">Everything is editable in the other tabs. For anything a setting cannot express, add your own CSS under Custom code.</p>
            </div>) : <div className="pad">{tab === 'colors' && issues.length ? <div className="a-banner">Low contrast: {issues.join('; ')}. Aim for 4.5:1 or better.</div> : null}<SchemaForm fields={FIELDS[tab]} value={draft} onChange={setDraft} /></div>}
        </div>
        <footer className="a-custom-foot"><button className="a-btn" onClick={() => setHist(true)}><History size={15} /> History</button><button className="a-btn" disabled={!dirty} onClick={() => setDraft(settings)}>Discard</button><button className="a-btn primary" disabled={!dirty || busy} onClick={publish}>{busy ? 'Publishing…' : 'Publish'}</button></footer>
      </aside>
      <section className="a-custom-view">
        <div className="a-custom-bar"><select value={view} onChange={(e) => setView(e.target.value)} aria-label="Preview page"><option value="home">Home page</option><option value="post">Latest article</option></select>
          <div className="a-seg">{[['mobile', Smartphone], ['tablet', Tablet], ['desktop', Monitor]].map(([k, I]: any) => <button key={k} className={cn(dev === k && 'on')} aria-label={k} aria-pressed={dev === k} onClick={() => setDev(k)}><I size={15} /></button>)}</div>
          <div className="a-seg">{[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => <button key={k} onClick={() => ch.current?.postMessage({ type: 'mode', mode: k })}>{l}</button>)}</div></div>
        <div className="a-frame-wrap"><iframe key={view} title="Site preview" src={`/preview?view=${view}`} style={{ width: w || '100%' }} /></div>
      </section>
      {hist ? <HistoryModal onClose={() => setHist(false)} onRestore={(s) => { setDraft(s); setHist(false); toast('Loaded into the preview. Publish to apply.'); }} /> : null}
    </div>
  );
}
function HistoryModal({ onClose, onRestore }: { onClose: () => void; onRestore: (s: SiteSettings) => void }) {
  const { data } = useQuery<any>(() => query(collection(fbDb(), 'settingsHistory'), orderBy('at', 'desc'), limit(40)), []);
  return <Modal title="Settings history" onClose={onClose}><ul className="a-history">{(data || []).map((h) => <li key={h.id}><div><strong>{h.label}</strong><span>{new Date(h.at).toLocaleString()} · {h.by}</span></div><button className="a-btn sm" onClick={() => onRestore(JSON.parse(h.data))}>Load</button></li>)}{data && !data.length ? <li className="a-help">No history yet. Each publish stores a snapshot you can return to.</li> : null}</ul></Modal>;
}
