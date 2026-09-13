import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    VitePWA({
      // We hand-maintain public/site.webmanifest (linked from index.html)
      // rather than letting the plugin generate one, so it stays the single
      // source of truth for icons/theme color.
      manifest: false,
      registerType: 'prompt',
      injectRegister: false, // registered manually in src/main.tsx so we can show our own update toast
      workbox: {
        // App-shell (JS/CSS/icons) only — API responses are live order/product
        // data and must never be served from a cache. TanStack Query is
        // already the correct cache layer for that; the service worker
        // deliberately has no runtimeCaching entry for /api/*, so those
        // requests just pass straight through to the network as normal.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
})
