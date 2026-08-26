# ACL Sons: Go API + Astro Storefront + React Admin

## Context

This project started as a single-Go-binary rewrite serving server-rendered HTML via Templ + HTMX + Alpine.js (see git history / old design intent — that approach is fully retired). It has since been migrated to a three-part architecture: a Go JSON API backend, a statically-generated Astro storefront, and a React admin SPA. The driver was SEO and frontend flexibility — server-rendered HTMX pages worked but boxed in what the storefront could do, and coupling page rendering to the Go binary made frontend iteration slower than it needed to be. This document reflects the **current, implemented** architecture, not a future plan.

## Stack

- **Go** (Chi router) — pure JSON REST API, no HTML rendering
- **SQLite** (`modernc.org/sqlite`, pure Go, no CGO)
- **Local filesystem** — uploads on disk, served at `/uploads/*`
- **Astro 7 + React islands + Tailwind v4 + nanostores** (`storefront/`) — static-generated storefront
- **Vite + React 19 + TanStack Router/Query + shadcn-style components** (`admin/`) — admin SPA

Retired: Templ, HTMX, Alpine.js, Swiper is still used but now inside React islands rather than vanilla JS, Tailwind v3 (root-level) config.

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
├── deploy/                          aclsons.service (systemd), Caddyfile (apex + admin subdomain
│                                     routing), backup.sh
├── storefront/                      Astro app — separate npm project
│   └── src/
│       ├── pages/                   index.astro, products.astro, checkout.astro,
│       │                             checkout/success.astro, contact.astro
│       ├── components/              Navbar.tsx, CartSidebar.tsx, ProductCard.tsx,
│       │                             ProductsBrowser.tsx, HeroCarousel.tsx, CategoryCarousel.tsx,
│       │                             TestimonialCarousel.tsx, FAQAccordion.tsx, CheckoutForm.tsx,
│       │                             ContactForm.tsx (React islands) + Footer.astro/InfoBar.astro (static)
│       ├── layouts/Layout.astro
│       └── lib/                     api.ts (typed fetch client), cart.ts (nanostores cart atom),
│                                     types.ts (API DTOs)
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

### 1. API/frontend split (no more instant-live server rendering)
The old single-binary design meant every admin save was instantly visible on next storefront load. That's gone: `storefront/` is statically generated, so **product/CMS changes made in `admin/` require rebuilding `storefront/`** (`npm run build` in that directory) before they show up publicly. There is no auto-rebuild hook yet — a deploy-triggered rebuild (webhook or admin-panel button shelling out to `npm run build`) is a known follow-up, not yet built.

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

### 6. Cart is 100% client-side (unchanged concept, new implementation)
No server-side cart table or session. `storefront/src/lib/cart.ts` is a nanostores atom persisted to `localStorage` (key `aclsons-cart`), replacing the old Alpine.js global store — same shape, same behavior (add/remove/qty/clear), just framework-appropriate for Astro's island architecture where state needs to cross component boundaries without a shared runtime.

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

**Admin** (`/api/admin/...`, JWT+session+CSRF except `/auth/login`): `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /dashboard`, full CRUD on `/products` (+ `/toggle-featured`, `/images`, `/images/{id}`, `/images/reorder`), `/categories` (+ `/order`), `/orders` (+ `/status`, `/notes`), `/cms/hero`, `/cms/faq`, `/cms/testimonials` (each + `/order`), `/contact-submissions` (+ `/{id}/read`), `/uploads`.

## Status

Migration complete and verified:
- Backend: `go build ./...` / `go vet ./...` clean. Full auth+CSRF+CRUD flow tested live via curl (login, session, product/category CRUD with image upload, checkout, order status updates, logout, 401-after-logout).
- Storefront: `npm run build` and `astro check` clean. All 5 routes curl-verified serving real data against the live API.
- Admin: `tsc --noEmit` and `npm run build` clean. Live login/CSRF/CORS flow verified against the API from the Vite dev origin.

**Not yet done:**
- No real-browser (visual/interaction) verification of either frontend — everything above was verified via build tooling and curl, not a browser. Carousels, cart drawer, upload widget UX, toasts, and dialogs are code-reviewed but not click-tested.
- No storefront rebuild-on-content-change automation.
- Repo is not yet under git — nothing from this migration is committed anywhere.
- No CI/lint/test setup for either frontend app.
- `deploy/Caddyfile` was updated for the new two-static-site + API-proxy shape but is untested against a real environment.
