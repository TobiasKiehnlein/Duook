<script setup lang="ts">
defineProps<{ title: string; sub?: string; big?: boolean }>();
</script>

<template>
  <header class="nav" :class="{ big }">
    <slot name="start" />
    <div class="ttl">
      <strong>{{ title }}</strong>
      <span v-if="sub">{{ sub }}</span>
    </div>
    <slot />
  </header>
</template>

<style scoped>
/* Fixed glass header: blur and tint fade out downwards, content scrolls underneath. The fade ends where a page's
   content begins (some 84px down), so nothing lies under it before the page is scrolled. Its stops are measured
   from the lower edge, because the upper part grows with the status bar. */
.nav {
  position: fixed; z-index: 10; top: 0; left: 0; right: 0; display: flex; align-items: center; min-height: 70px;
  padding: calc(14px + env(safe-area-inset-top)) max(8px, calc((100vw - 720px) / 2 + 8px)) 8px;
}
.nav::before {
  content: ""; position: absolute; inset: 0 0 -8px; z-index: -1; pointer-events: none;
  background: linear-gradient(var(--nav-glass) calc(100% - 42px), transparent);
  -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass);
  -webkit-mask-image: linear-gradient(#000 calc(100% - 24px), transparent); mask-image: linear-gradient(#000 calc(100% - 24px), transparent);
}
.ttl { flex: 1; min-width: 0; line-height: 1.2; padding-left: 2px; }
.ttl strong { display: block; font-size: 1.25rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ttl span { display: block; font-size: .8125rem; color: var(--ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.big .ttl { padding-left: 12px; }
.big .ttl strong { font-size: 1.875rem; letter-spacing: -.02em; }
:slotted(.ib), :deep(.ib) { flex: none; width: 48px; height: 48px; display: grid; place-items: center; color: inherit; }
:slotted(.ib) svg, :deep(.ib) svg { width: 22px; height: 22px; }
</style>
