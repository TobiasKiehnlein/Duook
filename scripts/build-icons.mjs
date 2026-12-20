// Builds the icon library: one SVG sprite (public/icons.svg), the list of icon names (src/icons/keys.json) and the
// list of shop logos (src/icons/brands.json).
// Sources, later ones win on the same name: Iconito mono (vendored, fills gaps), Fluent Emoji High Contrast (npm,
// the look of the prototype), then your own SVGs in src/icons/custom.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const root = new URL('..', import.meta.url);
const icons = new Map();

// SVG files are only allowed to contain plain shapes; anything else is skipped with a warning.
const safe = /^(\s*<(path|circle|ellipse|rect|polygon|polyline|line|g)(\s+[a-zA-Z-]+="[^"<>]*")*\s*\/?>|\s*<\/g>)*\s*$/;
function addFolder(dir) {
  for (const file of readdirSync(new URL(dir, root)).filter(f => f.endsWith('.svg')).sort()) {
    const svg = readFileSync(new URL(dir + file, root), 'utf8');
    const box = svg.match(/viewBox="([\d.\s-]+)"/)?.[1];
    const body = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    if (!box || !safe.test(body) || /\bon[a-z]+=|href=|url\(/i.test(body)) { console.warn(`skipped ${dir}${file}: not a plain-shape SVG`); continue; }
    icons.set(file.slice(0, -4).replaceAll('_', '-').toLowerCase(), { box, body });
  }
}
addFolder('src/icons/vendor/iconito/');

const fluent = createRequire(import.meta.url)('@iconify-json/fluent-emoji-high-contrast/icons.json');
const skinTone = /-(light|medium-light|medium|medium-dark|dark)$/;
for (const [name, icon] of Object.entries(fluent.icons)) {
  if (name.startsWith('flag-') || skinTone.test(name)) continue;
  icons.set(name, { box: `0 0 ${icon.width ?? fluent.width} ${icon.height ?? fluent.height}`, body: icon.body });
}

addFolder('src/icons/custom/');

// Shop logos, to mark a shopping list with the shop it is for. They come from Simple Icons (CC0; the logos remain
// trademarks of their owners) and are named brand-<name>. A logo that is missing there can be put into
// src/icons/custom as brand-<name>.svg and is then offered like the others.
const SHOPS = ['aldinord', 'aldisud', 'lidl', 'kaufland', 'rewe', 'edeka', 'penny', 'netto', 'dm', 'rossmann', 'ikea', 'tesco', 'asda', 'morrisons',
  'carrefour', 'auchan', 'intermarche', 'monoprix', 'albertheijn', 'target', 'boots', 'leroymerlin', 'castorama', 'mediamarkt', 'saturn',
  'handm', 'zara', 'uniqlo', 'zalando', 'nike', 'adidas', 'otto', 'ebay', 'etsy', 'aliexpress', 'apple', 'globus'];
const simple = new Map(Object.values(createRequire(import.meta.url)('simple-icons')).filter(i => i?.slug).map(i => [i.slug, i]));
const brands = [...icons.keys()].filter(k => k.startsWith('brand-')).map(key => ({ key, title: key.slice(6).replace(/(^|-)./g, c => c.replace('-', ' ').toUpperCase()), hex: null }));
for (const slug of SHOPS) {
  const icon = simple.get(slug), key = `brand-${slug}`;
  if (!icon) { console.warn(`no logo for ${slug} in simple-icons`); continue; }
  if (icons.has(key)) continue; // your own file wins
  icons.set(key, { box: '0 0 24 24', body: `<path d="${icon.path}"/>` });
  brands.push({ key, title: icon.title, hex: `#${icon.hex}` });
}
brands.sort((a, b) => a.title.localeCompare(b.title));

const all = [...icons.keys()].sort(), keys = all.filter(k => !k.startsWith('brand-'));
const sprite = `<svg xmlns="http://www.w3.org/2000/svg">${all.map(k => `<symbol id="${k}" viewBox="${icons.get(k).box}">${icons.get(k).body}</symbol>`).join('')}</svg>\n`;
writeFileSync(new URL('public/icons.svg', root), sprite);
writeFileSync(new URL('src/icons/keys.json', root), JSON.stringify(keys));
writeFileSync(new URL('src/icons/brands.json', root), JSON.stringify(brands));
// Icon packs: pictures that stand in for the drawn icons, one folder per pack, one <icon name>.webp per icon it has.
const packs = Object.fromEntries(['3d', 'photo'].filter(p => existsSync(new URL(`public/packs/${p}/`, root)))
  .map(p => [p, readdirSync(new URL(`public/packs/${p}/`, root)).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort()]));
writeFileSync(new URL('src/icons/packs.json', root), JSON.stringify(packs));
console.log(`icons: ${keys.length} and ${brands.length} shop logos in the sprite, ${(sprite.length / 1024 / 1024).toFixed(2)} MB`);
