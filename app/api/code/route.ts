import { parse } from 'acorn';
import { revalidatePath, revalidateTag } from 'next/cache';
import { adminDb } from '@/lib/firebase/admin';
import { HttpError, fail, requireRole } from '@/lib/firebase/server-auth';
import { MAX_CODE_BYTES, scanSecrets } from '@/lib/code';
import { uid } from '@/lib/utils';

export const dynamic = 'force-dynamic';
const TYPES = ['css', 'js', 'html'], LOCS = ['head', 'body-start', 'footer', 'inline'], SCOPES = ['global', 'posts', 'pages', 'post', 'category', 'tag', 'path'];

function validate(type: string, code: string) {
  if (Buffer.byteLength(code) > MAX_CODE_BYTES) throw new HttpError(422, `Code is larger than ${MAX_CODE_BYTES / 1024} KB.`);
  const secrets = scanSecrets(code);
  if (secrets.length) throw new HttpError(422, `This code appears to contain ${secrets.join(', ')}. Custom code is public — never put credentials in it. Publishing blocked.`);
  if (type === 'js') {
    try { parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }); }
    catch (e: any) { throw new HttpError(422, `JavaScript syntax error at line ${e.loc?.line}, column ${(e.loc?.column ?? 0) + 1}: ${String(e.message).replace(/\s*\(\d+:\d+\)$/, '')}`); }
  }
  if (type === 'css') {
    const o = (code.match(/\{/g) || []).length, c = (code.match(/\}/g) || []).length;
    if (o !== c) throw new HttpError(422, `CSS has unbalanced braces (${o} “{” vs ${c} “}”).`);
  }
}
const cleanMeta = (m: any) => {
  const loc = LOCS.includes(m?.location) ? m.location : 'footer';
  const kind = SCOPES.includes(m?.scope?.kind) ? m.scope.kind : 'global';
  return { location: loc, scope: { kind, value: String(m?.scope?.value || '').slice(0, 200) }, priority: Number.isFinite(+m?.priority) ? Math.round(+m.priority) : 10 };
};
const bust = () => { revalidateTag('code', { expire: 0 }); revalidatePath('/', 'layout'); };

/** All custom-code writes happen here: admin-only, validated, versioned, and cache-revalidated. */
export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ['admin']);
    const b = await req.json(), db = adminDb(), now = Date.now();
    const ref = (id: string) => db.collection('customCode').doc(id);
    const load = async (id: string) => { const s = await ref(id).get(); if (!s.exists) throw new HttpError(404, 'Entry not found.'); return s.data() as any; };

    if (b.action === 'save') { // working copy only — never changes what visitors see
      const id = b.id || uid(12), meta = cleanMeta(b.meta), code = String(b.draft ?? '');
      if (Buffer.byteLength(code) > MAX_CODE_BYTES) throw new HttpError(422, 'Draft is too large.');
      const cur = b.id ? await ref(id).get() : null;
      if (cur?.exists) await ref(id).update({ name: String(b.name || 'Untitled').slice(0, 120), draft: code, draftMeta: meta, draftAt: now, draftBy: me.uid });
      else {
        if (!TYPES.includes(b.type)) throw new HttpError(400, 'Choose CSS, JavaScript or HTML.');
        await ref(id).set({ name: String(b.name || 'Untitled').slice(0, 120), type: b.type, ...meta, enabled: false, content: '', draft: code, draftMeta: meta, version: 0, updatedAt: now, draftAt: now, draftBy: me.uid });
      }
      return Response.json({ id });
    }
    if (b.action === 'publish' || b.action === 'rollback') {
      const cur = await load(b.id);
      let code: string, meta: any, note: string;
      if (b.action === 'rollback') {
        const v = await ref(b.id).collection('versions').doc(String(b.versionId)).get();
        if (!v.exists) throw new HttpError(404, 'Version not found.');
        code = v.data()!.content; meta = cur.draftMeta || cleanMeta(cur); note = `Rolled back to version ${v.data()!.version}`;
      } else { code = cur.draft ?? cur.content ?? ''; meta = cleanMeta(cur.draftMeta || cur); note = String(b.note || '').slice(0, 200); }
      validate(cur.type, code);
      const version = (cur.version || 0) + 1;
      const batch = db.batch();
      batch.update(ref(b.id), { content: code, ...meta, draft: null, draftMeta: null, version, updatedAt: now, publishedAt: now, updatedBy: me.uid });
      batch.set(ref(b.id).collection('versions').doc(String(version)), { content: code, note, by: me.uid, at: now, version, meta });
      await batch.commit(); bust();
      return Response.json({ ok: true, version });
    }
    if (b.action === 'toggle') { await load(b.id); await ref(b.id).update({ enabled: !!b.enabled, updatedAt: now, updatedBy: me.uid }); bust(); return Response.json({ ok: true }); }
    if (b.action === 'discard') { await load(b.id); await ref(b.id).update({ draft: null, draftMeta: null }); return Response.json({ ok: true }); }
    if (b.action === 'delete') {
      await load(b.id);
      const vs = await ref(b.id).collection('versions').get();
      const batch = db.batch(); vs.docs.forEach((d) => batch.delete(d.ref)); batch.delete(ref(b.id)); await batch.commit(); bust();
      return Response.json({ ok: true });
    }
    throw new HttpError(400, 'Unknown action.');
  } catch (e) { return fail(e); }
}
