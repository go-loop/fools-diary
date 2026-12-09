import { createHash, randomBytes } from 'node:crypto';
import { HttpError } from '../firebase/server-auth';

/**
 * Image storage on Cloudinary's free plan (no credit card). The browser uploads straight to Cloudinary with a
 * signature made here, so the API secret never leaves the server and files never pass through our own server.
 */
export const IMAGE_FORMATS = 'jpg,jpeg,png,webp,gif,avif';
export const ADMIN_FORMATS = IMAGE_FORMATS + ',svg,pdf';
export const IMAGE_TYPES = /^image\/(png|jpe?g|webp|gif|avif)$/;
export const ADMIN_TYPES = /^(image\/svg\+xml|application\/pdf)$/;
export const MAX_BYTES = 10 * 1024 * 1024; // Cloudinary's free plan limit per file

export function cloudinaryConfig() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME, key = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) throw new HttpError(503, 'Image storage is not set up yet. Add the three CLOUDINARY_ settings on the server (see SETUP.md).');
  return { cloud, key, secret };
}

/** Cloudinary's rule: sort the parameters, join as key=value with "&", append the API secret, SHA-1. */
export function signParams(params: Record<string, string | number>, secret: string) {
  const text = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  return createHash('sha1').update(text + secret).digest('hex');
}

const cleanName = (name: string) => name.replace(/\.[^.]+$/, '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'file';

/** Everything the browser needs for one direct upload. The folder, name and allowed formats are fixed by the signature. */
export function signUpload(fileName: string, admin: boolean, now = new Date()) {
  const { cloud, key, secret } = cloudinaryConfig();
  const publicId = `media/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${cleanName(fileName)}-${randomBytes(3).toString('hex')}`;
  const params = { allowed_formats: admin ? ADMIN_FORMATS : IMAGE_FORMATS, public_id: publicId, timestamp: Math.floor(now.getTime() / 1000) };
  return { uploadUrl: `https://api.cloudinary.com/v1_1/${cloud}/image/upload`, apiKey: key, signature: signParams(params, secret), ...params };
}

/** Removes a file and clears it from Cloudinary's CDN. A file that is already gone counts as success. */
export async function destroyAsset(publicId: string) {
  const { cloud, key, secret } = cloudinaryConfig();
  const params = { invalidate: 'true', public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
  const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: key, signature: signParams(params, secret) });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`, { method: 'POST', body });
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(502, j?.error?.message || 'Image storage refused to delete that file.');
}
