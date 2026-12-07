'use client';
import { useEffect, useState } from 'react';
import type { SiteSettings } from '@/lib/types';
import { BLOCKS } from '@/lib/blocks/registry';
import { Field, SchemaForm } from '@/components/admin/SchemaForm';
import { useSite } from '@/components/admin/SiteProvider';
import { PageHead, Spinner, Tabs, useDialogs } from '@/components/admin/ui';

export default function SettingsPage() {
  const { settings, ready, save } = useSite(), { toast } = useDialogs();
  const [d, setD] = useState<SiteSettings | null>(null), [tab, setTab] = useState('general'), [busy, setBusy] = useState(false);
  useEffect(() => { if (ready && !d) setD(settings); }, [ready]); // eslint-disable-line
  if (!d) return <div className="a-center"><Spinner /></div>;
  const F: Record<string, Field[]> = {
    general: [{ t: 'text', k: 'general.title', label: 'Site title' }, { t: 'text', k: 'general.tagline', label: 'Tagline' }, { t: 'text', k: 'general.language', label: 'Language code', help: 'e.g. en, en-GB, fr — used for <html lang> and hyphenation.' }, { t: 'info', text: 'Logo, favicon, header, footer and navigation are in Appearance.' }],
    reading: [{ t: 'select', k: 'reading.homepage', label: 'Homepage shows', options: [['latest', 'Latest posts'], ['page', 'A static page']] }, { t: 'text', k: 'reading.homepageId', label: 'Static homepage: page slug', show: (v) => v.reading.homepage === 'page', help: 'The slug of a published Page, e.g. “welcome”.' }, { t: 'number', k: 'reading.postsPerPage', label: 'Posts per page', min: 1, max: 50 }, { t: 'toggle', k: 'reading.showExcerpts', label: 'Show excerpts in lists' }, { t: 'number', k: 'reading.feedItems', label: 'Items in the RSS feed', min: 1, max: 100 }],
    editor: [{ t: 'number', k: 'writing.autosaveSeconds', label: 'Autosave every', unit: 'seconds', min: 3, max: 120 }, { t: 'select', k: 'writing.editorFont', label: 'Editor font', options: [['theme', 'Same as the site'], ['serif', 'Serif'], ['sans', 'Sans-serif'], ['mono', 'Monospace']] }, { t: 'number', k: 'writing.editorWidth', label: 'Editor column width', unit: 'px', min: 480, max: 1200, step: 10 }, { t: 'toggle', k: 'writing.matchTheme', label: 'Show the site’s typography and colours inside the editor' }, { t: 'toggle', k: 'writing.spellcheck', label: 'Browser spell-checking' },
      { t: 'checks', k: 'writing.hiddenBlocks', label: 'Hide these blocks from the “Add a block” menu', options: BLOCKS.map((b) => [b.type, b.title] as [string, string]) },
      { t: 'code', k: 'writing.editorCss', label: 'Custom editor CSS', lang: 'css', height: 220, help: 'Style the editor canvas only (e.g. .fd-canvas .be-p { … }). Does not affect the public site.' }],
    seo: [{ t: 'text', k: 'seo.titleTemplate', label: 'Title template', help: 'Use %title% and %site%.' }, { t: 'textarea', k: 'seo.description', label: 'Default meta description', rows: 3 }, { t: 'image', k: 'seo.ogImage', label: 'Default social sharing image' }, { t: 'text', k: 'seo.twitter', label: 'Twitter/X handle', placeholder: '@handle' },
      { t: 'toggle', k: 'seo.jsonLd', label: 'Add structured data (JSON-LD) to articles' }, { t: 'toggle', k: 'seo.noindexSite', label: 'Ask search engines not to index the site at all' }, { t: 'text', k: 'seo.googleVerification', label: 'Google Search Console verification code' }, { t: 'text', k: 'seo.bingVerification', label: 'Bing Webmaster verification code' },
      { t: 'textarea', k: 'seo.robots', label: 'robots.txt', rows: 6, help: 'The sitemap line is appended automatically. Sitemap: /sitemap.xml · Feed: /feed.xml' }],
  };
  const go = async () => { setBusy(true); try { await save(d, 'Settings updated'); toast('Settings saved'); } catch (e: any) { toast(e.message, 'err'); } setBusy(false); };
  return (
    <div className="a-page narrow"><PageHead title="Settings"><button className="a-btn primary" disabled={busy} onClick={go}>{busy ? 'Saving…' : 'Save changes'}</button></PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[['general', 'General'], ['reading', 'Reading'], ['editor', 'Editor'], ['seo', 'SEO']]} />
      <section className="a-card"><SchemaForm fields={F[tab]} value={d} onChange={setD} /></section></div>
  );
}
