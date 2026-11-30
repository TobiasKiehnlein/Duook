import { expect, test } from 'vitest';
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
