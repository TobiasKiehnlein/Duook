<script setup lang="ts">
import { computed } from 'vue';
import { useLists } from '../api/lists';
import { iconOf } from '../list-icons';
import { inOrder } from '../list-model';
import { mainList, settings } from '../settings';
import { t } from '../i18n';
import AppHeader from '../components/AppHeader.vue';
import InstallCard from '../components/InstallCard.vue';
import ListCard from '../components/ListCard.vue';
import UiIcon from '../components/UiIcon.vue';

const lists = useLists();
// lists hidden in the settings are left out on this device
const all = computed(() => inOrder(lists.data.value ?? [], settings.listOrder).filter(l => !settings.hiddenLists.includes(l.id)));
// The main list comes first (the one chosen in the settings, otherwise the one used last). How many lists
// get a large card is a setting: all of them, only the main one, or none; the rest are compact rows.
const ordered = computed(() => {
  const main = all.value.find(l => l.id === mainList()) ?? all.value[0];
  return main ? [main, ...all.value.filter(l => l !== main)] : [];
});
const big = computed(() => ordered.value.slice(0, settings.bigCards === 'all' ? ordered.value.length : settings.bigCards === 'main' ? 1 : 0));
const rows = computed(() => ordered.value.slice(big.value.length));
const indent = computed(() => rows.value.some(l => iconOf(l)));
</script>

<template>
  <AppHeader :title="t('lists')" big>
    <RouterLink class="ib" data-press :to="{ name: 'settings' }" :aria-label="t('settings')"><UiIcon name="gear" :weight="1.9" /></RouterLink>
  </AppHeader>
  <main class="page">
    <div style="height: 10px" />
    <ListCard v-for="l in big" :id="l.id" :key="l.id" :name="l.name ?? ''" :icon="iconOf(l)" lead />
    <div v-if="rows.length" class="card">
      <ListCard v-for="l in rows" :id="l.id" :key="l.id" :name="l.name ?? ''" :icon="iconOf(l)" :indent="indent" />
    </div>
    <p v-if="lists.isSuccess.value && !all.length" class="note">{{ t(lists.data.value?.length ? 'allHidden' : 'noLists') }}</p>

    <InstallCard />
  </main>
</template>

<style scoped>
.note { margin: 28px 20px; text-wrap: balance; }
</style>

