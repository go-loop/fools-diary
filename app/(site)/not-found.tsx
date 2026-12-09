import Link from 'next/link';
import { loadSettings } from '@/lib/data/public';
import { strings } from '@/lib/i18n';

export default async function NotFound() {
  const t = strings((await loadSettings()).general.language);
  return <div className="wrap list-frame"><header className="list-head"><h1>{t.notFound}</h1><p>{t.notFoundText} <Link href="/">{t.back}</Link> · <Link href="/search">{t.search}</Link></p></header></div>;
}
