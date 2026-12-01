<script setup lang="ts">
import { useRoute } from 'vue-router';
import AppBackground from './components/AppBackground.vue';
import UndoToast from './components/UndoToast.vue';
import UpdatePrompt from './components/UpdatePrompt.vue';
import { watchEffect } from 'vue';
import { useLists, useSync } from './api/lists';
import { colorOf } from './list-icons';
import { pageAccent } from './theme';
import { session } from './session';
import { updatable } from './update';

const route = useRoute();
if (session.token) {
  useSync();
  // a list with a colour of its own shows everything in it while one of its pages is open
  const lists = useLists();
  watchEffect(() => { pageAccent.value = colorOf(lists.data.value?.find(l => l.id === route.params.id)) ?? null; });
}
</script>

<template>
  <AppBackground :variant="route.name === 'login' ? 'login' : 'default'" />
  <RouterView />
  <UndoToast />
  <UpdatePrompt v-if="updatable" />
</template>
