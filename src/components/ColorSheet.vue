<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { fromOklch, maxChroma, toOklch } from '../accents';
import { t } from '../i18n';
import BottomSheet from './BottomSheet.vue';

// A colour of one's own, mixed on three tracks instead of in the system's dialog: which colour, how strong, how
// light. Each track shows what moving along it gives with the other two as they are. Under them the colour's code,
// to read off or to type. Every move applies at once; the sheet only has to be put away.
// The tracks run in OKLCH, like the app's own colours: the same lightness looks equally light in every hue.
const props = defineProps<{ title: string; modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [color: string]; close: [] }>();

// lighter or darker than this, a colour no longer works as an accent; less strong, it has no hue left to take
const LIGHT = [.34, .9] as const, WEAK = .1;
const within = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));
function read(hex: string) {
  const [light, chroma, hue] = toOklch(hex), l = within(light, LIGHT);
  return { hue: Math.round(hue), light: l, strength: within(chroma / (maxChroma(l, hue) || 1), [WEAK, 1]) };
}
const at = reactive(read(props.modelValue));
/** what the tracks give with one of the three set differently */
const mixed = (other: Partial<typeof at> = {}) => {
  const { hue, light, strength } = { ...at, ...other };
  return fromOklch(light, strength * maxChroma(light, hue), hue);
};
// the colour as it came, or as typed, stays exactly that until a track is moved
const exact = ref<string | null>(props.modelValue);
const color = computed(() => exact.value ?? mixed());
watch(color, value => emit('update:modelValue', value));

function move(key: keyof typeof at, event: Event) {
  at[key] = Number((event.target as HTMLInputElement).value);
  exact.value = null;
}
function typed(event: Event) {
  const field = event.target as HTMLInputElement, hex = /^#?([0-9a-f]{6})$/i.exec(field.value.trim())?.[1];
  if (hex) { exact.value = `#${hex.toLowerCase()}`; Object.assign(at, read(exact.value)); }
  field.value = color.value.toUpperCase();
}

// A track's colours, spread over the way the knob's centre travels (it stops half a knob short of either end).
const ramp = (colors: string[]) => `linear-gradient(90deg, ${colors.map((c, i) => `${c} calc(17px + (100% - 34px) * ${i / (colors.length - 1)})`).join(', ')})`;
const steps = (n: number, [low, high]: readonly [number, number]) => Array.from({ length: n }, (_, i) => low + (high - low) * i / (n - 1));
const tracks = computed(() => [
  { key: 'hue' as const, label: t('colorHue'), min: 0, max: 360, step: 1, ramp: ramp(steps(25, [0, 360]).map(hue => mixed({ hue }))) },
  { key: 'strength' as const, label: t('colorStrength'), min: WEAK, max: 1, step: .01, ramp: ramp(steps(5, [WEAK, 1]).map(strength => mixed({ strength }))) },
  { key: 'light' as const, label: t('colorLight'), min: LIGHT[0], max: LIGHT[1], step: .005, ramp: ramp(steps(9, LIGHT).map(light => mixed({ light }))) },
]);

const sheet = ref<{ close(): Promise<void> }>();
</script>

<template>
  <BottomSheet ref="sheet" :label="title" :style="{ '--now': color }" @close="emit('close')">
    <div class="who" data-grab>
      <i class="disc" />
      <strong>{{ title }}</strong>
      <button class="txtbtn" data-press @click="sheet?.close()">{{ t('done') }}</button>
    </div>
    <template v-for="track in tracks" :key="track.key">
      <p class="lab">{{ track.label }}</p>
      <input class="track" type="range" :min="track.min" :max="track.max" :step="track.step" :value="at[track.key]" :aria-label="track.label" :style="{ '--ramp': track.ramp }" @input="move(track.key, $event)" />
    </template>
    <input class="code" :value="color.toUpperCase()" :aria-label="t('colorCode')" maxlength="7" spellcheck="false" autocapitalize="characters" autocomplete="off" enterkeyhint="done" @change="typed" @keydown.enter="($event.target as HTMLInputElement).blur()" />
  </BottomSheet>
</template>

<style scoped>
.who { display: flex; align-items: center; gap: 14px; min-height: 52px; margin-bottom: 6px; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.who strong { flex: 1; min-width: 0; font-size: 1.25rem; font-weight: 600; }
/* the colour as the app's disc, as large as an entry's icon */
.disc { flex: none; width: 52px; height: 52px; border-radius: 50%; background: var(--now); box-shadow: inset 0 0 0 1px rgb(0 0 0 / .08); }
.txtbtn { min-height: 48px; padding: 0 12px; margin-right: -12px; font-weight: 600; color: var(--accent-ink); }
.lab { font-size: .8125rem; color: var(--ink2); margin: 0 2px; line-height: 30px; }
/* A track is the system's slider underneath, drawn anew: a band of the colours to be had, and on it the app's ring
   around the colour chosen. */
.track { appearance: none; -webkit-appearance: none; display: block; width: 100%; height: 44px; margin: 0 0 4px; background: none; cursor: pointer; touch-action: none; }
.track::-webkit-slider-runnable-track { height: 34px; border-radius: 999px; background: var(--ramp); box-shadow: inset 0 0 0 1px rgb(0 0 0 / .08); }
.track::-moz-range-track { height: 34px; border-radius: 999px; background: var(--ramp); box-shadow: inset 0 0 0 1px rgb(0 0 0 / .08); }
.track::-webkit-slider-thumb { -webkit-appearance: none; width: 34px; height: 34px; border-radius: 50%; background: var(--now); border: 5px solid #fff; box-shadow: 0 2px 8px rgb(20 14 50 / .4), 0 0 0 1px rgb(0 0 0 / .1); }
.track::-moz-range-thumb { box-sizing: border-box; width: 34px; height: 34px; border-radius: 50%; background: var(--now); border: 5px solid #fff; box-shadow: 0 2px 8px rgb(20 14 50 / .4), 0 0 0 1px rgb(0 0 0 / .1); }
.track:focus-visible { outline: none; }
.track:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--ink); outline-offset: 2px; }
.code { display: block; width: 8.5em; min-height: 48px; margin: 14px auto 0; border: 0; border-radius: var(--r-c); background: var(--field); outline: none; text-align: center; font-family: var(--num); font-weight: 600; letter-spacing: .04em; }
.code:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
</style>
