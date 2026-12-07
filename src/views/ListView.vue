<script setup lang="ts">
import { goUp, router } from '../router';
import { useAwake } from '../awake';
import { computed, ref, watch, watchEffect } from 'vue';
import { unsynced, useLists, useListWrites, useLiveList } from '../api/lists';
import { flip, ms, wait } from '../flip';
import { useLongPress } from '../long-press';
import { decimal, language, t } from '../i18n';
import { groupOpen, isChecklist, recent } from '../list-model';
import { settings } from '../settings';
import AppHeader from '../components/AppHeader.vue';
import InstallCard from '../components/InstallCard.vue';
import ItemRow from '../components/ItemRow.vue';
import DuookMark from '../components/DuookMark.vue';
import HistorySheet from '../components/HistorySheet.vue';
import ItemSheet from '../components/ItemSheet.vue';
import PullRefresh from '../components/PullRefresh.vue';
import ItemTile from '../components/ItemTile.vue';
import UiIcon from '../components/UiIcon.vue';

const props = defineProps<{ id: string }>();
const { list, query } = useLiveList(() => props.id);
const { setChecked, remove } = useListWrites(() => props.id);

const format = computed(() => ({ decimal: decimal.value, language: language.value }));
const groups = computed(() => (list.value ? groupOpen(list.value, format.value) : []));
const done = computed(() => (list.value ? recent(list.value, format.value) : []));
const open = computed(() => groups.value.reduce((n, g) => n + g.entries.length, 0));
const showAll = ref(false);
// The last open entry was just checked off, here and now: that moment gets its fireworks. Opening a list that is
// already finished does not, and says it plainly: at home, about to add something, nobody has just made it.
const finished = ref(false);
watch(open, (now, before) => {
  finished.value = before > 0 && now === 0 && done.value.length > 0;
  if (finished.value) navigator.vibrate?.([8, 70, 14]);
});
// "3 offen, 2 nicht synchronisiert": the only sign of being offline, nothing is blocked
const sub = computed(() => {
  if (!list.value) return '';
  const waiting = unsynced(props.id);
  return (open.value ? t('open', open.value) : t('nothingOpen')) + (waiting ? `, ${t('unsynced', waiting)}` : '');
});
const shownDone = computed(() => (showAll.value ? done.value : done.value.slice(0, 12)));

// A list without any food on it is a plain checklist: in rows it shows a circle to tick instead of an icon.
const checklist = computed(() => !!list.value && isChecklist(list.value));
const view = computed(() => settings.view);
const Entry = computed(() => (view.value === 'grid' ? ItemTile : ItemRow));

watchEffect(() => { if (list.value) settings.lastList = props.id; });
useAwake();
// A list that is gone from Mealie, deleted here or by somebody else, has no page: back to the overview.
// The device forgets it, or every start would lead here again.
const lists = useLists();
watchEffect(() => {
  if (!lists.data.value || lists.data.value.some(l => l.id === props.id)) return;
  if (settings.lastList === props.id) settings.lastList = '';
  if (settings.primaryList === props.id) settings.primaryList = '';
  router.replace({ name: 'lists' });
});

const box = ref<HTMLElement>();
/** The entry in motion and the look it has while moving: 'stamped', then 'was-open' or 'was-quiet'. */
const moving = ref<{ id: string; state: string } | null>(null);
const stateOf = (id: string) => (moving.value?.id === id ? moving.value.state : undefined);
let busy = false;

// A long press (or right click) opens the details. On something already checked off it first puts the
// entry back on the list, so the details are there to be changed.
const detailId = ref<string | null>(null);
const detail = computed(() => list.value?.listItems.find(i => i.id === detailId.value && !i.checked));
const press = useLongPress(async id => {
  const item = list.value?.listItems.find(i => i.id === id);
  if (!item) return;
  if (item.checked && box.value) await flip(box.value, () => setChecked(item, false), id, view.value === 'grid');
  detailId.value = id;
});

async function tap(event: MouseEvent) {
  const el = (event.target as Element).closest<HTMLElement>('[data-id]');
  const id = el?.dataset.id;
  const item = list.value?.listItems.find(i => i.id === id);
  if (press.swallow()) return;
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
    // with "recently used" folded away there is no place to glide to: the entry bows out where it is
    if (!settings.recentOpen) await el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.84)' }], { duration: ms(220), easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }).finished;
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
const menu = ref(false), history = ref(false);
function clearDone() {
  remove(list.value?.listItems.filter(i => i.checked) ?? []);
  menu.value = false;
}

// Without category headings the list is one run of entries, in the same order and colours.
const shown = computed(() => (settings.categoryHeadings ? groups.value : open.value ? [{ key: 'all', name: '', hue: null, entries: groups.value.flatMap(g => g.entries) }] : []));
async function toggleHeadings() {
  if (box.value) await flip(box.value, () => { settings.categoryHeadings = !settings.categoryHeadings; });
}

async function toggleView() {
  if (!box.value) return;
  await flip(box.value, () => { settings.view = view.value === 'grid' ? 'rows' : 'grid'; });
  box.value.animate([{ opacity: .35 }, { opacity: 1 }], { duration: ms(260), easing: 'ease-out' });
}
</script>

<template>
  <AppHeader :title="list?.name ?? ''" :sub="sub">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="goUp({ name: 'lists' })"><UiIcon name="back" /></button>
    </template>
    <button class="ib" :class="{ off: !settings.categoryHeadings }" data-press :aria-label="t('categoryHeadings')" :aria-pressed="settings.categoryHeadings" @click="toggleHeadings">
      <UiIcon name="headings" />
    </button>
    <button class="ib" data-press :aria-label="view === 'grid' ? t('showAsRows') : t('showAsTiles')" @click="toggleView">
      <UiIcon :name="view === 'grid' ? 'rows' : 'grid'" />
    </button>
    <button class="ib dots" data-press :aria-label="t('menu')" :aria-expanded="menu" @click="menu = !menu"><UiIcon name="dots" /></button>
  </AppHeader>

  <div v-if="menu" class="menu-veil" @click="menu = false" />
  <Transition name="pop">
    <div v-if="menu" class="pop" role="menu">
      <button class="line" role="menuitem" data-press :disabled="!done.length" @click="clearDone"><span>{{ t('clearDone') }}</span></button>
      <button class="line" role="menuitem" data-press @click="menu = false; history = true"><span>{{ t('history') }}</span></button>
      <RouterLink class="line" role="menuitem" data-press :to="{ name: 'listEdit', params: { id } }"><span>{{ t('editList') }}</span></RouterLink>
    </div>
  </Transition>
  <HistorySheet v-if="history && list" :list="list" :format="format" @close="history = false" />

  <PullRefresh />
  <main v-if="list" ref="box" class="page docked" @click="tap" v-on="press.on">
    <InstallCard style="margin: 10px 0 0" />
    <template v-for="group in shown" :key="group.key">
      <h2 v-if="settings.categoryHeadings && (group.name || groups.length > 1)" class="cat" :data-glide="`cat ${group.key}`" :style="{ '--h': group.hue ?? 0 }">
        <i v-if="group.hue !== null" />{{ group.name || t('other') }}
      </h2>
      <div v-else style="height: 8px" />
      <div :class="view === 'grid' ? 'grid' : 'card rows'">
        <component :is="Entry" v-for="entry in group.entries" :key="entry.id" :entry="entry" :state="stateOf(entry.id)" :checklist="checklist" />
      </div>
    </template>

    <!-- Nothing open. Everything bought: the app's mark draws itself and gets its tick, once, as the last entry goes.
         A list that never had anything on it: the mark with its disc still open, in the middle of the empty page. -->
    <div v-if="!open" class="lead" data-glide="lead" :class="{ bare: !done.length }">
      <DuookMark class="cheer" intro :done="!!done.length" :open="!done.length" :burst="finished" />
      <h2>{{ !done.length ? t('emptyList') : finished ? t('allDone') : t('allChecked') }}</h2>
      <p>{{ finished ? t('allDoneHint') : t('emptyListHint') }}</p>
    </div>

    <template v-if="done.length">
      <h2 class="past" data-glide="past">
        <button data-press :aria-expanded="settings.recentOpen" @click.stop="settings.recentOpen = !settings.recentOpen">
          <span>{{ t('recentlyUsed') }}</span>
          <em :key="done.length">{{ done.length }}</em>
          <i />
          <UiIcon name="down" :weight="2.2" />
        </button>
      </h2>
      <div class="fold" :class="{ shut: !settings.recentOpen }">
        <div :inert="!settings.recentOpen">
          <div class="folded">
            <div :class="view === 'grid' ? 'grid' : 'card rows quiet'">
              <component :is="Entry" v-for="entry in shownDone" :key="entry.id" :entry="entry" quiet :state="stateOf(entry.id)" :checklist="checklist" />
            </div>
            <button v-if="done.length > shownDone.length" class="more" data-press @click.stop="showAll = true">{{ t('showMore') }}</button>
          </div>
        </div>
      </div>
    </template>
  </main>
  <!-- the very first time a list is fetched there is nothing to show yet -->
  <main v-else-if="query.isLoading.value" class="page"><div class="waiting"><DuookMark busy /></div></main>


  <ItemSheet v-if="detail && list" :item="detail" :list="list" @close="detailId = null" />

  <div class="dock-fade" />
  <RouterLink class="dock" data-press :to="{ name: 'add', params: { id } }">
    <span>{{ t('addItem') }}</span>
    <i class="fab"><UiIcon name="plus" :weight="2.4" /></i>
  </RouterLink>
</template>

<style scoped>
.cheer { --mark: 40px; display: block; margin: 8px 0 14px; }
.lead p { max-width: 30em; text-wrap: balance; }
/* an empty list has the page to itself: its few words stand in the middle of it */
.bare { min-height: 54dvh; display: grid; place-content: center; justify-items: center; text-align: center; padding: 0 24px; }
.bare .cheer { --mark: 52px; margin-bottom: 22px; }
/* a switch in the header that is off */
.ib.off { color: var(--ink3); opacity: .6; }
.ib { transition: color .3s, opacity .3s; }
.menu-veil { position: fixed; inset: 0; z-index: 14; }
.pop {
  position: fixed; z-index: 15; top: calc(66px + env(safe-area-inset-top)); right: max(14px, calc((100vw - 720px) / 2 + 14px)); width: 252px; padding: 6px 18px;
  border-radius: var(--r-m); background: var(--sheet); border: 1px solid var(--tile-brd); box-shadow: var(--shadow-pop);
  -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass);
  /* it grows out of the three dots above its right corner */
  transform-origin: calc(100% - 24px) -18px;
}
.pop-enter-active { transition: transform .36s cubic-bezier(.3, 1.4, .5, 1), opacity .16s; }
.pop-leave-active { transition: transform .16s cubic-bezier(.4, 0, 1, 1), opacity .16s; }
.pop-enter-from { opacity: 0; transform: scale(.45); }
.pop-leave-to { opacity: 0; transform: scale(.8); }
/* its lines follow one after the other */
.pop-enter-active .line { animation: line .3s cubic-bezier(.2, .9, .25, 1) both; }
.pop-enter-active .line:nth-child(2) { animation-delay: .06s; }
.pop-enter-active .line:nth-child(3) { animation-delay: .12s; }
@keyframes line { from { opacity: 0; transform: translateY(-8px); } }
/* the dots lie down while the menu is open */
.dots :deep(svg) { transition: transform .36s cubic-bezier(.3, 1.4, .5, 1); }
.dots[aria-expanded="true"] :deep(svg) { transform: rotate(90deg); }
@media (prefers-reduced-motion: reduce) { .pop-enter-active, .pop-leave-active, .dots :deep(svg) { transition: none; } .pop-enter-active .line { animation: none; } }
.pop p { font-size: .8125rem; color: var(--ink2); border-top: 1px solid var(--hair); padding: 14px 0 2px; }
.pop .line { width: 100%; text-align: left; font: inherit; color: inherit; text-decoration: none; }
.pop p + .line { border-top: 0; }
.pop .line:disabled { color: var(--ink3); cursor: default; }
.pop .line :deep(svg) { width: 20px; height: 20px; color: var(--ink); }
</style>
