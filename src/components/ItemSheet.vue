<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { updateFood, useLabels, useLists, useListWrites, useSelf, useUnits, type Food, type Label } from '../api/lists';
import { decimal, language, t } from '../i18n';
import keys from '../icons/keys.json';
import { learn } from '../known-texts';
import { hueOfLabel } from '../categories';
import { iconOf, colorOf } from '../list-icons';
import { formatNumber, inOrder, joinText, toEntry, type Item, type List } from '../list-model';
import { settings } from '../settings';
import ItemIcon from '../icons/ItemIcon.vue';
import BottomSheet from './BottomSheet.vue';
import ChoiceList, { type Choice } from './ChoiceList.vue';
import NewCategory from './NewCategory.vue';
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
function setUnit(id: string) {
  const unit = units.data.value?.find(u => u.id === id) ?? null;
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
async function changeFood(patch: { labelId?: string | null; icon?: string | null }, made?: Label) {
  const food = props.item.food as Food | null;
  if (!food) {
    const extras = { ...(props.item.extras ?? {}) } as Record<string, unknown>;
    if (patch.icon !== undefined) { if (patch.icon) extras.duook_icon = patch.icon; else delete extras.duook_icon; }
    const label = patch.labelId !== undefined ? made ?? labels.data.value?.find(l => l.id === patch.labelId) ?? null : undefined;
    const change = { extras, ...(label !== undefined ? { labelId: label?.id ?? null, label: label as Item['label'] } : {}) };
    // remembered for the next entry of this name; taking both away makes the device forget it
    learn([{ ...props.item, ...change, updatedAt: new Date().toISOString() } as Item], true);
    return writes.change(props.item, change);
  }
  const saved = await updateFood(food, patch).catch(() => null);
  if (!saved) return;
  client.setQueryData<Food[]>(['foods'], old => old?.map(f => (f.id === saved.id ? saved : f)));
  client.invalidateQueries({ queryKey: ['list', props.list.id] });
}
const editable = computed(() => !props.item.food || canOrganize.value);
const labelId = computed(() => props.item.label?.id ?? props.item.food?.label?.id ?? '');

// --- what is being chosen in place of the sheet's own content: the icon, or one of the unit, the category and the list
const picking = ref<'' | 'icon' | 'unit' | 'category' | 'list'>('');
// the sheet keeps its height while something is chosen, so a short choice does not make it jump down and up again
const own = ref<HTMLElement>(), held = ref(0);
function pick(what: typeof picking.value) { held.value = own.value?.offsetHeight ?? 0; picking.value = what; }
const search = ref('');
const shownIcons = computed(() => {
  const q = search.value.trim().toLowerCase().replace(/\s+/g, '-');
  return (q ? (keys as string[]).filter(k => k.includes(q)) : (keys as string[])).slice(0, 120);
});
function pickIcon(icon: string | null) {
  changeFood({ icon });
  picking.value = '';
}

const recipe = computed(() => {
  const ref = props.item.recipeReferences?.[0];
  const found = ref && props.list.recipeReferences.find(r => r.recipeId === ref.recipeId);
  return found ? { name: found.recipe.name ?? '', scale: ref.recipeScale ?? 1 } : null;
});

const sheet = ref<{ close(): Promise<void> }>();
const close = () => sheet.value?.close();

async function remove() {
  const item = props.item;
  await close();
  writes.remove(item);
}

// --- the list the entry is on: choosing another one moves it there
const lists = useLists();
async function move(to: string) {
  const item = props.item;
  if (to === props.list.id) { picking.value = ''; return; }
  await close();
  writes.move(item, to);
}

const choices = computed<Record<'unit' | 'category' | 'list', { title: string; value: string; options: Choice[] }>>(() => ({
  unit: { title: t('unit'), value: props.item.unitId ?? '', options: [{ value: '', label: t('noUnit') }, ...(units.data.value ?? []).map(u => ({ value: u.id, label: u.name }))] },
  category: { title: t('category'), value: labelId.value, options: [{ value: '', label: t('noCategory') }, ...(labels.data.value ?? []).map(l => ({ value: l.id, label: l.name, hue: hueOfLabel(l) }))] },
  list: { title: t('moveToList'), value: props.list.id, options: inOrder(lists.data.value ?? [], settings.listOrder).map(l => ({ value: l.id, label: l.name ?? '', icon: iconOf(l), color: colorOf(l) })) },
}));
function choose(value: string) {
  if (picking.value === 'list') return move(value);
  if (picking.value === 'unit') setUnit(value); else changeFood({ labelId: value || null });
  picking.value = '';
}
</script>

<template>
  <BottomSheet ref="sheet" :label="entry.name" :style="{ '--h': entry.hue ?? 0 }" :class="{ plain: entry.hue === null }" @close="emit('close')">
    <div v-if="!picking" ref="own">
      <div class="who" data-grab>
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
        <button class="fld select" data-press :aria-label="t('unit')" @click="pick('unit')">
          <span>{{ item.unit?.name ?? t('noUnit') }}</span>
          <UiIcon name="down" />
        </button>
      </div>

      <p class="lab">{{ t('note') }}</p>
      <input class="fld text" :value="noteOf()" :aria-label="t('note')" enterkeyhint="done" @change="setNote" />

      <button v-if="editable" class="line" data-press @click="pick('category')">
        <span>{{ t('category') }}</span><em class="val">{{ item.label?.name ?? item.food?.label?.name ?? t('noCategory') }}</em><UiIcon name="chevron" />
      </button>
      <button v-if="editable" class="line" data-press @click="pick('icon')"><span>{{ t('icon') }}</span><UiIcon name="chevron" /></button>
      <button v-if="(lists.data.value?.length ?? 0) > 1" class="line" data-press @click="pick('list')">
        <span>{{ t('moveToList') }}</span><em class="val">{{ list.name }}</em><UiIcon name="chevron" />
      </button>
      <button class="line danger" data-press @click="remove"><span>{{ t('removeFromList') }}</span></button>
      <!-- what kind of entry this is: it decides whose category and icon the lines above change -->
      <p class="from">{{ t(item.food ? 'kindFood' : 'kindText') }}</p>
      <p v-if="recipe" class="from also">{{ t('fromRecipe', recipe.name) }}<template v-if="recipe.scale !== 1">, {{ t('times', formatNumber(recipe.scale, decimal)) }}</template></p>
    </div>

    <div v-else-if="picking !== 'icon'" :style="{ minHeight: `${held}px` }">
      <div class="who" data-grab>
        <button class="ib" data-press :aria-label="t('back')" @click="picking = ''"><UiIcon name="back" /></button>
        <strong>{{ choices[picking].title }}</strong>
      </div>
      <ChoiceList :options="choices[picking].options" :value="choices[picking].value" :chips="picking === 'unit'" @pick="choose" />
      <!-- a category that is missing is made here, and is the entry's at once -->
      <NewCategory v-if="picking === 'category'" @made="changeFood({ labelId: $event.id }, $event); picking = ''" />
    </div>

    <div v-else :style="{ minHeight: `${held}px` }">
      <div class="who" data-grab>
        <button class="ib" data-press :aria-label="t('back')" @click="picking = ''"><UiIcon name="back" /></button>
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
    </div>
  </BottomSheet>
</template>

<style scoped>
/* the head of the sheet is a handle too */
.who { touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.who { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; min-height: 52px; }
.who .ico { flex: none; width: 52px; height: 52px; border-radius: 18px; }
.who .ico :deep(svg) { width: 32px; height: 32px; }
:root[data-bare-icons] .who .ico :deep(svg) { width: 46px; height: 46px; }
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
.select { padding: 0 14px 0 18px; gap: 8px; font-family: var(--num); }
.select span { max-width: 9.5em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.select svg { flex: none; width: 16px; height: 16px; color: var(--ink3); }
.text { width: 100%; padding: 0 18px; margin-bottom: 6px; outline: none; }
.line { width: 100%; text-align: left; font: inherit; color: inherit; }
.danger { color: var(--danger); font-weight: 500; }
.from { font-size: .8125rem; color: var(--ink2); padding: 12px 2px 4px; }
.from.also { padding-top: 0; }
.opts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 6px 0 14px; }
.opt { min-height: 52px; border-radius: var(--r-m); background: var(--field); font-size: .9375rem; font-weight: 500; }
.pick { display: grid; grid-template-columns: repeat(auto-fill, minmax(56px, 1fr)); gap: 10px; }
.pick button { aspect-ratio: 1; display: grid; place-items: center; border-radius: var(--r-c); background: var(--field); color: oklch(var(--ico-l) var(--ico-c) var(--h)); }
.plain .pick button { color: var(--ink2); }
.pick svg { width: 32px; height: 32px; fill: currentColor; }
.pick .is { outline: 2px solid var(--ink); outline-offset: -2px; }
</style>
