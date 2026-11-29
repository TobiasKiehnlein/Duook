<script setup lang="ts">
import { onMounted, ref } from 'vue';

// "Duook" with the second o as a ticked disc. The disc is measured against the real glyph
// so it has exactly the size and position of the letter it replaces.
const SIZE = 68;
const font = `600 ${SIZE}px Outfit, ui-rounded, system-ui, sans-serif`;
const g = ref<{ w: number; h: number; base: number; kx: number; cx: number; cy: number; r: number } | null>(null);

function measure() {
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = font;
  const width = (s: string) => ctx.measureText(s).width;
  const o = ctx.measureText('o');
  const x = width('Duo');
  const base = Math.round(SIZE * .86);
  const left = x - o.actualBoundingBoxLeft, right = x + o.actualBoundingBoxRight;
  const top = base - o.actualBoundingBoxAscent, bottom = base + o.actualBoundingBoxDescent;
  g.value = {
    w: Math.ceil(width('Duook')) + 2, h: Math.ceil(SIZE * 1.06), base, kx: width('Duoo'),
    cx: (left + right) / 2, cy: (top + bottom) / 2, r: Math.max(right - left, bottom - top) / 2,
  };
}
onMounted(() => document.fonts.load(font).then(measure, measure));
</script>

<template>
  <h1 class="wm" aria-label="Duook">
    <svg v-if="g" :width="g.w" :height="g.h" :viewBox="`0 0 ${g.w} ${g.h}`" aria-hidden="true">
      <text x="0" :y="g.base" fill="currentColor" :style="{ font }">Duo</text>
      <text :x="g.kx" :y="g.base" fill="currentColor" :style="{ font }">k</text>
      <circle :cx="g.cx" :cy="g.cy" :r="g.r" fill="var(--accent-ui)" />
      <path
        :d="`M${g.cx - g.r * .43} ${g.cy + g.r * .04}l${g.r * .3} ${g.r * .3}L${g.cx + g.r * .45} ${g.cy - g.r * .31}`"
        fill="none" stroke="var(--on-accent)" :stroke-width="g.r * .25" stroke-linecap="round" stroke-linejoin="round"
      />
    </svg>
  </h1>
</template>

<style scoped>
.wm { height: 72px; }
svg { display: block; overflow: visible; }
</style>
