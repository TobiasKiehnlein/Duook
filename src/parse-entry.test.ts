import { expect, test } from 'vitest';
import { parseEntry, type UnitLike } from './parse-entry';

const units: UnitLike[] = [
  { id: 'l', name: 'Liter', abbreviation: 'l' },
  { id: 'g', name: 'Gramm', abbreviation: 'g' },
  { id: 'kg', name: 'Kilogramm', abbreviation: 'kg' },
  { id: 'tl', name: 'Teelöffel', abbreviation: 'TL' },
  { id: 'pkg', name: 'Packung', pluralName: 'Packungen', abbreviation: 'Pkg' },
  { id: 'st', name: 'Stück', pluralName: 'Stücke', aliases: [{ name: 'Stk' }] },
];
const p = (text: string) => parseEntry(text, units);

const one = (name: string, quantity = 0, unitId: string | null = null, note = '') => ({ name, quantity, unitId, note });

test.each([
  ['Milch', [one('Milch')]],
  ['  Milch  ', [one('Milch')]],
  ['Milch, laktosefrei', [one('Milch', 0, null, 'laktosefrei')]],
  ['Eier, 6', [one('Eier', 6)]],
  ['Milch, 1,5 l', [one('Milch', 1.5, 'l')]],
  ['Milch, 1.5 l laktosefrei', [one('Milch', 1.5, 'l', 'laktosefrei')]],
  ['Mehl, 500g', [one('Mehl', 500, 'g')]],
  ['Mehl, 500 Gramm Type 405', [one('Mehl', 500, 'g', 'Type 405')]],
  ['Zucker, ,3 kg', [one('Zucker', 0.3, 'kg')]],
  ['Zucker, .3 kg', [one('Zucker', 0.3, 'kg')]],
  ['Butter, 1/2 Packung', [one('Butter', 0.5, 'pkg')]],
  ['Sahne, 1/3 l', [one('Sahne', 0.33, 'l')]],
  ['Sahne, 1 1/2 l', [one('Sahne', 1.5, 'l')]],
  ['Nudeln, 2 Packungen', [one('Nudeln', 2, 'pkg')]],
  ['Zimt, 2 tl', [one('Zimt', 2, 'tl')]],
  ['Schrauben, 50 Stk 4 × 40 mm', [one('Schrauben', 50, 'st', '4 × 40 mm')]],
  ['Brot, 1/0', [one('Brot', 0, null, '1/0')]],
  // no unit of Mealie's after the number: quantity with a note, or all of it a note
  ['Wein, 2 Flaschen', [one('Wein', 2, null, 'Flaschen'), one('Wein', 0, null, '2 Flaschen')]],
  ['Brühe, 3lit', [one('Brühe', 3, null, 'lit'), one('Brühe', 0, null, '3lit')]],
  ['Brühe, 3l', [one('Brühe', 3, 'l')]],
  // a hyphen ties the number to a word: the note comes first
  ['Tomatenmark, 3-fach konzentriert', [one('Tomatenmark', 0, null, '3-fach konzentriert'), one('Tomatenmark', 3, null, '-fach konzentriert')]],
])('%s', (text, expected) => {
  expect(p(text)).toEqual(expected);
});
