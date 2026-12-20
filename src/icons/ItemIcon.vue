<script setup lang="ts">
import { computed } from 'vue';
import { packImage } from './packs';

const props = defineProps<{ icon?: string; letter?: string }>();
const picture = computed(() => props.icon && packImage(props.icon));
</script>

<template>
  <img v-if="picture" :src="picture" alt="" loading="lazy" decoding="async" />
  <svg v-else-if="icon" aria-hidden="true"><use :href="`/icons.svg#${icon}`" /></svg>
  <template v-else>{{ letter }}</template>
</template>
