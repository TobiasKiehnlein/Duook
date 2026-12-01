<script setup lang="ts">
import { undo, undoable } from '../api/lists';
import { t } from '../i18n';

// After deleting from a list: says what went and offers to bring it back, for the few seconds in which
// Mealie has not heard of it yet (src/api/lists.ts).
</script>

<template>
  <Transition name="toast">
    <div v-if="undoable" class="toast" role="status">
      <span>{{ undoable.name ? t('removedOne', undoable.name) : t('removedMany', undoable.ids.length) }}</span>
      <button data-press @click="undo">{{ t('undo') }}</button>
    </div>
  </Transition>
</template>

<style scoped>
/* above the input bar of a list, in the colours turned round so it is not taken for part of the page */
.toast {
  position: fixed; z-index: 12; left: 50%; bottom: calc(98px + env(safe-area-inset-bottom) + var(--kb, 0px)); translate: -50% 0;
  display: flex; align-items: center; gap: 6px; max-width: min(calc(100vw - 36px), 440px); min-height: 48px; padding: 0 6px 0 20px;
  border-radius: 999px; background: var(--ink); color: var(--solid); box-shadow: var(--shadow-pop); font-size: .9375rem;
}
.toast span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.toast button { flex: none; min-height: 44px; padding: 0 14px; font-weight: 600; color: var(--accent-ui); }
.toast-enter-active, .toast-leave-active { transition: opacity .2s, transform .28s cubic-bezier(.2, .9, .25, 1); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(12px); }
</style>
