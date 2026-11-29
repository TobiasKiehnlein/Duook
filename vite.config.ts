import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  // MEALIE_URL in .env.local points the dev server's /api at a real Mealie, as the container does in production.
  const { MEALIE_URL } = loadEnv(mode, '.', '');
  return {
    define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0') },
    plugins: [
      vue(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          id: '/',
          name: 'Duook',
          short_name: 'Duook',
          description: 'Die Einkaufsliste für euer Mealie: Kacheln mit Icons, Antippen zum Abhaken, Menge und Notiz direkt beim Tippen. Funktioniert auch ohne Netz.',
          lang: 'de',
          dir: 'ltr',
          categories: ['shopping', 'food', 'lifestyle'],
          display: 'standalone',
          start_url: '/',
          scope: '/',
          // opening the app again (icon, shortcut, link) reuses the running window instead of starting a second one
          launch_handler: { client_mode: 'navigate-existing' },
          // the page's base colour with the default accent: Android paints the bar below the app in it, and it cannot follow the theme
          background_color: '#fef3eb',
          theme_color: '#fef3eb',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: 'icon-monochrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
          ],
          // long press on the app icon
          shortcuts: [
            { name: 'Artikel hinzufügen', short_name: 'Hinzufügen', url: '/add', icons: [{ src: 'shortcut-add-192.png', sizes: '192x192', type: 'image/png' }] },
          ],
          // Chrome shows these in its install dialog; made by scripts/screenshots.mjs
          screenshots: [
            ...[['list', 'Antippen hakt ab'], ['add', 'Menge und Notiz gleich beim Tippen'], ['details', 'Menge, Einheit und Notiz ändern'], ['lists', 'Alle Listen aus Mealie'], ['dark', 'Hell, dunkel und eigene Akzentfarbe']]
              .map(([name, label]) => ({ src: `screenshots/${name}.jpg`, sizes: '1080x2340', type: 'image/jpeg', form_factor: 'narrow' as const, label })),
            ...[['wide-list', 'Die Liste am Rechner'], ['wide-add', 'Hinzufügen am Rechner']]
              .map(([name, label]) => ({ src: `screenshots/${name}.jpg`, sizes: '1920x1200', type: 'image/jpeg', form_factor: 'wide' as const, label })),
          ],
        },
        // screenshots are only for the install dialog and stay out of the offline cache
        workbox: { navigateFallbackDenylist: [/^\/api\//], globPatterns: ['**/*.{js,css,html,woff2,png,svg}'], globIgnores: ['screenshots/**'], maximumFileSizeToCacheInBytes: 5 * 1024 * 1024 },
      }),
    ],
    server: { proxy: MEALIE_URL ? { '/api': { target: MEALIE_URL, changeOrigin: true } } : undefined },
  };
});
