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
};

export const language = computed(() => (settings.language === 'system' ? (navigator.language.startsWith('de') ? 'de' : 'en') : settings.language));

export const t = (key: keyof typeof de, ...args: (string | number)[]) =>
  (language.value === 'de' ? de : en)[key].replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)] ?? ''));

watchEffect(() => { document.documentElement.lang = language.value; });
