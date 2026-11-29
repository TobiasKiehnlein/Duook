<script setup lang="ts">
import { goUp } from '../router';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { createFood, useFoods, useListWrites, useLiveList, useSelf, useUnits, type Food } from '../api/lists';
import { CATEGORIES } from '../categories';
import { ms } from '../flip';
import { decimal, language, t } from '../i18n';
import { lookup, normalize } from '../icons/names';
import { badge, catalog, foodFace, listType, searchFoods, type Face, type Item } from '../list-model';
import { parseEntry } from '../parse-entry';
import { settings } from '../settings';
import AppHeader from '../components/AppHeader.vue';
import ItemTile from '../components/ItemTile.vue';
import UiIcon from '../components/UiIcon.vue';

const props = defineProps<{ id: string; category?: string }>();
const client = useQueryClient();
const { list } = useLiveList(() => props.id);
const writes = useListWrites(() => props.id);
const foods = useFoods(), units = useUnits(), self = useSelf();

const text = ref('');
const input = ref<HTMLInputElement>();
const parsed = computed(() => parseEntry(text.value, units.data.value ?? []));
const textOnly = computed(() => !!list.value && listType(list.value, settings.kinds[props.id]) === 'text');

const openItems = computed(() => list.value?.listItems.filter(i => !i.checked) ?? []);
const openOf = (face: Tile) =>
  face.food ? openItems.value.find(i => i.foodId === face.food!.id) : openItems.value.find(i => !i.foodId && normalize(i.note ?? '') === normalize(face.name));

interface Tile extends Face { food?: Food; fresh?: boolean }

/** While typing: the first tile is always exactly what was typed, an existing food or a new entry. */
const results = computed<Tile[]>(() => {
  const name = parsed.value.name;
  if (!name) return [];
  const matches = textOnly.value ? [] : searchFoods(foods.data.value ?? [], name);
  const exact = matches.find(f => [f.name, f.pluralName ?? ''].some(n => normalize(n) === normalize(name)));
  const guess = lookup(name);
  // every tile previews what a tap on it adds: the typed quantity and note go with whichever one is picked
  const unit = units.data.value?.find(u => u.id === parsed.value.unitId) ?? null;
  const qty = badge({ quantity: parsed.value.quantity, unit } as unknown as Item, decimal.value);
  const note = parsed.value.note;
  const typed: Tile = exact ? { ...foodFace(exact), qty, note } : {
    id: 'new', name, icon: guess?.icon, letter: name.charAt(0).toUpperCase(), hue: guess ? CATEGORIES[guess.category].hue : null,
    qty, note: textOnly.value ? note : note ? `${t('isNew')}, ${note}` : t('createNew'), fresh: true,
  };
  return [typed, ...matches.filter(f => f !== exact).map(f => ({ ...foodFace(f), qty, note }))];
});

const groups = computed(() => catalog(foods.data.value ?? [], language.value));
const group = computed(() => groups.value.find(g => g.key === props.category));
const tiles = computed<Tile[]>(() => (props.category ? group.value?.foods ?? [] : results.value));

async function pick(face: Tile, el?: Element | null) {
  el?.animate([{ transform: 'scale(1)' }, { transform: 'scale(.93)', offset: .4 }, { transform: 'scale(1)' }], { duration: ms(280), easing: 'cubic-bezier(.3,1.4,.5,1)' });
  navigator.vibrate?.(6);
  const existing = openOf(face);
  if (existing) return writes.remove(existing); // tapping something that is on the list takes it off again
  const entry = props.category ? { name: face.name, quantity: 0, unitId: null, note: '' } : { ...parsed.value, name: face.fresh ? parsed.value.name : face.name };
  const unit = units.data.value?.find(u => u.id === entry.unitId);
  let food = face.food;
  if (face.fresh && !textOnly.value && self.data.value?.canOrganize) {
    // a new article on a food list becomes a food in Mealie, in the category its name suggests
    const guess = lookup(entry.name);
    const label = guess && list.value?.labelSettings.map(s => s.label).find(l => CATEGORIES[guess.category].labels.includes(l.name.trim().toLowerCase()));
    food = await createFood(entry.name, label?.id ?? null).catch(() => undefined);
    if (food) client.setQueryData<Food[]>(['foods'], old => [...(old ?? []), food!]);
  }
  writes.add(entry, food, unit);
  if (!props.category) { text.value = ''; await nextTick(); input.value?.focus(); }
}

function tap(event: MouseEvent) {
  const el = (event.target as Element).closest<HTMLElement>('[data-id]');
  const face = tiles.value.find(f => f.id === el?.dataset.id);
  if (face) pick(face, el);
}

// Keep the input bar above the on-screen keyboard where the browser does not resize the page itself (iOS).
const viewport = window.visualViewport;
const lift = () => document.documentElement.style.setProperty('--kb', `${Math.max(0, innerHeight - (viewport?.height ?? innerHeight) - (viewport?.offsetTop ?? 0))}px`);
onMounted(() => { viewport?.addEventListener('resize', lift); viewport?.addEventListener('scroll', lift); if (!props.category) input.value?.focus(); });
onBeforeUnmount(() => { viewport?.removeEventListener('resize', lift); viewport?.removeEventListener('scroll', lift); document.documentElement.style.removeProperty('--kb'); });
</script>

<template>
  <AppHeader :title="category ? group?.name || t('other') : t('add')" :sub="category ? t('itemCount', group?.foods.length ?? 0) : list?.name ?? ''">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="goUp({ name: category ? 'add' : 'list', params: { id } })"><UiIcon name="back" /></button>
    </template>
  </AppHeader>

  <main class="page" :class="{ docked: !category, typing: !category && !!text.trim() }" @click="tap">
    <template v-if="category || text.trim()">
      <p v-if="!category && !text.includes(',')" class="hint">{{ t('hint') }} <b>{{ t('hintExample') }}</b></p>
      <div v-else style="height: 8px" />
      <div class="grid">
        <ItemTile v-for="face in tiles" :key="face.id" :entry="{ ...face, note: openOf(face) ? t('onList') : face.note }" :on="!!openOf(face)" />
      </div>
    </template>
    <template v-else-if="!textOnly">
      <div style="height: 8px" />
      <div class="card">
        <RouterLink v-for="g in groups" :key="g.key" class="line" data-press :to="{ name: 'add', params: { id, category: g.key } }" :style="{ '--h': g.hue ?? 0 }">
          <i v-if="g.hue !== null" class="dot" />
          <span>{{ g.name || t('other') }}</span>
          <em>{{ g.foods.length }}</em>
          <UiIcon name="chevron" />
        </RouterLink>
      </div>
    </template>
  </main>

  <template v-if="!category">
    <div class="dock-fade" />
    <form class="dock" @submit.prevent="results[0] && pick(results[0])">
      <input ref="input" v-model="text" :placeholder="t('searchOrCreate')" :aria-label="t('searchOrCreate')" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" />
      <button v-if="text.trim()" class="fab" data-press :aria-label="t('add')"><UiIcon name="plus" :weight="2.4" /></button>
      <i v-else class="find"><UiIcon name="search" /></i>
    </form>
  </template>
</template>
