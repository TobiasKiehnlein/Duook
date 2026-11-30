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
