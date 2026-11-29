import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/vue-query';
import { api } from './client';
import type { components } from './schema';
import type { Item, List } from '../list-model';
import type { ParsedEntry } from '../parse-entry';
import { enqueue, Offline, overlay, play, type Op, type Remote } from '../queue';

export type Food = components['schemas']['IngredientFoodOut-Output'];
export type Unit = components['schemas']['IngredientUnitOut-Output'];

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
  watch(() => lists.data.value, summaries => {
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
  staleTime: 5 * 60_000,
});

// --- writing ---------------------------------------------------------------------------------

const QUEUE = 'duook.queue';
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
  localStorage.removeItem('duook.cache');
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

let flushing = false;
/** Send queued changes in order. Stops at the first one that finds no connection. */
async function flush(client: QueryClient) {
  if (flushing) return;
  flushing = true;
  try {
    while (queue.value.length) {
      const op = queue.value[0]!;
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
}

const now = () => new Date().toISOString();

export function useListWrites(listId: MaybeRefOrGetter<string>) {
  const client = useQueryClient();
  const push = (op: Op) => {
    queue.value = enqueue(queue.value, op);
    flush(client);
  };
  const change = (item: Item, patch: Partial<Item>) =>
    push({ kind: 'patch', listId: item.shoppingListId, itemId: item.id, patch: { ...patch, updatedAt: now() } });

  return {
    /** Check an entry off, or put it back on the list (then without its old quantity and recipe link). */
    setChecked: (item: Item, checked: boolean) =>
      change(item, checked ? { checked } : { checked, quantity: 0, unitId: null, unit: null, note: item.food ? '' : item.note, recipeReferences: [] }),
    change,
    /** Add an entry: a food from the catalog, or plain text when `food` is missing. */
    add(entry: ParsedEntry, food: Food | undefined, unit: Unit | undefined) {
      const item = {
        id: crypto.randomUUID(), shoppingListId: toValue(listId), checked: false, position: 0,
        quantity: entry.quantity, unitId: unit?.id ?? null, unit: unit ?? null,
        foodId: food?.id ?? null, food: food ?? null, labelId: null, label: food?.label ?? null,
        note: food ? entry.note : entry.name, display: '',
        extras: food || !entry.note ? {} : { duook_note: entry.note },
        recipeReferences: [], createdAt: now(), updatedAt: now(),
      } as unknown as Item;
      push({ kind: 'add', listId: item.shoppingListId, itemId: item.id, item });
    },
    remove: (item: Item) => push({ kind: 'remove', listId: item.shoppingListId, itemId: item.id }),
  };
}

/** A new food in Mealie's catalog. Needs the "can organize" permission and a connection. */
export async function createFood(name: string, labelId: string | null) {
  const { data } = await api.POST('/api/foods', { body: { name, labelId, description: '', aliases: [], substitutions: [], householdsWithIngredientFood: [] } as never });
  if (!data) throw new Error('write-failed');
  return data as Food;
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
