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

test.each([
  ['Milch', { name: 'Milch', quantity: 0, unitId: null, note: '' }],
  ['  Milch  ', { name: 'Milch', quantity: 0, unitId: null, note: '' }],
  ['Milch, laktosefrei', { name: 'Milch', quantity: 0, unitId: null, note: 'laktosefrei' }],
  ['Eier, 6', { name: 'Eier', quantity: 6, unitId: null, note: '' }],
  ['Milch, 1,5 l', { name: 'Milch', quantity: 1.5, unitId: 'l', note: '' }],
  ['Milch, 1.5 l laktosefrei', { name: 'Milch', quantity: 1.5, unitId: 'l', note: 'laktosefrei' }],
  ['Mehl, 500g', { name: 'Mehl', quantity: 500, unitId: 'g', note: '' }],
  ['Mehl, 500 Gramm Type 405', { name: 'Mehl', quantity: 500, unitId: 'g', note: 'Type 405' }],
  ['Zucker, ,3 kg', { name: 'Zucker', quantity: 0.3, unitId: 'kg', note: '' }],
  ['Zucker, .3 kg', { name: 'Zucker', quantity: 0.3, unitId: 'kg', note: '' }],
  ['Butter, 1/2 Packung', { name: 'Butter', quantity: 0.5, unitId: 'pkg', note: '' }],
  ['Sahne, 1/3 l', { name: 'Sahne', quantity: 0.33, unitId: 'l', note: '' }],
  ['Sahne, 1 1/2 l', { name: 'Sahne', quantity: 1.5, unitId: 'l', note: '' }],
  ['Nudeln, 2 Packungen', { name: 'Nudeln', quantity: 2, unitId: 'pkg', note: '' }],
  ['Zimt, 2 tl', { name: 'Zimt', quantity: 2, unitId: 'tl', note: '' }],
  ['Schrauben, 50 Stk 4 × 40 mm', { name: 'Schrauben', quantity: 50, unitId: 'st', note: '4 × 40 mm' }],
  ['Wein, 2 Flaschen', { name: 'Wein', quantity: 2, unitId: null, note: 'Flaschen' }],
  ['Brot, 1/0', { name: 'Brot', quantity: 0, unitId: null, note: '1/0' }],
])('%s', (text, expected) => {
  expect(p(text)).toEqual(expected);
});
