import { expect, test } from 'vitest';
import { enqueue, held, Offline, overlay, play, type Op, type Remote } from './queue';
import type { Item } from './list-model';

const item = (id: string, over: Partial<Item> = {}): Item => ({ id, shoppingListId: 'L', checked: false, quantity: 0, note: '', ...over } as Item);

function remote(items: Item[]): Remote & { items: Item[]; down: boolean } {
  const r = {
    items, down: false,
    check() { if (r.down) throw new Offline(); },
    async get(id: string) { r.check(); return r.items.find(i => i.id === id) ?? null; },
    async put(next: Item) { r.check(); r.items = r.items.map(i => (i.id === next.id ? next : i)); },
    async post(next: Item) { r.check(); r.items.push(next); },
    async del(id: string) { r.check(); r.items = r.items.filter(i => i.id !== id); },
  };
  return r;
}

test('a replayed change keeps what somebody else changed meanwhile', async () => {
  // offline I checked the milk off; at home someone changed its quantity
  const server = remote([item('milk', { quantity: 2 })]);
  expect(await play({ kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: true } }, server)).toBe('done');
  expect(server.items[0]).toMatchObject({ checked: true, quantity: 2 });
});

test('a change to an entry that is gone is dropped', async () => {
  const server = remote([]);
  expect(await play({ kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: true } }, server)).toBe('done');
  expect(server.items).toEqual([]);
});

test('without a connection the change stays queued', async () => {
  const server = remote([item('milk')]);
  server.down = true;
  expect(await play({ kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: true } }, server)).toBe('retry');
  expect(await play({ kind: 'add', listId: 'L', itemId: 'x', item: item('x') }, server)).toBe('retry');
});

test('queued changes to the same entry collapse', () => {
  let q: Op[] = [];
  q = enqueue(q, { kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: true } });
  q = enqueue(q, { kind: 'patch', listId: 'L', itemId: 'milk', patch: { quantity: 3 } });
  expect(q).toEqual([{ kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: true, quantity: 3 } }]);

  // an entry added offline and changed before it was sent is sent once, already changed
  q = enqueue([], { kind: 'add', listId: 'L', itemId: 'new', item: item('new') });
  q = enqueue(q, { kind: 'patch', listId: 'L', itemId: 'new', patch: { quantity: 2 } });
  expect(q).toEqual([{ kind: 'add', listId: 'L', itemId: 'new', item: item('new', { quantity: 2 }) }]);

  // added and removed again before it was sent: nothing to send
  q = enqueue(q, { kind: 'remove', listId: 'L', itemId: 'new' });
  expect(q).toEqual([]);
});

test('the screen shows the list with queued changes on top', () => {
  const list = { id: 'L', listItems: [item('milk'), item('eggs')] };
  const q: Op[] = [
    { kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: true } },
    { kind: 'remove', listId: 'L', itemId: 'eggs' },
    { kind: 'add', listId: 'L', itemId: 'bread', item: item('bread') },
    { kind: 'add', listId: 'other', itemId: 'nail', item: item('nail', { shoppingListId: 'other' }) },
  ];
  expect(overlay(list, q).listItems).toEqual([item('milk', { checked: true }), item('bread')]);
});

test('a removal that can still be taken back is shown as done but not due yet', () => {
  const waiting: Op = { kind: 'remove', listId: 'l', itemId: 'a', hold: 2000 };
  expect(held(waiting, 1000)).toBe(true);
  expect(held(waiting, 2000)).toBe(false);
  expect(held({ kind: 'remove', listId: 'l', itemId: 'a' }, 1000)).toBe(false);
  expect(overlay({ id: 'l', listItems: [item('a'), item('b')] }, [waiting]).listItems.map(i => i.id)).toEqual(['b']);
});
