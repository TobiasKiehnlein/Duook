import createClient from 'openapi-fetch';
import type { paths } from './schema';
import { native } from '../native';
import { session } from '../session';

/**
 * The app's requests leave through Android's HTTP stack (CapacitorHttp), with two quirks to iron out:
 * a GET that never reached Mealie comes back as the app's own page instead of failing, and an answer that
 * arrived compressed reports its length as 0, which the client below would take for "no content".
 */
const direct: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.headers.get('Content-Type')?.includes('text/html')) throw new TypeError('unreachable');
  const headers = new Headers(response.headers);
  headers.delete('Content-Length');
  return new Response([204, 205, 304].includes(response.status) ? null : response.body, { status: response.status, statusText: response.statusText, headers });
};

/** The public demo has no Mealie at all: its requests are answered in the browser, from an invented household
 *  that is made up in the language the app speaks at that moment. */
const invented: typeof fetch = async input => {
  // loaded here, not at the top: the texts module reads the settings, which a test of this file has none of
  const [{ answer }, { language }] = await Promise.all([import('../demo'), import('../i18n')]);
  const request = input as Request;
  const body = answer(new URL(request.url).pathname, request.method, request.method === 'GET' ? undefined : await request.json().catch(() => undefined), language.value === 'de');
  return new Response(JSON.stringify(body ?? { detail: 'Not found' }), { status: body ? 200 : 404, headers: { 'Content-Type': 'application/json' } });
};

function connect() {
  // In the browser, same origin: the container (or the dev server) forwards /api to Mealie.
  // The app has no such server and talks to the Mealie entered at setup.
  const client = createClient<paths>({ baseUrl: native ? session.server : '/', fetch: import.meta.env.MODE === 'demo' ? invented : native ? direct : undefined });
  client.use({
  onRequest({ request }) {
    if (session.token && !request.headers.has('Authorization')) request.headers.set('Authorization', `Bearer ${session.token}`);
    return request;
  },
  onResponse({ request, response }) {
    // A rejected stored token means it was revoked: back to the sign-in screen.
    if (response.status === 401 && request.headers.get('Authorization') === `Bearer ${session.token}`) session.clear();
    return response;
  },
  });
  return client;
}

/** Typed Mealie client. */
export let api = connect();
/** The app only: after the address of Mealie changed. */
export const reconnect = () => { api = connect(); };
