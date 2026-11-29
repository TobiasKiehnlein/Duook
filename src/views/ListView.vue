<script setup lang="ts">
import { goUp } from '../router';
import { computed, ref, watchEffect } from 'vue';
import { unsynced, useListWrites, useLiveList } from '../api/lists';
import { flip, ms, wait } from '../flip';
import { decimal, language, t } from '../i18n';
import { groupOpen, listType, recent } from '../list-model';
import { settings } from '../settings';
import AppHeader from '../components/AppHeader.vue';
import InstallCard from '../components/InstallCard.vue';
import ItemRow from '../components/ItemRow.vue';
import ItemSheet from '../components/ItemSheet.vue';
import ItemTile from '../components/ItemTile.vue';
import UiIcon from '../components/UiIcon.vue';

const props = defineProps<{ id: string }>();
const { list } = useLiveList(() => props.id);
const { setChecked, remove } = useListWrites(() => props.id);

const format = computed(() => ({ decimal: decimal.value, language: language.value }));
const groups = computed(() => (list.value ? groupOpen(list.value, format.value) : []));
const done = computed(() => (list.value ? recent(list.value, format.value) : []));
const open = computed(() => groups.value.reduce((n, g) => n + g.entries.length, 0));
const showAll = ref(false);
// "3 offen, 2 nicht synchronisiert": the only sign of being offline, nothing is blocked
const sub = computed(() => {
  if (!list.value) return '';
  const waiting = unsynced(props.id);
  return (open.value ? t('open', open.value) : t('nothingOpen')) + (waiting ? `, ${t('unsynced', waiting)}` : '');
});
const shownDone = computed(() => (showAll.value ? done.value : done.value.slice(0, 12)));

// A list where nothing has an icon is a plain checklist; it starts as rows.
const checklist = computed(() => !!list.value && listType(list.value, settings.kinds[props.id]) === 'text');
const view = computed(() => settings.views[props.id] ?? (checklist.value ? 'rows' : 'grid'));
const Entry = computed(() => (view.value === 'grid' ? ItemTile : ItemRow));

watchEffect(() => { if (list.value) settings.lastList = props.id; });

const box = ref<HTMLElement>();
/** The entry in motion and the look it has while moving: 'stamped', then 'was-open' or 'was-quiet'. */
const moving = ref<{ id: string; state: string } | null>(null);
const stateOf = (id: string) => (moving.value?.id === id ? moving.value.state : undefined);
let busy = false;

// A long press opens the details. The tap that would follow it is swallowed.
const detailId = ref<string | null>(null);
const detail = computed(() => list.value?.listItems.find(i => i.id === detailId.value && !i.checked));
let timer = 0, held = false, start = { x: 0, y: 0 };
function down(event: PointerEvent) {
  const id = (event.target as Element).closest<HTMLElement>('[data-id]')?.dataset.id;
  held = false;
  if (!id) return;
  start = { x: event.clientX, y: event.clientY };
  timer = window.setTimeout(() => { held = true; navigator.vibrate?.(12); detailId.value = id; }, 450);
}
const move = (event: PointerEvent) => { if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) clearTimeout(timer); };
const up = () => clearTimeout(timer);
// A right click with the mouse is the long press of the desktop.
function context(event: MouseEvent) {
  clearTimeout(timer);
  const id = (event.target as Element).closest<HTMLElement>('[data-id]')?.dataset.id;
  if (id) detailId.value = id;
}

async function tap(event: MouseEvent) {
  const el = (event.target as Element).closest<HTMLElement>('[data-id]');
  const id = el?.dataset.id;
  const item = list.value?.listItems.find(i => i.id === id);
  if (held) { held = false; return; }
  if (!el || !id || !item || !box.value || busy) return;
  busy = true;
  if (!item.checked) {
    navigator.vibrate?.(8);
    const r = el.getBoundingClientRect();
    if (event.clientX || event.clientY) {
      el.style.setProperty('--tx', `${event.clientX - r.left}px`);
      el.style.setProperty('--ty', `${event.clientY - r.top}px`);
    }
    moving.value = { id, state: 'stamped' };
    await el.animate([{ transform: 'scale(1)' }, { transform: `scale(${view.value === 'grid' ? .92 : .975})`, offset: .45 }, { transform: 'scale(1)' }], { duration: ms(240), easing: 'ease-out' }).finished;
    await wait(150);
    await flip(box.value, () => { moving.value = { id, state: 'was-open' }; setChecked(item, true); }, id);
  } else {
    navigator.vibrate?.(5);
    await el.animate([{ transform: 'scale(1)' }, { transform: `scale(${view.value === 'grid' ? 1.07 : 1.02})` }], { duration: ms(130), easing: 'ease-out' }).finished;
    await flip(box.value, () => { moving.value = { id, state: 'was-quiet' }; setChecked(item, false); }, id, view.value === 'grid');
  }
  setTimeout(() => { if (moving.value?.id === id) moving.value = null; }, ms(200));
  setTimeout(() => { busy = false; }, ms(380));
}

// The menu behind the three dots: what concerns only this list.
const menu = ref(false);
function clearDone() {
  for (const item of list.value?.listItems.filter(i => i.checked) ?? []) remove(item);
  menu.value = false;
}
function setKind(kind: 'food' | 'text') {
  settings.kinds[props.id] = kind;
  menu.value = false;
}

async function toggleView() {
  if (!box.value) return;
  await flip(box.value, () => { settings.views[props.id] = view.value === 'grid' ? 'rows' : 'grid'; });
  box.value.animate([{ opacity: .35 }, { opacity: 1 }], { duration: ms(260), easing: 'ease-out' });
}
</script>

<template>
  <AppHeader :title="list?.name ?? ''" :sub="sub">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="goUp({ name: 'lists' })"><UiIcon name="back" /></button>
    </template>
    <button class="ib" data-press :aria-label="view === 'grid' ? t('showAsRows') : t('showAsTiles')" @click="toggleView">
      <UiIcon :name="view === 'grid' ? 'rows' : 'grid'" />
    </button>
    <button class="ib" data-press :aria-label="t('menu')" :aria-expanded="menu" @click="menu = !menu"><UiIcon name="dots" /></button>
  </AppHeader>

  <template v-if="menu">
    <div class="menu-veil" @click="menu = false" />
    <div class="pop" role="menu">
      <button class="line" role="menuitem" data-press :disabled="!done.length" @click="clearDone"><span>{{ t('clearDone') }}</span></button>
      <p>{{ t('listKind') }}</p>
      <button class="line" role="menuitemradio" :aria-checked="!checklist" data-press @click="setKind('food')"><span>{{ t('kindFood') }}</span><UiIcon v-if="!checklist" name="check" :weight="2.6" /></button>
      <button class="line" role="menuitemradio" :aria-checked="checklist" data-press @click="setKind('text')"><span>{{ t('kindText') }}</span><UiIcon v-if="checklist" name="check" :weight="2.6" /></button>
    </div>
  </template>

  <main v-if="list" ref="box" class="page docked" @click="tap" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @contextmenu.prevent="context">
    <InstallCard style="margin: 10px 0 0" />
    <template v-for="group in groups" :key="group.key">
      <h2 v-if="group.name || groups.length > 1" class="cat" :style="{ '--h': group.hue ?? 0 }">
        <i v-if="group.hue !== null" />{{ group.name || t('other') }}
      </h2>
      <div v-else style="height: 8px" />
      <div :class="view === 'grid' ? 'grid' : 'card rows'">
        <component :is="Entry" v-for="entry in group.entries" :key="entry.id" :entry="entry" :state="stateOf(entry.id)" :checklist="checklist" />
      </div>
    </template>

    <div v-if="!open" class="lead">
      <h2>{{ done.length ? t('allDone') : t('emptyList') }}</h2>
      <p v-if="done.length">{{ t('allDoneHint') }}</p>
    </div>

    <template v-if="done.length">
      <h2 class="cat">{{ t('recentlyUsed') }}</h2>
      <div :class="view === 'grid' ? 'grid' : 'card rows quiet'">
        <component :is="Entry" v-for="entry in shownDone" :key="entry.id" :entry="entry" quiet :state="stateOf(entry.id)" :checklist="checklist" />
      </div>
      <button v-if="done.length > shownDone.length" class="more" data-press @click.stop="showAll = true">{{ t('showMore') }}</button>
    </template>
  </main>

  <ItemSheet v-if="detail && list" :item="detail" :list="list" @close="detailId = null" />

  <div class="dock-fade" />
  <RouterLink class="dock" data-press :to="{ name: 'add', params: { id } }">
    <span>{{ t('addItem') }}</span>
    <i class="fab"><UiIcon name="plus" :weight="2.4" /></i>
  </RouterLink>
</template>

<style scoped>
.menu-veil { position: fixed; inset: 0; z-index: 14; }
.pop {
  position: fixed; z-index: 15; top: calc(66px + env(safe-area-inset-top)); right: max(14px, calc((100vw - 720px) / 2 + 14px)); width: 252px; padding: 6px 18px;
  border-radius: var(--r-m); background: var(--sheet); border: 1px solid var(--tile-brd); box-shadow: var(--shadow-pop);
  -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); animation: drop .2s cubic-bezier(.2, .9, .25, 1);
}
@keyframes drop { from { opacity: 0; transform: translateY(-6px) scale(.97); } }
.pop p { font-size: .8125rem; color: var(--ink2); border-top: 1px solid var(--hair); padding: 14px 0 2px; }
.pop .line { width: 100%; text-align: left; font: inherit; color: inherit; }
.pop p + .line { border-top: 0; }
.pop .line:disabled { color: var(--ink3); cursor: default; }
.pop .line :deep(svg) { width: 20px; height: 20px; color: var(--ink); }
</style>
