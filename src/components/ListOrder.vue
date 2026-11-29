<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { flip } from '../flip';
import { t } from '../i18n';
import { iconOf } from '../list-icons';
import ListIcon from './ListIcon.vue';
import UiIcon from './UiIcon.vue';

// The lists in the order chosen for the overview. A row is moved by dragging its handle, or with the
// arrow keys while the handle has the focus. The field at the start of a row is the list's icon; it leads to choosing one.
// The eye leaves a list out of the overview on this device.
const props = defineProps<{ lists: { id: string; name?: string | null; extras?: Record<string, unknown> | null }[]; hidden: string[] }>();
const emit = defineEmits<{ order: [ids: string[]]; hide: [id: string] }>();

const box = ref<HTMLElement>();
/** The row being dragged: where it started, where it would land, and how far the finger has moved. */
const drag = ref<{ from: number; to: number; dy: number; height: number; start: number } | null>(null);

function down(event: PointerEvent, index: number) {
  const handle = event.currentTarget as HTMLElement;
  handle.setPointerCapture(event.pointerId);
  drag.value = { from: index, to: index, dy: 0, height: handle.closest<HTMLElement>('[data-id]')!.offsetHeight, start: event.clientY };
}
function move(event: PointerEvent) {
  const d = drag.value;
  if (!d) return;
  d.dy = Math.min((props.lists.length - 1 - d.from) * d.height, Math.max(-d.from * d.height, event.clientY - d.start));
  d.to = d.from + Math.round(d.dy / d.height);
}
function up() {
  const d = drag.value;
  if (d) place(d.from, d.to);
}
/** Where a row sits while another one is dragged past it. */
function shift(index: number) {
  const d = drag.value;
  if (!d) return undefined;
  if (index === d.from) return `translateY(${d.dy}px)`;
  if (d.from < index && index <= d.to) return `translateY(${-d.height}px)`;
  if (d.to <= index && index < d.from) return `translateY(${d.height}px)`;
  return undefined;
}

/** Commits a move; the rows glide from where they are to their new places. */
async function place(from: number, to: number) {
  const ids = props.lists.map(l => l.id);
  ids.splice(to, 0, ...ids.splice(from, 1));
  if (!box.value) return;
  await flip(box.value, () => { drag.value = null; if (to !== from) emit('order', ids); });
}
async function key(event: KeyboardEvent, index: number) {
  const to = index + (event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0);
  if (to === index || to < 0 || to >= props.lists.length) return;
  event.preventDefault();
  const id = props.lists[index]!.id;
  await place(index, to);
  await nextTick();
  box.value?.querySelector<HTMLElement>(`[data-id="${id}"] .grip`)?.focus(); // the handle keeps the focus, to go on moving
}
</script>

<template>
  <div ref="box" class="order" :class="{ dragging: drag }">
    <div v-for="(l, index) in lists" :key="l.id" class="line" :class="{ held: drag?.from === index, off: hidden.includes(l.id) }" :data-id="l.id" :style="{ transform: shift(index) }">
      <RouterLink class="choose" data-press :to="{ name: 'listIcon', params: { id: l.id } }" :aria-label="t('iconFor', l.name ?? '')">
        <ListIcon v-if="iconOf(l)" :icon="iconOf(l)!" />
        <i v-else class="none"><UiIcon name="plus" /></i>
      </RouterLink>
      <span>{{ l.name }}</span>
      <button class="eye" data-press :aria-label="t(hidden.includes(l.id) ? 'showList' : 'hideList', l.name ?? '')" :aria-pressed="hidden.includes(l.id)" @click="emit('hide', l.id)">
        <UiIcon :name="hidden.includes(l.id) ? 'eyeOff' : 'eye'" />
      </button>
      <button class="grip" :aria-label="t('moveList', l.name ?? '')" @pointerdown="down($event, index)" @pointermove="move" @pointerup="up" @pointercancel="up" @keydown="key($event, index)">
        <UiIcon name="grip" />
      </button>
    </div>
  </div>
</template>

<style scoped>
/* Not a run of settings but one thing to arrange: the lists sit in a recessed field of their own,
   closer together and in smaller type than the settings around it. */
.order { margin: 2px 0 14px; padding: 2px 6px 2px 14px; border-radius: var(--r-c); background: var(--field); }
.line { position: relative; min-height: 46px; gap: 8px; font-size: .9375rem; }
/* rows make room smoothly; the held one follows the finger exactly */
.dragging .line:not(.held) { transition: transform .24s cubic-bezier(.2, .9, .25, 1); }
.held { z-index: 1; border-top-color: transparent; border-radius: 12px; background: var(--solid); box-shadow: var(--shadow-pop); padding: 0 6px 0 14px; margin: 0 -6px 0 -14px; }
.held + .line { border-top-color: transparent; }
.line span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
button { flex: none; display: grid; place-items: center; width: 44px; height: 44px; color: var(--ink3); }
.grip { margin-left: -8px; cursor: grab; touch-action: none; }
.held .grip { cursor: grabbing; color: var(--ink); }
/* a list left out of the overview: its icon and name step back, the closed eye stays clear */
.off span, .off .choose { opacity: .45; }
.line span, .choose { transition: opacity .3s; }
.off .eye { color: var(--ink2); }
button svg { width: 20px; height: 20px; }
.choose { --size: 32px; flex: none; display: grid; place-items: center; width: 40px; height: 44px; margin-left: -6px; color: var(--ink3); }
.choose .none { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 30%; border: 1.5px dashed var(--ink3); }
.choose .none svg { width: 14px; height: 14px; }
</style>
