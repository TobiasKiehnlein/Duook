// The demo at duook.app: the web app, built with `--mode demo`, against Mealie's public demo instance.
// The app's files are static assets (wrangler.toml); this Worker answers only /api. Visitors do not sign in:
// the Worker does, as the demo's own public account, and lets through only what the app itself calls.
const ROUTES = [
  ['GET', /^\/api\/(app\/about|users\/self|foods|units|groups\/labels|households\/shopping\/lists)$/],
  ['PUT', /^\/api\/foods\/[\w-]+$/],
  ['GET PUT', /^\/api\/households\/shopping\/lists\/[\w-]+$/],
  ['POST', /^\/api\/households\/shopping\/items$/],
  ['GET PUT DELETE', /^\/api\/households\/shopping\/items\/[\w-]+$/],
];
const json = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

let token = ''; // Mealie's session for the demo account; lasts 48 hours, or until the demo is reset
async function signIn(env) {
  const answer = await fetch(`${env.DEMO_URL}/api/auth/token`, { method: 'POST', body: new URLSearchParams({ username: env.DEMO_USER, password: env.DEMO_PASSWORD }) });
  token = answer.ok ? (await answer.json()).access_token : '';
}

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    if (!ROUTES.some(([methods, path]) => methods.split(' ').includes(request.method) && path.test(pathname))) {
      return new Response('{"detail":"not part of the demo"}', { status: 404, headers: json });
    }
    const body = request.method === 'GET' ? undefined : await request.arrayBuffer();
    const ask = async () => {
      if (!token) await signIn(env);
      return fetch(env.DEMO_URL + pathname + search, { method: request.method, body, redirect: 'manual', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
    };
    let answer = await ask();
    if (answer.status === 401) { token = ''; answer = await ask(); } // the session ran out or the demo was reset
    return new Response(answer.body, { status: answer.status, headers: json });
  },
};
