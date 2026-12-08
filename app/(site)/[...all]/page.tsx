import { redirectOr404 } from '@/lib/data/redirect-or-404';

const dec = (s: string) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
export default async function CatchAll({ params }: { params: Promise<{ all: string[] }> }) {
  return redirectOr404('/' + (await params).all.map(dec).join('/'));
}
