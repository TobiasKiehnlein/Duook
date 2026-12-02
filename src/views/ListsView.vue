<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQueryClient } from '@tanstack/vue-query';
import { createList, useLists } from '../api/lists';
import { colorOf, iconOf } from '../list-icons';
import { inOrder, mainFirst } from '../list-model';
import { useLongPress } from '../long-press';
import { mainList, settings } from '../settings';
import { tour } from '../accounts';
import { demo } from '../native';
import { t } from '../i18n';
import AppHeader from '../components/AppHeader.vue';
import DuookMark from '../components/DuookMark.vue';
import InstallCard from '../components/InstallCard.vue';
import ListCard from '../components/ListCard.vue';
import PullRefresh from '../components/PullRefresh.vue';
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
const indent = computed(() => rows.value.some(l => iconOf(l) || colorOf(l)));
// The lists this device leaves out can be looked at all the same: an eye in the header shows them below the others,
// stepped back. From there a list opens as usual, and a long press leads to the page that brings it back.
/** Mealie has no list at all yet */
const none = computed(() => lists.isSuccess.value && !lists.data.value?.length);
const away = computed(() => inOrder(lists.data.value ?? [], settings.listOrder).filter(l => settings.hiddenLists.includes(l.id)));

// A long press on a list (or a right click) opens the page for what can be set about it; the tap that ends it does not open the list.
const press = useLongPress(id => {
  router.push({ name: 'listEdit', params: { id } });
  // the page changes under the finger: whatever lifting it would click on the new page is not meant
  const eat = (event: Event) => { event.preventDefault(); event.stopPropagation(); };
  addEventListener('click', eat, { capture: true, once: true });
  // only that one: the next press or key is a new action, and its click counts
  for (const next of ['pointerdown', 'keydown']) addEventListener(next, () => removeEventListener('click', eat, true), { capture: true, once: true });
});
const held = (event: Event) => { if (press.swallow()) event.preventDefault(); };

// A new list: the button turns into a field for its name. Mealie makes the list, so it needs a connection;
// once it is there it opens, ready for its first entry.
const client = useQueryClient();
const naming = ref(false), name = ref(''), creating = ref(false), failed = ref(false), field = ref<HTMLInputElement>();
async function startNaming() { naming.value = true; failed.value = false; await nextTick(); field.value?.focus(); }
async function create() {
  const wanted = name.value.trim();
  if (!wanted || creating.value) return;
  creating.value = true; failed.value = false;
  try {
    const id = await createList(client, wanted);
    router.push({ name: 'list', params: { id } });
  } catch { failed.value = true; }
  creating.value = false;
}

/** The demo: back to the household as it was invented. The settings stay. */
function startOver() {
  for (const key of ['duook.demo', 'duook.cache', 'duook.queue']) localStorage.removeItem(key);
  location.reload();
}
</script>

<template>
  <AppHeader :title="t('lists')" big>
    <button v-if="away.length" class="ib" data-press :aria-label="t('showHidden')" :aria-pressed="showHidden" @click="showHidden = !showHidden"><UiIcon :name="showHidden ? 'eye' : 'eyeOff'" /></button>
    <RouterLink class="ib" data-press :to="{ name: 'settings' }" :aria-label="t('settings')"><UiIcon name="gear" :weight="1.9" /></RouterLink>
  </AppHeader>
  <PullRefresh />
  <main class="page" v-on="press.on" @click.capture="held">
    <div style="height: 10px" />
    <ListCard v-for="l in big" :id="l.id" :key="l.id" :name="l.name ?? ''" :icon="iconOf(l)" :color="colorOf(l)" lead />
    <div v-if="rows.length" class="card">
      <ListCard v-for="l in rows" :id="l.id" :key="l.id" :name="l.name ?? ''" :icon="iconOf(l)" :color="colorOf(l)" :indent="indent" />
    </div>
    <div v-if="lists.isLoading.value" class="waiting"><DuookMark busy /></div>
    <!-- No list yet: the app's mark with its disc still open and a few words, as on an empty list (ListView.vue),
         and right below them the one thing there is to do. -->
    <div v-if="none" class="lead none">
      <DuookMark class="cheer" intro open />
      <h2>{{ t('noLists') }}</h2>
      <p>{{ t('noListsHint') }}</p>
    </div>
    <p v-else-if="lists.isSuccess.value && !all.length" class="note">{{ t('allHidden') }}</p>

    <template v-if="showHidden && away.length">
      <h2 class="cat">{{ t('hiddenLists') }}</h2>
      <div class="card away">
        <ListCard v-for="l in away" :id="l.id" :key="l.id" :name="l.name ?? ''" :icon="iconOf(l)" :color="colorOf(l)" :indent="away.some(a => iconOf(a) || colorOf(a))" />
      </div>
    </template>

    <form v-if="naming" class="new" @submit.prevent="create">
      <input ref="field" v-model="name" class="field" :placeholder="t('listName')" :aria-label="t('listName')" enterkeyhint="done" autocapitalize="sentences" @keydown.esc="naming = false" @blur="name.trim() || creating || (naming = false)" />
      <button class="btn" data-press :disabled="!name.trim() || creating">{{ t('createList') }}</button>
    </form>
    <button v-else-if="lists.isSuccess.value" class="add" :class="none ? 'btn first' : 'ghost'" data-press @click="startNaming"><UiIcon name="plus" :weight="none ? 2.4 : undefined" />{{ t('newList') }}</button>
    <p v-if="failed" class="note bad" role="alert">{{ t('listNotCreated') }}</p>

    <section v-if="demo && !tour" class="card about">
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

<script lang="ts">
// whether the hidden lists are shown; kept while the app runs, so coming back from one of them finds them still there
const showHidden = ref(false);
</script>

<style scoped>
.away > a { opacity: .55; }
.note { margin: 28px 20px; text-wrap: balance; }
.note.bad { margin: 10px 20px; }
.add { display: flex; justify-content: center; align-items: center; gap: 8px; margin: 6px 0; }
.none { display: grid; justify-items: center; text-align: center; padding: 15dvh 24px 22px; }
.none .cheer { --mark: 52px; display: block; margin-bottom: 22px; }
.none p { max-width: 30em; text-wrap: balance; }
.first { width: auto; margin: 0 auto 28px; padding: 0 26px 0 20px; }
.add svg { width: 18px; height: 18px; }
.new { display: flex; gap: 10px; margin: 10px 0; }
.new .field { flex: 1; min-width: 0; }
.new .btn { width: auto; min-height: 56px; }
.about { padding: 18px 18px 8px; }
.about strong { display: block; font-weight: 600; }
.about p { font-size: .9375rem; color: var(--ink2); margin-top: 4px; }
.about div { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 0 20px; margin-top: 6px; }
.about button, .about a { display: grid; place-items: center; min-height: 46px; font-size: .9375rem; font-weight: 600; color: var(--accent-ink); text-decoration: none; }
.about button { color: var(--ink2); }
</style>

