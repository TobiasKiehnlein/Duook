<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { refreshNow } from '../api/lists';
import { t } from '../i18n';

// Pulling a page down at its top fetches everything on it anew and sends what is still waiting. The app asks
// Mealie every few seconds anyway, so this is for the moment one does not want to wait, and for what that asking
// cannot see (a food's new category, another order of the categories).
// What comes down from under the header with the finger is the app's own mark, the two "o" of its name: the ring
// draws itself and the disc grows as the finger pulls. Let go past the mark and the two circle each other, seen
// from the side: one passes in front, larger, the other behind, smaller. When the answer is there the disc gets
// its tick, as on the app's icon, and the mark goes back up.
// Behind the mark the upper part of the page goes soft as it is pulled, so the mark stands clear of what is on the page.
const client = useQueryClient();
const MARK = 64;
const pull = ref(0), busy = ref(false), done = ref(false), held = ref(false), disc = ref<SVGCircleElement>();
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
  await Promise.race([new Promise(resolve => disc.value?.addEventListener('animationiteration', resolve, { once: true })), wait(1100)]);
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
  <div
    class="pull" :class="{ busy, done, held }" :role="busy ? 'status' : undefined" :aria-label="busy ? t('refreshing') : undefined"
    :style="{ transform: `translateY(${pull}px)`, opacity: Math.min(1, pull / 36), '--p': busy || done ? 1 : Math.min(1, pull / MARK) }"
  >
    <svg viewBox="0 0 56 28" aria-hidden="true">
      <circle class="ring" cx="14" cy="14" r="8.75" pathLength="1" />
      <circle ref="disc" class="disc" cx="42" cy="14" r="11" />
      <!-- the ring once more, above the disc: shown for the half of the round in which it passes in front -->
      <circle class="ring over" cx="14" cy="14" r="8.75" />
      <path class="tick" d="M37.3 14.5l3.3 3.2 6.1-6.5" pathLength="1" />
    </svg>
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
svg { width: 56px; height: 28px; overflow: visible; }
/* the ring is drawn from the top as far as the pull has got, the disc grows with it */
.ring { fill: none; stroke: var(--ink); stroke-width: 4.5; stroke-dasharray: 1.03 1; stroke-dashoffset: calc(1 - var(--p)); transform: rotate(-90deg); transform-origin: 14px 14px; }
.disc { fill: var(--accent-ui); transform: scale(var(--p)); transform-origin: 42px 14px; }
.tick { fill: none; stroke: var(--on-accent); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; }
.pull:not(.held) .ring, .pull:not(.held) .disc { transition: stroke-dashoffset .25s, transform .25s cubic-bezier(.3, 1.5, .5, 1); }
.ring.over { stroke-dasharray: none; opacity: 0; }
/* One round: each goes across to the other's place and back, the ring in front on the way there, behind on the way
   back. Sideways it is slowest at the ends, in size it is slowest in the middle, hence two animations with their own pace. */
.busy .ring { animation: across 1s infinite, nearer 1s infinite; }
.busy .disc { animation: across 1s infinite, farther 1s infinite; --to: -28px; --half: -14px; }
.busy .ring.over { animation: across 1s infinite, nearer 1s infinite, front 1s step-end infinite; }
@keyframes across {
  0%, 100% { translate: 0; animation-timing-function: ease-in; }
  25%, 75% { translate: var(--half, 14px); animation-timing-function: ease-out; }
  50% { translate: var(--to, 28px); animation-timing-function: ease-in; }
}
@keyframes nearer {
  0%, 50%, 100% { scale: 1; animation-timing-function: ease-out; }
  25% { scale: 1.2; animation-timing-function: ease-in; }
  75% { scale: .8; animation-timing-function: ease-in; }
}
@keyframes farther {
  0%, 50%, 100% { scale: 1; animation-timing-function: ease-out; }
  25% { scale: .8; animation-timing-function: ease-in; }
  75% { scale: 1.2; animation-timing-function: ease-in; }
}
@keyframes front { 0% { opacity: 1; } 50%, 100% { opacity: 0; } }
/* done: the disc takes a small bow as the tick is drawn into it */
.done .tick { stroke-dashoffset: 0; transition: stroke-dashoffset .24s ease-out .06s; }
.done .disc { animation: bow .4s cubic-bezier(.3, 1.5, .5, 1); }
@keyframes bow { 40% { scale: 1.16; } }
@media (prefers-reduced-motion: reduce) { .busy .ring, .busy .disc, .done .disc { animation: none; } }
</style>
