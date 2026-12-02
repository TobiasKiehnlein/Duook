import { expect, test } from 'vitest';
import { BASE, baseColor, fromOklch, manifestFor, maxChroma, toOklch } from './accents';
import css from './styles/tokens.css?raw';

test('base colour matches what the browser computes from tokens.css', () => {
  // measured in Chrome: html background with the default accent
  expect(baseColor('#E58325', false)).toBe('#fef3eb');
  // the constants are the ones in the stylesheet
  const bases = [...css.matchAll(/--app-base: oklch\(from var\(--accent\) ([\d.]+) ([\d.]+) h\)/g)].map(m => [Number(m[1]), Number(m[2])]);
  expect(bases).toEqual([[...BASE.light], [...BASE.dark]]);
});

test('dark base colours are near black and carry the accent\'s tint', () => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(baseColor('#2F6FE4', true).slice(i, i + 2), 16)) as [number, number, number];
  expect(Math.max(r, g, b)).toBeLessThan(40);
  expect(b).toBeGreaterThan(r); // blue accent
});

test('the manifest follows the chosen appearance', () => {
  expect(manifestFor('system', '#2F6FE4')).toBe('/manifest.webmanifest');
  expect(manifestFor('dark', '#2F6FE4')).toBe('/manifest-dark-2f6fe4.webmanifest');
  expect(manifestFor('light', '#123456')).toBe('/manifest-light.webmanifest'); // an own colour has no file of its own
});

test('a colour survives the way to OKLCH and back, and one too strong for the screen is toned down', () => {
  for (const hex of ['#e58325', '#6a4cf0', '#0a7c7e', '#46506a', '#ffffff', '#000000']) expect(fromOklch(...toOklch(hex))).toBe(hex);
  const [light, , hue] = toOklch('#2f6fe4');
  expect(maxChroma(light, hue)).toBeGreaterThan(toOklch('#2f6fe4')[1] - .002);
  expect(toOklch(fromOklch(light, .4, hue))[1]).toBeLessThan(.3); // no screen shows a chroma of .4 here
  expect(Math.abs(toOklch(fromOklch(light, .4, hue))[2] - hue)).toBeLessThan(2); // and the hue stays
});
