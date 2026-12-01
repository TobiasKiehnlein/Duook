import { scoped } from './accounts';
import { normalize } from './icons/names';
import { splitText, type Item } from './list-model';

// The category and the icon of something that is not a food belong to its entry, and Mealie has no other place
// for them: once the entry is deleted they are gone. So this device remembers them by the entry's name, from every
// list it loads and whoever chose them, and a new entry of that name starts with them again. Since every device
// sees the same entries, they all come to know the same without anything further being written to Mealie.
// ponytail: the 500 names seen last, in localStorage; a place in Mealie if one device must know what it never saw.
const KEY = scoped('duook.texts'), LIMIT = 500;
const store = typeof localStorage === 'undefined' ? null : localStorage;

export interface KnownText { name?: string; labelId?: string; icon?: string; at: string }
let known: Record<string, KnownText> = {};
try { known = JSON.parse(store?.getItem(KEY) ?? '{}'); } catch { /* start over */ }

const keyOf = (item: Item) => (item.foodId ? '' : normalize(splitText(item.note ?? '').name));

/**
 * Takes in what text entries carry. Of several entries with one name the one changed last counts. An entry without
 * category and icon teaches nothing, unless it is the user's `own` choice just made: then the name is forgotten.
 */
export function learn(items: Item[], own = false) {
  let changed = false;
  for (const item of items) {
    const key = keyOf(item);
    if (!key) continue;
    const labelId = item.labelId ?? undefined, icon = (item.extras as Record<string, string> | null | undefined)?.duook_icon || undefined;
    const at = item.updatedAt ?? '', old = known[key], name = splitText(item.note ?? '').name;
    if (!labelId && !icon) { if (own && old) { delete known[key]; changed = true; } continue; }
    if (old && (old.at > at || (old.labelId === labelId && old.icon === icon && old.name === name))) continue;
    delete known[key]; // set anew, the name moves to the end: the names at the front are the ones not seen for longest
    known[key] = { name, labelId, icon, at };
    changed = true;
  }
  if (!changed) return;
  const names = Object.keys(known);
  for (const name of names.slice(0, Math.max(0, names.length - LIMIT))) delete known[name];
  store?.setItem(KEY, JSON.stringify(known));
}

/** What is remembered for a text entry of this name. */
export const recall = (name: string): KnownText | undefined => known[normalize(name)];

/**
 * Remembered names to offer while one of them is being typed: those that begin with the text, or have a word that
 * does, the ones seen last first. The name as typed is left out, it is on offer anyway.
 */
export function suggest(text: string, limit = 3): Required<Pick<KnownText, 'name'>>[] {
  const typed = normalize(text);
  if (!typed) return [];
  return Object.entries(known).reverse()
    .filter(([key, text]) => text.name && key !== typed && ` ${key}`.includes(` ${typed}`))
    .slice(0, limit).map(([, text]) => ({ name: text.name! }));
}

/** Signing out: nothing of the account stays on the device. */
export function forgetTexts() { known = {}; store?.removeItem(KEY); }
