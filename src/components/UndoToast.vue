<script setup lang="ts">
import { OFFER, undo, undoable } from '../api/lists';
import { t } from '../i18n';

// After deleting from a list: says what went and offers to bring it back, for the few seconds in which
// Mealie has not heard of it yet (src/api/lists.ts). A ring, the "o" of the app's mark, runs empty in that time,
// so one sees how long the offer still stands.
</script>

<template>
  <Transition name="toast">
    <div v-if="undoable" :key="undoable.ids.join()" class="toast" role="status" :style="{ '--left': `${OFFER}ms` }">
      <svg viewBox="0 0 28 28" aria-hidden="true"><circle class="rest" cx="14" cy="14" r="8.75" /><circle class="time" cx="14" cy="14" r="8.75" pathLength="1" /></svg>
      <span>{{ undoable.name ? t('removedOne', undoable.name) : t('removedMany', undoable.ids.length) }}</span>
      <button data-press @click="undo">{{ t('undo') }}</button>
    </div>
  </Transition>
</template>

<style scoped>
/* above the input bar of a list, in the colours turned round so it is not taken for part of the page */
.toast {
  position: fixed; z-index: 12; left: 50%; bottom: calc(98px + env(safe-area-inset-bottom) + var(--kb, 0px)); translate: -50% 0;
  display: flex; align-items: center; gap: 10px; max-width: min(calc(100vw - 36px), 440px); min-height: 50px; padding: 0 6px 0 14px;
  border-radius: 999px; background: var(--ink); color: var(--solid); box-shadow: var(--shadow-pop); font-size: .9375rem;
}
svg { flex: none; width: 24px; height: 24px; }
circle { fill: none; stroke-width: 4.5; }
.rest { stroke: color-mix(in oklch, var(--solid) 22%, transparent); }
/* the time left: the ring is drawn in full and runs empty against the clock */
.time { stroke: var(--accent-ui); stroke-dasharray: 1.03 1; transform: rotate(-90deg) scaleY(-1); transform-origin: 14px 14px; animation: run var(--left) linear forwards; }
@keyframes run { to { stroke-dashoffset: 1.03; } }
.toast span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.toast button { flex: none; min-height: 44px; padding: 0 14px; font-weight: 600; color: var(--accent-ui); }
/* it comes up with a small bounce and sinks away */
.toast-enter-active { transition: opacity .2s, transform .42s cubic-bezier(.3, 1.5, .5, 1); }
.toast-leave-active { transition: opacity .2s, transform .24s cubic-bezier(.4, 0, 1, 1); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(16px) scale(.94); }
@media (prefers-reduced-motion: reduce) { .time { animation: none; } }
</style>
