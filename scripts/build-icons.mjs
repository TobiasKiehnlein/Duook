// Builds the icon library: one SVG sprite (public/icons.svg) and the list of icon names (src/icons/keys.json).
// Sources, later ones win on the same name: Iconito mono (vendored, fills gaps), Fluent Emoji High Contrast (npm,
// the look of the prototype), then your own SVGs in src/icons/custom.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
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

const keys = [...icons.keys()].sort();
const sprite = `<svg xmlns="http://www.w3.org/2000/svg">${keys.map(k => `<symbol id="${k}" viewBox="${icons.get(k).box}">${icons.get(k).body}</symbol>`).join('')}</svg>\n`;
writeFileSync(new URL('public/icons.svg', root), sprite);
writeFileSync(new URL('src/icons/keys.json', root), JSON.stringify(keys));
console.log(`icons: ${keys.length} in the sprite, ${(sprite.length / 1024 / 1024).toFixed(2)} MB`);
