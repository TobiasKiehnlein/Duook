<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { changeList, useLists } from '../api/lists';
import { t } from '../i18n';
import { iconOf } from '../list-icons';
import { inOrder, mainFirst } from '../list-model';
import { settings } from '../settings';
import BottomSheet from './BottomSheet.vue';
import ListIcon from './ListIcon.vue';
import UiIcon from './UiIcon.vue';

// What can be set about a list, behind a long press on the overview and in the list's menu: its name and icon
// (kept in Mealie, for everyone), its place on this device's overview, and the way to the order of its categories.
const props = defineProps<{ id: string }>();
const emit = defineEmits<{ close: [] }>();

const client = useQueryClient();
const lists = useLists();
const list = computed(() => lists.data.value?.find(l => l.id === props.id));
const icon = computed(() => iconOf(list.value));
const sheet = ref<{ close(): Promise<void> }>();

// --- name: saved with the list in Mealie, so it needs a connection
const failed = ref(false);
async function rename(event: Event) {
  const field = event.target as HTMLInputElement, name = field.value.trim(), old = list.value?.name ?? '';
  failed.value = false;
  if (!name || name === old) { field.value = old; return; }
  await changeList(client, props.id, { name }).catch(() => { failed.value = true; field.value = old; });
}

// --- main list and place on the overview, both kept on this device. A list chosen as the main one leads and cannot
// be moved; the others follow in the order of the settings. Without a chosen one the list used last leads the overview,
// which is every list while its own sheet is open, so that does not hold anything in place here.
const main = computed({ get: () => settings.primaryList === props.id, set: on => { settings.primaryList = on ? props.id : ''; } });
const order = computed(() => inOrder(lists.data.value ?? [], settings.listOrder));
const shown = computed(() => mainFirst(order.value.filter(l => !settings.hiddenLists.includes(l.id)), settings.primaryList).map(l => l.id));
const place = computed(() => shown.value.indexOf(props.id));
/** the highest place a list can be moved to: the one below a chosen main list */
const top = computed(() => (shown.value[0] === settings.primaryList ? 1 : 0));
function move(by: -1 | 1) {
  const other = shown.value[place.value + by], ids = order.value.map(l => l.id);
  if (!other || main.value || place.value + by < top.value) return;
  // the list changes places with its visible neighbour; hidden lists stay where they are
  const [a, b] = [ids.indexOf(props.id), ids.indexOf(other)];
  [ids[a], ids[b]] = [ids[b]!, ids[a]!];
  settings.listOrder = ids;
}
</script>

<template>
  <BottomSheet ref="sheet" :label="t('editList')" @close="emit('close')">
    <div class="who" data-grab>
      <RouterLink class="choose" data-press :to="{ name: 'listIcon', params: { id } }" :aria-label="t('iconFor', list?.name ?? '')">
        <ListIcon v-if="icon" :icon="icon" />
        <i v-else class="none"><UiIcon name="plus" /></i>
      </RouterLink>
      <input class="name" :value="list?.name" :aria-label="t('name')" enterkeyhint="done" autocapitalize="sentences" @change="rename" @keydown.enter="($event.target as HTMLInputElement).blur()" />
      <button class="txtbtn" data-press @click="sheet?.close()">{{ t('done') }}</button>
    </div>
    <p v-if="failed" class="note bad" role="alert">{{ t('nameNotSaved') }}</p>

    <template v-if="place >= 0">
      <label class="line">
        <span>{{ t('mainList') }}<small>{{ t('mainListLeads') }}</small></span>
        <input v-model="main" type="checkbox" class="tgl" role="switch" />
      </label>
      <div class="line" :class="{ fixed: main }">
        <span>{{ t('placeOnOverview') }}</span>
        <div class="step">
          <button data-press :disabled="main || place <= top" :aria-label="t('moveUp')" @click="move(-1)"><UiIcon name="down" class="up" /></button>
          <em>{{ t('placeOf', place + 1, shown.length) }}</em>
          <button data-press :disabled="main || place === shown.length - 1" :aria-label="t('moveDown')" @click="move(1)"><UiIcon name="down" /></button>
        </div>
      </div>
    </template>
    <RouterLink class="line" data-press :to="{ name: 'listCategories', params: { id } }"><span>{{ t('orderCategories') }}</span><UiIcon name="chevron" /></RouterLink>
  </BottomSheet>
</template>

<style scoped>
/* the head as in an entry's sheet: icon, name, "done"; it is a handle too */
.who { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; min-height: 52px; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.choose { --size: 52px; flex: none; display: grid; place-items: center; color: var(--ink3); }
.choose .none { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 30%; border: 1.5px dashed var(--ink3); }
.choose .none svg { width: 18px; height: 18px; }
.name { flex: 1; min-width: 0; min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--field); outline: none; font-size: 1.25rem; font-weight: 600; cursor: text; user-select: text; -webkit-user-select: text; touch-action: auto; }
.name:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
.txtbtn { min-height: 48px; padding: 0 12px; margin-right: -12px; font-weight: 600; color: var(--accent-ink); }
.note { margin: -4px 0 10px; text-align: left; }
.line small { display: block; font-size: .8125rem; color: var(--ink2); margin-top: 1px; }
.step { display: flex; align-items: center; margin-right: -10px; }
.step button { display: grid; place-items: center; width: 44px; height: 44px; }
.step button[disabled] { color: var(--ink3); opacity: .5; cursor: default; }
.step svg { width: 20px; height: 20px; }
.step .up { transform: rotate(180deg); }
.step em { min-width: 4.2em; text-align: center; }
/* the main list's place is not to be had */
.fixed > span, .fixed em { color: var(--ink3); }
</style>
