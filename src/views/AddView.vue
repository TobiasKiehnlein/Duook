<script setup lang="ts">
import { tour } from '../accounts';
import { goUp, router } from '../router';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useFoods, useLabels, useListWrites, useLiveList, useUnits, type Food } from '../api/lists';
import { CATEGORIES, hueOfLabel } from '../categories';
import { ms, wait } from '../flip';
import { settings } from '../settings';
import { useLongPress } from '../long-press';
import { decimal, language, t } from '../i18n';
import { lookup, normalize } from '../icons/names';
import { recall, suggest } from '../known-texts';
import { badge, catalog, foodFace, namesOf, searchFoods, splitText, type Face, type Item } from '../list-model';
import { parseEntry, type ParsedEntry } from '../parse-entry';
import AppHeader from '../components/AppHeader.vue';
import ItemSheet from '../components/ItemSheet.vue';
import ItemTile from '../components/ItemTile.vue';
import UiIcon from '../components/UiIcon.vue';

const props = defineProps<{ id: string; category?: string }>();
const { list } = useLiveList(() => props.id);
const writes = useListWrites(() => props.id);
const foods = useFoods(), units = useUnits(), labels = useLabels();

const text = ref('');
const input = ref<HTMLInputElement>();
// what was typed, in every way it can be read (mostly one, see src/parse-entry.ts); the name is the same in all
const readings = computed(() => parseEntry(text.value, units.data.value ?? []));
const parsed = computed(() => readings.value[0]!);

const openItems = computed(() => list.value?.listItems.filter(i => !i.checked) ?? []);
// a food offered in both forms is on the list in the form it was added in; offered once, in either
const singularOn = (item: Item) => !!(item.extras as Record<string, string> | null | undefined)?.duook_singular;
const openOf = (face: Pick<Tile, 'food' | 'name' | 'singular'>) =>
  face.food ? openItems.value.find(i => i.foodId === face.food!.id && (face.singular === undefined || singularOn(i) === face.singular)) : openItems.value.find(i => !i.foodId && normalize(splitText(i.note ?? '').name) === normalize(face.name));

interface Tile extends Face { food?: Food; fresh?: boolean; reading?: ParsedEntry; singular?: boolean }
/** a suggestion before it is told what a tap on it adds */
type Bare = Omit<Tile, 'qty' | 'note'>;

/** What this device remembers for a text entry of this name: the category, if Mealie still has it, and the icon. */
function remembered(name: string) {
  const known = recall(name);
  return known && { label: (labels.data.value?.find(l => l.id === known.labelId) ?? null) as Item['label'], icon: known.icon };
}

/**
 * While typing: the first tile is always exactly what was typed. If Mealie knows a food of that name it is
 * that food, otherwise free text; nothing is ever added to Mealie's foods from here.
 */
const results = computed<Tile[]>(() => {
  const name = parsed.value.name;
  if (!name) return [];
  const matches = searchFoods(foods.data.value ?? [], name);
  const exact = matches.find(f => namesOf(f).some(n => normalize(n) === normalize(name)));
  const guess = lookup(name), known = exact ? undefined : remembered(name);
  // A food Mealie knows in two forms is offered in both, the typed one first: only who adds it knows whether it is
  // "Fisch" or "Fische". The choice is kept on the entry. With a quantity typed there is nothing to ask.
  const forms: Bare[] = exact?.pluralName && exact.pluralName !== exact.name && readings.value.every(r => !r.quantity)
    ? [{ ...foodFace(exact), id: `${exact.id}:one`, name: exact.name, singular: true }, { ...foodFace(exact), singular: false }] : [];
  if (normalize(name) === normalize(exact?.pluralName ?? '')) forms.reverse();
  const typed: Bare = exact ? foodFace(exact) : {
    id: 'new', name, icon: [known?.icon ?? guess?.icon].find(icon => icon !== 'letter'), letter: name.charAt(0).toUpperCase(),
    hue: known?.label ? hueOfLabel(known.label) : guess ? CATEGORIES[guess.category].hue : null,
    fresh: true,
  };
  // things that are not foods but were on a list before, with the category and icon they had
  const texts = suggest(name).filter(s => !matches.some(f => namesOf(f).some(n => normalize(n) === normalize(s.name)))).map<Bare>(s => {
    const was = remembered(s.name), guessed = lookup(s.name);
    return {
      id: `text:${s.name}`, name: s.name, icon: [was?.icon ?? guessed?.icon].find(icon => icon !== 'letter'), letter: s.name.charAt(0).toUpperCase(),
      hue: was?.label ? hueOfLabel(was.label) : guessed ? CATEGORIES[guessed.category].hue : null,
    };
  });
  // Every tile previews what a tap on it adds: the typed quantity and note go with whichever one is picked. Where
  // the text reads two ways, each suggestion is there once per reading, side by side; what is on the list already
  // is there once.
  return [...(forms.length ? forms : [typed]), ...texts, ...matches.filter(f => f !== exact).map<Bare>(foodFace)].flatMap<Tile>(face =>
    (openOf(face) ? readings.value.slice(0, 1) : readings.value).map((reading, i) => ({
      ...face, id: i ? `${face.id}~${i}` : face.id, reading, note: reading.note,
      qty: badge({ quantity: reading.quantity, unit: units.data.value?.find(u => u.id === reading.unitId) ?? null } as unknown as Item, decimal.value),
    })));
});

const groups = computed(() => catalog(foods.data.value ?? [], language.value));
const group = computed(() => groups.value.find(g => g.key === props.category));
const tiles = computed<Tile[]>(() => (props.category ? group.value?.foods ?? [] : results.value));

/** Puts a tile on the list with what was typed for it, and says which entry that became. */
function add(face: Tile) {
  const entry = props.category ? { name: face.name, quantity: 0, unitId: null, note: '' } : { ...(face.reading ?? parsed.value), name: face.fresh ? parsed.value.name : face.name };
  return writes.add(entry, face.food, units.data.value?.find(u => u.id === entry.unitId), face.food ? undefined : remembered(entry.name), face.singular);
}

async function pick(face: Tile, el?: Element | null) {
  el?.animate([{ transform: 'scale(1)' }, { transform: 'scale(.93)', offset: .4 }, { transform: 'scale(1)' }], { duration: ms(280), easing: 'cubic-bezier(.3,1.4,.5,1)' });
  navigator.vibrate?.(6);
  const existing = openOf(face);
  if (existing) return writes.remove(existing, false); // tapping something that is on the list takes it off again; another tap is its undo
  add(face);
  if (settings.closeAfterAdd) { await wait(170); return leave(); } // long enough to see the tile answer the tap
  if (!props.category) { text.value = ''; await nextTick(); input.value?.focus(); }
}

/**
 * Back to the list, for those who chose to return after adding. From a category page that is two steps
 * back, past the add page it was opened from; where the history is not as expected, the list takes this page's place.
 */
function leave() {
  const list = router.resolve({ name: 'list', params: { id: props.id } }).fullPath, addPage = router.resolve({ name: 'add', params: { id: props.id } }).fullPath;
  if (history.state?.back === list) return router.back();
  if (props.category && history.state?.back === addPage && history.state.position >= 2) return router.go(-2);
  return router.replace(list);
}

// A long press (or right click) adds the tile and opens its details at once, to set quantity, unit or note
// without going back to the list. On something already on the list it opens that entry.
const detailId = ref<string | null>(null);
const detail = computed(() => openItems.value.find(i => i.id === detailId.value));
const press = useLongPress(id => {
  const face = tiles.value.find(f => f.id === id);
  if (!face) return;
  detailId.value = openOf(face)?.id ?? add(face);
  if (!props.category) text.value = '';
});

function tap(event: MouseEvent) {
  if (press.swallow()) return;
  const el = (event.target as Element).closest<HTMLElement>('[data-id]');
  const face = tiles.value.find(f => f.id === el?.dataset.id);
  if (face) pick(face, el);
}

// Keep the input bar above the on-screen keyboard where the browser does not resize the page itself (iOS).
const viewport = window.visualViewport;
const lift = () => document.documentElement.style.setProperty('--kb', `${Math.max(0, innerHeight - (viewport?.height ?? innerHeight) - (viewport?.offsetTop ?? 0))}px`);
// The arrow in the header, and Escape on a keyboard: one step up. An open sheet takes Escape for itself.
const up = () => goUp({ name: props.category ? 'add' : 'list', params: { id: props.id } });
const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !detail.value) up(); };
onMounted(() => { viewport?.addEventListener('resize', lift); viewport?.addEventListener('scroll', lift); addEventListener('keydown', onKey); if (!props.category && !tour) input.value?.focus(); }); // the introduction passes through without calling the keyboard
onBeforeUnmount(() => { viewport?.removeEventListener('resize', lift); viewport?.removeEventListener('scroll', lift); removeEventListener('keydown', onKey); document.documentElement.style.removeProperty('--kb'); });
</script>

<template>
  <AppHeader :title="category ? group?.name || t('other') : t('add')" :sub="category ? t('itemCount', group?.foods.length ?? 0) : list?.name ?? ''">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="up"><UiIcon name="back" /></button>
    </template>
  </AppHeader>

  <main class="page" :class="{ docked: !category, typing: !category && !!text.trim() }" @click="tap" v-on="press.on">
    <template v-if="category || text.trim()">
      <p v-if="!category && !text.includes(',')" class="hint">{{ t('hint') }} <b>{{ t('hintExample') }}</b></p>
      <div v-else style="height: 8px" />
      <div class="grid">
        <ItemTile v-for="face in tiles" :key="face.id" :entry="{ ...face, note: openOf(face) ? t('onList') : face.note }" :on="!!openOf(face)" />
      </div>
    </template>
    <template v-else>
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

  <ItemSheet v-if="detail && list" :item="detail" :list="list" @close="detailId = null; settings.closeAfterAdd && leave()" />

  <template v-if="!category">
    <div class="dock-fade" />
    <form class="dock" @submit.prevent="results[0] && pick(results[0])">
      <input ref="input" v-model="text" :placeholder="t('searchOrCreate')" :aria-label="t('searchOrCreate')" enterkeyhint="done" autocomplete="off" autocapitalize="sentences" />
      <button v-if="text.trim()" class="fab" data-press :aria-label="t('add')"><UiIcon name="plus" :weight="2.4" /></button>
      <i v-else class="find"><UiIcon name="search" /></i>
    </form>
  </template>
</template>
