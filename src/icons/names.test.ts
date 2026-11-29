import { expect, test } from 'vitest';
import keys from './keys.json';
import { lookup, tableIcons } from './names';

test('every icon in the table exists in the library', () => {
  expect(tableIcons().filter(icon => !keys.includes(icon))).toEqual([]);
});

test.each([
  ['Milch', 'glass-of-milk', 'dairy'],
  ['Äpfel', 'red-apple', 'produce'],
  ['Tomaten', 'tomato', 'produce'],
  ['Cherrytomate', 'tomato', 'produce'],
  ['Passierte Tomaten', 'canned-food', 'canned'],
  ['Rinderhack', 'cut-of-meat', 'meat'],
  ['Mini Mozzarella', 'cheese-wedge', 'dairy'],
  ['Rote Linsen', 'beans', 'grains'],
  ['Sonnenblumenöl', 'olive-oil', 'condiments'],
  ['Kokosmilch', 'coconut', 'canned'],
  ['Toilettenpapier', 'roll-of-paper', 'household'],
  ['Pflanzenöl', 'olive-oil', 'condiments'],
  ['Vanilleeis', 'soft-ice-cream', 'frozen'],
  ['Basmatireis', 'cooked-rice', 'grains'],
  ['eggs', 'egg', 'dairy'],
  ['Crème fraîche', 'cream', 'dairy'],
])('%s → %s (%s)', (name, icon, category) => {
  expect(lookup(name)).toEqual({ icon, category });
});

test('unknown names get no icon', () => {
  expect(lookup('Dübel')).toBeUndefined();
  expect(lookup('')).toBeUndefined();
});
