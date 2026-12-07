<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { changeLabel, deleteLabel, useLabels } from '../api/lists';
import { colorForName, hueOfHex, hueOfLabel } from '../categories';
import { t } from '../i18n';
import BottomSheet from './BottomSheet.vue';
import ColorSheet from './ColorSheet.vue';
import NewCategory from './NewCategory.vue';
import UiIcon from './UiIcon.vue';

// The categories of this Mealie, on the settings page because they are everyone's and every list's: a new one, the
// name and colour of each, and deleting one. (Their order is a list's own and is arranged on that list's page.) A tap on a
// category opens its sheet; a new one opens its sheet at once, for its colour.
const client = useQueryClient(), labels = useLabels();
const chosenId = ref(''), chosen = computed(() => labels.data.value?.find(l => l.id === chosenId.value));
// by name, to be found: Mealie hands them out in no order one could count on
const sorted = computed(() => [...labels.data.value ?? []].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })));
const sheet = ref<{ close(): Promise<void> }>();
/** what did not work just now, as the text that says so */
const failed = ref<'' | 'listNotDeleted' | 'nameNotSaved' | 'categoryTaken'>('');
function open(id: string) { asking.value = false; failed.value = ''; chosenId.value = id; }

// The name is typed over at the head of the sheet, like a list's. Two categories of one name could not be told apart,
// so a name there already is stays with its category.
async function rename(event: Event) {
  const field = event.target as HTMLInputElement, label = chosen.value!, wanted = field.value.trim();
  failed.value = '';
  if (!wanted || wanted === label.name) { field.value = label.name; return; }
  const taken = labels.data.value?.some(l => l.id !== label.id && l.name.trim().toLowerCase() === wanted.toLowerCase());
  if (taken) failed.value = 'categoryTaken';
  else await changeLabel(client, label, { name: wanted }).catch(() => { failed.value = 'nameNotSaved'; });
  if (failed.value) field.value = label.name;
}

// The colour is mixed on its own sheet, which takes the category's sheet's place meanwhile. Mealie gets it once, when
// that sheet is put away, and only if it was touched.
// A category left at Mealie's grey starts from the colour the app shows it in.
const mixing = ref(false), mixed = ref(''), before = ref('');
function mix() {
  const { name, color } = chosen.value!;
  before.value = mixed.value = hueOfHex(color) === null ? colorForName(name) : color;
  mixing.value = true;
}
async function mixDone() {
  mixing.value = false; failed.value = '';
  if (chosen.value && mixed.value !== before.value) await changeLabel(client, chosen.value, { color: mixed.value }).catch(() => { failed.value = 'listNotDeleted'; });
}

// Deleting is for everyone and cannot be undone, so the sheet asks first.
const asking = ref(false), deleting = ref(false);
async function remove() {
  deleting.value = true; failed.value = '';
  try {
    await deleteLabel(client, chosenId.value);
    await sheet.value?.close();
  } catch { failed.value = 'listNotDeleted'; }
  deleting.value = false;
}
</script>

<template>
  <h2 id="categories" class="cat">{{ t('categories') }}</h2>
  <p class="hint">{{ t(labels.data.value?.length === 0 ? 'noCategories' : 'categoriesHelp') }}</p>
  <div v-if="labels.data.value?.length" class="card">
    <button v-for="l in sorted" :key="l.id" class="line" data-press @click="open(l.id)">
      <i class="dot" :style="{ '--h': hueOfLabel(l) }" /><span>{{ l.name }}</span><UiIcon name="chevron" />
    </button>
  </div>
  <NewCategory @made="open($event.id)" />

  <BottomSheet v-if="chosen && !mixing" ref="sheet" :label="chosen.name" @close="chosenId = ''">
    <template v-if="!asking">
      <div class="who" data-grab>
        <input class="name" :value="chosen.name" :aria-label="t('categoryName')" enterkeyhint="done" autocapitalize="sentences" @change="rename" @keydown.enter="($event.target as HTMLInputElement).blur()" />
      </div>
      <button class="line" data-press @click="mix"><span>{{ t('color') }}</span><i class="dot" :style="{ '--h': hueOfLabel(chosen) }" /><UiIcon name="chevron" /></button>
      <button class="line danger" data-press @click="asking = true; failed = ''"><span>{{ t('deleteCategory') }}</span></button>
      <p v-if="failed" class="note bad" role="alert">{{ t(failed) }}</p>
    </template>
    <template v-else>
      <h2 class="ask" data-grab>{{ t('deleteListAsk', chosen.name) }}</h2>
      <p class="what">{{ t('deleteCategoryText') }}</p>
      <button class="btn danger" data-press :disabled="deleting" @click="remove">{{ t('deleteNow') }}</button>
      <p v-if="failed" class="note bad" role="alert">{{ t(failed) }}</p>
      <button class="ghost" data-press :disabled="deleting" @click="asking = false">{{ t('keepList') }}</button>
    </template>
  </BottomSheet>
  <ColorSheet v-if="mixing" v-model="mixed" :title="chosen?.name ?? t('color')" @close="mixDone" />
</template>

<style scoped>
.cat { margin-top: 26px; }
.cat + .hint { margin-top: -4px; }
.line { width: 100%; text-align: left; font: inherit; color: inherit; }
.line > span { flex: 1; min-width: 0; }
.line.danger { color: var(--danger); font-weight: 500; }
/* the head of the sheet is its handle; the name in it is a field to type over (as in ItemSheet.vue) */
.who { display: flex; margin-bottom: 8px; touch-action: none; cursor: grab; }
.name { flex: 1; min-width: 0; min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--field); outline: none; font-size: 1.25rem; font-weight: 600; cursor: text; touch-action: auto; }
.name:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
.ask { font-size: 1.25rem; font-weight: 600; padding: 4px 2px 10px; text-wrap: balance; }
.what { color: var(--ink2); margin: 0 2px 22px; }
.btn.danger { background: var(--danger); color: var(--solid); }
.note { margin: 10px 4px 0; text-align: left; }
</style>
