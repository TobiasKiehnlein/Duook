import { reactive } from 'vue';

const KEY = 'duook.token';

/** The Mealie API token this installation is signed in with. Empty means signed out. */
export const session = reactive({
  token: localStorage.getItem(KEY) ?? '',
  set(token: string) {
    this.token = token;
    localStorage.setItem(KEY, token);
  },
  clear() {
    this.token = '';
    localStorage.removeItem(KEY);
  },
});
