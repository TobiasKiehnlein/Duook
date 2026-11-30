<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { updateFood, useLabels, useListWrites, useSelf, useUnits, type Food } from '../api/lists';
import { ms } from '../flip';
import { decimal, language, t } from '../i18n';
import keys from '../icons/keys.json';
import { formatNumber, joinText, toEntry, type Item, type List } from '../list-model';
import ItemIcon from '../icons/ItemIcon.vue';
import UiIcon from './UiIcon.vue';

// The sheet behind a long press: quantity, unit, note, category, icon, delete. Every change applies at once.
const props = defineProps<{ item: Item; list: List }>();
const emit = defineEmits<{ close: [] }>();

const client = useQueryClient();
const writes = useListWrites(() => props.list.id);
const units = useUnits(), labels = useLabels(), self = useSelf();
const entry = computed(() => toEntry(props.item, { decimal: decimal.value, language: language.value }));
const canOrganize = computed(() => !!self.data.value?.canOrganize);

// --- quantity
const quantity = computed(() => props.item.quantity ?? 0);
/** Steps that fit the unit: 50 for grams and millilitres, a half for kilograms and litres, otherwise one. */
const step = computed(() => {
  const short = (props.item.unit?.abbreviation || props.item.unit?.name || '').toLowerCase();
  return ['g', 'ml', 'gramm', 'milliliter'].includes(short) ? 50 : ['kg', 'l', 'kilogramm', 'liter'].includes(short) ? .5 : 1;
});
const setQuantity = (value: number) => writes.change(props.item, { quantity: Math.max(0, Math.round(value * 100) / 100) });
function typed(event: Event) {
  const value = Number((event.target as HTMLInputElement).value.trim().replace(',', '.'));
  if (Number.isFinite(value)) setQuantity(value);
}
function setUnit(event: Event) {
  const unit = units.data.value?.find(u => u.id === (event.target as HTMLSelectElement).value) ?? null;
  writes.change(props.item, { unitId: unit?.id ?? null, unit });
}

// --- note: a food entry's note is Mealie's note; free text keeps name and note together there ("YouCook, für Alex")
const noteOf = () => entry.value.note;
function setNote(event: Event) {
  const value = (event.target as HTMLInputElement).value.trim();
  if (value === noteOf()) return;
  writes.change(props.item, { note: props.item.food ? value : joinText(entry.value.name, value) });
}

// --- name: only free text has one of its own; a food's name belongs to Mealie's list of foods
function setName(event: Event) {
  const field = event.target as HTMLInputElement;
  const value = field.value.replace(/\s*,\s*/g, ' ').trim(); // a comma would turn the rest into the note
  if (value && value !== entry.value.name) writes.change(props.item, { note: joinText(value, entry.value.note) });
  else field.value = entry.value.name;
}

// --- category and icon belong to the food (shared by everyone); for a text entry they belong to the entry
async function changeFood(patch: { labelId?: string | null; icon?: string | null }) {
  const food = props.item.food as Food | null;
  if (!food) {
    const extras = { ...(props.item.extras ?? {}) } as Record<string, unknown>;
    if (patch.icon !== undefined) { if (patch.icon) extras.duook_icon = patch.icon; else delete extras.duook_icon; }
    const label = patch.labelId !== undefined ? labels.data.value?.find(l => l.id === patch.labelId) ?? null : undefined;
    return writes.change(props.item, { extras, ...(label !== undefined ? { labelId: label?.id ?? null, label: label as Item['label'] } : {}) });
  }
  const saved = await updateFood(food, patch).catch(() => null);
  if (!saved) return;
  client.setQueryData<Food[]>(['foods'], old => old?.map(f => (f.id === saved.id ? saved : f)));
  client.invalidateQueries({ queryKey: ['list', props.list.id] });
}
const editable = computed(() => !props.item.food || canOrganize.value);
const labelId = computed(() => props.item.label?.id ?? props.item.food?.label?.id ?? '');

// --- icon picker
const picking = ref(false);
const search = ref('');
const shownIcons = computed(() => {
  const q = search.value.trim().toLowerCase().replace(/\s+/g, '-');
  return (q ? (keys as string[]).filter(k => k.includes(q)) : (keys as string[])).slice(0, 120);
});
function pickIcon(icon: string | null) {
  changeFood({ icon });
  picking.value = false;
}

const recipe = computed(() => {
  const ref = props.item.recipeReferences?.[0];
  const found = ref && props.list.recipeReferences.find(r => r.recipeId === ref.recipeId);
  return found ? { name: found.recipe.name ?? '', scale: ref.recipeScale ?? 1 } : null;
});

// --- closing, and dragging the sheet by its top: far or fast enough closes it, anything less springs back
const sheet = ref<HTMLElement>(), veil = ref<HTMLElement>();
let closing = false;
async function close(from = 0) {
  if (closing || !sheet.value || !veil.value) return;
  closing = true;
  const dim = getComputedStyle(veil.value).opacity;
  veil.value.style.opacity = '';
  veil.value.animate([{ opacity: dim }, { opacity: 0 }], { duration: ms(220), fill: 'forwards' });
  await sheet.value.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(100%)' }], { duration: ms(220), easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }).finished;
  emit('close');
}
let drag: { from: number; y: number; at: number; speed: number } | null = null;
function place(y: number) {
  sheet.value!.style.transform = y ? `translateY(${y}px)` : '';
  veil.value!.style.opacity = y > 0 ? String(1 - y / sheet.value!.offsetHeight) : '';
}
function grabDown(event: PointerEvent) {
  const target = event.target as Element;
  if (closing || !target.closest('.grabzone, .who') || target.closest('button, input, select')) return;
  sheet.value!.setPointerCapture(event.pointerId);
  drag = { from: event.clientY, y: 0, at: event.timeStamp, speed: 0 };
}
function grabMove(event: PointerEvent) {
  if (!drag) return;
  const dy = event.clientY - drag.from, y = dy > 0 ? dy : Math.max(dy * .2, -innerHeight * .25); // pulling upwards gives only a little, and never more than lies below the edge
  drag.speed = drag.speed * .5 + ((y - drag.y) / Math.max(1, event.timeStamp - drag.at)) * .5;
  drag.y = y; drag.at = event.timeStamp;
  place(y);
}
function grabUp() {
  if (!drag) return;
  const { y, speed } = drag;
  drag = null;
  if (y > sheet.value!.offsetHeight * .3 || speed > .6) return close(y);
  const dim = getComputedStyle(veil.value!).opacity;
  place(0);
  veil.value!.animate([{ opacity: dim }, { opacity: 1 }], { duration: ms(300) });
  sheet.value!.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: ms(460), easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
}

async function remove() {
  const item = props.item;
  await close();
  writes.remove(item);
}
// Android's back gesture and Escape close the sheet instead of leaving the list (CloseWatcher, Chrome only).
// Elsewhere Escape is handled by hand and "back" leaves the list.
const Watcher = (window as { CloseWatcher?: new () => { onclose: (() => void) | null; destroy(): void } }).CloseWatcher;
const watcher = Watcher && new Watcher();
if (watcher) watcher.onclose = () => close();
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !watcher) close(); };
// in the Android app the back button arrives as an event of its own (src/native.ts)
const onBack = (e: Event) => { e.preventDefault(); close(); };
onMounted(() => { addEventListener('keydown', onKey); addEventListener('duook:back', onBack); });
onBeforeUnmount(() => { removeEventListener('keydown', onKey); removeEventListener('duook:back', onBack); watcher?.destroy(); });
</script>

<template>
  <div ref="veil" class="veil" @click="close()" />
  <section ref="sheet" class="sheet" @pointerdown="grabDown" @pointermove="grabMove" @pointerup="grabUp" @pointercancel="grabUp" role="dialog" aria-modal="true" :aria-label="entry.name" :style="{ '--h': entry.hue ?? 0 }" :class="{ plain: entry.hue === null }">
    <div class="grabzone"><div class="grab" /></div>

    <template v-if="!picking">
      <div class="who">
        <div class="ico"><ItemIcon :icon="entry.icon" :letter="entry.letter" /></div>
        <strong v-if="item.food">{{ entry.name }}</strong>
        <input v-else class="name" :value="entry.name" :aria-label="t('name')" enterkeyhint="done" autocapitalize="sentences" @change="setName" @keydown.enter="($event.target as HTMLInputElement).blur()" />
        <button class="txtbtn" data-press @click="close()">{{ t('done') }}</button>
      </div>

      <p class="lab">{{ t('quantity') }}</p>
      <div class="qtyrow">
        <div class="fld stepper">
          <button data-press :aria-label="t('less')" @click="setQuantity(quantity - step)"><UiIcon name="minus" :weight="2.4" /></button>
          <input :value="quantity ? formatNumber(quantity, decimal) : ''" inputmode="decimal" placeholder="–" :aria-label="t('quantity')" @change="typed" />
          <button data-press :aria-label="t('more')" @click="setQuantity(quantity + step)"><UiIcon name="plus" :weight="2.4" /></button>
        </div>
        <label class="fld select">
          <select :value="item.unitId ?? ''" @change="setUnit">
            <option value="">{{ t('noUnit') }}</option>
            <option v-for="u in units.data.value" :key="u.id" :value="u.id">{{ u.name }}</option>
          </select>
          <UiIcon name="down" />
        </label>
      </div>

      <p class="lab">{{ t('note') }}</p>
      <input class="fld text" :value="noteOf()" :aria-label="t('note')" enterkeyhint="done" @change="setNote" />

      <label v-if="editable" class="line">
        <span>{{ t('category') }}</span>
        <select :value="labelId" @change="changeFood({ labelId: ($event.target as HTMLSelectElement).value || null })">
          <option value="">{{ t('noCategory') }}</option>
          <option v-for="l in labels.data.value" :key="l.id" :value="l.id">{{ l.name }}</option>
        </select>
        <UiIcon name="chevron" />
      </label>
      <button v-if="editable" class="line" data-press @click="picking = true"><span>{{ t('icon') }}</span><UiIcon name="chevron" /></button>
      <button class="line danger" data-press @click="remove"><span>{{ t('removeFromList') }}</span></button>
      <p v-if="recipe" class="from">{{ t('fromRecipe', recipe.name) }}<template v-if="recipe.scale !== 1">, {{ t('times', formatNumber(recipe.scale, decimal)) }}</template></p>
    </template>

    <template v-else>
      <div class="who">
        <button class="ib" data-press :aria-label="t('back')" @click="picking = false"><UiIcon name="back" /></button>
        <strong>{{ t('iconFor', entry.name) }}</strong>
      </div>
      <input v-model="search" class="fld text" :placeholder="t('searchIcon')" :aria-label="t('searchIcon')" autocapitalize="off" />
      <div class="opts">
        <button class="opt" data-press @click="pickIcon(null)">{{ t('automatic') }}</button>
        <button class="opt" data-press @click="pickIcon('letter')">{{ t('letterOnly') }}</button>
      </div>
      <div class="pick">
        <button v-for="k in shownIcons" :key="k" data-press :class="{ is: k === entry.icon }" :aria-label="k" @click="pickIcon(k)">
          <svg aria-hidden="true"><use :href="`/icons.svg#${k}`" /></svg>
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.veil { position: fixed; inset: 0; z-index: 20; background: var(--dim); animation: fade .25s ease-out; }
.sheet {
  /* part of the sheet lies below the screen edge, so pulling it up or springing back past its place shows no lower edge */
  --under: 30dvh;
  position: fixed; z-index: 21; left: 0; right: 0; bottom: calc(-1 * var(--under)); max-width: 480px; max-height: calc(88dvh + var(--under)); overflow-y: auto; margin: 0 auto;
  padding: 0 20px calc(22px + var(--under) + env(safe-area-inset-bottom)); border-radius: var(--r-l) var(--r-l) 0 0; background: var(--sheet);
  border-top: 1px solid var(--tile-brd); box-shadow: var(--shadow-pop); -webkit-backdrop-filter: var(--glass); backdrop-filter: var(--glass);
  animation: rise .34s cubic-bezier(.2, .9, .25, 1);
}
@keyframes rise { from { transform: translateY(100%); } }
@keyframes fade { from { opacity: 0; } }
.grabzone { margin: 0 -20px; padding: 8px 0 6px; }
.grab { width: 40px; height: 4px; border-radius: 2px; background: var(--ink3); margin: 0 auto; }
.grabzone, .who { touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.who { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; min-height: 52px; }
.who .ico { flex: none; width: 52px; height: 52px; border-radius: 18px; }
.who .ico :deep(svg) { width: 32px; height: 32px; }
.who .name { flex: 1; min-width: 0; min-height: 48px; padding: 0 14px; border: 0; border-radius: var(--r-c); background: var(--field); outline: none; font-size: 1.25rem; font-weight: 600; cursor: text; user-select: text; -webkit-user-select: text; touch-action: auto; }
.who .name:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
.who strong { flex: 1; min-width: 0; font-size: 1.25rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.txtbtn { min-height: 48px; padding: 0 12px; margin-right: -12px; font-weight: 600; color: var(--accent-ink); }
.ib { width: 48px; height: 48px; margin-left: -12px; display: grid; place-items: center; }
.ib svg { width: 22px; height: 22px; }
.lab { font-size: .8125rem; color: var(--ink2); margin: 0 2px; line-height: 32px; }
.qtyrow { display: flex; gap: 10px; margin-bottom: 8px; }
.fld { min-height: 56px; display: flex; align-items: center; border: 0; border-radius: var(--r-m); background: var(--field); }
.stepper { flex: 1; min-width: 0; justify-content: space-between; padding: 0 4px; }
.stepper button { width: 48px; height: 48px; display: grid; place-items: center; border-radius: var(--r-c); }
.stepper svg { width: 20px; height: 20px; }
.stepper input { width: 4.2em; text-align: center; border: 0; border-bottom: 2px solid var(--ink3); border-radius: 0; background: none; outline: none; font-family: var(--num); font-size: 1.25rem; font-weight: 600; padding: 6px 0; }
.select { position: relative; padding: 0 14px 0 18px; gap: 8px; font-family: var(--num); }
.select select, .line select { appearance: none; -webkit-appearance: none; border: 0; background: none; outline: none; font: inherit; color: inherit; max-width: 9.5em; text-overflow: ellipsis; }
.select svg { width: 16px; height: 16px; color: var(--ink3); pointer-events: none; }
.text { width: 100%; padding: 0 18px; margin-bottom: 6px; outline: none; }
.line { width: 100%; text-align: left; font: inherit; color: inherit; }
.line select { text-align: right; color: var(--ink2); font-size: .9375rem; direction: rtl; }
.danger { color: var(--danger); font-weight: 500; }
.from { font-size: .8125rem; color: var(--ink2); padding: 12px 2px 4px; }
.opts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 6px 0 14px; }
.opt { min-height: 52px; border-radius: var(--r-m); background: var(--field); font-size: .9375rem; font-weight: 500; }
.pick { display: grid; grid-template-columns: repeat(auto-fill, minmax(56px, 1fr)); gap: 10px; }
.pick button { aspect-ratio: 1; display: grid; place-items: center; border-radius: var(--r-c); background: var(--field); color: oklch(var(--ico-l) var(--ico-c) var(--h)); }
.plain .pick button { color: var(--ink2); }
.pick svg { width: 32px; height: 32px; fill: currentColor; }
.pick .is { outline: 2px solid var(--ink); outline-offset: -2px; }
</style>
