import { expect, test } from 'vitest';
import { hueOfHex, hueOfLabel } from './categories';
import { badge, groupOpen, recent, type Item, type List } from './list-model';

const f = { decimal: ',', language: 'de' } as const;
const item = (over: Partial<Item>): Item => ({ id: crypto.randomUUID(), quantity: 0, checked: false, note: '', display: '', ...over } as Item);
const unit = (name: string, abbreviation = '', pluralName = '') => ({ name, abbreviation, pluralName }) as Item['unit'];
const food = (name: string) => ({ id: name, name }) as Item['food'];

test('badge text', () => {
  expect(badge(item({ quantity: 0 }), ',')).toBe('');
  expect(badge(item({ quantity: 1 }), ',')).toBe('');
  expect(badge(item({ quantity: 6 }), ',')).toBe('6');
  expect(badge(item({ quantity: 1.5, unit: unit('Kilogramm', 'kg') }), ',')).toBe('1,5 kg');
  expect(badge(item({ quantity: 1.5, unit: unit('Liter', 'l') }), '.')).toBe('1.5 l');
  expect(badge(item({ quantity: 1, unit: unit('Bund', '', 'Bunde') }), ',')).toBe('1 Bund');
  expect(badge(item({ quantity: 2, unit: unit('Packung', '', 'Packungen') }), ',')).toBe('2 P');
  expect(badge(item({ quantity: 0.333, unit: unit('Stück') }), ',')).toBe('0,33 S');
});

test('label hue: own colour, known grey label, unknown label', () => {
  expect(hueOfHex('#959595')).toBeNull();
  expect(hueOfLabel({ name: 'Milchprodukte', color: '#959595' })).toBe(252);
  expect(hueOfHex('#E58325')).toBeGreaterThan(40);
  expect(hueOfLabel({ name: 'Milchprodukte', color: '#2F9E5B' })).toBe(hueOfHex('#2F9E5B'));
  expect(hueOfLabel({ name: 'Kram' })).toBe(hueOfLabel({ name: 'Kram' }));
});

test('open entries are grouped; guessed categories use the matching Mealie label and its position', () => {
  const dairy = { id: 'L1', name: 'Milchprodukte', color: '#959595' }, veg = { id: 'L2', name: 'Obst & Gemüse', color: '#959595' }, onlyVeg = { id: 'L0', name: 'Gemüse', color: '#959595' };
  const list = {
    labelSettings: [{ labelId: 'L0', position: 0, label: onlyVeg }, { labelId: 'L2', position: 1, label: veg }, { labelId: 'L1', position: 2, label: dairy }],
    listItems: [
      item({ food: food('Milch'), foodId: 'Milch' }),
      item({ food: food('Tomaten'), foodId: 'Tomaten', quantity: 500, unit: unit('Gramm', 'g'), note: 'reif' }),
      item({ note: 'Dübel' }),
      item({ food: food('Joghurt'), foodId: 'Joghurt', checked: true }),
    ],
  } as unknown as List;
  const groups = groupOpen(list, f);
  expect(groups.map(g => g.name)).toEqual(['Obst & Gemüse', 'Milchprodukte', '']);
  expect(groups[0]!.entries[0]).toMatchObject({ name: 'Tomaten', qty: '500 g', note: 'reif', icon: 'tomato', hue: 148 });
  expect(groups[2]!.entries[0]).toMatchObject({ name: 'Dübel', icon: undefined, letter: 'D', hue: null });
});

test('recently used: newest first, one per food', () => {
  const list = { labelSettings: [], listItems: [
    item({ food: food('Salz'), foodId: 'Salz', checked: true, updatedAt: '2026-01-01T10:00:00' }),
    item({ food: food('Mais'), foodId: 'Mais', checked: true, updatedAt: '2026-01-03T10:00:00' }),
    item({ food: food('Salz'), foodId: 'Salz', checked: true, updatedAt: '2026-01-02T10:00:00' }),
    item({ food: food('Brot'), foodId: 'Brot' }),
  ] } as unknown as List;
  expect(recent(list, f).map(e => e.name)).toEqual(['Mais', 'Salz']);
});
