import { revalidatePath, revalidateTag } from 'next/cache';
import { fail, requireRole } from '@/lib/firebase/server-auth';

export const dynamic = 'force-dynamic';
const TAG = /^(posts|settings|terms|code|redirects|profiles|post:[\w-]{1,100})$/;
export async function POST(req: Request) {
  try {
    await requireRole(req, ['admin', 'editor', 'author']);
    const { tags = [], paths = [] } = await req.json();
    (tags as string[]).slice(0, 20).filter((t) => TAG.test(t)).forEach((t) => revalidateTag(t, { expire: 0 }));
    (paths as string[]).slice(0, 20).filter((p) => typeof p === 'string' && p.startsWith('/') && p.length < 200).forEach((p) => revalidatePath(p));
    if ((tags as string[]).includes('settings')) revalidatePath('/', 'layout');
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
