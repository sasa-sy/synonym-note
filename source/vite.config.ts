import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/synonym-note/',
  build: { outDir: '..', emptyOutDir: false },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: '유의어 노트',
        short_name: '유의어 노트',
        description: '바꿔 쓸 표현을 모으고 찾아서 복사하는 노트',
        lang: 'ko',
        start_url: '/synonym-note/',
        scope: '/synonym-note/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#7c6cf2',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 만든 파일이 저장소 맨 위에 놓이므로 앱의 파일만 고른다.
        globPatterns: ['index.html', 'assets/*.{js,css}', '*.{svg,png,ico}'],
        navigateFallback: '/synonym-note/index.html',
        cleanupOutdatedCaches: true,
        // 글꼴은 쓴 조각만 받아 둔다.
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: { cacheName: 'note-fonts', expiration: { maxEntries: 200 } },
          },
        ],
      },
    }),
  ],
  server: { port: 5180, strictPort: true },
})
