# Admin Panel — Frontend Conventions

Conventions specific to `admin/` (Vite + React 19 + TanStack Router/Query + shadcn-style components). Follow these when adding or touching UI here — they encode decisions made deliberately, not defaults to reconsider each time.

## Design system: light + dark theming

The whole app is themed through CSS custom properties in `src/index.css`, consumed via Tailwind's `hsl(var(--token))` color mapping in `tailwind.config.js` (`darkMode: ['class']`). Dark mode activates by adding a `.dark` class to `<html>` — nothing else.

**Rule: never use raw Tailwind color utilities for UI chrome.** `bg-gray-100`, `text-slate-700`, `border-neutral-200`, `bg-white` — none of these respond to the `.dark` class, so they silently stay light-mode-only and look broken (or just wrong) once dark mode is on. This has already caused two real bugs (the select dropdown's popup and the dashboard's stat-card warn color were both hardcoded and had to be fixed after dark mode shipped — see git history around "add dark theme to admin dashboard"). Always reach for the semantic tokens instead:

| Token | Use for |
|---|---|
| `background` / `foreground` | page canvas, default text |
| `card` / `card-foreground` | white "box" surfaces — sidebar, content cards, dialogs |
| `popover` / `popover-foreground` | floating surfaces — select dropdowns, popovers |
| `primary` / `primary-foreground` | brand green — buttons, active nav state, links |
| `secondary` / `secondary-foreground` | secondary buttons, subtle hover backgrounds |
| `muted` / `muted-foreground` | de-emphasized text, table header backgrounds |
| `accent` / `accent-foreground` | active/selected nav item background |
| `destructive` / `destructive-foreground` | delete/danger actions |
| `border` / `input` | hairline borders, form field borders |
| `ring` | focus rings |

**Exception — deliberately vivid/functional color** (status badges, role badges, the per-user avatar background) is allowed to break from the neutral palette, because the color itself carries meaning (order status, role) or needs to be visually distinct per-item (avatars). These need an explicit `dark:` variant added by hand — see `components/ui/badge.tsx` for the pattern: a light, saturated background + dark text in light mode; a low-opacity tinted background + light saturated text in dark mode, e.g.:

```
yellow: 'border-transparent bg-yellow-100 text-yellow-800 dark:bg-yellow-400/15 dark:text-yellow-300'
```

**If a component needs a color the token list above doesn't cover**, add it as a new pair of CSS variables in both the `:root` and `.dark` blocks in `src/index.css` (plus the matching entry in `tailwind.config.js`'s `theme.extend.colors`) — don't hardcode a one-off color into the component.

### Current token values (`src/index.css`)

Light is a near-white cool-gray canvas with pure-white cards, modeled on the Google Cloud Console / Workspace Admin lineage — hairline borders do the separation work, not shadows or color-blocking. Dark is the same language inverted onto a dark slate canvas (`hsl(222 16% 11%)`) — **deliberately not pure black**; a true `#000` background makes white-adjacent cards look harsh and crushes the hairline borders the whole layout depends on for separation. Brand green is bumped from 26% to ~48% lightness in dark mode — the light-mode value goes muddy and low-contrast sitting on a dark canvas. If you need to retune a value, keep both of those constraints (dark ≠ black, primary stays legible-vivid on dark) rather than just flipping lightness.

Two other things themed alongside the CSS variables, both in `src/index.css`:
- `.bg-dot-grid` (the faint dot texture on the main content canvas) has a separate `.dark .bg-dot-grid` override at much lower opacity — the light-mode dot color reads as visual noise carried over onto dark unchanged.
- The sidebar/More-sheet logo (`_authenticated.tsx`) is wrapped in an explicit `bg-white` plate (`rounded-lg bg-white p-2`) rather than rendered bare — the source PNG has its own white backing baked in, which is invisible on the light theme's white sidebar but reads as a stark unstyled rectangle on dark. Any other place this logo gets used should get the same treatment.

### Toggle mechanism

- `src/lib/theme.ts` — `useTheme()` hook: state is `'light' | 'dark'`, persisted to `localStorage['admin-theme']` once the user explicitly picks one; before that it follows `prefers-color-scheme` live.
- `src/components/theme-toggle.tsx` — the sun/moon icon button, rendered in `SidebarContent`'s account row (in `_authenticated.tsx`) next to Sign out. That one location covers both the desktop sidebar and the mobile "More" sheet, since both render `SidebarContent`.
- `index.html` has a **blocking** (non-module, non-deferred) inline `<script>` that reads `localStorage` and applies the `.dark` class before first paint. This has to stay blocking and stay in sync with `theme.ts`'s resolution logic — if they diverge, you get a flash of the wrong theme on load. It also sets the `theme-color` meta tag so the PWA/browser chrome tints correctly on dark.

## Mobile layout — the pattern any new page must follow

The app is used heavily as an installed PWA on a phone (bottom tab bar, not a hamburger menu — see `_authenticated.tsx`'s `BottomTabBar`/`MoreSheet`). Two established patterns depending on what kind of page you're building:

**List pages** (a filterable/paginated table — see `orders/index.tsx`, `products/index.tsx`, `users/index.tsx` for the reference implementation): root div is `<div className="flex h-full min-w-0 flex-col gap-4">`, content goes inside `<ListShell>` (`components/list-shell.tsx`), which owns its own internal `overflow-y-auto` scroll region. This is deliberate — the filter bar and pagination footer stay pinned on screen while only the row list scrolls. Give the table a mobile card/row fallback too (`components/mobile-card-row.tsx` — see `orders/index.tsx`'s use of `MobileCardRow` and `products/index.tsx`'s `ProductGrid`/`ProductListRows`): a raw `<Table>` always horizontal-scrolls unreadably on a phone.

**Everything else** — plain content pages: dashboard, detail/edit views, forms (`orders/$orderId.tsx`, `account.tsx`, any `$xId.tsx` or `new.tsx` route) — just render natural-height content (`<div className="space-y-6">` etc.), no `h-full`. **Do not add `h-full`/`flex-1` to a plain page's root div** to try to "fill the screen" — it will silently break bottom-tab-bar clearance. The mechanism: `main` in `_authenticated.tsx` reserves bottom padding for the tab bar, but that reservation only registers as real scrollable overflow for content that's naturally taller than its box (`overflow:visible`, natural height) — a page force-fit into a `flex-1`/`h-full` box that's shorter than its content just bleeds silently into the padding zone instead, and the last bit of the page ends up rendering behind the tab bar. This was a real, hard-to-spot bug (see git history around "actually fix bottom-bar clearance for non-list pages" for the full diagnosis) — a trailing spacer after `<Outlet/>` in `_authenticated.tsx` is what actually provides clearance for these pages; you don't need to (and shouldn't) add per-page padding for it.

If a table or other wide content ever needs to sit inside a flex or grid container, give the container (or the element directly wrapping the table) `min-w-0` — without it, a flex/grid child's default `min-width: auto` lets wide content force the *entire page* to scroll horizontally instead of scrolling within itself. Also a real bug that shipped and had to be fixed (see "fix mobile layout: contain table overflow" in git history).

On mobile, keep header action rows (History/Export/Add-type buttons) compact — icon-only with `sr`-friendly `aria-label`s below the `sm:` breakpoint, label text restored at `sm:` and up (see `components/audit/HistoryButton.tsx` for the pattern). `ListPageHeader` already stacks title above actions on mobile instead of squeezing them onto one line — don't fight that by forcing a page's action row back into a single row.

## PWA / service worker (`vite.config.ts`, `src/registerSW.ts`)

`vite-plugin-pwa` is configured `registerType: 'autoUpdate'`, precaching the JS/CSS/icon app shell only — **never add a `runtimeCaching` rule for `/api/*`**. TanStack Query is the cache layer for live data; the service worker must stay a pure pass-through for API calls or the shop owner will see stale orders/products.

`registerType: 'autoUpdate'` alone does **not** make a waiting service worker activate itself — this was shipped once, believed fixed, and then verified broken by direct SSH+DevTools inspection against the live site (a `registration.waiting` worker just sat there indefinitely, even across a full reload). The actual fix is capturing the `updateSW` function `registerSW()` returns and calling `updateSW(true)` from `onNeedRefresh` — see `src/registerSW.ts`. If you touch this file, keep that wiring; `registration.update()` alone only *checks* for a new build, it doesn't apply one.

## Verifying mobile/responsive changes

There's no working `resize_window` in this environment's browser automation — it reports success but doesn't actually resize. The reliable way to test a real narrow viewport: inject a **same-origin** iframe into an already-authenticated tab (`document.body.innerHTML=''; ` then append an `<iframe>` with an explicit pixel `width`/`height`, pointed at a relative path so cookies carry over) and drive/measure that iframe's `contentDocument`/`contentWindow` directly. `getBoundingClientRect()` on the specific elements in question (e.g. comparing a tab bar's `top` against the last content element's `bottom`) is far more reliable than eyeballing a screenshot — several bugs in this app's mobile layout looked fine in a screenshot and only showed up as real negative-pixel overlaps once measured precisely.
