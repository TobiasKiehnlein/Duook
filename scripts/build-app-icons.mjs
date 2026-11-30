// Draws the app icon in all the sizes and variants the manifest and the page need (public/).
// The mark is the "oo" of the wordmark: a ring for the first o, the ticked disc for the second.
// Needs Chrome, which renders the SVG to PNG.   node scripts/build-app-icons.mjs   (CHROME=/path/to/chrome)
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const INK = '#291807', ACCENT = '#E58325';
const IOS = '../ios/App/App/Assets.xcassets';
/** The two letters, centred in a 512 box. `r` is the radius of each. */
function mark(r, { ring = INK, disc = ACCENT, tick = INK, cutTick = false } = {}) {
  const gap = r * .16, left = 256 - r - gap / 2, right = 256 + r + gap / 2, w = r * .34;
  const check = `M${right - r * .43} ${256 + r * .04}l${r * .3} ${r * .3}L${right + r * .45} ${256 - r * .31}`;
  const stroke = `fill="none" stroke-width="${r * .25}" stroke-linecap="round" stroke-linejoin="round"`;
  return `<circle cx="${left}" cy="256" r="${r - w / 2}" fill="none" stroke="${ring}" stroke-width="${w}"/>`
    + (cutTick
      ? `<mask id="m"><rect width="512" height="512" fill="#fff"/><path d="${check}" ${stroke} stroke="#000"/></mask><circle cx="${right}" cy="256" r="${r}" fill="${disc}" mask="url(#m)"/>`
      : `<circle cx="${right}" cy="256" r="${r}" fill="${disc}"/><path d="${check}" ${stroke} stroke="${tick}"/>`);
}
const paper = '<defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf4"/><stop offset="1" stop-color="#fbe7d8"/></linearGradient></defs>';
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}</svg>`;

const ICONS = {
  // shown as it is: carries its own rounded square
  'icon.svg': [null, svg(`${paper}<rect width="512" height="512" rx="116" fill="url(#p)"/>${mark(100)}`)],
  'icon-192.png': [192, svg(`${paper}<rect width="512" height="512" rx="116" fill="url(#p)"/>${mark(100)}`)],
  'icon-512.png': [512, svg(`${paper}<rect width="512" height="512" rx="116" fill="url(#p)"/>${mark(100)}`)],
  // Android cuts its own shape out of this one: full square, the mark inside the safe circle
  'icon-maskable-512.png': [512, svg(`${paper}<rect width="512" height="512" fill="url(#p)"/>${mark(80)}`)],
  // only the shape counts, Android tints it
  'icon-monochrome-512.png': [512, svg(mark(80, { ring: '#fff', disc: '#fff', cutTick: true }))],
  // iOS rounds the corners itself and shows transparency as black
  'apple-touch-icon.png': [180, svg(`${paper}<rect width="512" height="512" fill="url(#p)"/>${mark(94)}`)],
  // the iOS app: its icon (same as above, larger), and the launch screen in light and dark, which iOS scales to fill the screen
  [`${IOS}/AppIcon.appiconset/AppIcon-512@2x.png`]: [1024, svg(`${paper}<rect width="512" height="512" fill="url(#p)"/>${mark(94)}`)],
  [`${IOS}/Splash.imageset/splash.png`]: [2732, svg(`<rect width="512" height="512" fill="#FEF3EB"/>${mark(22)}`)],
  [`${IOS}/Splash.imageset/splash-dark.png`]: [2732, svg(`<rect width="512" height="512" fill="#160C05"/>${mark(22, { ring: '#F6EFE9' })}`)],
};

const out = new URL('../public/', import.meta.url).pathname;
const PORT = 9380, profile = mkdtempSync(join(tmpdir(), 'duook-icons-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  let page;
  for (let i = 0; i < 50 && !page; i++) { page = (await fetch(`http://127.0.0.1:${PORT}/json/list`).then(r => r.json(), () => null))?.find(p => p.type === 'page'); if (!page) await sleep(200); }
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(resolve => socket.addEventListener('open', resolve));
  let id = 0; const waiting = new Map();
  socket.addEventListener('message', ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m.result); waiting.delete(m.id); });
  const send = (method, params = {}) => new Promise(resolve => { waiting.set(++id, resolve); socket.send(JSON.stringify({ id, method, params })); });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const [name, [size, source]] of Object.entries(ICONS)) {
    if (!size) { writeFileSync(resolve(out, name), source + '\n'); console.log(name); continue; }
    await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'data:text/html,' + encodeURIComponent(`<body style="margin:0">${source.replace('<svg ', `<svg width="${size}" height="${size}" style="display:block" `)}`) });
    await sleep(400);
    writeFileSync(resolve(out, name), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    // Apple accepts no alpha channel in an app icon or launch image, opaque or not: a round trip through JPEG drops it
    if (name.startsWith(IOS)) { const file = resolve(out, name); execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', 'best', file, '--out', `${file}.jpg`]); execFileSync('sips', ['-s', 'format', 'png', `${file}.jpg`, '--out', file]); rmSync(`${file}.jpg`); }
    console.log(name);
  }
  socket.close();
} finally {
  chrome.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
