import { loadSettings } from '@/lib/data/public';
import { buildMetadata } from '@/lib/seo';
import { SubscribeForm } from '@/components/site/Engage';
import { strings } from '@/lib/i18n';

export const revalidate = 300;
export async function generateMetadata() { const s = await loadSettings(); return buildMetadata(s, { title: strings(s.general.language).subscribe, path: '/subscribe' }); }
export default async function Subscribe() {
  const s = await loadSettings(), t = strings(s.general.language), n = s.newsletter;
  return (
    <div className="wrap list-frame">
      <header className="list-head"><h1>{n.enabled ? n.heading : t.subscribe}</h1><p>{n.enabled ? n.blurb : t.notOpen}</p></header>
      {n.enabled ? <SubscribeForm lang={s.general.language} id="sub-page" /> : null}
      <p><a href="/feed.xml">RSS</a></p>
    </div>
  );
}
