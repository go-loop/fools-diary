import type { Metadata } from 'next';
import { loadSettings } from '@/lib/data/public';
import { NewsletterAction } from '@/components/site/Engage';
import { strings } from '@/lib/i18n';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false, follow: false } };
export default async function Unsubscribe() {
  const s = await loadSettings();
  return (
    <div className="wrap list-frame">
      <header className="list-head"><h1>{strings(s.general.language).unsubTitle}</h1></header>
      <NewsletterAction action="unsubscribe" lang={s.general.language} />
    </div>
  );
}
