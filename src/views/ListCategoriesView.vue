<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQueryClient } from '@tanstack/vue-query';
import { orderLabels, useLiveList } from '../api/lists';
import { hueOfLabel } from '../categories';
import { t } from '../i18n';
import AppHeader from '../components/AppHeader.vue';
import ListOrder from '../components/ListOrder.vue';
import UiIcon from '../components/UiIcon.vue';

// The order of a list's categories, to match the way through the shop. Mealie keeps it with the list.
const props = defineProps<{ id: string }>();
const router = useRouter();
const client = useQueryClient();
const { list } = useLiveList(() => props.id);
const rows = computed(() => list.value?.labelSettings.map(s => ({ id: s.labelId, name: s.label.name, hue: hueOfLabel(s.label) })) ?? []);

/** Back to where this page was opened from: the overview or the list. */
const leave = () => (history.state?.back ? router.back() : router.replace({ name: 'list', params: { id: props.id } }));
const failed = ref(false);
async function order(ids: string[]) {
  failed.value = false;
  if (list.value) await orderLabels(client, list.value, ids).catch(() => { failed.value = true; });
}
</script>

<template>
  <AppHeader :title="t('orderCategories')" :sub="list?.name ?? ''">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="leave"><UiIcon name="back" /></button>
    </template>
  </AppHeader>

  <main class="page">
    <p class="hint">{{ t(rows.length || !list ? 'orderCategoriesHelp' : 'noCategories') }}</p>
    <p v-if="failed" class="note bad" role="alert">{{ t('orderNotSaved') }}</p>
    <ListOrder v-if="rows.length" plain :lists="rows" @order="order" />
  </main>
</template>

<style scoped>
.hint { margin: 10px 4px 14px; }
.note { margin: 0 4px 12px; text-align: left; }
</style>
