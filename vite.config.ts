import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync, writeFileSync } from 'node:fs';
import { PRESETS, baseColor } from './src/accents';

/**
 * Copies of the manifest that name a colour for the bar Android draws below an installed app: one per
 * fixed appearance and accent preset, plus one per appearance for own colours. Which one the page links
 * is decided in src/accents.ts.
 */
const manifestVariants = () => ({
  name: 'duook:manifest-variants',
  apply: 'build' as const,
  enforce: 'post' as const,
  closeBundle() {
    const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
    for (const dark of [false, true]) {
      for (const accent of ['', ...PRESETS.map(([, color]) => color)]) {
        const color = baseColor(accent || PRESETS[0][1], dark);
        const name = `manifest-${dark ? 'dark' : 'light'}${accent ? `-${accent.slice(1).toLowerCase()}` : ''}.webmanifest`;
        writeFileSync(`dist/${name}`, JSON.stringify({ ...manifest, theme_color: color, background_color: color }));
      }
    }
  },
});

export default defineConfig(({ mode }) => {
  // MEALIE_URL in .env.local points the dev server's /api at a real Mealie, as the container does in production.
  const { MEALIE_URL } = loadEnv(mode, '.', '');
  return {
    define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0') },
    plugins: [
      vue(),
      // the Android app (--mode app) ships its files itself: no service worker, no manifest
      ...(mode === 'app' ? [] : [VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          id: '/',
          name: 'Duook',
          short_name: 'Duook',
          description: 'The shopping list for your Mealie: tiles with icons, tap to check off, quantity and note right while typing. Works without a connection too.',
          // The manifest is in English, like the README; the app itself speaks the language of the device.
          lang: 'en',
          dir: 'ltr',
          categories: ['shopping', 'food', 'lifestyle'],
          display: 'standalone',
          start_url: '/',
          scope: '/',
          // opening the app again (icon, shortcut, link) reuses the running window instead of starting a second one
          launch_handler: { client_mode: 'navigate-existing' },
          // shown while the app starts: the page's base colour with the default accent
          background_color: '#fef3eb',
          // No theme_color on purpose. Chrome on Android paints the bar below an installed app in it, and the
          // manifest has no dark variant, so the bar stayed light under the dark theme. Without it the bar follows
          // the phone's light or dark mode. The status bar is not affected: it follows the theme-color tag (src/theme.ts).
          theme_color: undefined,
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: 'icon-monochrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
          ],
          // long press on the app icon
          shortcuts: [
            { name: 'Add item', short_name: 'Add', url: '/add', icons: [{ src: 'shortcut-add-192.png', sizes: '192x192', type: 'image/png' }] },
          ],
          // Chrome shows these in its install dialog; made by scripts/screenshots.mjs
          screenshots: [
            ...[['list', 'Tap to check off'], ['add', 'Quantity and note while typing'], ['details', 'Change quantity, unit and note'], ['lists', 'All your lists from Mealie'], ['rows', 'As tiles or as rows'], ['dark', 'Light, dark and your own accent colour'], ['look', 'Make it look your way']]
              .map(([name, label]) => ({ src: `screenshots/${name}.jpg`, sizes: '1080x2340', type: 'image/jpeg', form_factor: 'narrow' as const, label })),
            ...[['wide-list', 'The list on a computer'], ['wide-add', 'Adding on a computer']]
              .map(([name, label]) => ({ src: `screenshots/${name}.jpg`, sizes: '1920x1200', type: 'image/jpeg', form_factor: 'wide' as const, label })),
          ],
        },
        // screenshots are only for the install dialog and stay out of the offline cache
        workbox: { navigateFallbackDenylist: [/^\/api\//], globPatterns: ['**/*.{js,css,html,woff2,png,svg}'], globIgnores: ['screenshots/**'], maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          // the pictures of the icon packs are too many to fetch up front; each is kept once it has been shown
          runtimeCaching: [{ urlPattern: /\/packs\//, handler: 'CacheFirst', options: { cacheName: 'icon-packs' } }] },
      }), manifestVariants()]),
    ],
    test: { css: true }, // a test reads tokens.css to keep src/accents.ts in step with it
    server: { proxy: MEALIE_URL ? { '/api': { target: MEALIE_URL, changeOrigin: true } } : undefined },
  };
});
