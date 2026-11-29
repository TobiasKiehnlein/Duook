<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { api } from '../api/client';
import { session } from '../session';
import { t } from '../i18n';

// Placeholder until step 2: proves the signed-in API connection.
const lists = useQuery({
  queryKey: ['lists'],
  queryFn: async () => (await api.GET('/api/households/shopping/lists', { params: { query: { perPage: -1 } } })).data?.items ?? [],
});
</script>

<template>
  <main class="lists">
    <h1>{{ t('lists') }}</h1>
    <ul>
      <li v-for="list in lists.data.value" :key="list.id">{{ list.name }}</li>
    </ul>
    <button class="ghost" data-press @click="session.clear()">{{ t('signOut') }}</button>
  </main>
</template>

<style scoped>
.lists { max-width: 430px; margin: 0 auto; padding: calc(24px + env(safe-area-inset-top)) 18px 40px; }
h1 { font-size: 1.875rem; font-weight: 600; letter-spacing: -.02em; padding: 0 12px 16px; }
ul { list-style: none; padding: 4px 18px; border-radius: var(--r-l); background: var(--tile); border: 1px solid var(--tile-brd); box-shadow: var(--shadow-s); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass); }
li { min-height: 54px; display: flex; align-items: center; border-top: 1px solid var(--hair); }
li:first-child { border-top: 0; }
</style>
