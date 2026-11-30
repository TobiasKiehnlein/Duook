import { expect, test, vi } from 'vitest';

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });

test('PKCE challenge matches the RFC 7636 example', async () => {
  const { challengeFor } = await import('./auth');
  expect(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});

test('signing out deletes the token Duook had made in Mealie, and leaves a pasted one alone', async () => {
  vi.resetModules();
  const DELETE = vi.fn(async () => ({}));
  vi.doMock('./api/client', () => ({ api: { DELETE } }));
  const { signOut } = await import('./auth');
  const { session } = await import('./session');

  session.set('made-at-sign-in', 7);
  await signOut();
  expect(DELETE).toHaveBeenCalledWith('/api/users/api-tokens/{token_id}', { params: { path: { token_id: 7 } } });
  expect(session.token).toBe('');

  session.set('pasted-by-hand');
  await signOut();
  expect(DELETE).toHaveBeenCalledTimes(1);
  expect(session.token).toBe('');

  // without a connection the device is signed out all the same
  DELETE.mockRejectedValueOnce(new Error('offline'));
  session.set('made-at-sign-in', 9);
  await signOut();
  expect(session).toMatchObject({ token: '', tokenId: 0 });
});
