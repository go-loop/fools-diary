import type { Metadata } from 'next';
import 'katex/dist/katex.min.css';
import '@/styles/site.css';
import { getShellData, loadSettings } from '@/lib/data/public';
import { SiteShell, ThemeFonts, ThemeStyle } from '@/components/site/SiteShell';
import { globalCode } from '@/components/site/CustomCode';
import { FD_GLOBAL, THEME_INIT } from '@/components/site/theme-init';
import { buildMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/utils';
import { textDir } from '@/lib/i18n';
import { gaId } from '@/lib/analytics';
import { Analytics } from '@/components/site/Analytics';
import '@/extensions/blocks';

export const revalidate = 300;
export async function generateMetadata(): Promise<Metadata> {
  const s = await loadSettings();
  return { metadataBase: new URL(siteUrl()), ...buildMetadata(s, { path: '/' }), title: { default: s.general.title, template: '%s' } };
}
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await loadSettings();
  const [d, code] = await Promise.all([getShellData(s), globalCode()]);
  return (
    <html lang={s.general.language || 'en'} dir={textDir(s.general.language)} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <ThemeStyle s={s} />
        <ThemeFonts s={s} />
        {code.head}
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: FD_GLOBAL }} />
        {code.bodyStart}
        <SiteShell s={s} d={d}>{children}</SiteShell>
        {code.footer}
        {gaId(s.analytics.gaId) ? <Analytics id={gaId(s.analytics.gaId)} ask={s.analytics.askConsent} lang={s.general.language} /> : null}
      </body>
    </html>
  );
}
