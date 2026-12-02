import { reactive } from 'vue';

// Several Mealie accounts on one device: another person of the household, or another Mealie altogether (the web
// app is served next to one Mealie, so there all accounts are on that one; the Android app keeps an address with
// each). One of them is the one in use. What the device keeps of an account (the copy of its lists, changes
// waiting to be sent, what text entries were given, which list is its main one and so on) is stored apart from
// the others', under the same names with the account's id appended. Changing the account in use is followed by
// a reload of the page (the caller does that), so every part of the app reads the right account's data and
// nothing of the one before lingers in memory.

export interface Account {
  /** '' for the first account, which keeps the storage names from before there were several; a few random letters for the others */
  id: string;
  /** the Mealie API token; empty while the account is being signed in */
  token: string;
  /** Mealie's id of that token where Duook had it made, see src/auth.ts */
  tokenId: number;
  /** the Android app only: the address of this account's Mealie */
  server: string;
  /** who it is, as Mealie told when the account was last in use: for the list in the settings */
  name?: string;
  household?: string;
}

const LIST = 'duook.accounts', NOW = 'duook.account';
// before there were several accounts
const OLD = { token: 'duook.token', tokenId: 'duook.tokenId', server: 'duook.server' };
/** What is kept per account, by its name for the first account. `duook.settings` holds the first account's share inside the device's settings. */
export const PER_ACCOUNT = ['duook.cache', 'duook.queue', 'duook.texts', 'duook.settings'];

// Tests run without a browser: a store in memory stands in.
const memory = new Map<string, string>();
const store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = typeof localStorage === 'undefined'
  ? { getItem: key => memory.get(key) ?? null, setItem: (key, value) => { memory.set(key, value); }, removeItem: key => { memory.delete(key); } }
  : localStorage;

function load(): Account[] {
  let kept: Account[] | null = null;
  try { kept = JSON.parse(store.getItem(LIST) ?? 'null'); } catch { /* start over */ }
  if (Array.isArray(kept) && kept.length) return kept;
  // a device from before: its one sign-in becomes the first account
  const first: Account = { id: '', token: store.getItem(OLD.token) ?? '', tokenId: Number(store.getItem(OLD.tokenId)) || 0, server: store.getItem(OLD.server) ?? '' };
  store.setItem(LIST, JSON.stringify([first]));
  for (const key of Object.values(OLD)) store.removeItem(key);
  return [first];
}

/** All accounts of this device, the first one signed in first. There is always at least one, which may be signed out. */
export const accounts = reactive<Account[]>(load());

// The introduction (TourGuide.vue) needs lists with entries on them to show, which a new household does not have.
// So it runs in an invented one (src/demo.ts), and like another account that comes into use by a reload: the page
// is loaded once more as the tour's, with an account made up for it that is in no list, and loaded back when the
// round is through. The mark for that lives as long as the tab; leaving the tour's page in any way takes it away.
const TOUR = 'duook.tour', tab = typeof sessionStorage === 'undefined' ? null : sessionStorage;
/** This page is the introduction's: an invented household is shown, nobody's own. */
export const tour = tab?.getItem(TOUR) != null;
/** Marks the next load of the page as the introduction's, or takes the mark away. Load a page afterwards. */
export const setTour = (on: boolean) => (on ? tab?.setItem(TOUR, '1') : tab?.removeItem(TOUR));
if (tour) {
  addEventListener('pagehide', () => setTour(false));
  // brought back by "forward" as it was left: there is no round to go on with
  addEventListener('pageshow', event => { if (event.persisted) location.replace('/'); });
}

/** The account in use. */
export const current: Account = tour ? { id: 'tour', token: '', tokenId: 0, server: '' } : accounts.find(a => a.id === (store.getItem(NOW) ?? '')) ?? accounts[0]!;

export const save = () => store.setItem(LIST, JSON.stringify(accounts));
// what the last introduction kept of its household is of no use to anyone
if (!tour) for (const key of PER_ACCOUNT) store.removeItem(`${key}.tour`);

/** The name under which the account in use keeps `key`. */
export const scoped = (key: string, id = current.id) => (id ? `${key}.${id}` : key);

/** Puts an account into use. Reload the page afterwards. */
export function use(id: string) { store.setItem(NOW, id); }

/** A new account, not signed in yet, and puts it into use: after the reload the app shows its sign-in. */
export function addAccount(server = ''): Account {
  let id = '';
  while (!id || accounts.some(a => a.id === id)) id = Math.random().toString(36).slice(2, 8);
  accounts.push({ id, token: '', tokenId: 0, server });
  save();
  use(id);
  return accounts.at(-1)!;
}

/**
 * Forgets an account and everything the device kept for it. If it was the one in use, another takes its place
 * (reload the page afterwards); the last account is not removed, it stays as the signed-out one.
 */
export function removeAccount(id: string) {
  const at = accounts.findIndex(a => a.id === id);
  if (at < 0) return;
  for (const key of PER_ACCOUNT) if (id || key !== 'duook.settings') store.removeItem(scoped(key, id));
  if (accounts.length === 1) { Object.assign(accounts[0]!, { token: '', tokenId: 0, name: undefined, household: undefined }); save(); return; }
  accounts.splice(at, 1);
  save();
  if (id === current.id) use((accounts.find(a => a.token) ?? accounts[0]!).id);
}
