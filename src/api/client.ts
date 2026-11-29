import createClient from 'openapi-fetch';
import type { paths } from './schema';
import { session } from '../session';

/** Typed Mealie client. Same origin: the container (or the dev server) forwards /api to Mealie. */
export const api = createClient<paths>({ baseUrl: '/' });

api.use({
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
