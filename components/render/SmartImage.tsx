// Images live on Cloudinary, which resizes them and picks AVIF/WebP per browser from the URL itself.
// SVG and GIF are left untouched (GIFs would lose their animation). Any other URL is shown as it is.
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+)$/;
const WIDTHS = [480, 800, 1200, 1600, 2400];

/** Cloudinary URL of `src` scaled down to at most `w` pixels wide (never enlarged). */
export const resized = (src: string, w: number) => {
  const m = CLOUDINARY.exec(src);
  return m && !/\.(svg|gif)(\?|$)/i.test(src) ? `${m[1]}f_auto,q_auto,c_limit,w_${w}/${m[2]}` : null;
};

interface Props { src?: string; alt?: string; width?: number; height?: number; priority?: boolean; sizes?: string; className?: string }
export function SmartImage({ src, alt, width, height, priority, sizes, className }: Props) {
  if (!src) return null;
  const style = { height: 'auto', maxWidth: '100%' } as const;
  const steps = WIDTHS.filter((w) => !width || w <= width);
  const srcSet = resized(src, 1200) ? (steps.length ? steps : [width!]).map((w) => `${resized(src, w)} ${w}w`).join(', ') : undefined;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={resized(src, Math.min(width || 1200, 1200)) || src} srcSet={srcSet} sizes={srcSet ? sizes || '(max-width: 800px) 100vw, 760px' : undefined} alt={alt || ''} width={width || undefined} height={height || undefined} loading={priority ? 'eager' : 'lazy'} decoding="async" className={className} style={style} />;
}
