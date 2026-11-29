<script setup lang="ts">
import { computed } from 'vue';
import { useLists } from '../api/lists';
import { mainList } from '../settings';
import { t } from '../i18n';
import AppHeader from '../components/AppHeader.vue';
import InstallCard from '../components/InstallCard.vue';
import ListCard from '../components/ListCard.vue';
import UiIcon from '../components/UiIcon.vue';

const lists = useLists();
const all = computed(() => lists.data.value ?? []);
// The main list leads (the one chosen in the settings, otherwise the one used last); the others follow as compact rows.
const lead = computed(() => all.value.find(l => l.id === mainList()) ?? all.value[0]);
const rest = computed(() => all.value.filter(l => l.id !== lead.value?.id));
</script>

<template>
  <AppHeader :title="t('lists')" big>
    <RouterLink class="ib" data-press :to="{ name: 'settings' }" :aria-label="t('settings')"><UiIcon name="gear" :weight="1.9" /></RouterLink>
  </AppHeader>
  <main class="page">
    <div style="height: 10px" />
    <ListCard v-if="lead" :id="lead.id" :name="lead.name ?? ''" lead />
    <div v-if="rest.length" class="card">
      <ListCard v-for="l in rest" :id="l.id" :key="l.id" :name="l.name ?? ''" />
    </div>
    <p v-if="lists.isSuccess.value && !all.length" class="note">{{ t('noLists') }}</p>

    <InstallCard />
  </main>
</template>

