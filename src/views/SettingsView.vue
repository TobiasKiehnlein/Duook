<script setup lang="ts">
import { goUp } from '../router';
import { useQueryClient } from '@tanstack/vue-query';
import { PRESETS } from '../accents';
import { accounts, addAccount, current, removeAccount, use } from '../accounts';
import { canStayAwake } from '../awake';
import { computed, reactive, ref, watchEffect } from 'vue';
import { forgetLocalData, useLists, useSelf } from '../api/lists';
import { signOut as leave } from '../auth';
import { t } from '../i18n';
import { install } from '../install';
import { demo, native } from '../native';
import { colorOf, iconOf } from '../list-icons';
import { inOrder } from '../list-model';
import { PACKS } from '../icons/packs';
import { settings, toggleHidden } from '../settings';
import { install as installUpdate, latestRelease, newer, updatable } from '../update';
import AppHeader from '../components/AppHeader.vue';
import BottomSheet from '../components/BottomSheet.vue';
import CategorySettings from '../components/CategorySettings.vue';
import ChoiceList, { type Choice } from '../components/ChoiceList.vue';
import ColorSheet from '../components/ColorSheet.vue';
import { startTour } from '../components/TourGuide.vue';
import DuookMark from '../components/DuookMark.vue';
import ListOrder from '../components/ListOrder.vue';
import UiIcon from '../components/UiIcon.vue';

const self = useSelf();
const lists = useLists();
const ordered = computed(() => inOrder(lists.data.value ?? [], settings.listOrder));
// a main list that no longer exists in Mealie is forgotten
watchEffect(() => { if (lists.data.value && settings.primaryList && !lists.data.value.some(l => l.id === settings.primaryList)) settings.primaryList = ''; });
const client = useQueryClient();

// --- the settings with one of several to choose: a line says which it is, a tap opens the choice on a sheet
// A setting is either on or off (a switch) or one of several (a line that says which, and this sheet): no third kind.
const TITLES = { appearance: 'appearance', tiles: 'tilesStandOut', iconPack: 'iconPack', view: 'entriesAs', recentAtStart: 'recentAtStart', listColors: 'listColors', bigCards: 'bigCards', primaryList: 'mainList', language: 'language', decimal: 'decimalSign' } as const;
type Chosen = keyof typeof TITLES;
const choices = computed<Record<Chosen, Choice[]>>(() => ({
  appearance: [{ value: 'system', label: t('likeDevice') }, { value: 'light', label: t('light') }, { value: 'dark', label: t('dark') }],
  tiles: [{ value: 'glass', label: t('subtle') }, { value: 'raised', label: t('medium') }, { value: 'solid', label: t('strong') }],
  iconPack: [{ value: 'abstract', label: t('packAbstract') }, ...PACKS.map(p => ({ value: p, label: t(p === '3d' ? 'pack3d' : 'packPhoto') }))],
  view: [{ value: 'grid', label: t('tiles') }, { value: 'rows', label: t('rows') }],
  recentAtStart: [{ value: 'shut', label: t('folded') }, { value: 'open', label: t('unfolded') }, { value: 'last', label: t('asLeft') }],
  listColors: [{ value: 'icon', label: t('colorsIcon') }, { value: 'card', label: t('colorsCard') }, { value: 'page', label: t('colorsPage') }],
  bigCards: [{ value: 'all', label: t('bigAll') }, { value: 'main', label: t('bigMain') }, { value: 'none', label: t('bigNone') }],
  primaryList: [{ value: '', label: t('lastUsed') }, ...ordered.value.filter(l => !settings.hiddenLists.includes(l.id)).map(l => ({ value: l.id, label: l.name ?? '', icon: iconOf(l), color: colorOf(l) }))],
  language: [{ value: 'system', label: t('likeDevice') }, { value: 'de', label: 'Deutsch' }, { value: 'en', label: 'English' }],
  decimal: [{ value: 'auto', label: t('likeLanguage') }, { value: ',', label: '1,5' }, { value: '.', label: '1.5' }],
}));
const said = (key: Chosen) => choices.value[key].find(o => o.value === settings[key])?.label;
const choosing = ref<Chosen | null>(null), sheet = ref<{ close(): Promise<void> }>();
function choose(value: string) {
  Object.assign(settings, { [choosing.value!]: value });
  sheet.value?.close();
}
const ownAccent = computed(() => !PRESETS.some(([, color]) => color.toLowerCase() === settings.accent.toLowerCase()));
const mixing = ref(false);


// The Android app updates itself from the releases on GitHub: one tap looks, a second one installs what was found.
const update = reactive({ status: '' as '' | 'checking' | 'upToDate' | 'updateFailed', found: null as { version: string; url: string } | null, percent: -1, busy: false });
async function checkUpdates() {
  Object.assign(update, { status: 'checking', found: null, busy: true });
  try {
    const release = await latestRelease();
    update.found = newer(release.version, version) ? release : null;
    update.status = update.found ? '' : 'upToDate';
  } catch { update.status = 'updateFailed'; }
  update.busy = false;
}
async function loadUpdate() {
  if (!update.found) return;
  Object.assign(update, { busy: true, percent: 0, status: '' });
  await installUpdate(update.found.url, percent => { update.percent = percent; }).catch(() => { update.status = 'updateFailed'; });
  Object.assign(update, { busy: false, percent: -1 });
}

// --- accounts: the one in use, the others to change to, one more to add. Changing reloads the app, so that
// everything it shows and keeps is the other account's.
const others = computed(() => accounts.filter(a => a.id !== current.id));
const host = (server: string) => server.replace(/^https?:\/\//, '');
/** In the app the accounts may be on different Mealies; then each says which one is its own. */
const manyServers = computed(() => native && new Set(accounts.map(a => a.server)).size > 1);
function switchTo(id: string) { use(id); location.assign('/'); }
function add() { addAccount(); location.assign('/login'); }

/** Signs the account in use out. With others left, the device forgets this one and goes on with another. */
async function signOut() {
  forgetLocalData(client);
  await leave(); // also deletes this device's token in Mealie where Duook had it made
  if (accounts.length > 1) { removeAccount(current.id); location.assign('/'); }
}
</script>

<template>
  <AppHeader :title="t('settings')">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="goUp({ name: 'lists' })"><UiIcon name="back" /></button>
    </template>
  </AppHeader>

  <main class="page">
    <h2 class="cat">{{ t(others.length ? 'sectionAccounts' : 'sectionAccount') }}</h2>
    <div class="card">
      <div class="me">
        <div class="av">{{ (self.data.value?.fullName || self.data.value?.username || '?').charAt(0).toUpperCase() }}</div>
        <div><strong>{{ self.data.value?.fullName || self.data.value?.username }}</strong><span>{{ self.data.value?.household }}<template v-if="manyServers">, {{ host(current.server) }}</template></span></div>
        <!-- with several accounts, the one in use carries the app's disc with its tick -->
        <svg v-if="others.length" class="now" viewBox="0 0 24 24" role="img" :aria-label="t('accountInUse')"><circle cx="12" cy="12" r="12" /><path d="M6.9 12.5l3.6 3.5 6.6-7.1" /></svg>
      </div>
      <button v-for="a in others" :key="a.id" class="me other" data-press :aria-label="t('switchAccount', a.name || t('account'))" @click="switchTo(a.id)">
        <div class="av">{{ (a.name || '?').charAt(0).toUpperCase() }}</div>
        <div><strong>{{ a.name || t('account') }}</strong><span>{{ a.household }}<template v-if="manyServers">{{ a.household ? ', ' : '' }}{{ host(a.server) }}</template></span></div>
        <UiIcon name="chevron" />
      </button>
      <button v-if="!demo" class="line" data-press @click="add"><span>{{ t('addAccount') }}</span><UiIcon name="plus" /></button>
      <button v-if="!demo" class="line danger" data-press @click="signOut"><span>{{ t('signOut') }}</span></button>
    </div>

    <!-- colours and surfaces -->
    <h2 class="cat">{{ t('sectionLook') }}</h2>
    <div class="card">
      <p class="swl">{{ t('accent') }}</p>
      <div class="sws">
        <button v-for="[name, color] in PRESETS" :key="color" class="sw" data-press :style="{ background: color }" :aria-label="name" :aria-pressed="settings.accent.toLowerCase() === color.toLowerCase()" @click="settings.accent = color" />
        <button class="sw own" data-press :aria-label="t('ownColor')" :aria-pressed="ownAccent" :style="{ '--own': settings.accent }" @click="mixing = true"><UiIcon name="plus" /></button>
      </div>
      <button v-for="key in (['appearance', 'tiles'] as const)" :key="key" class="line" data-press @click="choosing = key"><span>{{ t(TITLES[key]) }}</span><em class="val">{{ said(key) }}</em><UiIcon name="chevron" /></button>
      <label class="line">
        <span>{{ t('backgroundShapes') }}</span>
        <input v-model="settings.backgroundShapes" type="checkbox" class="tgl" role="switch" />
      </label>
      <label v-if="settings.backgroundShapes" class="line">
        <span>{{ t('seasonal') }}</span>
        <input v-model="settings.seasonal" type="checkbox" class="tgl" role="switch" />
      </label>
    </div>

    <!-- what is on a list -->
    <h2 class="cat">{{ t('sectionEntries') }}</h2>
    <div class="card">
      <button class="line" data-press @click="choosing = 'view'"><span>{{ t('entriesAs') }}</span><em class="val">{{ said('view') }}</em><UiIcon name="chevron" /></button>
      <label class="line">
        <span>{{ t('categoryHeadings') }}</span>
        <input v-model="settings.categoryHeadings" type="checkbox" class="tgl" role="switch" />
      </label>
      <button class="line" data-press @click="choosing = 'iconPack'"><span>{{ t('iconPack') }}</span><em class="val">{{ said('iconPack') }}</em><UiIcon name="chevron" /></button>
      <label class="line">
        <span>{{ t('iconFields') }}</span>
        <input v-model="settings.iconFields" type="checkbox" class="tgl" role="switch" />
      </label>
      <button class="line" data-press @click="choosing = 'recentAtStart'"><span>{{ t('recentAtStart') }}</span><em class="val">{{ said('recentAtStart') }}</em><UiIcon name="chevron" /></button>
    </div>

    <!-- the lists and their overview -->
    <h2 class="cat">{{ t('lists') }}</h2>
    <div class="card">
      <button v-for="key in (['primaryList', 'bigCards', 'listColors'] as const)" :key="key" class="line" data-press @click="choosing = key"><span>{{ t(TITLES[key]) }}</span><em class="val">{{ said(key) }}</em><UiIcon name="chevron" /></button>
      <template v-if="ordered.length > 1">
        <p class="swl ruled">{{ t('listOrder') }}</p>
        <ListOrder :lists="ordered" :hidden="settings.hiddenLists" @order="settings.listOrder = $event" @hide="toggleHidden" />
      </template>
    </div>

    <CategorySettings />

    <!-- how the app behaves -->
    <h2 class="cat">{{ t('sectionBehaviour') }}</h2>
    <div class="card">
      <label class="line">
        <span>{{ t('openLast') }}</span>
        <input v-model="settings.openLastList" type="checkbox" class="tgl" role="switch" />
      </label>
      <label class="line">
        <span>{{ t('closeAfterAdd') }}</span>
        <input v-model="settings.closeAfterAdd" type="checkbox" class="tgl" role="switch" />
      </label>
      <label v-if="canStayAwake" class="line">
        <span>{{ t('keepAwake') }}</span>
        <input v-model="settings.keepAwake" type="checkbox" class="tgl" role="switch" />
      </label>
    </div>

    <h2 class="cat">{{ t('sectionLanguage') }}</h2>
    <div class="card">
      <button v-for="key in (['language', 'decimal'] as const)" :key="key" class="line" data-press @click="choosing = key"><span>{{ t(TITLES[key]) }}</span><em class="val">{{ said(key) }}</em><UiIcon name="chevron" /></button>
    </div>

    <!-- the app itself -->
    <h2 class="cat">{{ t('sectionApp') }}</h2>
    <div class="card">
      <button class="line" data-press @click="startTour"><span>{{ t('tourAgain') }}</span><UiIcon name="chevron" /></button>
      <button v-if="install.ready" class="line" data-press @click="install.prompt()"><span>{{ t('installApp') }}</span><UiIcon name="chevron" /></button>
      <template v-if="updatable">
        <label class="line">
          <span>{{ t('checkUpdatesAtStart') }}</span>
          <input v-model="settings.checkUpdatesAtStart" type="checkbox" class="tgl" role="switch" />
        </label>
        <button class="line" data-press :disabled="update.busy" @click="checkUpdates"><span>{{ t('checkUpdates') }}</span><em>{{ update.status ? t(update.status) : update.found ? update.found.version : '' }}</em></button>
        <button v-if="update.found" class="line go" data-press :disabled="update.busy" @click="loadUpdate"><span>{{ t('installVersion', update.found.version) }}</span><template v-if="update.busy"><DuookMark class="dl" :progress="update.percent > 0 ? update.percent / 100 : 1" :busy="update.percent <= 0" /><em v-if="update.percent >= 0">{{ update.percent }} %</em></template><UiIcon v-else name="chevron" /></button>
      </template>
    </div>
    <p v-if="install.byHand" class="foot">{{ t('installApp') }}: {{ t('installIos') }}</p>
    <p class="foot">Duook {{ version }}</p>
  </main>

  <BottomSheet v-if="choosing" ref="sheet" :label="t(TITLES[choosing])" @close="choosing = null">
    <h2 class="ask" data-grab>{{ t(TITLES[choosing]) }}</h2>
    <ChoiceList :options="choices[choosing]" :value="settings[choosing]" @pick="choose" />
  </BottomSheet>
  <ColorSheet v-if="mixing" v-model="settings.accent" :title="t('accent')" @close="mixing = false" />
</template>

<script lang="ts">
const version = __APP_VERSION__;
</script>

<style scoped>
.me { display: flex; align-items: center; gap: 14px; min-height: 76px; }
.av { width: 48px; height: 48px; border-radius: 50%; background: var(--field); display: grid; place-items: center; font-size: 1.25rem; font-weight: 600; }
.me > div:nth-child(2) { flex: 1; min-width: 0; }
.me strong { display: block; font-weight: 500; }
/* another account: a row to tap, under a hairline like the lines that follow */
.me.other { width: 100%; text-align: left; font: inherit; color: inherit; border-top: 1px solid var(--hair); }
.me.other > svg { flex: none; width: 16px; height: 16px; color: var(--ink3); }
.me.other .av { color: var(--ink2); }
.now { flex: none; width: 24px; height: 24px; }
.now circle { fill: var(--accent-ui); }
.now path { fill: none; stroke: var(--on-accent); stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; }
.me span { font-size: .8125rem; color: var(--ink2); }
.line { width: 100%; text-align: left; font: inherit; color: inherit; }
.ask { font-size: 1.25rem; font-weight: 600; padding: 4px 2px 10px; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.danger { color: var(--danger); font-weight: 500; }
.go { color: var(--accent-ink); font-weight: 500; }
.dl { --mark: 16px; }
.line.go[disabled] { opacity: 1; }
.line[disabled] { opacity: .6; }
.swl { padding: 14px 0 10px; }
.swl.ruled { border-top: 1px solid var(--hair); }
.cat { margin-top: 26px; }
.cat:first-child { margin-top: 10px; }
.line > span { min-width: 0; }
.foot { text-align: center; font-size: .8125rem; color: var(--ink2); padding-top: 8px; }
</style>
