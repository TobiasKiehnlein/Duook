<script setup lang="ts">
defineProps<{ icon?: string; letter: string }>();
</script>

<template>
  <svg v-if="icon" aria-hidden="true"><use :href="`/icons.svg#${icon}`" /></svg>
  <template v-else>{{ letter }}</template>
</template>
