/**
 * WordPress-style generated avatars ("identicons"): a symmetric 5×5 pattern and a colour, both derived from a seed.
 * The same seed always gives the same picture, so a returning commenter keeps their icon. Pure and dependency-free,
 * so it renders identically on the server and in the browser, and no outside service ever sees an email address.
 */
function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067); h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213); h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067); h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213); h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4; h2 ^= h1; h3 ^= h1; h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

export interface Identicon { fg: string; bg: string; cells: boolean[][] }
export function identicon(seed: string): Identicon {
  const [a, b, c, d] = cyrb128(String(seed || 'anonymous').trim().toLowerCase());
  const hue = a % 360;
  // 15 bits decide the left half and the centre column; the right half mirrors the left.
  const cells = Array.from({ length: 5 }, (_, y) => {
    const left = [0, 1, 2].map((x) => ((d >>> (y * 3 + x)) & 1) === 1);
    return [left[0], left[1], left[2], left[1], left[0]];
  });
  if (!cells.some((row) => row.some(Boolean))) cells[2][2] = true; // never a blank square
  return { fg: `hsl(${hue}, ${55 + (b % 20)}%, ${38 + (c % 12)}%)`, bg: `hsl(${hue}, 35%, 91%)`, cells };
}
