'use client';
import '@/extensions/blocks';
import '@/extensions/editors';
import { AuthProvider } from './AuthProvider';
import { DialogProvider } from './ui';
import { MediaHost } from './MediaHost';
import { SiteProvider } from './SiteProvider';
import { AdminShell } from './AdminShell';

export function Providers({ children, bare }: { children: React.ReactNode; bare?: boolean }) {
  return <AuthProvider><DialogProvider><MediaHost><SiteProvider>{bare ? children : <AdminShell>{children}</AdminShell>}</SiteProvider></MediaHost></DialogProvider></AuthProvider>;
}
