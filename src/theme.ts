import { ref, watchEffect } from 'vue';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { native } from './native';
import { manifestFor } from './accents';
import { settings } from './settings';

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luminance = (c: number[]) => {
  const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }) as [number, number, number];
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + .05) / (lo + .05);
};

/** The colour of the list that is open, if it has one (set in App.vue): it stands in for the device's accent there. */
export const pageAccent = ref<string | null>(null);

/** Colours CSS cannot derive on its own: the accent as shown on buttons, and readable text on it. */
export function accentColors(accent: string, dark: boolean) {
  const base = rgb(/^#[0-9a-f]{6}$/i.test(accent) ? accent : '#E58325');
  // Very dark accents would vanish on a dark background, so buttons get a lifted version there.
  const shown = dark && luminance(base) < .12 ? base.map(v => Math.round(v + (255 - v) * .38)) : base;
  const ink = shown.map(v => Math.round(v * .18));
  return {
    ui: `rgb(${shown.join(' ')})`,
    on: contrast(shown, [255, 255, 255]) >= contrast(shown, ink) ? '#fff' : `rgb(${ink.join(' ')})`,
  };
}

export function initTheme() {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  // The bars the system draws around the app (status bar, task switcher) take the page's own colour.
  const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const apply = () => {
    const dark = settings.appearance === 'dark' || (settings.appearance === 'system' && system.matches);
    const accent = pageAccent.value ?? settings.accent;
    const { ui, on } = accentColors(accent, dark);
    root.dataset.theme = dark ? 'dark' : 'light';
    // the app draws behind Android's bars; their icons have to be readable on its background
    if (native) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
    root.dataset.tiles = settings.tiles;
    root.toggleAttribute('data-plain-bg', !settings.backgroundShapes);
    root.toggleAttribute('data-bare-icons', !settings.iconFields);
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-ui', ui);
    root.style.setProperty('--on-accent', on);
    // the bar below an installed app takes its colour from the manifest: link the one that fits the appearance
    const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const wanted = manifestFor(settings.appearance, settings.accent);
    if (manifest && manifest.getAttribute('href') !== wanted) manifest.setAttribute('href', wanted);
    if (bar && pixel) {
      // The status bar gets the colour the page has at its very top: the page's base colour seen through the
      // header's glass. Painting the same layers onto one canvas pixel yields it as plain red, green, blue.
      const style = getComputedStyle(root);
      pixel.filter = /saturate\([^)]*\)/.exec(style.getPropertyValue('--glass'))?.[0] ?? 'none';
      pixel.fillStyle = style.backgroundColor;
      pixel.fillRect(0, 0, 1, 1);
      pixel.filter = 'none';
      pixel.fillStyle = 'transparent';
      pixel.fillStyle = style.getPropertyValue('--nav-glass'); // stays transparent if the browser cannot read it
      pixel.fillRect(0, 0, 1, 1);
      bar.content = `rgb(${[...pixel.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(', ')})`;
    }
  };
  system.addEventListener('change', apply);
  watchEffect(apply);
}
