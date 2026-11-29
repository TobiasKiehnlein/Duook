import { reactive, watch } from 'vue';

const KEY = 'duook.settings';

const defaults = {
  accent: '#E58325',
  appearance: 'system' as 'system' | 'light' | 'dark',
  language: 'system' as 'system' | 'de' | 'en',
  decimal: 'auto' as 'auto' | ',' | '.',
  openLastList: true,
  /** the list that leads the overview and opens at start; empty means whichever was used last */
  primaryList: '',
  /** which lists get a large card on the overview; the others are compact rows */
  bigCards: 'main' as 'all' | 'main' | 'none',
  /** ids of the lists in the order chosen for the overview; lists not named here follow in Mealie's order */
  listOrder: [] as string[],
  /** tiles and cards set themselves apart from the background more strongly */
  raisedTiles: false,
  /** "recently used" below a list is unfolded; folded away it stays out of sight while shopping */
  recentOpen: true,
  /** a list shows its categories as headings; without them it is one run of entries in the same order and colours */
  categoryHeadings: true,
  /** the invitation to install the app was put aside on this device */
  installDismissed: false,
  lastList: '',
  /** tiles or rows, remembered per list id */
  views: {} as Record<string, 'grid' | 'rows'>,
};

/** Per-device preferences. Nothing here is shared with Mealie. */
export const settings = reactive<typeof defaults>({ ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') });

watch(settings, value => localStorage.setItem(KEY, JSON.stringify(value)), { deep: true });

/** The list this device treats as its main one: the chosen one, otherwise the one used last. */
export const mainList = () => settings.primaryList || settings.lastList;
