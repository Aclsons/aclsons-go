// @ts-expect-error — virtual module injected by vite-plugin-pwa at build time
import { registerSW } from 'virtual:pwa-register'

/** Registers the app-shell service worker (see vite.config.ts — it never
 * caches /api/* responses, only JS/CSS/icons).
 *
 * registerType:'autoUpdate' in vite.config.ts only controls what the
 * generated sw.js *would* do if told to skip waiting — it does not, on its
 * own, make a waiting worker activate itself. That still has to be done
 * from here: onNeedRefresh fires once a new build has installed and is
 * sitting "waiting" (verified via reg.waiting on the live site — it does
 * NOT resolve on its own, even across a full page reload, without this),
 * and calling the returned updateSW(true) is what actually sends it the
 * skip-waiting message and reloads onto it. Calling registration.update()
 * alone (what the periodic check below does) only checks for and installs
 * a new worker into the waiting state — it doesn't activate it.
 *
 * An update check normally only runs on navigation, which an already-
 * installed PWA that's just brought back from the background (not fully
 * closed and relaunched) may never do — the old service worker would then
 * silently keep serving the old app shell indefinitely. The interval below
 * covers that by checking periodically for as long as the app stays open.
 * No-ops outside of a built/served app (vite dev doesn't register a
 * service worker). */
export function initServiceWorker() {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateSW(true)
    },
    onRegisteredSW(_swUrl: string, registration?: ServiceWorkerRegistration) {
      if (!registration) return
      setInterval(() => registration.update(), 30 * 60 * 1000)
    },
  })
}
