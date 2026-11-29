import { reactive } from 'vue';

const KEY = 'duook.token';
// Development only: a token from .env.local signs the dev server in without typing. Never part of a build.
const devToken = import.meta.env.DEV ? (import.meta.env.VITE_DEV_TOKEN as string | undefined) ?? '' : '';

/** The Mealie API token this installation is signed in with. Empty means signed out. */
export const session = reactive({
  token: localStorage.getItem(KEY) ?? devToken,
  set(token: string) {
    this.token = token;
    localStorage.setItem(KEY, token);
  },
  clear() {
    this.token = '';
    localStorage.removeItem(KEY);
  },
});
