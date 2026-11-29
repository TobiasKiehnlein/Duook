<script setup lang="ts">
import { useRoute } from 'vue-router';
import AppBackground from './components/AppBackground.vue';

const route = useRoute();
</script>

<template>
  <AppBackground :variant="route.name === 'login' ? 'login' : 'default'" />
  <RouterView />
</template>
