<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { App } from '@capacitor/app';
import { t } from '../i18n';
import { settings } from '../settings';
import { install, latestRelease, newer } from '../update';
import DuookMark from './DuookMark.vue';

// The Android app looks for a newer release when it starts, unless that is switched off in the settings, and asks
// before it does anything. It only speaks up when there is one: no connection, no answer and "up to date" all pass in silence.
// An app that is never closed would never start again, so it also looks when it comes back from the background
// and the last answer is more than an hour old.
const current = __APP_VERSION__;
const found = ref<{ version: string; url: string } | null>(null);
/** how far the download is; null while nothing is loading */
const percent = ref<number | null>(null);
const failed = ref(false);

const later = () => { if (percent.value === null) found.value = null; };
// turned down for this version only: the next release asks again
function skip() { settings.skippedUpdate = found.value!.version; found.value = null; }
async function update() {
  failed.value = false; percent.value = 0;
  // once Android's installer is open, the question is answered
  await install(found.value!.url, p => { percent.value = Math.max(p, 0); }).then(() => { found.value = null; }, () => { failed.value = true; });
  percent.value = null;
}

// the back button puts the question aside (src/native.ts)
const onBack = (e: Event) => { if (found.value) { e.preventDefault(); later(); } };
let asked = 0;
async function look() {
  if (!settings.checkUpdatesAtStart || found.value || Date.now() - asked < 3_600_000) return;
  asked = Date.now();
  const release = await latestRelease().catch(() => null);
  // no answer is no check: the next return to the app tries again
  if (!release) asked = 0;
  else if (newer(release.version, current) && release.version !== settings.skippedUpdate) found.value = release;
}
const resumed = App.addListener('resume', look);
onMounted(() => { addEventListener('duook:back', onBack); look(); });
onBeforeUnmount(() => { removeEventListener('duook:back', onBack); resumed.then(listening => listening.remove()); });
</script>

<template>
  <template v-if="found">
    <!-- the page behind does not move: scrolling gestures end here (see BottomSheet.vue) -->
    <div class="veil" @click="later" @touchmove.prevent @wheel.prevent />
    <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="update-title" @touchmove.prevent @wheel.prevent>
      <h2 id="update-title">{{ t('updateTitle', found.version) }}</h2>
      <p>{{ t('updateText', current) }}</p>
      <button class="btn" :class="{ loading: percent !== null }" data-press :disabled="percent !== null" @click="update">
        <template v-if="percent === null">{{ t('updateNow') }}</template>
        <!-- the app's mark fills as the download comes in: the ring is drawn, the disc grows; before the first byte the two circle -->
        <template v-else><DuookMark :progress="percent ? percent / 100 : 1" :busy="!percent" />{{ t('updateLoading', percent) }}</template>
      </button>
      <p v-if="failed" class="note bad">{{ t('updateLoadFailed') }}</p>
      <div class="rest">
        <button class="skip" data-press :disabled="percent !== null" @click="skip">{{ t('skipVersion') }}</button>
        <button data-press :disabled="percent !== null" @click="later">{{ t('notNow') }}</button>
      </div>
    </section>
  </template>
</template>

<style scoped>
/* above everything else, an entry's sheet included */
.veil { position: fixed; inset: 0; z-index: 30; background: var(--dim); animation: fade .25s ease-out; }
.sheet {
  position: fixed; z-index: 31; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto;
  padding: 26px 20px calc(10px + env(safe-area-inset-bottom)); border-radius: var(--r-l) var(--r-l) 0 0; background: var(--sheet);
  border-top: 1px solid var(--tile-brd); box-shadow: var(--shadow-pop); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass);
  animation: rise .34s cubic-bezier(.2, .9, .25, 1);
}
@keyframes rise { from { transform: translateY(100%); } }
@keyframes fade { from { opacity: 0; } }
.btn.loading { display: flex; justify-content: center; align-items: center; gap: 14px; opacity: 1; --mark: 20px; --mark-ring: var(--on-accent); --mark-disc: var(--on-accent); font-family: var(--num); }
h2 { font-size: 1.375rem; font-weight: 600; padding: 0 2px; }
h2 + p { color: var(--ink2); margin: 6px 2px 22px; }
.note { margin-top: 10px; }
/* the labels line up with the text above, the buttons reach past it */
.rest { display: flex; justify-content: space-between; margin: 6px -10px 0; }
.rest button { min-height: 52px; padding: 0 12px; font-size: .9375rem; font-weight: 600; color: var(--accent-ink); }
.rest .skip { color: var(--ink2); }
.rest [disabled] { opacity: .55; }
</style>
