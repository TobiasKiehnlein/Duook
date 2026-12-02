<script setup lang="ts">
import { computed } from 'vue';
import { eventsOf, type Did } from '../history';
import { language, t } from '../i18n';
import { toEntry, type Entry, type Format, type List } from '../list-model';
import ItemIcon from '../icons/ItemIcon.vue';
import BottomSheet from './BottomSheet.vue';
import DuookMark from './DuookMark.vue';

// What happened on a list within the last week, newest first and day by day: who put what on it, who checked
// what off. It is read from the entries themselves (src/history.ts), so what was deleted is not in it any more,
// and neither is what was done in Mealie itself or by an app that keeps no history.
const props = defineProps<{ list: List; format: Format }>();
defineEmits<{ close: [] }>();

const TEXT = { add: 'historyAdd', check: 'historyCheck', back: 'historyBack' } as const satisfies Record<Did, string>;
interface Line { key: string; entry: Entry; before: string; after: string; time: string }

const days = computed(() => {
  const all = props.list.listItems
    .flatMap(item => { const entry = toEntry(item, props.format); return eventsOf(item.extras as Record<string, unknown> | null).map(event => ({ ...event, entry })); })
    .sort((a, b) => b.at - a.at);
  const long = new Intl.DateTimeFormat(language.value, { weekday: 'long', day: 'numeric', month: 'long' });
  const clock = new Intl.DateTimeFormat(language.value, { hour: '2-digit', minute: '2-digit' });
  const today = new Date().toDateString(), yesterday = new Date(Date.now() - 864e5).toDateString();
  const out: { name: string; lines: Line[] }[] = [];
  for (const event of all) {
    const date = new Date(event.at * 1000), day = date.toDateString();
    const name = day === today ? t('today') : day === yesterday ? t('yesterday') : long.format(date);
    if (out.at(-1)?.name !== name) out.push({ name, lines: [] });
    // the sentence, in two halves around the entry's name, which stands out
    const [before = '', after = ''] = t(TEXT[event.did], event.by || t('someone')).split('{what}');
    out.at(-1)!.lines.push({ key: `${event.entry.id} ${event.at} ${event.did}`, entry: event.entry, before, after, time: clock.format(date) });
  }
  return out;
});
</script>

<template>
  <BottomSheet :label="t('history')" @close="$emit('close')">
    <div class="head" data-grab>
      <h2>{{ t('history') }}</h2>
      <p>{{ t('historyHint') }}</p>
    </div>
    <template v-for="day in days" :key="day.name">
      <h3>{{ day.name }}</h3>
      <div>
        <div v-for="line in day.lines" :key="line.key" class="line" :class="{ plain: line.entry.hue === null }" :style="{ '--h': line.entry.hue ?? 0 }">
          <div class="ico sm"><ItemIcon :icon="line.entry.icon" :letter="line.entry.letter" /></div>
          <span>{{ line.before }}<b>{{ line.entry.name }}</b>{{ line.after }}</span>
          <time>{{ line.time }}</time>
        </div>
      </div>
    </template>
    <div v-if="!days.length" class="none">
      <DuookMark open />
      <p>{{ t('historyNone') }}</p>
    </div>
  </BottomSheet>
</template>

<style scoped>
.head { padding: 4px 2px 6px; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.head h2 { font-size: 1.25rem; font-weight: 600; }
.head p { font-size: .8125rem; color: var(--ink2); margin-top: 2px; }
h3 { font-size: .8125rem; font-weight: 600; color: var(--ink2); margin: 16px 2px 2px; }
.line { min-height: 58px; padding: 8px 0; }
.line span { font-size: .9375rem; color: var(--ink2); text-wrap: pretty; }
.line b { font-weight: 600; color: var(--ink); }
time { flex: none; font-family: var(--num); font-size: .8125rem; color: var(--ink3); }
.none { display: grid; justify-items: center; text-align: center; padding: 34px 24px 40px; --mark: 40px; }
.none p { max-width: 26em; margin-top: 18px; color: var(--ink2); text-wrap: balance; }
</style>
