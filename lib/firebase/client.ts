import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Public web config (safe to ship to browsers). Admin credentials never appear in client code.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
// Lazy getters: nothing touches Firebase during server prerendering.
export const fbApp = () => (getApps().length ? getApp() : initializeApp(config));
export const fbAuth = () => getAuth(fbApp());
export const fbDb = () => getFirestore(fbApp());
export const fbStorage = () => getStorage(fbApp());

/** Authenticated call to our own API routes (Admin SDK on the server verifies the ID token and role). */
export async function api<T = any>(path: string, body?: any, method = 'POST'): Promise<T> {
  const token = await fbAuth().currentUser?.getIdToken();
  const res = await fetch(path, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || res.statusText);
  return j;
}
/** Tells the public site to refresh cached pages after content/settings change. Best-effort. */
export const revalidate = (tags: string[], paths: string[] = []) => api('/api/revalidate', { tags, paths }).catch(() => null);
