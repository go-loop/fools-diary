import { identicon } from '@/lib/avatar';

/** A generated, WordPress-style avatar. Decorative: the commenter's name is always shown next to it. */
export function Avatar({ seed, size = 40 }: { seed: string; size?: number }) {
  const { fg, bg, cells } = identicon(seed);
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 6 6" aria-hidden="true" focusable="false" style={{ borderRadius: '22%', flex: 'none', display: 'block' }}>
      <rect width="6" height="6" fill={bg} />
      {cells.flatMap((row, y) => row.map((on, x) => (on ? <rect key={`${x}${y}`} x={x + 0.5} y={y + 0.5} width="1" height="1" fill={fg} /> : null)))}
    </svg>
  );
}
