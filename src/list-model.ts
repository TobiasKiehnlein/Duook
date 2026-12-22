import type { components } from './api/schema';
import { CATEGORIES, categoryOfLabelName, hueOfLabel } from './categories';
import { lookup, normalize, type Category } from './icons/names';

export type Item = components['schemas']['ShoppingListItemOut-Output'];
export type List = components['schemas']['ShoppingListOut'];

/** What a tile or row shows. */
export interface Face {
  id: string;
  name: string;
  icon?: string;
  letter: string;
  hue: number | null;
  qty: string;
  note: string;
}
/** An entry of a list. */
export interface Entry extends Face { item: Item }
export interface Group { key: string; name: string; hue: number | null; entries: Entry[] }

export interface Format { decimal: ',' | '.'; language: 'de' | 'en' }

export function formatNumber(n: number, decimal: ',' | '.') {
  return String(Math.round(n * 100) / 100).replace('.', decimal);
}

/** The badge on a tile: "500 g", "1,5 kg", "2 P". Long unit names fall back to the abbreviation, then the first letter. */
export function badge(item: Item, decimal: ',' | '.') {
  const q = item.quantity ?? 0;
  if (q <= 0) return '';
  const unit = item.unit;
  if (!unit) return q === 1 ? '' : formatNumber(q, decimal); // a bare "1" says nothing
  const number = formatNumber(q, decimal);
  const full = (q > 1 && unit.pluralName) || unit.name;
  const short = unit.abbreviation || (`${number} ${full}`.length <= 7 ? full : full.slice(0, 1).toUpperCase());
  return `${number} ${short}`;
}

/**
 * An entry without a food is free text. Mealie has one text field for it, so name and description share
 * it the way they are typed: "YouCook, für Alex". Mealie then shows "3 YouCook, für Alex".
 */
export function splitText(text: string): { name: string; note: string } {
  const comma = text.indexOf(',');
  return comma < 0 ? { name: text.trim(), note: '' } : { name: text.slice(0, comma).trim(), note: text.slice(comma + 1).trim() };
}
export const joinText = (name: string, note: string) => (note.trim() ? `${name.trim()}, ${note.trim()}` : name.trim());

export function toEntry(item: Item, f: Format): Entry {
  const food = item.food;
  const text = splitText((item.note ?? '').trim() || item.display || '');
  // like Mealie: the plural unless it is exactly one. Mealie cannot tell "Fisch" from "Karotten", so an entry added
  // in the singular says so in its extras and keeps it at any quantity ("500 g Fisch").
  const one = (item.quantity ?? 0) === 1 || !!(item.extras as Record<string, string> | null | undefined)?.duook_singular;
  const name = food ? (!one && food.pluralName) || food.name : text.name;
  const known = lookup(food?.name ?? name);
  // an icon chosen by hand wins: on the food for everyone, on a text entry for that entry
  const icon = ((food ?? item).extras as Record<string, string> | null | undefined)?.duook_icon || known?.icon;
  const label = item.label ?? food?.label ?? null;
  const hue = label ? hueOfLabel(label) : known ? CATEGORIES[known.category].hue : null;
  return {
    id: item.id, name, icon: icon === 'letter' ? undefined : icon, letter: name.trim().charAt(0).toUpperCase() || '?', hue,
    qty: badge(item, f.decimal),
    note: food ? (item.note ?? '').trim() : text.note, item,
  };
}

/**
 * Open entries grouped by category. Order follows the list's label order in Mealie; categories the app
 * only guessed from the name come after those, and entries without any category last.
 */
export function groupOpen(list: List, f: Format): Group[] {
  const order = new Map(list.labelSettings.map((s, i) => [s.labelId, i]));
  // Several Mealie labels can stand for one category ("Obst & Gemüse", "Gemüse", "Obst"); the first name in the app's list wins.
  const labelByCategory = new Map<string, List['labelSettings'][number]['label']>();
  const rankIn = (cat: Category, name: string) => CATEGORIES[cat].labels.indexOf(name.trim().toLowerCase());
  for (const s of list.labelSettings) {
    const cat = categoryOfLabelName(s.label.name);
    if (!cat) continue;
    const current = labelByCategory.get(cat);
    if (!current || rankIn(cat, s.label.name) < rankIn(cat, current.name)) labelByCategory.set(cat, s.label);
  }
  const catchAll = list.labelSettings.map(s => s.label).find(l => ['sonstiges', 'other', 'andere', 'miscellaneous', 'misc'].includes(l.name.trim().toLowerCase()));
  const groups = new Map<string, Group & { rank: number }>();
  for (const item of list.listItems) {
    if (item.checked) continue;
    const entry = toEntry(item, f);
    const guess = lookup(item.food?.name ?? entry.name)?.category;
    // what has no category of its own joins Mealie's catch-all category, if the list has one, instead of forming a second "Sonstiges"
    const label = item.label ?? item.food?.label ?? (guess ? labelByCategory.get(guess) : catchAll) ?? null;
    let key: string, name: string, hue: number | null, rank: number;
    if (label) { key = `label:${label.id}`; name = label.name; hue = hueOfLabel(label); rank = order.get(label.id) ?? 1000; }
    else if (guess) { key = `cat:${guess}`; name = CATEGORIES[guess][f.language]; hue = CATEGORIES[guess].hue; rank = 1500; }
    else { key = 'none'; name = ''; hue = null; rank = 3000; }
    entry.hue = hue;
    const group = groups.get(key) ?? { key, name, hue, rank, entries: [] };
    group.entries.push(entry);
    groups.set(key, group);
  }
  const collate = new Intl.Collator(f.language);
  return [...groups.values()]
    .sort((a, b) => a.rank - b.rank || collate.compare(a.name, b.name))
    .map(({ rank: _rank, ...g }) => ({ ...g, entries: g.entries.sort((a, b) => collate.compare(a.name, b.name)) }));
}

/** Checked entries, most recently checked first, one per food or text. */
export function recent(list: List, f: Format): Entry[] {
  const keyOf = (i: Item) => i.foodId ?? splitText(i.note ?? '').name.toLowerCase();
  // what is on the list right now is not offered again below it
  const seen = new Set<string>(list.listItems.filter(i => !i.checked).map(keyOf));
  return list.listItems
    .filter(i => i.checked)
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    .map(i => toEntry(i, f))
    .filter(e => {
      const key = keyOf(e.item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export const openCount = (list: List) => list.listItems.filter(i => !i.checked).length;

// --- catalog -----------------------------------------------------------------------------------

type Food = components['schemas']['IngredientFoodOut-Output'];
export interface FoodFace extends Face { food: Food }
export interface FoodGroup { key: string; name: string; hue: number | null; foods: FoodFace[] }

export function foodFace(food: Food): FoodFace {
  const known = lookup(food.name);
  const icon = (food.extras as Record<string, string> | null | undefined)?.duook_icon || known?.icon;
  const hue = food.label ? hueOfLabel(food.label) : known ? CATEGORIES[known.category].hue : null;
  return { id: food.id, name: food.pluralName || food.name, icon, letter: food.name.charAt(0).toUpperCase(), hue, qty: '', note: '', food };
}

/** Mealie's foods by category: their label where they have one, otherwise the category guessed from the name. */
export function catalog(foods: Food[], language: 'de' | 'en'): FoodGroup[] {
  const groups = new Map<string, FoodGroup>();
  for (const food of foods) {
    const guess = lookup(food.name)?.category;
    const [key, name, hue] = food.label ? [`label-${food.label.id}`, food.label.name, hueOfLabel(food.label)] as const
      : guess ? [`cat-${guess}`, CATEGORIES[guess][language], CATEGORIES[guess].hue] as const
      : ['none', '', null] as const;
    const group = groups.get(key) ?? { key, name, hue, foods: [] };
    group.foods.push({ ...foodFace(food), hue });
    groups.set(key, group);
  }
  const collate = new Intl.Collator(language);
  return [...groups.values()]
    .sort((a, b) => Number(!a.name) - Number(!b.name) || collate.compare(a.name, b.name))
    .map(g => ({ ...g, foods: g.foods.sort((a, b) => collate.compare(a.name, b.name)) }));
}

/** Every name a food goes by in Mealie: its name, its plural and its aliases ("Karotte", "Karotten", "Möhre"). */
export const namesOf = (food: Food) => [food.name, food.pluralName ?? '', ...(food.aliases ?? []).map(a => a.name)].filter(Boolean);

/** Foods matching what was typed: exact names first, then names starting with it, then names containing it. */
export function searchFoods(foods: Food[], text: string, limit = 11): Food[] {
  const q = normalize(text);
  if (!q) return [];
  const rank = (f: Food) => {
    const names = namesOf(f).map(normalize);
    if (names.includes(q)) return 0;
    if (names.some(n => n.startsWith(q))) return 1;
    if (names.some(n => n.split(' ').some(w => w.startsWith(q)))) return 2;
    return names.some(n => n.includes(q)) ? 3 : 9;
  };
  return foods.map(f => [rank(f), f] as const).filter(([r]) => r < 9)
    .sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, limit).map(([, f]) => f);
}

/**
 * A list without a single food on it (hardware store, drugstore) reads as a plain checklist: rows with a
 * circle to tick. Only a matter of looks; any list takes foods and free text alike.
 */
export const isChecklist = (list: List) => list.listItems.length > 0 && list.listItems.every(i => !i.foodId);

/** Lists in a chosen order of ids. Ids that no longer exist are ignored; lists without a place keep their order and come last. */
export function inOrder<T extends { id: string }>(lists: T[], order: string[]): T[] {
  const place = new Map(order.map((id, index) => [id, index]));
  return [...lists].sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || lists.indexOf(a) - lists.indexOf(b));
}

/** The overview's order: the main list leads, whatever its place among the others; without one, the first list does. */
export function mainFirst<T extends { id: string }>(lists: T[], main: string): T[] {
  const first = lists.find(l => l.id === main) ?? lists[0];
  return first ? [first, ...lists.filter(l => l !== first)] : [];
}
