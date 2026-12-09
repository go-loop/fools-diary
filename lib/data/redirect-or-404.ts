import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { findRedirect } from './public';

/** Call instead of notFound(): honours the redirect manager first. */
export async function redirectOr404(path: string): Promise<never> {
  const r = await findRedirect(path);
  if (r) { if (r.permanent) permanentRedirect(r.to); redirect(r.to); }
  notFound();
}
