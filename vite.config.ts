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
          name: 'Duook',
          short_name: 'Duook',
          description: 'Einkaufsliste für Mealie',
          lang: 'de',
          display: 'standalone',
          start_url: '/',
          background_color: '#fbf5f0',
          theme_color: '#fbf5f0',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: { navigateFallbackDenylist: [/^\/api\//], globPatterns: ['**/*.{js,css,html,woff2,png,svg}'], maximumFileSizeToCacheInBytes: 5 * 1024 * 1024 },
      }),
    ],
    server: { proxy: MEALIE_URL ? { '/api': { target: MEALIE_URL, changeOrigin: true } } : undefined },
  };
});
