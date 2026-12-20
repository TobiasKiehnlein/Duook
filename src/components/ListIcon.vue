<script setup lang="ts">
import { computed } from 'vue';
import { tintOf } from '../list-icons';
import ItemIcon from '../icons/ItemIcon.vue';

// The icon of a shopping list on its tinted field. A colour chosen for the list wins over the logo's own.
const props = defineProps<{ icon: string; color?: string }>();
const tint = computed(() => (props.color ? 'accent' : tintOf(props.icon)));
</script>

<template>
  <i class="licon" :class="typeof tint === 'string' ? tint : undefined" :style="color ? { '--accent': color } : typeof tint === 'number' ? { '--h': tint } : undefined" aria-hidden="true">
    <ItemIcon :icon="icon" />
  </i>
</template>

<style scoped>
.licon {
  flex: none; display: grid; place-items: center; width: var(--size, 38px); height: var(--size, 38px); border-radius: 30%;
  background: oklch(var(--chip-l) var(--chip-c) var(--h)); color: oklch(var(--ico-l) var(--ico-c) var(--h));
}
.licon.accent { background: oklch(from var(--accent) var(--chip-l) var(--chip-c) h); color: oklch(from var(--accent) var(--ico-l) var(--ico-c) h); }
.licon.plain { background: var(--field); color: var(--ink2); }
.licon :deep(:is(svg, img)) { width: 62%; height: 62%; fill: currentColor; }
/* without the field (a setting) the icon alone, larger, in the field's colour scheme */
:root[data-bare-icons] .licon { background: none; }
:root[data-bare-icons] .licon :deep(:is(svg, img)) { width: 88%; height: 88%; }
</style>
