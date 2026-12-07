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
// colour of each, and deleting one. (Their order is a list's own and is arranged on that list's page.) A tap on a
// category opens its sheet; a new one opens its sheet at once, for its colour.
const client = useQueryClient(), labels = useLabels();
const chosenId = ref(''), chosen = computed(() => labels.data.value?.find(l => l.id === chosenId.value));
const sheet = ref<{ close(): Promise<void> }>(), failed = ref(false);
function open(id: string) { asking.value = false; failed.value = false; chosenId.value = id; }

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
  mixing.value = false; failed.value = false;
  if (chosen.value && mixed.value !== before.value) await changeLabel(client, chosen.value, mixed.value).catch(() => { failed.value = true; });
}

// Deleting is for everyone and cannot be undone, so the sheet asks first.
const asking = ref(false), deleting = ref(false);
async function remove() {
  deleting.value = true; failed.value = false;
  try {
    await deleteLabel(client, chosenId.value);
    await sheet.value?.close();
  } catch { failed.value = true; }
  deleting.value = false;
}
</script>

<template>
  <h2 id="categories" class="cat">{{ t('categories') }}</h2>
  <p class="hint">{{ t(labels.data.value?.length === 0 ? 'noCategories' : 'categoriesHelp') }}</p>
  <div v-if="labels.data.value?.length" class="card">
    <button v-for="l in labels.data.value" :key="l.id" class="line" data-press @click="open(l.id)">
      <i class="dot" :style="{ '--h': hueOfLabel(l) }" /><span>{{ l.name }}</span><UiIcon name="chevron" />
    </button>
  </div>
  <NewCategory @made="open($event.id)" />

  <BottomSheet v-if="chosen && !mixing" ref="sheet" :label="chosen.name" @close="chosenId = ''">
    <template v-if="!asking">
      <h2 class="ask" data-grab>{{ chosen.name }}</h2>
      <button class="line" data-press @click="mix"><span>{{ t('color') }}</span><i class="dot" :style="{ '--h': hueOfLabel(chosen) }" /><UiIcon name="chevron" /></button>
      <button class="line danger" data-press @click="asking = true; failed = false"><span>{{ t('deleteCategory') }}</span></button>
      <p v-if="failed" class="note bad" role="alert">{{ t('listNotDeleted') }}</p>
    </template>
    <template v-else>
      <h2 class="ask" data-grab>{{ t('deleteListAsk', chosen.name) }}</h2>
      <p class="what">{{ t('deleteCategoryText') }}</p>
      <button class="btn danger" data-press :disabled="deleting" @click="remove">{{ t('deleteNow') }}</button>
      <p v-if="failed" class="note bad" role="alert">{{ t('listNotDeleted') }}</p>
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
.ask { font-size: 1.25rem; font-weight: 600; padding: 4px 2px 10px; text-wrap: balance; }
.what { color: var(--ink2); margin: 0 2px 22px; }
.btn.danger { background: var(--danger); color: var(--solid); }
.note { margin: 10px 4px 0; text-align: left; }
</style>
