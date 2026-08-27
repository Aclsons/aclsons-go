# ACL Sons: Go API + Astro Storefront + React Admin

## Context

This project started as a single-Go-binary rewrite serving server-rendered HTML via Templ + HTMX + Alpine.js (see git history / old design intent — that approach is fully retired). It has since been migrated to a three-part architecture: a Go JSON API backend, a server-rendered (SSR) Astro storefront, and a React admin SPA. The driver was SEO and frontend flexibility — server-rendered HTMX pages worked but boxed in what the storefront could do, and coupling page rendering to the Go binary made frontend iteration slower than it needed to be. This document reflects the **current, implemented** architecture, not a future plan.

The storefront's visual design and UX are a deliberate port of a separate reference production site (`/home/daison/freelance/jairose/storefront`, the old 3-repo Cloudflare project's Astro app) — same pages, same components, same copy, adapted only to hit this Go API instead of that project's Hono backend. That reference site runs on Cloudflare (serverless, pay-per-request) so it builds fully static to minimize backend hits. This project runs on a single VM with the Go API right next to it, so there's no cost reason to do that — see decision #1 below.

## Stack

- **Go** (Chi router) — pure JSON REST API, no HTML rendering
- **SQLite** (`modernc.org/sqlite`, pure Go, no CGO)
- **Local filesystem** — uploads on disk, served at `/uploads/*`
- **Astro 7 SSR (`@astrojs/node`, standalone) + React islands + Tailwind v3** (`storefront/`) — server-rendered on every request, cart via a plain `localStorage`+`CustomEvent` store
- **Vite + React 19 + TanStack Router/Query + shadcn-style components** (`admin/`) — admin SPA

Retired: Templ, HTMX (server-driven), Alpine.js, nanostores (an earlier cart implementation, replaced — see decision #6), Tailwind v4 (switched to v3 to match the reference site's exact shadcn-style theming). Swiper is still used, now inside React islands. `htmx` is still loaded client-side in `Layout.astro` purely for `hx-boost` full-page-nav transitions (a UX nicety ported from the reference), not for data fetching.

## Project Structure

```
aclsons-go/
├── cmd/server/main.go               Entry point, full route table
├── internal/
│   ├── config/config.go             Env config, incl. CORS_ALLOWED_ORIGINS
│   ├── database/                    SQLite connection + migration runner
│   ├── models/                      DB row structs (sql.Null* fields) — category.go, product.go,
│   │                                 order.go, admin.go, cms.go, contact.go
│   ├── services/                    Headless business logic, no HTTP awareness
│   │   ├── product.go, category.go, order.go, cms.go, contact.go
│   │   ├── auth.go                  JWT + bcrypt + session tracking
│   │   ├── dashboard.go             Stats/top-products/latest-orders read models
│   │   ├── upload.go                Multipart upload, MIME sniffing, 5MB limit
│   │   ├── email.go, whatsapp.go    Resend / Twilio clients
│   │   └── notification.go          Fan-out to notification_recipients
│   ├── handlers/api/
│   │   ├── dto/dto.go               Model → JSON DTO conversion (camelCase, null-safe)
│   │   ├── public/                  home.go, products.go, categories.go, checkout.go, contact.go
│   │   └── admin/                   auth.go, dashboard.go, products.go, categories.go,
│   │                                 orders.go, cms.go, uploads.go, contact.go
│   ├── middleware/                  auth.go (JWT+session, 401 JSON), csrf.go (double-submit
│   │                                 cookie), security.go (headers), compress.go (gzip)
│   └── utils/                       paise.go, slug.go, validation.go, json.go (WriteJSON/
│                                     WriteError/NullStr/NullInt helpers)
├── migrations/                      0001–0014, numbered SQL, auto-applied on API startup
├── uploads/                         User uploads (gitignored)
├── deploy/                          aclsons.service + aclsons-storefront.service (systemd),
│                                     Caddyfile (apex proxies to storefront SSR + API, admin
│                                     subdomain serves static build), backup.sh
├── storefront/                      Astro app (SSR, output:'server') — separate npm project
│   └── src/
│       ├── pages/                   index.astro, products.astro, about.astro, contact.astro,
│       │                             checkout.astro, checkout/success.astro, robots.txt.ts,
│       │                             llms.txt.ts — all fetch fresh from the API per request
│       ├── components/
│       │   ├── react/                NavBar, CartSidebar, FloatingCartButton, HeroCarousel,
│       │   │                         CategoryCarousel, FeaturedProductsSection, AllProductsSection,
│       │   │                         TestimonialsCarousel, FaqAccordion, CheckoutForm (islands)
│       │   ├── ui/                   ProductCardClient.tsx, accordion.tsx (Radix), ShinyButton.astro
│       │   ├── layout/                Footer.astro, InfoBar.astro (static)
│       │   ├── about/, contact/, partials/   Static content sections (Hero/Journey/Vision/Mission,
│       │   │                                 ContactHero/Form/Map, Cta/Stats/ThreeCards)
│       ├── layouts/Layout.astro     JSON-LD, OG/Twitter meta, htmx hx-boost, font preload
│       ├── stores/cartStore.ts      Plain localStorage + CustomEvent pub/sub, keyed by product name
│       └── lib/                     api.ts (Go API → frontend shape adapter), orderUtils.ts
│                                     (checkout validation + request-body mapping), utils.ts (cn())
├── admin/                           Vite/React app — separate npm project
│   └── src/
│       ├── routes/                  TanStack Router file-based: login.tsx, _authenticated.tsx
│       │                             (layout+auth guard) wrapping index (dashboard), products/,
│       │                             categories/, orders/, cms/{hero,faq,testimonials}/, contact.tsx
│       ├── api/                     client.ts (credentials+CSRF+401-redirect wrapper) +
│       │                             one typed module per resource
│       ├── components/              ui/ (shadcn-style primitives), products/ImageManager.tsx +
│       │                             ProductForm.tsx, categories/CategoryForm.tsx, cms/*Form.tsx,
│       │                             badges.tsx (status/type pills)
│       └── types/api.ts
├── go.mod / go.sum
├── Makefile                         dev, dev-watch, build, storefront, admin, dev-all, build-all, clean
├── .env.example
└── .gitignore
```

## Key Architecture Decisions

### 1. Storefront is SSR, not static — admin changes are live immediately
The old single-binary design meant every admin save was instantly visible on next storefront load. That property is preserved, just implemented differently: `storefront/` runs as a persistent Astro SSR process (`@astrojs/node`, standalone mode) rather than being statically generated. Every page — including the homepage's hero/testimonials/FAQs, previously fetched only at build time — re-fetches from the Go API on every request (`output: 'server'` in `astro.config.mjs`; Astro re-runs page frontmatter per-request in this mode automatically, no per-page code changes needed beyond passing fetched data as props instead of client-fetching it).

This is a deliberate divergence from the reference site this storefront's UI was ported from: that project runs on Cloudflare (serverless/edge, billed per request) so it builds fully static to minimize backend hits. This project runs on a single VM alongside the Go API — there's no serverless cost model to optimize for, so static generation would only buy staleness for no benefit. Verified live: creating a product via the admin API makes it appear on `/products` and (if featured) `/` on the very next request, with the storefront process never restarted or rebuilt.

Practical effect: three long-running processes in production (Go API, storefront SSR server, Caddy), not two-processes-plus-static-files. See `deploy/aclsons-storefront.service`.

### 2. JSON contract
- All API responses use **camelCase**. `internal/handlers/api/dto/dto.go` is the single place models get converted to JSON — handlers never serialize `models.*` structs directly, because `sql.NullString`/`sql.NullInt64` marshal ugly (`{"String":"x","Valid":true}`) by default. DTOs convert those to `*string`/`*int64` (nil when absent).
- Prices are **integer paise** over the wire, same as the DB. Both frontends convert to/from rupees at the display boundary.
- Errors are always `{"error": "message"}`. Successes go through `utils.WriteJSON`.

### 3. Auth stays cookie+session based, adapted for API use
No architecture change here — same JWT-in-httpOnly-cookie + `admin_sessions` 24h sliding-window session + CSRF double-submit-cookie as before. What changed: `RequireAuth` now returns `401 {"error":"unauthorized"}` JSON instead of a redirect, since there's no server-rendered login page to redirect to anymore — the admin SPA's router handles that client-side via a `GET /api/admin/auth/me` check. CORS (`github.com/go-chi/cors`) was added since the frontends are now on different origins/ports than the API, allow-listed via `CORS_ALLOWED_ORIGINS`.

### 4. Audit trail on all tables (unchanged)
Every mutable table has `created_at`, `created_by`, `updated_at`, `updated_by`. Every service write method takes an `actorID int64`. Customer-created records (orders, contact submissions) get NULL `created_by`.

### 5. File uploads (unchanged mechanism, more UI now)
Still local disk under `./uploads/`, served via `http.FileServer`, 5MB limit, MIME-sniffed allowlist. What's new: the admin SPA actually has upload widgets now (`admin/src/components/products/ImageManager.tsx` etc.) — the old Templ admin never wired up a file picker despite the backend always supporting it; forms just took raw URL text input. Multi-image add/reorder/delete for products is fully wired end to end now.

### 6. Cart is 100% client-side, keyed by product name
No server-side cart table or session. `storefront/src/stores/cartStore.ts` is a plain module — `localStorage` (key `aclsons-cart`) plus a `window.dispatchEvent(new CustomEvent('cart-updated', ...))` pub/sub — replacing the old Alpine.js global store. This exact implementation (not the nanostores-based one this project used briefly during an earlier iteration) was chosen to match the reference site's cart precisely, including one quirk worth knowing: items are keyed by product **name**, not id. Two active products with identical titles would collide in the cart. This is inherited from the reference site as-is, not something introduced or fixed here — flagged in case it ever causes a real support issue.

### 7. No caching layer (unchanged)
SQLite on local disk is fast enough at this scale. No Redis/KV.

## Database Schema

Unchanged from the original design — no migrations were added or altered during the API/frontend migration, only the transport layer on top changed.

### admin_users
```sql
id INTEGER PRIMARY KEY AUTOINCREMENT,
email TEXT NOT NULL UNIQUE,
password_hash TEXT,
name TEXT NOT NULL,
role TEXT NOT NULL DEFAULT 'admin',
google_id TEXT UNIQUE,
avatar_url TEXT,
auth_provider TEXT NOT NULL DEFAULT 'local',
is_active INTEGER NOT NULL DEFAULT 1,
last_login_at TEXT,
created_at TEXT NOT NULL DEFAULT (datetime('now')),
updated_at TEXT NOT NULL DEFAULT (datetime('now'))
```
Note: `google_id`/`avatar_url`/`auth_provider` columns exist but Google OAuth was never implemented — email/password (bcrypt) is the only working login method. These are unused/future columns, not a bug.

### categories
```sql
id, slug, name, description, image_url, display_order, is_active,
created_at, created_by, updated_at, updated_by
```

### products
```sql
id, product_code (UNIQUE >= 100), title, description, packet_size,
price (INTEGER paise), category_id (FK), display_order, active,
is_featured, featured_order,
created_at, created_by, updated_at, updated_by
```

### product_images
```sql
id, product_id (FK CASCADE), image_url, display_order,
created_at, created_by
```

### orders
```sql
id, order_number (UNIQUE, ORD-{ts}-{rand}), order_type (pickup|delivery),
order_status, shopper_name, phone_number, address, city, state, pincode,
subtotal (paise), delivery_fee (paise), total (paise),
notes, admin_notes, active (soft delete),
order_date, created_at, updated_at, updated_by
```

### order_items
```sql
id, order_id (FK CASCADE), product_id (FK), product_title, packet_size,
quantity, price (paise), created_at
```

### order_status_history
```sql
id, order_id (FK CASCADE), from_status, to_status, changed_by (FK admin_users),
notes, created_at
```

### admin_sessions
```sql
id, admin_user_id (FK CASCADE), token_hash (UNIQUE), expires_at,
user_agent, ip_address, created_at, last_used_at
```

### CMS tables (cms_hero_slides, cms_faq, cms_testimonials)
All include: `created_at, created_by, updated_at, updated_by`

### notification_recipients
`id, name, email, phone, notify_email, notify_whatsapp, is_active, created_at, updated_at` — no admin UI manages this table yet; it's seed/DB-managed only. A future gap, not a regression from the migration.

### contact_submissions
`id, name, email, phone, message, is_read, created_at` — **now has an admin UI** (`admin/src/routes/_authenticated/contact.tsx`, `GET/PUT /api/admin/contact-submissions`), which didn't exist before this migration despite the `is_read` column always being there.

## Business Rules (unchanged)

- **Delivery**: Limited to pincodes 682030-682033 (Kochi area)
- **Delivery fee**: Fixed Rs.50 (5000 paise)
- **Payment**: Cash on delivery only
- **Order types**: `pickup` (free) or `delivery` (Rs.50 fee)
- **Order statuses**:
  - Pickup: pending → ready → completed (or canceled)
  - Delivery: pending → accepted → completed (or rejected/canceled)

## API Surface

See `internal/handlers/api/dto/dto.go` for exact JSON shapes and `cmd/server/main.go` for the full route table. Summary:

**Public** (`/api/...`, no auth): `GET /home`, `GET /products` (search/category/sort/page), `GET /products/{id}`, `GET /categories`, `POST /checkout`, `POST /contact`.

**Admin** (`/api/admin/...`, JWT+session+CSRF except `/auth/login`): `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/set-initial-password`, `POST /auth/change-password`, `GET /dashboard` (super_admin/admin only), full CRUD on `/products` (+ `/toggle-featured`, `/images`, `/images/{id}`, `/images/reorder`), `/categories` (+ `/order`), `/orders` (+ `/status`, `/notes`) — all super_admin/admin only — `/cms/hero`, `/cms/faq`, `/cms/testimonials` (each + `/order`), `/uploads` — super_admin/admin/editor — `/contact-submissions` (+ `/{id}/read`, super_admin/admin only), and `/users` (list, `/invite`, `/{id}/role`, `/{id}/deactivate`, `/{id}/reactivate` — super_admin only). See "Roles & user management" in `CLAUDE.md` for the full model.

## Status

Migration complete and verified, repo committed to git (single commit so far, `master` branch):
- Backend: `go build ./...` / `go vet ./...` clean. Full auth+CSRF+CRUD flow tested live via curl (login, session, product/category CRUD with image upload, checkout, order status updates, logout, 401-after-logout).
- Storefront: rebuilt to match the reference site pixel-for-pixel from a user's perspective (see Context above), then converted from static to SSR. `npm run build` (SSR mode, `dist/server/entry.mjs`) and `astro check` clean. All 8 routes curl-verified serving real data. Live-update verified end-to-end: created a product via the admin API, confirmed it appeared on the running SSR storefront's `/products` with zero rebuild/restart, then deleted it.
- Admin: `tsc --noEmit` and `npm run build` clean. Live login/CSRF/CORS flow verified against the API from the Vite dev origin.
- User management/invites/roles (migration `0015_admin_user_invites.sql`): full flow verified live via curl against the actual service code (invite → temp password → login with `mustResetPassword:true` → 403 on real routes → `set-initial-password` → unlocked; role-based 403s for `editor` vs `admin` routes; self-deactivation and last-super-admin-demotion safety guards). Frontend pages (`/users`, `/users/new`, `/reset-password`, `/account`) build and type-check clean; not yet click-tested (same browser-tools caveat as above).
- API documentation: `bruno/` is a complete Bruno collection — all 61 routes registered in `main.go` (59 JSON endpoints + health check + the static `/uploads/*` file server), each with a filled example body and a docs block on role requirements/exact field semantics/response shapes. Cross-checked line-by-line against the handler/dto source and spot-verified against live server responses (Users list, Get Order's wrapped shape, Health Check all matched exactly). See `bruno/README.md`.

**Not yet done:**
- No real-browser (visual/interaction) verification of either frontend — everything above was verified via build tooling and curl, not a browser. Carousels, cart drawer, htmx boost transitions, upload widget UX, toasts, and dialogs are code-reviewed but not click-tested. (Browser tools were just enabled this session — a click-through pass is the natural next step.)
- No CI/lint/test setup for either frontend app.
- `deploy/Caddyfile` and the two systemd units were updated for the SSR-storefront + API-proxy + static-admin shape but are untested against a real environment (no staging/prod VM to verify against).
- `notification_recipients` still has no admin UI (pre-existing gap, not part of this migration's scope).
