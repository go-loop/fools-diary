import type { Metadata } from 'next';
import 'katex/dist/katex.min.css';
import '@/styles/site.css';
import { Providers } from '@/components/admin/Providers';

export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } };
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><body><Providers bare>{children}</Providers></body></html>;
}
