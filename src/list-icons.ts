import brands from './icons/brands.json';
import { hueOfHex } from './categories';
import { settings } from './settings';

// A shopping list can carry an icon: a shop's logo or any icon of the library. The choice is kept on the
// device, because writing anything to a list in Mealie replaces all of its entries.

export interface Brand { key: string; title: string; hex: string | null }
export const BRANDS = brands as Brand[];

export const iconOf = (listId: string) => settings.listIcons[listId] || undefined;
export function setIcon(listId: string, icon: string | null) {
  if (icon) settings.listIcons[listId] = icon;
  else delete settings.listIcons[listId];
}
/** The colour of an icon's field: a shop's own hue, neutral for a logo without one, the accent for everything else. */
export function tintOf(icon: string): number | 'plain' | 'accent' {
  const brand = BRANDS.find(b => b.key === icon);
  if (!brand) return 'accent';
  return (brand.hex ? hueOfHex(brand.hex) : null) ?? 'plain';
}
