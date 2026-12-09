'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BarChart2, Braces, CornerUpRight, ExternalLink, Mail, MessageSquare, User, File, FileText, Image as ImageIcon, Layers, LayoutDashboard, LogOut, Menu, Palette, Settings, Sigma, Tags, Users, Wrench, X } from 'lucide-react';
import type { Role } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAuth } from './AuthProvider';
import { Spinner } from './ui';

const ALL: Role[] = ['admin', 'editor', 'author'], ED: Role[] = ['admin', 'editor'], AD: Role[] = ['admin'];
const NAV: ({ href: string; label: string; icon: any; roles: Role[] } | { sep: string })[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, roles: ALL }, { href: '/admin/posts', label: 'Posts', icon: FileText, roles: ALL }, { href: '/admin/pages', label: 'Pages', icon: File, roles: ED },
  { href: '/admin/comments', label: 'Comments', icon: MessageSquare, roles: ALL }, { href: '/admin/newsletter', label: 'Newsletter', icon: Mail, roles: AD }, { href: '/admin/insights', label: 'Insights', icon: BarChart2, roles: ALL },
  { href: '/admin/media', label: 'Media', icon: ImageIcon, roles: ALL }, { href: '/admin/taxonomy', label: 'Categories & tags', icon: Tags, roles: ALL }, { href: '/admin/reusable', label: 'Reusable blocks', icon: Layers, roles: ED },
  { sep: 'Design' }, { href: '/admin/appearance', label: 'Appearance', icon: Palette, roles: AD }, { href: '/admin/math', label: 'Mathematics', icon: Sigma, roles: AD }, { href: '/admin/code', label: 'Custom code', icon: Braces, roles: AD },
  { sep: 'Site' }, { href: '/admin/settings', label: 'Settings', icon: Settings, roles: AD }, { href: '/admin/users', label: 'Users', icon: Users, roles: AD }, { href: '/admin/redirects', label: 'Redirects', icon: CornerUpRight, roles: ED }, { href: '/admin/profile', label: 'Your profile', icon: User, roles: ALL }, { href: '/admin/tools', label: 'Tools', icon: Wrench, roles: AD },
];
const FULLSCREEN = /^\/admin\/(posts|pages|reusable|code)\/[^/]+$|^\/admin\/appearance$/;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, role, ready, logout } = useAuth(), path = usePathname() || '', router = useRouter(), [open, setOpen] = useState(false);
  const bare = path === '/admin/login';
  useEffect(() => { if (ready && !user && !bare) router.replace('/admin/login'); }, [ready, user, bare, router]);
  useEffect(() => setOpen(false), [path]);
  // Marks this browser as a writer's, so its visits are left out of the statistics.
  useEffect(() => { if (user) try { localStorage.setItem('fd-staff', '1'); } catch (e) { /* private mode */ } }, [user]);
  if (bare) return <>{children}</>;
  if (!ready || !user) return <div className="a-center"><Spinner /></div>;
  if (!role) return <div className="a-center"><div className="a-card narrow"><h1>No dashboard access</h1><p>You are signed in as {user.email}, but an administrator has not assigned you a role yet.</p><button className="a-btn" onClick={logout}>Sign out</button></div></div>;
  const allowed = NAV.filter((n) => 'sep' in n || n.roles.includes(role));
  const here = NAV.find((n) => 'href' in n && (n.href === '/admin' ? path === '/admin' : path.startsWith(n.href))) as any;
  if (here && !here.roles.includes(role)) return <div className="a-center"><div className="a-card narrow"><h1>Not permitted</h1><p>Your role ({role}) cannot open this area.</p><Link className="a-btn" href="/admin">Back to dashboard</Link></div></div>;
  if (FULLSCREEN.test(path)) return <>{children}</>;
  return (
    <div className="a-shell">
      <a className="a-skip" href="#a-main">Skip to content</a>
      <header className="a-topbar"><button className="a-icon" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button><strong>Fools’ Diary</strong></header>
      <nav className={cn('a-side', open && 'open')} aria-label="Dashboard">
        <Link href="/admin" className="a-brand"><span>∑</span> Fools’ Diary</Link>
        <ul>{allowed.map((n, i) => 'sep' in n ? <li key={i} className="a-sep">{n.sep}</li> : <li key={n.href}><Link href={n.href} aria-current={(n.href === '/admin' ? path === n.href : path.startsWith(n.href)) ? 'page' : undefined}><n.icon size={17} /> {n.label}</Link></li>)}</ul>
        <div className="a-side-foot"><a href="/" target="_blank" rel="noopener"><ExternalLink size={15} /> View site</a><button onClick={logout}><LogOut size={15} /> Sign out</button><small>{user.email} · {role}</small></div>
      </nav>
      <main id="a-main" className="a-main" tabIndex={-1}>{children}</main>
    </div>
  );
}
