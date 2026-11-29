<script setup lang="ts">
import { computed } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { forgetLocalData, useLists } from '../api/lists';
import { session } from '../session';
import { settings } from '../settings';
import { t } from '../i18n';
import AppHeader from '../components/AppHeader.vue';
import ListCard from '../components/ListCard.vue';

const lists = useLists();
const client = useQueryClient();
function signOut() {
  forgetLocalData(client);
  session.clear();
}
const all = computed(() => lists.data.value ?? []);
// The list used last leads; the others follow as compact rows.
const lead = computed(() => all.value.find(l => l.id === settings.lastList) ?? all.value[0]);
const rest = computed(() => all.value.filter(l => l.id !== lead.value?.id));
</script>

<template>
  <AppHeader :title="t('lists')" big />
  <main class="page">
    <div style="height: 10px" />
    <ListCard v-if="lead" :id="lead.id" :name="lead.name ?? ''" lead />
    <div v-if="rest.length" class="card">
      <ListCard v-for="l in rest" :id="l.id" :key="l.id" :name="l.name ?? ''" />
    </div>
    <p v-if="lists.isSuccess.value && !all.length" class="note">{{ t('noLists') }}</p>
    <button class="ghost" data-press @click="signOut">{{ t('signOut') }}</button>
  </main>
</template>
