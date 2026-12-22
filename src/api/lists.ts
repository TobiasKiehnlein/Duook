import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/vue-query';
import { api } from './client';
import { colorForName } from '../categories';
import type { components } from './schema';
import { current, scoped } from '../accounts';
import { happens, logged, type Did } from '../history';
import { forgetTexts, learn } from '../known-texts';
import { joinText, splitText, type Item, type List } from '../list-model';
import type { ParsedEntry } from '../parse-entry';
import { enqueue, held, Offline, overlay, play, type Op, type Remote } from '../queue';

export type Food = components['schemas']['IngredientFoodOut-Output'];
export type Unit = components['schemas']['IngredientUnitOut-Output'];
export type Label = components['schemas']['MultiPurposeLabelSummary-Output'];

const listKey = (id: string) => ['list', id] as const;

/** All lists of the household, without their entries. Polled, because Mealie has no push. */
export function useLists() {
  return useQuery({
    queryKey: ['lists'],
    queryFn: async () => {
      const { data } = await api.GET('/api/households/shopping/lists', { params: { query: { perPage: -1 } } });
      if (!data) throw new Error('unreachable');
      return data.items;
    },
    refetchInterval: 5000,
  });
}

export function useList(id: MaybeRefOrGetter<string>) {
  return useQuery({
    queryKey: computed(() => listKey(toValue(id))),
    queryFn: async () => {
      const { data } = await api.GET('/api/households/shopping/lists/{item_id}', { params: { path: { item_id: toValue(id) } } });
      if (!data) throw new Error('unreachable');
      learn(data.listItems); // category and icon of text entries, to have them again once the entry is gone
      return data;
    },
    staleTime: Infinity, // refreshed by useSync when Mealie reports a change
  });
}

/**
 * Cheap change detection: the list overview carries a timestamp that moves with every change to a
 * list's entries. Only a list whose timestamp moved is fetched again. Every successful poll is also
 * the moment to send what is still queued.
 */
export function useSync() {
  const client = useQueryClient();
  const lists = useLists();
  let refreshed = false;
  watch(() => lists.data.value, summaries => {
    // Once per start every list is fetched anew. A list's timestamp does not move when one of its foods
    // gets another category or icon in Mealie, so the copy kept on the device would show the old one for good.
    if (summaries && !refreshed) { refreshed = true; client.invalidateQueries({ queryKey: ['list'] }); }
    for (const summary of summaries ?? []) {
      const cached = client.getQueryData<List>(listKey(summary.id));
      if (cached && cached.updatedAt !== summary.updatedAt) client.invalidateQueries({ queryKey: listKey(summary.id) });
    }
    flush(client);
  });
  addEventListener('online', () => flush(client));
  flush(client);
}

// --- catalog ---------------------------------------------------------------------------------

const all = async <T>(path: '/api/foods' | '/api/units') => {
  const { data } = await api.GET(path, { params: { query: { perPage: -1 } } });
  if (!data) throw new Error('unreachable');
  return data.items as T[];
};
export const useFoods = () => useQuery({ queryKey: ['foods'], queryFn: () => all<Food>('/api/foods'), staleTime: 5 * 60_000 });
export const useUnits = () => useQuery({ queryKey: ['units'], queryFn: () => all<Unit>('/api/units'), staleTime: 5 * 60_000 });
export const useSelf = () => useQuery({
  queryKey: ['self'],
  queryFn: async () => (await api.GET('/api/users/self')).data ?? null,
  staleTime: 5 * 60_000,
});
export const useLabels = () => useQuery({
  queryKey: ['labels'],
  queryFn: async () => (await api.GET('/api/groups/labels', { params: { query: { perPage: -1 } } })).data?.items ?? [],
  // by name, to be found wherever they are listed: Mealie hands them out in no order one could count on
  select: labels => [...labels].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })),
  staleTime: 5 * 60_000,
});

// --- writing ---------------------------------------------------------------------------------

const QUEUE = scoped('duook.queue');
/** Changes not yet confirmed by Mealie; see src/queue.ts. Survives restarts. */
const queue = ref<Op[]>(JSON.parse(localStorage.getItem(QUEUE) ?? '[]'));
watch(queue, value => localStorage.setItem(QUEUE, JSON.stringify(value)));

/** True while Mealie cannot be reached and changes are waiting. */
export const stalled = ref(false);
/** How many changes to a list are waiting because Mealie cannot be reached. */
export const unsynced = (listId: string) => (stalled.value ? queue.value.filter(op => op.listId === listId).length : 0);

/** Forget everything kept on this device about the account: used when signing out. */
export function forgetLocalData(client: QueryClient) {
  queue.value = [];
  client.clear();
  localStorage.removeItem(scoped('duook.cache'));
  forgetTexts();
}

/** A list as the user should see it: Mealie's state with the queued changes on top. */
export function useLiveList(id: MaybeRefOrGetter<string>) {
  const query = useList(id);
  const list = computed(() => query.data.value && overlay(query.data.value, queue.value));
  return { list, query };
}

/** Mealie can only replace an entry as a whole, so every write sends all of its fields. */
const whole = (item: Item) => ({
  shoppingListId: item.shoppingListId,
  quantity: item.quantity,
  unitId: item.unitId ?? null,
  foodId: item.foodId ?? null,
  labelId: item.labelId ?? null,
  note: item.note ?? '',
  display: item.display ?? '',
  checked: item.checked,
  position: item.position,
  extras: item.extras ?? {},
  recipeReferences: item.recipeReferences as never[],
});

/** Mealie over the network. No answer, or an answer from the proxy instead of Mealie, counts as offline. */
const reach = async <T extends { response: Response }>(call: Promise<T>) => {
  const result = await call.catch(() => { throw new Offline(); });
  if (result.response.status >= 500) throw new Offline();
  return result;
};
const remote: Remote = {
  async get(itemId) {
    const { data, response } = await reach(api.GET('/api/households/shopping/items/{item_id}', { params: { path: { item_id: itemId } } }));
    if (response.status === 404) return null;
    if (!data) throw new Error('refused');
    return data;
  },
  async put(item) {
    const { response } = await reach(api.PUT('/api/households/shopping/items/{item_id}', { params: { path: { item_id: item.id } }, body: whole(item) }));
    if (!response.ok) throw new Error('refused');
  },
  async post(item) {
    const { response } = await reach(api.POST('/api/households/shopping/items', { body: { ...whole(item), id: item.id } }));
    if (!response.ok) throw new Error('refused');
  },
  async del(itemId) {
    const { response } = await reach(api.DELETE('/api/households/shopping/items/{item_id}', { params: { path: { item_id: itemId } } }));
    if (!response.ok && response.status !== 404) throw new Error('refused');
  },
};

let flushing = false, later = 0;
/** Send queued changes in order. Stops at the first one that finds no connection. Removals that can still be taken back wait their turn. */
async function flush(client: QueryClient) {
  if (flushing) return;
  flushing = true;
  try {
    for (let op; (op = queue.value.find(o => !held(o)));) {
      stalled.value = (await play(op, remote)) === 'retry';
      if (stalled.value) break;
      // fetch Mealie's answer before dropping the local stand-in, so the screen never flickers back
      await client.refetchQueries({ queryKey: listKey(op.listId) }).catch(() => {});
      queue.value = queue.value.filter(o => o !== op);
    }
    client.invalidateQueries({ queryKey: ['lists'] });
  } finally {
    flushing = false;
  }
  // come back when the first waiting removal is due
  const due = Math.min(...queue.value.map(op => (held(op) ? (op as { hold: number }).hold : Infinity)));
  clearTimeout(later);
  if (Number.isFinite(due)) later = window.setTimeout(() => flush(client), due - Date.now() + 20);
}

/** Fetches everything that is shown anew and sends what is waiting: for pulling a page down (PullRefresh.vue). */
export async function refreshNow(client: QueryClient) {
  flush(client);
  await client.invalidateQueries().catch(() => {});
}

// --- taking a removal back -------------------------------------------------------------------
// A deleted entry is gone from the screen at once but stays in Mealie for a few seconds: until then "undo" only
// has to drop the waiting removal. The offer disappears a little before the removal is sent.
const HOLD = 6000;
/** how long the offer to take a removal back stays (ms) */
export const OFFER = 5000;
/** What was just deleted and can still be brought back: one entry by name, or several by their number. */
export const undoable = ref<{ ids: string[]; name: string } | null>(null);
let offered = 0;
function offer(items: Item[]) {
  undoable.value = { ids: items.map(i => i.id), name: items.length === 1 ? items[0]!.food?.name ?? splitText(items[0]!.note ?? '').name : '' };
  clearTimeout(offered);
  offered = window.setTimeout(() => { undoable.value = null; }, OFFER);
}
export function undo() {
  const ids = undoable.value?.ids ?? [];
  queue.value = queue.value.filter(op => !(op.kind === 'remove' && ids.includes(op.itemId)));
  undoable.value = null;
}
/** Whatever is added or moved goes after the removals before it: they are no longer held back, or taken back. */
function settle() {
  undoable.value = null;
  queue.value = queue.value.map(op => (held(op) ? { ...op, hold: undefined } : op));
}

const now = () => new Date().toISOString();

export function useListWrites(listId: MaybeRefOrGetter<string>) {
  const client = useQueryClient();
  const push = (op: Op) => {
    queue.value = enqueue(queue.value, op);
    flush(client);
  };
  // who did it, for the entry's history (src/history.ts): the first name is enough within a household
  const did = (what: Did) => [happens(what, (current.name ?? '').trim().split(/\s+/)[0] ?? '')];
  const change = (item: Item, patch: Partial<Item>, log?: ReturnType<typeof did>) =>
    push({ kind: 'patch', listId: item.shoppingListId, itemId: item.id, patch: { ...patch, updatedAt: now() }, log });

  return {
    /** Check an entry off, or put it back on the list exactly as it was. */
    setChecked: (item: Item, checked: boolean) => change(item, { checked }, did(checked ? 'check' : 'back')),
    change: (item: Item, patch: Partial<Item>) => change(item, patch),
    /**
     * Add an entry: a food from the catalog, or free text when `food` is missing. Both take a quantity, a unit and a note.
     * Free text may start with the category and icon remembered for its name (`known`). Returns the new entry's id.
     */
    add(entry: ParsedEntry, food: Food | undefined, unit: Unit | undefined, known?: { label?: Item['label']; icon?: string }, singular = false) {
      const item = {
        id: crypto.randomUUID(), shoppingListId: toValue(listId), checked: false, position: 0,
        quantity: entry.quantity, unitId: unit?.id ?? null, unit: unit ?? null,
        foodId: food?.id ?? null, food: food ?? null, labelId: known?.label?.id ?? null, label: food?.label ?? known?.label ?? null,
        note: food ? entry.note : joinText(entry.name, entry.note), display: '', extras: logged({ ...(known?.icon && { duook_icon: known.icon }), ...(singular && { duook_singular: '1' }) }, did('add')),
        recipeReferences: [], createdAt: now(), updatedAt: now(),
      } as unknown as Item;
      settle();
      push({ kind: 'add', listId: item.shoppingListId, itemId: item.id, item });
      return item.id;
    },
    /**
     * Remove one entry or several. With `undo` Mealie hears of it a few seconds later, and until then it can be taken
     * back; an entry Mealie has not got yet simply never gets there.
     */
    remove(what: Item | Item[], undo = true) {
      const items = [what].flat(), hold = undo ? Date.now() + HOLD : undefined;
      const sent = items.filter(i => !queue.value.some(op => op.kind === 'add' && op.itemId === i.id));
      for (const item of items) push({ kind: 'remove', listId: item.shoppingListId, itemId: item.id, hold });
      if (undo && sent.length) offer(sent);
    },
    /**
     * Moves an entry to another list. Mealie has no such step, so the entry is added there as it is and removed here;
     * its link to a recipe stays behind, its history goes along.
     */
    move(item: Item, to: string) {
      settle();
      const id = crypto.randomUUID();
      push({ kind: 'add', listId: to, itemId: id, item: { ...item, id, shoppingListId: to, extras: logged(item.extras, did('add')), recipeReferences: [], createdAt: now(), updatedAt: now() } as Item });
      push({ kind: 'remove', listId: item.shoppingListId, itemId: item.id });
    },
  };
}

/** Change a food's category or icon. Applies to everyone using this Mealie, and needs the "can organize" permission. */
export async function updateFood(food: Food, patch: { labelId?: string | null; icon?: string | null }) {
  const extras = { ...(food.extras as Record<string, unknown> | null) };
  if (patch.icon !== undefined) { if (patch.icon) extras.duook_icon = patch.icon; else delete extras.duook_icon; }
  const body = {
    id: food.id, name: food.name, pluralName: food.pluralName ?? null, description: food.description ?? '', extras,
    labelId: patch.labelId !== undefined ? patch.labelId : food.labelId ?? null,
    aliases: food.aliases ?? [], substitutions: food.substitutions ?? [], householdsWithIngredientFood: food.householdsWithIngredientFood ?? [],
  };
  const { data } = await api.PUT('/api/foods/{item_id}', { params: { path: { item_id: food.id } }, body: body as never });
  if (!data) throw new Error('write-failed');
  return data as Food;
}

/**
 * Changes a list's name, icon or colour. Icon and colour live in the list's `extras` in Mealie, and Mealie can only replace a
 * list as a whole, entries included: sending a list back without its entries would empty it. So the list is fetched
 * and written back at once with nothing else changed. An entry somebody else adds in the fraction of a
 * second between the two would be lost; that is accepted for something done once per list. It needs a
 * connection, and it waits until this device has nothing left to send for the list.
 */
export async function changeList(client: QueryClient, listId: string, patch: { name?: string; icon?: string | null; color?: string | null }) {
  if (queue.value.some(op => op.listId === listId && !held(op))) throw new Offline();
  const path = { item_id: listId };
  const { data: list } = await reach(api.GET('/api/households/shopping/lists/{item_id}', { params: { path } }));
  if (!list) throw new Error('refused');
  const extras = { ...(list.extras as Record<string, unknown> | null) };
  if (patch.icon !== undefined) { if (patch.icon) extras.duook_icon = patch.icon; else delete extras.duook_icon; }
  if (patch.color !== undefined) { if (patch.color) extras.duook_color = patch.color; else delete extras.duook_color; }
  const { response } = await reach(api.PUT('/api/households/shopping/lists/{item_id}', { params: { path }, body: { ...list, name: patch.name ?? list.name, extras } as never }));
  if (!response.ok) throw new Error('refused');
  await Promise.all([client.invalidateQueries({ queryKey: ['lists'] }), client.invalidateQueries({ queryKey: listKey(listId) })]);
}

/** Makes a new list in Mealie, for everyone in the household, and answers with its id. Needs a connection. */
export async function createList(client: QueryClient, name: string) {
  const { data } = await reach(api.POST('/api/households/shopping/lists', { body: { name } as never }));
  if (!data) throw new Error('refused');
  await client.invalidateQueries({ queryKey: ['lists'] });
  return data.id;
}

// --- categories are Mealie's labels: one set for everyone, on every list. All three need a connection.
// Lists and foods carry their categories along, so they are fetched again after a change.
const labelsChanged = (client: QueryClient) => Promise.all(['labels', 'foods', 'list'].map(key => client.invalidateQueries({ queryKey: [key] })));

/**
 * Makes a new category. Mealie adds it to every list, at the end of the list's order. It gets the colour the app
 * would show it in anyway (categories.ts), so that Mealie and the app agree from the start.
 */
export async function createLabel(client: QueryClient, name: string): Promise<Label> {
  const { data } = await reach(api.POST('/api/groups/labels', { body: { name, color: colorForName(name) } }));
  if (!data) throw new Error('refused');
  client.setQueryData<Label[]>(['labels'], old => old && [...old, data]);
  await labelsChanged(client);
  return data;
}

/** Gives a category another name or colour, for everyone. Entries, foods and lists know it by its id and keep it. */
export async function changeLabel(client: QueryClient, label: Label, patch: { name?: string; color?: string }) {
  const { data } = await reach(api.PUT('/api/groups/labels/{item_id}', { params: { path: { item_id: label.id } }, body: { id: label.id, groupId: label.groupId, name: label.name, color: label.color, ...patch } }));
  if (!data) throw new Error('refused');
  await labelsChanged(client);
}

/** Deletes a category, for everyone. Entries and foods that had it stay, without a category. Cannot be undone. */
export async function deleteLabel(client: QueryClient, id: string) {
  const { response } = await reach(api.DELETE('/api/groups/labels/{item_id}', { params: { path: { item_id: id } } }));
  if (!response.ok) throw new Error('refused');
  await labelsChanged(client);
}

/** Deletes a list in Mealie with everything on it, for everyone. Cannot be undone. Needs a connection. */
export async function deleteList(client: QueryClient, listId: string) {
  const { response } = await reach(api.DELETE('/api/households/shopping/lists/{item_id}', { params: { path: { item_id: listId } } }));
  if (!response.ok) throw new Error('refused');
  // what was still waiting to be sent has nowhere to go
  queue.value = queue.value.filter(op => op.listId !== listId);
  client.removeQueries({ queryKey: listKey(listId) });
  await client.invalidateQueries({ queryKey: ['lists'] });
}

/**
 * Puts a list's categories in a new order. Mealie keeps that order with the list, so it is the same for everyone;
 * the entries are not touched. Shown at once and taken back if Mealie does not accept it. Needs a connection.
 */
export async function orderLabels(client: QueryClient, list: List, labelIds: string[]) {
  const settings = labelIds.map((id, position) => ({ ...list.labelSettings.find(s => s.labelId === id)!, position }));
  client.setQueryData<List>(listKey(list.id), old => old && { ...old, labelSettings: settings });
  const body = settings.map(({ id, shoppingListId, labelId, position }) => ({ id, shoppingListId, labelId, position }));
  const ok = await api.PUT('/api/households/shopping/lists/{item_id}/label-settings', { params: { path: { item_id: list.id } }, body })
    .then(({ response }) => response.ok, () => false);
  if (ok) return;
  await client.invalidateQueries({ queryKey: listKey(list.id) });
  throw new Error('refused');
}
