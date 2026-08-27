// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';

// https://astro.build/config
// Tailwind v3 is wired via postcss.config.mjs (plain PostCSS pipeline) rather
// than @astrojs/tailwind, which doesn't support Astro 7 yet.
//
// SSR (not static): we run on a VM with a persistent Go API right next to us,
// not a serverless/edge backend paying per-request — so there's no cost reason
// to bake content at build time. Every page re-fetches from the API per
// request, meaning admin-panel changes (products, CMS content) show up
// immediately with no rebuild step, matching the original single-binary
// project's "instant live changes" behavior.
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'http://localhost:4321',
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/checkout'),
    }),
  ],
  output: 'server',
  adapter: node({ mode: 'standalone' }),
});
