import brands from './icons/brands.json';
import { hueOfHex } from './categories';

// A shopping list can carry an icon: a shop's logo or any icon of the library. It is kept with the list in
// Mealie (in its `extras`), so everyone who uses the list sees it. Writing it is in src/api/lists.ts.

export interface Brand { key: string; title: string; hex: string | null }
export const BRANDS = brands as Brand[];

/** The icon of a list, from the list itself or from its entry in the overview. */
export function iconOf(list: { extras?: Record<string, unknown> | null } | undefined): string | undefined {
  const icon = list?.extras?.duook_icon;
  return typeof icon === 'string' && icon ? icon : undefined;
}
/**
 * The colour of a list, where one was chosen for it. Like the icon it is kept with the list in Mealie, so it is the
 * same for everyone: while the list is open it takes the place of the device's accent, and it tints the list's card.
 */
export function colorOf(list: { extras?: Record<string, unknown> | null } | undefined): string | undefined {
  const color = list?.extras?.duook_color;
  return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined;
}
/** The colour of an icon's field: a shop's own hue, neutral for a logo without one, the accent for everything else. */
export function tintOf(icon: string): number | 'plain' | 'accent' {
  const brand = BRANDS.find(b => b.key === icon);
  if (!brand) return 'accent';
  return (brand.hex ? hueOfHex(brand.hex) : null) ?? 'plain';
}
