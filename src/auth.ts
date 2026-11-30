import { Browser } from '@capacitor/browser';
import { api } from './api/client';
import { APP_LOGIN, native } from './native';
import { session } from './session';

// Sign-in uses Mealie's OIDC endpoints for third-party apps: the app runs the PKCE authorization
// request itself, Mealie exchanges the code. Mealie's own name and password work too. Either way the
// resulting 48-hour session is traded for a long-lived API token so nobody has to sign in again.
// Pasting a token is the fallback.

export const PENDING = 'duook.oidc';

const b64url = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = (bytes: number) => b64url(crypto.getRandomValues(new Uint8Array(bytes)));

export async function challengeFor(verifier: string) {
  return b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
}

const redirectUri = () => (native ? APP_LOGIN : `${location.origin}/login`);
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export async function startOidc() {
  const { data } = await api.GET('/api/auth/oauth/native/config');
  if (!data) throw new Error('oidc-unavailable');
  const pending = { verifier: random(48), state: random(16), nonce: random(16) };
  // localStorage rather than sessionStorage: an installed web app may come back from the identity provider in a fresh context.
  localStorage.setItem(PENDING, JSON.stringify(pending));
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: data.client_id,
    redirect_uri: redirectUri(),
    scope: data.scope,
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: await challengeFor(pending.verifier),
    code_challenge_method: 'S256',
  });
  const url = `${data.authorization_endpoint}?${query}`;
  // The app shows the identity provider in a browser tab on top of itself and is called back through duook://login.
  if (native) await Browser.open({ url }); else location.assign(url);
}

export async function finishOidc(params: URLSearchParams) {
  const pending = JSON.parse(localStorage.getItem(PENDING) ?? 'null') as { verifier: string; state: string; nonce: string } | null;
  localStorage.removeItem(PENDING);
  const code = params.get('code');
  if (!pending || !code || params.get('state') !== pending.state) throw new Error('oidc-state');

  const exchange = await api.POST('/api/auth/oauth/native/token', {
    body: { code, code_verifier: pending.verifier, redirect_uri: redirectUri(), nonce: pending.nonce },
  });
  const access = (exchange.data as { access_token?: string } | undefined)?.access_token;
  if (!access) throw new Error('oidc-exchange');

  await keep(access);
}

/** Trades a Mealie session, which lasts 48 hours, for a long-lived API token, so nobody has to sign in again. */
async function keep(access: string) {
  const made = await api.POST('/api/users/api-tokens', {
    body: { name: `Duook ${new Date().toISOString().slice(0, 10)}`, integrationId: 'duook' },
    headers: bearer(access),
  });
  session.set(made.data?.token ?? access, made.data?.id);
}

/**
 * Signs this device out. A token Duook had made at sign-in is deleted in Mealie as well, so signing in and out
 * does not pile them up there. Without a connection it stays behind; a token someone pasted is left alone.
 */
export async function signOut() {
  const id = session.tokenId;
  if (id) await api.DELETE('/api/users/api-tokens/{token_id}', { params: { path: { token_id: id } } }).catch(() => {});
  session.clear();
}

/** Mealie's own sign-in with name and password. The password goes to Mealie once and is kept nowhere; what stays is the token. */
export async function signInWithPassword(username: string, password: string) {
  const { data, response } = await api.POST('/api/auth/token', {
    body: { username: username.trim(), password } as never,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, // Mealie takes this one as a form, not as JSON
  }).catch(() => { throw new Error('unreachable'); });
  const access = (data as { access_token?: string } | undefined)?.access_token;
  if (!access) throw new Error(response.status === 401 ? 'login-rejected' : response.status === 423 ? 'locked' : 'unreachable');
  await keep(access);
}

export async function signInWithToken(token: string) {
  const clean = token.trim();
  const { response } = await api.GET('/api/users/self', { headers: bearer(clean) });
  if (!response.ok) throw new Error(response.status === 401 ? 'token-rejected' : 'unreachable');
  session.set(clean);
}
