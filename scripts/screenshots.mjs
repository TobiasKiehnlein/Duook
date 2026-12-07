// Takes the pictures for the README, the website and Chrome's install dialog (public/screenshots, listed in
// vite.config.ts). It serves the app as `pnpm dev` does, on a port of its own, and drives a headless Chrome through
// it. The app never reaches a Mealie here: every request to /api is answered from src/demo.ts, an invented
// household in English.
// A picture that shows the same as the file already there is left alone, so the files only change when the app
// does. The release workflow relies on that: it takes the pictures anew for every version and commits those that
// changed (.github/workflows/release.yml).
//
//   node scripts/screenshots.mjs [address of a dev server that is running already]
//   SHOT_TEXT="what to type on the add page"  CHROME=/path/to/chrome
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { answer } from '../src/demo.ts';

// without .env.local: no token of a real Mealie gets into the page, and the pictures come out the same everywhere
const server = process.argv[2] ? null : await (await createServer({ envFile: false, logLevel: 'error', server: { port: 5199 } })).listen();
const base = (process.argv[2] ?? server.resolvedUrls.local[0]).replace(/\/$/, '');
// Two pictures are the same when no more than this share of their pixels differs clearly. A newer Chrome draws an
// edge a shade differently, which is no news; a changed word is. Raise it if pictures change without the app changing.
const TOLERANCE = .0002, CLEARLY = 60;
const typed = process.env.SHOT_TEXT ?? 'Milk, 2 l';
const out = new URL('../public/screenshots/', import.meta.url).pathname;
const PORT = 9377;

const profile = mkdtempSync(join(tmpdir(), 'duook-shots-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  // GitHub's machines do not let Chrome build its sandbox; it only ever loads this project's own pages here
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
// what Chrome has to say, for the case that it does not come up
let said = '';
chrome.stderr.on('data', chunk => { said = (said + chunk).slice(-2000); });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function connect() {
  // a machine that has just been set up can take its time with Chrome's first start: up to a minute
  for (let i = 0; i < 300 && chrome.exitCode === null; i++) {
    const pages = await fetch(`http://127.0.0.1:${PORT}/json/list`).then(r => r.json(), () => null);
    const page = pages?.find(p => p.type === 'page');
    if (page) return new WebSocket(page.webSocketDebuggerUrl);
    await sleep(200);
  }
  throw new Error(`Chrome did not start (${chrome.exitCode === null ? 'no answer within a minute' : `it ended with code ${chrome.exitCode}`}). It said:\n${said || '(nothing)'}`);
}

try {
  const socket = await connect();
  await new Promise(resolve => socket.addEventListener('open', resolve));
  let id = 0;
  const waiting = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Fetch.requestPaused') return fake(message.params);
    if (!waiting.has(message.id)) return;
    const { resolve, reject } = waiting.get(message.id);
    waiting.delete(message.id);
    message.error ? reject(new Error(message.error.message)) : resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => { waiting.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  const run = async expression => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const appears = selector => run(`new Promise((resolve, reject) => { const t0 = Date.now(); (function look() { document.querySelector(${JSON.stringify(selector)}) ? resolve(true) : Date.now() - t0 > 15000 ? reject(new Error('never appeared: ${selector} on ' + location.pathname + ' showing: ' + document.body.innerText.slice(0, 120))) : setTimeout(look, 100); })(); })`);

  /** Answers a request to /api from the demo data, so the pictures need no Mealie and show nobody's real lists. */
  function fake({ requestId, request }) {
    const body = request.method === 'GET' ? answer(new URL(request.url).pathname) : {};
    send('Fetch.fulfillRequest', {
      requestId, responseCode: body ? 200 : 404, responseHeaders: [{ name: 'content-type', value: 'application/json' }],
      body: Buffer.from(JSON.stringify(body ?? { detail: 'not part of the demo' })).toString('base64'),
    });
  }
  // only Mealie's API at the root of the address: the app's own modules under /src/api must load as they are
  await send('Fetch.enable', { patterns: [{ urlPattern: `${base}/api/*` }] });
  await send('Page.enable');
  // no animations: every picture shows a settled page
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  let preset;
  /** Preferences of the app for the pages opened from now on. */
  async function prefer(settings) {
    if (preset) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: preset });
    const value = JSON.stringify({ language: 'en', appearance: 'light', accent: '#E58325', openLastList: false, installDismissed: true, tourOffered: true, primaryList: '', listOrder: [], tiles: 'glass', view: 'grid', categoryHeadings: true, recentOpen: true, recentAtStart: 'last', seasonal: false, ...settings });
    preset = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('duook.token', 'demo'); localStorage.setItem('duook.settings', ${JSON.stringify(value)})` })).identifier;
  }
  const size = (width, height, deviceScaleFactor, mobile) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  async function open(path, selector) {
    await send('Page.navigate', { url: base + path });
    await appears(selector);
    await run('document.fonts.ready.then(() => true)');
    await sleep(1500); // the icon sprite is a separate, large file
  }
  /** Whether two JPEGs (base64) show the same, give or take what TOLERANCE allows. Chrome does the comparing. */
  const same = (a, b) => run(`(async () => {
    const [x, y] = await Promise.all([${JSON.stringify(a)}, ${JSON.stringify(b)}].map(async data => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'image/jpeg' }));
      const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d');
      canvas.drawImage(image, 0, 0);
      return canvas.getImageData(0, 0, image.width, image.height);
    }));
    if (x.width !== y.width || x.height !== y.height) return false;
    let off = 0;
    for (let i = 0; i < x.data.length; i += 4) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > ${CLEARLY}) off++;
    return off <= x.width * x.height * ${TOLERANCE};
  })()`);
  async function shoot(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    const file = join(out, `${name}.jpg`);
    if (existsSync(file) && await same(readFileSync(file).toString('base64'), data)) return console.log(`  ${name}.jpg (as before)`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`  ${name}.jpg`);
  }
  async function type(text) {
    await run(`document.querySelector('.dock input').focus(); document.querySelector('.dock input').style.caretColor = 'transparent'`); // a blinking caret is in one picture and not in the next
    await send('Input.insertText', { text });
    await appears('.tile');
    await sleep(600);
  }

  // phone: 360 x 780 points at three pixels per point
  await prefer({});
  await size(360, 780, 3, true);
  // once through the pages first: a dev server that has just started may reload a page while it works out what to bundle
  for (const [path, selector] of [['/', 'a[href^="/list/"]'], ['/list/weekly', '.tile'], ['/list/weekly/add', '.dock input'], ['/settings', '.sws']]) await open(path, selector);
  await open('/', 'a[href^="/list/"]');
  await shoot('lists');
  const list = '/list/weekly';

  await open(list, '.tile');
  await shoot('list');
  // the details of an entry that has a quantity, as a long press opens them
  await run(`(document.querySelector('.tile .qty') ?? document.querySelector('.tile')).closest('.tile').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }))`);
  await appears('.sheet');
  await sleep(600);
  await shoot('details');

  await open(`${list}/add`, '.dock input');
  await type(typed);
  await shoot('add');

  await prefer({ view: 'rows' });
  await open(list, '.row');
  await shoot('rows');

  await prefer({ appearance: 'dark', accent: '#2F6FE4' });
  await open(list, '.tile');
  await shoot('dark');

  // the settings, from "Look" on
  await prefer({ accent: '#0A7C7E' });
  await open('/settings', '.sws');
  await run(`window.scrollTo(0, Math.round(document.querySelectorAll('main h2.cat')[1].getBoundingClientRect().top + scrollY - 84))`); // to a whole point: between two, the picture comes out one way or the other
  await sleep(500);
  await shoot('look');

  // desktop: 1280 x 800 points at one and a half pixels per point
  await prefer({});
  await size(1280, 800, 1.5, false);
  await open(list, '.tile');
  await shoot('wide-list');
  await open(`${list}/add`, '.dock input');
  await type(typed);
  await shoot('wide-add');
  socket.close();
} finally {
  chrome.kill();
  await server?.close();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
