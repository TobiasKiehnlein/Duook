import { reactive } from 'vue';
import { current, save } from './accounts';
import { demo, native } from './native';

// Development only: a token from .env.local signs the dev server in without typing. Never part of a build.
// It stands in for the first account only, so that adding a second one can be tried out.
const devToken = import.meta.env.DEV && !current.id ? (import.meta.env.VITE_DEV_TOKEN as string | undefined) ?? '' : '';

/**
 * The sign-in of the account in use (src/accounts.ts): its Mealie API token, empty when signed out. Another account
 * comes into use by a reload of the page, so this never changes whose it is.
 */
export const session = reactive({
  /** Ready to show lists: a token, and in the app also the Mealie to use it with. */
  get ready(): boolean { return !!this.token && (demo || !native || !!this.server); },
  token: demo ? 'demo' : current.token || devToken,
  /** Mealie's id of that token, where Duook had it made at sign-in (src/auth.ts). A pasted token has none: it is not Duook's to delete. */
  tokenId: current.tokenId,
  set(token: string, id = 0) {
    this.token = token;
    this.tokenId = id;
    Object.assign(current, { token, tokenId: id });
    save();
  },
  /** The app only: the address of the Mealie it talks to, as entered at setup. The web app is served next to its Mealie. */
  server: current.server,
  setServer(url: string) {
    this.server = url;
    current.server = url;
    save();
  },
  clear() {
    if (demo) return; // nobody is signed in there, so there is nothing to sign out of
    this.token = '';
    this.tokenId = 0;
    Object.assign(current, { token: '', tokenId: 0 });
    save();
  },
});
