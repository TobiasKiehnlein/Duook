<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { refreshNow } from '../api/lists';
import { t } from '../i18n';

// Pulling a page down at its top fetches everything on it anew and sends what is still waiting. The app asks
// Mealie every few seconds anyway, so this is for the moment one does not want to wait, and for what that asking
// cannot see (a food's new category, another order of the categories). A ring comes down from under the header
// with the finger; let go past the mark and it spins until the answer is there.
const client = useQueryClient();
const MARK = 64;
const pull = ref(0), busy = ref(false), held = ref(false);
let start: number | null = null;

function down(event: TouchEvent) {
  // only from the very top of the page, with one finger, and not while a sheet lies over the page
  const free = !busy.value && scrollY <= 0 && event.touches.length === 1 && !document.querySelector('.veil');
  start = free ? event.touches[0]!.clientY : null;
}
function move(event: TouchEvent) {
  if (start === null) return;
  const by = event.touches[0]!.clientY - start;
  if (scrollY > 0) { start = null; pull.value = 0; held.value = false; return; } // the page scrolled after all
  const was = pull.value;
  held.value = by > 0;
  pull.value = Math.max(0, Math.min(96, by * .45)); // the ring follows at less than half the finger's way, and not for ever
  if (was < MARK && pull.value >= MARK) navigator.vibrate?.(8);
}
async function up() {
  if (start === null) return;
  start = null; held.value = false;
  if (pull.value < MARK) { pull.value = 0; return; }
  busy.value = true; pull.value = MARK;
  // long enough to be seen even where Mealie answers at once
  await Promise.all([refreshNow(client), new Promise(done => setTimeout(done, 600))]);
  busy.value = false; pull.value = 0;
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
  <div class="pull" :class="{ busy, held, ready: pull >= MARK }" :style="{ transform: `translateY(${pull}px)`, opacity: Math.min(1, pull / 36) }" :role="busy ? 'status' : undefined" :aria-label="busy ? t('refreshing') : undefined">
    <i :style="busy ? undefined : { transform: `rotate(${pull * 4.2}deg)` }" />
  </div>
</template>

<style scoped>
/* at rest it sits unseen behind the header; pulled, it comes out below it */
.pull {
  position: fixed; z-index: 9; left: 50%; top: calc(28px + env(safe-area-inset-top)); width: 40px; height: 40px; margin-left: -20px;
  display: grid; place-items: center; border-radius: 50%; background: var(--solid); box-shadow: var(--shadow-pop); pointer-events: none;
  transition: transform .3s cubic-bezier(.2, .9, .25, 1), opacity .3s;
}
.pull.held { transition: none; }
i { width: 20px; height: 20px; border-radius: 50%; border: 2.5px solid var(--ink3); border-top-color: transparent; transition: border-color .15s; }
.ready i, .busy i { border-color: var(--accent-ui); border-top-color: transparent; }
.busy i { animation: turn .7s linear infinite; }
@keyframes turn { to { transform: rotate(360deg); } }
</style>
