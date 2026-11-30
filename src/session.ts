import { reactive } from 'vue';
import { demo, native } from './native';

const KEY = 'duook.token', SERVER = 'duook.server';
// Development only: a token from .env.local signs the dev server in without typing. Never part of a build.
const devToken = import.meta.env.DEV ? (import.meta.env.VITE_DEV_TOKEN as string | undefined) ?? '' : '';

/** The Mealie API token this installation is signed in with. Empty means signed out. */
export const session = reactive({
  /** Ready to show lists: a token, and in the app also the Mealie to use it with. */
  get ready(): boolean { return !!this.token && (!native || !!this.server); },
  token: demo ? 'demo' : localStorage.getItem(KEY) ?? devToken,
  set(token: string) {
    this.token = token;
    localStorage.setItem(KEY, token);
  },
  /** The app only: the address of the Mealie it talks to, as entered at setup. The web app is served next to its Mealie. */
  server: localStorage.getItem(SERVER) ?? '',
  setServer(url: string) {
    this.server = url;
    localStorage.setItem(SERVER, url);
  },
  clear() {
    if (demo) return; // nobody is signed in there, so there is nothing to sign out of
    this.token = '';
    localStorage.removeItem(KEY);
  },
});
