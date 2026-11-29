import { computed, reactive, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { api } from './client';
import type { Item, List } from '../list-model';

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
 * list's entries. Only a list whose timestamp moved is fetched again.
 */
export function useSync() {
  const client = useQueryClient();
  const lists = useLists();
  watch(() => lists.data.value, summaries => {
    for (const summary of summaries ?? []) {
      const cached = client.getQueryData<List>(listKey(summary.id));
      if (cached && cached.updatedAt !== summary.updatedAt) client.invalidateQueries({ queryKey: listKey(summary.id) });
    }
  });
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

/** Changes the user made that Mealie has not confirmed yet, by entry id. Shown at once, dropped when confirmed. */
const pending = reactive(new Map<string, Partial<Item>>());

/** A list as the user should see it: Mealie's state with the unconfirmed changes on top. */
export function useLiveList(id: MaybeRefOrGetter<string>) {
  const query = useList(id);
  const list = computed(() => {
    const data = query.data.value;
    return data && { ...data, listItems: data.listItems.map(i => (pending.has(i.id) ? { ...i, ...pending.get(i.id) } : i)) };
  });
  return { list, query };
}

/** Check an entry off, or put it back on the list (then without its old quantity and recipe link). */
export function useSetChecked(listId: MaybeRefOrGetter<string>) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (item: Item) => {
      const { response } = await api.PUT('/api/households/shopping/items/{item_id}', { params: { path: { item_id: item.id } }, body: whole(item) });
      if (!response.ok) throw new Error('write-failed');
    },
    onSettled: async (_data, _error, item) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: listKey(toValue(listId)) }),
        client.invalidateQueries({ queryKey: ['lists'] }),
      ]);
      pending.delete(item.id);
    },
  });
  return (item: Item, checked: boolean) => {
    const change: Partial<Item> = checked
      ? { checked, updatedAt: new Date().toISOString() }
      : { checked, quantity: 0, unitId: null, unit: null, note: item.food ? '' : item.note, recipeReferences: [], updatedAt: new Date().toISOString() };
    pending.set(item.id, change);
    mutation.mutate({ ...item, ...change });
  };
}
