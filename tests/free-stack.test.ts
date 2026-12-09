// @ts-nocheck — tests for the free-plan pieces: comment avatars, Cloudinary signing, image resizing.
import test from 'node:test';
import assert from 'node:assert';
import { createHash } from 'node:crypto';
import { identicon } from '../lib/avatar';
import { avatarSeed } from '../lib/server/http';
import { signParams, signUpload } from '../lib/server/cloudinary';
import { resized } from '../components/render/SmartImage';

process.env.CLOUDINARY_CLOUD_NAME = 'democloud'; process.env.CLOUDINARY_API_KEY = '123'; process.env.CLOUDINARY_API_SECRET = 'shh';

test('avatar: same seed gives the same icon, case and spaces ignored', () => {
  assert.deepStrictEqual(identicon('Jane@Example.com '), identicon('jane@example.com'));
});
test('avatar: symmetric, never blank, and people look different', () => {
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const ic = identicon('person' + i);
    for (const row of ic.cells) { assert.strictEqual(row[0], row[4]); assert.strictEqual(row[1], row[3]); }
    assert.ok(ic.cells.some((r) => r.some(Boolean)));
    seen.add(JSON.stringify(ic));
  }
  assert.ok(seen.size > 480);
});
test('avatar seed: stable, case-insensitive, hides the email, changes with the salt', () => {
  const a = avatarSeed('Jane@Example.com');
  assert.strictEqual(a, avatarSeed(' jane@example.com '));
  assert.ok(!a.includes('jane'));
  process.env.AVATAR_SALT = 'other';
  assert.notStrictEqual(a, avatarSeed('jane@example.com'));
  delete process.env.AVATAR_SALT;
});
test('cloudinary: signature = sha1(sorted key=value pairs + secret)', () => {
  assert.strictEqual(signParams({ timestamp: 1315060510, public_id: 'sample_image' }, 'abcd'),
    createHash('sha1').update('public_id=sample_image&timestamp=1315060510abcd').digest('hex'));
  const s = signUpload('My Holiday Photo (1).JPG', false, new Date('2026-12-09T10:00:00Z'));
  assert.match(s.public_id, /^media\/2026\/12\/my-holiday-photo-1-[0-9a-f]{6}$/);
  assert.ok(!s.allowed_formats.includes('svg'));
  assert.ok(signUpload('a.svg', true).allowed_formats.includes('svg'));
  assert.strictEqual(s.signature, createHash('sha1').update(`allowed_formats=${s.allowed_formats}&public_id=${s.public_id}&timestamp=${s.timestamp}shh`).digest('hex'));
});
test('images: only untransformed Cloudinary photos are resized', () => {
  const u = 'https://res.cloudinary.com/democloud/image/upload/v1733/media/2026/12/a-1.jpg';
  assert.strictEqual(resized(u, 800), 'https://res.cloudinary.com/democloud/image/upload/f_auto,q_auto,c_limit,w_800/v1733/media/2026/12/a-1.jpg');
  assert.strictEqual(resized(u.replace('.jpg', '.gif'), 800), null);
  assert.strictEqual(resized(u.replace('.jpg', '.svg'), 800), null);
  assert.strictEqual(resized('https://example.com/x.jpg', 800), null);
});
