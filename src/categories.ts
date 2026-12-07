import { fromOklch, maxChroma, toOklch } from './accents';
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
  const [, chroma, hue] = toOklch(`#${m[1]}`);
  return chroma < .03 ? null : Math.round(hue) % 360;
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

/** The colour a new category of this name gets in Mealie: the hue the app shows the name in, medium light and fairly strong. */
export const colorForName = (name: string) => { const hue = hueOfLabel({ name }); return fromOklch(.7, .8 * maxChroma(.7, hue), hue); };
