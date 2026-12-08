import Link from 'next/link';
import React from 'react';
import type { MenuItem, SiteSettings, Widget } from '@/lib/types';
import type { ShellData } from '@/lib/data/public';
import { sanitizeInline } from '@/lib/richtext';
import { buildRenderCtx } from '@/lib/render-ctx';
import { expandReusable } from '@/lib/blocks/utils';
import { themeToCss, themeFontStacks } from '@/lib/theme';
import { fontsHref } from '@/lib/fonts';
import { cn } from '@/lib/utils';
import { Blocks } from '../render/BlockRenderer';
import { HeaderNav, RouteEvents, ThemeToggle } from './Client';
import { SubscribeForm } from './Engage';
import { strings } from '@/lib/i18n';

export const ThemeStyle = ({ s }: { s: SiteSettings }) => <style id="fd-theme" dangerouslySetInnerHTML={{ __html: themeToCss(s.theme) }} />;
export const ThemeFonts = ({ s }: { s: SiteSettings }) => {
  const href = fontsHref(themeFontStacks(s.theme));
  return href ? <><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link id="fd-fonts" rel="stylesheet" href={href} /></> : null;
};
const NavLink = ({ it }: { it: MenuItem }) => (/^\//.test(it.href) ? <Link href={it.href}>{it.label}</Link> : <a href={it.href} {...(it.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{it.label}</a>);

export function WidgetView({ w, s, d }: { w: Widget; s: SiteSettings; d: ShellData }) {
  const t = strings(s.general.language);
  const body = (() => {
    switch (w.type) {
      case 'text': return <div className="w-text" dangerouslySetInnerHTML={{ __html: sanitizeInline(w.html || '') }} />;
      case 'menu': return <ul className="w-list">{(s.nav[w.menu || 'footer'] || []).filter((i) => s.newsletter.enabled || i.href !== '/subscribe').map((i) => <li key={i.id}><NavLink it={i} /></li>)}</ul>;
      case 'recent': return <ul className="w-list">{d.recent.slice(0, w.count || 5).map((p) => <li key={p.id}><Link href={`/posts/${p.slug}`}>{p.title}</Link></li>)}</ul>;
      case 'categories': return <ul className="w-list">{d.categories.slice(0, w.count || 10).map((c) => <li key={c.id}><Link href={`/category/${c.slug}`}>{c.name}</Link></li>)}</ul>;
      case 'tags': return <ul className="w-chips">{d.tags.slice(0, w.count || 20).map((t) => <li key={t.id}><Link href={`/tag/${t.slug}`}>{t.name}</Link></li>)}</ul>;
      case 'search': return <form role="search" action="/search" className="w-search"><label className="sr-only" htmlFor={`ws-${w.id}`}>{t.search}</label><input id={`ws-${w.id}`} name="q" type="search" placeholder={t.searchSite} /><button className="btn" type="submit">{t.search}</button></form>;
      case 'subscribe': return s.newsletter.enabled ? <SubscribeForm lang={s.general.language} blurb={s.newsletter.blurb} id={`sub-${w.id}`} /> : null;
      case 'reusable': {
        const r = d.reusable[w.ref || '']; if (!r) return null;
        const blocks = expandReusable(r.blocks, d.reusable);
        return <div className="prose"><Blocks blocks={blocks} ctx={buildRenderCtx(s, blocks)} /></div>;
      }
    }
    return null;
  })();
  return body ? <section className={cn('widget', `widget-${w.type}`)}>{w.title ? <h2 className="widget-title">{w.title}</h2> : null}{body}</section> : null;
}

function SiteHeader({ s }: { s: SiteSettings }) {
  const h = s.header, g = s.general;
  return (
    <header className={cn('site-header', `hdr-${h.layout}`, `hdr-${h.style}`, h.sticky && 'is-sticky')}>
      <div className="wrap hdr-inner">
        <Link href="/" className="brand" rel="home">
          {g.logoUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img className="brand-logo" src={g.logoUrl} alt={g.title} height={36} /> : <span className="brand-name">{g.title}</span>}
          {h.showTagline && g.tagline ? <span className="brand-tag">{g.tagline}</span> : null}
        </Link>
        <HeaderNav items={s.nav.primary} />
        <div className="hdr-actions">
          {h.showSearch ? <form role="search" action="/search" className="hdr-search"><label className="sr-only" htmlFor="hdr-q">{strings(g.language).search}</label><input id="hdr-q" name="q" type="search" placeholder={strings(g.language).search} /></form> : null}
          {h.ctaLabel && h.ctaUrl ? <a className="btn btn-primary" href={h.ctaUrl}>{h.ctaLabel}</a> : null}
          {h.showThemeToggle ? <ThemeToggle defaultMode={s.theme.mode} /> : null}
        </div>
      </div>
    </header>
  );
}
function SiteFooter({ s, d }: { s: SiteSettings; d: ShellData }) {
  const f = s.footer;
  return (
    <footer className={cn('site-footer', `ftr-${f.layout}`)}>
      {f.layout !== 'minimal' && f.columns.length ? (
        <div className="wrap fcols" style={{ gridTemplateColumns: f.layout === 'centered' ? undefined : `repeat(${f.columns.length}, minmax(0, 1fr))` }}>
          {f.columns.map((c) => <div className="fcol" key={c.id}>{c.title ? <h2 className="fcol-title">{c.title}</h2> : null}{c.widgets.map((w) => <WidgetView key={w.id} w={w} s={s} d={d} />)}</div>)}
        </div>
      ) : null}
      <div className="wrap fbar">
        <p dangerouslySetInnerHTML={{ __html: sanitizeInline(s.general.footerText) }} />
        {s.general.socials.length ? <ul className="socials">{s.general.socials.map((x) => <li key={x.id}><a href={x.url} rel="me noopener noreferrer" target="_blank">{x.label}</a></li>)}</ul> : null}
        {f.showCredit ? <p className="credit">Made with Next.js and Firebase.</p> : null}
      </div>
    </footer>
  );
}
export function SiteShell({ s, d, children }: { s: SiteSettings; d: ShellData; children: React.ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader s={s} />
      <main id="main" className="site-main" tabIndex={-1}>{children}</main>
      <SiteFooter s={s} d={d} />
      <RouteEvents />
    </>
  );
}
export function SidebarWidgets({ s, d }: { s: SiteSettings; d: ShellData }) {
  return <aside className="sidebar" aria-label="Sidebar">{s.sidebar.widgets.map((w) => <WidgetView key={w.id} w={w} s={s} d={d} />)}</aside>;
}
/** Wraps list-type pages with the optional sidebar chosen in the theme layout settings. */
export function ListFrame({ s, d, children }: { s: SiteSettings; d: ShellData; children: React.ReactNode }) {
  const pos = s.theme.layout.sidebar;
  if (pos === 'none' || !s.sidebar.widgets.length) return <div className="wrap list-frame">{children}</div>;
  return <div className={cn('wrap list-frame has-sidebar', `side-${pos}`)}><div className="list-main">{children}</div><SidebarWidgets s={s} d={d} /></div>;
}
