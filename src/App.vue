<script setup lang="ts">
import { useRoute } from 'vue-router';
import AppBackground from './components/AppBackground.vue';
import { useSync } from './api/lists';
import { session } from './session';

const route = useRoute();
if (session.token) useSync();
</script>

<template>
  <AppBackground :variant="route.name === 'login' ? 'login' : 'default'" />
  <RouterView />
</template>
