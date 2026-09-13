// @ts-expect-error — virtual module injected by vite-plugin-pwa at build time
import { registerSW } from 'virtual:pwa-register'

/** Registers the app-shell service worker (see vite.config.ts — it never
 * caches /api/* responses, only JS/CSS/icons, and registerType:'autoUpdate'
 * means a new build takes over and reloads the page automatically the
 * moment an update check finds one, no "reload available" prompt to miss.
 *
 * An update check normally only runs on navigation, which an already-
 * installed PWA that's just brought back from the background (not fully
 * closed and relaunched) may never do — the old service worker would then
 * silently keep serving the old app shell indefinitely. The interval below
 * covers that by checking periodically for as long as the app stays open.
 * No-ops outside of a built/served app (vite dev doesn't register a
 * service worker). */
export function initServiceWorker() {
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl: string, registration?: ServiceWorkerRegistration) {
      if (!registration) return
      setInterval(() => registration.update(), 30 * 60 * 1000)
    },
  })
}
