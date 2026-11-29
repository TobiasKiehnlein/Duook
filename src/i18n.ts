import { computed, watchEffect } from 'vue';
import { settings } from './settings';

const de = {
  tagline: 'Die Einkaufsliste für euer Mealie.',
  signInWith: 'Mit {0} anmelden',
  signIn: 'Anmelden',
  pasteToken: 'Token einfügen',
  tokenPlaceholder: 'API-Token aus Mealie',
  tokenHelp: 'Erstellen in Mealie unter Profil, API-Tokens.',
  back: 'Zurück',
  connected: 'Verbunden mit Mealie {0}',
  unreachable: 'Mealie ist gerade nicht erreichbar.',
  tokenRejected: 'Mealie hat diesen Token abgelehnt.',
  signInFailed: 'Die Anmeldung hat nicht geklappt. Versuch es noch einmal.',
  lists: 'Listen',
  signOut: 'Abmelden',
  open: '{0} offen',
  nothingOpen: 'Nichts offen',
  andMore: 'und {0} weitere',
  recentlyUsed: 'Zuletzt verwendet',
  showMore: 'Mehr anzeigen',
  other: 'Sonstiges',
  allDone: 'Alles eingekauft',
  allDoneHint: 'Was ihr wieder braucht, steht hier unten.',
  emptyList: 'Noch nichts auf der Liste',
  showAsRows: 'Als Zeilen anzeigen',
  showAsTiles: 'Als Kacheln anzeigen',
  noLists: 'In Mealie gibt es noch keine Einkaufsliste.',
  add: 'Hinzufügen',
  addItem: 'Artikel hinzufügen',
  searchOrCreate: 'Suchen oder neu anlegen',
  createNew: 'neu anlegen',
  onList: 'auf der Liste',
  hint: 'Menge gleich dazu, zum Beispiel',
  hintExample: 'Hafermilch, 2 l',
  itemCount: '{0} Artikel',
  catalog: 'Katalog',
};
const en: typeof de = {
  tagline: 'The shopping list for your Mealie.',
  signInWith: 'Sign in with {0}',
  signIn: 'Sign in',
  pasteToken: 'Paste a token',
  tokenPlaceholder: 'API token from Mealie',
  tokenHelp: 'Create one in Mealie under Profile, API tokens.',
  back: 'Back',
  connected: 'Connected to Mealie {0}',
  unreachable: 'Mealie can’t be reached right now.',
  tokenRejected: 'Mealie rejected this token.',
  signInFailed: 'Signing in didn’t work. Try again.',
  lists: 'Lists',
  signOut: 'Sign out',
  open: '{0} open',
  nothingOpen: 'Nothing open',
  andMore: 'and {0} more',
  recentlyUsed: 'Recently used',
  showMore: 'Show more',
  other: 'Other',
  allDone: 'All done',
  allDoneHint: 'What you need again is right below.',
  emptyList: 'Nothing on the list yet',
  showAsRows: 'Show as rows',
  showAsTiles: 'Show as tiles',
  noLists: 'There is no shopping list in Mealie yet.',
  add: 'Add',
  addItem: 'Add an item',
  searchOrCreate: 'Search or create',
  createNew: 'create',
  onList: 'on the list',
  hint: 'Add the quantity right away, for example',
  hintExample: 'oat milk, 2 l',
  itemCount: '{0} items',
  catalog: 'Catalog',
};

export const language = computed(() => (settings.language === 'system' ? (navigator.language.startsWith('de') ? 'de' : 'en') : settings.language));

export const t = (key: keyof typeof de, ...args: (string | number)[]) =>
  (language.value === 'de' ? de : en)[key].replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)] ?? ''));

/** Comma or point for quantities; follows the language unless set by hand. */
export const decimal = computed(() => (settings.decimal === 'auto' ? (language.value === 'de' ? ',' : '.') : settings.decimal));

watchEffect(() => { document.documentElement.lang = language.value; });
