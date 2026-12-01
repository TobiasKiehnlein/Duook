<script setup lang="ts">
// The app's own mark, the two "o" of its name as on its icon: a ring and a disc. It stands wherever the app waits
// or has finished something, in place of the spinners and ticks every app has.
// - `progress` (0 to 1): how much of it is there. The ring is drawn that far round, the disc has grown that far.
// - `busy`: the two circle each other, seen from the side: one passes in front, larger, the other behind, smaller.
// - `done`: the disc carries its tick.
// - `open`: the disc is only an outline of dashes going slowly round: nothing has been put in it yet.
// - `intro`: it draws itself once when it appears: ring, disc, then the tick if `done`.
// - `burst`: as the tick lands, small rings and dots fly off the disc, and a moment later a few off the ring:
//   fireworks in the mark's own shapes, for the moment a list is finished.
// Colours and size come from --mark-ring, --mark-disc, --mark-tick and --mark (its height; it is twice as wide).
withDefaults(defineProps<{ progress?: number; busy?: boolean; done?: boolean; open?: boolean; intro?: boolean; burst?: boolean; held?: boolean }>(), { progress: 1 });

// The sparks: where each starts (the disc's centre or the ring's), where it flies to, its size, shape, colour and
// the moment it leaves. Fixed, not random, so the burst looks the same, and well spread, every time.
const COLOURS = ['var(--mark-disc, var(--accent-ui))', 'var(--mark-ring, var(--ink))', 'oklch(from var(--accent) .72 .15 calc(h + 150))', 'oklch(from var(--accent) .8 .13 calc(h + 55))'];
const spark = (from: number, degrees: number, far: number, i: number, at: number) => ({
  from, x: Math.cos(degrees * Math.PI / 180) * far, y: Math.sin(degrees * Math.PI / 180) * far,
  r: 1.5 + (i % 3) * .55, hollow: i % 3 === 1, colour: COLOURS[i % COLOURS.length]!, at,
});
const SPARKS = [
  ...[8, 40, 79, 112, 150, 187, 221, 262, 297, 334].map((degrees, i) => spark(42, degrees, 21 + (i * 7) % 13, i, 780 + (i % 4) * 30)),
  ...[205, 248, 118, 162, 300].map((degrees, i) => spark(14, degrees, 16 + (i * 5) % 9, i + 2, 960 + i * 28)),
];
/** `round`: the two are back in their places after a round, the moment to stop without a jump */
defineEmits<{ round: [] }>();
</script>

<template>
  <svg class="mark" :class="{ busy, done, open, intro, held }" :style="{ '--p': Math.max(0, Math.min(1, progress)) }" viewBox="0 0 56 28" aria-hidden="true">
    <circle class="ring" cx="14" cy="14" r="8.75" pathLength="1" />
    <circle class="disc" cx="42" cy="14" r="11" @animationiteration.self="$emit('round')" />
    <!-- the ring once more, above the disc: shown for the half of the round in which it passes in front -->
    <circle class="ring over" cx="14" cy="14" r="8.75" />
    <path class="tick" d="M37.3 14.5l3.3 3.2 6.1-6.5" pathLength="1" />
    <g v-if="burst" class="sparks">
      <circle v-for="(s, i) in SPARKS" :key="i" :class="{ hollow: s.hollow }" :cx="s.from" cy="14" :r="s.r" :style="{ '--x': `${s.x.toFixed(1)}px`, '--y': `${s.y.toFixed(1)}px`, '--c': s.colour, '--at': `${s.at}ms` }" />
    </g>
  </svg>
</template>

<style scoped>
.mark { flex: none; width: calc(var(--mark, 28px) * 2); height: var(--mark, 28px); overflow: visible; }
/* the ring is drawn from the top as far as the progress has got, the disc grows with it */
.ring { fill: none; stroke: var(--mark-ring, var(--ink)); stroke-width: 4.5; stroke-dasharray: 1.03 1; stroke-dashoffset: calc(1 - var(--p)); transform: rotate(-90deg); transform-origin: 14px 14px; }
.disc { fill: var(--mark-disc, var(--accent-ui)); transform: scale(var(--p)); transform-origin: 42px 14px; }
.tick { fill: none; stroke: var(--mark-tick, var(--on-accent)); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; }
.mark:not(.held) .ring, .mark:not(.held) .disc { transition: stroke-dashoffset .25s, transform .25s cubic-bezier(.3, 1.5, .5, 1); }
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
.done:not(.intro) .disc { animation: bow .4s cubic-bezier(.3, 1.5, .5, 1); }
@keyframes bow { 40% { scale: 1.16; } }
/* intro: it draws itself once, ring first, then the disc, then the tick */
.intro .ring { animation: round .5s cubic-bezier(.4, 0, .2, 1) both; }
.intro .disc { animation: grow .5s cubic-bezier(.3, 1.5, .5, 1) .28s both; }
.intro.done .tick { transition: none; animation: write .28s ease-out .7s both; }
@keyframes round { from { stroke-dashoffset: 1; } }
@keyframes grow { from { scale: 0; } }
@keyframes write { from { stroke-dashoffset: 1; } }
/* the sparks fly out fast and slow down, small at first and full size where they fade */
.sparks circle { opacity: 0; fill: var(--c); transform-box: fill-box; transform-origin: center; animation: fly .95s cubic-bezier(.12, .75, .3, 1) var(--at) both; }
.sparks .hollow { fill: none; stroke: var(--c); stroke-width: 1.3; }
@keyframes fly {
  0% { opacity: 0; translate: 0 0; scale: .3; }
  10%, 62% { opacity: 1; }
  100% { opacity: 0; translate: var(--x) calc(var(--y) + 3px); scale: 1; }
}
/* open: eight dashes where the disc will be, wandering round once in a while */
.open .disc { fill: none; stroke: var(--ink3); stroke-width: 2.2; stroke-linecap: round; stroke-dasharray: 4.3 4.339; animation: wander 14s linear infinite; }
.open.intro .disc { animation: grow .5s cubic-bezier(.3, 1.5, .5, 1) .28s both, wander 14s linear infinite; }
@keyframes wander { to { stroke-dashoffset: -69.115; } }
@media (prefers-reduced-motion: reduce) { .mark * { animation: none !important; } }
</style>
