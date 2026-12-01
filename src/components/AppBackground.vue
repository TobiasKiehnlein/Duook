<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

// The ring and the disc are the two "o" of the wordmark. They drift at different speeds while scrolling.
defineProps<{ variant: 'default' | 'login' | 'calm' }>();

const el = ref<HTMLElement>();
const onScroll = () => el.value?.style.setProperty('--sy', String(Math.min(scrollY, 1400)));
onMounted(() => addEventListener('scroll', onScroll, { passive: true }));
onBeforeUnmount(() => removeEventListener('scroll', onScroll));
</script>

<template>
  <div ref="el" class="bg" :class="variant" aria-hidden="true"><i /><i /></div>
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
:root[data-plain-bg] .bg i { display: none; }
/* The Android app draws behind the system's bars: there the background simply runs to the edges. */
:root[data-native] .bg { -webkit-mask-image: none; mask-image: none; }
i { position: absolute; border-radius: 50%; filter: blur(1.5px); will-change: transform; }
i:first-child { width: 400px; height: 400px; left: -170px; top: -40px; border: 78px solid var(--ring); transform: translateY(calc(var(--sy, 0) * -.16px)); }
i:last-child { width: 330px; height: 330px; right: -140px; top: 430px; background: var(--disc); transform: translateY(calc(var(--sy, 0) * -.36px)); }
.login i:first-child { width: 480px; height: 480px; left: -150px; top: 120px; }
.login i:last-child { top: 560px; }
.calm i:first-child { display: none; }
.calm i:last-child { top: 120px; }
</style>
