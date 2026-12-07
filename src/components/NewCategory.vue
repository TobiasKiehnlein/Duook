<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { createLabel, useLabels, type Label } from '../api/lists';
import { t } from '../i18n';
import UiIcon from './UiIcon.vue';

// A new category, made where one is missed: among the categories to choose for an entry, and below a list's
// categories. As with a new list the button becomes the field for its name. Mealie makes it for everyone and adds it
// to every list. A name there already is (in whatever case) is that category, not a second one of the name.
const emit = defineEmits<{ made: [label: Label] }>();
const client = useQueryClient(), labels = useLabels();
const naming = ref(false), name = ref(''), creating = ref(false), failed = ref(false), field = ref<HTMLInputElement>();
async function startNaming() { naming.value = true; failed.value = false; await nextTick(); field.value?.focus(); }
async function create() {
  const wanted = name.value.trim();
  if (!wanted || creating.value) return;
  creating.value = true; failed.value = false;
  try {
    emit('made', labels.data.value?.find(l => l.name.trim().toLowerCase() === wanted.toLowerCase()) ?? await createLabel(client, wanted));
    name.value = ''; naming.value = false;
  } catch { failed.value = true; }
  creating.value = false;
}
</script>

<template>
  <form v-if="naming" class="new" @submit.prevent="create">
    <input ref="field" v-model="name" class="field" :placeholder="t('categoryName')" :aria-label="t('categoryName')" enterkeyhint="done" autocapitalize="sentences" @keydown.esc.stop="naming = false" @blur="name.trim() || creating || (naming = false)" />
    <button class="btn" data-press :disabled="!name.trim() || creating">{{ t('createList') }}</button>
  </form>
  <button v-else class="ghost add" data-press @click="startNaming"><UiIcon name="plus" />{{ t('newCategory') }}</button>
  <p v-if="failed" class="note bad" role="alert">{{ t('categoryNotCreated') }}</p>
</template>

<style scoped>
/* as "new list" on the overview (ListsView.vue) */
.add { display: flex; justify-content: center; align-items: center; gap: 8px; margin: 6px 0; }
.add svg { width: 18px; height: 18px; }
.new { display: flex; gap: 10px; margin: 10px 0; }
.new .field { flex: 1; min-width: 0; }
.new .btn { width: auto; min-height: 56px; }
</style>
