import { reactive, watch } from 'vue';

const KEY = 'duook.settings';

const defaults = {
  accent: '#E58325',
  appearance: 'system' as 'system' | 'light' | 'dark',
  language: 'system' as 'system' | 'de' | 'en',
  decimal: 'auto' as 'auto' | ',' | '.',
  openLastList: true,
  /** the invitation to install the app was put aside on this device */
  installDismissed: false,
  lastList: '',
  /** tiles or rows, remembered per list id */
  views: {} as Record<string, 'grid' | 'rows'>,
  /** groceries or free text, chosen per list id */
  kinds: {} as Record<string, 'food' | 'text'>,
};

/** Per-device preferences. Nothing here is shared with Mealie. */
export const settings = reactive<typeof defaults>({ ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') });

watch(settings, value => localStorage.setItem(KEY, JSON.stringify(value)), { deep: true });
