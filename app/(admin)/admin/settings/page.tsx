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
    general: [{ t: 'text', k: 'general.title', label: 'Site title' }, { t: 'text', k: 'general.tagline', label: 'Tagline' }, { t: 'text', k: 'general.language', label: 'Language code', help: 'The site’s buttons and labels are translated for en, hi, es, fr and de. Each article can have its own language in the editor.' }, { t: 'info', text: 'Logo, favicon, header, footer and navigation are in Appearance.' }],
    reading: [{ t: 'select', k: 'reading.homepage', label: 'Homepage shows', options: [['latest', 'Latest posts'], ['page', 'A static page']] }, { t: 'text', k: 'reading.homepageId', label: 'Static homepage: page slug', show: (v) => v.reading.homepage === 'page', help: 'The slug of a published Page, e.g. “welcome”.' }, { t: 'number', k: 'reading.postsPerPage', label: 'Posts per page', min: 1, max: 50 }, { t: 'toggle', k: 'reading.showExcerpts', label: 'Show excerpts in lists' }, { t: 'number', k: 'reading.feedItems', label: 'Items in the RSS feed', min: 1, max: 100 }],
    editor: [{ t: 'toggle', k: 'writing.requireReview', label: 'Authors must submit articles for review', help: 'Only editors and administrators can publish. Deploy the security rules once for this to be enforced.' }, { t: 'number', k: 'writing.autosaveSeconds', label: 'Autosave every', unit: 'seconds', min: 3, max: 120 }, { t: 'select', k: 'writing.editorFont', label: 'Editor font', options: [['theme', 'Same as the site'], ['serif', 'Serif'], ['sans', 'Sans-serif'], ['mono', 'Monospace']] }, { t: 'number', k: 'writing.editorWidth', label: 'Editor column width', unit: 'px', min: 480, max: 1200, step: 10 }, { t: 'toggle', k: 'writing.matchTheme', label: 'Show the site’s typography and colours inside the editor' }, { t: 'toggle', k: 'writing.spellcheck', label: 'Browser spell-checking' },
      { t: 'checks', k: 'writing.hiddenBlocks', label: 'Hide these blocks from the “Add a block” menu', options: BLOCKS.map((b) => [b.type, b.title] as [string, string]) },
      { t: 'code', k: 'writing.editorCss', label: 'Custom editor CSS', lang: 'css', height: 220, help: 'Style the editor canvas only (e.g. .fd-canvas .be-p { … }). Does not affect the public site.' }],
    engagement: [{ t: 'toggle', k: 'engagement.comments', label: 'Allow comments on articles' },
      { t: 'select', k: 'engagement.moderation', label: 'New comments', options: [['all', 'Wait for approval (recommended)'], ['auto', 'Publish at once unless they look suspicious']] },
      { t: 'number', k: 'engagement.closeAfterDays', label: 'Close comments after', unit: 'days, 0 = never', min: 0, max: 3650 },
      { t: 'textarea', k: 'engagement.blockedWords', label: 'Blocked words', rows: 3, help: 'One per line. A comment containing any of them goes to Spam.' },
      { t: 'text', k: 'engagement.notifyEmail', label: 'Email me about new comments at', help: 'Needs email to be set up (see the newsletter step in the setup guide). Everyone with dashboard access can see this address.' },
      { t: 'toggle', k: 'engagement.likes', label: 'Applause button' }, { t: 'toggle', k: 'engagement.share', label: 'Share buttons' }, { t: 'toggle', k: 'engagement.views', label: 'Count views (anonymous)' },
      { t: 'text', k: 'analytics.gaId', label: 'Google Analytics measurement ID', help: 'Optional. Looks like G-XXXXXXXXXX. Leave empty to use only the built-in Insights.' },
      { t: 'toggle', k: 'analytics.askConsent', label: 'Ask readers before loading Google Analytics', help: 'Recommended. The law in many places requires it.' },
      { t: 'toggle', k: 'engagement.progressBar', label: 'Reading progress bar' }, { t: 'toggle', k: 'engagement.authorBox', label: 'Author box under articles', help: 'Shown once an author has saved their profile.' }],
    newsletter: [{ t: 'toggle', k: 'newsletter.enabled', label: 'Show sign-up forms', help: 'Turn on after email is set up and a test message arrives.' }, { t: 'text', k: 'newsletter.heading', label: 'Heading' }, { t: 'textarea', k: 'newsletter.blurb', label: 'Short description', rows: 2 }, { t: 'textarea', k: 'newsletter.footerNote', label: 'Note at the bottom of every email', rows: 2 }],
    seo: [{ t: 'text', k: 'seo.titleTemplate', label: 'Title template', help: 'Use %title% and %site%.' }, { t: 'textarea', k: 'seo.description', label: 'Default meta description', rows: 3 }, { t: 'image', k: 'seo.ogImage', label: 'Default social sharing image' }, { t: 'text', k: 'seo.twitter', label: 'Twitter/X handle', placeholder: '@handle' },
      { t: 'toggle', k: 'seo.jsonLd', label: 'Add structured data (JSON-LD) to articles' }, { t: 'toggle', k: 'seo.noindexSite', label: 'Ask search engines not to index the site at all' }, { t: 'text', k: 'seo.googleVerification', label: 'Google Search Console verification code' }, { t: 'text', k: 'seo.bingVerification', label: 'Bing Webmaster verification code' },
      { t: 'textarea', k: 'seo.robots', label: 'robots.txt', rows: 6, help: 'The sitemap line is appended automatically. Sitemap: /sitemap.xml · Feed: /feed.xml' }],
  };
  const go = async () => { setBusy(true); try { await save(d, 'Settings updated'); toast('Settings saved'); } catch (e: any) { toast(e.message, 'err'); } setBusy(false); };
  return (
    <div className="a-page narrow"><PageHead title="Settings"><button className="a-btn primary" disabled={busy} onClick={go}>{busy ? 'Saving…' : 'Save changes'}</button></PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[['general', 'General'], ['reading', 'Reading'], ['editor', 'Editor'], ['engagement', 'Readers'], ['newsletter', 'Newsletter'], ['seo', 'SEO']]} />
      <section className="a-card"><SchemaForm fields={F[tab]} value={d} onChange={setD} /></section></div>
  );
}
