import type { Metadata } from 'next';
import 'katex/dist/katex.min.css';
import '@/styles/admin.css';
import { Providers } from '@/components/admin/Providers';

export const metadata: Metadata = { title: 'Dashboard — The Fools’ Diary', robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="admin"><Providers>{children}</Providers></body></html>;
}
