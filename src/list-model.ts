import type { components } from './api/schema';
import { CATEGORIES, categoryOfLabelName, hueOfLabel } from './categories';
import { lookup, type Category } from './icons/names';

export type Item = components['schemas']['ShoppingListItemOut-Output'];
export type List = components['schemas']['ShoppingListOut'];

/** What a tile or row shows. */
export interface Entry {
  id: string;
  name: string;
  icon?: string;
  letter: string;
  hue: number | null;
  qty: string;
  note: string;
  item: Item;
}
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

export function toEntry(item: Item, f: Format): Entry {
  const food = item.food;
  // like Mealie: the plural unless it is exactly one
  const name = food ? ((item.quantity ?? 0) !== 1 && food.pluralName) || food.name : (item.note ?? '').trim() || item.display || '';
  const known = lookup(food?.name ?? name);
  const icon = (food?.extras as Record<string, string> | null | undefined)?.duook_icon || known?.icon;
  const label = item.label ?? food?.label ?? null;
  const hue = label ? hueOfLabel(label) : known ? CATEGORIES[known.category].hue : null;
  return {
    id: item.id, name, icon, letter: name.trim().charAt(0).toUpperCase() || '?', hue,
    qty: badge(item, f.decimal), note: food ? (item.note ?? '').trim() : '', item,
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
  const groups = new Map<string, Group & { rank: number }>();
  for (const item of list.listItems) {
    if (item.checked) continue;
    const entry = toEntry(item, f);
    const guess = lookup(item.food?.name ?? entry.name)?.category;
    const label = item.label ?? item.food?.label ?? (guess ? labelByCategory.get(guess) : undefined) ?? null;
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
  const seen = new Set<string>();
  return list.listItems
    .filter(i => i.checked)
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    .map(i => toEntry(i, f))
    .filter(e => {
      const key = e.item.foodId ?? e.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export const openCount = (list: List) => list.listItems.filter(i => !i.checked).length;
