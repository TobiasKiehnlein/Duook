<script setup lang="ts">
import ListIcon from './ListIcon.vue';

// One of several to choose, in the app's own hand instead of the system's dialog: lines, the chosen one carrying the
// app's disc with its tick. A category brings its dot along (`hue`), a list its icon. `chips` lays short words out
// side by side instead, for units.
export interface Choice { value: string; label: string; hue?: number | null; icon?: string; color?: string }
defineProps<{ options: Choice[]; value: string; chips?: boolean }>();
defineEmits<{ pick: [value: string] }>();
</script>

<template>
  <div class="choices" :class="{ chips }" role="radiogroup">
    <button v-for="o in options" :key="o.value" :class="chips ? 'chip' : 'line'" role="radio" :aria-checked="o.value === value" data-press @click="$emit('pick', o.value)">
      <template v-if="!chips">
        <ListIcon v-if="o.icon" :icon="o.icon" :color="o.color" />
        <i v-else-if="o.color" class="swatch" :style="{ '--accent': o.color }" />
        <i v-else-if="options.some(other => other.icon || other.color)" class="gap" />
        <i v-else-if="options.some(other => other.hue != null)" class="dot" :class="{ none: o.hue == null }" :style="{ '--h': o.hue ?? 0 }" />
      </template>
      <span>{{ o.label }}</span>
      <svg v-if="!chips && o.value === value" class="now" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" /><path d="M6.9 12.5l3.6 3.5 6.6-7.1" pathLength="1" /></svg>
    </button>
  </div>
</template>

<style scoped>
.choices { --size: 34px; }
.line { width: 100%; text-align: left; font: inherit; color: inherit; }
.line[aria-checked="true"] span { font-weight: 600; }
.gap { flex: none; width: 34px; }
/* a list with a colour but no icon, as on the overview (ListCard.vue) */
.swatch { flex: none; width: 34px; height: 34px; border-radius: 30%; background: radial-gradient(circle, oklch(from var(--accent) var(--dot-l) .15 h) 0 21%, transparent 23%), oklch(from var(--accent) var(--chip-l) var(--chip-c) h); }
:root[data-bare-icons] .swatch { background: radial-gradient(circle, oklch(from var(--accent) var(--dot-l) .15 h) 0 26%, transparent 28%); }
.dot.none { visibility: hidden; }
/* the disc lands with a small bow, then its tick is drawn */
.now { flex: none; width: 24px; height: 24px; animation: land .32s cubic-bezier(.3, 1.55, .5, 1); }
.now circle { fill: var(--accent-ui); }
.now path { fill: none; stroke: var(--on-accent); stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; animation: write .22s ease-out .12s both; }
@keyframes land { from { transform: scale(0); } }
@keyframes write { from { stroke-dashoffset: 1; } }
.chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 4px 0 6px; }
.chip { min-height: 46px; padding: 0 17px; border-radius: 999px; background: var(--field); font-family: var(--num); transition: background-color .25s, color .25s; }
.chip[aria-checked="true"] { background: var(--accent-ui); color: var(--on-accent); font-weight: 600; }
</style>
