// Makes the "3D" icon pack from Microsoft's Fluent Emoji (MIT): one small WebP per icon in public/packs/3d, named like
// the icon it stands in for. Run by hand when the pack is to be renewed; the results are committed.
//   git clone --filter=blob:none --sparse --depth 1 https://github.com/microsoft/fluentui-emoji
//   node scripts/build-icon-pack-3d.mjs <path to that clone>      (needs cwebp)
// Icons the emoji set does not have (flour, sugar, ...) are pictures of their own in public/packs/3d and are left alone.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = join(process.argv[2] ?? '', 'assets');
const out = fileURLToPath(new URL('../public/packs/3d/', import.meta.url));
const keys = new Set(JSON.parse(readFileSync(new URL('../src/icons/keys.json', import.meta.url), 'utf8')));
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'.!:“”"()]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
mkdirSync(out, { recursive: true });

let made = 0;
for (const name of readdirSync(source)) {
  const meta = join(source, name, 'metadata.json');
  if (!existsSync(meta)) continue;
  const key = slug(JSON.parse(readFileSync(meta, 'utf8')).cldr);
  if (!keys.has(key)) continue;
  // people and hands come in skin tones; the neutral one is taken
  const dir = [join(source, name, '3D'), join(source, name, 'Default', '3D')].find(existsSync);
  const png = dir && readdirSync(dir).find(f => f.endsWith('.png'));
  if (!png) continue;
  execFileSync('cwebp', ['-quiet', '-q', '80', '-resize', '128', '128', join(dir, png), '-o', join(out, `${key}.webp`)]);
  keys.delete(key);
  made++;
}
console.log(`3D pack: ${made} pictures; without one: ${[...keys].filter(k => !existsSync(join(out, `${k}.webp`))).join(' ')}`);
