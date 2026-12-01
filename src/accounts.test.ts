import { beforeEach, expect, test, vi } from 'vitest';

// A storage that outlives a "reload" (a fresh import of the module), as the browser's does.
const kept = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } });
const reload = async () => { vi.resetModules(); return import('./accounts'); };
beforeEach(() => kept.clear());

test('a device from before there were several accounts keeps its sign-in as the first account, under the old names', async () => {
  kept.set('duook.token', 'abc'); kept.set('duook.tokenId', '7'); kept.set('duook.server', 'https://mealie.example.org');
  const { accounts, current, scoped } = await reload();
  expect(accounts).toEqual([{ id: '', token: 'abc', tokenId: 7, server: 'https://mealie.example.org' }]);
  expect(current.id).toBe('');
  expect(scoped('duook.cache')).toBe('duook.cache');
  expect(kept.has('duook.token')).toBe(false);
});

test('a new device has one account, signed out', async () => {
  const { accounts } = await reload();
  expect(accounts).toEqual([{ id: '', token: '', tokenId: 0, server: '' }]);
});

test('an added account comes into use with the reload and keeps its data under names of its own', async () => {
  kept.set('duook.token', 'abc');
  const first = await reload();
  const added = first.addAccount('https://other.example.org');
  expect(first.current.id).toBe(''); // until the reload the first one is still in use
  const { accounts, current, scoped } = await reload();
  expect(accounts.length).toBe(2);
  expect(current).toMatchObject({ id: added.id, token: '', server: 'https://other.example.org' });
  expect(scoped('duook.cache')).toBe(`duook.cache.${added.id}`);
  expect(scoped('duook.cache', '')).toBe('duook.cache');
});

test('removing the account in use forgets its data and puts a signed-in one into use', async () => {
  kept.set('duook.token', 'abc');
  const first = await reload();
  const { id } = first.addAccount();
  const second = await reload();
  kept.set(`duook.cache.${id}`, '{}'); kept.set(`duook.settings.${id}`, '{}'); kept.set('duook.cache', 'first');
  second.removeAccount(id);
  expect(kept.has(`duook.cache.${id}`)).toBe(false);
  expect(kept.has(`duook.settings.${id}`)).toBe(false);
  expect(kept.get('duook.cache')).toBe('first');
  const { accounts, current } = await reload();
  expect(accounts.map(a => a.id)).toEqual(['']);
  expect(current.token).toBe('abc');
});

test('the first account can go while another stays; the device settings are not thrown away with it', async () => {
  kept.set('duook.token', 'abc'); kept.set('duook.settings', '{"accent":"#000000"}'); kept.set('duook.cache', 'first');
  const first = await reload();
  const { id } = first.addAccount();
  Object.assign(first.accounts[1]!, { token: 'xyz' }); first.save();
  first.use('');
  const again = await reload();
  again.removeAccount('');
  expect(kept.has('duook.cache')).toBe(false);
  expect(kept.get('duook.settings')).toBe('{"accent":"#000000"}');
  const { accounts, current } = await reload();
  expect(accounts.map(a => a.id)).toEqual([id]);
  expect(current.id).toBe(id);
});

test('the last account is not removed, only signed out', async () => {
  kept.set('duook.token', 'abc');
  const { accounts, removeAccount } = await reload();
  removeAccount('');
  expect(accounts).toMatchObject([{ id: '', token: '' }]);
});
