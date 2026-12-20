import { reactive, watch } from 'vue';
import { current, scoped } from './accounts';

const KEY = 'duook.settings';

const defaults = {
  accent: '#E58325',
  appearance: 'system' as 'system' | 'light' | 'dark',
  language: 'system' as 'system' | 'de' | 'en',
  decimal: 'auto' as 'auto' | ',' | '.',
  openLastList: true,
  /** adding an entry returns to the list (handy for one thing on the phone) instead of staying to add more */
  closeAfterAdd: false,
  /** the screen stays on while a list is open */
  keepAwake: false,
  /** the list that leads the overview and opens at start; empty means whichever was used last */
  primaryList: '',
  /** how far a list's own colour reaches on this device: its icon only, its card on the overview too, or the whole list while it is open */
  listColors: 'page' as 'icon' | 'card' | 'page',
  /** which lists get a large card on the overview; the others are compact rows */
  bigCards: 'main' as 'all' | 'main' | 'none',
  /** ids of the lists in the order chosen for the overview; lists not named here follow in Mealie's order */
  listOrder: [] as string[],
  /** ids of lists this device leaves out of the overview; they stay untouched in Mealie and for everyone else */
  hiddenLists: [] as string[],
  /** how strongly tiles and cards set themselves apart from the background: the prototype's glass, denser, or solid */
  tiles: 'glass' as 'glass' | 'raised' | 'solid',
  /** "recently used" below a list is unfolded; folded away it stays out of sight while shopping */
  recentOpen: false,
  /** how "recently used" stands when the app starts: folded (out of sight while shopping), unfolded, or as it was left */
  recentAtStart: 'shut' as 'shut' | 'open' | 'last',
  /** the ring and the disc in the page's background; without them the background is plain, for those they distract */
  backgroundShapes: true,
  /** for a few weeks of the year the ring and the disc give way to motifs of the season: snowflakes, a fir, an egg, a pumpkin (season.ts) */
  seasonal: true,
  /** icons stand on a field in their category's colour; without it they are drawn larger, filling the field's place */
  iconFields: true,
  /** how icons are drawn: in one colour, or as pictures from a pack in public/packs, which stand in wherever the pack has one */
  iconPack: 'abstract' as 'abstract' | '3d' | 'photo',
  /** a list shows its categories as headings; without them it is one run of entries in the same order and colours */
  categoryHeadings: true,
  /** the invitation to install the app was put aside on this device */
  installDismissed: false,
  /** the device was asked whether it wants the introduction (TourGuide.vue); it is not asked twice */
  tourOffered: false,
  /** the Android app looks for a newer release each time it starts */
  checkUpdatesAtStart: true,
  /** the release this device does not want to be asked about at start; a newer one asks again */
  skippedUpdate: '',
  lastList: '',
  /** lists show their entries as tiles or as rows */
  view: 'grid' as 'grid' | 'rows',
};

/**
 * The settings that name lists and so belong to an account, not to the device: with another account in use they are
 * that account's own. The first account's are kept with the device's settings, as before there were several accounts.
 */
const OF_ACCOUNT = ['primaryList', 'lastList', 'listOrder', 'hiddenLists'] as const;
const OWN = current.id ? scoped(KEY) : null;

/** Per-device preferences. Nothing here is shared with Mealie. */
const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}');
if (OWN) {
  for (const key of OF_ACCOUNT) delete stored[key];
  Object.assign(stored, JSON.parse(localStorage.getItem(OWN) ?? '{}'));
}
// The view used to be remembered per list; a device that still has that keeps what its last list showed.
if (!stored.view && stored.views) stored.view = stored.views[stored.lastList] ?? 'grid';
delete stored.views;
// this used to be a switch between the first two strengths
if (!stored.tiles && stored.raisedTiles !== undefined) stored.tiles = stored.raisedTiles ? 'raised' : 'glass';
delete stored.raisedTiles;
// text sizes were a setting for a while
for (const key of ['fontName', 'fontNote', 'fontBadge']) delete stored[key];
export const settings = reactive<typeof defaults>({ ...defaults, ...stored });
// at start, and when the choice is made: "recently used" stands as chosen, unless it is to stay as it was left
watch(() => settings.recentAtStart, at => { if (at !== 'last') settings.recentOpen = at === 'open'; }, { immediate: true });

watch(settings, value => {
  if (!OWN) return localStorage.setItem(KEY, JSON.stringify(value));
  // the device's part goes where it always went, leaving the first account's lists there untouched; this account's part goes to its own place
  const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}'), mine: Record<string, unknown> = {}, device: Record<string, unknown> = { ...value };
  for (const key of OF_ACCOUNT) { mine[key] = value[key]; if (key in kept) device[key] = kept[key]; else delete device[key]; }
  localStorage.setItem(KEY, JSON.stringify(device));
  localStorage.setItem(OWN, JSON.stringify(mine));
}, { deep: true });

/** Leaves a list out of this device's overview, or brings it back. A hidden list cannot be the main list. */
export function toggleHidden(id: string) {
  const hidden = settings.hiddenLists;
  settings.hiddenLists = hidden.includes(id) ? hidden.filter(h => h !== id) : [...hidden, id];
  if (settings.primaryList === id) settings.primaryList = '';
}

/** The list this device treats as its main one: the chosen one, otherwise the one used last. */
export const mainList = () => [settings.primaryList, settings.lastList].find(id => id && !settings.hiddenLists.includes(id)) ?? '';
