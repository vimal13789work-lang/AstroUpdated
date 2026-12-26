import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

process.env.VITE_CONFIG_NATIVE_IGNORE_WARNING = 'true';
const __dirname = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'surya-icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'AstroPI — Surya Panchang',
          short_name: 'AstroPI',
          description:
            'Vedic Astrology, Human Behaviour & Daily Panchang — offline-ready Hindi/English Kundali, Muhurat, Bhakti & Sadhana platform.',
          theme_color: '#111A45',
          background_color: '#EEF1FB',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // ऐप बंद हो तब की सूचनाएँ (public/push-sw.js)
          importScripts: ['/push-sw.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/assets/aistudio/**', '**/ephemeris/**', '**/mediapipe/**'],
          // पेज हमेशा पहले सर्वर से आता है, ताकि डिप्लॉय के बाद एक ही रिफ्रेश में नया वर्शन दिखे।
          // इंटरनेट न हो या 5 सेकंड में जवाब न आए, तो फ़ोन में रखा पेज खुलता है।
          navigateFallback: null,
          directoryIndex: '',
          maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ request, url, sameOrigin }) =>
                sameOrigin &&
                request.mode === 'navigate' &&
                !/^\/(api|ephemeris|mediapipe|policy)/.test(url.pathname),
              // यह फ़ंक्शन sw.js में ज्यों का त्यों कॉपी होता है: बाहर की किसी चीज़ का इस्तेमाल न करें
              handler: async ({ request }) => {
                const saved = () => caches.match('/index.html', { ignoreSearch: true });
                try {
                  const timeout = new Promise<never>((_, reject) =>
                    setTimeout(() => reject(new Error('slow')), 5000)
                  );
                  const res = await Promise.race([fetch(request), timeout]);
                  return res.status >= 500 ? (await saved()) || res : res;
                } catch {
                  return (await saved()) || fetch(request);
                }
              },
            },
            {
              urlPattern: /^\/mediapipe\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'mediapipe-offline-cache',
                expiration: {
                  maxEntries: 16,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Ensures optional Swiss Ephemeris WASM pack is available on-demand at /ephemeris/*
      // without being bundled into the default JS chunk or precached by the PWA service worker.
      {
        name: 'sync-optional-swisseph-ephemeris',
        buildStart(): void {
          const srcDir = path.resolve(__dirname, 'node_modules/swisseph-wasm/wasm');
          const destDir = path.resolve(__dirname, 'public/ephemeris');
          if (!fs.existsSync(srcDir)) return;
          fs.mkdirSync(destDir, { recursive: true });
          for (const file of ['swisseph.js', 'swisseph.wasm', 'swisseph.data']) {
            const from = path.join(srcDir, file);
            const to = path.join(destDir, file);
            if (fs.existsSync(from) && !fs.existsSync(to)) {
              fs.copyFileSync(from, to);
            }
          }
        },
      },
      // Syncs local MediaPipe vision WASM runtime into public/mediapipe/wasm for 100% offline palm analysis
      {
        name: 'sync-local-mediapipe-wasm',
        buildStart(): void {
          const srcDir = path.resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm');
          const destDir = path.resolve(__dirname, 'public/mediapipe/wasm');
          if (!fs.existsSync(srcDir)) return;
          fs.mkdirSync(destDir, { recursive: true });
          for (const file of [
            'vision_wasm_internal.js',
            'vision_wasm_internal.wasm',
            'vision_wasm_module_internal.js',
            'vision_wasm_module_internal.wasm',
          ]) {
            const from = path.join(srcDir, file);
            const to = path.join(destDir, file);
            if (fs.existsSync(from) && !fs.existsSync(to)) {
              fs.copyFileSync(from, to);
            }
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
