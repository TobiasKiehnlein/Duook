import { expect, test } from 'vitest';
import { hueOfHex, hueOfLabel } from './categories';
import { badge, groupOpen, inOrder, isChecklist, joinText, mainFirst, recent, searchFoods, splitText, toEntry, type Item, type List } from './list-model';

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

test('free text keeps name and note in one field, the way Mealie shows it', () => {
  expect(splitText('YouCook, für Alex')).toEqual({ name: 'YouCook', note: 'für Alex' });
  expect(splitText('Dübel')).toEqual({ name: 'Dübel', note: '' });
  expect(splitText('Schrauben, 4x40, verzinkt')).toEqual({ name: 'Schrauben', note: '4x40, verzinkt' });
  expect(joinText('YouCook', 'für Alex')).toBe('YouCook, für Alex');
  expect(joinText(' YouCook ', ' ')).toBe('YouCook');

  const entry = toEntry(item({ note: 'YouCook, für Alex', quantity: 3 }), f);
  expect(entry).toMatchObject({ name: 'YouCook', note: 'für Alex', qty: '3', letter: 'Y' });
  // with a food the note is only a note
  expect(toEntry(item({ food: food('Tomaten'), note: 'reif, klein' }), f)).toMatchObject({ name: 'Tomaten', note: 'reif, klein' });
});

test('recently used treats free text with different notes as the same article', () => {
  const list = { listItems: [
    item({ note: 'YouCook, für Alex', checked: true, updatedAt: '2026-01-02' }),
    item({ note: 'YouCook', checked: true, updatedAt: '2026-01-01' }),
  ] } as List;
  expect(recent(list, f).map(e => e.note)).toEqual(['für Alex']);
});

test('a list without any food reads as a checklist', () => {
  expect(isChecklist({ listItems: [] } as unknown as List)).toBe(false);
  expect(isChecklist({ listItems: [item({ note: 'Dübel' })] } as List)).toBe(true);
  expect(isChecklist({ listItems: [item({ note: 'Dübel' }), item({ foodId: 'x' })] } as List)).toBe(false);
});

test('foods are found by their aliases too', () => {
  const foods = [
    { id: '1', name: 'Karotte', pluralName: 'Karotten', aliases: [{ name: 'Möhre' }, { name: 'Mohrrübe' }] },
    { id: '2', name: 'Mohn', aliases: [] },
  ] as unknown as Parameters<typeof searchFoods>[0];
  expect(searchFoods(foods, 'möhre').map(f => f.name)).toEqual(['Karotte']);
  expect(searchFoods(foods, 'moh').map(f => f.name)).toEqual(['Mohn', 'Karotte']);
});

test('entries without a category join the list\'s own catch-all category', () => {
  const other = { id: 'o', name: 'Sonstiges', color: '#8E9399' };
  const list = { labelSettings: [{ labelId: 'o', position: 0, label: other }], listItems: [item({ note: 'Xyzzy' }), item({ note: 'Plugh', label: other as Item['label'], labelId: 'o' })] } as unknown as List;
  const groups = groupOpen(list, f);
  expect(groups.map(g => [g.name, g.entries.map(e => e.name)])).toEqual([['Sonstiges', ['Plugh', 'Xyzzy']]]);
  // without such a category in Mealie they stay a group of their own
  expect(groupOpen({ ...list, labelSettings: [] } as unknown as List, f).map(g => g.key)).toEqual(['label:o', 'none']);
});

test('lists follow the chosen order; unknown ids are ignored and new lists come last', () => {
  const lists = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  expect(inOrder(lists, []).map(l => l.id)).toEqual(['a', 'b', 'c', 'd']);
  expect(inOrder(lists, ['c', 'gone', 'a']).map(l => l.id)).toEqual(['c', 'a', 'b', 'd']);
});

test('the main list leads the overview; the others keep their order', () => {
  const lists = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  expect(mainFirst(lists, 'c').map(l => l.id)).toEqual(['c', 'a', 'b']);
  expect(mainFirst(lists, 'gone').map(l => l.id)).toEqual(['a', 'b', 'c']);
  expect(mainFirst([], 'a')).toEqual([]);
});

test('a food is named in the plural unless it is exactly one or was added in the singular', () => {
  const food = { id: 'f', name: 'Fisch', pluralName: 'Fische' };
  const name = (over: object) => toEntry({ id: 'i', note: '', quantity: 0, food, extras: {}, ...over } as unknown as Item, { decimal: ',' } as never).name;
  expect(name({})).toBe('Fische');
  expect(name({ quantity: 1 })).toBe('Fisch');
  expect(name({ quantity: 3, extras: { duook_singular: '1' } })).toBe('Fisch');
});

test('the colour of a list is read from its extras, and only a full hex colour counts', async () => {
  const { colorOf } = await import('./list-icons');
  expect(colorOf({ extras: { duook_color: '#6A4CF0', duook_icon: 'hammer' } })).toBe('#6A4CF0');
  expect(colorOf({ extras: { duook_color: 'violet' } })).toBeUndefined();
  expect(colorOf({ extras: null })).toBeUndefined();
  expect(colorOf(undefined)).toBeUndefined();
});
