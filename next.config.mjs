/** @type {import('next').NextConfig} */
const security = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Set to false once `npm run typecheck` is clean in your environment.
  typescript: { ignoreBuildErrors: true },
  serverExternalPackages: ['firebase-admin'],
  // Images are resized by Cloudinary (see components/render/SmartImage.tsx), so Next's own image optimizer,
  // which has a small monthly cap on free hosting, is switched off.
  images: { unoptimized: true },
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/admin/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/preview/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};
export default nextConfig;
