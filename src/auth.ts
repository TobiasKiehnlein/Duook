import { Browser } from '@capacitor/browser';
import { api } from './api/client';
import { APP_LOGIN, native } from './native';
import { session } from './session';

// Sign-in uses Mealie's OIDC endpoints for third-party apps: the app runs the PKCE authorization
// request itself, Mealie exchanges the code. The resulting 48-hour session is traded for a
// long-lived API token so nobody has to sign in again. Pasting a token is the fallback.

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

  const made = await api.POST('/api/users/api-tokens', {
    body: { name: `Duook ${new Date().toISOString().slice(0, 10)}`, integrationId: 'duook' },
    headers: bearer(access),
  });
  session.set(made.data?.token ?? access);
}

export async function signInWithToken(token: string) {
  const clean = token.trim();
  const { response } = await api.GET('/api/users/self', { headers: bearer(clean) });
  if (!response.ok) throw new Error(response.status === 401 ? 'token-rejected' : 'unreachable');
  session.set(clean);
}
