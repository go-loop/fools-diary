import { App, applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

/** Server-only. Reads the service-account JSON from FIREBASE_SERVICE_ACCOUNT (Vercel, Render, local dev, anywhere). */
export function adminApp(): App {
  if (getApps().length) return getApps()[0];
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  return initializeApp({
    credential: json ? cert(JSON.parse(json)) : applicationDefault(),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });
}
let db: Firestore | null = null;
export function adminDb() {
  if (!db) { db = getFirestore(adminApp()); try { db.settings({ ignoreUndefinedProperties: true }); } catch (e) { /* already configured */ } }
  return db;
}
export const adminAuth = () => getAuth(adminApp());
