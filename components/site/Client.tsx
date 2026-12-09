'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import type { MenuItem } from '@/lib/types';

export function ThemeToggle({ defaultMode }: { defaultMode: 'light' | 'dark' | 'auto' }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const cur = document.documentElement.getAttribute('data-theme');
    setDark(cur ? cur === 'dark' : defaultMode === 'dark' || (defaultMode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches));
  }, [defaultMode]);
  const toggle = () => {
    const n = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', n);
    try { localStorage.setItem('fd-theme', n); } catch (e) { /* private mode */ }
    setDark(!dark);
  };
  return <button type="button" className="icon-btn" onClick={toggle} aria-pressed={dark} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>;
}

const A = ({ it, onClick }: { it: MenuItem; onClick?: () => void }) =>
  /^\//.test(it.href) ? <Link href={it.href} onClick={onClick}>{it.label}</Link> : <a href={it.href} {...(it.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{it.label}</a>;

export function HeaderNav({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false), [sub, setSub] = useState<string | null>(null), path = usePathname();
  useEffect(() => { setOpen(false); setSub(null); }, [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && (setOpen(false), setSub(null)); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return (
    <>
      <button type="button" className="icon-btn nav-toggle" aria-expanded={open} aria-controls="primary-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
      <nav id="primary-nav" className={open ? 'primary-nav open' : 'primary-nav'} aria-label="Primary">
        <ul>
          {items.map((it) => (
            <li key={it.id} className={it.children?.length ? 'has-sub' : undefined}>
              <span className="nav-row"><span aria-current={path === it.href ? 'page' : undefined}><A it={it} /></span>
                {it.children?.length ? <button type="button" className="sub-toggle" aria-expanded={sub === it.id} aria-label={`${it.label} submenu`} onClick={() => setSub(sub === it.id ? null : it.id)}><ChevronDown size={14} /></button> : null}</span>
              {it.children?.length ? <ul className={sub === it.id ? 'sub open' : 'sub'}>{it.children.map((c) => <li key={c.id}><A it={c} /></li>)}</ul> : null}
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
export function RouteEvents() {
  const path = usePathname();
  useEffect(() => { window.dispatchEvent(new CustomEvent('fd:pageview', { detail: { path } })); }, [path]);
  return null;
}
