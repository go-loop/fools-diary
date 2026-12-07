import { revalidatePath, revalidateTag } from 'next/cache';
import { promoteDue } from '@/lib/data/public';

export const dynamic = 'force-dynamic';
/** Optional: point Cloud Scheduler here every minute for exact-time publishing. Header: Authorization: Bearer $CRON_SECRET */
async function run(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const n = await promoteDue();
  if (n) { revalidateTag('posts'); revalidatePath('/'); }
  return Response.json({ published: n });
}
export { run as GET, run as POST };
