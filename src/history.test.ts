import { expect, test } from 'vitest';
import { eventsOf, logged, type Happened } from './history';
import { enqueue, overlay, play, type Op, type Remote } from './queue';
import type { Item } from './list-model';

const NOW = 1_800_000_000, DAY = 24 * 3600;
const at = (ago: number, by: string, did: Happened['did']): Happened => ({ at: NOW - ago, by, did });

test('events are kept as text and read back', () => {
  const extras = logged({ duook_icon: 'apple' }, [at(60, 'Alex', 'add')], undefined, NOW);
  expect(typeof extras.duook_log).toBe('string');
  expect(extras.duook_icon).toBe('apple');
  expect(eventsOf(extras, NOW)).toEqual([at(60, 'Alex', 'add')]);
});

test('what is older than a week falls away, and so does anything unreadable', () => {
  const extras = logged(logged({}, [at(8 * DAY, 'Alex', 'add'), at(6 * DAY, 'Sam', 'check')], undefined, NOW - 6 * DAY), [at(0, 'Alex', 'back')], undefined, NOW);
  expect(eventsOf(extras, NOW).map(e => e.did)).toEqual(['check', 'back']);
  expect(eventsOf({ duook_log: 'nonsense' }, NOW)).toEqual([]);
  expect(eventsOf({ duook_log: '[[1,2,3],"x",[' + NOW + ',"Alex","add"]]' }, NOW)).toEqual([at(0, 'Alex', 'add')]);
  expect(eventsOf(null, NOW)).toEqual([]);
});

test('an entry without events gets no history at all', () => {
  expect(logged({ duook_icon: 'apple' }, [])).toEqual({ duook_icon: 'apple' });
});

const item = (over: Partial<Item> = {}): Item => ({ id: 'milk', shoppingListId: 'L', checked: false, quantity: 0, note: '', extras: {}, ...over } as Item);
const check = (by: string): Op => ({ kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: true }, log: [{ at: Math.floor(Date.now() / 1000), by, did: 'check' }] });

test('a replayed check keeps what somebody else did to the entry meanwhile', async () => {
  // offline I checked the milk off; meanwhile Sam's device wrote its own event and an icon
  const theirs = logged({ duook_icon: 'milk' }, [{ at: Math.floor(Date.now() / 1000) - 60, by: 'Sam', did: 'add' }]);
  let server = item({ extras: theirs });
  const remote: Remote = { get: async () => server, put: async next => { server = next; }, post: async () => {}, del: async () => {} };
  await play(check('Alex'), remote);
  expect(server.checked).toBe(true);
  expect((server.extras as Record<string, unknown>).duook_icon).toBe('milk');
  expect(eventsOf(server.extras).map(e => `${e.by} ${e.did}`)).toEqual(['Sam add', 'Alex check']);
});

test('a change of the icon does not bring an old history back', async () => {
  // the icon was changed with the extras as this device knew them; Mealie has a newer history by then
  const old = logged({}, [{ at: Math.floor(Date.now() / 1000) - 120, by: 'Alex', did: 'add' }]);
  let server = item({ extras: logged(old, [{ at: Math.floor(Date.now() / 1000) - 60, by: 'Sam', did: 'check' }]) });
  const remote: Remote = { get: async () => server, put: async next => { server = next; }, post: async () => {}, del: async () => {} };
  await play({ kind: 'patch', listId: 'L', itemId: 'milk', patch: { extras: { ...old, duook_icon: 'milk' } } }, remote);
  expect((server.extras as Record<string, unknown>).duook_icon).toBe('milk');
  expect(eventsOf(server.extras).map(e => `${e.by} ${e.did}`)).toEqual(['Alex add', 'Sam check']);
});

test('unsent changes fold their events together, and the list shows them at once', () => {
  const back: Op = { kind: 'patch', listId: 'L', itemId: 'milk', patch: { checked: false }, log: [{ at: Math.floor(Date.now() / 1000), by: 'Alex', did: 'back' }] };
  const queue = enqueue(enqueue([], check('Alex')), back);
  expect(queue).toHaveLength(1);
  const shown = overlay({ id: 'L', listItems: [item()] }, queue).listItems[0]!;
  expect(eventsOf(shown.extras).map(e => e.did)).toEqual(['check', 'back']);
  // onto an entry that has not been sent yet
  const added = enqueue([{ kind: 'add', listId: 'L', itemId: 'milk', item: item({ extras: logged({}, [{ at: Math.floor(Date.now() / 1000), by: 'Alex', did: 'add' }]) }) }], check('Sam'));
  expect(added).toHaveLength(1);
  expect(eventsOf((added[0] as Extract<Op, { kind: 'add' }>).item.extras).map(e => `${e.by} ${e.did}`)).toEqual(['Alex add', 'Sam check']);
});
