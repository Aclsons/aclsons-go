import { toast } from 'sonner'
// @ts-expect-error — virtual module injected by vite-plugin-pwa at build time
import { registerSW } from 'virtual:pwa-register'

/** Registers the app-shell service worker (see vite.config.ts — it never
 * caches /api/* responses, only JS/CSS/icons) and prompts the shop owner to
 * reload when a new build is available, instead of silently leaving them on
 * a stale cached version of the admin panel. No-ops outside of a built/served
 * app (vite dev doesn't register a service worker). */
export function initServiceWorker() {
  const updateSW = registerSW({
    onNeedRefresh() {
      toast('A new version of the admin panel is available', {
        duration: Infinity,
        action: {
          label: 'Reload',
          onClick: () => updateSW(true),
        },
      })
    },
  })
}
