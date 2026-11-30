import { reactive } from 'vue';
import { demo, native } from './native';

const KEY = 'duook.token', OWN = 'duook.tokenId', SERVER = 'duook.server';
// Development only: a token from .env.local signs the dev server in without typing. Never part of a build.
const devToken = import.meta.env.DEV ? (import.meta.env.VITE_DEV_TOKEN as string | undefined) ?? '' : '';

/** The Mealie API token this installation is signed in with. Empty means signed out. */
export const session = reactive({
  /** Ready to show lists: a token, and in the app also the Mealie to use it with. */
  get ready(): boolean { return !!this.token && (!native || !!this.server); },
  token: demo ? 'demo' : localStorage.getItem(KEY) ?? devToken,
  /** Mealie's id of that token, where Duook had it made at sign-in (src/auth.ts). A pasted token has none: it is not Duook's to delete. */
  tokenId: Number(localStorage.getItem(OWN)) || 0,
  set(token: string, id = 0) {
    this.token = token;
    this.tokenId = id;
    localStorage.setItem(KEY, token);
    if (id) localStorage.setItem(OWN, String(id)); else localStorage.removeItem(OWN);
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
    this.tokenId = 0;
    localStorage.removeItem(KEY);
    localStorage.removeItem(OWN);
  },
});
