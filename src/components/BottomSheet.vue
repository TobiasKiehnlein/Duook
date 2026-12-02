<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { ms } from '../flip';

// A sheet that rises from the lower edge over the dimmed page. A tap beside it, Escape and "back" close it, and so
// does dragging it down by its top or by anything inside that carries data-grab.
defineOptions({ inheritAttrs: false });
defineProps<{ label: string }>();
const emit = defineEmits<{ close: [] }>();

// dragging: far or fast enough closes the sheet, anything less springs back
const sheet = ref<HTMLElement>(), veil = ref<HTMLElement>();
let closing = false;
async function close(from = 0) {
  if (closing || !sheet.value || !veil.value) return;
  closing = true;
  const dim = getComputedStyle(veil.value).opacity;
  veil.value.style.opacity = '';
  veil.value.animate([{ opacity: dim }, { opacity: 0 }], { duration: ms(220), fill: 'forwards' });
  await sheet.value.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(100%)' }], { duration: ms(220), easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }).finished;
  emit('close');
}
let drag: { from: number; y: number; at: number; speed: number } | null = null;
function place(y: number) {
  sheet.value!.style.transform = y ? `translateY(${y}px)` : '';
  veil.value!.style.opacity = y > 0 ? String(1 - y / sheet.value!.offsetHeight) : '';
}
function grabDown(event: PointerEvent) {
  const target = event.target as Element;
  if (closing || !target.closest('.grabzone, [data-grab]') || target.closest('a, button, input, select')) return;
  sheet.value!.setPointerCapture(event.pointerId);
  drag = { from: event.clientY, y: 0, at: event.timeStamp, speed: 0 };
}
function grabMove(event: PointerEvent) {
  if (!drag) return;
  const dy = event.clientY - drag.from, y = dy > 0 ? dy : Math.max(dy * .2, -innerHeight * .25); // pulling upwards gives only a little, and never more than lies below the edge
  drag.speed = drag.speed * .5 + ((y - drag.y) / Math.max(1, event.timeStamp - drag.at)) * .5;
  drag.y = y; drag.at = event.timeStamp;
  place(y);
}
function grabUp() {
  if (!drag) return;
  const { y, speed } = drag;
  drag = null;
  if (y > sheet.value!.offsetHeight * .3 || speed > .6) return close(y);
  const dim = getComputedStyle(veil.value!).opacity;
  place(0);
  veil.value!.animate([{ opacity: dim }, { opacity: 1 }], { duration: ms(300) });
  sheet.value!.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: ms(460), easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
}

// Android's back gesture and Escape close the sheet instead of leaving the page (CloseWatcher, Chrome only).
// Elsewhere Escape is handled by hand and "back" leaves the page.
const Watcher = (window as { CloseWatcher?: new () => { onclose: (() => void) | null; destroy(): void } }).CloseWatcher;
const watcher = Watcher && new Watcher();
if (watcher) watcher.onclose = () => close();
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !watcher) close(); };
// in the Android app the back button arrives as an event of its own (src/native.ts)
const onBack = (e: Event) => { e.preventDefault(); close(); };
onMounted(() => { addEventListener('keydown', onKey); addEventListener('duook:back', onBack); });
onBeforeUnmount(() => { removeEventListener('keydown', onKey); removeEventListener('duook:back', onBack); watcher?.destroy(); });

// The page behind stays where it is: only the sheet moves. Nothing is locked for that, because whatever was (the
// root's overflow, touch-action on the veil) left Chrome unable to scroll the page once the sheet was gone. The
// gestures that would move the page are just not let through: all of them on the veil, and on the sheet those it
// cannot use itself. A sheet long enough to scroll keeps them and ends its scrolling at its own edge (CSS).
// A slider inside keeps its gesture as well: stopped here, it would not follow the finger.
const still = (event: Event) => {
  if ((event.target as Element).closest?.('input[type="range"]')) return;
  if (event.cancelable && sheet.value && sheet.value.scrollHeight <= sheet.value.clientHeight) event.preventDefault();
};

/** Closes the sheet with its animation; resolves when it is gone. */
defineExpose({ close });
</script>

<template>
  <div ref="veil" class="veil" @click="close()" @touchmove.prevent @wheel.prevent />
  <section ref="sheet" class="sheet" v-bind="$attrs" role="dialog" aria-modal="true" :aria-label="label" @pointerdown="grabDown" @pointermove="grabMove" @pointerup="grabUp" @pointercancel="grabUp" @touchmove="still" @wheel="still">
    <div class="grabzone"><div class="grab" /></div>
    <slot />
  </section>
</template>

<style scoped>
.veil { position: fixed; inset: 0; z-index: 20; background: var(--dim); animation: fade .25s ease-out; }
.sheet {
  /* part of the sheet lies below the screen edge, so pulling it up or springing back past its place shows no lower edge */
  --under: 30dvh;
  position: fixed; z-index: 21; left: 0; right: 0; bottom: calc(-1 * var(--under)); max-width: 480px; max-height: calc(88dvh + var(--under)); overflow-y: auto; overscroll-behavior: contain; /* a long sheet's scrolling ends at its own edge */ margin: 0 auto;
  padding: 0 20px calc(22px + var(--under) + env(safe-area-inset-bottom)); border-radius: var(--r-l) var(--r-l) 0 0; background: var(--sheet);
  border-top: 1px solid var(--tile-brd); box-shadow: var(--shadow-pop); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass);
  animation: rise .34s cubic-bezier(.2, .9, .25, 1);
}
@keyframes rise { from { transform: translateY(100%); } }
@keyframes fade { from { opacity: 0; } }
/* The handle: taller than it looks, and reaching a little over what follows, so a thumb finds it without aiming. */
.grabzone { position: relative; margin: 0 -20px; padding: 12px 0 10px; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.grabzone::after { content: ""; position: absolute; inset: 0 0 -12px; }
.grab { width: 44px; height: 5px; border-radius: 3px; background: var(--ink3); margin: 0 auto; }
</style>
