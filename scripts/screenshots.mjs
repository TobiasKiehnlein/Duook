// Takes the pictures for the README and for Chrome's install dialog (public/screenshots, listed in vite.config.ts).
// It drives a headless Chrome through the app as served by `pnpm dev`. The app never reaches a Mealie here:
// every request to /api is answered from scripts/demo-data.mjs, an invented household in English.
//
//   node scripts/screenshots.mjs [address of the dev server]
//   SHOT_TEXT="what to type on the add page"  CHROME=/path/to/chrome
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { answer } from './demo-data.mjs';

const base = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const typed = process.env.SHOT_TEXT ?? 'Milk, 2 l';
const out = new URL('../public/screenshots/', import.meta.url).pathname;
const PORT = 9377;

const profile = mkdtempSync(join(tmpdir(), 'duook-shots-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function connect() {
  for (let i = 0; i < 50; i++) {
    const pages = await fetch(`http://127.0.0.1:${PORT}/json/list`).then(r => r.json(), () => null);
    const page = pages?.find(p => p.type === 'page');
    if (page) return new WebSocket(page.webSocketDebuggerUrl);
    await sleep(200);
  }
  throw new Error('Chrome did not start');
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
    const value = JSON.stringify({ language: 'en', appearance: 'light', accent: '#E58325', openLastList: false, installDismissed: true, primaryList: '', listOrder: [], tiles: 'glass', view: 'grid', categoryHeadings: true, recentOpen: true, ...settings });
    preset = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('duook.token', 'demo'); localStorage.setItem('duook.settings', ${JSON.stringify(value)})` })).identifier;
  }
  const size = (width, height, deviceScaleFactor, mobile) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  async function open(path, selector) {
    await send('Page.navigate', { url: base + path });
    await appears(selector);
    await run('document.fonts.ready.then(() => true)');
    await sleep(1500); // the icon sprite is a separate, large file
  }
  async function shoot(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    writeFileSync(join(out, `${name}.jpg`), Buffer.from(data, 'base64'));
    console.log(`  ${name}.jpg`);
  }
  async function type(text) {
    await run(`document.querySelector('.dock input').focus()`);
    await send('Input.insertText', { text });
    await appears('.tile');
    await sleep(600);
  }

  // phone: 360 x 780 points at three pixels per point
  await prefer({});
  await size(360, 780, 3, true);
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
  await run(`window.scrollTo(0, document.querySelectorAll('main h2.cat')[1].getBoundingClientRect().top + scrollY - 84)`);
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
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
