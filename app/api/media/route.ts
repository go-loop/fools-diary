import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail, requireRole } from '@/lib/firebase/server-auth';
import { readJson, validId } from '@/lib/server/http';
import { ADMIN_TYPES, IMAGE_TYPES, MAX_BYTES, cloudinaryConfig, destroyAsset, signUpload } from '@/lib/server/cloudinary';
import type { Media } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * action "sign":   returns a short-lived signed upload for one file (what Firebase Storage rules used to enforce).
 * action "delete": removes the file from Cloudinary and its record from the media library.
 */
export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ['admin', 'editor', 'author']);
    const b = await readJson(req);

    if (b.action === 'sign') {
      const type = String(b.contentType || ''), size = Number(b.size) || 0;
      if (!IMAGE_TYPES.test(type) && !(me.role === 'admin' && ADMIN_TYPES.test(type))) throw new HttpError(400, 'That file type is not allowed.');
      if (size > MAX_BYTES) throw new HttpError(400, 'Files can be at most 10 MB.');
      return Response.json(signUpload(String(b.name || 'file'), me.role === 'admin'));
    }

    if (b.action === 'delete') {
      if (!validId(b.id)) throw new HttpError(400, 'Unknown file.');
      const ref = adminDb().collection('media').doc(b.id), snap = await ref.get();
      if (!snap.exists) return Response.json({ ok: true });
      const m = snap.data() as Media;
      if (me.role === 'author' && m.uploadedBy !== me.uid) throw new HttpError(403, 'You can only delete files you uploaded.');
      // Only ever delete something that really lives in our Cloudinary account.
      const { cloud } = cloudinaryConfig();
      if (m.path && m.url?.startsWith(`https://res.cloudinary.com/${cloud}/`) && m.url.includes(m.path)) await destroyAsset(m.path);
      await ref.delete();
      return Response.json({ ok: true });
    }
    throw new HttpError(400, 'Unknown action.');
  } catch (e) { return fail(e); }
}
