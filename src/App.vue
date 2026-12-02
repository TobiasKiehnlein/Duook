<script setup lang="ts">
import { useRoute } from 'vue-router';
import AppBackground from './components/AppBackground.vue';
import TourGuide from './components/TourGuide.vue';
import UndoToast from './components/UndoToast.vue';
import UpdatePrompt from './components/UpdatePrompt.vue';
import { watchEffect } from 'vue';
import { accounts, current, save, tour } from './accounts';
import { useLists, useSelf, useSync } from './api/lists';
import { colorOf } from './list-icons';
import { pageAccent } from './theme';
import { session } from './session';
import { settings } from './settings';
import { updatable } from './update';

const route = useRoute();
if (session.token) {
  useSync();
  // a list with a colour of its own shows everything in it while one of its pages is open, if the device wants that
  const lists = useLists();
  // who this account is, kept for the list of accounts in the settings, where the others are not asked
  const self = useSelf();
  watchEffect(() => {
    const me = self.data.value, name = me?.fullName || me?.username;
    if (!name || tour || (current.name === name && current.household === me?.household)) return;
    Object.assign(accounts.find(a => a.id === current.id)!, { name, household: me?.household || undefined });
    save();
  });
  watchEffect(() => { pageAccent.value = (settings.listColors === 'page' && colorOf(lists.data.value?.find(l => l.id === route.params.id))) || null; });
}
</script>

<template>
  <AppBackground :variant="route.name === 'login' ? 'login' : 'default'" />
  <RouterView />
  <UndoToast />
  <TourGuide v-if="session.token" />
  <UpdatePrompt v-if="updatable && !tour" />
</template>
