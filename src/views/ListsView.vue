<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useLists } from '../api/lists';
import { iconOf } from '../list-icons';
import { inOrder, mainFirst } from '../list-model';
import { useLongPress } from '../long-press';
import { mainList, settings } from '../settings';
import { demo } from '../native';
import { t } from '../i18n';
import AppHeader from '../components/AppHeader.vue';
import InstallCard from '../components/InstallCard.vue';
import ListCard from '../components/ListCard.vue';
import UiIcon from '../components/UiIcon.vue';

const router = useRouter();
const lists = useLists();
// lists hidden in the settings are left out on this device
const all = computed(() => inOrder(lists.data.value ?? [], settings.listOrder).filter(l => !settings.hiddenLists.includes(l.id)));
// The main list comes first (the one chosen in the settings, otherwise the one used last). How many lists
// get a large card is a setting: all of them, only the main one, or none; the rest are compact rows.
const ordered = computed(() => mainFirst(all.value, mainList()));
const big = computed(() => ordered.value.slice(0, settings.bigCards === 'all' ? ordered.value.length : settings.bigCards === 'main' ? 1 : 0));
const rows = computed(() => ordered.value.slice(big.value.length));
const indent = computed(() => rows.value.some(l => iconOf(l)));

// A long press on a list (or a right click) opens the page for what can be set about it; the tap that ends it does not open the list.
const press = useLongPress(id => {
  router.push({ name: 'listEdit', params: { id } });
  // the page changes under the finger: whatever lifting it would click on the new page is not meant
  const eat = (event: Event) => { event.preventDefault(); event.stopPropagation(); };
  addEventListener('click', eat, { capture: true, once: true });
  addEventListener('pointerdown', () => removeEventListener('click', eat, true), { capture: true, once: true });
});
const held = (event: Event) => { if (press.swallow()) event.preventDefault(); };

/** The demo: back to the household as it was invented. The settings stay. */
function startOver() {
  for (const key of ['duook.demo', 'duook.cache', 'duook.queue']) localStorage.removeItem(key);
  location.reload();
}
</script>

<template>
  <AppHeader :title="t('lists')" big>
    <RouterLink class="ib" data-press :to="{ name: 'settings' }" :aria-label="t('settings')"><UiIcon name="gear" :weight="1.9" /></RouterLink>
  </AppHeader>
  <main class="page" v-on="press.on" @click.capture="held">
    <div style="height: 10px" />
    <ListCard v-for="l in big" :id="l.id" :key="l.id" :name="l.name ?? ''" :icon="iconOf(l)" lead />
    <div v-if="rows.length" class="card">
      <ListCard v-for="l in rows" :id="l.id" :key="l.id" :name="l.name ?? ''" :icon="iconOf(l)" :indent="indent" />
    </div>
    <p v-if="lists.isSuccess.value && !all.length" class="note">{{ t(lists.data.value?.length ? 'allHidden' : 'noLists') }}</p>

    <section v-if="demo" class="card about">
      <strong>{{ t('demoTitle') }}</strong>
      <p>{{ t('demoText') }}</p>
      <div>
        <button data-press @click="startOver">{{ t('demoReset') }}</button>
        <a data-press href="https://github.com/TobiasKiehnlein/Duook#run-it">{{ t('demoMore') }}</a>
      </div>
    </section>
    <InstallCard />
  </main>
</template>

<style scoped>
.note { margin: 28px 20px; text-wrap: balance; }
.about { padding: 18px 18px 8px; }
.about strong { display: block; font-weight: 600; }
.about p { font-size: .9375rem; color: var(--ink2); margin-top: 4px; }
.about div { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 0 20px; margin-top: 6px; }
.about button, .about a { display: grid; place-items: center; min-height: 46px; font-size: .9375rem; font-weight: 600; color: var(--accent-ink); text-decoration: none; }
.about button { color: var(--ink2); }
</style>

