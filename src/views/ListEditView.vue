<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useQueryClient } from '@tanstack/vue-query';
import { changeList, deleteList, orderLabels, useLists, useLiveList } from '../api/lists';
import { hueOfLabel } from '../categories';
import { t } from '../i18n';
import { PRESETS } from '../accents';
import { colorOf, iconOf } from '../list-icons';
import { inOrder, mainFirst } from '../list-model';
import { goUp } from '../router';
import { settings, toggleHidden } from '../settings';
import AppHeader from '../components/AppHeader.vue';
import BottomSheet from '../components/BottomSheet.vue';
import ColorSheet from '../components/ColorSheet.vue';
import ListIcon from '../components/ListIcon.vue';
import ListOrder from '../components/ListOrder.vue';
import UiIcon from '../components/UiIcon.vue';

// What can be set about a list, behind a long press on the overview and in the list's menu: its name, its icon and
// the order of its categories (kept in Mealie, for everyone), and its place on this device's overview. At the end
// the list can be deleted.
const props = defineProps<{ id: string }>();
const router = useRouter();
const client = useQueryClient();
const lists = useLists();
const { list } = useLiveList(() => props.id);
const name = computed(() => lists.data.value?.find(l => l.id === props.id)?.name ?? '');
const icon = computed(() => iconOf(lists.data.value?.find(l => l.id === props.id)));
const color = computed(() => colorOf(lists.data.value?.find(l => l.id === props.id)));

/** Back to where this page was opened from: the overview or the list. */
const leave = () => (history.state?.back ? router.back() : router.replace({ name: 'list', params: { id: props.id } }));

// --- name: saved with the list in Mealie, so it needs a connection
const nameFailed = ref(false);
async function rename(event: Event) {
  const field = event.target as HTMLInputElement, wanted = field.value.trim(), old = name.value;
  nameFailed.value = false;
  if (!wanted || wanted === old) { field.value = old; return; }
  await changeList(client, props.id, { name: wanted }).catch(() => { nameFailed.value = true; field.value = old; });
}

// --- colour: kept with the list in Mealie like its icon, so everyone sees the list in it. Without one each device
// shows the list in its own accent.
const colorFailed = ref(false);
async function paint(to: string | null) {
  colorFailed.value = false;
  if ((to ?? undefined)?.toLowerCase() !== color.value?.toLowerCase()) await changeList(client, props.id, { color: to }).catch(() => { colorFailed.value = true; });
}
// A colour of its own is mixed on a sheet. The icon above shows it meanwhile; Mealie gets it once, when the sheet is
// put away, and only if it was touched.
const mixing = ref(false), mixed = ref('');
const own = computed(() => !!color.value && !PRESETS.some(([, preset]) => preset.toLowerCase() === color.value!.toLowerCase()));
function mix() { mixed.value = color.value ?? settings.accent; mixing.value = true; }
function mixDone() {
  mixing.value = false;
  if (mixed.value.toLowerCase() !== (color.value ?? settings.accent).toLowerCase()) paint(mixed.value);
}

// --- main list and place on the overview, both kept on this device. A list chosen as the main one leads and cannot
// be moved; the others follow in the order of the settings. Without a chosen one the list used last leads the overview,
// which is every list opened from its own menu, so that does not hold anything in place here.
const main = computed({ get: () => settings.primaryList === props.id, set: on => { settings.primaryList = on ? props.id : ''; } });
const order = computed(() => inOrder(lists.data.value ?? [], settings.listOrder));
const shown = computed(() => mainFirst(order.value.filter(l => !settings.hiddenLists.includes(l.id)), settings.primaryList).map(l => l.id));
const place = computed(() => shown.value.indexOf(props.id));
/** the highest place a list can be moved to: the one below a chosen main list */
const top = computed(() => (shown.value[0] === settings.primaryList ? 1 : 0));
function move(by: -1 | 1) {
  const other = shown.value[place.value + by], ids = order.value.map(l => l.id);
  if (!other || main.value || place.value + by < top.value) return;
  // the list changes places with its visible neighbour; hidden lists stay where they are
  const [a, b] = [ids.indexOf(props.id), ids.indexOf(other)];
  [ids[a], ids[b]] = [ids[b]!, ids[a]!];
  settings.listOrder = ids;
}

// --- the order of the categories, to match the way through the shop. Mealie keeps it with the list.
const categories = computed(() => list.value?.labelSettings.map(s => ({ id: s.labelId, name: s.label.name, hue: hueOfLabel(s.label) })) ?? []);
const orderFailed = ref(false);
async function arrange(ids: string[]) {
  orderFailed.value = false;
  if (list.value) await orderLabels(client, list.value, ids).catch(() => { orderFailed.value = true; });
}

// --- deleting: in Mealie and for everyone, so a sheet asks first. Afterwards the device forgets the list and the
// page leaves for the overview, past the list's own page if it was opened from there.
const asking = ref(false), deleting = ref(false), deleteFailed = ref(false), sheet = ref<{ close(): Promise<void> }>();
async function removeList() {
  deleting.value = true; deleteFailed.value = false;
  try {
    await deleteList(client, props.id);
  } catch { deleteFailed.value = true; deleting.value = false; return; }
  const gone = (id: string) => id !== props.id;
  Object.assign(settings, { listOrder: settings.listOrder.filter(gone), hiddenLists: settings.hiddenLists.filter(gone) });
  if (!gone(settings.primaryList)) settings.primaryList = '';
  if (!gone(settings.lastList)) settings.lastList = '';
  const viaList = history.state?.back === router.resolve({ name: 'list', params: { id: props.id } }).fullPath;
  if (viaList && history.state.position >= 2) router.go(-2); else goUp({ name: 'lists' });
}
</script>

<template>
  <AppHeader :title="t('editList')">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="leave"><UiIcon name="back" /></button>
    </template>
  </AppHeader>

  <main class="page">
    <div class="card top">
     <div class="who">
      <RouterLink class="choose" data-press :to="{ name: 'listIcon', params: { id } }" :aria-label="t('iconFor', name)">
        <ListIcon v-if="icon" :icon="icon" :color="mixing ? mixed : color" />
        <i v-else class="none"><UiIcon name="plus" /></i>
      </RouterLink>
      <input class="name" :value="name" :aria-label="t('name')" enterkeyhint="done" autocapitalize="sentences" @change="rename" @keydown.enter="($event.target as HTMLInputElement).blur()" />
     </div>
      <p class="swl">{{ t('listColor') }}</p>
      <div class="sws">
        <button class="sw unset" data-press :aria-label="t('noListColor')" :aria-pressed="!color" @click="paint(null)" />
        <button v-for="[label, preset] in PRESETS" :key="preset" class="sw" data-press :style="{ background: preset }" :aria-label="label" :aria-pressed="color?.toLowerCase() === preset.toLowerCase()" @click="paint(preset)" />
        <button class="sw own" data-press :aria-label="t('ownColor')" :aria-pressed="own" :style="{ '--own': color }" @click="mix"><UiIcon name="plus" /></button>
      </div>
    </div>
    <p v-if="nameFailed" class="note bad" role="alert">{{ t('nameNotSaved') }}</p>
    <p v-if="colorFailed" class="note bad" role="alert">{{ t('colorNotSaved') }}</p>

    <h2 class="cat">{{ t('onThisDevice') }}</h2>
    <div class="card">
      <label class="line">
        <span>{{ t('showOnOverview') }}</span>
        <input type="checkbox" class="tgl" role="switch" :checked="!settings.hiddenLists.includes(id)" @change="toggleHidden(id)" />
      </label>
      <template v-if="place >= 0">
        <label class="line">
          <span>{{ t('mainList') }}<small>{{ t('mainListLeads') }}</small></span>
          <input v-model="main" type="checkbox" class="tgl" role="switch" />
        </label>
        <div class="line" :class="{ fixed: main }">
          <span>{{ t('placeOnOverview') }}</span>
          <div class="step">
            <button data-press :disabled="main || place <= top" :aria-label="t('moveUp')" @click="move(-1)"><UiIcon name="down" class="up" /></button>
            <em>{{ t('placeOf', place + 1, shown.length) }}</em>
            <button data-press :disabled="main || place === shown.length - 1" :aria-label="t('moveDown')" @click="move(1)"><UiIcon name="down" /></button>
          </div>
        </div>
      </template>
    </div>

    <h2 class="cat">{{ t('orderCategories') }}</h2>
    <p class="hint">{{ t(categories.length || !list ? 'orderCategoriesHelp' : 'noCategories') }}</p>
    <p v-if="orderFailed" class="note bad" role="alert">{{ t('orderNotSaved') }}</p>
    <ListOrder v-if="categories.length" plain :lists="categories" @order="arrange" />
    <!-- new ones, their colours and deleting are everyone's and every list's: in the settings -->
    <RouterLink class="ghost manage" data-press :to="{ name: 'settings', hash: '#categories' }">{{ t('manageCategories') }}</RouterLink>

    <button class="ghost delete" data-press @click="asking = true; deleteFailed = false">{{ t('deleteList') }}</button>
  </main>

  <ColorSheet v-if="mixing" v-model="mixed" :title="t('ownColor')" @close="mixDone" />
  <BottomSheet v-if="asking" ref="sheet" :label="t('deleteList')" @close="asking = false">
    <h2 class="ask">{{ t('deleteListAsk', name) }}</h2>
    <p class="what">{{ t('deleteListText') }}</p>
    <button class="btn danger" data-press :disabled="deleting" @click="removeList">{{ t('deleteNow') }}</button>
    <p v-if="deleteFailed" class="note bad" role="alert">{{ t('listNotDeleted') }}</p>
    <button class="ghost" data-press :disabled="deleting" @click="sheet?.close()">{{ t('keepList') }}</button>
  </BottomSheet>
</template>

<style scoped>
/* the list itself leads the page: its icon, which opens the choice of another, and its name to type over */
.top { margin-top: 10px; padding-top: 14px; }
.who { display: flex; align-items: center; gap: 14px; }
.swl { padding: 14px 0 10px; font-size: .8125rem; color: var(--ink2); }
.sws { grid-template-columns: repeat(8, 1fr); }
/* no colour of its own: every device shows the list in its own accent */
.sw.unset { border: 1.5px dashed var(--ink3); background: linear-gradient(135deg, transparent 46%, var(--ink3) 46% 54%, transparent 54%); }
.choose { --size: 52px; flex: none; display: grid; place-items: center; color: var(--ink3); }
.choose .none { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 30%; border: 1.5px dashed var(--ink3); }
.choose .none svg { width: 18px; height: 18px; }
.name { flex: 1; min-width: 0; min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--field); outline: none; font-size: 1.25rem; font-weight: 600; }
.name:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
.note { margin: 10px 4px 0; text-align: left; }
.cat { margin-top: 26px; }
.cat + .hint { margin-top: -4px; }
.line small { display: block; font-size: .8125rem; color: var(--ink2); margin-top: 1px; }
.step { display: flex; align-items: center; margin-right: -10px; }
.step button { display: grid; place-items: center; width: 40px; height: 44px; }
.step button[disabled] { color: var(--ink3); opacity: .5; cursor: default; }
.step svg { width: 20px; height: 20px; }
.step .up { transform: rotate(180deg); }
.step em { min-width: 3.2em; text-align: center; }
.manage { margin-top: 6px; text-decoration: none; }
.delete { margin-top: 18px; color: var(--danger); }
.ask { font-size: 1.375rem; font-weight: 600; padding: 0 2px; text-wrap: balance; }
.what { color: var(--ink2); margin: 6px 2px 22px; }
.btn.danger { background: var(--danger); color: var(--solid); }
/* a chosen main list's place is not to be had */
.fixed > span, .fixed em { color: var(--ink3); }
</style>
