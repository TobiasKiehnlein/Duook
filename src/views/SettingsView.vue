<script setup lang="ts">
import { goUp } from '../router';
import { useQueryClient } from '@tanstack/vue-query';
import { PRESETS } from '../accents';
import { computed, watchEffect } from 'vue';
import { forgetLocalData, useLists, useSelf } from '../api/lists';
import { t } from '../i18n';
import { install } from '../install';
import { session } from '../session';
import { inOrder } from '../list-model';
import { settings } from '../settings';
import AppHeader from '../components/AppHeader.vue';
import ItemRow from '../components/ItemRow.vue';
import ItemTile from '../components/ItemTile.vue';
import ListOrder from '../components/ListOrder.vue';
import UiIcon from '../components/UiIcon.vue';

const self = useSelf();
const lists = useLists();
// an entry to show the text sizes on
const sample = computed(() => ({ id: 'sample', name: t('sampleName'), icon: 'tomato', letter: 'T', hue: 148, qty: '500 g', note: t('sampleNote') }));
const SIZES = [['fontName', 'sizeName'], ['fontNote', 'sizeNote'], ['fontBadge', 'sizeBadge']] as const;
const sized = computed(() => SIZES.some(([key]) => settings[key] !== 1));
const ordered = computed(() => inOrder(lists.data.value ?? [], settings.listOrder));
// a main list that no longer exists in Mealie is forgotten
watchEffect(() => { if (lists.data.value && settings.primaryList && !lists.data.value.some(l => l.id === settings.primaryList)) settings.primaryList = ''; });
const client = useQueryClient();

function signOut() {
  forgetLocalData(client);
  session.clear();
}
</script>

<template>
  <AppHeader :title="t('settings')">
    <template #start>
      <button class="ib" data-press :aria-label="t('back')" @click="goUp({ name: 'lists' })"><UiIcon name="back" /></button>
    </template>
  </AppHeader>

  <main class="page">
    <h2 class="cat">{{ t('sectionAccount') }}</h2>
    <div class="card">
      <div class="me">
        <div class="av">{{ (self.data.value?.fullName || self.data.value?.username || '?').charAt(0).toUpperCase() }}</div>
        <div><strong>{{ self.data.value?.fullName || self.data.value?.username }}</strong><span>{{ self.data.value?.household }}</span></div>
      </div>
      <button class="line danger" data-press @click="signOut"><span>{{ t('signOut') }}</span></button>
    </div>

    <!-- how things look -->
    <h2 class="cat">{{ t('sectionLook') }}</h2>
    <div class="card">
      <p class="swl">{{ t('accent') }}</p>
      <div class="sws">
        <button v-for="[name, color] in PRESETS" :key="color" class="sw" data-press :style="{ background: color }" :aria-label="name" :aria-pressed="settings.accent.toLowerCase() === color.toLowerCase()" @click="settings.accent = color" />
        <label class="sw own" data-press :aria-label="t('ownColor')">
          <UiIcon name="plus" />
          <input type="color" :value="settings.accent" @input="settings.accent = ($event.target as HTMLInputElement).value" />
        </label>
      </div>
      <label class="line">
        <span>{{ t('appearance') }}</span>
        <select v-model="settings.appearance">
          <option value="system">{{ t('likeDevice') }}</option>
          <option value="light">{{ t('light') }}</option>
          <option value="dark">{{ t('dark') }}</option>
        </select>
        <UiIcon name="chevron" />
      </label>
      <div class="line stack">
        <span>{{ t('tilesStandOut') }}</span>
        <div class="seg words" role="group">
          <button v-for="[value, label] in [['glass', t('subtle')], ['raised', t('medium')], ['solid', t('strong')]] as const" :key="value" data-press :class="{ is: settings.tiles === value }" :aria-pressed="settings.tiles === value" @click="settings.tiles = value">{{ label }}</button>
        </div>
      </div>
      <div class="line">
        <span>{{ t('entriesAs') }}</span>
        <div class="seg words" role="group">
          <button v-for="[value, label] in [['grid', t('tiles')], ['rows', t('rows')]] as const" :key="value" data-press :class="{ is: settings.view === value }" :aria-pressed="settings.view === value" @click="settings.view = value">{{ label }}</button>
        </div>
      </div>
      <label class="line">
        <span>{{ t('categoryHeadings') }}</span>
        <input v-model="settings.categoryHeadings" type="checkbox" class="tgl" role="switch" />
      </label>
      <label class="line">
        <span>{{ t('bigCards') }}</span>
        <select v-model="settings.bigCards">
          <option value="all">{{ t('bigAll') }}</option>
          <option value="main">{{ t('bigMain') }}</option>
          <option value="none">{{ t('bigNone') }}</option>
        </select>
        <UiIcon name="chevron" />
      </label>
    </div>

    <!-- the three kinds of text on an entry, each with a size of its own -->
    <h2 class="cat">{{ t('sectionText') }}</h2>
    <div class="sample" aria-hidden="true">
      <ItemTile :entry="sample" />
      <div class="card rows"><ItemRow :entry="sample" /></div>
    </div>
    <div class="card">
      <label v-for="[key, label] in SIZES" :key="key" class="line stack">
        <span>{{ t(label) }}<em>{{ Math.round(settings[key] * 100) }} %</em></span>
        <input v-model.number="settings[key]" type="range" min="0.8" max="1.5" step="0.05" />
      </label>
      <button v-if="sized" class="line reset" data-press @click="SIZES.forEach(([key]) => { settings[key] = 1; })"><span>{{ t('resetSizes') }}</span></button>
    </div>

    <!-- how the app behaves -->
    <h2 class="cat">{{ t('sectionBehaviour') }}</h2>
    <div class="card">
      <label class="line">
        <span>{{ t('mainList') }}</span>
        <select v-model="settings.primaryList">
          <option value="">{{ t('lastUsed') }}</option>
          <option v-for="l in ordered" :key="l.id" :value="l.id">{{ l.name }}</option>
        </select>
        <UiIcon name="chevron" />
      </label>
      <label class="line">
        <span>{{ t('openLast') }}</span>
        <input v-model="settings.openLastList" type="checkbox" class="tgl" role="switch" />
      </label>
      <label class="line">
        <span>{{ t('closeAfterAdd') }}</span>
        <input v-model="settings.closeAfterAdd" type="checkbox" class="tgl" role="switch" />
      </label>
      <template v-if="ordered.length > 1">
        <p class="swl ruled">{{ t('listOrder') }}</p>
        <ListOrder :lists="ordered" @order="settings.listOrder = $event" />
      </template>
      <label class="line">
        <span>{{ t('language') }}</span>
        <select v-model="settings.language">
          <option value="system">{{ t('likeDevice') }}</option>
          <option value="de">Deutsch</option>
          <option value="en">English</option>
        </select>
        <UiIcon name="chevron" />
      </label>
      <div class="line">
        <span>{{ t('decimalSign') }}</span>
        <div class="seg" role="group">
          <button v-for="[value, label] in [['auto', t('auto')], [',', '1,5'], ['.', '1.5']] as const" :key="value" data-press :class="{ is: settings.decimal === value }" :aria-pressed="settings.decimal === value" @click="settings.decimal = value">{{ label }}</button>
        </div>
      </div>
      <button v-if="install.ready" class="line" data-press @click="install.prompt()"><span>{{ t('installApp') }}</span><UiIcon name="chevron" /></button>
    </div>
    <p v-if="install.byHand" class="foot">{{ t('installApp') }}: {{ t('installIos') }}</p>
    <p class="foot">Duook {{ version }}</p>
  </main>
</template>

<script lang="ts">
const version = __APP_VERSION__;
</script>

<style scoped>
.me { display: flex; align-items: center; gap: 14px; min-height: 76px; }
.av { width: 48px; height: 48px; border-radius: 50%; background: var(--field); display: grid; place-items: center; font-size: 1.25rem; font-weight: 600; }
.me strong { display: block; font-weight: 500; }
.me span { font-size: .8125rem; color: var(--ink2); }
.line { width: 100%; text-align: left; font: inherit; color: inherit; }
.line select { appearance: none; -webkit-appearance: none; border: 0; background: none; outline: none; font: inherit; font-size: .9375rem; color: var(--ink2); text-align: right; direction: rtl; }
.danger { color: var(--danger); font-weight: 500; }
.swl { padding: 14px 0 10px; }
.swl.ruled { border-top: 1px solid var(--hair); }
.cat { margin-top: 26px; }
.cat:first-child { margin-top: 10px; }
.seg.words { font-family: var(--font); font-weight: 500; }
.seg.words button { min-width: 0; padding: 0 12px; }
.line > span { min-width: 0; }
/* a setting with three worded choices: the label on its own line, the choices across the full width */
.line.stack { flex-direction: column; align-items: stretch; gap: 10px; padding: 14px 0; }
.line.stack .seg button { flex: 1; }
.line.stack > span { display: flex; justify-content: space-between; }
.line.stack em { font-style: normal; font-family: var(--num); font-size: .9375rem; color: var(--ink2); }
input[type="range"] { width: 100%; height: 28px; margin: 0; accent-color: var(--accent-ui); }
.reset { color: var(--accent-ink); font-weight: 500; }
/* the sample entry sits on the page like a real one, above the card with the sliders */
.sample { display: grid; gap: 10px; margin-bottom: 12px; pointer-events: none; }
.sample .tile { width: calc(104px * var(--fs-tile, 1)); }
.sample .card { margin: 0; }
.sws { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; padding-bottom: 14px; }
.sw { width: 100%; max-width: 40px; aspect-ratio: 1; justify-self: center; border-radius: 50%; }
.sw[aria-pressed="true"] { outline: 2.5px solid var(--ink); outline-offset: 3px; }
.sw.own { position: relative; display: grid; place-items: center; background: var(--field); color: var(--ink2); }
.sw.own svg { width: 18px; height: 18px; }
.sw.own input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
.seg { display: flex; padding: 4px; border-radius: var(--r-c); background: var(--field); font-family: var(--num); font-size: .9375rem; font-weight: 600; }
.seg button { min-width: 52px; min-height: 36px; padding: 0 10px; border-radius: 12px; color: var(--ink2); }
.seg button.is { background: var(--solid); color: var(--ink); box-shadow: 0 1px 3px rgba(20, 14, 50, .18); }
.tgl { appearance: none; -webkit-appearance: none; flex: none; position: relative; width: 52px; height: 32px; border-radius: 999px; background: var(--field); cursor: pointer; transition: background-color .28s; }
.tgl::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .28); transition: transform .3s cubic-bezier(.3, 1.4, .5, 1); }
.tgl:checked { background: var(--accent-ui); }
.tgl:checked::after { transform: translateX(20px); }
.foot { text-align: center; font-size: .8125rem; color: var(--ink2); padding-top: 8px; }
</style>
