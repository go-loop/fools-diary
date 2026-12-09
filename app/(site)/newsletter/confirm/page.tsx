import type { Metadata } from 'next';
import { loadSettings } from '@/lib/data/public';
import { NewsletterAction } from '@/components/site/Engage';
import { strings } from '@/lib/i18n';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Confirm', robots: { index: false, follow: false } };
export default async function Confirm() {
  const s = await loadSettings();
  return (
    <div className="wrap list-frame">
      <header className="list-head"><h1>{strings(s.general.language).confirmTitle}</h1></header>
      <NewsletterAction action="confirm" lang={s.general.language} />
    </div>
  );
}
