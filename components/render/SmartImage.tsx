import Image from 'next/image';

const OPTIMIZABLE = /^https:\/\/(firebasestorage|storage)\.googleapis\.com\//;
interface Props { src?: string; alt?: string; width?: number; height?: number; priority?: boolean; sizes?: string; className?: string }
/** Uses next/image (responsive, AVIF/WebP) for Firebase Storage URLs with known size; plain lazy <img> otherwise. */
export function SmartImage({ src, alt, width, height, priority, sizes, className }: Props) {
  if (!src) return null;
  const style = { height: 'auto', maxWidth: '100%' } as const;
  if (OPTIMIZABLE.test(src) && width && height)
    return <Image src={src} alt={alt || ''} width={width} height={height} priority={priority} sizes={sizes || '(max-width: 800px) 100vw, 760px'} className={className} style={style} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt || ''} width={width || undefined} height={height || undefined} loading={priority ? 'eager' : 'lazy'} decoding="async" className={className} style={style} />;
}
