<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQueryClient } from '@tanstack/vue-query';
import { changeList, useLists } from '../api/lists';
import { t } from '../i18n';
import keys from '../icons/keys.json';
import { BRANDS, iconOf } from '../list-icons';
import AppHeader from '../components/AppHeader.vue';
import ListIcon from '../components/ListIcon.vue';
import UiIcon from '../components/UiIcon.vue';

// Choosing the icon of a shopping list: shop logos first, then every icon of the library.
const props = defineProps<{ id: string }>();
const router = useRouter();
const lists = useLists();
const client = useQueryClient();
const list = computed(() => lists.data.value?.find(l => l.id === props.id));
const name = computed(() => list.value?.name ?? '');
const current = computed(() => iconOf(list.value));

const search = ref('');
const wanted = computed(() => search.value.trim().toLowerCase());
const shops = computed(() => BRANDS.filter(b => b.title.toLowerCase().includes(wanted.value)));
const icons = computed(() => {
  const q = wanted.value.replace(/\s+/g, '-');
  const found = (q ? (keys as string[]).filter(k => k.includes(q)) : (keys as string[])).slice(0, 150);
  // the icon in use leads the unfiltered list, so it can be seen without searching for it
  const own = current.value;
  return !q && own && (keys as string[]).includes(own) ? [own, ...found.filter(k => k !== own)] : found;
});

/** Back to where this page was opened from: the list's page or the settings. */
const leave = () => (history.state?.back ? router.back() : router.replace({ name: 'list', params: { id: props.id } }));
// The icon is saved with the list in Mealie, so it needs a connection.
const saving = ref(false), failed = ref(false);
async function pick(icon: string | null) {
  if (saving.value) return;
  saving.value = true;
  failed.value = false;
  try {
    await changeList(client, props.id, { icon });
    leave();
  } catch {
    failed.value = true;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppHeader :title="t('listIcon')" :sub="name">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="leave"><UiIcon name="back" /></button>
    </template>
  </AppHeader>

  <main class="page" :class="{ saving }">
    <div style="height: 8px" />
    <input v-model="search" class="field" :placeholder="t('searchIcon')" :aria-label="t('searchIcon')" autocapitalize="off" />
    <button v-if="current" class="ghost none" data-press @click="pick(null)">{{ t('noIcon') }}</button>
    <p v-if="failed" class="note bad" role="alert">{{ t('iconNotSaved') }}</p>

    <template v-if="shops.length">
      <h2 class="cat">{{ t('shops') }}</h2>
      <div class="pick">
        <button v-for="b in shops" :key="b.key" data-press :class="{ is: b.key === current }" :aria-label="b.title" :title="b.title" @click="pick(b.key)">
          <ListIcon :icon="b.key" />
        </button>
      </div>
    </template>

    <template v-if="icons.length">
      <h2 class="cat">{{ t('allIcons') }}</h2>
      <div class="pick">
        <button v-for="k in icons" :key="k" data-press :class="{ is: k === current }" :aria-label="k" :title="k" @click="pick(k)">
          <ListIcon :icon="k" />
        </button>
      </div>
    </template>
  </main>
</template>

<style scoped>
.none { margin-top: 6px; }
.note { margin-top: 10px; }
.saving .pick { opacity: .5; pointer-events: none; }
.pick { display: grid; grid-template-columns: repeat(auto-fill, minmax(56px, 1fr)); gap: 10px; }
.pick button { display: block; border-radius: 30%; }
/* the field fills the column and stays square */
.pick :deep(.licon) { width: 100%; height: auto; aspect-ratio: 1; }
.pick .is { outline: 2.5px solid var(--ink); outline-offset: 3px; }
</style>
