// Builds prototype.html from src/template.html by embedding src/icons.json.
// Run from anywhere: node design/prototype/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const template = readFileSync(new URL('src/template.html', here), 'utf8');
const icons = readFileSync(new URL('src/icons.json', here), 'utf8');
if (!template.includes('__ICONS__')) throw new Error('src/template.html has no __ICONS__ placeholder');
writeFileSync(new URL('prototype.html', here), template.replace('__ICONS__', () => icons));
console.log('built design/prototype/prototype.html');
