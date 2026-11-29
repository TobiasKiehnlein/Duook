import type { Category } from './icons/names';

/** The categories the app knows by itself: a hue, a name in both languages, and the Mealie label names they correspond to. */
export const CATEGORIES: Record<Category, { hue: number; de: string; en: string; labels: string[] }> = {
  produce: { hue: 148, de: 'Obst und Gemüse', en: 'Produce', labels: ['obst & gemüse', 'obst und gemüse', 'gemüse', 'obst', 'produce', 'fresh produce', 'fruits', 'vegetables'] },
  dairy: { hue: 252, de: 'Milchprodukte', en: 'Dairy', labels: ['milchprodukte', 'dairy', 'dairy products'] },
  bakery: { hue: 72, de: 'Backwaren', en: 'Bakery', labels: ['backwaren', 'konditorwaren', 'bakery', 'baked goods'] },
  grains: { hue: 98, de: 'Getreide', en: 'Grains', labels: ['getreide', 'grains'] },
  condiments: { hue: 48, de: 'Würzmittel', en: 'Condiments', labels: ['würzmittel', 'condiments'] },
  spices: { hue: 122, de: 'Gewürze', en: 'Spices', labels: ['gewürze', 'spices'] },
  canned: { hue: 32, de: 'Konserven', en: 'Canned goods', labels: ['konserven', 'canned goods', 'canned'] },
  meat: { hue: 18, de: 'Fleisch', en: 'Meat', labels: ['fleisch', 'fleischprodukte', 'meat', 'meat products'] },
  fish: { hue: 232, de: 'Fisch', en: 'Fish', labels: ['meeresfrüchte', 'fisch', 'seafood', 'fish'] },
  drinks: { hue: 205, de: 'Getränke', en: 'Drinks', labels: ['getränke', 'beverages', 'drinks'] },
  alcohol: { hue: 292, de: 'Alkohol', en: 'Alcohol', labels: ['alkohol', 'alcohol'] },
  sweets: { hue: 348, de: 'Süßwaren', en: 'Sweets', labels: ['süßwaren', 'sweets', 'candy'] },
  snacks: { hue: 62, de: 'Snacks', en: 'Snacks', labels: ['snacks'] },
  frozen: { hue: 218, de: 'Tiefkühlware', en: 'Frozen', labels: ['tiefkühlware', 'frozen', 'frozen foods'] },
  household: { hue: 318, de: 'Haushalt', en: 'Household', labels: ['haushalt', 'household'] },
};

const byLabelName = new Map<string, Category>();
for (const [key, c] of Object.entries(CATEGORIES)) for (const name of c.labels) byLabelName.set(name, key as Category);

/** OKLCH hue of a hex colour, or null when the colour is too grey to have one. */
export function hueOfHex(hex: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const [r, g, b] = [0, 2, 4].map(i => {
    const v = parseInt(m[1]!.slice(i, i + 2), 16) / 255;
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const mm = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * mm + .4505937099 * s;
  const bb = .0259040371 * l + .7827717662 * mm - .808675766 * s;
  if (Math.hypot(a, bb) < .03) return null;
  return Math.round((Math.atan2(bb, a) * 180 / Math.PI + 360) % 360);
}

/**
 * Hue for a Mealie label. Mealie's own colour wins when it has one; labels left at the default grey
 * get the app's hue for that category, and unknown names a stable hue derived from the name.
 */
export function hueOfLabel(label: { name: string; color?: string | null }): number {
  const own = label.color ? hueOfHex(label.color) : null;
  if (own !== null) return own;
  const known = byLabelName.get(label.name.trim().toLowerCase());
  if (known) return CATEGORIES[known].hue;
  let hash = 0;
  for (const ch of label.name) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return hash;
}

export const categoryOfLabelName = (name: string) => byLabelName.get(name.trim().toLowerCase());
