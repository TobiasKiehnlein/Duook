<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { MOTIFS, seasonOf, type Season } from '../season';
import { settings } from '../settings';

// The ring and the disc are the two "o" of the wordmark. They drift at different speeds while scrolling.
defineProps<{ variant: 'default' | 'login' | 'calm' }>();

// For a few weeks of the year two motifs of the season stand in their places, in their colours (season.ts); a setting
// keeps the ring and the disc all year. While developing, `?season=easter` shows a season out of its time.
const season = computed(() => settings.seasonal ? (import.meta.env.DEV && new URLSearchParams(location.search).get('season') as Season) || seasonOf(new Date()) : '');

const el = ref<HTMLElement>();
const onScroll = () => el.value?.style.setProperty('--sy', String(Math.min(scrollY, 1400)));
onMounted(() => addEventListener('scroll', onScroll, { passive: true }));
onBeforeUnmount(() => removeEventListener('scroll', onScroll));
</script>

<template>
  <div ref="el" class="bg" :class="variant" aria-hidden="true">
    <template v-if="season">
      <svg v-for="(motif, n) in MOTIFS[season]" :key="season + n" viewBox="-50 -50 100 100">
        <!-- eslint-disable-next-line vue/no-v-html -->
        <mask :id="`motif${n}`"><g fill="#fff" stroke="#fff" stroke-width="0" stroke-linecap="round" stroke-linejoin="round" v-html="motif" /></mask>
        <rect x="-50" y="-50" width="100" height="100" fill="currentColor" :mask="`url(#motif${n})`" />
      </svg>
    </template>
    <template v-else><i /><i /></template>
  </div>
</template>

<style scoped>
/* The bars the system draws above and below the app are one flat colour and cannot show the page. So the
   background dissolves into that colour (the page's own, on <html>) towards both edges, and no shape is cut off there. */
.bg {
  position: fixed; inset: 0; z-index: -1; overflow: hidden; background: var(--app-bg);
  -webkit-mask-image: linear-gradient(transparent 48px, #000 150px, #000 calc(100% - 110px), transparent calc(100% - 10px));
  mask-image: linear-gradient(transparent 48px, #000 150px, #000 calc(100% - 110px), transparent calc(100% - 10px));
}
/* a setting takes the shapes away for those they distract: the background keeps its colours and is otherwise plain */
:root[data-plain-bg] .bg > * { display: none; }
/* The Android app draws behind the system's bars: there the background simply runs to the edges. */
:root[data-native] .bg { -webkit-mask-image: none; mask-image: none; }
.bg > * { position: absolute; filter: blur(1.5px); will-change: transform; }
.bg > :first-child { width: 400px; height: 400px; left: -170px; top: -40px; color: var(--ring); transform: translateY(calc(var(--sy, 0) * -.16px)); }
.bg > :last-child { width: 330px; height: 330px; right: -140px; top: 430px; color: var(--disc); transform: translateY(calc(var(--sy, 0) * -.36px)); }
i { border-radius: 50%; }
i:first-child { border: 78px solid; }
i:last-child { background: currentColor; }
/* a motif is no circle: cut in half by the edge it would not be read, so it stands further in, a little smaller and tilted */
.bg > svg:first-child { width: 300px; height: 300px; left: -75px; top: 70px; rotate: -12deg; }
.bg > svg:last-child { width: 270px; height: 270px; right: -45px; rotate: 10deg; }
.login > :first-child { top: 120px; }
.login i:first-child { width: 480px; height: 480px; left: -150px; }
.login > :last-child { top: 560px; }
.calm > :first-child { display: none; }
.calm > :last-child { top: 120px; }
</style>
