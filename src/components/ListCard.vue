<script setup lang="ts">
import { computed } from 'vue';
import { useLiveList } from '../api/lists';
import { decimal, language, t } from '../i18n';
import { groupOpen } from '../list-model';
import ItemIcon from '../icons/ItemIcon.vue';
import ListIcon from './ListIcon.vue';
import UiIcon from './UiIcon.vue';

// One list on the overview. `lead` is the list used last: larger, with icons of what is on it.
// `indent` keeps a row's text in line with its neighbours when some of them have an icon and this one has none.
// `color` is the list's own colour: its card is washed in it, and its count and an icon from the library take it too.
const props = defineProps<{ id: string; name: string; icon?: string; color?: string; lead?: boolean; indent?: boolean }>();
const { list } = useLiveList(() => props.id);
const entries = computed(() => (list.value ? groupOpen(list.value, { decimal: decimal.value, language: language.value }).flatMap(g => g.entries) : []));
const icons = computed(() => entries.value.filter(e => e.icon).slice(0, 5));
const words = computed(() => entries.value.map(e => e.name).join(', '));
</script>

<template>
  <RouterLink v-if="lead" class="card lcard" :class="{ tinted: color }" :style="color ? { '--accent': color } : undefined" data-press :data-id="id" draggable="false" :to="{ name: 'list', params: { id } }">
    <h3><ListIcon v-if="icon" :icon="icon" /><span>{{ name }}</span><b v-if="entries.length" class="count">{{ entries.length }}</b></h3>
    <div v-if="icons.length" class="minis">
      <i v-for="e in icons" :key="e.id" :style="{ '--h': e.hue ?? 0 }" :class="{ plain: e.hue === null }"><ItemIcon :icon="e.icon" :letter="e.letter" /></i>
      <span v-if="entries.length > icons.length">{{ t('andMore', entries.length - icons.length) }}</span>
    </div>
    <p v-else class="words">{{ words || t('nothingOpen') }}</p>
  </RouterLink>
  <RouterLink v-else class="line" :class="{ tinted: color }" :style="color ? { '--accent': color } : undefined" data-press :data-id="id" draggable="false" :to="{ name: 'list', params: { id } }">
    <ListIcon v-if="icon" :icon="icon" />
    <i v-else-if="indent" class="gap" />
    <div class="lt"><b>{{ name }}</b><small class="cut">{{ words || t('nothingOpen') }}</small></div>
    <em v-if="entries.length" class="n">{{ entries.length }}</em>
    <UiIcon name="chevron" />
  </RouterLink>
</template>

<style scoped>
/* a long press opens the list's settings (ListsView), not the browser's preview of the link */
a { color: inherit; text-decoration: none; -webkit-touch-callout: none; }
.lcard { display: block; padding: 18px; }
h3 { --size: 34px; display: flex; align-items: center; gap: 10px; font-size: 1.25rem; font-weight: 500; margin-bottom: 10px; }
h3 span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.count { flex: none; font-family: var(--num); font-size: 1.25rem; font-weight: 600; }
.minis { display: flex; align-items: center; gap: 7px; height: 30px; }
.minis i { display: grid; place-items: center; width: 30px; height: 30px; border-radius: var(--r-s); background: oklch(var(--chip-l) var(--chip-c) var(--h)); color: oklch(var(--ico-l) var(--ico-c) var(--h)); }
.minis i.plain { background: var(--field); color: var(--ink2); }
.minis svg { width: 19px; height: 19px; fill: currentColor; }
.minis span { margin-left: 3px; white-space: nowrap; font-size: .9375rem; color: var(--ink2); }
.words { font-size: .9375rem; color: var(--ink2); line-height: 30px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gap { flex: none; width: 38px; }
.cut { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.n { font-style: normal; font-family: var(--num); font-size: .9375rem; color: var(--ink2); }
.line > svg { flex: none; width: 16px; height: 16px; color: var(--ink3); }
/* a list with a colour of its own: only the hue is taken, lightness and strength are the theme's, as for categories */
.lcard.tinted { background: linear-gradient(115deg, oklch(from var(--accent) var(--chip-l) var(--chip-c) h / .8), transparent 68%), var(--tile); }
.tinted .count, .tinted .n { color: oklch(from var(--accent) var(--ico-l) var(--ico-c) h); }
.line.tinted .n { padding: 2px 9px; border-radius: 999px; background: oklch(from var(--accent) var(--chip-l) var(--chip-c) h); font-weight: 600; }
</style>
