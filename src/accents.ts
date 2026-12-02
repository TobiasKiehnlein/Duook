// The accent colours offered in the settings, and the page's base colour that follows from an accent.

export const PRESETS = [['Mealie-Orange', '#E58325'], ['Violett', '#6A4CF0'], ['Petrol', '#0A7C7E'], ['Wald', '#3C9A5F'], ['Ozean', '#2F6FE4'], ['Graphit', '#46506A']] as const;

/** Lightness and chroma of --app-base in styles/tokens.css; a test keeps the two in step. */
export const BASE = { light: [.97, .016], dark: [.165, .024] } as const;

const toLinear = (v: number) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);

/** A hex colour in OKLCH: lightness (0 to 1), chroma, hue in degrees. */
export function toOklch(hex: string): [light: number, chroma: number, hue: number] {
  const [r, g, b] = [1, 3, 5].map(i => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}

/** OKLCH as linear red, green, blue; outside 0 to 1 where a screen cannot show the colour. */
function linear(L: number, C: number, hue: number): number[] {
  const A = C * Math.cos(hue * Math.PI / 180), B = C * Math.sin(hue * Math.PI / 180);
  const l3 = (L + .3963377774 * A + .2158037573 * B) ** 3, m3 = (L - .1055613458 * A - .0638541728 * B) ** 3, s3 = (L - .0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l3 - 3.3077115913 * m3 + .2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - .3413193965 * s3,
    -.0041960863 * l3 - .7034186147 * m3 + 1.707614701 * s3,
  ];
}

/** The strongest chroma a screen (sRGB) can show at this lightness and hue. */
export function maxChroma(L: number, hue: number): number {
  let low = 0, high = .4;
  for (let i = 0; i < 16; i++) {
    const mid = (low + high) / 2;
    if (linear(L, mid, hue).every(v => v > -1e-4 && v < 1 + 1e-4)) low = mid; else high = mid;
  }
  return low;
}

/** OKLCH as plain hex. A colour too strong for the screen keeps lightness and hue and loses chroma until it fits. */
export const fromOklch = (L: number, C: number, hue: number): string =>
  '#' + linear(L, Math.min(C, maxChroma(L, hue)), hue).map(v => Math.round(Math.min(1, Math.max(0, toGamma(v))) * 255).toString(16).padStart(2, '0')).join('');

/**
 * The page's base colour for an accent as plain hex: what CSS computes for `oklch(from accent L C h)`.
 * Needed outside CSS for the manifests (vite.config.ts), which tell Android the colour of the bar below the app.
 */
export function baseColor(accent: string, dark: boolean): string {
  const [light, chroma] = BASE[dark ? 'dark' : 'light'];
  return fromOklch(light, chroma, toOklch(accent)[2]);
}

/**
 * Which manifest the page links. Android paints the bar below an installed app in the manifest's theme
 * colour and has no other source for it. Left to follow the device, the manifest names no colour and the
 * bar follows the phone; with a fixed light or dark appearance the manifest carries that appearance's colour.
 * Chrome takes a changed manifest over at its next update check (at most daily) or on reinstalling.
 */
export function manifestFor(appearance: 'system' | 'light' | 'dark', accent: string): string {
  if (appearance === 'system') return '/manifest.webmanifest';
  const preset = PRESETS.some(([, color]) => color.toLowerCase() === accent.toLowerCase());
  return `/manifest-${appearance}${preset ? `-${accent.slice(1).toLowerCase()}` : ''}.webmanifest`;
}
