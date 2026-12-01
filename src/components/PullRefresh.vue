<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { refreshNow } from '../api/lists';
import { t } from '../i18n';
import DuookMark from './DuookMark.vue';

// Pulling a page down at its top fetches everything on it anew and sends what is still waiting. The app asks
// Mealie every few seconds anyway, so this is for the moment one does not want to wait, and for what that asking
// cannot see (a food's new category, another order of the categories).
// What comes down from under the header with the finger is the app's own mark (DuookMark.vue): the ring draws itself
// and the disc grows as the finger pulls. Let go past the mark and the two circle each other; when the answer is
// there the disc gets its tick, as on the app's icon, and the mark goes back up.
// Behind the mark the upper part of the page goes soft as it is pulled, so the mark stands clear of what is on the page.
const client = useQueryClient();
const MARK = 64;
const pull = ref(0), busy = ref(false), done = ref(false), held = ref(false);
let home = () => {};
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
let start: number | null = null;

function down(event: TouchEvent) {
  // only from the very top of the page, with one finger, and not while a sheet lies over the page
  const free = !busy.value && !done.value && scrollY <= 0 && event.touches.length === 1 && !document.querySelector('.veil');
  start = free ? event.touches[0]!.clientY : null;
}
function move(event: TouchEvent) {
  if (start === null) return;
  const by = event.touches[0]!.clientY - start;
  if (scrollY > 0) { start = null; pull.value = 0; held.value = false; return; } // the page scrolled after all
  const was = pull.value;
  held.value = by > 0;
  pull.value = Math.max(0, Math.min(96, by * .45)); // the mark follows at less than half the finger's way, and not for ever
  if (was < MARK && pull.value >= MARK) navigator.vibrate?.(8);
}
async function up() {
  if (start === null) return;
  start = null; held.value = false;
  if (pull.value < MARK) { pull.value = 0; return; }
  busy.value = true; pull.value = MARK;
  // long enough to be seen even where Mealie answers at once
  await Promise.all([refreshNow(client), wait(500)]);
  // the two finish their round, so the tick lands in a disc that is back in its place (no round where motion is reduced)
  await Promise.race([new Promise<void>(resolve => { home = resolve; }), wait(1100)]);
  busy.value = false; done.value = true;
  await wait(650);
  pull.value = 0;
  await wait(300);
  done.value = false;
}

onMounted(() => {
  addEventListener('touchstart', down, { passive: true }); addEventListener('touchmove', move, { passive: true });
  addEventListener('touchend', up); addEventListener('touchcancel', up);
});
onBeforeUnmount(() => {
  removeEventListener('touchstart', down); removeEventListener('touchmove', move);
  removeEventListener('touchend', up); removeEventListener('touchcancel', up);
});
</script>

<template>
  <div class="haze" :class="{ held }" :style="{ opacity: busy || done ? 1 : Math.min(1, pull / MARK) }" />
  <div class="pull" :class="{ held }" :role="busy ? 'status' : undefined" :aria-label="busy ? t('refreshing') : undefined" :style="{ transform: `translateY(${pull}px)`, opacity: Math.min(1, pull / 36) }">
    <DuookMark :progress="busy || done ? 1 : pull / MARK" :busy="busy" :done="done" :held="held" @round="home()" />
  </div>
</template>

<style scoped>
/* The page behind the mark, blurred and a little paler, over most of the screen and thinning out downwards in many
   small steps, so no edge shows where it ends. Its strength is fixed and only its opacity follows the pull: a blur
   that changes with every frame would stutter. */
.haze {
  position: fixed; z-index: 8; left: 0; right: 0; top: 0; height: min(72dvh, 560px); pointer-events: none;
  --fade: linear-gradient(#000 22%, rgb(0 0 0 / .86) 36%, rgb(0 0 0 / .62) 50%, rgb(0 0 0 / .36) 64%, rgb(0 0 0 / .15) 78%, rgb(0 0 0 / .04) 90%, transparent);
  background: linear-gradient(color-mix(in oklch, var(--app-base) 62%, transparent) 16%, transparent 85%);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  -webkit-mask-image: var(--fade); mask-image: var(--fade);
  transition: opacity .3s;
}
.haze.held { transition: none; }
/* A small sheet of the app's glass. At rest it sits unseen behind the header; pulled, it comes out below it. */
.pull {
  position: fixed; z-index: 9; left: 50%; top: calc(26px + env(safe-area-inset-top)); width: 84px; height: 44px; margin-left: -42px;
  display: grid; place-items: center; border-radius: 999px; background: var(--sheet); border: 1px solid var(--tile-brd); box-shadow: var(--shadow-pop);
  -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); pointer-events: none;
  transition: transform .3s cubic-bezier(.2, .9, .25, 1), opacity .3s;
}
.pull.held { transition: none; }
</style>
