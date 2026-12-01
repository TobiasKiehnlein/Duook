import { expect, test, vi } from 'vitest';
import { answer } from './demo';

type Entry = { id: string; checked: boolean; note: string; food: { name: string } | null; unit: { name: string } | null };
const entries = () => (answer('/api/households/shopping/lists/weekly') as { listItems: Entry[] }).listItems;

test('the invented household takes an entry, a change and a removal like Mealie would', () => {
  const before = entries().length;
  const added = answer('/api/households/shopping/items', 'POST', { id: 'new', shoppingListId: 'weekly', checked: false, quantity: 2, unitId: 'kg', foodId: 'food-Carrot', note: '' }) as { createdItems: Entry[] };
  expect(added.createdItems[0]).toMatchObject({ id: 'new', food: { name: 'Carrot' }, unit: { name: 'kilogram' } });
  expect(entries()).toHaveLength(before + 1);

  answer('/api/households/shopping/items/new', 'PUT', { ...added.createdItems[0], checked: true });
  expect(answer('/api/households/shopping/items/new')).toMatchObject({ checked: true, food: { name: 'Carrot' } });
  expect(entries()).toHaveLength(before + 1);

  expect(answer('/api/households/shopping/items/new', 'DELETE')).toBeTruthy();
  expect(answer('/api/households/shopping/items/new')).toBeUndefined();
  expect(answer('/api/households/shopping/items/new', 'PUT', { id: 'new', shoppingListId: 'weekly' })).toBeUndefined();
  expect(entries()).toHaveLength(before);
});

test('a household made while the app speaks German is in German, with the same ids', async () => {
  vi.resetModules();
  const fresh = await import('./demo');
  const lists = fresh.answer('/api/households/shopping/lists', 'GET', undefined, true) as { items: { id: string; name: string }[] };
  expect(lists.items.map(l => l.name)).toEqual(['Wocheneinkauf', 'Baumarkt', 'Geburtstagsfeier']);
  const weekly = fresh.answer('/api/households/shopping/lists/weekly') as { listItems: { note: string; food: { id: string; name: string; label: { name: string } } | null; unit: { pluralName: string } | null }[] };
  expect(weekly.listItems[2]).toMatchObject({ note: 'reif', food: { id: 'food-Tomato', name: 'Tomate', label: { name: 'Obst & Gemüse' } }, unit: { pluralName: 'Gramm' } });
  // made once, it keeps its language whatever later calls say
  expect((fresh.answer('/api/users/self', 'GET', undefined, false) as { fullName: string }).fullName).toBe('Alex Beispiel');
});

test('the invented household takes a new name and another order of categories, and keeps the entries', () => {
  type Whole = { name: string; listItems: unknown[]; labelSettings: { id: string; labelId: string; position: number }[] };
  const before = answer('/api/households/shopping/lists/hardware') as Whole;
  const renamed = answer('/api/households/shopping/lists/hardware', 'PUT', { ...before, name: 'DIY' }) as Whole;
  expect(renamed).toMatchObject({ name: 'DIY', listItems: before.listItems });
  const turned = [...before.labelSettings].reverse().map((s, position) => ({ ...s, position }));
  const ordered = answer('/api/households/shopping/lists/hardware/label-settings', 'PUT', turned as never) as Whole;
  expect(ordered.labelSettings.map(s => s.labelId)).toEqual(turned.map(s => s.labelId));
  expect(ordered).toMatchObject({ name: 'DIY', listItems: before.listItems });
});

test('the invented household takes a new list with the categories in place, and lets it go again', () => {
  type Whole = { id: string; name: string; listItems: unknown[]; labelSettings: unknown[] };
  const names = () => (answer('/api/households/shopping/lists') as { items: { name: string }[] }).items.map(l => l.name);
  const before = names();
  const made = answer('/api/households/shopping/lists', 'POST', { name: 'Drugstore' }) as Whole;
  expect(made).toMatchObject({ name: 'Drugstore', listItems: [] });
  expect(made.labelSettings.length).toBeGreaterThan(0);
  expect(names()).toEqual([...before, 'Drugstore']);
  expect(answer(`/api/households/shopping/lists/${made.id}`, 'DELETE')).toBeTruthy();
  expect(names()).toEqual(before);
  expect(answer(`/api/households/shopping/lists/${made.id}`)).toBeUndefined();
});
