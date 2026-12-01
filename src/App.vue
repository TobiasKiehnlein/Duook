<script setup lang="ts">
import { useRoute } from 'vue-router';
import AppBackground from './components/AppBackground.vue';
import UndoToast from './components/UndoToast.vue';
import UpdatePrompt from './components/UpdatePrompt.vue';
import { useSync } from './api/lists';
import { session } from './session';
import { updatable } from './update';

const route = useRoute();
if (session.token) useSync();
</script>

<template>
  <AppBackground :variant="route.name === 'login' ? 'login' : 'default'" />
  <RouterView />
  <UndoToast />
  <UpdatePrompt v-if="updatable" />
</template>
