<script lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { setTour, tour } from '../accounts';

/** Starts the introduction: the page is loaded once more, as the tour's, and the round begins there. */
export function startTour() {
  setTour(true);
  location.assign('/');
}
</script>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { t } from '../i18n';
import { settings } from '../settings';
import BottomSheet from './BottomSheet.vue';
import DuookMark from './DuookMark.vue';

// The introduction: a round through the app's own pages that points at what does not show by itself (what a long
// press opens, what can be typed along with a name). Each stop dims the page except for the thing it is about and
// says a sentence or two next to it. Nothing on the page can be touched meanwhile.
// It needs lists with entries on them, so it runs in an invented household, not the device's own: the page is
// loaded once more as the tour's (`tour` in src/accounts.ts) and the round starts by itself; at its end the browser
// goes back to the page it was called from. The device is asked once, a moment after its first start, whether it
// wants the round; later it is to be had from the settings.
interface Stop {
  key: 'Lists' | 'Settings' | 'Check' | 'Details' | 'View' | 'Pull' | 'Type' | 'Browse' | 'End';
  /** the page it is on; the round goes there by itself */
  on?: 'lists' | 'list' | 'add';
  /** what it points at: the first match, or with `all` everything that matches. A stop that finds nothing just says its piece. */
  find?: string;
  all?: boolean;
  /** only where there is a finger to do it with */
  touch?: boolean;
}
const STOPS: Stop[] = [
  { key: 'Lists', on: 'lists', find: 'main a[data-id]' },
  { key: 'Settings', on: 'lists', find: '.nav a.ib' },
  { key: 'Check', on: 'list', find: 'main [data-id]' },
  { key: 'Details', on: 'list', find: 'main [data-id]' },
  { key: 'View', on: 'list', find: '.nav .ttl ~ .ib', all: true },
  { key: 'Pull', on: 'list', touch: true },
  { key: 'Type', on: 'add', find: 'form.dock' },
  { key: 'Browse', on: 'add', find: 'main .card .line:nth-child(-n+3)', all: true },
  { key: 'End' },
];

const route = useRoute(), router = useRouter();
/** the list the round walks through: the invented household's weekly shop (src/demo.ts) */
const LIST = 'weekly';
const coarse = matchMedia('(pointer: coarse)').matches;
const stops = STOPS.filter(s => !s.touch || coarse);

const touring = ref(false), at = ref(0);
const stop = computed(() => stops[at.value] ?? stops[0]!);
const last = computed(() => at.value === stops.length - 1);

// --- where the light falls and where the words stand
const PAD = 6, GAP = 14, EDGE = 18;
const hole = ref<{ x: number; y: number; w: number; h: number; r: number } | null>(null);
const card = ref<HTMLElement>(), place = ref({ x: 0, y: 0 });
let moving = false;
function measure() {
  if (!touring.value || moving) return;
  const { find, all } = stop.value;
  const found = find ? [...document.querySelectorAll<HTMLElement>(find)].slice(0, all ? undefined : 1) : [];
  // something below the screen's edge is brought into view first
  const first = found[0]?.getBoundingClientRect();
  if (first && (first.bottom < 0 || first.top > innerHeight - 80)) found[0]!.scrollIntoView({ block: 'center' });
  const rects = found.map(el => el.getBoundingClientRect());
  if (!rects.length) hole.value = null;
  else {
    const x = Math.min(...rects.map(r => r.left)) - PAD, y = Math.min(...rects.map(r => r.top)) - PAD;
    const round = rects.length > 1 ? 14 : parseFloat(getComputedStyle(found[0]!).borderTopLeftRadius) || 0;
    hole.value = { x, y, w: Math.max(...rects.map(r => r.right)) + PAD - x, h: Math.max(...rects.map(r => r.bottom)) + PAD - y, r: round + PAD };
  }
  // the words: below what they are about, above it where there is no room below, in the middle of the page without it
  const w = card.value?.offsetWidth ?? 0, h = card.value?.offsetHeight ?? 0, lit = hole.value;
  const below = lit ? lit.y + lit.h + GAP : 0, above = lit ? lit.y - GAP - h : 0;
  place.value = {
    x: Math.max(EDGE, Math.min(innerWidth - EDGE - w, lit ? lit.x + lit.w / 2 - w / 2 : (innerWidth - w) / 2)),
    y: !lit ? (innerHeight - h) / 2 : below + h <= innerHeight - EDGE ? below : above >= EDGE ? above : innerHeight - EDGE - h,
  };
}

// --- the round
let timer = 0, began = 0;
async function show(i: number) {
  const next = stops[i];
  if (!next) return end();
  if (next.on && route.name !== next.on) {
    moving = true;
    try { await (next.on === 'lists' ? router.replace({ name: 'lists' }) : router.push({ name: next.on, params: { id: LIST } })); } finally { moving = false; }
  }
  at.value = i;
  await nextTick();
  measure();
  card.value?.focus({ preventScroll: true });
}
/**
 * Ends the round, at its last stop or before: out of the invented household, back to the page the round was called
 * from. That is the entry of the history before the tour's own pages, so everything is as it was left.
 */
let leaving = false;
function end() {
  if (leaving) return;
  leaving = true; // the round stays on screen until the page goes: nothing of the invented household is to be touched meanwhile
  setTour(false);
  history.go(began - 1 - (history.state?.position ?? began));
  setTimeout(() => location.replace('/'), 1500); // should the browser not have gone anywhere
}

// Leaving the page some other way (the system's back) ends the round; so do Escape and Android's back button.
const left = router.afterEach(to => { if (touring.value && !moving && stop.value.on && to.name !== stop.value.on) end(); });
const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopImmediatePropagation(); end(); } };
const onBack = (event: Event) => { event.preventDefault(); end(); };
watch(touring, on => {
  // the page under the round takes no taps, no keys and no focus
  document.getElementById('app')!.inert = on;
  clearInterval(timer);
  for (const [name, fn] of [['resize', measure], ['scroll', measure], ['duook:back', onBack]] as const) (on ? addEventListener : removeEventListener)(name, fn);
  (on ? addEventListener : removeEventListener)('keydown', onKey, true);
  if (!on) return;
  // what the light is on may still move: a page sliding in, a list that has just been fetched
  timer = window.setInterval(measure, 250);
  show(0);
}, { flush: 'sync' }); // at once, so the page is given back even when the guide itself is being taken away
onBeforeUnmount(() => { left(); touring.value = false; });

// --- the question, once per device, a moment after the app has shown itself
const settled = ref(false), sheet = ref<{ close(): Promise<void> }>();
onMounted(async () => {
  setTimeout(() => { settled.value = true; }, 900);
  if (!tour) return;
  // the page was loaded for the round: it begins as soon as the first page is there
  await router.isReady();
  began = history.state?.position ?? 0;
  touring.value = true;
});
const asking = computed(() => settled.value && !tour && !settings.tourOffered && !!route.name && route.name !== 'login');
async function accept() {
  await sheet.value?.close();
  await nextTick(); // the answer is kept before the page goes
  startTour();
}
</script>

<template>
  <BottomSheet v-if="asking" ref="sheet" :label="t('tourAsk')" @close="settings.tourOffered = true">
    <div class="hello" data-grab>
      <DuookMark intro />
      <h2>{{ t('tourAsk') }}</h2>
      <p>{{ t('tourAskText') }}</p>
    </div>
    <button class="btn" data-press @click="accept">{{ t('tourStart') }}</button>
    <button class="ghost" data-press @click="sheet?.close()">{{ t('tourDecline') }}</button>
  </BottomSheet>

  <Teleport to="body">
    <div v-if="touring" class="tour" @touchstart.stop @touchmove.stop.prevent @wheel.prevent>
      <div class="hole" :style="hole ? { transform: `translate(${hole.x}px, ${hole.y}px)`, width: `${hole.w}px`, height: `${hole.h}px`, borderRadius: `${hole.r}px` } : undefined">
        <i v-if="hole" :key="at" />
      </div>
      <section ref="card" class="words" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="tour-title" :style="{ transform: `translate(${place.x}px, ${place.y}px)` }">
        <!-- the round is through: the app's mark draws itself and gets its tick, as when a list is finished -->
        <DuookMark v-if="last" class="cheer" intro done burst />
        <h2 id="tour-title">{{ t(`tour${stop.key}`) }}</h2>
        <p>{{ t(`tour${stop.key}Text`) }}</p>
        <div class="foot">
          <DuookMark v-if="!last" />
          <span>{{ last ? '' : `${at + 1} / ${stops.length}` }}</span>
          <button v-if="!last" class="skip" data-press @click="end">{{ t('tourSkip') }}</button>
          <button class="go" data-press @click="last ? end() : show(at + 1)">{{ t(last ? 'done' : 'next') }}</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.hello { padding: 8px 2px 22px; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; --mark: 34px; }
.hello h2 { font-size: 1.375rem; font-weight: 600; margin-top: 16px; text-wrap: balance; }
.hello p { color: var(--ink2); margin-top: 6px; }

/* Over everything, and catching every touch: the page below stays as it is. */
.tour { position: fixed; inset: 0; z-index: 40; touch-action: none; animation: appear .3s ease-out; }
@keyframes appear { from { opacity: 0; } }
/* The light: a window whose shadow is the dimming of everything else. It glides from one thing to the next; with
   nothing to point at it closes in the middle of the page. */
.hole {
  position: fixed; left: 0; top: 0; width: 0; height: 0; transform: translate(50vw, 50dvh); border-radius: 0;
  box-shadow: 0 0 0 200vmax var(--shade); --shade: oklch(from var(--accent) .25 .06 h / .52); /* darker than behind a sheet: here the page is the stage */
  transition: transform .45s cubic-bezier(.2, .9, .25, 1), width .45s cubic-bezier(.2, .9, .25, 1), height .45s cubic-bezier(.2, .9, .25, 1), border-radius .45s;
}
:root[data-theme="dark"] .hole { --shade: rgba(6, 4, 16, .7); }
/* a ring in the accent runs out from it as it arrives */
.hole i { position: absolute; inset: 0; border-radius: inherit; border: 2.5px solid var(--accent-ui); opacity: 0; animation: ring .9s cubic-bezier(.2, .8, .3, 1) .3s; }
@keyframes ring { from { opacity: .9; transform: scale(1); } to { opacity: 0; transform: scale(1.12); } }
.words {
  position: fixed; left: 0; top: 0; width: min(380px, calc(100vw - 36px)); padding: 18px 20px 12px;
  border-radius: var(--r-l); background: var(--sheet); border: 1px solid var(--tile-brd); box-shadow: var(--shadow-pop);
  -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass);
  transition: transform .45s cubic-bezier(.2, .9, .25, 1);
}
.words:focus { outline: none; }
.words h2 { font-size: 1.125rem; font-weight: 600; }
.cheer { --mark: 34px; display: block; margin: 10px 0 16px; }
.words p { font-size: .9375rem; color: var(--ink2); margin-top: 4px; text-wrap: pretty; }
.foot { display: flex; align-items: center; gap: 10px; margin-top: 12px; --mark: 18px; }
.foot span { flex: 1; white-space: nowrap; font-family: var(--num); font-size: .8125rem; color: var(--ink3); }
.skip { min-height: 44px; padding: 0 12px; font-size: .9375rem; font-weight: 500; color: var(--ink2); }
.go { min-height: 44px; min-width: 96px; padding: 0 20px; margin-right: -6px; border-radius: 999px; background: var(--accent-ui); color: var(--on-accent); font-weight: 600; }
</style>
